import { ConvexError } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, type MutationCtx } from "./_generated/server";

const minute = 60_000;
const hour = 60 * minute;
const perMinute = { casual: 6, ranked: 10 };
const hourlyQuota = 30;
const hostQuota = 20;
const capacity = 150;

// Token hashes identify browsers, not people. Bound aggregate creation even
// when clients rotate tokens. The shared document serializes admissions.
async function consumeBudget(ctx: MutationCtx, now: number) {
  const budget = await ctx.db.query("creationBudget").first();
  if (!budget) {
    await ctx.db.insert("creationBudget", {
      remaining: capacity - 1,
      updatedAt: now,
    });
    return;
  }
  const available = Math.min(
    capacity,
    budget.remaining + Math.max(0, now - budget.updatedAt) / 500,
  );
  if (available < 1)
    throw new ConvexError("Rooms are busy. Try again shortly.");
  await ctx.db.patch("creationBudget", budget._id, {
    remaining: available - 1,
    updatedAt: now,
  });
}

// Charge only successful creates and new searches, in the same transaction.
// Leaving frees a host slot but does not refund the rolling limits.
export async function checkCreation(
  ctx: MutationCtx,
  hash: string,
  kind: "casual" | "ranked",
) {
  const now = Date.now();
  const record = await ctx.db
    .query("creationLimits")
    .withIndex("by_hash", (q) => q.eq("hash", hash))
    .unique();
  const recent = (time: number) => time > now - hour;
  const events = {
    casual: record?.casual.filter(recent) ?? [],
    ranked: record?.ranked.filter(recent) ?? [],
  };
  if (events.casual.length + events.ranked.length >= hourlyQuota)
    throw new ConvexError(
      "Hourly room and search limit reached. Try again later.",
    );
  if (
    events[kind].filter((time) => time > now - minute).length >= perMinute[kind]
  )
    throw new ConvexError("Too many requests. Try again in a minute.");

  if (kind === "casual") {
    const hosted = await ctx.db
      .query("roomSessions")
      .withIndex("by_host", (q) => q.eq("hashes.X", hash).gt("expiresAt", now))
      .take(hostQuota);
    if (hosted[hostQuota - 1])
      throw new ConvexError(
        "Room limit reached. Close a room or wait for one to expire.",
      );
  }

  await consumeBudget(ctx, now);
  events[kind].push(now);
  const data = { ...events, expiresAt: now + hour };
  if (record) await ctx.db.patch("creationLimits", record._id, data);
  else await ctx.db.insert("creationLimits", { hash, ...data });
}

const batch = 100;
export const cleanup = internalMutation({
  args: {},
  handler: async (ctx): Promise<void> => {
    const now = Date.now();
    const expired = await ctx.db
      .query("creationLimits")
      .withIndex("by_expiry", (q) => q.lte("expiresAt", now))
      .take(batch);
    const unused = await ctx.db
      .query("ratings")
      .withIndex("by_unused", (q) =>
        q
          .eq("games", 0)
          .eq("active", undefined)
          .lt("_creationTime", now - 30 * 24 * hour),
      )
      .take(batch);
    for (const row of expired) await ctx.db.delete("creationLimits", row._id);
    for (const row of unused) await ctx.db.delete("ratings", row._id);
    if (expired.length === batch || unused.length === batch)
      await ctx.scheduler.runAfter(0, internal.limits.cleanup, {});
  },
});
