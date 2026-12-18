import { describe, expect, it } from "vitest";
import {
  bot,
  initial,
  legal,
  type Mode,
  modes,
  play,
  type Size,
  type State,
} from "../src/engine";

function sequence(mode: Mode, ...positions: number[]) {
  return positions.reduce(
    (state, position) => play(state, { position }),
    initial(mode),
  );
}

describe.each(modes)("%s", (mode) => {
  it("accepts each difficulty's move and preserves the input and JSON state", () => {
    const state = initial(mode);
    const snapshot = structuredClone(state);
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      const move = bot(state, difficulty);
      expect(legal(state)).toContainEqual(move);
      const after = play(state, move);
      expect(after.history).toEqual([move]);
      expect(JSON.parse(JSON.stringify(after))).toStrictEqual(after);
      expect(state).toStrictEqual(snapshot);
    }
  });
  it("rejects invalid positions", () => {
    const state = initial(mode);
    for (const position of [-1, 0.5, NaN, state.board.length]) {
      expect(() => play(state, { ...legal(state)[0], position })).toThrow();
    }
  });
  it("can finish using only enumerated moves and replay the history", () => {
    let state = initial(mode);
    for (let i = 0; i < state.board.length + 60 && !state.winner; i++) {
      const moves = legal(state);
      state = play(state, moves[(i * 17 + 3) % moves.length]);
    }
    expect(state.winner).toBeTruthy();
    expect(legal(state)).toEqual([]);
    expect(() => bot(state, "easy")).toThrow();
    expect(() => play(state, { position: 0 })).toThrow();
    expect(state.history.reduce(play, initial(mode))).toStrictEqual(state);
  });
});

it("distinguishes normal, reversed and shared marks", () => {
  expect(sequence("classic", 0, 3, 1, 4, 2)).toMatchObject({
    winner: "X",
    line: [0, 1, 2],
  });
  expect(sequence("misere", 0, 3, 1, 4, 2).winner).toBe("O");
  expect(sequence("notakto", 0, 1, 2).winner).toBe("O");
  expect(sequence("treblecross", 0, 12, 14, 13)).toMatchObject({
    winner: "O",
    line: [12, 13, 14],
  });
  expect(sequence("classic", 0, 1, 2, 4, 3, 5, 7, 6, 8).winner).toBe("tie");
  expect(() => sequence("classic", 0, 0)).toThrow();
});

it("requires a strictly larger available piece and consumes it", () => {
  const start = initial("coverup");
  expect(() => play(start, { position: 0 })).toThrow();
  const first = play(start, { position: 0, size: "M" });
  for (const size of ["S", "M"] as const)
    expect(() => play(first, { position: 0, size })).toThrow();
  const second = play(first, { position: 0, size: "L" });
  expect(second.board[0]).toEqual({ player: "O", size: "L" });
  expect(second.pieces.O.L).toBe(2);
  expect(first.pieces.O.L).toBe(3);
  expect(first.board[0]).toEqual({ player: "X", size: "M" });
});

it("passes when only one player can cover, then draws with unusable stock left", () => {
  const state = "3M 2L 5L 0S 3L 4M 7S 7M 6S 0M 1M 0L 8S 7L 1L"
    .split(" ")
    .reduce(
      (s, token) =>
        play(s, { position: Number(token[0]), size: token[1] as Size }),
      initial("coverup"),
    );
  expect(state.turn).toBe("X");
  expect(state.pieces.X.L).toBe(0);
  expect(() => play(state, { position: 6, size: "L" })).toThrow();
  expect(legal(state)).toEqual([
    { position: 6, size: "M" },
    { position: 8, size: "M" },
  ]);
  const end = play(state, { position: 6, size: "M" });
  expect(end.winner).toBe("tie");
  expect(end.pieces.O.S).toBe(2);
});

it("routes Ultimate moves, releases a closed target and highlights all three local wins", () => {
  const state = sequence("ultimate", 3, 27, 4, 36, 5);
  expect(state.small[0]).toBe("X");
  expect(state.next).toBe(5);
  expect(() => play(state, { position: 12 })).toThrow();
  const free = play(state, { position: 45 });
  expect(free.next).toBeNull();
  expect(() => play(free, { position: 0 })).toThrow();
  const end = [12, 28, 13, 37, 14, 46, 24, 56, 25, 65, 26].reduce(
    (s, position) => play(s, { position }),
    free,
  );
  expect(end.winner).toBe("X");
  expect(end.line).toEqual([3, 4, 5, 12, 13, 14, 24, 25, 26]);
  expect(free.small[1]).toBeNull();
});

