import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  games: defineTable({
    gameType: v.union(
      v.literal("classic"),
      v.literal("coverup"),
      v.literal("misere"),
      v.literal("notakto"),
      v.literal("ultimate"),
      v.literal("sos"),
      v.literal("treblecross"),
    ),
    // Board can be either classic format (string | null) or cover-up format (object | null)
    board: v.array(
      v.union(
        // Classic format: just "X" or "O"
        // SOS format: "S" or "O"
        v.union(v.literal("X"), v.literal("O"), v.literal("S")),
        // Cover-up format: object with player and size
        v.object({
          player: v.union(v.literal("X"), v.literal("O")),
          size: v.union(v.literal("S"), v.literal("M"), v.literal("L")),
        }),
        v.null(),
      ),
    ),
    currentPlayer: v.union(v.literal("X"), v.literal("O")),
    status: v.union(
      v.literal("waiting"),
      v.literal("playing"),
      v.literal("finished"),
    ),
    winner: v.union(v.literal("X"), v.literal("O"), v.literal("tie"), v.null()),
    playerX: v.string(),
    playerO: v.union(v.string(), v.null()),
    // Track last active time for each player to detect disconnections
    playerXLastActive: v.optional(v.number()),
    playerOLastActive: v.optional(v.number()),
    // For cover-up: track remaining pieces for each player
    playerXPieces: v.optional(
      v.object({
        S: v.number(),
        M: v.number(),
        L: v.number(),
      }),
    ),
    playerOPieces: v.optional(
      v.object({
        S: v.number(),
        M: v.number(),
        L: v.number(),
      }),
    ),
    // For ultimate: track which small board the next player must play in (0-8, or null for any)
    nextSmallBoard: v.optional(v.union(v.number(), v.null())),
    // For ultimate: track which small boards are won (array of 9, each is "X", "O", "tie", or null)
    smallBoardWinners: v.optional(
      v.array(
        v.union(v.literal("X"), v.literal("O"), v.literal("tie"), v.null()),
      ),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),
});
