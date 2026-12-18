import type { Move, Player, State } from "./engine";
import type { Labels, Variant } from "./variant";

const ring = [0, 1, 2, 5, 8, 7, 6, 3];
const axes = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
const cardinal = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];
const arrows = ["↓", "←", "↑", "→"];
const place: Labels = ["Place", "Colocar", "Poser"];
const mark = (s: State, p: number) => String(s.board[p] ?? "");
const empty = (s: State) =>
  s.board.flatMap((v, position) => (v === null ? [{ position }] : []));
const round = (s: State) => Math.floor(s.history.length / 2);
const index = (actor: Player) => (actor === "X" ? 0 : 1);
const charges = () => ({ data: [1, 1] });
const available = (s: State) => s.data?.[index(s.turn)] === 1;

function step(p: number, dx: number, dy: number, w: number, wrap = false) {
  const x = (p % w) + dx,
    y = Math.floor(p / w) + dy;
  if (!wrap && (x < 0 || x >= w || y < 0 || y >= w)) return -1;
  return ((x + w) % w) + ((y + w) % w) * w;
}

function patterns(w: number, offsets: number[][], wrap = false) {
  return Array.from({ length: w * w }, (_, p) =>
    offsets.map(([x, y]) => step(p, x, y, w, wrap)),
  ).filter((line) => !line.includes(-1));
}
function lines(w: number, n: number, wrap = false) {
  return axes.flatMap(([x, y]) =>
    patterns(
      w,
      Array.from({ length: n }, (_, i) => [i * x, i * y]),
      wrap,
    ),
  );
}
const classic = lines(3, 3);
const three = lines(4, 3);
const four = lines(5, 4);
const wrapped = lines(4, 4, true);

function score(s: State, targets: number[][]) {
  const win = (player: Player) =>
    targets.find((line) => line.every((p) => s.board[p] === player));
  const x = win("X"),
    o = win("O");
  if (!x && !o) return false;
  s.winner = x && o ? "tie" : x ? "X" : "O";
  s.line = x && o ? [] : (x ?? o ?? []);
  return true;
}
function finish(s: State, targets: number[][], limit = Infinity) {
  if (
    !score(s, targets) &&
    (!s.board.includes(null) || s.history.length >= limit)
  )
    s.winner = "tie";
}

// A draw is indexed by round so rendering and move enumeration never advance it.
function draw(s: State, i: number) {
  let x = ((s.seed ?? 0) + Math.imul(i + 1, 0x9e3779b9)) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return (x ^ (x >>> 15)) >>> 0;
}
function roll(s: State) {
  const options = Array.from({ length: 8 }, (_, i) => i).filter((i) =>
    s.board.some(
      (v, p) =>
        v === null && (i < 4 ? Math.floor(p / 4) === i : p % 4 === i - 4),
    ),
  );
  return options[draw(s, s.history.length) % options.length];
}
function gravity(s: State) {
  return round(s) % 4;
}
function settle(s: State) {
  const [dx, dy] = cardinal[gravity(s)];
  for (let i = 0; i < 4; i++) {
    const edge = dx ? i * 4 + (dx > 0 ? 3 : 0) : i + (dy > 0 ? 12 : 0);
    const lane = Array.from({ length: 4 }, (_, j) => edge - j * (dx + dy * 4));
    const marks = lane.map((p) => s.board[p]).filter((v) => v !== null);
    lane.forEach((p, j) => {
      s.board[p] = marks[j] ?? null;
    });
  }
}
const shapes = [
  {
    name: ["Square", "Cuadrado", "Carré"],
    targets: patterns(4, [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]),
  },
  {
    name: ["Diamond", "Rombo", "Losange"],
    targets: patterns(4, [
      [0, -1],
      [-1, 0],
      [1, 0],
      [0, 1],
    ]),
  },
  {
    name: ["T", "T", "T"],
    targets: cardinal.flatMap(([x, y]) =>
      patterns(4, [
        [0, 0],
        [x, y],
        [-y, x],
        [y, -x],
      ]),
    ),
  },
  {
    name: ["L", "L", "L"],
    targets: cardinal.flatMap(([x, y]) =>
      [-1, 1].flatMap((sign) =>
        patterns(4, [
          [0, 0],
          [x, y],
          [2 * x, 2 * y],
          [-sign * y, sign * x],
        ]),
      ),
    ),
  },
  {
    name: ["Cross", "Cruz", "Croix"],
    targets: patterns(4, [[0, 0], ...cardinal]),
  },
] satisfies { name: Labels; targets: number[][] }[];
const shape = (s: State) => shapes[draw(s, 0) % shapes.length];
const lifetime = (s: State, r: number) => 6 + 2 * (draw(s, r) % 3);

