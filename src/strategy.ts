import type { Move, Player, State } from "./engine";
import type { Labels, Variant } from "./variant";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const example = (...cells: number[]) => cells.map((position) => ({ position }));
const empty = (state: State): Move[] =>
  state.board.flatMap((cell, position) =>
    cell === null ? [{ position }] : [],
  );

// Enumerate each segment once, including every slope between layers.
function grid(width: number, length: number, layers = 1) {
  const lines: number[][] = [];
  const through: number[][][] = range(width * width * layers).map(() => []);
  for (const start of through.keys()) {
    for (const dz of layers === 1 ? [0] : [0, 1]) {
      for (const dy of [-1, 0, 1]) {
        for (const dx of [-1, 0, 1]) {
          const step = dx + width * (dy + width * dz);
          if (step <= 0) continue;
          const x = (start % width) + dx * (length - 1);
          const y = (Math.floor(start / width) % width) + dy * (length - 1);
          const z = Math.floor(start / (width * width)) + dz * (length - 1);
          if (x < 0 || x >= width || y < 0 || y >= width || z >= layers)
            continue;
          const line = range(length).map((n) => start + n * step);
          lines.push(line);
          for (const i of line) through[i].push(line);
        }
      }
    }
  }
  return { lines, through };
}
const three = grid(3, 3),
  four = grid(4, 4),
  five = grid(5, 5),
  order = grid(6, 5),
  pente = grid(19, 5),
  cube = grid(4, 4, 4);

function row(state: State, lines: number[][], mark: Player) {
  return lines.find((line) => line.every((i) => state.board[i] === mark));
}
function finish(state: State, player: Player, line?: number[]) {
  if (line) {
    state.winner = player;
    state.line = line.slice();
  } else if (state.board.every(Boolean)) state.winner = "tie";
}
function potential(state: State, lines: number[][], player: Player) {
  let score = 0;
  for (const line of lines) {
    let count = 0;
    for (const i of line) {
      if (state.board[i] === player) count++;
      else if (state.board[i]) {
        count = 0;
        break;
      }
    }
    if (count) score += 5 ** (count - 1);
  }
  return score;
}
function evaluate(lines: number[][]) {
  return (state: State, player: Player) =>
    potential(state, lines, player) -
    potential(state, lines, player === "X" ? "O" : "X");
}

const sizes: Labels[] = [
  ["Small", "Pequeño", "Petit"],
  ["Medium", "Mediano", "Moyen"],
  ["Large", "Grande", "Grand"],
];
const patterns = [
  [0, 0, 0],
  [1, 1, 1],
  [2, 2, 2],
  [0, 1, 2],
  [2, 1, 0],
];
// Slots are always small to large. A dash keeps mixed stacks readable.
function rings(state: State, i: number) {
  return String(state.board[i] ?? "---");
}
const trio: Variant = {
  name: ["Trio", "Trío", "Trio"],
  rule: [
    "Choose a ring size. Line up three of yours of equal, increasing or decreasing size, or nest all three in one cell. Slots run small to large.",
    "Elige un tamaño. Alinea tres aros tuyos iguales, crecientes o decrecientes, o reúne los tres en una casilla. Van de menor a mayor.",
    "Choisissez une taille. Alignez trois anneaux de même taille, croissants ou décroissants, ou empilez les trois dans une case. Les tailles vont de la plus petite à la plus grande.",
  ],
  width: 3,
  legal: (s) =>
    s.board.flatMap((_, position) =>
      sizes.flatMap((_, index) =>
        rings(s, position)[index] === "-"
          ? [{ position, digit: index + 1 }]
          : [],
      ),
    ),
  action: (_, m) => sizes[m.digit! - 1],
  cell: (s, i) => (s.board[i] ? rings(s, i) : ""),
  apply(s, { position, digit }, actor) {
    const slots = rings(s, position).split("");
    slots[digit! - 1] = actor;
    s.board[position] = slots.join("");
    const line = slots.every((c) => c === actor)
      ? [position]
      : three.through[position].find((line) =>
          patterns.some((pattern) =>
            line.every((i, j) => rings(s, i)[pattern[j]] === actor),
          ),
        );
    if (line) finish(s, actor, line);
    else if (s.history.length === 27) s.winner = "tie";
  },
  example: [0, 3, 1, 5, 2].map((position, i) => ({
    position,
    digit: 1 + Math.floor(i / 2),
  })),
};

