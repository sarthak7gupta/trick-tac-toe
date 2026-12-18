import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { modes } from "../src/engine";
import { limitTables } from "./limitsSchema";

export const roomMode = v.union(...modes.map((mode) => v.literal(mode)));
const player = v.union(v.literal("X"), v.literal("O"));
const winner = v.union(player, v.literal("tie"), v.null());
const size = v.union(v.literal("S"), v.literal("M"), v.literal("L"));
const pieces = v.object({ S: v.number(), M: v.number(), L: v.number() });
export const roomMove = v.object({
  position: v.number(),
  digit: v.optional(v.number()),
  second: v.optional(v.number()),
  size: v.optional(size),
  symbol: v.optional(v.union(v.literal("S"), player)),
});
const pair = v.object({ X: v.number(), O: v.number() });

export default defineSchema({
  ...limitTables,
  ratings: defineTable({
    hash: v.string(),
    elo: v.number(),
    games: v.number(),
    active: v.optional(v.id("rooms")),
  })
    .index("by_hash", ["hash"])
    .index("by_unused", ["games", "active"]),
  rooms: defineTable({
    ranked: v.optional(v.boolean()),
    ratings: v.optional(pair),
    deltaX: v.optional(v.number()),
    turnSeconds: v.optional(v.number()),
    deadline: v.optional(v.number()),
    reason: v.optional(v.union(v.literal("timeout"), v.literal("forfeit"))),
    privateRoom: v.boolean(),
    bestOf: v.union(v.literal(1), v.literal(3)),
    names: v.object({ X: v.string(), O: v.union(v.string(), v.null()) }),
    status: v.union(
      v.literal("waiting"),
      v.literal("confirming"),
      v.literal("playing"),
      v.literal("finished"),
    ),
    score: pair,
    round: v.number(),
    ready: v.array(player),
    state: v.object({
      mode: roomMode,
      seed: v.optional(v.number()),
      data: v.optional(v.array(v.number())),
      board: v.array(v.union(v.null(), v.string(), v.object({ player, size }))),
      turn: player,
      winner,
      line: v.array(v.number()),
      pieces: v.object({ X: pieces, O: pieces }),
      next: v.union(v.number(), v.null()),
      small: v.array(winner),
      links: v.optional(v.array(roomMove)),
      collapse: v.optional(v.number()),
      history: v.array(roomMove),
    }),
  }).index("lobby", ["privateRoom", "status"]),
  // Presence updates must not invalidate every public lobby subscription.
  roomSessions: defineTable({
    queued: v.optional(v.boolean()),
    roomId: v.id("rooms"),
    hashes: v.object({ X: v.string(), O: v.union(v.string(), v.null()) }),
    lastActive: pair,
    expiresAt: v.number(),
  })
    .index("by_host", ["hashes.X", "expiresAt"])
    .index("queue", ["queued", "expiresAt"])
    .index("by_room", ["roomId"])
    .index("by_expiry", ["expiresAt"]),

  // Keep existing deployments' legacy records intact. New matches only use rooms.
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