export const motion = {
  orbit: {
    name: ["Orbit", "Órbita", "Orbite"],
    width: 3,
    rule: [
      "Line up 3. After O, the rim turns one step clockwise unless someone won.",
      "Alinea 3. Tras O, si nadie ganó, el borde gira un paso en sentido horario.",
      "Alignez 3 signes. Après O, sans victoire, le bord tourne d’un cran dans le sens horaire.",
    ],
    legal: empty,
    apply(s, m, a) {
      s.board[m.position] = a;
      if (a === "O") {
        if (score(s, classic)) return;
        const rim = ring.map((p) => s.board[p]);
        ring.forEach((p, i) => {
          s.board[p] = rim[(i + 7) % 8];
        });
      }
      finish(s, classic);
    },
  },
  blackhole: {
    name: ["Black hole", "Agujero negro", "Trou noir"],
    width: 3,
    rule: [
      "Make 3 before the hole moves clockwise and eats the next rim cell each turn. Draw at 40 turns.",
      "Alinea 3 antes de que el agujero devore la siguiente casilla del borde en sentido horario cada turno. Empate en 40 turnos.",
      "Alignez 3 signes avant que le trou dévore la case suivante du bord dans le sens horaire à chaque tour. Nul en 40 tours.",
    ],
    setup: () => ({ board: ["◉", ...Array(8).fill(null)] }),
    legal: empty,
    cell: mark,
    apply(s, m, a) {
      s.board[m.position] = a;
      if (score(s, classic)) return;
      s.board[ring[(s.history.length - 1) % 8]] = null;
      s.board[ring[s.history.length % 8]] = "◉";
      finish(s, classic, 40);
    },
  },
  bomb: {
    name: ["Bomb", "Bomba", "Bombe"],
    width: 4,
    setup: charges,
    rule: [
      "Make 3. Once each, spend a turn blasting a mark and its four direct neighbors.",
      "Alinea 3. Una vez por jugador, usa un turno para borrar una ficha y sus cuatro vecinas directas.",
      "Alignez 3 signes. Une fois chacun, passez un tour à effacer un signe et ses quatre voisins directs.",
    ],
    action: (_, m) => (m.digit ? ["Blast", "Detonar", "Exploser"] : place),
    legal(s) {
      return available(s)
        ? [
            ...empty(s),
            ...s.board.flatMap((v, position) =>
              v ? [{ position, digit: 1 }] : [],
            ),
          ]
        : empty(s);
    },
    apply(s, m, a) {
      if (m.digit) {
        s.data![index(a)] = 0;
        s.board[m.position] = null;
        for (const [x, y] of cardinal) {
          const p = step(m.position, x, y, 4);
          if (p >= 0) s.board[p] = null;
        }
      } else s.board[m.position] = a;
      finish(s, three);
    },
  },
  magnetic: {
    name: ["Magnetic", "Magnético", "Magnétique"],
    width: 4,
    rule: [
      "Make 3. Pull allies two spaces away one step closer and push adjacent rivals one step away, horizontally or vertically into gaps.",
      "Alinea 3. En horizontal o vertical, atrae una casilla a aliados a distancia dos y empuja una a rivales contiguos si hay espacio.",
      "Alignez 3 signes. En ligne ou colonne, attirez les alliés à deux cases et repoussez les adversaires voisins d’une case si elle est libre.",
    ],
    legal: empty,
    apply(s, m, a) {
      s.board[m.position] = a;
      for (const [x, y] of cardinal) {
        const near = step(m.position, x, y, 4),
          far = step(m.position, x * 2, y * 2, 4);
        if (far < 0) continue;
        if (s.board[near] === null && s.board[far] === a) {
          s.board[near] = a;
          s.board[far] = null;
        } else if (s.board[near] === s.turn && s.board[far] === null) {
          s.board[far] = s.turn;
          s.board[near] = null;
        }
      }
      finish(s, three);
    },
  },
  mirror: {
    name: ["Mirror", "Espejo", "Miroir"],
    width: 5,
    rule: [
      "Make 4. Each mark gets a twin across the center. The center stands alone.",
      "Alinea 4. Cada ficha se duplica al otro lado del centro. El centro queda solo.",
      "Alignez 4 signes. Chaque signe se double à l’opposé du centre. Le centre reste seul.",
    ],
    legal: empty,
    apply(s, m, a) {
      s.board[m.position] = a;
      s.board[24 - m.position] = a;
      finish(s, four);
    },
  },
  freeze: {
    name: ["Freeze", "Hielo", "Gel"],
    width: 4,
    setup: charges,
    rule: [
      "Make 3. Once each, spend a turn freezing an empty cell for the next two turns. Leave at least two cells open.",
      "Alinea 3. Una vez por jugador, usa un turno para congelar una casilla libre durante los dos turnos siguientes. Deja dos libres.",
      "Alignez 3 signes. Une fois chacun, utilisez un tour pour geler une case vide pendant les deux tours suivants. Laissez deux cases libres.",
    ],
    action: (_, m) => (m.digit ? ["Freeze", "Congelar", "Geler"] : place),
    legal(s) {
      const open = empty(s);
      return available(s) && open.length >= 3
        ? [...open, ...open.map((m) => ({ ...m, digit: 1 }))]
        : open;
    },
    apply(s, m, a) {
      if (m.digit) {
        s.data![index(a)] = 0;
        s.board[m.position] = "❄";
      } else s.board[m.position] = a;
      const thaw = s.history[s.history.length - 3];
      if (thaw?.digit) s.board[thaw.position] = null;
      finish(s, three);
    },
  },
  tide: {
    name: ["Tide", "Marea", "Marée"],
    width: 4,
    rule: [
      "Make 3 after gravity settles. After O, if nobody won, gravity turns ↓ ← ↑ → and marks slide again.",
      "Alinea 3 al caer. Tras O, sin victoria, la gravedad gira ↓ ← ↑ → y las fichas vuelven a caer.",
      "Alignez 3 signes après la chute. Après O, sans victoire, la gravité tourne ↓ ← ↑ → et les signes glissent à nouveau.",
    ],
    status(s) {
      const d = arrows[gravity(s)];
      return [`Gravity ${d}`, `Gravedad ${d}`, `Gravité ${d}`];
    },
    legal(s) {
      const [x, y] = cardinal[gravity(s)];
      return empty(s).filter(
        ({ position }) => s.board[step(position, x, y, 4)] !== null,
      );
    },
    apply(s, m, a) {
      s.board[m.position] = a;
      if (a === "O" && !score(s, three)) settle(s);
      finish(s, three);
    },
  },
  fortress: {
    name: ["Fortress", "Fortaleza", "Forteresse"],
    width: 4,
    setup: charges,
    cell: mark,
    rule: [
      "Make 3. Once each, build a permanent wall instead of placing a mark.",
      "Alinea 3. Una vez por jugador, construye un muro permanente en vez de poner una ficha.",
      "Alignez 3 signes. Une fois chacun, posez un mur permanent à la place d’un signe.",
    ],
    action: (_, m) => (m.digit ? ["Wall", "Muro", "Mur"] : place),
    legal(s) {
      const moves = empty(s);
      return available(s)
        ? [...moves, ...moves.map((m) => ({ ...m, digit: 1 }))]
        : moves;
    },
    apply(s, m, a) {
      if (m.digit) s.data![index(a)] = 0;
      s.board[m.position] = m.digit ? "▦" : a;
      finish(s, three);
    },
  },
  swap: {
    name: ["Swap", "Intercambio", "Échange"],
    width: 4,
    setup: charges,
    pair: true,
    rule: [
      "Make 3. Once each, spend a turn swapping one of your marks with a rival’s. Select yours first.",
      "Alinea 3. Una vez por jugador, usa un turno para intercambiar una ficha propia por una rival. Elige la tuya primero.",
      "Alignez 3 signes. Une fois chacun, consacrez un tour à échanger un signe avec l’adversaire. Sélectionnez le vôtre en premier.",
    ],
    action: (_, m) =>
      m.second === undefined ? place : ["Swap", "Cambiar", "Échanger"],
    legal(s) {
      const moves: Move[] = empty(s);
      if (available(s))
        s.board.forEach((v, position) => {
          if (v === s.turn)
            s.board.forEach((other, second) => {
              if (other && other !== v) moves.push({ position, second });
            });
        });
      return moves;
    },
    apply(s, m, a) {
      if (m.second === undefined) s.board[m.position] = a;
      else {
        s.data![index(a)] = 0;
        s.board[m.position] = s.turn;
        s.board[m.second] = a;
      }
      finish(s, three);
    },
  },
  dice: {
    name: ["Dice", "Dados", "Dés"],
    width: 4,
    rule: [
      "Make 3. Each turn rolls a row or column with at least one gap.",
      "Alinea 3. Cada tirada elige una fila o columna con algún hueco.",
      "Alignez 3 signes. Chaque lancer désigne une ligne ou colonne avec une case libre.",
    ],
    status(s) {
      const i = roll(s);
      if (i === undefined) return ["", "", ""];
      return i < 4
        ? [`Row ${i + 1}`, `Fila ${i + 1}`, `Ligne ${i + 1}`]
        : [`Column ${i - 3}`, `Columna ${i - 3}`, `Colonne ${i - 3}`];
    },
    legal(s) {
      const i = roll(s);
      return empty(s).filter(({ position: p }) =>
        i < 4 ? Math.floor(p / 4) === i : p % 4 === i - 4,
      );
    },
    apply(s, m, a) {
      s.board[m.position] = a;
      finish(s, three);
    },
  },
  infection: {
    name: ["Infection", "Infección", "Infection"],
    width: 5,
    rule: [
      "Make 4. Trap a run of rivals between your marks to convert it, diagonals included.",
      "Alinea 4. Encierra una serie de rivales entre tus fichas para convertirla, también en diagonal.",
      "Alignez 4 signes. Encadrez une suite adverse pour la convertir, diagonales comprises.",
    ],
    legal: empty,
    apply(s, m, a) {
      s.board[m.position] = a;
      for (const [x, y] of axes)
        for (const d of [-1, 1]) {
          const trapped: number[] = [];
          let p = step(m.position, d * x, d * y, 5);
          while (s.board[p] === s.turn) {
            trapped.push(p);
            p = step(p, d * x, d * y, 5);
          }
          if (s.board[p] === a) for (const q of trapped) s.board[q] = a;
        }
      finish(s, four);
    },
  },
  torus: {
    name: ["Torus", "Toro", "Tore"],
    width: 4,
    rule: [
      "Make 4 in a line. Lines wrap across opposite edges, including diagonals.",
      "Alinea 4. Las líneas continúan por el borde opuesto, incluso en diagonal.",
      "Alignez 4 signes. Les lignes continuent sur le bord opposé, même en diagonale.",
    ],
    legal: empty,
    apply(s, m, a) {
      s.board[m.position] = a;
      finish(s, wrapped);
    },
  },
  decay: {
    name: ["Decay", "Desgaste", "Déclin"],
    width: 4,
    rule: [
      "Make 3 before marks expire. Numbers count turns left. Both players get the same lifespan each round. Draw at 40 turns.",
      "Alinea 3 antes de que caduquen las fichas. Los números indican turnos restantes. Igual duración para ambos cada ronda. Empate en 40 turnos.",
      "Alignez 3 signes avant leur disparition. Les chiffres indiquent les tours restants. Même durée pour les deux à chaque manche. Nul en 40 tours.",
    ],
    setup: () => ({ data: Array(16).fill(0) }),
    legal: empty,
    status(s) {
      const n = lifetime(s, round(s));
      return [
        `Lifetime: ${n} turns`,
        `Duración: ${n} turnos`,
        `Durée : ${n} tours`,
      ];
    },
    cell: (s, p) => (s.board[p] ? `${s.board[p]}${s.data![p]}` : ""),
    apply(s, m, a) {
      const ages = s.data!;
      ages.forEach((n, p) => {
        if (n > 0 && --ages[p] === 0) s.board[p] = null;
      });
      s.board[m.position] = a;
      ages[m.position] = lifetime(s, Math.floor((s.history.length - 1) / 2));
      finish(s, three, 40);
    },
  },
  shapes: {
    name: ["Shapes", "Figuras", "Formes"],
    width: 4,
    rule: [
      "Build the indicated shape with neighboring marks in any rotation. Straight lines don’t count.",
      "Forma la figura indicada con fichas vecinas en cualquier orientación. Las líneas rectas no cuentan.",
      "Formez la figure indiquée avec des signes voisins dans toute orientation. Les lignes droites ne comptent pas.",
    ],
    legal: empty,
    status: (s) => shape(s).name,
    apply(s, m, a) {
      s.board[m.position] = a;
      finish(s, shape(s).targets);
    },
  },
} satisfies Record<string, Variant>;
