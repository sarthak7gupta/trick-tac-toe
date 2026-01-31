import { v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";

export const createGame = mutation({
  args: {
    playerName: v.string(),
    gameType: v.optional(
      v.union(
        v.literal("classic"),
        v.literal("coverup"),
        v.literal("misere"),
        v.literal("notakto"),
        v.literal("ultimate"),
        v.literal("sos"),
        v.literal("treblecross"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const gameType = args.gameType || "classic";

    let gameId: string;

    const now = Date.now();

    if (gameType === "coverup") {
      gameId = await ctx.db.insert("games", {
        gameType: "coverup",
        board: new Array(9).fill(null),
        currentPlayer: "X",
        status: "waiting",
        winner: null,
        playerX: args.playerName,
        playerO: null,
        playerXLastActive: now,
        playerXPieces: { S: 3, M: 3, L: 3 },
        playerOPieces: { S: 3, M: 3, L: 3 },
        createdAt: now,
        updatedAt: now,
      });
    } else if (gameType === "ultimate") {
      gameId = await ctx.db.insert("games", {
        gameType: "ultimate",
        board: new Array(81).fill(null), // 9 small boards × 9 cells = 81 cells
        currentPlayer: "X",
        status: "waiting",
        winner: null,
        playerX: args.playerName,
        playerO: null,
        playerXLastActive: now,
        nextSmallBoard: null, // First player can play anywhere
        smallBoardWinners: new Array(9).fill(null), // Track winners of 9 small boards
        createdAt: now,
        updatedAt: now,
      });
    } else if (gameType === "sos") {
      gameId = await ctx.db.insert("games", {
        gameType: "sos",
        board: new Array(64).fill(null), // 8x8 grid = 64 cells
        currentPlayer: "X",
        status: "waiting",
        winner: null,
        playerX: args.playerName,
        playerO: null,
        playerXLastActive: now,
        createdAt: now,
        updatedAt: now,
      });
    } else if (gameType === "treblecross") {
      gameId = await ctx.db.insert("games", {
        gameType: "treblecross",
        board: new Array(15).fill(null), // 1×15 one-dimensional board
        currentPlayer: "X",
        status: "waiting",
        winner: null,
        playerX: args.playerName,
        playerO: null,
        playerXLastActive: now,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      gameId = await ctx.db.insert("games", {
        gameType: gameType,
        board: new Array(9).fill(null),
        currentPlayer: "X",
        status: "waiting",
        winner: null,
        playerX: args.playerName,
        playerO: null,
        playerXLastActive: now,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Schedule deletion after 5 minutes if game is still in waiting state
    await ctx.scheduler.runAfter(
      5 * 60 * 1000, // 5 minutes in milliseconds
      internal.scheduled.deleteGame,
      { gameId },
    );

    return gameId;
  },
});

export const joinGame = mutation({
  args: { gameId: v.id("games"), playerName: v.string() },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) {
      throw new Error("Game not found");
    }

    if (game.status !== "waiting") {
      throw new Error("Game is not available to join");
    }

    if (game.playerX === args.playerName) {
      throw new Error("You are already in this game as Player X");
    }

    if (game.playerO !== null && game.playerO !== args.playerName) {
      throw new Error("This game already has two players");
    }

    if (game.playerO === args.playerName) {
      // Player is already playerO, just return the gameId
      return args.gameId;
    }

    const now = Date.now();
    await ctx.db.patch(args.gameId, {
      playerO: args.playerName,
      playerOLastActive: now,
      status: "playing",
      updatedAt: now,
    });

    return args.gameId;
  },
});

export const makeMove = mutation({
  args: {
    gameId: v.id("games"),
    position: v.number(),
    playerName: v.string(),
    size: v.optional(v.union(v.literal("S"), v.literal("M"), v.literal("L"))),
    symbol: v.optional(v.union(v.literal("S"), v.literal("O"))), // For SOS games
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) {
      throw new Error("Game not found");
    }

    // Route to cover-up handler if needed
    if (game.gameType === "coverup") {
      if (!args.size) {
        throw new Error("Size is required for cover-up games");
      }
      // Handle cover-up move inline
      const coverUpBoard = game.board as unknown as ({
        player: "X" | "O";
        size: "S" | "M" | "L";
      } | null)[];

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

      // Check if player has the piece available
      const playerPieces = isPlayerX ? game.playerXPieces : game.playerOPieces;
      if (!playerPieces) {
        throw new Error("Player pieces not initialized");
      }

      if (playerPieces[args.size] <= 0) {
        throw new Error(`You don't have any ${args.size} pieces left`);
      }

      // Check if move is valid (empty or strictly smaller piece)
      const currentCell = coverUpBoard[args.position];
      if (currentCell !== null) {
        const sizeOrder = { S: 1, M: 2, L: 3 };
        if (sizeOrder[args.size] <= sizeOrder[currentCell.size]) {
          throw new Error(
            "You can only place a piece on an empty space or a strictly smaller piece",
          );
        }
      }

      // Make the move
      const newBoard = [...coverUpBoard];
      newBoard[args.position] = {
        player: playerSymbol,
        size: args.size,
      };

      // Update player pieces
      const updatedPieces = { ...playerPieces };
      updatedPieces[args.size] = updatedPieces[args.size] - 1;

      // Check for winner
      const winner = checkCoverUpWinner(newBoard);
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

      const now = Date.now();
      const updateData: any = {
        board: newBoard,
        currentPlayer: nextPlayer,
        status,
        winner: winner || (isTie ? "tie" : null),
        updatedAt: now,
      };

      // Update last active time and pieces for the player making the move
      if (isPlayerX) {
        updateData.playerXPieces = updatedPieces;
        updateData.playerXLastActive = now;
      } else {
        updateData.playerOPieces = updatedPieces;
        updateData.playerOLastActive = now;
      }

      await ctx.db.patch(args.gameId, updateData);

      return { winner, isTie };
    }

    // Route to ultimate handler if needed
    if (game.gameType === "ultimate") {
      return handleUltimateMove(ctx, args, game);
    }

    // Route to SOS handler if needed
    if (game.gameType === "sos") {
      return handleSOSMove(ctx, args, game);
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

    // Check if position is valid (9 for classic/misere/notakto, 15 for treblecross)
    const boardSize = game.gameType === "treblecross" ? 15 : 9;
    if (args.position < 0 || args.position >= boardSize) {
      throw new Error("Invalid position");
    }

    // For classic games, board is array of strings or null
    // Type assertion needed because schema allows both types
    const classicBoard = game.board as unknown as (string | null)[];
    if (classicBoard[args.position] !== null) {
      throw new Error("Position already taken");
    }

    // Make the move
    const newBoard = [...classicBoard];

    // For Notakto and Treblecross, both players place "X"
    if (game.gameType === "notakto" || game.gameType === "treblecross") {
      newBoard[args.position] = "X";
    } else {
      newBoard[args.position] = playerSymbol;
    }

    // Check for winner - misere, notakto, and treblecross have special logic
    let winner: "X" | "O" | null;
    if (game.gameType === "misere") {
      winner = checkMisereWinner(newBoard, playerSymbol);
    } else if (game.gameType === "notakto") {
      winner = checkNotaktoWinner(newBoard, playerSymbol);
    } else if (game.gameType === "treblecross") {
      winner = checkTreblecrossWinner(newBoard, playerSymbol);
    } else {
      winner = checkWinner(newBoard);
    }
    const isTie = !winner && newBoard.every((cell) => cell !== null);

    const nextPlayer = game.currentPlayer === "X" ? "O" : "X";
    const status = winner || isTie ? "finished" : "playing";

    const now = Date.now();
    const updateData: any = {
      board: newBoard as (
        | "X"
        | "O"
        | { player: "X" | "O"; size: "S" | "M" | "L" }
        | null
      )[], // Type assertion for classic games
      currentPlayer: nextPlayer,
      status,
      winner: winner || (isTie ? "tie" : null),
      updatedAt: now,
    };

    // Update last active time for the player making the move
    if (isPlayerX) {
      updateData.playerXLastActive = now;
    } else {
      updateData.playerOLastActive = now;
    }

    await ctx.db.patch(args.gameId, updateData);

    return { winner, isTie };
  },
});

export const getGame = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.gameId);
  },
});

// Mutation to update player's last active time
export const updateLastActive = mutation({
  args: { gameId: v.id("games"), playerName: v.string() },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) {
      return;
    }

    const now = Date.now();
    const updateData: any = { updatedAt: now };

    if (game.playerX === args.playerName) {
      updateData.playerXLastActive = now;
    } else if (game.playerO === args.playerName) {
      updateData.playerOLastActive = now;
    }

    if (Object.keys(updateData).length > 1) {
      await ctx.db.patch(args.gameId, updateData);
    }
  },
});

export const listGames = query({
  args: {
    gameType: v.optional(
      v.union(
        v.literal("classic"),
        v.literal("coverup"),
        v.literal("misere"),
        v.literal("notakto"),
        v.literal("ultimate"),
        v.literal("sos"),
        v.literal("treblecross"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    let query = ctx.db
      .query("games")
      .filter((q) => q.eq(q.field("status"), "waiting"));

    if (args.gameType) {
      query = query.filter((q) => q.eq(q.field("gameType"), args.gameType));
    }

    const games = await query.order("desc").take(10);
    return games;
  },
});

function checkWinner(board: (string | null)[]): "X" | "O" | null {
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
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as "X" | "O";
    }
  }

  return null;
}

function checkCoverUpWinner(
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

// Notakto: Both players place "X", player who completes a line of three X's LOSES (opponent wins)
function checkNotaktoWinner(
  board: (string | null)[],
  lastPlayer: "X" | "O",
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
    // In Notakto, all moves are "X", so check if all three are "X"
    if (board[a] === "X" && board[b] === "X" && board[c] === "X") {
      // Player who just placed the last X loses, so opponent wins
      return lastPlayer === "X" ? "O" : "X";
    }
  }

  return null;
}

// Treblecross: One-dimensional board, both players place X, win with three Xs in a row
function checkTreblecrossWinner(
  board: (string | null)[],
  lastPlayer: "X" | "O",
): "X" | "O" | null {
  // Check for three Xs in a row (horizontal only, since it's 1D)
  for (let i = 0; i <= board.length - 3; i++) {
    if (board[i] === "X" && board[i + 1] === "X" && board[i + 2] === "X") {
      // The player who just made the move wins
      return lastPlayer;
    }
  }
  return null;
}

// ============================================================================
// ULTIMATE TIC-TAC-TOE IMPLEMENTATION
// ============================================================================
// Rules:
// - 81 cells total: 9 small boards (3x3) arranged in a 3x3 grid
// - First move: Player can play in any of the 81 cells
// - Subsequent moves: Cell position in small board (0-8) determines which
//   big board (0-8) the opponent must play in next
// - If sent to a won/full board, opponent can play anywhere
// - Win by getting 3 small boards in a row (rows, columns, or diagonals)
// - Draw when all 9 small boards are won or tied
// ============================================================================

/**
 * Get the cells of a specific small board from the 81-cell board
 */
function getSmallBoardCells(
  board: (string | null)[],
  smallBoardIndex: number,
): (string | null)[] {
  const start = smallBoardIndex * 9;
  return board.slice(start, start + 9);
}

/**
 * Check if a small board is won or full
 */
function isSmallBoardComplete(
  board: (string | null)[],
  smallBoardIndex: number,
  smallBoardWinners: ("X" | "O" | "tie" | null)[],
): boolean {
  // Check if already marked as won/tied
  if (smallBoardWinners[smallBoardIndex] !== null) {
    return true;
  }
  // Check if all cells are filled
  const cells = getSmallBoardCells(board, smallBoardIndex);
  return cells.every((cell) => cell !== null);
}

/**
 * Check if a player has won 3 small boards in a row
 */
function checkUltimateWinner(
  smallBoardWinners: ("X" | "O" | "tie" | null)[],
): "X" | "O" | null {
  const winningLines = [
    [0, 1, 2], // top row
    [3, 4, 5], // middle row
    [6, 7, 8], // bottom row
    [0, 3, 6], // left column
    [1, 4, 7], // middle column
    [2, 5, 8], // right column
    [0, 4, 8], // diagonal top-left to bottom-right
    [2, 4, 6], // diagonal top-right to bottom-left
  ];

  for (const [a, b, c] of winningLines) {
    const winnerA = smallBoardWinners[a];
    const winnerB = smallBoardWinners[b];
    const winnerC = smallBoardWinners[c];

    // All three must be won by the same player (not tie)
    if (
      winnerA &&
      winnerA === winnerB &&
      winnerA === winnerC &&
      winnerA !== "tie"
    ) {
      return winnerA as "X" | "O";
    }
  }

  return null;
}

/**
 * Handle Ultimate Tic-Tac-Toe move
 */
async function handleUltimateMove(
  ctx: any,
  args: { gameId: any; position: number; playerName: string },
  game: any,
) {
  // Validate player
  const isPlayerX = game.playerX === args.playerName;
  const isPlayerO = game.playerO === args.playerName;
  if (!isPlayerX && !isPlayerO) {
    throw new Error("You are not a player in this game");
  }

  const playerSymbol = isPlayerX ? "X" : "O";
  if (game.currentPlayer !== playerSymbol) {
    throw new Error("Not your turn");
  }

  // Validate position (0-80 for 81 cells)
  if (args.position < 0 || args.position >= 81) {
    throw new Error("Invalid position");
  }

  // Calculate which small board (0-8) and which cell within that board (0-8)
  const smallBoardIndex = Math.floor(args.position / 9);
  const cellInSmallBoard = args.position % 9;

  // Get current board state
  const board = game.board as (string | null)[];
  const smallBoardWinners = game.smallBoardWinners || new Array(9).fill(null);

  // Check if player must play in a specific small board
  if (game.nextSmallBoard !== null && game.nextSmallBoard !== smallBoardIndex) {
    throw new Error(`You must play in small board ${game.nextSmallBoard + 1}`);
  }

  // Check if position is already taken
  if (board[args.position] !== null) {
    throw new Error("Position already taken");
  }

  // Check if target small board is already complete (won or full)
  if (isSmallBoardComplete(board, smallBoardIndex, smallBoardWinners)) {
    throw new Error("This small board is already won or full");
  }

  // Make the move
  const newBoard = [...board];
  newBoard[args.position] = playerSymbol;

  // Get the updated small board
  const smallBoardCells = getSmallBoardCells(newBoard, smallBoardIndex);

  // Check if this small board is now won
  const smallBoardWinner = checkWinner(smallBoardCells);
  const newSmallBoardWinners = [...smallBoardWinners];

  // Update small board winner status
  if (smallBoardWinner) {
    newSmallBoardWinners[smallBoardIndex] = smallBoardWinner;
  } else if (smallBoardCells.every((cell) => cell !== null)) {
    // Board is full but not won = tie
    newSmallBoardWinners[smallBoardIndex] = "tie";
  }

  // Determine next small board: cell position (0-8) in small board determines
  // which big board (0-8) opponent must play in next
  let nextSmallBoard: number | null = cellInSmallBoard;

  // If the target board is already complete, opponent can play anywhere
  if (isSmallBoardComplete(newBoard, nextSmallBoard, newSmallBoardWinners)) {
    nextSmallBoard = null;
  }

  // Check for overall game winner
  const overallWinner = checkUltimateWinner(newSmallBoardWinners);
  const isTie =
    !overallWinner && newSmallBoardWinners.every((winner) => winner !== null);

  // Update game state
  const nextPlayer = game.currentPlayer === "X" ? "O" : "X";
  const status = overallWinner || isTie ? "finished" : "playing";

  const now = Date.now();
  const updateData: any = {
    board: newBoard,
    currentPlayer: nextPlayer,
    status,
    winner: overallWinner || (isTie ? "tie" : null),
    nextSmallBoard,
    smallBoardWinners: newSmallBoardWinners,
    updatedAt: now,
  };

  // Update last active time
  if (isPlayerX) {
    updateData.playerXLastActive = now;
  } else {
    updateData.playerOLastActive = now;
  }

  await ctx.db.patch(args.gameId, updateData);

  return { winner: overallWinner, isTie };
}

// Helper function to handle SOS moves
async function handleSOSMove(
  ctx: any,
  args: {
    gameId: any;
    position: number;
    playerName: string;
    symbol?: "S" | "O";
  },
  game: any,
) {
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

  // Check if symbol is provided
  if (!args.symbol || (args.symbol !== "S" && args.symbol !== "O")) {
    throw new Error("Symbol is required for SOS games (must be 'S' or 'O')");
  }

  // Check if position is valid (0-63 for 8x8 grid)
  if (args.position < 0 || args.position >= 64) {
    throw new Error("Invalid position");
  }

  // For SOS games, board is array of strings or null
  const sosBoard = game.board as unknown as (string | null)[];
  if (sosBoard[args.position] !== null) {
    throw new Error("Position already taken");
  }

  // Make the move
  const newBoard = [...sosBoard];
  newBoard[args.position] = args.symbol;

  // Check for SOS sequences immediately after the move
  // If a player completes an SOS sequence, they win immediately
  const hasSOS = checkSOSSequence(newBoard, args.position, args.symbol);

  let winner: "X" | "O" | "tie" | null = null;
  if (hasSOS) {
    // Player who completed the SOS sequence wins
    winner = playerSymbol;
  } else {
    // Check if board is full (tie)
    const isTie = newBoard.every((cell) => cell !== null);
    if (isTie) {
      winner = "tie";
    }
  }

  const nextPlayer = game.currentPlayer === "X" ? "O" : "X";
  const status = winner ? "finished" : "playing";

  const now = Date.now();
  const updateData: any = {
    board: newBoard as (
      | "X"
      | "O"
      | "S"
      | { player: "X" | "O"; size: "S" | "M" | "L" }
      | null
    )[],
    currentPlayer: nextPlayer,
    status,
    winner: winner || null,
    updatedAt: now,
  };

  // Update last active time for the player making the move
  if (isPlayerX) {
    updateData.playerXLastActive = now;
  } else {
    updateData.playerOLastActive = now;
  }

  await ctx.db.patch(args.gameId, updateData);

  return { winner: winner === "tie" ? null : winner, isTie: winner === "tie" };
}

/**
 * Check if placing a symbol at the given position creates an SOS sequence
 * SOS sequence: S-O-S in any direction (horizontal, vertical, or diagonal)
 * Returns true if an SOS sequence is found
 */
function checkSOSSequence(
  board: (string | null)[],
  position: number,
  symbol: "S" | "O",
): boolean {
  const row = Math.floor(position / 8);
  const col = position % 8;
  const gridSize = 8;

  // Helper to get cell value safely
  const getCell = (r: number, c: number): string | null => {
    if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) return null;
    return board[r * gridSize + c];
  };

  // Check horizontal: S-O-S
  if (symbol === "S") {
    // Check left: S-O-[S] (current position is the right S)
    if (
      col >= 2 &&
      getCell(row, col - 2) === "S" &&
      getCell(row, col - 1) === "O"
    ) {
      return true;
    }
    // Check right: [S]-O-S (current position is the left S)
    if (
      col <= gridSize - 3 &&
      getCell(row, col + 1) === "O" &&
      getCell(row, col + 2) === "S"
    ) {
      return true;
    }
  } else if (symbol === "O") {
    // Check both sides: S-[O]-S (current position is the O)
    if (
      col >= 1 &&
      col <= gridSize - 2 &&
      getCell(row, col - 1) === "S" &&
      getCell(row, col + 1) === "S"
    ) {
      return true;
    }
  }

  // Check vertical: S-O-S
  if (symbol === "S") {
    // Check up: S-O-[S] (current position is the bottom S)
    if (
      row >= 2 &&
      getCell(row - 2, col) === "S" &&
      getCell(row - 1, col) === "O"
    ) {
      return true;
    }
    // Check down: [S]-O-S (current position is the top S)
    if (
      row <= gridSize - 3 &&
      getCell(row + 1, col) === "O" &&
      getCell(row + 2, col) === "S"
    ) {
      return true;
    }
  } else if (symbol === "O") {
    // Check both sides: S-[O]-S (current position is the O)
    if (
      row >= 1 &&
      row <= gridSize - 2 &&
      getCell(row - 1, col) === "S" &&
      getCell(row + 1, col) === "S"
    ) {
      return true;
    }
  }

  // Check diagonal top-left to bottom-right: S-O-S
  if (symbol === "S") {
    // Check up-left: S-O-[S] (current position is the bottom-right S)
    if (
      row >= 2 &&
      col >= 2 &&
      getCell(row - 2, col - 2) === "S" &&
      getCell(row - 1, col - 1) === "O"
    ) {
      return true;
    }
    // Check down-right: [S]-O-S (current position is the top-left S)
    if (
      row <= gridSize - 3 &&
      col <= gridSize - 3 &&
      getCell(row + 1, col + 1) === "O" &&
      getCell(row + 2, col + 2) === "S"
    ) {
      return true;
    }
  } else if (symbol === "O") {
    // Check both sides: S-[O]-S (current position is the O)
    if (
      row >= 1 &&
      row <= gridSize - 2 &&
      col >= 1 &&
      col <= gridSize - 2 &&
      getCell(row - 1, col - 1) === "S" &&
      getCell(row + 1, col + 1) === "S"
    ) {
      return true;
    }
  }

  // Check diagonal top-right to bottom-left: S-O-S
  if (symbol === "S") {
    // Check up-right: S-O-[S] (current position is the bottom-left S)
    if (
      row >= 2 &&
      col <= gridSize - 3 &&
      getCell(row - 2, col + 2) === "S" &&
      getCell(row - 1, col + 1) === "O"
    ) {
      return true;
    }
    // Check down-left: [S]-O-S (current position is the top-right S)
    if (
      row <= gridSize - 3 &&
      col >= 2 &&
      getCell(row + 1, col - 1) === "O" &&
      getCell(row + 2, col - 2) === "S"
    ) {
      return true;
    }
  } else if (symbol === "O") {
    // Check both sides: S-[O]-S (current position is the O)
    if (
      row >= 1 &&
      row <= gridSize - 2 &&
      col >= 1 &&
      col <= gridSize - 2 &&
      getCell(row - 1, col + 1) === "S" &&
      getCell(row + 1, col - 1) === "S"
    ) {
      return true;
    }
  }

  return false;
}

// Misere: Player who gets three in a row LOSES (opponent wins)
function checkMisereWinner(
  board: (string | null)[],
  _lastPlayer: "X" | "O",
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
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      // Player who got three in a row loses, so opponent wins
      const loser = board[a] as "X" | "O";
      return loser === "X" ? "O" : "X";
    }
  }

  return null;
}