it("draws Ultimate when the final small board ties", () => {
  const state: State = initial("ultimate");
  state.small = ["tie", "X", "O", "O", "X", "X", "X", "O", null];
  state.board.splice(72, 8, "X", "O", "X", "X", "O", "O", "O", "X");
  expect(play(state, { position: 80 }).winner).toBe("tie");
});

it("checks SOS in both diagonals and allows the middle O to finish", () => {
  for (const [a, b, c] of [
    [0, 9, 18],
    [7, 14, 21],
    [0, 1, 2],
    [0, 8, 16],
  ]) {
    const start = initial("sos");
    expect(() => play(start, { position: a })).toThrow();
    const state = play(play(start, { position: a, symbol: "S" }), {
      position: c,
      symbol: "S",
    });
    expect(bot(state, "hard")).toEqual({ position: b, symbol: "O" });
    expect(play(state, { position: b, symbol: "O" })).toMatchObject({
      winner: "X",
      line: [a, b, c],
    });
  }
});

it("counts exact winning windows without wrapping rows", () => {
  expect(sequence("four", 3, 0, 4, 10, 5, 11, 6).winner).toBeNull();
  expect(sequence("four", 4, 0, 8, 1, 12, 2, 16).line).toEqual([4, 8, 12, 16]);
  expect(sequence("gomoku9", 40, 0, 50, 1, 60, 2, 70, 3, 80).line).toEqual([
    40, 50, 60, 70, 80,
  ]);
});

it("normalizes gravity to landing cells and rejects full columns", () => {
  const state = sequence("gravity", 0, 4, 12, 8);
  expect(state.history.map((m) => m.position)).toEqual([12, 8, 4, 0]);
  expect(legal(state).map((m) => m.position)).toEqual([13, 14, 15]);
  expect(() => play(state, { position: 0 })).toThrow();
  expect(sequence("gravity", 0, 1, 0, 1, 0).line).toEqual([4, 8, 12]);
});

it("removes the oldest own mark before scoring and draws on move 60", () => {
  const cycle = [0, 1, 2, 3, 4, 5, 8];
  const before = sequence("vanish", ...cycle.slice(0, 6));
  expect(() => play(before, { position: 0 })).toThrow();
  const after = play(before, { position: 8 });
  expect(after.board[0]).toBeNull();
  expect(after.winner).toBeNull();
  const late = sequence(
    "vanish",
    ...Array.from({ length: 59 }, (_, i) => cycle[i % 7]),
  );
  expect(late.winner).toBeNull();
  expect(play(late, { position: cycle[59 % 7] }).winner).toBe("tie");
});

it("takes wins, blocks threats and avoids losing lines", () => {
  expect(bot(sequence("classic", 0, 3, 1, 4), "medium").position).toBe(2);
  expect(bot(sequence("classic", 0, 4, 1), "hard").position).toBe(2);
  expect(bot(sequence("gomoku", 0, 9, 1, 10, 2, 11, 3), "hard").position).toBe(
    4,
  );
  expect(bot(sequence("notakto", 0, 1), "hard").position).not.toBe(2);
});

it("recognizes exactly the 49 cube lines across three layers", () => {
  const start = initial("cube");
  expect(legal(start)).toHaveLength(27);
  let wins = 0;
  for (let a = 0; a < 27; a++) {
    for (let b = a + 1; b < 27; b++) {
      const state = initial("cube");
      state.board[a] = state.board[b] = "X";
      for (let c = b + 1; c < 27; c++) {
        if (!play(state, { position: c }).winner) continue;
        wins++;
        for (const stride of [1, 3, 9]) {
          const axis = (i: number) => Math.floor(i / stride) % 3;
          expect(axis(a) + axis(c)).toBe(2 * axis(b));
        }
      }
    }
  }
  expect(wins).toBe(49);
  const state = sequence("cube", 0, 1, 13, 3);
  expect(bot(state, "hard")).toEqual({ position: 26 });
  expect(play(state, { position: 26 }).line).toEqual([0, 13, 26]);
});

