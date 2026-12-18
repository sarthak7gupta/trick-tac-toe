import type { Move, Player, Size, State } from "./engine";
import type { Labels, Variant } from "./variant";

const nine = Array.from({ length: 9 }, (_, i) => i);
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
function sequence(...positions: number[]) {
  return positions.map((position) => ({ position }));
}

function win<T>(values: T[], target: T) {
  return lines.find((line) => line.every((i) => values[i] === target));
}

// Convert nested 3x3 addresses into row-major screen positions.
function offset(index: number, width: number, span: number) {
  return (Math.floor(index / 3) * width + (index % 3)) * span;
}
function nested(kind: "free" | "reverse" | "recursive"): Variant {
  const deep = kind === "recursive";
  const width = deep ? 27 : 9;
  const cells = Array.from({ length: deep ? 81 : 9 }, (_, leaf) => {
    const base = deep ? offset(Math.floor(leaf / 9), width, 9) : 0;
    return nine.map(
      (i) => base + offset(leaf % 9, width, 3) + offset(i, width, 1),
    );
  });
  const address: number[] = [];
  for (const [leaf, board] of cells.entries()) {
    for (const [i, p] of board.entries()) address[p] = leaf * 9 + i;
  }
  const outer = (leaf: number) => (deep ? Math.floor(leaf / 9) : leaf);
  // small holds outer results. In recursive play data records the 81
  // innermost boards in address order (open, X, O, drawn).
  function closed(s: State, leaf: number) {
    return s.small[outer(leaf)] || (deep && s.data![leaf]);
  }
  function local(s: State, leaf: number) {
    return cells[leaf].map((i) => s.board[i]);
  }
  function group(s: State, index: number) {
    return s.data!.slice(index * 9, index * 9 + 9);
  }
  function wonCells(s: State, index: number, actor: Player) {
    const leaves = deep
      ? win(group(s, index), actor === "X" ? 1 : 2)!.map((i) => index * 9 + i)
      : [index];
    return leaves.flatMap((leaf) =>
      win(local(s, leaf), actor)!.map((i) => cells[leaf][i]),
    );
  }
  const info: Pick<Variant, "name" | "rule" | "example"> =
    kind === "free"
      ? {
          name: ["Free Ultimate", "Ultimate libre", "Ultimate libre"],
          rule: [
            "Play in any open board. Win three boards in a line.",
            "Juega en cualquier tablero abierto. Gana tres tableros en línea.",
            "Jouez sur toute grille ouverte. Alignez trois grilles gagnées.",
          ],
          example: sequence(0, 9, 1, 10, 2),
        }
      : deep
        ? {
            name: ["Recursive", "Recursivo", "Récursif"],
            rule: [
              "Win three in a row at each level. Your small board and square choose the next region and board. A closed target opens play one level up.",
              "Alinea tres en cada nivel. Tu tablero y casilla eligen la siguiente región y tablero. Si está cerrado, juega libremente un nivel arriba.",
              "Alignez trois à chaque niveau. Votre grille et votre case désignent la prochaine région et grille. Si la cible est fermée, choisissez au niveau supérieur.",
            ],
            example: sequence(1, 3, 9),
          }
        : {
            name: ["Reverse Ultimate", "Ultimate inverso", "Ultimate inversé"],
            rule: [
              "Send your rival to the board opposite your square. A closed target gives free choice. Win three boards in a line.",
              "Envía al rival al tablero opuesto a tu casilla. Si está cerrado, elige libremente. Gana tres tableros en línea.",
              "Envoyez l’adversaire sur la grille opposée à votre case. Si elle est fermée, le choix est libre. Alignez trois grilles gagnées.",
            ],
            example: sequence(0, 80, 1),
          };
  return {
    ...info,
    width,
    ...(deep ? { setup: () => ({ data: Array(81).fill(0) }) } : {}),
    legal(s) {
      const moves: Move[] = [];
      const target = s.next;
      cells.forEach((board, leaf) => {
        if (closed(s, leaf)) return;
        if (
          target !== null &&
          (outer(leaf) !== outer(target) ||
            (!closed(s, target) && target !== leaf))
        )
          return;
        for (const position of board)
          if (!s.board[position]) moves.push({ position });
      });
      return moves;
    },
    apply(s, { position }, actor) {
      s.board[position] = actor;
      const path = address[position];
      const leaf = Math.floor(path / 9);
      const index = outer(leaf);
      const values = local(s, leaf);
      const result = win(values, actor)
        ? actor
        : values.every(Boolean)
          ? "tie"
          : null;
      if (deep) {
        const code = actor === "X" ? 1 : 2;
        if (result) s.data![leaf] = result === "tie" ? 3 : code;
        const boards = group(s, index);
        if (win(boards, code)) s.small[index] = actor;
        else if (boards.every(Boolean)) s.small[index] = "tie";
      } else s.small[index] = result;
      const line = win(s.small, actor);
      if (line) {
        s.winner = actor;
        s.line = line.flatMap((i) => wonCells(s, i, actor));
      } else if (s.small.every(Boolean)) s.winner = "tie";
      const target = deep ? path % 81 : 8 - (path % 9);
      s.next =
        kind === "free" || s.winner || s.small[outer(target)] ? null : target;
    },
    evaluate(s, player) {
      // Give a won region more weight than its individual small boards.
      let score = 0;
      for (const result of s.small) {
        if (result && result !== "tie") score += result === player ? 100 : -100;
      }
      if (deep) {
        const own = player === "X" ? 1 : 2;
        for (const code of s.data!)
          if (code === 1 || code === 2) score += code === own ? 5 : -5;
      }
      const last = s.history[s.history.length - 1]?.position;
      if (last !== undefined) {
        const i = address[last] % 9;
        const weight = i === 4 ? 2 : i % 2 === 0 ? 1 : 0;
        score += s.board[last] === player ? weight : -weight;
      }
      return score;
    },
    cell(s, p) {
      const leaf = Math.floor(address[p] / 9);
      const result =
        s.small[outer(leaf)] ??
        (deep ? ["", "X", "O", "tie"][s.data![leaf]] : "");
      return s.board[p] ? "" : result === "tie" ? "–" : result;
    },
    status(s) {
      if (s.next === null)
        return [
          "Any open board",
          "Cualquier tablero abierto",
          "Toute grille ouverte",
        ];
      const n = outer(s.next) + 1;
      const detail = deep && !closed(s, s.next) ? ` · ${(s.next % 9) + 1}` : "";
      return [
        `Board ${n}${detail}`,
        `Tablero ${n}${detail}`,
        `Grille ${n}${detail}`,
      ];
    },
  };
}

