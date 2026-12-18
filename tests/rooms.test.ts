import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { initial, legal, modes } from "../src/engine";

const modules = import.meta.glob("../convex/**/*.ts");
const rooms = api.rooms;
const X = "a".repeat(64);
const O = "b".repeat(64);
const guest = "c".repeat(64);
const options = {
  token: X,
  name: " Alex ",
  mode: "classic",
  privateRoom: false,
  bestOf: 3,
} as const;

async function game() {
  const t = convexTest(schema, modules);
  const id = await t.mutation(rooms.create, options);
  await t.mutation(rooms.join, { id, token: O, name: "Alex" });
  return { t, id };
}

test("public listing and link-only viewing expose no credentials", async () => {
  const t = convexTest(schema, modules);
  const id = await t.mutation(rooms.create, options);
  const secret = await t.mutation(rooms.create, {
    ...options,
    privateRoom: true,
  });
  expect(await t.query(rooms.list, {})).toEqual([
    { _id: id, mode: "classic", name: "Alex", bestOf: 3 },
  ]);
  expect(await t.query(rooms.get, { id: "bad", token: guest })).toBeNull();
  const view = await t.query(rooms.get, { id: secret, token: guest });
  expect(view).toMatchObject({
    seat: null,
    privateRoom: true,
    status: "waiting",
  });
  expect(Object.keys(view!).sort()).toEqual([
    "bestOf",
    "names",
    "privateRoom",
    "ready",
    "round",
    "score",
    "seat",
    "state",
    "status",
  ]);
  const sessions = await t.run((ctx) => ctx.db.query("roomSessions").collect());
  expect(JSON.stringify(sessions)).not.toContain(X);
  expect(JSON.stringify(view)).not.toContain(sessions[0].hashes.X);
  await t.mutation(rooms.join, { id, token: X, name: "Alex" });
  expect((await t.query(rooms.get, { id, token: X }))?.status).toBe("waiting");
  await expect(
    t.mutation(rooms.move, {
      id,
      token: X,
      round: 1,
      ply: 0,
      move: { position: 0 },
    }),
  ).rejects.toThrow();
  await t.mutation(rooms.join, { id, token: O, name: "Alex" });
  expect(await t.query(rooms.list, {})).toEqual([]);
});

test("rejects invalid credentials, invalid names and spectator writes", async () => {
  const { t, id } = await game();
  for (const invalid of [
    { token: "g".repeat(64) },
    { token: "abc" },
    { name: "   " },
    { name: "a".repeat(33) },
  ])
    await expect(
      t.mutation(rooms.create, { ...options, ...invalid }),
    ).rejects.toThrow();
  const spectator = { id, token: guest };
  expect(await t.query(rooms.get, spectator)).not.toHaveProperty("lastActive");
  expect(await t.query(rooms.get, { id, token: X })).toHaveProperty(
    "lastActive",
  );
  await expect(
    t.mutation(rooms.join, { ...spectator, name: "Alex" }),
  ).rejects.toThrow();
  await expect(t.mutation(rooms.heartbeat, spectator)).rejects.toThrow();
  await expect(t.mutation(rooms.leave, spectator)).rejects.toThrow();
  await expect(
    t.mutation(rooms.rematch, { ...spectator, round: 1 }),
  ).rejects.toThrow();
  await expect(
    t.mutation(rooms.move, {
      ...spectator,
      round: 1,
      ply: 0,
      move: { position: 0 },
    }),
  ).rejects.toThrow();
  expect((await t.query(rooms.get, { id, token: O }))?.seat).toBe("O");
  await t.mutation(rooms.leave, { id, token: O });
  expect(await t.query(rooms.get, { id, token: X })).toBeNull();
  expect(await t.run((ctx) => ctx.db.query("roomSessions").collect())).toEqual(
    [],
  );
});

