import { ConvexError, type Infer, v } from "convex/values";
import { fresh, type Player, play, type State } from "../src/engine";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  internalMutation,
  type MutationCtx,
  mutation,
  type QueryCtx,
  query,
} from "./_generated/server";

import { checkCreation } from "./limits";
import { roomMode, roomMove } from "./schema";

const credentials = { id: v.string(), token: v.string() };
const queueTTL = 30_000;
const waitingTTL = 2 * 60_000;
const joinedTTL = 24 * 60 * 60_000;

function cleanName(value: string) {
  const name = value.trim();
  if (!name || name.length > 32 || /[\p{Cc}\p{Bidi_Control}]/u.test(name))
    throw new ConvexError("Enter a name of 1–32 characters.");
  return name;
}

async function hashToken(token: string) {
  if (!/^[0-9a-f]{64}$/i.test(token))
    throw new ConvexError("Invalid player token.");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token.toLowerCase()),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

type Room = Doc<"rooms">;
type Session = Doc<"roomSessions">;

function roomState(state: State): State {
  return state.mode === "gomoku" && state.board.length === 81
    ? { ...state, mode: "gomoku9" }
    : state;
}
async function lookup(ctx: QueryCtx, args: { id: string; token: string }) {
  const id = ctx.db.normalizeId("rooms", args.id);
  if (!id) return null;
  const room: Room | null = await ctx.db.get(id);
  if (!room) return null;
  const session = await ctx.db
    .query("roomSessions")
    .withIndex("by_room", (q) => q.eq("roomId", id))
    .unique();
  if (!session || session.expiresAt <= Date.now()) return null;
  const hash = await hashToken(args.token);
  const seat: Player | null =
    hash === session.hashes.X ? "X" : hash === session.hashes.O ? "O" : null;
  return {
    room: { ...room, state: roomState(room.state) },
    session,
    seat,
    hash,
  };
}

async function member(ctx: QueryCtx, args: { id: string; token: string }) {
  const data = await lookup(ctx, args);
  if (!data) throw new ConvexError("Room closed.");
  if (!data.seat) throw new ConvexError("Only players can do that.");
  return { ...data, seat: data.seat };
}

function presence(session: Session, seat: Player) {
  const now = Date.now();
  return {
    lastActive: { ...session.lastActive, [seat]: now },
    expiresAt:
      now +
      (session.hashes.O || seat === "O"
        ? joinedTTL
        : session.queued
          ? queueTTL
          : waitingTTL),
  };
}

const createArgs = v.object({
  token: v.string(),
  name: v.string(),
  mode: roomMode,
  privateRoom: v.boolean(),
  bestOf: v.union(v.literal(1), v.literal(3)),
  turnSeconds: v.optional(
    v.union(v.literal(15), v.literal(30), v.literal(60), v.literal(120)),
  ),
});
export const create = mutation({
  args: createArgs,
  handler: async (ctx, args) => {
    const hash = await hashToken(args.token);
    await checkCreation(ctx, hash, "casual");
    return createRoom(ctx, args, hash, false);
  },
});

async function createRoom(
  ctx: MutationCtx,
  args: Infer<typeof createArgs>,
  hash: string,
  ranked: boolean,
) {
  const roomId = await ctx.db.insert("rooms", {
    ranked: ranked || undefined,
    turnSeconds: args.turnSeconds,
    privateRoom: args.privateRoom,
    bestOf: args.bestOf,
    names: { X: cleanName(args.name), O: null },
    status: "waiting",
    round: 1,
    ready: [],
    score: { X: 0, O: 0 },
    state: fresh(args.mode),
  });
  const now = Date.now();
  const sessionId = await ctx.db.insert("roomSessions", {
    roomId,
    queued: ranked || undefined,
    hashes: { X: hash, O: null },
    lastActive: { X: now, O: 0 },
    expiresAt: now + (ranked ? queueTTL : waitingTTL),
  });
  if (!args.privateRoom || ranked)
    await ctx.scheduler.runAfter(
      ranked ? queueTTL : waitingTTL,
      internal.rooms.expireListing,
      {
        sessionId,
      },
    );
  return roomId;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const rooms: Room[] = await ctx.db
      .query("rooms")
      .withIndex("lobby", (q) =>
        q.eq("privateRoom", false).eq("status", "waiting"),
      )
      .order("desc")
      .take(50);
    return rooms.map(({ _id, state, names, bestOf, turnSeconds }) => ({
      _id,
      mode: roomState(state).mode,
      ...(turnSeconds && { turnSeconds }),
      name: names.X,
      bestOf,
    }));
  },
});

