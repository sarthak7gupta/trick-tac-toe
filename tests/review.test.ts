import { afterEach, expect, it, vi } from "vitest";
import { initial, legal, modes, play } from "../src/engine";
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

it("restores legacy Gomoku links and credits only pre-migration stats to 9×9", () => {
  expect(decodeReplay("gomoku.0.1.9.2.18.3.27.4.36")).toMatchObject({
    mode: "gomoku9",
    winner: "X",
  });
  const data = { ...blank, version: undefined, variants: ["gomoku"] };
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(data) });
  const migrated = read("stats", blank);
  expect(migrated.variants).toEqual(["gomoku9"]);
  Object.assign(data, migrated, { variants: ["gomoku9", "gomoku"] });
  expect(read("stats", blank).variants).toEqual(["gomoku9", "gomoku"]);
});
it("shares long seeded games beyond the old 81-move cap", () => {
  let s = initial("recursive", 4294967295);
  for (let i = 0; i < 100; i++) s = play(s, legal(s)[0]);
  expect(decodeReplay(encodeReplay(s))).toEqual(s);
});
it("preserves timeout and forfeit results even before the opening move", () => {
  for (const ending of [
    { reason: "timeout", winner: "O" },
    { reason: "forfeit", winner: "X" },
  ] as const) {
    const replay = { ...initial("ultimate"), ...ending };
    expect(decodeReplay(encodeReplay(replay))).toEqual(replay);
  }
  expect(decodeReplay("v3!timeout!X!classic")).toBeNull();
  expect(decodeReplay("v3!forfeit!O!classic.0.3.1.4.2")).toBeNull();
  expect(decodeReplay("v3!other!X!classic")).toBeNull();
});