test("enforces turn, engine legality and action versions", async () => {
  const { t, id } = await game();
  const action = { id, token: X, round: 1, ply: 0, move: { position: 0 } };
  for (const changed of [
    { token: O },
    { round: 2 },
    { ply: 1 },
    { move: { position: 0.5 } },
    { move: { position: 9 } },
  ])
    await expect(
      t.mutation(rooms.move, { ...action, ...changed }),
    ).rejects.toThrow();
  await t.mutation(rooms.move, action);
  await expect(
    t.mutation(rooms.move, { ...action, token: O, ply: 1 }),
  ).rejects.toThrow();
  await expect(
    t.mutation(rooms.rematch, { id, token: X, round: 1 }),
  ).rejects.toThrow();
  expect(
    (await t.query(rooms.get, { id, token: guest }))?.state.history,
  ).toEqual([{ position: 0 }]);
});

test("two votes advance each round and two wins reset the next series", async () => {
  const { t, id } = await game();
  const view = () => t.query(rooms.get, { id, token: X });
  for (const round of [1, 2]) {
    for (const [ply, position] of [0, 3, 1, 4, 2].entries())
      await t.mutation(rooms.move, {
        id,
        token: ply % 2 ? O : X,
        round,
        ply,
        move: { position },
      });
    expect(await view()).toMatchObject({
      status: "finished",
      score: { X: round, O: 0 },
    });
    await expect(
      t.mutation(rooms.move, {
        id,
        token: O,
        round,
        ply: 5,
        move: { position: 5 },
      }),
    ).rejects.toThrow();
    for (let i = 0; i < 2; i++)
      await t.mutation(rooms.rematch, { id, round, token: X });
    expect(await view()).toMatchObject({ ready: ["X"], round });
    await t.mutation(rooms.rematch, { id, round, token: O });
    expect(await view()).toMatchObject({
      ready: [],
      round: round + 1,
      score: { X: round === 1 ? 1 : 0, O: 0 },
      state: { history: [] },
    });
    await expect(
      t.mutation(rooms.rematch, { id, round, token: X }),
    ).rejects.toThrow();
    await expect(
      t.mutation(rooms.move, {
        id,
        round,
        token: X,
        ply: 0,
        move: { position: 0 },
      }),
    ).rejects.toThrow();
  }
});

test("expires abandoned rooms and preserves active sessions", async () => {
  const { t, id } = await game();
  const waiting = await t.mutation(rooms.create, options);
  await t.run(async (ctx) => {
    const row = await ctx.db
      .query("roomSessions")
      .withIndex("by_room", (q) => q.eq("roomId", waiting))
      .unique();
    await ctx.db.patch(row!._id, { expiresAt: Date.now() - 1 });
  });
  await expect(
    t.mutation(rooms.heartbeat, { id: waiting, token: X }),
  ).rejects.toThrow();
  expect(await t.mutation(internal.rooms.cleanup, {})).toBe(1);
  expect(await t.query(rooms.list, {})).toEqual([]);
  await t.mutation(rooms.heartbeat, { id, token: X });
  expect((await t.query(rooms.get, { id, token: X }))?.status).toBe("playing");
});

test.each(modes)("supports %s through the shared engine", async (mode) => {
  const t = convexTest(schema, modules);
  const id = await t.mutation(rooms.create, { ...options, mode });
  await t.mutation(rooms.join, { id, token: O, name: "O" });
  const move = legal((await t.query(rooms.get, { id, token: X }))!.state)[0];
  await t.mutation(rooms.move, { id, token: X, round: 1, ply: 0, move });
  expect(
    (await t.query(rooms.get, { id, token: O }))?.state.history,
  ).toHaveLength(1);
});

test("a draw preserves the series score", async () => {
  const { t, id } = await game();
  for (const [ply, position] of [0, 1, 2, 4, 3, 5, 7, 6, 8].entries()) {
    await t.mutation(rooms.move, {
      id,
      token: ply % 2 ? O : X,
      round: 1,
      ply,
      move: { position },
    });
  }
  expect(await t.query(rooms.get, { id, token: X })).toMatchObject({
    status: "finished",
    state: { winner: "tie" },
    score: { X: 0, O: 0 },
  });
});