export const get = query({
  args: credentials,
  handler: async (ctx, args) => {
    const data = await lookup(ctx, args);
    if (!data) return null;
    if (data.room.ranked && !data.seat) return null;
    const { state, names, status, score, bestOf, round, ready, privateRoom } =
      data.room;
    return {
      state,
      ...(data.room.turnSeconds && {
        turnSeconds: data.room.turnSeconds,
        deadline: data.room.deadline,
        reason: data.room.reason,
      }),
      ...(data.room.ranked && {
        ranked: true,
        ratings: data.room.ratings,
        deltaX: data.room.deltaX,
      }),
      seat: data.seat,
      names,
      status,
      score,
      bestOf,
      round,
      ready,
      ...(data.seat && { lastActive: data.session.lastActive }),
      ...(status === "confirming" && { confirmBy: data.session.expiresAt }),
      privateRoom,
    };
  },
});

export const join = mutation({
  args: { ...credentials, name: v.string() },
  handler: async (ctx, args) => {
    const data = await lookup(ctx, args);
    if (!data) throw new ConvexError("Room closed.");
    const { room, session, seat, hash } = data;
    if (seat) return;
    if (room.status !== "waiting") throw new ConvexError("Room full.");
    if (room.ranked) throw new ConvexError("Ranked matchmaking only.");
    await start(ctx, room, session, hash, args.name);
  },
});

async function start(
  ctx: MutationCtx,
  room: Room,
  session: Session,
  hash: string,
  name: string,
  ratings?: Room["ratings"],
) {
  await ctx.db.patch(room._id, {
    names: { ...room.names, O: cleanName(name) },
    status: room.ranked ? "confirming" : "playing",
    ratings,
    deadline: room.ranked ? undefined : await startClock(ctx, room),
  });
  await ctx.db.patch(session._id, {
    queued: undefined,
    hashes: { ...session.hashes, O: hash },
    ...presence(session, "O"),
    // The existing queue wake-up runs within queueTTL and follows this deadline.
    ...(room.ranked && { expiresAt: Date.now() + queueTTL }),
  });
}

export const ready = mutation({
  args: credentials,
  handler: async (ctx, args) => {
    const { room, session, seat } = await member(ctx, args);
    if (!room.ranked || room.status !== "confirming")
      throw new ConvexError("Match unavailable.");
    if (room.ready.includes(seat)) return;
    if (!room.ready.length) {
      await ctx.db.patch("rooms", room._id, { ready: [seat] });
      return;
    }
    await ctx.db.patch("rooms", room._id, {
      status: "playing",
      ready: [],
      deadline: await startClock(ctx, room),
    });
    await ctx.db.patch("roomSessions", session._id, presence(session, seat));
  },
});

export const heartbeat = mutation({
  args: credentials,
  handler: async (ctx, args) => {
    const { room, session, seat } = await member(ctx, args);
    if (Date.now() - session.lastActive[seat] >= 5000) {
      const update = presence(session, seat);
      // Players remain visible to one another without prolonging confirmation.
      if (room.status === "confirming") update.expiresAt = session.expiresAt;
      await ctx.db.patch("roomSessions", session._id, update);
    }
    return Date.now();
  },
});

export const move = mutation({
  args: {
    ...credentials,
    round: v.number(),
    ply: v.number(),
    move: roomMove,
  },
  handler: async (ctx, args) => {
    const { room, session, seat } = await member(ctx, args);
    if (
      room.status !== "playing" ||
      room.round !== args.round ||
      room.state.history.length !== args.ply
    )
      throw new ConvexError("Game changed. Try again.");
    if (room.state.turn !== seat) throw new ConvexError("Wait for your turn.");
    if (!Number.isSafeInteger(args.move.position) || args.move.position < 0)
      throw new ConvexError("Invalid position.");
    if (room.deadline !== undefined && Date.now() >= room.deadline)
      return lose(ctx, room, session, seat, "timeout");
    let state: State;
    try {
      state = play(room.state, args.move);
    } catch {
      throw new ConvexError("Illegal move.");
    }
    if (state.winner) await finish(ctx, room, session, state);
    else
      await ctx.db.patch(room._id, {
        state,
        deadline: room.turnSeconds
          ? Date.now() + room.turnSeconds * 1000
          : undefined,
      });
    await ctx.db.patch(session._id, presence(session, seat));
  },
});