const sizes: Size[] = ["S", "M", "L"];
const place: Record<Size, Labels> = {
  S: ["Place small", "Colocar pequeña", "Poser petite"],
  M: ["Place medium", "Colocar mediana", "Poser moyenne"],
  L: ["Place large", "Colocar grande", "Poser grande"],
};
// One slot per size per square, with the highest occupied slot visible.
function top(s: State, p: number) {
  for (let i = 2; i >= 0; i--) if (s.data![p * 3 + i]) return i;
  return -1;
}
function stackMoves(s: State) {
  const moves: Move[] = [];
  const heights = nine.map((p) => top(s, p));
  for (const position of nine) {
    for (const [i, size] of sizes.entries()) {
      if (i > heights[position] && s.pieces[s.turn][size])
        moves.push({ position, size });
    }
    for (const second of nine) {
      const piece = s.board[second];
      if (
        typeof piece === "object" &&
        piece?.player === s.turn &&
        heights[second] > heights[position]
      )
        moves.push({ position, second });
    }
  }
  return moves;
}

const uncover: Variant = {
  name: ["Uncover", "Destapar", "Dévoiler"],
  rule: [
    "Place a piece or move a top piece onto a smaller one or a blank. Exposing a rival line loses immediately. Draw after 60 moves.",
    "Coloca o mueve una pieza visible a una casilla vacía o sobre otra menor. Destapar una línea rival pierde al instante. Empate en 60 jugadas.",
    "Posez ou déplacez une pièce visible sur une case vide ou une pièce plus petite. Révéler une ligne adverse fait perdre aussitôt. Nul après 60 coups.",
  ],
  width: 3,
  setup: () => ({ data: Array(27).fill(0) }),
  legal: stackMoves,
  action(s, m) {
    if (m.size) {
      const count = s.pieces[s.turn][m.size];
      const [en, es, fr] = place[m.size];
      return [`${en} (${count})`, `${es} (${count})`, `${fr} (${count})`];
    }
    const n = m.second! + 1;
    return [`Move #${n}`, `Mover #${n}`, `Déplacer nº ${n}`];
  },
  apply(s, { position, size, second }, actor) {
    if (second !== undefined) {
      const i = top(s, second);
      size = sizes[i];
      s.data![second * 3 + i] = 0;
      const below = top(s, second);
      s.board[second] =
        below < 0
          ? null
          : {
              size: sizes[below],
              player: s.data![second * 3 + below] === 1 ? "X" : "O",
            };
      const exposed = win(
        s.board.map((cell) => (typeof cell === "object" ? cell?.player : null)),
        s.turn,
      );
      if (exposed) {
        s.winner = s.turn;
        s.line = exposed.slice();
        return;
      }
    } else s.pieces[actor][size!]--;
    s.data![position * 3 + sizes.indexOf(size!)] = actor === "X" ? 1 : 2;
    s.board[position] = { player: actor, size: size! };
    const visible = s.board.map((c) =>
      typeof c === "object" ? c?.player : null,
    );
    for (const player of [s.turn, actor]) {
      const line = win(visible, player);
      if (line) {
        s.winner = player;
        s.line = line.slice();
        return;
      }
    }
    if (s.history.length >= 60 || !stackMoves(s).length) s.winner = "tie";
  },
  example: [
    { position: 0, size: "M" },
    { position: 4, size: "S" },
    { position: 4, second: 0 },
  ],
};

