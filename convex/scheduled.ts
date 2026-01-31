import { cronJobs } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

const crons = cronJobs();

// Internal mutation to delete a specific game
// Only deletes games that are still in "waiting" state - never deletes started games
export const deleteGame = internalMutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    // Only delete if still in waiting state - never delete playing or finished games
    if (game && game.status === "waiting") {
      await ctx.db.delete(args.gameId);
      return { deleted: true };
    }
    // Game doesn't exist or has already started - don't delete
    return { deleted: false };
  },
});

// Scheduled function to clean up games that have been waiting for more than 5 minutes
// This is a backup cleanup in case scheduled deletions didn't run
// IMPORTANT: Only deletes games in "waiting" state - never deletes started games
export const cleanupWaitingGames = internalMutation({
  handler: async (ctx) => {
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000; // 5 minutes in milliseconds

    // Find all games that are in "waiting" state and were created more than 5 minutes ago
    const gamesToDelete = await ctx.db
      .query("games")
      .filter((q) => q.eq(q.field("status"), "waiting"))
      .filter((q) => q.lt(q.field("createdAt"), fiveMinutesAgo))
      .collect();

    // Delete each game, but double-check status before deleting as a safety measure
    let deletedCount = 0;
    for (const game of gamesToDelete) {
      // Extra safety check: verify game is still in waiting state before deleting
      // This prevents race conditions where a game might have started between query and delete
      const currentGame = await ctx.db.get(game._id);
      if (currentGame && currentGame.status === "waiting") {
        await ctx.db.delete(game._id);
        deletedCount++;
      }
    }

    return { deleted: deletedCount };
  },
});

// Schedule the cleanup to run every 5 minutes as a backup
crons.interval(
  "cleanup waiting games",
  { minutes: 5 },
  internal.scheduled.cleanupWaitingGames,
);

export default crons;
