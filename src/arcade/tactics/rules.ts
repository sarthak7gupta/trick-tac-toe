export type Mode =
  | "tactical"
  | "kingdoms"
  | "chess"
  | "rps"
  | "elemental"
  | "evolution"
  | "supply"
  | "programmer";
export type Side = "X" | "O";
export const cards = [
  "shield",
  "teleport",
  "duplicate",
  "destroy",
  "steal",
] as const;
const chess = ["knight", "bishop", "rook"] as const;
export const rps = ["rock", "scissors", "paper"] as const;
export const elements = ["fire", "wind", "earth", "water"] as const;
type Card = (typeof cards)[number];
export type Action =
  | Card
  | (typeof chess)[number]
  | (typeof rps)[number]
  | (typeof elements)[number]
  | "place"
  | "move"
  | "fort"
  | "raid"
  | "cut";
export type Piece = { side: Side; kind: Action; age: number };
export type Move = { action: Action; from?: number; to: number };
export type Game = {
  mode: Mode;
  n: number;
  board: (Piece | null)[];
  turn: Side;
  ply: number;
  coins: Record<Side, number>;
  deck: Record<Side, Card[]>;
  result: Side | "draw" | null;
};
export function other(s: Side): Side {
  return s === "X" ? "O" : "X";
}
function shuffle() {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export function start(mode: Mode): Game {
  const n = mode === "supply" || mode === "kingdoms" ? 5 : 4;
  return {
    mode,
    n,
    board: Array(n * n).fill(null),
    turn: "X",
    ply: 0,
    coins: { X: 2, O: 2 },
    deck: { X: shuffle(), O: shuffle() },
    result: null,
  };
}
export function limit(mode: Mode) {
  return mode === "kingdoms" ? 24 : mode === "programmer" ? 8 : 60;
}
function near(n: number, a: number, b: number) {
  return (
    Math.abs((a % n) - (b % n)) +
      Math.abs(Math.floor(a / n) - Math.floor(b / n)) ===
    1
  );
}
function canMove(g: Game, a: number, b: number, p: Piece) {
  const dx = (b % g.n) - (a % g.n),
    dy = Math.floor(b / g.n) - Math.floor(a / g.n);
  if (g.mode === "evolution")
    return (
      p.age >= 2 &&
      Math.max(Math.abs(dx), Math.abs(dy)) === 1 &&
      (!g.board[b] || p.age >= 4)
    );
  if (p.kind === "knight") return Math.abs(dx * dy) === 2;
  if (p.kind === "bishop" ? Math.abs(dx) !== Math.abs(dy) : dx * dy !== 0)
    return false;
  const step = Math.sign(dx) + Math.sign(dy) * g.n;
  for (let i = a + step; i !== b; i += step) if (g.board[i]) return false;
  return true;
}
function home(g: Game, i: number, s: Side) {
  return s === "X" ? i < g.n : i >= g.board.length - g.n;
}
export function connected(g: Game, s: Side) {
  const seen = new Set<number>();
  g.board.forEach((p, i) => {
    if (p?.side === s && home(g, i, s)) seen.add(i);
  });
  for (const i of seen)
    g.board.forEach((p, j) => {
      if (p?.side === s && near(g.n, i, j)) seen.add(j);
    });
  return seen;
}
export function moves(g: Game) {
  const out: Move[] = [];
  if (g.result || g.mode === "programmer") return out;
  const { board, turn: s, mode, n } = g;
  const hand = g.deck[s].slice(0, 3);
  const own = board.flatMap((p, i) => (p?.side === s ? [i] : []));
  board.forEach((p, to) => {
    const add = (action: Action, from?: number) =>
      out.push({ action, to, from });
    const adjacent = own.some((i) => near(n, i, to));
    if (mode === "chess") {
      if (own.length < 3) {
        if (!p)
          for (const k of chess)
            if (!own.some((i) => board[i]?.kind === k)) add(k);
      } else if (!p)
        for (const i of own) if (canMove(g, i, to, board[i]!)) add("move", i);
    } else if (mode === "rps" || mode === "elemental") {
      const cycle: readonly Action[] = mode === "rps" ? rps : elements;
      cycle.forEach((k, i) => {
        if (!p || (p.side !== s && p.kind === cycle[(i + 1) % cycle.length]))
          add(k);
      });
    } else if (mode === "supply") {
      if (!p && (home(g, to, s) || adjacent)) add("place");
      if (p && p.side !== s && adjacent) add("cut");
    } else if (mode === "kingdoms") {
      if (!p && (!own.length || adjacent)) add("place");
      if (p?.side === s && p.kind !== "fort" && g.coins[s] >= 2) add("fort");
      if (p && p.side !== s && adjacent && g.coins[s] >= 3) add("raid");
    } else {
      if (!p) add("place");
      if (mode === "evolution" && p?.side !== s) {
        for (const i of own) if (canMove(g, i, to, board[i]!)) add("move", i);
      }
      if (mode === "tactical")
        for (const k of hand) {
          if (k === "shield" && p?.side === s && p.kind !== "shield") add(k);
          if (
            (k === "destroy" || k === "steal") &&
            p &&
            p.side !== s &&
            p.kind !== "shield"
          )
            add(k);
          if (!p && (k === "duplicate" || k === "teleport"))
            for (const i of own)
              if (k === "teleport" || near(n, i, to)) add(k, i);
        }
    }
  });
  return out;
}
export function line(g: Game, s: Side) {
  const len = g.mode === "chess" ? 3 : 4;
  return g.board.some(
    (p, i) =>
      p?.side === s &&
      [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ].some(([x, y]) => {
        const end = (i % g.n) + x * (len - 1);
        if (end < 0 || end >= g.n) return false;
        for (let j = 1; j < len; j++)
          if (g.board[i + j * (x + y * g.n)]?.side !== s) return false;
        return true;
      }),
  );
}
export function score(g: Game, s: Side) {
  return g.board.filter((p) => p?.side === s).length;
}
function majority(g: Game): Game["result"] {
  const diff = score(g, "X") - score(g, "O");
  return diff === 0 ? "draw" : diff > 0 ? "X" : "O";
}
export function mark(side: Side, kind: Action = "place"): Piece {
  return { side, kind, age: 0 };
}
export function play(g: Game, m: Move): Game {
  if (
    !moves(g).some(
      (a) => a.action === m.action && a.from === m.from && a.to === m.to,
    )
  )
    return g;
  const { to, from, action: k } = m;
  const s = g.turn,
    opp = other(s);
  const next: Game = {
    ...g,
    board: g.board.slice(),
    turn: opp,
    ply: g.ply + 1,
    coins: { ...g.coins },
    deck: { ...g.deck },
  };
  const b = next.board;
  if (g.mode === "tactical") next.deck[s] = g.deck[s].filter((c) => c !== k);
  if (g.mode === "kingdoms")
    next.coins[s] += k === "fort" ? -2 : k === "raid" ? -3 : 1;
  if (from !== undefined && k !== "duplicate") {
    b[to] = b[from];
    b[from] = null;
  } else if (k === "destroy" || k === "cut") b[to] = null;
  else if (k === "raid" && b[to]?.kind === "fort") b[to] = mark(opp);
  else
    b[to] = mark(
      s,
      k === "duplicate" || k === "raid" || k === "steal" ? "place" : k,
    );
  if (g.mode === "evolution")
    next.board = b.map((p) =>
      p?.side === opp ? { ...p, age: Math.min(4, p.age + 1) } : p,
    );
  if (g.mode === "supply") {
    const alive = connected(next, opp);
    b.forEach((p, i) => {
      if (p?.side === opp && !alive.has(i)) b[i] = null;
    });
    if (home(g, to, opp) && k === "place") next.result = s;
  } else if (g.mode !== "kingdoms" && line(next, s)) next.result = s;
  if (!next.result && (next.ply >= limit(g.mode) || !moves(next).length))
    next.result = g.mode === "kingdoms" ? majority(next) : "draw";
  return next;
}
export function resolve(g: Game, x: number[], o: number[]): Game {
  if (g.mode !== "programmer" || g.result) return g;
  const size = Math.min(3, g.board.filter((p) => !p).length);
  if (
    [x, o].some(
      (q) =>
        q.length !== size ||
        new Set(q).size !== size ||
        q.some((i) => !Number.isInteger(i) || g.board[i] !== null),
    )
  )
    return g;
  const next: Game = { ...g, board: g.board.slice(), ply: g.ply + 1 };
  for (let i = 0; i < size; i++) {
    if (x[i] === o[i]) continue;
    if (!next.board[x[i]]) next.board[x[i]] = mark("X");
    if (!next.board[o[i]]) next.board[o[i]] = mark("O");
    const a = line(next, "X"),
      b = line(next, "O");
    if (a || b) {
      next.result = a && b ? "draw" : a ? "X" : "O";
      break;
    }
  }
  if (!next.result && (next.ply >= limit(g.mode) || next.board.every(Boolean)))
    next.result = majority(next);
  return next;
}
