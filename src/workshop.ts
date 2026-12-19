import type { Difficulty } from "./match";
export type Seat = "X" | "O";
type Piece = { owner: Seat; mark: Seat | "S"; born: number };
export const directions = ["↓", "←", "↑", "→"] as const;
export type Rules = {
  game: string;
  width: number;
  height: number;
  k: number;
  exact: boolean;
  opening: boolean;
  limit: number;
  life: number;
  gravity: number;
  rotate: boolean;
  sos: boolean;
  blocks: string[];
};
export function preset(game: string, kind = "line"): Rules {
  const size =
    game === "amoeba"
      ? 15
      : game === "infinite"
        ? 9
        : game === "phantom" || game === "sudden"
          ? 3
          : 5;
  const connect = kind === "connect";
  return {
    game,
    width: connect ? 7 : size,
    height: connect ? 6 : size,
    k: connect ? 4 : size >= 9 ? 5 : 3,
    exact: false,
    opening: false,
    limit: 0,
    life: 0,
    gravity: connect ? 0 : -1,
    rotate: false,
    sos: kind === "sos",
    blocks: [],
  };
}
export type Round = {
  rules: Rules;
  board: Map<string, Piece | "#">;
  turn: Seat;
  ply: number;
  gravity: number;
  score: Record<Seat, number>;
  winner?: Seat | "draw";
  line: string[];
  last: string[];
};
export function begin(rules: Rules): Round {
  return {
    rules,
    board: new Map(rules.blocks.map((p) => [p, "#"])),
    turn: "X",
    ply: 0,
    gravity: rules.gravity,
    score: { X: 0, O: 0 },
    line: [],
    last: [],
  };
}
export const other = (s: Seat) => (s === "X" ? "O" : "X");
export const key = (x: number, y: number) => `${x},${y}`;
export const xy = (p: string) => p.split(",").map(Number);
export function grid(w: number, h: number, x = 0, y = 0) {
  return Array.from({ length: w * h }, (_, i) =>
    key(x + (i % w), y + Math.floor(i / w)),
  );
}
const axes = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
const steps = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];
function inside(r: Rules, x: number, y: number) {
  return (
    r.game === "infinite" || (x >= 0 && y >= 0 && x < r.width && y < r.height)
  );
}
export function landing(s: Round, p: string) {
  const r = s.rules;
  let [x, y] = xy(p);
  if (
    s.winner ||
    !Number.isSafeInteger(x) ||
    !Number.isSafeInteger(y) ||
    !inside(r, x, y)
  )
    return;
  if (r.opening && s.turn === "X") {
    const distance = Math.max(
      Math.abs(x - Math.floor(r.width / 2)),
      Math.abs(y - Math.floor(r.height / 2)),
    );
    if ((s.ply === 0 && distance !== 0) || (s.ply === 2 && distance < 2))
      return;
  }
  if (s.gravity >= 0) {
    const [dx, dy] = steps[s.gravity];
    if (dx) x = dx > 0 ? 0 : r.width - 1;
    if (dy) y = dy > 0 ? 0 : r.height - 1;
    if (s.board.has(key(x, y))) return;
    while (inside(r, x + dx, y + dy) && !s.board.has(key(x + dx, y + dy))) {
      x += dx;
      y += dy;
    }
  }
  const dest = key(x, y);
  if (!s.board.has(dest)) return dest;
}
function choices(s: Round) {
  const { width, height, game } = s.rules;
  if (game === "infinite") {
    const nearby = new Set<string>();
    for (const p of s.board.keys()) {
      const [x, y] = xy(p);
      for (const q of grid(3, 3, x - 1, y - 1))
        if (!s.board.has(q)) nearby.add(q);
    }
    return nearby.size ? [...nearby] : ["4,4"];
  }
  return [
    ...new Set(
      grid(width, height)
        .map((p) => landing(s, p))
        .filter((p): p is string => !!p),
    ),
  ];
}
function settle(s: Round) {
  const { width, height } = s.rules;
  const [dx, dy] = steps[s.gravity];
  const cells = grid(width, height);
  if (dx + dy > 0) cells.reverse();
  for (const p of cells) {
    const piece = s.board.get(p);
    if (!piece || piece === "#") continue;
    let [x, y] = xy(p);
    while (
      inside(s.rules, x + dx, y + dy) &&
      !s.board.has(key(x + dx, y + dy))
    ) {
      x += dx;
      y += dy;
    }
    s.board.delete(p);
    s.board.set(key(x, y), piece);
  }
}
function mark(s: Round, p: string) {
  const v = s.board.get(p);
  return v === "#" ? undefined : v?.mark;
}
function run(s: Round, p: string, seat: Seat, dx: number, dy: number) {
  const [x, y] = xy(p);
  const line = [p];
  for (const sign of [-1, 1]) {
    for (let i = sign; ; i += sign) {
      const q = key(x + dx * i, y + dy * i);
      if (mark(s, q) !== seat) break;
      line.push(q);
    }
  }
  return line;
}
function words(s: Round, p: string) {
  const [x, y] = xy(p);
  const found: string[][] = [];
  for (const [dx, dy] of axes)
    for (let i = -2; i <= 0; i++) {
      const cells = [i, i + 1, i + 2].map((j) => key(x + j * dx, y + j * dy));
      if (cells.every((q, j) => mark(s, q) === (j === 1 ? "O" : "S")))
        found.push(cells);
    }
  return found;
}
export function move(
  s: Round,
  p: string,
  letter: "S" | "O" = "S",
  second?: string,
): Round {
  const a = landing(s, p);
  const r = s.rules;
  const both = r.game === "sudden";
  const b = both && second ? landing(s, second) : undefined;
  if (!a || (both && !b)) return s;
  const actor = s.turn;
  const n: Round = {
    ...s,
    board: new Map(s.board),
    score: { ...s.score },
    line: [],
    last: [a],
    ply: s.ply + 1,
    turn: both ? "X" : other(actor),
  };
  n.board.set(a, { owner: actor, mark: r.sos ? letter : actor, born: n.ply });
  if (b) {
    if (a === b) n.board.set(a, "#");
    else {
      n.board.set(b, { owner: "O", mark: "O", born: n.ply });
      n.last.push(b);
    }
  }
  if (r.life || r.limit) {
    const own: string[] = [];
    for (const [q, v] of n.board) {
      if (v === "#") continue;
      if (r.life && n.ply - v.born >= r.life) n.board.delete(q);
      else if (v.owner === actor) own.push(q);
    }
    if (r.limit && own.length > r.limit)
      n.board.delete(
        own.reduce((old, q) => {
          const v = n.board.get(q),
            u = n.board.get(old);
          return v && u && v !== "#" && u !== "#" && v.born < u.born ? q : old;
        }),
      );
  }
  if (r.rotate) n.gravity = (n.gravity + 1) % 4;
  if (r.rotate || ((r.life || r.limit) && n.gravity >= 0)) {
    settle(n);
    n.last = [...n.board]
      .filter(([, v]) => v !== "#" && v.born === n.ply)
      .map(([q]) => q);
  }
  if (r.sos) {
    const hits = words(n, a);
    n.line = hits.flat();
    n.score[actor] += hits.length;
    if (hits.length) n.turn = actor;
  } else {
    const targets =
      n.gravity >= 0 || (r.exact && (r.limit || r.life))
        ? n.board.keys()
        : n.last;
    for (const q of targets) {
      const seat = mark(n, q);
      if (!seat || seat === "S") continue;
      for (const [dx, dy] of axes) {
        const line = run(n, q, seat, dx, dy);
        if (r.exact ? line.length === r.k : line.length >= r.k) {
          n.line.push(...line);
          n.winner = n.winner && n.winner !== seat ? "draw" : seat;
        }
      }
    }
  }
  if (!n.winner && r.game !== "infinite" && !choices(n).length) {
    n.winner =
      r.sos && n.score.X !== n.score.O
        ? n.score.X > n.score.O
          ? "X"
          : "O"
        : "draw";
  }
  if (!n.winner && (r.life || r.limit) && n.ply >= turnCap(r))
    n.winner = "draw";
  n.line = [...new Set(n.line)];
  return n;
}
export const turnCap = (r: Rules) => Math.max(60, r.width * r.height * 2);

