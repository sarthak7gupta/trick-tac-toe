import { expect, it } from "vitest";
import { entrant, events, standings } from "../src/arcade/decathlon";
import { initial, legal, play } from "../src/engine";

it("plays ten distinct rounds and credits alternating starters", () => {
  expect(new Set(events).size).toBe(10);
  expect(entrant(1, "O")).toBe(1);
  expect(standings(["X", "O", "tie", "X"])).toEqual([5, 3]);
  expect(standings(events.map(() => "X"))).toEqual([10, 10]);
  const results = events.map((mode) => {
    let state = initial(mode);
    while (!state.winner && state.history.length < 100)
      state = play(state, legal(state)[0]);
    expect(state.winner).toBeTruthy();
    return state.winner!;
  });
  const [a, b] = standings(results);
  expect(a + b).toBe(20);
});
