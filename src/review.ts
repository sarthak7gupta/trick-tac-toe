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

export function encodeReplay({ mode, history }: State) {
  return [
    mode,
    ...history.map((m) =>
      [m.position, m.second ?? "", m.symbol ?? m.size ?? m.digit ?? ""]
        .join(",")
        .replace(/,+$/, ""),
    ),
  ].join(".");
}

export function decodeReplay(value: string) {
  if (value.length > 1024) return null;
  try {
    const [mode, ...moves] = value.split(".");
    if (!moves.length || moves.length > 81) return null;
    let state = initial(mode as Mode);
    for (const code of moves) {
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
    return encodeReplay(state) === value ? state : null;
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
export function analyze({ mode, history }: State) {
  let board = initial(mode);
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
