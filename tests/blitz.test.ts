import { expect, it } from "vitest";
import { challenge, remaining, rotation } from "../src/arcade/blitz";
import { legal, play } from "../src/engine";

it("rotates playable one-move wins even on repeated unlucky draws", () => {
  let seed = 11;
  for (const rng of [
    () => 0,
    () => 0.999,
    () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    },
  ]) {
    for (let i = 0; i < 60; i++) {
      const s = challenge(i, rng);
      expect(s.mode).toBe(rotation[i % rotation.length]);
      expect(legal(s).some((m) => play(s, m).winner === s.turn)).toBe(true);
    }
  }
});
it("expires at the deadline after backgrounding", () => {
  expect([0, 59999, 60000, 90000].map((now) => remaining(60000, now))).toEqual([
    60, 1, 0, 0,
  ]);
});
