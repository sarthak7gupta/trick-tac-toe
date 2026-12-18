import {
  initial,
  legal,
  type Mode,
  type Move,
  play,
  type State,
} from "./engine";

export function describe(move: Move) {
  return [
    move.digit ?? move.size ?? move.symbol,
    `#${move.position + 1}`,
    move.second === undefined ? "" : `+ #${move.second + 1}`,
  ]
    .filter(Boolean)
    .join(" ");
}

import type { EndReason, Result } from "./match";
import { variant } from "./registry";
export type ReplayState = State & { reason?: EndReason };
export function withEnding(
  board: State,
  ending?: Result["ending"],
): ReplayState {
  if (!ending) return board;
  if (
    board.winner ||
    !["X", "O"].includes(ending.winner) ||
    !["timeout", "forfeit"].includes(ending.reason) ||
    (ending.reason === "timeout" && ending.winner === board.turn)
  )
    throw new Error("Invalid replay ending");
  return { ...board, reason: ending.reason, winner: ending.winner };
}
export function encodeReplay(state: ReplayState) {
  const code = encodeMoves(state);
  return state.reason ? `v3!${state.reason}!${state.winner}!${code}` : code;
}
function encodeMoves({ mode, history, seed }: State) {
  if (variant(mode))
    return [
      `${mode}~${seed ?? 0}`,
      ...history.map((m) =>
        [m.position, m.second, m.digit, m.symbol, m.size]
          .join(",")
          .replace(/,+$/, ""),
      ),
    ].join(".");
  return [
    mode === "gomoku" ? "gomoku15" : mode,
    ...history.map((m) =>
      [m.position, m.second ?? "", m.symbol ?? m.size ?? m.digit ?? ""]
        .join(",")
        .replace(/,+$/, ""),
    ),
  ].join(".");
}

export function decodeReplay(value: string) {
  if (value.length > 16384) return null;
  try {
    const header = /^v3!(timeout|forfeit)!([XO])!/.exec(value);
    const [id, ...moves] = value.slice(header?.[0].length ?? 0).split(".");
    const [name, raw] = id.split("~");
    const mode =
      name === "gomoku" ? "gomoku9" : name === "gomoku15" ? "gomoku" : name;
    const seed = Number(raw ?? 0);
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)
      return null;
    if ((!header && !moves.length) || moves.length > 1024) return null;
    let state = initial(mode as Mode, seed);
    for (const code of moves) {
      if (variant(mode)) {
        const [pos, second, digit, symbol, size] = code.split(",");
        const move: Move = { position: Number(pos) };
        if (second) move.second = Number(second);
        if (digit) move.digit = Number(digit);
        if (symbol) move.symbol = symbol as Move["symbol"];
        if (size) move.size = size as Move["size"];
        state = play(state, move);
        continue;
      }
      const [pos, other, piece] = code.split(",");
      const move: Move = { position: Number(pos) };
      if (other) move.second = Number(other);
      if (piece) {
        if (mode === "coverup") move.size = piece as Move["size"];
        else if (mode === "numerical") move.digit = Number(piece);
        else move.symbol = piece as Move["symbol"];
      }
      state = play(state, move);
    }
    const result = withEnding(
      state,
      header
        ? { reason: header[1] as EndReason, winner: header[2] as "X" | "O" }
        : undefined,
    );
    return encodeReplay(result) === value.replace(/^gomoku\./, "gomoku9.")
      ? result
      : null;
  } catch {
    return null;
  }
}

function unsafe(next: State, player: State["turn"]) {
  if (next.winner) return next.winner !== "tie" && next.winner !== player;
  return (
    next.turn !== player &&
    legal(next).some((m) => play(next, m).winner === next.turn)
  );
}

// Report only provable one-turn tactics and only suggest legal alternatives.
export function analyze({ mode, history, seed }: State) {
  let board = initial(mode, seed);
  const notes = [];
  for (const [step, move] of history.entries()) {
    const before = board;
    board = play(before, move);
    if (board.winner === before.turn) continue;
    const moves = legal(before);
    const win = moves.find((m) => play(before, m).winner === before.turn);
    if (win)
      notes.push({
        step,
        player: before.turn,
        move,
        better: win,
        reason: "missed" as const,
      });
    else if (unsafe(board, before.turn)) {
      const safe = moves.find((m) => !unsafe(play(before, m), before.turn));
      if (safe)
        notes.push({
          step,
          player: before.turn,
          move,
          better: safe,
          reason: "exposed" as const,
        });
    }
  }
  return notes;
}
