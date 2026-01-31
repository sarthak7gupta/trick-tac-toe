import { v } from "convex/values";
import { mutation } from "./_generated/server";

export const createCoverUpGame = mutation({
  args: { playerName: v.string() },
  handler: async (ctx, args) => {
    const gameId = await ctx.db.insert("games", {
      gameType: "coverup",
      board: new Array(9).fill(null),
      currentPlayer: "X",
      status: "waiting",
      winner: null,
      playerX: args.playerName,
      playerO: null,
      playerXPieces: { S: 3, M: 3, L: 3 },
      playerOPieces: { S: 3, M: 3, L: 3 },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return gameId;
  },
});

export const makeCoverUpMove = mutation({
  args: {
    gameId: v.id("games"),
    position: v.number(),
    size: v.union(v.literal("S"), v.literal("M"), v.literal("L")),
    playerName: v.string(),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) {
      throw new Error("Game not found");
    }

    if (game.gameType !== "coverup") {
      throw new Error("This is not a cover-up game");
    }

    if (game.status !== "playing") {
      throw new Error("Game is not in playing state");
    }

    // Check if it's the player's turn
    const isPlayerX = game.playerX === args.playerName;
    const isPlayerO = game.playerO === args.playerName;

    if (!isPlayerX && !isPlayerO) {
      throw new Error("You are not a player in this game");
    }

    const playerSymbol = isPlayerX ? "X" : "O";
    if (game.currentPlayer !== playerSymbol) {
      throw new Error("Not your turn");
    }

    // Check if position is valid
    if (args.position < 0 || args.position >= 9) {
      throw new Error("Invalid position");
    }

    // Check if player has the piece available
    const playerPieces = isPlayerX ? game.playerXPieces : game.playerOPieces;
    if (!playerPieces) {
      throw new Error("Player pieces not initialized");
    }

    if (playerPieces[args.size] <= 0) {
      throw new Error(`You don't have any ${args.size} pieces left`);
    }

    // Check if move is valid (empty or strictly smaller piece)
    const currentCell = game.board[args.position];
    if (currentCell !== null) {
      // Type guard: check if it's a cover-up piece object (not a classic string)
      if (typeof currentCell === "string") {
        throw new Error(
          "Invalid game state: classic game format detected in cover-up game",
        );
      }
      const sizeOrder = { S: 1, M: 2, L: 3 };
      if (sizeOrder[args.size] <= sizeOrder[currentCell.size]) {
        throw new Error(
          "You can only place a piece on an empty space or a strictly smaller piece",
        );
      }
    }

    // Make the move
    const newBoard = [...game.board];
    newBoard[args.position] = {
      player: playerSymbol,
      size: args.size,
    };

    // Update player pieces
    const updatedPieces = { ...playerPieces };
    updatedPieces[args.size] = updatedPieces[args.size] - 1;

    // Check for winner - type assertion needed because we know this is cover-up format
    const winner = checkWinner(
      newBoard as ({ player: "X" | "O"; size: "S" | "M" | "L" } | null)[],
    );
    const isTie =
      !winner &&
      newBoard.every((cell) => cell !== null) &&
      (isPlayerX ? updatedPieces : game.playerXPieces!).S === 0 &&
      (isPlayerX ? updatedPieces : game.playerXPieces!).M === 0 &&
      (isPlayerX ? updatedPieces : game.playerXPieces!).L === 0 &&
      (isPlayerX ? game.playerOPieces! : updatedPieces).S === 0 &&
      (isPlayerX ? game.playerOPieces! : updatedPieces).M === 0 &&
      (isPlayerX ? game.playerOPieces! : updatedPieces).L === 0;

    const nextPlayer = game.currentPlayer === "X" ? "O" : "X";
    const status = winner || isTie ? "finished" : "playing";

    const updateData: any = {
      board: newBoard,
      currentPlayer: nextPlayer,
      status,
      winner: winner || (isTie ? "tie" : null),
      updatedAt: Date.now(),
    };

    if (isPlayerX) {
      updateData.playerXPieces = updatedPieces;
    } else {
      updateData.playerOPieces = updatedPieces;
    }

    await ctx.db.patch(args.gameId, updateData);

    return { winner, isTie };
  },
});

function checkWinner(
  board: ({ player: "X" | "O"; size: "S" | "M" | "L" } | null)[],
): "X" | "O" | null {
  const lines = [
    [0, 1, 2], // top row
    [3, 4, 5], // middle row
    [6, 7, 8], // bottom row
    [0, 3, 6], // left column
    [1, 4, 7], // middle column
    [2, 5, 8], // right column
    [0, 4, 8], // diagonal top-left to bottom-right
    [2, 4, 6], // diagonal top-right to bottom-left
  ];

  for (const line of lines) {
    const [a, b, c] = line;
    const cellA = board[a];
    const cellB = board[b];
    const cellC = board[c];

    if (
      cellA &&
      cellB &&
      cellC &&
      cellA.player === cellB.player &&
      cellA.player === cellC.player
    ) {
      return cellA.player;
    }
  }

  return null;
}