export const rematch = mutation({
  args: { ...credentials, round: v.number() },
  handler: async (ctx, args) => {
    const { room, session, seat } = await member(ctx, args);
    if (room.ranked || room.status !== "finished" || room.round !== args.round)
      throw new ConvexError("Round unavailable.");
    if (room.ready.includes(seat)) return;
    if (!room.ready.length) {
      await ctx.db.patch(room._id, { ready: [seat] });
    } else {
      const reset =
        room.bestOf === 1 || Math.max(room.score.X, room.score.O) >= 2;
      await ctx.db.patch(room._id, {
        ready: [],
        round: room.round + 1,
        deadline: await startClock(ctx, room),
        reason: undefined,
        status: "playing",
        state: fresh(room.state.mode),
        score: reset ? { X: 0, O: 0 } : room.score,
      });
    }
    await ctx.db.patch(session._id, presence(session, seat));
  },
});

async function close(ctx: MutationCtx, session: Session) {
  const room = await ctx.db.get("rooms", session.roomId);
  if (room?.ranked)
    for (const hash of Object.values(session.hashes)) {
      if (!hash) continue;
      const profile = await rating(ctx, hash);
      if (profile?.active === session.roomId)
        await ctx.db.patch(profile._id, { active: undefined });
    }
  await ctx.db.delete(session.roomId);
  await ctx.db.delete(session._id);
}

// Safe even when navigation races the other player's final acknowledgement.
export const cancelSearch = mutation({
  args: credentials,
  handler: async (ctx, args) => {
    const data = await lookup(ctx, args);
    if (
      data?.seat &&
      data.room.ranked &&
      (data.room.status === "waiting" || data.room.status === "confirming")
    )
      await close(ctx, data.session);
  },
});

export const leave = mutation({
  args: { ...credentials, waitingOnly: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const { session, room, seat } = await member(ctx, args);
    const pending = room.status === "waiting" || room.status === "confirming";
    if (args.waitingOnly && !pending)
      throw new ConvexError("Match already started.");
    if (room.ranked && !pending) {
      if (room.status === "playing") {
        if (room.deadline !== undefined && room.deadline <= Date.now())
          return lose(ctx, room, session, room.state.turn, "timeout");
        await lose(ctx, room, session, seat, "forfeit");
      }
      return;
    }
    await close(ctx, session);
  },
});

// Schedule one expiry per public listing. Heartbeats never invalidate lobby subscribers.
export const expireListing = internalMutation({
  args: { sessionId: v.id("roomSessions") },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.db.get(sessionId);
    if (!session) return;
    if (
      session.hashes.O &&
      (await ctx.db.get("rooms", session.roomId))?.status !== "confirming"
    )
      return;
    if (session.expiresAt <= Date.now()) await close(ctx, session);
    else
      await ctx.scheduler.runAt(
        session.expiresAt,
        internal.rooms.expireListing,
        { sessionId },
      );
  },
});

export const cleanup = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db
      .query("roomSessions")
      .withIndex("by_expiry", (q) => q.lte("expiresAt", Date.now()))
      .take(100);
    for (const session of expired) await close(ctx, session);
    if (expired.length === 100)
      await ctx.scheduler.runAfter(0, internal.rooms.cleanup, {});
    return expired.length;
  },
});

function rating(ctx: QueryCtx, hash: string) {
  return ctx.db
    .query("ratings")
    .withIndex("by_hash", (q) => q.eq("hash", hash))
    .unique();
}

export const profile = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const player = await rating(ctx, await hashToken(token));
    return {
      elo: player?.elo ?? 1200,
      games: player?.games ?? 0,
      active: player?.active,
      status: player?.active
        ? (await ctx.db.get("rooms", player.active))?.status
        : undefined,
    };
  },
});