function moving(free: boolean): Variant {
  const legal = (s: State): Move[] => {
    if (s.history.length < 6) return empty(s);
    const moves: Move[] = [];
    for (const [position, cell] of s.board.entries()) {
      if (cell !== s.turn) continue;
      for (const { position: second } of empty(s)) {
        if (
          free ||
          three.through[position].some(
            (line) =>
              Math.abs(line.indexOf(position) - line.indexOf(second)) === 1 &&
              line.includes(second),
          )
        )
          moves.push({ position, second });
      }
    }
    return moves;
  };
  return {
    name: free
      ? ["Terni Lapilli", "Terni Lapilli", "Terni Lapilli"]
      : ["Three Men’s Morris", "Molino de tres", "Petite marelle"],
    rule: free
      ? [
          "Place three each, then move one to any empty cell. Align three. Draw after 60 turns.",
          "Colocad tres fichas cada uno y luego moved una a cualquier casilla vacía. Alinea tres. Empate tras 60 turnos.",
          "Posez trois pions chacun puis déplacez-en un vers toute case vide. Alignez-en trois. Nul après 60 tours.",
        ]
      : [
          "Place three each, then slide one step along a row, column or main diagonal. Align three or block all moves. Draw after 60 turns.",
          "Colocad tres fichas cada uno y luego moved una un paso en fila, columna o diagonal principal. Alinea tres o bloquea al rival. Empate tras 60 turnos.",
          "Posez trois pions chacun puis glissez d’un cran sur une ligne, colonne ou grande diagonale. Alignez trois pions ou bloquez l’adversaire. Nul après 60 tours.",
        ],
    width: 3,
    pair: true,
    legal,
    apply(s, { position, second }, actor) {
      if (second !== undefined) s.board[position] = null;
      s.board[second ?? position] = actor;
      finish(s, actor, row(s, three.lines, actor));
      if (!s.winner && !legal(s).length) s.winner = actor;
      if (!s.winner && s.history.length >= 60) s.winner = "tie";
    },
    evaluate: evaluate(three.lines),
    example: [...example(0, 3, 1, 5, 4, 7), { position: 4, second: 2 }],
  };
}

const push: Variant = {
  name: ["Edge Push", "Empuje", "Poussée"],
  rule: [
    "Pick a blank or friendly edge cell. Push your mark in from another end of its row or column. Make five. The opponent wins simultaneous lines. Draw after 100 turns.",
    "Elige una casilla del borde vacía o tuya. Empuja tu marca desde otro extremo de su fila o columna. Alinea cinco. Si ambos ganan, vence el rival. Empate tras 100 turnos.",
    "Choisissez une case du bord vide ou à vous. Poussez votre marque depuis une autre extrémité de sa ligne ou colonne. Alignez cinq. En cas de double ligne, l’adversaire gagne. Nul après 100 tours.",
  ],
  width: 5,
  pair: true,
  legal: (s) =>
    s.board.flatMap((cell, position) => {
      const x = position % 5,
        y = Math.floor(position / 5);
      if (
        (cell && cell !== s.turn) ||
        (x !== 0 && x !== 4 && y !== 0 && y !== 4)
      )
        return [];
      return [x, 20 + x, 5 * y, 5 * y + 4]
        .filter((i) => i !== position)
        .map((second) => ({ position, second }));
    }),
  apply(s, { position, second }, actor) {
    const end = second!;
    const step = Math.sign(end - position) * (end % 5 === position % 5 ? 5 : 1);
    for (let i = position; i !== end; i += step) s.board[i] = s.board[i + step];
    s.board[end] = actor;
    const opponent = row(s, five.lines, s.turn);
    if (opponent) finish(s, s.turn, opponent);
    else {
      const line = row(s, five.lines, actor);
      if (line) finish(s, actor, line);
      else if (s.history.length >= 100) s.winner = "tie";
    }
  },
  evaluate: evaluate(five.lines),
  example: [
    { position: 0, second: 4 },
    { position: 20, second: 0 },
  ],
};

