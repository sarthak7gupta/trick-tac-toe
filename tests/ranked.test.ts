import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const rooms = api.rooms;
const X = "a".repeat(64);
const O = "b".repeat(64);
const guest = "c".repeat(64);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

async function search() {
  const t = convexTest(schema, modules);
  const find = (token: string) =>
    t.mutation(rooms.findMatch, { token, name: "Player" });
  const id = await find(X);
  const view = () => t.query(rooms.get, { id, token: X });
  const profile = (token: string) => t.query(rooms.profile, { token });
  const ready = (token: string) => t.mutation(rooms.ready, { id, token });
  const cancel = (token: string) =>
    t.mutation(rooms.cancelSearch, { id, token });
  return { t, id, find, view, profile, ready, cancel };
}

test("navigation can cancel a search before pairing without affecting the next one", async () => {
  const { id, find, view, profile, ready, cancel } = await search();
  await expect(ready(X)).rejects.toThrow();
  expect(await profile(X)).toMatchObject({ active: id, status: "waiting" });
  await cancel(guest);
  expect(await view()).toMatchObject({ status: "waiting" });
  await cancel(X);
  expect(await view()).toBeNull();
  expect(await profile(X)).toEqual({ elo: 1200, games: 0 });
  const next = await find(X);
  expect(next).not.toBe(id);
  await cancel(X);
  expect(await profile(X)).toMatchObject({ active: next });
});

test("pairing and repeat confirmations from the same player cannot start the clock", async () => {
  const { t, id, find, view, profile, ready, cancel } = await search();
  expect(await find(O)).toBe(id);
  expect(await profile(O)).toMatchObject({ active: id, status: "confirming" });
  await expect(ready(guest)).rejects.toThrow();
  await ready(O);
  await ready(O.toUpperCase());
  expect(await view()).toMatchObject({ status: "confirming", ready: ["O"] });
  expect((await view())?.deadline).toBeUndefined();
  await expect(
    t.mutation(rooms.move, {
      id,
      token: X,
      round: 1,
      ply: 0,
      move: { position: 0 },
    }),
  ).rejects.toThrow();
  await t.mutation(internal.rooms.checkClock, { id, round: 1 });
  vi.advanceTimersByTime(18000);
  await ready(X);
  const deadline = Date.now() + 30000;
  expect(await view()).toMatchObject({
    status: "playing",
    deadline,
    ready: [],
  });
  await cancel(X);
  vi.advanceTimersByTime(12000);
  await t.finishInProgressScheduledFunctions();
  for (const token of [X, O]) {
    expect(await find(token)).toBe(id);
    expect(await profile(token)).toMatchObject({
      active: id,
      status: "playing",
      games: 0,
    });
  }
  expect((await view())?.deadline).toBe(deadline);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await view()).toMatchObject({
    reason: "timeout",
    state: { winner: "O" },
  });
  expect(await profile(O)).toEqual({ elo: 1216, games: 1 });
});

test.each([
  X,
  O,
])("either player can decline during confirmation (%s)", async (token) => {
  const { id, find, view, profile, ready, cancel } = await search();
  await find(O);
  await ready(X);
  await cancel(token);
  await expect(ready(O)).rejects.toThrow();
  expect(await view()).toBeNull();
  for (const player of [X, O])
    expect(await profile(player)).toEqual({ elo: 1200, games: 0 });
  const next = await find(O);
  expect(next).not.toBe(id);
  expect(await find(X)).toBe(next);
});

test("confirmation expires even with heartbeats and no Elo changes", async () => {
  const { t, id, find, view, profile, ready } = await search();
  vi.advanceTimersByTime(20000);
  await find(O);
  const confirmBy = Date.now() + 30000;
  expect((await view())?.confirmBy).toBe(confirmBy);
  await ready(X);
  vi.advanceTimersByTime(15000);
  await t.finishInProgressScheduledFunctions();
  for (const token of [X, O]) await t.mutation(rooms.heartbeat, { id, token });
  expect((await view())?.confirmBy).toBe(confirmBy);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await view()).toBeNull();
  for (const token of [X, O])
    expect(await profile(token)).toEqual({ elo: 1200, games: 0 });
});

test("a late acknowledgement fails even before cleanup and stale cleanup preserves a new search", async () => {
  const { t, find, profile, ready } = await search();
  await find(O);
  await ready(X);
  vi.setSystemTime(Date.now() + 30000);
  await expect(ready(O)).rejects.toThrow();
  const next = await find(X);
  await t.mutation(internal.rooms.cleanup, {});
  expect(await profile(O)).toEqual({ elo: 1200, games: 0 });
  expect(await profile(X)).toMatchObject({ active: next, games: 0 });
});
