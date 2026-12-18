import type { Move, Player, State } from "./engine";
import type { Labels, Variant } from "./variant";

function segments(width: number, height = width) {
  const lines: number[][] = [];
  for (let i = 0; i < width * height; i++) {
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
    ]) {
      const x = (i % width) + 2 * dx;
      if (x < 0 || x >= width || Math.floor(i / width) + 2 * dy >= height)
        continue;
      const step = dx + dy * width;
      lines.push([i, i + step, i + 2 * step]);
    }
  }
  return lines;
}
const classic = segments(3);
const scoringLines = segments(8);
function empty({ board }: State): Move[] {
  return board.flatMap((cell, position) =>
    cell === null ? [{ position }] : [],
  );
}
function choices(first: "X" | "S") {
  return (state: State): Move[] =>
    empty(state).flatMap(({ position }) => [
      { position, symbol: first },
      { position, symbol: "O" },
    ]);
}
function same(label: string): Labels {
  return [label, label, label];
}
function symbolAction(_: State, move: Move) {
  return same(move.symbol!);
}
function finish(state: State, winner: Player, lines: number[][]) {
  state.winner = winner;
  state.line = [...new Set(lines.flat())];
}
function drawIfFull(state: State) {
  if (!state.winner && !state.board.includes(null)) state.winner = "tie";
}
function claim(lines: number[][], double = false): Variant["apply"] {
  return (state, { position }, actor) => {
    state.board[position] = actor;
    const won = lines.filter((line) =>
      line.every((i) => state.board[i] === actor),
    );
    if (won.length >= (double && actor === "X" ? 2 : 1))
      finish(state, actor, won);
    drawIfFull(state);
  };
}
const words = [
  "eat",
  "bee",
  "less",
  "air",
  "bits",
  "lip",
  "soda",
  "book",
  "lot",
];
function triples(valid: (a: number, b: number, c: number) => boolean) {
  const result: number[][] = [];
  for (let a = 0; a < 7; a++)
    for (let b = a + 1; b < 8; b++)
      for (let c = b + 1; c < 9; c++)
        if (valid(a, b, c)) result.push([a, b, c]);
  return result;
}
const shared = triples((a, b, c) =>
  [...words[a]].some((ch) => words[b].includes(ch) && words[c].includes(ch)),
);
const fifteen = triples((a, b, c) => a + b + c + 3 === 15);

// Staggered rows of four, three and four holes. Only consecutive triples count.
const holes = [0, 1, 2, 3, 6, 7, 8, 11, 12, 13, 14];
const tracks = segments(5, 3).filter((line) =>
  line.every((i) => holes.includes(i)),
);
function slides({ board, turn }: State): Move[] {
  const second = holes.find((i) => board[i] === null)!;
  return holes
    .filter(
      (i) =>
        board[i] === turn &&
        tracks.some(
          (line) =>
            line.includes(i) &&
            line.includes(second) &&
            Math.abs(line.indexOf(i) - line.indexOf(second)) === 1,
        ),
    )
    .map((position) => ({ position, second }));
}

function notakto(
  sudden: boolean,
): Pick<Variant, "width" | "layers" | "legal" | "apply" | "cell"> {
  return {
    width: 3,
    layers: 3,
    legal: (state) =>
      empty(state).filter(
        ({ position }) => !state.small[Math.floor(position / 9)],
      ),
    cell: (state, i) =>
      state.small[Math.floor(i / 9)] && !state.board[i] ? "–" : "",
    apply(state, { position }) {
      state.board[position] = "X";
      const layer = Math.floor(position / 9);
      const lines = classic
        .map((line) => line.map((i) => i + layer * 9))
        .filter((line) => line.every((i) => state.board[i] === "X"));
      if (!lines.length) return;
      state.small[layer] = "X";
      if (sudden || state.small.slice(0, 3).every(Boolean))
        finish(state, state.turn, lines);
    },
  };
}