const quadrants: Labels[] = [
  ["Top left", "Arriba izq.", "Haut gauche"],
  ["Top right", "Arriba der.", "Haut droite"],
  ["Bottom left", "Abajo izq.", "Bas gauche"],
  ["Bottom right", "Abajo der.", "Bas droite"],
];
const rotate: Variant = {
  name: ["Quarter Turn", "Cuarto de vuelta", "Quart de tour"],
  rule: [
    "Choose a quadrant and direction, then place a mark. After the turn, four in a row wins. Simultaneous lines draw.",
    "Elige cuadrante y sentido, luego coloca tu marca. Tras el giro gana quien alinee cuatro. Dos líneas rivales empatan.",
    "Choisissez le quadrant et le sens puis posez votre marque. Après la rotation, alignez quatre marques. Si les deux joueurs réussissent, il y a égalité.",
  ],
  width: 4,
  legal: (s) =>
    range(8).flatMap((i) =>
      empty(s).map(({ position }) => ({ position, digit: i + 1 })),
    ),
  action: (_, m) => {
    const index = m.digit! - 1;
    const [en, es, fr] = quadrants[Math.floor(index / 2)];
    const arrow = index % 2 ? " ↺" : " ↻";
    return [en + arrow, es + arrow, fr + arrow];
  },
  apply(s, { position, digit }, actor) {
    s.board[position] = actor;
    const index = digit! - 1;
    const start = [0, 2, 8, 10][Math.floor(index / 2)];
    const cells = [start, start + 1, start + 5, start + 4];
    const marks = cells.map((i) => s.board[i]);
    cells.forEach((i, j) => {
      s.board[i] = marks[(j + (index % 2 ? 1 : 3)) % 4];
    });
    const own = row(s, four.lines, actor),
      other = row(s, four.lines, s.turn);
    if (own && other) s.winner = "tie";
    else finish(s, other ? s.turn : actor, other ?? own);
  },
  evaluate: evaluate(four.lines),
  example: [{ position: 0, digit: 1 }],
};

