import {
  type BaseMode,
  fresh,
  initial,
  legal,
  type Mode,
  type Move,
  type Player,
  play,
  type State,
} from "./engine";

import { variant } from "./registry";
export type Difficulty = "easy" | "medium" | "hard";
export type EndReason = "forfeit" | "timeout";
export type Match = {
  reason?: EndReason;
  id: string;
  state: State;
  kind: "ai" | "local" | "online";
  difficulty: Difficulty;
  adaptive?: boolean;
  usedLowerLevel?: boolean;
  humanSeat?: Player;
  bestOf: 1 | 3;
  score: Record<Player, number>;
  round: number;
};
export function advance(match: Match, move: Move): Match {
  const state = play(match.state, move);
  const score = { ...match.score };
  if (state.winner && state.winner !== "tie") score[state.winner]++;
  const lower =
    match.kind === "ai" &&
    match.state.turn !== (match.humanSeat ?? "X") &&
    match.difficulty !== "hard";
  return { ...match, state, score, ...(lower ? { usedLowerLevel: true } : {}) };
}
export function seriesOver({ score, bestOf }: Match) {
  return Math.max(score.X, score.O) >= Math.ceil(bestOf / 2);
}
export function restart(match: Match): Match {
  return {
    ...match,
    usedLowerLevel: false,
    state: fresh(match.state.mode),
    round: match.round + 1,
    score:
      match.bestOf === 1 || seriesOver(match) ? { X: 0, O: 0 } : match.score,
  };
}
export function reconstruct(mode: Mode, history: Move[], seed = 0) {
  return history.reduce(play, initial(mode, seed));
}
export function daily(day: number) {
  const types: Mode[] = [
    "classic",
    "four",
    "gravity",
    "gomoku9",
    "sos",
    "treblecross",
    "vanish",
  ];
  const mode = types[day % types.length];
  let seed = day;
  function pick(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed * n) / 4294967296);
  }
  let state = initial(mode);
  for (let i = 0; i < 120; i++) {
    const moves = legal(state);
    if (moves.some((move) => play(state, move).winner === state.turn))
      return state;
    const next = play(state, moves[pick(moves.length)]);
    state = next.winner ? initial(mode) : next;
  }
  return reconstruct(
    "classic",
    [0, 3, 1, 8].map((position) => ({ position })),
  );
}
export type Result = {
  ending?: { reason: EndReason; winner: Player };
  id: string;
  mode: Mode;
  history: Move[];
  seed?: number;
  version?: number;
  date: number;
  kind: Match["kind"];
  outcome: "wins" | "losses" | "draws";
};
export type Stats = {
  version?: number;
  wins: number;
  losses: number;
  draws: number;
  variants: Mode[];
  expert: boolean;
  recent: Result[];
  lastPuzzle: number;
};
export const blank: Stats = {
  version: 2,
  wins: 0,
  losses: 0,
  draws: 0,
  variants: [],
  expert: false,
  recent: [],
  lastPuzzle: -1,
};
export function record(
  stats: Stats,
  match: Match,
  seat: Player,
  date: number,
): Stats {
  const { id, round, state, kind, difficulty } = match;
  const key = `${id}-${round}`;
  if (!state.winner || stats.recent.some((item) => item.id === key))
    return stats;
  const outcome =
    state.winner === "tie"
      ? "draws"
      : state.winner === seat
        ? "wins"
        : "losses";
  const entry: Result = {
    id: key,
    mode: state.mode,
    history: state.history,
    seed: state.seed,
    version: 3,
    ...(match.reason && state.winner !== "tie"
      ? { ending: { reason: match.reason, winner: state.winner } }
      : {}),
    date,
    kind,
    outcome,
  };
  return {
    ...stats,
    [outcome]: stats[outcome] + 1,
    variants: [...new Set([...stats.variants, state.mode])],
    expert:
      stats.expert ||
      (kind === "ai" &&
        difficulty === "hard" &&
        !match.usedLowerLevel &&
        outcome === "wins"),
    recent: [entry, ...stats.recent].slice(0, 30),
  };
}

export function adapt(stats: Stats, mode: Mode): Difficulty {
  const recent = stats.recent
    .filter((item) => item.kind === "ai" && item.mode === mode)
    .slice(0, 5);
  const score = recent.reduce(
    (sum, item) =>
      sum + (item.outcome === "wins" ? 1 : item.outcome === "losses" ? -1 : 0),
    0,
  );
  return score >= 2 ? "hard" : score <= -2 ? "easy" : "medium";
}

// Each position is one move away from demonstrating the variant's rule.
export function lesson(mode: Mode) {
  const game = variant(mode);
  if (game) {
    const moves = game.example ?? [legal(initial(mode))[0]];
    const state = reconstruct(mode, moves.slice(0, -1));
    return { state, target: moves[moves.length - 1] };
  }
  const sequence: Record<BaseMode, number[]> = {
    cube: [0, 1, 13, 2, 26],
    wild: [0, 1, 2],
    numerical: [0, 3, 1, 4, 2],
    quantum: [0, 3, 1, 4, 0],
    classic: [0, 3, 1, 4, 2],
    four: [0, 5, 1, 6, 2, 7, 3],
    gravity: [0, 3, 1, 3, 2],
    gomoku: [0, 15, 1, 16, 2, 17, 3, 18, 4],
    gomoku9: [0, 9, 1, 10, 2, 11, 3, 12, 4],
    coverup: [0, 2, 1, 5, 2],
    sos: [9, 18, 27],
    treblecross: [4, 6, 5],
    misere: [0, 3, 1, 8, 4],
    notakto: [0, 1, 4],
    ultimate: [1, 9, 2, 18, 0],
    vanish: [8, 6, 1, 3, 2, 4, 0],
  };
  const moves = sequence[mode as BaseMode].map((position, i): Move => {
    if (mode === "wild") return { position, symbol: "X" };
    if (mode === "numerical") return { position, digit: [1, 4, 9, 2, 5][i] };
    if (mode === "quantum") return { position, second: [1, 4, 2, 5, 2][i] };
    if (mode === "coverup") return { position, size: i === 4 ? "M" : "S" };
    if (mode === "sos") return { position, symbol: i === 1 ? "O" : "S" };
    return { position };
  });
  const state = reconstruct(mode, moves.slice(0, -1));
  const result = play(state, moves[moves.length - 1]);
  return { state, target: result.history[result.history.length - 1] };
}