// Anchor each subset at its first square. A singleton belongs to both axes.
const subsets = new Map<number, number[]>();
for (const line of classic.filter(([a, b]) => b - a === 1 || b - a === 3)) {
  for (let bits = 1; bits < 8; bits++) {
    const cells = line.filter((_, j) => bits & (1 << j));
    subsets.set(
      cells.reduce((mask, i) => mask | (1 << i), 0),
      cells,
    );
  }
}
const quickMoves = Array.from(subsets, ([digit, cells]) => ({
  position: cells[0],
  digit,
}));
const normal = claim(classic);
export const puzzles = {
  checklines: {
    name: ["Crossing Lines", "Líneas cruzadas", "Lignes croisées"],
    rule: [
      "Place five each, then slide to the adjacent gap. Make two triples sharing one hole. A block or 60 moves draws.",
      "Coloca cinco fichas y luego mueve al hueco vecino. Forma dos tríos que compartan una casilla. Empate por bloqueo o en 60 jugadas.",
      "Posez cinq pions chacun puis glissez vers le trou voisin. Formez deux trios avec un seul point commun. Nulle si bloqué ou après 60 coups.",
    ],
    width: 5,
    height: 3,
    pair: true,
    cell: (_, i) => (holes.includes(i) ? "" : "–"),
    legal: (state) =>
      state.history.length < 10
        ? empty(state).filter((m) => holes.includes(m.position))
        : slides(state),
    apply(state, { position, second }, actor) {
      if (second !== undefined) state.board[position] = null;
      state.board[second ?? position] = actor;
      const owned = tracks.filter((line) =>
        line.every((i) => state.board[i] === actor),
      );
      for (const a of owned) {
        const b = owned.find(
          (line) => line.filter((i) => a.includes(i)).length === 1,
        );
        if (b) return finish(state, actor, [a, b]);
      }
      if (
        state.history.length >= 60 ||
        (state.history.length >= 10 && !slides(state).length)
      )
        state.winner = "tie";
    },
  },
  pick15: {
    name: ["Pick 15", "Suma 15", "Objectif 15"],
    rule: [
      "Claim numbers. Win with any three totaling 15.",
      "Elige números. Gana con tres que sumen 15.",
      "Choisissez des nombres. Gagnez avec trois dont la somme vaut 15.",
    ],
    width: 3,
    cell: (_, i) => String(i + 1),
    legal: empty,
    apply: claim(fifteen),
  },
  words: {
    name: ["Word Trio", "Trío de palabras", "Trio de mots"],
    rule: [
      "Claim three words that share a letter.",
      "Elige tres palabras con una letra en común.",
      "Choisissez trois mots ayant une lettre en commun.",
    ],
    width: 3,
    cell: (_, i) => words[i],
    legal: empty,
    apply: claim(shared),
  },
  quick: {
    name: ["Quick", "Rápido", "Rapide"],
    rule: [
      "Choose a pattern and tap its first square. Take any free squares in one row or column. Take the last to win.",
      "Elige un patrón y toca su primera casilla. Toma casillas libres de una fila o columna. La última gana.",
      "Choisissez un motif et touchez sa première case. Prenez des cases libres sur une ligne ou colonne. La dernière gagne.",
    ],
    width: 3,
    legal: (state) =>
      quickMoves.filter((m) =>
        subsets.get(m.digit)!.every((i) => state.board[i] === null),
      ),
    action(_, move) {
      const cells = subsets.get(move.digit!)!;
      if (cells.length === 1) return same("1");
      const d = cells[1] - cells[0];
      const arrow = d < 3 ? "→" : "↓";
      return same(
        cells.length === 3
          ? `3 ${arrow}`
          : d === 2 || d === 6
            ? `1 · 1 ${arrow}`
            : `2 ${arrow}`,
      );
    },
    apply(state, move, actor) {
      const cells = subsets.get(move.digit!)!;
      for (const i of cells) state.board[i] = actor;
      if (!state.board.includes(null)) finish(state, actor, [cells]);
    },
  },
  randomturn: {
    name: ["Coin Toss", "Cara o cruz", "Pile ou face"],
    rule: [
      "Make three in a row. A coin picks the next player after each move.",
      "Forma una línea de tres. Una moneda decide cada turno siguiente.",
      "Alignez trois signes. Après chaque coup, une pièce désigne le prochain joueur.",
    ],
    width: 3,
    legal: empty,
    apply(state, move, actor) {
      normal(state, move, actor);
      // Keep the initial seed intact for replay. At most nine flips are needed.
      let coin = state.seed ?? 0;
      for (let i = 0; i < state.history.length; i++)
        coin = (Math.imul(coin, 1664525) + 1013904223) >>> 0;
      state.turn = coin < 0x80000000 ? "X" : "O";
    },
  },
  multina: {
    name: [
      "Notakto · Last Board",
      "Notakto · Último tablero",
      "Notakto · Dernière grille",
    ],
    rule: [
      "Both place X. A line closes its board. Close the last board and you lose.",
      "Ambos ponen X. Una línea cierra su tablero. Quien cierre el último pierde.",
      "Chacun pose des X. Un trio ferme sa grille. Fermer la dernière fait perdre.",
    ],
    ...notakto(false),
  },
  suddenna: {
    name: ["Notakto", "Notakto", "Notakto"],
    rule: [
      "Both place X. The first line on any board loses.",
      "Ambos ponen X. La primera línea en cualquier tablero pierde.",
      "Chacun pose des X. Le premier trio sur une grille fait perdre.",
    ],
    ...notakto(true),
  },
  scoring: {
    name: ["Scoring SOS", "SOS por puntos", "SOS à points"],
    rule: [
      "Place S or O. Score one per new SOS and play again if you score. Most points on a full board wins.",
      "Pon S u O. Suma un punto por cada SOS nuevo y repite si puntúas. Al llenar el tablero gana quien tenga más puntos.",
      "Posez S ou O. Marquez un point par nouveau SOS et rejouez si vous marquez. La grille pleine, le meilleur score gagne.",
    ],
    width: 8,
    setup: () => ({ data: [0, 0] }),
    legal: choices("S"),
    action: symbolAction,
    status: (state) => same(`X ${state.data![0]} · O ${state.data![1]}`),
    evaluate: (state, player) =>
      (state.data![0] - state.data![1]) * (player === "X" ? 1 : -1),
    apply(state, { position, symbol }, actor) {
      state.board[position] = symbol!;
      const points = scoringLines.filter(
        (line) =>
          line.includes(position) &&
          line.every((i, j) => state.board[i] === "SOS"[j]),
      ).length;
      const scores = state.data!;
      scores[actor === "X" ? 0 : 1] += points;
      if (points) state.turn = actor;
      if (!state.board.includes(null))
        state.winner =
          scores[0] === scores[1] ? "tie" : scores[0] > scores[1] ? "X" : "O";
    },
  },
  double: {
    name: ["Double", "Doble", "Double"],
    rule: [
      "X needs two lines. O needs one.",
      "X necesita dos líneas. O solo una.",
      "X doit former deux lignes. Une suffit à O.",
    ],
    width: 3,
    legal: empty,
    apply: claim(classic, true),
  },
  wildmisere: {
    name: ["Wild Misère", "Comodín inverso", "Misère libre"],
    rule: [
      "Play X or O. Complete a line of either and you lose.",
      "Juega X u O. Pierdes si completas una línea de cualquiera de los dos.",
      "Jouez X ou O. Former une ligne de X ou de O fait perdre.",
    ],
    width: 3,
    legal: choices("X"),
    action: symbolAction,
    apply(state, { position, symbol }) {
      state.board[position] = symbol!;
      const lines = classic.filter((line) =>
        line.every((i) => state.board[i] === symbol),
      );
      if (lines.length) finish(state, state.turn, lines);
      drawIfFull(state);
    },
  },
} satisfies Record<string, Variant>;