export const strategy = {
  trio,
  push,
  morris: moving(false),
  terni: moving(true),
  order: {
    name: ["Order and Chaos", "Orden y caos", "Ordre et chaos"],
    rule: [
      "Either player may place X or O. Order (X) wins with five matching symbols in a row. Chaos (O) wins if the board fills without five.",
      "Ambos pueden usar X u O. Orden (X) gana si se alinean cinco símbolos iguales. Caos (O) gana si se llena el tablero sin cinco.",
      "Chacun peut poser X ou O. Ordre (X) gagne si cinq symboles identiques sont alignés. Chaos (O) gagne si le plateau se remplit sans alignement de cinq.",
    ],
    width: 6,
    legal: (s) =>
      empty(s).flatMap(({ position }) => [
        { position, symbol: "X" as const },
        { position, symbol: "O" as const },
      ]),
    action: (_, m) => (m.symbol === "X" ? ["X", "X", "X"] : ["O", "O", "O"]),
    apply(s, { position, symbol }) {
      const mark = symbol === "X" ? "X" : "O";
      s.board[position] = mark;
      finish(s, "X", row(s, order.through[position], mark));
      if (s.winner === "tie") s.winner = "O";
    },
    evaluate: (s, p) =>
      (p === "X" ? 1 : -1) *
      (potential(s, order.lines, "X") + potential(s, order.lines, "O")),
    example: example(0, 1, 2, 3, 4).map((m) => ({
      ...m,
      symbol: "O" as const,
    })),
  },
  pente: {
    name: ["Pente", "Pente", "Pente"],
    rule: [
      "Align five or capture five pairs. Enclose exactly two opposing stones with your own to remove them.",
      "Alinea cinco o captura cinco parejas. Encierra exactamente dos piedras rivales entre las tuyas para retirarlas.",
      "Alignez cinq pierres ou capturez cinq paires. Encadrez exactement deux pierres adverses avec les vôtres pour les retirer.",
    ],
    width: 19,
    setup: () => ({ data: [0, 0] }),
    legal: empty,
    status: (s) => {
      const tally = `X ${s.data![0]} · O ${s.data![1]}`;
      return [`Pairs · ${tally}`, `Parejas · ${tally}`, `Paires · ${tally}`];
    },
    apply(s, { position }, actor) {
      s.board[position] = actor;
      const index = actor === "X" ? 0 : 1;
      const captured = [position];
      for (const dy of [-1, 0, 1])
        for (const dx of [-1, 0, 1]) {
          const x = (position % 19) + 3 * dx,
            y = Math.floor(position / 19) + 3 * dy;
          if (x < 0 || x >= 19 || y < 0 || y >= 19) continue;
          const step = dx + 19 * dy;
          const a = position + step,
            b = position + 2 * step;
          if (
            s.board[a] === s.turn &&
            s.board[b] === s.turn &&
            s.board[position + 3 * step] === actor
          ) {
            s.board[a] = s.board[b] = null;
            s.data![index]++;
            captured.push(position + 3 * step);
          }
        }
      finish(
        s,
        actor,
        s.data![index] >= 5 ? captured : row(s, pente.through[position], actor),
      );
    },
    evaluate: (s, p) =>
      evaluate(pente.lines)(s, p) +
      (p === "X" ? 1 : -1) * 20 * (s.data![0] - s.data![1]),
    example: example(180, 181, 161, 182, 183),
  },
  rotate,
  revenge: {
    name: ["Revenge", "Revancha", "Revanche"],
    rule: [
      "Make three in a row. Your opponent has one last move to steal the win with a line of their own.",
      "Alinea tres. El rival tiene un último turno para robarte la victoria formando su propia línea.",
      "Alignez trois marques. Votre adversaire a un dernier coup pour vous voler la victoire en formant sa propre ligne.",
    ],
    width: 3,
    legal: empty,
    status: (s) =>
      s.line.length && !s.winner
        ? [
            "Last chance to steal",
            "Último turno para ganar",
            "Dernière chance de gagner",
          ]
        : ["Align three", "Alinea tres", "Alignez trois marques"],
    apply(s, { position }, actor) {
      s.board[position] = actor;
      const line = row(s, three.through[position], actor);
      const pending = row(s, three.lines, s.turn);
      if (pending) {
        if (line) finish(s, actor, line);
        else finish(s, s.turn, pending);
      } else if (s.board.every(Boolean)) finish(s, actor, line);
      else if (line) s.line = line.slice();
    },
    evaluate: evaluate(three.lines),
    example: example(0, 3, 1, 4, 2, 5),
  },
  qubic: {
    name: ["Qubic", "Qubic", "Qubic"],
    rule: [
      "Align four on one layer or in a straight line through all four layers.",
      "Alinea cuatro en un nivel o en línea recta a través de los cuatro niveles.",
      "Alignez quatre marques sur un niveau ou en ligne droite à travers les quatre niveaux.",
    ],
    width: 4,
    layers: 4,
    legal: empty,
    apply(s, { position }, actor) {
      s.board[position] = actor;
      finish(s, actor, row(s, cube.through[position], actor));
    },
    evaluate: evaluate(cube.lines),
    example: example(0, 1, 21, 2, 42, 3, 63),
  },
} satisfies Record<string, Variant>;