// Reading and claiming the same indexed queue entry in one transaction also
// serializes concurrent searches and repeat requests from other tabs.
export const findMatch = mutation({
  args: { token: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    const hash = await hashToken(args.token);
    const player = await rating(ctx, hash);
    if (player?.active) {
      const current = await lookup(ctx, {
        id: player.active,
        token: args.token,
      });
      if (current?.seat) return player.active;
    }
    await checkCreation(ctx, hash, "ranked");
    const playerId =
      player?._id ??
      (await ctx.db.insert("ratings", { hash, elo: 1200, games: 0 }));
    const session = await ctx.db
      .query("roomSessions")
      .withIndex("queue", (q) =>
        q.eq("queued", true).gt("expiresAt", Date.now()),
      )
      .first();
    if (session) {
      if (session.hashes.X === hash) return session.roomId;
      const host = await rating(ctx, session.hashes.X);
      const room = await ctx.db.get(session.roomId);
      if (
        !room?.ranked ||
        room.status !== "waiting" ||
        host?.active !== room._id
      )
        throw new ConvexError("Search expired.");
      await start(ctx, room, session, hash, args.name, {
        X: host.elo,
        O: player?.elo ?? 1200,
      });
      await ctx.db.patch(playerId, { active: room._id });
      return room._id;
    }
    const active = await createRoom(
      ctx,
      {
        ...args,
        mode: "ultimate",
        bestOf: 1,
        privateRoom: true,
        turnSeconds: 30,
      },
      hash,
      true,
    );
    await ctx.db.patch(playerId, { active });
    return active;
  },
});

async function finish(
  ctx: MutationCtx,
  room: Room,
  session: Session,
  state: State,
  reason?: Room["reason"],
) {
  if (room.status !== "playing" || !state.winner) return;
  const score = { ...room.score };
  if (state.winner !== "tie") score[state.winner]++;
  let deltaX: number | undefined;
  if (room.ranked) {
    const x = await rating(ctx, session.hashes.X);
    const o = await rating(ctx, session.hashes.O!);
    if (x?.active !== room._id || o?.active !== room._id || x._id === o._id)
      throw new ConvexError("Invalid match.");
    const actual = state.winner === "tie" ? 0.5 : state.winner === "X" ? 1 : 0;
    deltaX = Math.round(
      32 * (actual - 1 / (1 + 10 ** ((o.elo - x.elo) / 400))),
    );
    await ctx.db.patch(x._id, {
      active: undefined,
      elo: x.elo + deltaX,
      games: x.games + 1,
    });
    await ctx.db.patch(o._id, {
      active: undefined,
      elo: o.elo - deltaX,
      games: o.games + 1,
    });
  }
  await ctx.db.patch(room._id, {
    state,
    score,
    status: "finished",
    deadline: undefined,
    reason,
    deltaX,
  });
}

function lose(
  ctx: MutationCtx,
  room: Room,
  session: Session,
  loser: Player,
  reason: "timeout" | "forfeit",
) {
  return finish(
    ctx,
    room,
    session,
    { ...room.state, winner: loser === "X" ? "O" : "X", line: [] },
    reason,
  );
}

// One outstanding wake-up per round. Moves only extend the deadline.
async function startClock(ctx: MutationCtx, room: Room) {
  if (!room.turnSeconds) return;
  const deadline = Date.now() + room.turnSeconds * 1000;
  await ctx.scheduler.runAt(deadline, internal.rooms.checkClock, {
    id: room._id,
    round: room.status === "finished" ? room.round + 1 : room.round,
  });
  return deadline;
}

export const checkClock = internalMutation({
  args: { id: v.id("rooms"), round: v.number() },
  handler: async (ctx, { id, round }) => {
    const room = await ctx.db.get(id);
    if (!room?.deadline || room.round !== round || room.status !== "playing")
      return;
    if (room.deadline > Date.now()) {
      await ctx.scheduler.runAt(room.deadline, internal.rooms.checkClock, {
        id,
        round,
      });
      return;
    }
    const session = await ctx.db
      .query("roomSessions")
      .withIndex("by_room", (q) => q.eq("roomId", id))
      .unique();
    if (session) await lose(ctx, room, session, room.state.turn, "timeout");
  },
});
