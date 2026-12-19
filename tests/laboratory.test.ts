import { expect, it } from "vitest";
import {
  example,
  labHash,
  landing,
  readLab,
  setup,
  step,
} from "../src/arcade/laboratory";

const basic = { ...example, gravity: 0, portals: 0, goal: 3 };
it("accepts only canonical compatible configurations", () => {
  const hash = labHash(example);
  expect(readLab(hash)).toEqual(example);
  for (const bad of [
    `${hash}.0`,
    `${hash}x`,
    "#lab=",
    hash.replace("1.", "2."),
    labHash({ ...example, size: 3 }),
    labHash({ ...basic, size: 3, players: 4, rocks: 1 }),
    labHash({ ...example, timer: 6 }),
    labHash({ ...example, wrap: 2 }),
  ])
    expect(readLab(bad)).toBeNull();
});
it("resolves gravity and portals before placement and consumes a bomb once", () => {
  const s = setup(example, 0);
  expect(landing(example, s, 0)).toBe(24);
  const a = step(example, s, 0, false, 1);
  expect(a.board[24]).toBe(1);
  const b = step(example, a, 24, true, 2);
  expect(b.board[24]).toBe(0);
  const d = step(example, b, 1, false, 3);
  expect(step(example, d, 21, true, 4)).toBe(d);
});
it("handles wrapped wins and freezes completed games", () => {
  const r = { ...basic, wrap: 1 };
  const s = [4, 5, 0, 6, 1].reduce(
    (a, i) => step(r, a, i, false, 0),
    setup(r, 0),
  );
  expect(s.line).toEqual([4, 0, 1]);
  expect(s.result).toBe(1);
  expect(step(r, s, 3, false, 0)).toBe(s);
});
it("removes oldest marks and respects blocked squares", () => {
  const r = { ...basic, rocks: 1 };
  const s = setup(r, 0);
  expect(step(r, s, 12, false, 0)).toBe(s);
  const a = [0, 1, 3, 4, 7, 8, 10].reduce((a, i) => step(r, a, i, false, 0), s);
  expect(a.board[0]).toBe(0);
  expect(a.order).toHaveLength(6);
});
it("skips expired seats, rotates four players and triggers the fifth turn event", () => {
  const r = { ...basic, players: 4, timer: 5, storm: 1 };
  const s = step(r, setup(r, 0), 0, false, 5000);
  expect(s.order).toEqual([]);
  expect(s.turn).toBe(2);
  const a = [1, 2, 3, 4].reduce(
    (a, i) => step(r, a, i, false, 5001, () => 0),
    s,
  );
  expect(a.turn).toBe(2);
  expect(a.event).toBe(1);
  expect(a.board[1]).toBe(0);
});
