import { defineTable } from "convex/server";
import { v } from "convex/values";

export const limitTables = {
  creationLimits: defineTable({
    hash: v.string(),
    casual: v.array(v.number()),
    ranked: v.array(v.number()),
    expiresAt: v.number(),
  })
    .index("by_hash", ["hash"])
    .index("by_expiry", ["expiresAt"]),
  // One shared bucket, including searches that join another player's room.
  creationBudget: defineTable({ remaining: v.number(), updatedAt: v.number() }),
};