export function computer(
  s: Round,
  seat = s.turn,
  difficulty: Difficulty = "hard",
) {
  if (
    difficulty === "easy" ||
    (difficulty === "medium" && Math.random() < 0.3)
  ) {
    const moves = choices(s);
    return {
      p: moves[Math.floor(Math.random() * moves.length)],
      letter:
        s.rules.sos && Math.random() < 0.5 ? ("O" as const) : ("S" as const),
    };
  }
  let best = -Infinity;
  let pick = { p: "", letter: "S" as "S" | "O" };
  const letters: ("S" | "O")[] = s.rules.sos ? ["S", "O"] : ["S"];
  for (const p of choices(s))
    for (const letter of letters) {
      const [x, y] = xy(p);
      let value = Math.random() * 0.2;
      if (s.rules.sos) {
        const trial = { ...s, board: new Map(s.board) };
        trial.board.set(p, { owner: seat, mark: letter, born: s.ply + 1 });
        value += 100 * words(trial, p).length;
      } else {
        if (s.rules.game !== "infinite")
          value -=
            0.01 *
            (Math.abs(x - (s.rules.width - 1) / 2) +
              Math.abs(y - (s.rules.height - 1) / 2));
        for (const who of [seat, other(seat)] as const)
          for (const [dx, dy] of axes) {
            const length = run(s, p, who, dx, dy).length;
            const win = s.rules.exact
              ? length === s.rules.k
              : length >= s.rules.k;
            value += win
              ? who === seat
                ? 1e6
                : 1e5
              : Math.min(1000, 3 ** length);
          }
        if (s.rules.rotate || s.rules.life || s.rules.limit) {
          const next = move(s, p);
          if (next.winner === seat) value += 1e8;
          if (next.winner === other(seat)) value -= 1e8;
        }
      }
      if (value > best) {
        best = value;
        pick = { p, letter };
      }
    }
  return pick;
}