test("heartbeat extends waiting presence without changing the lobby record", async () => {
  const t = convexTest(schema, modules);
  const id = await t.mutation(rooms.create, options);
  const before = await t.run((ctx) => ctx.db.get(id));
  await t.run(async (ctx) => {
    const row = await ctx.db.query("roomSessions").unique();
    await ctx.db.patch(row!._id, {
      lastActive: { X: 0, O: 0 },
      expiresAt: Date.now() + 10000,
    });
  });
  await t.mutation(rooms.heartbeat, { id, token: X });
  const session = await t.run((ctx) => ctx.db.query("roomSessions").unique());
  expect(session!.lastActive.X).toBeGreaterThan(0);
  expect(session!.expiresAt).toBeGreaterThan(Date.now() + 60000);
  expect(await t.run((ctx) => ctx.db.get(id))).toEqual(before);
});

test("listing expiration checks the latest heartbeat and leaves joined rooms alone", async () => {
  const t = convexTest(schema, modules);
  const id = await t.mutation(rooms.create, options);
  const sessionId = (await t.run((ctx) =>
    ctx.db.query("roomSessions").unique(),
  ))!._id;
  await t.mutation(internal.rooms.expireListing, { sessionId });
  expect(await t.query(rooms.list, {})).toHaveLength(1);
  await t.run((ctx) => ctx.db.patch(sessionId, { expiresAt: Date.now() - 1 }));
  await t.mutation(internal.rooms.expireListing, { sessionId });
  expect(await t.query(rooms.list, {})).toHaveLength(0);
  expect(await t.query(rooms.get, { id, token: X })).toBeNull();
  const active = await game();
  const joined = (await active.t.run((ctx) =>
    ctx.db.query("roomSessions").unique(),
  ))!._id;
  await active.t.mutation(internal.rooms.expireListing, { sessionId: joined });
  expect(
    (await active.t.query(rooms.get, { id: active.id, token: X }))?.status,
  ).toBe("playing");
});

afterEach(() => vi.useRealTimers());

test("ranked searches are private, idempotent and score a forfeit only once", async () => {
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const find = (token: string) =>
    t.mutation(rooms.findMatch, { token, name: "Alex" });
  const profile = (token: string) => t.query(rooms.profile, { token });
  const id = await find(X);
  expect(await find(X.toUpperCase())).toBe(id);
  expect(await t.query(rooms.list, {})).toEqual([]);
  expect(await t.query(rooms.get, { id, token: guest })).toBeNull();
  await expect(
    t.mutation(rooms.join, { id, token: guest, name: "Guest" }),
  ).rejects.toThrow();
  expect(await find(O)).toBe(id);
  expect(await find(O)).toBe(id);
  for (const token of [X, O]) await t.mutation(rooms.ready, { id, token });
  expect(await t.query(rooms.get, { id, token: X })).toMatchObject({
    ranked: true,
    bestOf: 1,
    state: { mode: "ultimate" },
    status: "playing",
    ratings: { X: 1200, O: 1200 },
  });
  await expect(
    t.mutation(rooms.leave, { id, token: X, waitingOnly: true }),
  ).rejects.toThrow();
  await t.mutation(rooms.leave, { id, token: O });
  await t.mutation(rooms.leave, { id, token: X });
  await expect(
    t.mutation(rooms.rematch, { id, token: X, round: 1 }),
  ).rejects.toThrow();
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await profile(X)).toEqual({ elo: 1216, games: 1 });
  expect(await profile(O)).toEqual({ elo: 1184, games: 1 });
  expect(await t.query(rooms.get, { id, token: X })).toMatchObject({
    reason: "forfeit",
    deltaX: 16,
    state: { winner: "X" },
  });
  const next = await find(X);
  expect(next).not.toBe(id);
  await t.mutation(rooms.leave, { id: next, token: X });
  expect(await profile(X)).toEqual({ elo: 1216, games: 1 });
});

test("a late ranked move loses on time even before the scheduled job runs", async () => {
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const id = await t.mutation(rooms.findMatch, { name: "Alex", token: X });
  await t.mutation(rooms.findMatch, { name: "Sky", token: O });
  for (const token of [X, O]) await t.mutation(rooms.ready, { id, token });
  vi.setSystemTime(Date.now() + 31000);
  await t.mutation(rooms.move, {
    id,
    token: X,
    round: 1,
    ply: 0,
    move: { position: 0 },
  });
  await t.mutation(internal.rooms.checkClock, { id, round: 1 });
  expect(await t.query(rooms.get, { id, token: O })).toMatchObject({
    reason: "timeout",
    state: { history: [], winner: "O" },
  });
  expect(await t.query(rooms.profile, { token: O })).toEqual({
    elo: 1216,
    games: 1,
  });
});