it("allows either Wild mark and awards the line to its finisher", () => {
  const start = initial("wild");
  expect(legal(start)).toHaveLength(18);
  expect(() => play(start, { position: 0 })).toThrow();
  expect(() => play(start, { position: 0, symbol: "S" })).toThrow();
  const state = play(play(start, { position: 0, symbol: "O" }), {
    position: 1,
    symbol: "O",
  });
  const move = bot(state, "hard");
  expect(move).toEqual({ position: 2, symbol: "O" });
  expect(play(state, move)).toMatchObject({ winner: "X", line: [0, 1, 2] });
});

it("enforces unique digits by parity and scores mixed lines totaling 15", () => {
  const start = initial("numerical");
  expect(legal(start)).toHaveLength(45);
  for (const digit of [undefined, 0, 2, 11, 1.5, NaN])
    expect(() => play(start, { position: 0, digit })).toThrow();
  const first = play(start, { position: 0, digit: 5 });
  expect(legal(first)).toHaveLength(32);
  expect(() => play(first, { position: 1, digit: 3 })).toThrow();
  const second = play(first, { position: 1, digit: 4 });
  expect(() => play(second, { position: 2, digit: 5 })).toThrow();
  expect(play(second, { position: 2, digit: 3 }).winner).toBeNull();
  const state = play(second, { position: 8, digit: 9 });
  const move = bot(state, "hard");
  expect(move).toEqual({ position: 2, digit: 6 });
  expect(play(state, move)).toMatchObject({ winner: "O", line: [0, 1, 2] });
});

function quantum(...pairs: [number, number][]) {
  return pairs.reduce(
    (state, [position, second]) => play(state, { position, second }),
    initial("quantum"),
  );
}

it("enumerates unordered pairs, rejecting invalid endpoints and extra fields", () => {
  const start = initial("quantum");
  expect(legal(start)).toHaveLength(36);
  for (const second of [undefined, 0, 9, -1, 1.5, NaN])
    expect(() => play(start, { position: 0, second })).toThrow();
  expect(() => play(start, { position: 0, second: 1, digit: 1 })).toThrow();
  expect(() => play(initial("classic"), { position: 0, second: 1 })).toThrow();
  expect(() => play(initial("sos"), { position: 0, symbol: "X" })).toThrow();
  expect(() =>
    play(initial("wild"), { position: 0, symbol: "X", digit: 1 }),
  ).toThrow();
});

it("collapses a cycle and its branches while preserving unrelated links", () => {
  const state = quantum([0, 1], [1, 2], [1, 3], [7, 8]);
  expect(state.board).toEqual(Array(9).fill(null));
  expect(state.links).toEqual(
    state.history.map((m, i) => ({ ...m, digit: i + 1 })),
  );
  const after = play(state, { position: 2, second: 0 });
  expect(after.board).toEqual([
    "X",
    "X",
    "O",
    "X",
    null,
    null,
    null,
    null,
    null,
  ]);
  expect(after.links).toEqual([{ position: 7, second: 8, digit: 4 }]);
  expect(state.links).toHaveLength(4);
  expect(after.board).toEqual(play(state, { position: 0, second: 2 }).board);
  expect(() => play(after, { position: 4, second: 1 })).toThrow();
  expect(after.history.reduce(play, initial("quantum"))).toStrictEqual(after);
});

it("resolves repeated pairs, simultaneous lines and the last free square", () => {
  const state = quantum([0, 3], [0, 3], [1, 4], [1, 4], [2, 5]);
  expect(play(state, { position: 2, second: 5 })).toMatchObject({
    winner: "tie",
    line: [],
    links: [],
  });
  const last = quantum(
    [0, 1],
    [0, 1],
    [2, 5],
    [2, 5],
    [3, 6],
    [3, 6],
    [7, 8],
    [7, 8],
  );
  expect(legal(last)).toEqual([{ position: 4 }]);
  expect(play(last, { position: 4 }).winner).toBe("tie");
});

it("finds a quantum collapse that completes a resolved row", () => {
  const state = quantum([0, 3], [0, 3], [1, 4], [1, 4], [2, 8]);
  expect(play(state, bot(state, "hard"))).toMatchObject({
    winner: "O",
    line: [0, 1, 2],
  });
});
