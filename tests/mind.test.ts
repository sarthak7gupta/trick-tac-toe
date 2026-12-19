import { describe, expect, it } from "vitest";
import {
  achieved,
  ballot,
  fresh,
  inspect,
  lines,
  predict,
  put,
  recall,
  release,
  resolveClaim,
  result,
  settle,
} from "../src/arcade/mind/rules";

describe("mind games", () => {
  it("recognizes every line for either player and ignores locked tiles", () => {
    for (const p of [1, 2])
      for (const line of lines)
        expect(result(line.reduce((b, i) => put(b, i, p), fresh()))).toBe(p);
    expect(result(Array(9).fill(-1))).toBe(0);
    expect(result(fresh())).toBeNull();
  });
  it("steals a challenged bluff and rewards a challenged truth", () => {
    expect(resolveClaim(1, true, true)).toEqual({ owner: 2, next: 2 });
    expect(resolveClaim(2, false, true)).toEqual({ owner: 2, next: 2 });
    for (const bluff of [true, false])
      expect(resolveClaim(1, bluff, false)).toEqual({ owner: 1, next: 2 });
  });
  it("only an exact prediction steals the mark", () => {
    expect(predict(1, 0, 0)).toBe(2);
    expect(predict(2, 4, 0)).toBe(2);
  });
  it("charges only the winner, including all-in bids and zero ties", () => {
    expect(settle([100, 100], 2, 90, 100)).toEqual({
      winner: 1,
      bank: [0, 100],
    });
    expect(settle([0, 100], 2, 0, 0)).toEqual({ winner: 2, bank: [0, 100] });
    expect(settle([40, 40], 1, 23, 23)).toEqual({ winner: 1, bank: [17, 40] });
  });
  it("restores both prisoners in their original squares", () => {
    expect(release([-1, 0, 0, 0, -1, 0, 1, 2, 1], [4, 0])).toEqual([
      1, 0, 0, 0, 2, 0, 1, 2, 1,
    ]);
  });
  it("awards private triples independently of alignment", () => {
    const board = [1, 2, 1, 2, 0, 0, 1, 0, 0];
    expect(result(board)).toBeNull();
    expect(achieved(board, 1, 0)).toBe(true);
    expect(achieved(board, 2, 1)).toBe(false);
    expect(achieved(board, 1, 3)).toBe(false);
  });
  it("a false accusation hands victory to the opponent", () => {
    expect(inspect(1, 3, 3)).toBe(1);
    expect(inspect(1, 3, 5)).toBe(2);
  });
  it("erases own marks and leaves enemy marks untouched", () => {
    const board = put(fresh(), 2, 1);
    expect(recall(board, 1, 2)).toEqual(fresh());
    expect(recall(board, 2, 2)).toEqual(board);
    expect(recall(board, 2, 0)[0]).toBe(2);
  });
  it("resolves sabotage before crew placement and rotates tie priority", () => {
    expect(ballot(fresh(), [2, 2, 2, 1], 1, 0)).toEqual(put(fresh(), 2, -1));
    expect(ballot(fresh(), [0, 4, 2], 1, 1)).toEqual([
      0, 0, 1, 0, -1, 0, 0, 0, 0,
    ]);
    expect(ballot(fresh(), [0, 4, 2], 1, 7)).toEqual([
      1, 0, 0, 0, -1, 0, 0, 0, 0,
    ]);
  });
});