// Before a cycle is added each component is a tree. Pinning the newest
// mark forces every older edge away from that endpoint, including branches.
function propagate(links: Move[], start: number, actor: Player) {
  const marks = new Map<number, Player>([[start, actor]]);
  for (const cell of marks.keys()) {
    for (const edge of links) {
      if (edge.position !== cell && edge.second !== cell) continue;
      const other = edge.position === cell ? edge.second! : edge.position;
      if (!marks.has(other)) marks.set(other, edge.symbol === "X" ? "X" : "O");
    }
  }
  return marks;
}
const collapse: Variant = {
  name: ["Choose the Collapse", "Elige el colapso", "Choisir l’effondrement"],
  rule: [
    "Link two squares. When a loop closes, the opponent pins the last mark to one end, then plays. Opposing lines draw.",
    "Une dos casillas. Al cerrar un ciclo, el rival fija la última marca en un extremo y luego juega. Líneas opuestas empatan.",
    "Reliez deux cases. À la fermeture d’une boucle, l’adversaire fixe la dernière marque à une extrémité puis joue. Deux lignes adverses donnent un nul.",
  ],
  width: 3,
  pair: true,
  setup: () => ({ links: [], data: [] }),
  legal(s) {
    if (s.data!.length) return sequence(...s.data!);
    const free = nine.filter((i) => !s.board[i]);
    if (free.length === 1) return sequence(...free);
    return free.flatMap((position, i) =>
      free.slice(i + 1).map((second) => ({ position, second })),
    );
  },
  apply(s, { position, second }, actor) {
    const links = s.links!;
    if (second !== undefined) {
      if (propagate(links, position, actor).has(second))
        s.data = [position, second];
      // Collapse decisions do not consume a numbered mark.
      const digit = s.board.filter(Boolean).length + links.length + 1;
      links.push({ position, second, symbol: actor, digit });
      return;
    }
    if (s.data!.length) {
      const edge = links.pop()!;
      const marks = propagate(links, position, edge.symbol === "X" ? "X" : "O");
      for (const [p, owner] of marks) s.board[p] = owner;
      s.links = links.filter((edge) => !marks.has(edge.position));
      s.data = [];
      s.turn = actor;
    } else s.board[position] = actor;
    const x = win(s.board, "X"),
      o = win(s.board, "O");
    if (x && o) s.winner = "tie";
    else if (x || o) {
      s.winner = x ? "X" : "O";
      s.line = (x ?? o)!.slice();
    } else if (s.board.every(Boolean)) s.winner = "tie";
  },
  status(s) {
    if (s.data!.length)
      return [
        "Choose where the last mark lands",
        "Elige dónde cae la última marca",
        "Placez la dernière marque",
      ];
    if (s.board.filter((c) => !c).length === 1)
      return [
        "Fill the last square",
        "Ocupa la última casilla",
        "Remplissez la dernière case",
      ];
    return ["Link two squares", "Une dos casillas", "Reliez deux cases"];
  },
  cell(s, p) {
    return s
      .links!.filter((m) => m.position === p || m.second === p)
      .map((m) => `${m.symbol}${m.digit}`)
      .join(" ");
  },
  example: [
    { position: 0, second: 4 },
    { position: 4, second: 8 },
    { position: 0, second: 8 },
    { position: 8 },
  ],
};

// A cross-layer line has a middle cell exactly halfway along both axes.
const cubeLines = [0, 9, 18].flatMap((base) =>
  lines.map((line) => line.map((p) => p + base)),
);
for (const a of nine)
  for (const b of nine) {
    if (
      ((a % 3) + (b % 3)) % 2 === 0 &&
      (Math.floor(a / 3) + Math.floor(b / 3)) % 2 === 0
    )
      cubeLines.push([a, 9 + (a + b) / 2, 18 + b]);
  }
const cubegravity: Variant = {
  name: ["Cube Gravity", "Gravedad cúbica", "Gravité cubique"],
  rule: [
    "Stack from layer 3 up to layer 1. Connect three horizontally, vertically or diagonally through the cube.",
    "Apila desde la capa 3 hasta la 1. Alinea tres en horizontal, vertical o diagonal a través del cubo.",
    "Empilez du niveau 3 au niveau 1. Alignez trois marques à l’horizontale, à la verticale ou en diagonale dans le cube.",
  ],
  width: 3,
  layers: 3,
  legal(s) {
    const moves: Move[] = [];
    for (const base of nine) {
      for (let position = base + 18; position >= 0; position -= 9) {
        if (!s.board[position]) {
          moves.push({ position });
          break;
        }
      }
    }
    return moves;
  },
  apply(s, { position }, actor) {
    s.board[position] = actor;
    const line = cubeLines.find((line) =>
      line.every((i) => s.board[i] === actor),
    );
    if (line) {
      s.winner = actor;
      s.line = line.slice();
    } else if (s.board.every(Boolean)) s.winner = "tie";
  },
  example: sequence(22, 18, 13, 19, 4),
};

export const advanced = {
  freeultimate: nested("free"),
  reverseultimate: nested("reverse"),
  recursive: nested("recursive"),
  uncover,
  collapse,
  cubegravity,
} satisfies Record<string, Variant>;