test("casual clock starts on join, resets on moves and restarts on rematch", async () => {
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const id = await t.mutation(rooms.create, {
    ...options,
    turnSeconds: 15,
    privateRoom: true,
  });
  const view = () => t.query(rooms.get, { id, token: X });
  expect((await view())?.deadline).toBeUndefined();
  await t.mutation(rooms.join, { id, token: O, name: "Sky" });
  vi.advanceTimersByTime(10000);
  await t.mutation(rooms.move, {
    id,
    token: X,
    round: 1,
    ply: 0,
    move: { position: 0 },
  });
  vi.advanceTimersByTime(5000);
  await t.finishInProgressScheduledFunctions();
  expect((await view())?.status).toBe("playing");
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await view()).toMatchObject({
    status: "finished",
    reason: "timeout",
    score: { X: 1, O: 0 },
  });
  for (const token of [X, O])
    await t.mutation(rooms.rematch, { id, token, round: 1 });
  await t.mutation(internal.rooms.checkClock, { id, round: 1 });
  expect(await view()).toMatchObject({
    round: 2,
    status: "playing",
  });
  expect((await view())?.deadline).toBeGreaterThanOrEqual(Date.now() + 15000);
  expect((await view())?.reason).toBeUndefined();
  expect(await t.query(rooms.profile, { token: X })).toEqual({
    elo: 1200,
    games: 0,
  });
});

test("cleanup schedules the next batch without waiting for another cron", async () => {
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  for (let i = 0; i < 101; i++)
    await t.mutation(rooms.create, {
      ...options,
      token: i.toString(16).padStart(64, "0"),
      privateRoom: true,
    });
  vi.advanceTimersByTime(120001);
  expect(await t.mutation(internal.rooms.cleanup, {})).toBe(100);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await t.run((ctx) => ctx.db.query("roomSessions").first())).toBeNull();
  expect(await t.run((ctx) => ctx.db.query("rooms").first())).toBeNull();
});

test("a completed ranked game settles Elo and leaves both players free to search", async () => {
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const find = (token: string) =>
    t.mutation(rooms.findMatch, { token, name: "Player" });
  const id = await find(X);
  await find(O);
  for (const token of [X, O]) await t.mutation(rooms.ready, { id, token });
  const view = () => t.query(rooms.get, { id, token: X });
  let room = await view();
  for (let ply = 0; ply < 81 && room?.status === "playing"; ply++) {
    const move = legal(room.state)[0];
    await t.mutation(rooms.move, {
      id,
      token: room.state.turn === "X" ? X : O,
      round: 1,
      ply,
      move,
    });
    room = await view();
  }
  expect(room?.status).toBe("finished");
  const delta =
    room?.state.winner === "tie" ? 0 : room?.state.winner === "X" ? 16 : -16;
  expect(await t.query(rooms.profile, { token: X })).toEqual({
    elo: 1200 + delta,
    games: 1,
  });
  const next = await find(O);
  expect(next).not.toBe(id);
  expect(await find(X)).toBe(next);
  expect(await t.query(rooms.get, { id: next, token: X })).toMatchObject({
    ratings: { X: 1200 - delta, O: 1200 + delta },
  });
});

test("legacy Gomoku rooms keep nine columns through a win and rematch", async () => {
  const { t, id } = await game();
  await t.run((ctx) =>
    ctx.db.patch(id, { state: { ...initial("gomoku9"), mode: "gomoku" } }),
  );
  const view = () => t.query(rooms.get, { id, token: X });
  expect((await view())?.state.mode).toBe("gomoku9");
  for (const [ply, position] of [0, 1, 9, 2, 18, 3, 27, 4, 36].entries())
    await t.mutation(rooms.move, {
      id,
      token: ply % 2 ? O : X,
      round: 1,
      ply,
      move: { position },
    });
  expect((await view())?.state.winner).toBe("X");
  for (const token of [X, O])
    await t.mutation(rooms.rematch, { id, token, round: 1 });
  expect((await view())?.state.board).toHaveLength(81);
});
