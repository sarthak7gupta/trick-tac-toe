import { describe, expect, it } from "vitest";
import { initial, legal, type Move, play } from "../src/engine";
import type { puzzles } from "../src/puzzles";

function game(mode: keyof typeof puzzles, ...moves: (number | Move)[]) {
  return moves.reduce<ReturnType<typeof initial>>(
    (state, m) => play(state, typeof m === "number" ? { position: m } : m),
    initial(mode),
  );
}

describe("Crossing Lines", () => {
  it("requires a single shared hole", () => {
    expect(legal(initial("checklines"))).toHaveLength(11);
    expect(game("checklines", 0, 3, 1, 7, 2, 8, 6, 11, 12).winner).toBe("X");
    expect(game("checklines", 0, 7, 1, 8, 2, 11, 3).winner).toBeNull();
  });
  it("slides only adjacent pieces belonging to the actor into the gap", () => {
    const state = game("checklines", 0, 7, 1, 8, 2, 11, 3, 13, 6, 14);
    expect(legal(state)).toEqual([{ position: 6, second: 12 }]);
    const after = play(state, { position: 6, second: 12 });
    expect(after.board[6]).toBeNull();
    expect(after.board[12]).toBe("X");
  });
});
it("uses the numbers on the cards, not their board positions", () => {
  expect(game("pick15", 0, 3, 1, 4, 2).winner).toBeNull();
  expect(game("pick15", 0, 1, 5, 2, 7).winner).toBe("X");
});
it("finds a shared letter in eat, bits and lot", () => {
  expect(game("words", 0, 1, 4, 2, 8).winner).toBe("X");
  expect(game("words", 0, 1, 3, 2, 6).winner).toBe("X");
  expect(game("words", 0, 1, 3, 2, 5).winner).toBeNull();
});
it("permits gaps in quick selections and awards the last cell", () => {
  const open = initial("quick");
  expect(legal(open)).toHaveLength(33);
  expect(legal(open)).not.toContainEqual({ position: 0, digit: 17 });
  const state = game(
    "quick",
    { position: 0, digit: 5 },
    { position: 3, digit: 56 },
    { position: 6, digit: 448 },
  );
  expect(legal(state)).toEqual([{ position: 1, digit: 2 }]);
  expect(play(state, { position: 1, digit: 2 }).winner).toBe("O");
});
it("replays the same coin flips and allows consecutive turns", () => {
  const start = initial("randomturn", 1);
  const next = play(start, { position: 0 });
  expect(next.turn).toBe("X");
  expect(next.seed).toBe(1);
  expect(play(start, { position: 0 })).toEqual(next);
  expect(play({ ...start, seed: 1000 }, { position: 0 }).turn).toBe("O");
});
it("closes completed boards and loses only on the third", () => {
  const first = game("multina", 0, 1, 2);
  expect(first.winner).toBeNull();
  expect(legal(first)).toHaveLength(18);
  expect(game("multina", 0, 1, 2, 9, 10, 11, 18, 19, 20).winner).toBe("O");
});
it("ignores cross-layer lines but loses immediately on one board", () => {
  expect(game("suddenna", 0, 9, 18).winner).toBeNull();
  expect(game("suddenna", 9, 10, 11).winner).toBe("O");
});
it("scores every new SOS once and retains the turn", () => {
  const before = game(
    "scoring",
    ...[1, 8, 10, 17].map((position) => ({ position, symbol: "S" as const })),
  );
  const after = play(before, { position: 9, symbol: "O" });
  expect(after.data).toEqual([2, 0]);
  expect(before.data).toEqual([0, 0]);
  expect(after.turn).toBe("X");
  const next = play(after, { position: 63, symbol: "S" });
  expect(next.data).toEqual([2, 0]);
  expect(next.turn).toBe("O");
});
it("compares scores only once the SOS board fills", () => {
  const state = initial("scoring");
  state.board.fill("S");
  state.board[0] = null;
  expect(play(state, { position: 0, symbol: "S" }).winner).toBe("tie");
  expect(
    play({ ...state, data: [1, 3] }, { position: 0, symbol: "S" }).winner,
  ).toBe("O");
});
it("requires two lines for X and one for O", () => {
  expect(game("double", 0, 4, 1, 5, 2).winner).toBeNull();
  expect(game("double", 0, 4, 1, 5, 2, 3).winner).toBe("O");
  expect(game("double", 0, 4, 1, 5, 2, 7, 3, 8, 6).winner).toBe("X");
});
it.each([
  "X",
  "O",
] as const)("loses when completing a wild %s line", (symbol) => {
  expect(
    game("wildmisere", ...[0, 1, 2].map((position) => ({ position, symbol })))
      .winner,
  ).toBe("O");
});
