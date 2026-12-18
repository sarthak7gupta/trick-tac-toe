import { describe, expect, it } from "vitest";
import {
  type Board,
  board,
  bracket,
  counts,
  edge,
  modes,
  place,
} from "../src/party";

const play = (b: Board, ...moves: number[]) =>
  moves.reduce((state, i) => place(state, i), b);

describe("party table", () => {
  it("requires four, supports a diagonal gap and freezes the result", () => {
    const b = play(board("triple"), 4, 0, 1, 8, 2, 3, 16, 5, 6);
    expect(b.winner).toBeNull();
    const end = place(b, 12);
    expect(end.line).toEqual([16, 12, 8, 4]);
    expect(place(end, 7)).toBe(end);
    expect(b.cells[12]).toEqual([-1]);
  });
  it("starts in four corners and connects four", () => {
    const b = board("corners");
    expect([0, 4, 24, 20].map((i) => b.cells[i][0])).toEqual([0, 1, 2, 3]);
    expect(play(b, 1, 5, 6, 7, 2, 8, 9, 10, 3).winner).toBe(0);
  });
  it("spends a triple to eliminate only the next rival", () => {
    const b = play(board("battle"), 16, 29, 18, 17, 32, 25, 15);
    expect(b.active).toEqual([0, 2]);
    expect(b.turn).toBe(2);
    expect(b.winner).toBeNull();
  });
  it("alternates teammates sharing the same winning line", () => {
    const b = play(board("teams"), 0, 3, 1, 4);
    expect(b.turn).toBe(0);
    expect(place(b, 2).winner).toBe(0);
  });
  it("allows nested sizes but rejects overwrites and allows increasing lines", () => {
    const b = place(play(board("royale"), 0, 4), 1, 1);
    expect(place(b, 1, 1)).toBe(b);
    expect(place(place(b, 4, 1), 2, 2).winner).toBe(0);
    const stack = place(place(place(b, 4, 1), 0, 1), 3, 2);
    expect(place(stack, 0, 2).winner).toBe(0);
    expect(play(board("royale"), 0, 1, 4, 2, 8).winner).toBe(0);
  });
  it("shrinks after complete laps, eliminates only lost players and skips them", () => {
    const b = play(board("battle"), 0, 8, 9, 1, 16, 17);
    expect(b.inset).toBe(1);
    expect(b.active).toEqual([1, 2]);
    expect(b.turn).toBe(1);
    expect(place(b, 0)).toBe(b);
    const end = play(b, 10, 11, 15, 18);
    expect(end.inset).toBe(2);
    expect(end.active).toEqual([1, 2]);
    expect(end.turn).toBe(1);
  });
  it("handles simultaneous elimination and last survivor", () => {
    expect(play(board("battle"), 0, 1, 2, 3, 4, 5).winner).toBe(-1);
    expect(play(board("battle"), 0, 1, 2, 3, 24, 5).winner).toBe(1);
  });
  it("rotates draw starters and advances entrants by group", () => {
    expect(play(board("classic"), 0, 1, 2, 4, 3, 5, 7, 6, 8).winner).toBe(-1);
    expect(play(board("classic", 2, 1), 0, 3, 1, 4, 2).winner).toBe(1);
    expect(bracket("teams", 4, [1, 2])).toEqual([
      [0, 1],
      [2, 3],
      [1, 2],
    ]);
    expect(bracket("triple", 3, [0, 4, 8])[3]).toEqual([0, 4, 8]);
  });
  it("finishes legal games across every seat count", () => {
    for (const mode of modes)
      for (const n of counts[mode]) {
        let b = board(mode, n, n - 1);
        for (let i = 0; i < 49 && b.winner === null; i++) {
          expect(b.active).toContain(b.turn);
          const cell = b.cells.findIndex(
            (c, k) => edge(b.width, k) >= b.inset && c.includes(-1),
          );
          expect(cell).toBeGreaterThanOrEqual(0);
          b = place(b, cell, b.cells[cell].indexOf(-1));
        }
        expect(b.winner).not.toBeNull();
      }
  });
});
