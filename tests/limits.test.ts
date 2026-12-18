import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const token = "a".repeat(64);
const options = {
  token,
  name: "Alex",
  mode: "classic",
  privateRoom: true,
  bestOf: 1,
} as const;
const minute = 60_000;
const hour = 60 * minute;
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

test("casual limits survive leaving, ignore failed creates, and reset after a rolling minute", async () => {
  const t = convexTest(schema, modules);
  const create = () => t.mutation(api.rooms.create, options);
  await expect(
    t.mutation(api.rooms.create, { ...options, name: " " }),
  ).rejects.toThrow();
  for (let i = 0; i < 6; i++) {
    const id = await create();
    await t.mutation(api.rooms.leave, { id, token });
  }
  vi.setSystemTime(Date.now() + minute - 1);
  await expect(
    t.mutation(api.rooms.create, {
      ...options,
      token: token.toUpperCase(),
      privateRoom: false,
    }),
  ).rejects.toThrow(/minute/);
  expect(await t.run((ctx) => ctx.db.query("rooms").first())).toBeNull();
  const limit = await t.run((ctx) => ctx.db.query("creationLimits").unique());
  expect(limit?.hash).not.toBe(token);
  expect(limit?.casual).toHaveLength(6);
  vi.setSystemTime(Date.now() + 1);
  await create();
});

test("ranked retries resume for free, but new searches share an hourly quota with casual rooms", async () => {
  const t = convexTest(schema, modules);
  const search = () => t.mutation(api.rooms.findMatch, { token, name: "Alex" });
  const now = Date.now();
  for (let round = 0; round < 3; round++) {
    vi.setSystemTime(now + round * minute);
    for (let i = 0; i < 10; i++) {
      const id = await search();
      expect(await search()).toBe(id);
      await t.mutation(api.rooms.leave, { id, token });
    }
    if (!round) await expect(search()).rejects.toThrow(/minute/);
  }
  await expect(t.mutation(api.rooms.create, options)).rejects.toThrow(/Hourly/);
  vi.setSystemTime(now + hour);
  await t.mutation(api.rooms.create, options);
});

test("the host quota counts unexpired sessions and releases a slot on leave", async () => {
  const t = convexTest(schema, modules);
  const create = () => t.mutation(api.rooms.create, options);
  const ids = [];
  for (let i = 0; i < 20; i++) {
    if (i % 5 === 0) vi.setSystemTime(Date.now() + minute);
    const id = await create();
    ids.push(id);
    await t.mutation(api.rooms.join, {
      id,
      token: "b".repeat(64),
      name: "Guest",
    });
  }
  await expect(create()).rejects.toThrow(/Room limit/);
  await t.mutation(api.rooms.leave, { id: ids[0], token });
  await create();
});

test("a shared budget limits rotating tokens, refills and leaves no denied record", async () => {
  const t = convexTest(schema, modules);
  const create = (i: number) =>
    t.mutation(api.rooms.create, {
      ...options,
      token: i.toString(16).padStart(64, "0"),
    });
  for (let i = 0; i < 150; i++) await create(i);
  await expect(create(150)).rejects.toThrow(/busy/);
  expect(
    await t.run((ctx) => ctx.db.query("creationLimits").take(151)),
  ).toHaveLength(150);
  vi.setSystemTime(Date.now() + 500);
  await create(150);
});

test("cleanup drains expired batches while keeping active, earned and recent ratings", async () => {
  const t = convexTest(schema, modules);
  const active = await t.mutation(api.rooms.create, options);
  await t.run(async (ctx) => {
    for (let i = 0; i < 101; i++) {
      await ctx.db.insert("ratings", { hash: String(i), games: 0, elo: 1200 });
      await ctx.db.insert("creationLimits", {
        hash: String(i),
        casual: [],
        ranked: [],
        expiresAt: Date.now() + hour,
      });
    }
    await ctx.db.insert("ratings", {
      hash: "active",
      games: 0,
      elo: 1200,
      active,
    });
    await ctx.db.insert("ratings", { hash: "earned", games: 1, elo: 1200 });
  });
  vi.setSystemTime(Date.now() + 31 * 24 * hour);
  await t.run(async (ctx) => {
    await ctx.db.insert("ratings", { hash: "new", games: 0, elo: 1200 });
  });
  await t.mutation(api.rooms.create, { ...options, token: "b".repeat(64) });
  const expiresAt = Date.now() + hour;
  await t.mutation(internal.limits.cleanup, {});
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(
    await t.run((ctx) => ctx.db.query("creationLimits").unique()),
  ).toMatchObject({ expiresAt });
  const ratings = await t.run((ctx) => ctx.db.query("ratings").take(4));
  expect(ratings.map((r) => r.hash).sort()).toEqual([
    "active",
    "earned",
    "new",
  ]);
});
