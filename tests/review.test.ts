import { afterEach, expect, it, vi } from "vitest";
import { modes, play } from "../src/engine";
import { adapt, blank, lesson, type Result, reconstruct } from "../src/match";
import { analyze, decodeReplay, encodeReplay } from "../src/review";
import { identity, read } from "../src/store";

it.each(modes)("shares %s without other game metadata", (mode) => {
  const { state, target } = lesson(mode);
  const end = play(state, target);
  expect(decodeReplay(encodeReplay(end))).toEqual(end);
});
it("rejects malformed links and illegal moves", () => {
  for (const value of [
    "classic",
    "classic.0.0",
    "wild.1,,S",
    "cube.27",
    "classic.1,,",
    "notreal.1",
    "a".repeat(1025),
  ])
    expect(decodeReplay(value)).toBeNull();
});
it("spots a missed win and an avoidable loss", () => {
  const game = reconstruct(
    "classic",
    [0, 3, 1, 4, 8, 5].map((position) => ({ position })),
  );
  expect(analyze(game)).toMatchObject([
    { step: 3, reason: "exposed", better: { position: 2 } },
    { step: 4, reason: "missed", better: { position: 2 } },
  ]);
});
it("adjusts only from recent AI results for this mode", () => {
  const result: Result = {
    kind: "ai",
    mode: "classic",
    outcome: "wins",
    id: "a",
    date: 100,
    history: [],
  };
  const stats = { ...blank, recent: [result, result] };
  expect(adapt(stats, "classic")).toBe("hard");
  expect(adapt(stats, "cube")).toBe("medium");
  expect(
    adapt(
      {
        ...stats,
        recent: Array(5)
          .fill({ ...result, outcome: "losses" })
          .concat(stats.recent),
      },
      "classic",
    ),
  ).toBe("easy");
});
afterEach(() => vi.unstubAllGlobals());
it("keeps valid preferences and discards corrupt data", () => {
  const data: Record<string, unknown> = {
    token: "a".repeat(64),
    lang: "unknown",
    sound: "false",
    mode: "bogus",
    match: { state: null },
    stats: { ...blank, wins: 2, recent: [null, { history: [null] }] },
  };
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => JSON.stringify(data[key.slice(6)]),
  });
  expect(identity()).toBe(data.token);
  expect(read("lang", "en")).toBe("en");
  expect(read("sound", true)).toBe(true);
  expect(read("mode", "classic")).toBe("classic");
  expect(read("match", null)).toBeNull();
  expect(read("stats", blank)).toEqual({ ...blank, wins: 2 });
});
