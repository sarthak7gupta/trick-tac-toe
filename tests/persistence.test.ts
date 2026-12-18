import { afterEach, expect, it, vi } from "vitest";
import { initial } from "../src/engine";
import { blank } from "../src/match";
import {
  identity,
  persistentIdentity,
  read,
  retryStorage,
  write,
} from "../src/store";

afterEach(() => vi.unstubAllGlobals());
it("retains the latest results and identity through quota errors and flushes on retry", () => {
  const data = new Map<string, string>();
  let blocked = true;
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (blocked) throw new Error("Quota");
      data.set(key, value);
    },
  });
  const token = identity();
  expect(identity()).toBe(token);
  expect(persistentIdentity(token)).toBe(false);
  for (let i = 0; i < 2; i++)
    write("stats", { ...blank, wins: read("stats", blank).wins + 1 });
  const stats = read("stats", blank);
  expect(stats.wins).toBe(2);
  expect(read("stats", blank)).toBe(stats);
  blocked = false;
  retryStorage();
  expect(persistentIdentity(token)).toBe(true);
  expect(JSON.parse(data.get("trick:stats")!).wins).toBe(2);
  data.set("trick:stats", JSON.stringify({ ...blank, wins: 7 }));
  expect(read("stats", blank).wins).toBe(7);
});
it("rebuilds saved boards from legal moves and ignores individual corrupt saves", () => {
  const game = {
    state: { ...initial("classic"), history: [{ position: 0 }] },
    kind: "ai",
    id: "id",
    round: 1,
    bestOf: 1,
    difficulty: "easy",
    score: { X: 0, O: 0 },
  };
  vi.stubGlobal("localStorage", {
    getItem: () => JSON.stringify({ version: 1, games: [null, {}, game] }),
  });
  expect(read("paused", null)).toMatchObject({
    games: [
      {
        id: "id",
        state: {
          turn: "O",
          board: ["X", null, null, null, null, null, null, null, null],
        },
      },
    ],
  });
});
