import { expect, it } from "vitest";
import { initial, legal, play } from "../src/engine";
import {
  advance,
  blank,
  daily,
  type Match,
  reconstruct,
  record,
  restart,
  seriesOver,
} from "../src/match";

it("makes deterministic solvable daily boards", () => {
  for (let day = 20000; day < 20035; day++) {
    const state = daily(day);
    expect(state).toEqual(daily(day));
    expect(legal(state).some((m) => play(state, m).winner === state.turn)).toBe(
      true,
    );
  }
});
it("scores rounds once and resets a completed series", () => {
  const start: Match = {
    id: "one",
    state: initial("classic"),
    kind: "ai",
    difficulty: "hard",
    round: 1,
    score: { X: 0, O: 0 },
    bestOf: 3,
  };
  const win = (match: Match) =>
    [0, 3, 1, 4, 2].reduce((m, position) => advance(m, { position }), match);
  const first = win(start),
    second = win(restart(first));
  expect(seriesOver(first)).toBe(false);
  expect(seriesOver(second)).toBe(true);
  expect(restart(second).score.X).toBe(0);
  expect(reconstruct("classic", second.state.history)).toEqual(second.state);
  const stats = record(record(blank, first, "X", 1), first, "X", 2);
  expect(stats.wins).toBe(1);
  expect(stats.expert).toBe(true);
});

import { modes } from "../src/engine";
import { lesson } from "../src/match";
import { variant } from "../src/registry";

it.each(modes)("demonstrates a legal %s move", (mode) => {
  const { state, target } = lesson(mode);
  expect(legal(state)).toContainEqual(target);
  const result = play(state, target);
  if (variant(mode))
    expect(result.history.length).toBe(state.history.length + 1);
  else if (mode === "ultimate") expect(result.small[0]).toBe("X");
  else if (mode === "notakto" || mode === "misere")
    expect(result.winner).toBeNull();
  else expect(result.winner).toBe(state.turn);
});

it("only awards Beat Hard for a complete hard round", () => {
  const game: Match = {
    state: initial("classic"),
    id: "mixed",
    difficulty: "easy",
    kind: "ai",
    round: 1,
    score: { X: 0, O: 0 },
    bestOf: 1,
  };
  const opening = advance(advance(game, { position: 0 }), { position: 3 });
  const win = [1, 4, 2].reduce<Match>(
    (s, position) => advance(s, { position }),
    { ...opening, difficulty: "hard" },
  );
  expect(win.state.winner).toBe("X");
  expect(record(blank, win, "X", 1).expert).toBe(false);
  expect(restart(win).usedLowerLevel).toBe(false);
});
