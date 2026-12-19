import { expect, it } from "vitest";
import {
  bounce,
  control,
  pinShot,
  pocket,
  shoot,
} from "../src/arcade/physics/flight";
import {
  cells,
  directions,
  drift,
  forecast,
  outcome,
  slide,
  swing,
  target,
  tipped,
  token,
  torque,
  weight,
} from "../src/arcade/physics/rules";

it("tilts packed rows without reversing or overlapping any pieces", () => {
  for (let mask = 0; mask < 512; mask++) {
    const board = cells
      .filter((i) => mask & (1 << i))
      .map((cell, i) => token(i, cell));
    for (const dir of directions) {
      const packed = slide(board, dir);
      expect(new Set(packed.map((t) => t.cell)).size).toBe(board.length);
      expect(slide(slide(board, dir, 1), dir, 1)).toEqual(packed);
    }
  }
});
it("moves one square with each forecast, stopping behind a neighbor", () => {
  const board = [token(0, 0), token(1, 1)];
  const first = slide(board, forecast(0), 1);
  expect(first.map((t) => t.cell)).toEqual([2, 1]);
  expect(slide(first, forecast(1), 1).map((t) => t.cell)).toEqual([4, 5]);
  expect(slide(first, "→", 1)).toEqual(first);
});
it("drifts from the edge without crossing a blocker", () => {
  expect(drift([], "↓", 1)).toBe(7);
  expect(drift([token(0, 4)], "↓", 1)).toBe(1);
  expect(drift([token(0, 1)], "↓", 1)).toBeUndefined();
  expect(drift([token(0, 4)], "←", 1)).toBe(5);
});
it("balances opposing weights and tips strictly above four", () => {
  expect(torque([token(0, 0, 2), token(1, 8, 2)])).toEqual({ x: 0, y: 0 });
  expect(tipped([token(0, 1, 4)])).toBe(false);
  expect(tipped([0, 4, 1].map((cell, i) => token(i, cell, weight(i))))).toBe(
    true,
  );
});
it("exposes all pendulum targets in every row", () => {
  for (const i of [0, 1, 2])
    expect(
      new Set(Array.from({ length: 50 }, (_, n) => target(swing(n * 100, i)))),
    ).toEqual(new Set([0, 1, 2]));
});
it("awards a contested square only to the nearest disc", () => {
  expect(
    control([
      { x: 51, y: 50, id: 0, side: "X" },
      { x: 98, y: 50, id: 1, side: "O" },
    ]),
  ).toEqual([token(0, 0)]);
});
it("transfers momentum, knocks off a rival and settles the shooter", () => {
  const frames = shoot(
    [{ id: 1, side: "O", x: 150, y: 150 }],
    2,
    150,
    0,
    100,
    false,
  );
  expect(frames.some((frame) => frame[0]?.y < 100)).toBe(true);
  expect(frames.at(-1)?.map((d) => d.side)).toEqual(["X"]);
});
it("allows bank shots only on the slingshot table", () => {
  expect(shoot([], 0, 260, 45, 50, false).at(-1)).toHaveLength(0);
  expect(shoot([], 0, 260, 45, 50, true).at(-1)?.[0].x).toBeLessThan(200);
});
it("deflects pinballs into all columns and diverts full pockets", () => {
  const cols = new Set<number>();
  for (let x = 20; x <= 280; x += 10) {
    const path = bounce(x, 0, 60);
    expect(path.at(-1)!.y).toBeGreaterThanOrEqual(206);
    if (x === 150) expect(path.some((p) => p.x !== x)).toBe(true);
    cols.add(Math.floor(path.at(-1)!.x / 100));
  }
  expect(cols.size).toBe(3);
  expect(pocket([token(0, 7), token(1, 4), token(2, 1)], 175)).toBe(8);
  expect(
    control(pinShot([], 0, 150, 0, 60).at(-1)!)[0].cell,
  ).toBeGreaterThanOrEqual(6);
});
it("scores a single line, simultaneous lines and the shot limit", () => {
  const line = [0, 1, 2].map((cell) => token(cell * 2, cell));
  expect(outcome(line)).toBe("X");
  expect(
    outcome([...line, ...[3, 4, 5].map((cell) => token(cell * 2 + 1, cell))]),
  ).toBe("draw");
  expect(outcome([], true)).toBe("draw");
});
