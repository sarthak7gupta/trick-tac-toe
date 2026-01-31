import { z } from "zod";

// Game type enum
export const GameTypeSchema = z.enum([
  "classic",
  "coverup",
  "misere",
  "notakto",
  "ultimate",
  "sos",
  "treblecross",
]);

// Player symbol enum
export const PlayerSymbolSchema = z.enum(["X", "O"]);

// Game status enum
export const GameStatusSchema = z.enum(["waiting", "playing", "finished"]);

// Winner enum
export const WinnerSchema = z.enum(["X", "O", "tie"]).nullable();

// Piece size enum (for cover-up games)
export const PieceSizeSchema = z.enum(["S", "M", "L"]);

// Cover-up piece schema
export const CoverUpPieceSchema = z.object({
  player: PlayerSymbolSchema,
  size: PieceSizeSchema,
});

// Board cell schema (can be classic string, cover-up piece, or null)
export const BoardCellSchema = z.union([
  PlayerSymbolSchema,
  CoverUpPieceSchema,
  z.null(),
]);

// Board schema (array of 9 cells)
export const BoardSchema = z.array(BoardCellSchema).length(9);

// Player pieces schema (for cover-up games)
export const PlayerPiecesSchema = z.object({
  S: z.number().int().min(0),
  M: z.number().int().min(0),
  L: z.number().int().min(0),
});

// Game schema
export const GameSchema = z.object({
  _id: z.string(), // Convex ID as string
  _creationTime: z.number().optional(),
  gameType: GameTypeSchema,
  board: BoardSchema,
  currentPlayer: PlayerSymbolSchema,
  status: GameStatusSchema,
  winner: WinnerSchema,
  playerX: z.string().min(1),
  playerO: z.string().nullable(),
  playerXLastActive: z.number().optional(),
  playerOLastActive: z.number().optional(),
  playerXPieces: PlayerPiecesSchema.optional(),
  playerOPieces: PlayerPiecesSchema.optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

// Create game input schema
export const CreateGameInputSchema = z.object({
  playerName: z.string().min(1).max(50),
  gameType: GameTypeSchema.optional().default("classic"),
});

// Join game input schema
export const JoinGameInputSchema = z.object({
  gameId: z.string().min(1),
  playerName: z.string().min(1).max(50),
});

// Make move input schema (gameId is validated by Convex, we just validate the other fields)
// Position can be 0-8 for classic games, 0-80 for Ultimate tic-tac-toe
export const MakeMoveInputSchema = z.object({
  position: z.number().int().min(0).max(80), // Allow up to 80 for Ultimate (81 cells)
  playerName: z.string().min(1).max(50),
  size: PieceSizeSchema.optional(),
  symbol: z.enum(["S", "O"]).optional(), // For SOS games
});

// Type exports
export type GameType = z.infer<typeof GameTypeSchema>;
export type PlayerSymbol = z.infer<typeof PlayerSymbolSchema>;
export type GameStatus = z.infer<typeof GameStatusSchema>;
export type Winner = z.infer<typeof WinnerSchema>;
export type PieceSize = z.infer<typeof PieceSizeSchema>;
export type CoverUpPiece = z.infer<typeof CoverUpPieceSchema>;
export type BoardCell = z.infer<typeof BoardCellSchema>;
export type Board = z.infer<typeof BoardSchema>;
export type PlayerPieces = z.infer<typeof PlayerPiecesSchema>;
export type Game = z.infer<typeof GameSchema>;
export type CreateGameInput = z.infer<typeof CreateGameInputSchema>;
export type JoinGameInput = z.infer<typeof JoinGameInputSchema>;
export type MakeMoveInput = z.infer<typeof MakeMoveInputSchema>;
