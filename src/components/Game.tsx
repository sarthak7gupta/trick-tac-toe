import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { MakeMoveInputSchema, type PieceSize } from "../schemas/game";
import Board from "./Board";
import CoverUpBoard from "./CoverUpBoard";
import LiveRegion from "./LiveRegion";
import Modal from "./Modal";
import PieceSelector from "./PieceSelector";
import SOSBoard from "./SOSBoard";
import SymbolSelector from "./SymbolSelector";
import TreblecrossBoard from "./TreblecrossBoard";
import UltimateBoard from "./UltimateBoard";

interface GameProps {
  gameId: Id<"games">;
  playerName: string;
  onBack: () => void;
}

export default function Game({ gameId, playerName, onBack }: GameProps) {
  const { t } = useTranslation();
  const [announcement, setAnnouncement] = useState("");
  const [selectedPieceSize, setSelectedPieceSize] = useState<PieceSize | null>(
    null,
  );
  const [selectedSymbol, setSelectedSymbol] = useState<"S" | "O" | null>(null); // For SOS games
  const [showOpponentLeftModal, setShowOpponentLeftModal] = useState(false);
  const game = useQuery(api.games.getGame, { gameId });
  const makeMove = useMutation(api.games.makeMove);
  const updateLastActive = useMutation(api.games.updateLastActive);

  const isPlayerX = game?.playerX === playerName;
  const isPlayerO = game?.playerO === playerName;
  const isPlayer = isPlayerX || isPlayerO;
  const isNotakto = game?.gameType === "notakto";
  const isTreblecross = game?.gameType === "treblecross";
  // Actual player symbol for turn checking
  const actualPlayerSymbol = isPlayerX ? "X" : "O";
  // Display symbol - in Notakto and Treblecross, both players place "X", so display "X" for both
  const playerSymbol = isNotakto || isTreblecross ? "X" : actualPlayerSymbol;
  const isMyTurn =
    game && isPlayer && game.currentPlayer === actualPlayerSymbol;
  const isWaiting = game?.status === "waiting";
  const isCoverUp = game?.gameType === "coverup";
  const isUltimate = game?.gameType === "ultimate";
  const isSOS = game?.gameType === "sos";

  // Announce game state changes
  useEffect(() => {
    if (!game) return;

    if (game.status === "finished") {
      if (game.winner === "tie") {
        setAnnouncement(t("game.tie"));
      } else if (game.winner === actualPlayerSymbol) {
        setAnnouncement(t("game.youWon"));
      } else if (isPlayer) {
        setAnnouncement(t("game.youLost"));
      }
    } else if (isMyTurn && game.status === "playing") {
      // In Notakto, always show "X" since both players place X
      const displaySymbol = isNotakto ? "X" : playerSymbol;
      setAnnouncement(t("game.yourTurn", { symbol: displaySymbol }));
    }
  }, [
    game?.status,
    game?.winner,
    isMyTurn,
    playerSymbol,
    isPlayer,
    t,
    game,
    actualPlayerSymbol,
    isNotakto,
  ]);

  // Update last active time periodically
  useEffect(() => {
    if (!game || !isPlayer || game.status === "finished") {
      return;
    }

    // Update last active immediately
    updateLastActive({ gameId, playerName }).catch(console.error);

    // Update every 10 seconds while game is active
    const interval = setInterval(() => {
      updateLastActive({ gameId, playerName }).catch(console.error);
    }, 10000);

    return () => clearInterval(interval);
  }, [gameId, playerName, isPlayer, game?.status, updateLastActive, game]);

  // Detect when opponent leaves (hasn't been active for 30 seconds)
  useEffect(() => {
    if (
      !game ||
      !isPlayer ||
      game.status !== "playing" ||
      game.status === "finished"
    ) {
      return;
    }

    const checkOpponentActivity = () => {
      const now = Date.now();
      const thirtySecondsAgo = now - 30 * 1000;

      const opponentLastActive = isPlayerX
        ? game.playerOLastActive
        : game.playerXLastActive;

      // If opponent hasn't been active in the last 30 seconds, show modal
      if (opponentLastActive && opponentLastActive < thirtySecondsAgo) {
        setShowOpponentLeftModal(true);
      } else {
        setShowOpponentLeftModal(false);
      }
    };

    // Check immediately
    checkOpponentActivity();

    // Check every 5 seconds
    const interval = setInterval(checkOpponentActivity, 5000);

    return () => clearInterval(interval);
  }, [
    game,
    isPlayer,
    isPlayerX,
    game?.playerXLastActive,
    game?.playerOLastActive,
  ]);

  if (game === undefined) {
    return (
      <div className="loading" role="status" aria-live="polite">
        {t("game.loading")}
      </div>
    );
  }

  if (game === null) {
    return (
      <div className="error" role="alert">
        {t("game.gameNotFound")}
      </div>
    );
  }

  const handleCellClick = async (position: number, droppedSize?: PieceSize) => {
    if (!isMyTurn || game.status !== "playing") {
      return;
    }

    // Use droppedSize if provided (from drag and drop), otherwise use selectedPieceSize
    const sizeToUse = droppedSize || selectedPieceSize;

    if (isCoverUp && !sizeToUse) {
      setAnnouncement(t("coverup.selectPieceFirst"));
      return;
    }

    if (isSOS && !selectedSymbol) {
      setAnnouncement(t("sos.selectSymbolFirst"));
      return;
    }

    try {
      // Validate input with Zod (gameId is validated by Convex)
      const validatedInput = MakeMoveInputSchema.parse({
        position,
        playerName,
        size: isCoverUp ? sizeToUse : undefined,
        symbol: isSOS ? selectedSymbol : undefined,
      });

      await makeMove({
        gameId,
        position: validatedInput.position,
        playerName: validatedInput.playerName,
        size: validatedInput.size,
        symbol: validatedInput.symbol,
      });
      setSelectedPieceSize(null); // Reset selection after move
      setSelectedSymbol(null); // Reset symbol selection after move
    } catch (error) {
      console.error("Failed to make move:", error);
      let errorMessage = t("errors.moveFailed");

      // Handle Zod validation errors
      if (error instanceof Error && error.name === "ZodError") {
        errorMessage = t("errors.invalidInput");
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      setAnnouncement(errorMessage);
      alert(errorMessage);
    }
  };

  const getStatusMessage = () => {
    if (isWaiting) {
      if (isPlayerX) {
        return t("game.waitingForPlayer");
      }
      return t("game.gameWaiting");
    }

    if (game.status === "finished") {
      if (game.winner === "tie") {
        return t("game.tie");
      }
      // Use actualPlayerSymbol for winner comparison (not display symbol)
      if (game.winner === actualPlayerSymbol) {
        return t("game.youWon");
      }
      return t("game.youLost");
    }

    if (isMyTurn) {
      // In Notakto and Treblecross, always show "X" since both players place X
      const displaySymbol = isNotakto || isTreblecross ? "X" : playerSymbol;
      return t("game.yourTurn", { symbol: displaySymbol });
    }
    if (isPlayer) {
      return t("game.waitingForOpponent");
    }
    // In Notakto, always show "X" for the current player
    const displayCurrentPlayer = isNotakto ? "X" : game.currentPlayer;
    return t("game.watching", { symbol: displayCurrentPlayer });
  };

  const opponentName = isPlayerX ? game.playerO : game.playerX;

  return (
    <div className="game-container" role="main" aria-label={t("game.title")}>
      <LiveRegion
        message={announcement}
        priority={game.status === "finished" ? "assertive" : "polite"}
      />
      <Modal
        isOpen={showOpponentLeftModal}
        onClose={() => setShowOpponentLeftModal(false)}
        title={t("game.opponentLeft")}
        message={t("game.opponentLeftMessage", {
          name: opponentName || t("game.opponent"),
        })}
        buttonText={t("game.backToLobby")}
        onButtonClick={onBack}
      />
      <div className="game-header">
        <button
          onClick={onBack}
          className="back-button"
          aria-label={t("game.backToLobby")}
        >
          ← {t("game.backToLobby")}
        </button>
        <h1>
          {game.gameType === "coverup"
            ? t("lobby.coverup")
            : game.gameType === "misere"
              ? t("lobby.misere")
              : game.gameType === "notakto"
                ? t("lobby.notakto")
                : game.gameType === "ultimate"
                  ? t("lobby.ultimate")
                  : game.gameType === "sos"
                    ? t("lobby.sos")
                    : game.gameType === "treblecross"
                      ? t("lobby.treblecross")
                      : t("lobby.classic")}
        </h1>
      </div>

      <div className="game-info">
        <div className="players" role="group" aria-label="Players">
          <div
            className={`player ${isPlayerX ? "you" : ""}`}
            role="group"
            aria-label={`${t("game.playerX")}: ${game.playerX}`}
          >
            <span className="player-label">{t("game.playerX")}:</span>
            <span className="player-name">{game.playerX}</span>
          </div>
          <div className="vs" aria-hidden="true">
            {t("game.vs")}
          </div>
          <div
            className={`player ${isPlayerO ? "you" : ""}`}
            role="group"
            aria-label={`${t("game.playerO")}: ${game.playerO || t("game.waiting")}`}
          >
            <span className="player-label">{t("game.playerO")}:</span>
            <span className="player-name">
              {game.playerO || t("game.waiting")}
            </span>
          </div>
        </div>

        <div
          className={`status-message ${isMyTurn ? "your-turn" : ""}`}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {getStatusMessage()}
        </div>
      </div>

      {isCoverUp ? (
        <>
          {isPlayer && game.status === "playing" && (
            <PieceSelector
              availablePieces={
                isPlayerX ? game.playerXPieces! : game.playerOPieces!
              }
              opponentPieces={
                isPlayerX ? game.playerOPieces! : game.playerXPieces!
              }
              selectedSize={selectedPieceSize}
              onSelectSize={setSelectedPieceSize}
              disabled={!isMyTurn || game.status !== "playing"}
              playerSymbol={playerSymbol}
              opponentSymbol={isPlayerX ? "O" : "X"}
            />
          )}
          <CoverUpBoard
            board={
              game.board as ({
                player: "X" | "O";
                size: "S" | "M" | "L";
              } | null)[]
            }
            onCellClick={handleCellClick}
            disabled={!isMyTurn || game.status !== "playing"}
            winningCells={getWinningCells(game.board)}
            currentPlayer={game.currentPlayer}
            playerSymbol={playerSymbol}
            selectedSize={selectedPieceSize}
          />
        </>
      ) : isUltimate ? (
        <UltimateBoard
          board={game.board as (string | null)[]}
          onCellClick={handleCellClick}
          disabled={!isMyTurn || game.status !== "playing"}
          currentPlayer={game.currentPlayer}
          playerSymbol={playerSymbol}
          nextSmallBoard={game.nextSmallBoard ?? null}
          smallBoardWinners={game.smallBoardWinners ?? new Array(9).fill(null)}
        />
      ) : isSOS ? (
        <>
          {isPlayer && game.status === "playing" && (
            <SymbolSelector
              selectedSymbol={selectedSymbol}
              onSelectSymbol={setSelectedSymbol}
              disabled={!isMyTurn || game.status !== "playing"}
            />
          )}
          <SOSBoard
            board={game.board as (string | null)[]}
            onCellClick={handleCellClick}
            disabled={!isMyTurn || game.status !== "playing"}
            winningCells={getWinningCells(game.board)}
            currentPlayer={game.currentPlayer}
            playerSymbol={playerSymbol}
          />
        </>
      ) : isTreblecross ? (
        <TreblecrossBoard
          board={game.board as (string | null)[]}
          onCellClick={handleCellClick}
          disabled={!isMyTurn || game.status !== "playing"}
          winningCells={getWinningCells(game.board)}
          currentPlayer={game.currentPlayer}
          playerSymbol={playerSymbol}
        />
      ) : (
        <Board
          board={game.board as (string | null)[]}
          onCellClick={handleCellClick}
          disabled={!isMyTurn || game.status !== "playing"}
          winningCells={getWinningCells(game.board)}
          currentPlayer={game.currentPlayer}
          playerSymbol={playerSymbol}
        />
      )}

      {game.status === "finished" && (
        <button
          onClick={onBack}
          className="new-game-button"
          aria-label={t("game.backToLobby")}
        >
          {t("game.backToLobby")}
        </button>
      )}
    </div>
  );
}

function getWinningCells(
  board:
    | (string | null)[]
    | ({ player: "X" | "O"; size: "S" | "M" | "L" } | null)[],
): number[] {
  // For SOS games (64 cells), we don't track winning cells since game ends immediately on SOS
  if (board.length === 64) {
    return [];
  }

  // For Treblecross (15 cells, 1D board), check for three Xs in a row
  if (board.length === 15) {
    for (let i = 0; i <= board.length - 3; i++) {
      const cellA = board[i];
      const cellB = board[i + 1];
      const cellC = board[i + 2];
      if (cellA === "X" && cellB === "X" && cellC === "X") {
        return [i, i + 1, i + 2];
      }
    }
    return [];
  }

  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  for (const line of lines) {
    const [a, b, c] = line;
    const cellA = board[a];
    const cellB = board[b];
    const cellC = board[c];

    // Handle classic games (string | null)
    if (typeof cellA === "string" && cellA === cellB && cellA === cellC) {
      return line;
    }

    // Handle cover-up games (object | null)
    if (
      cellA &&
      typeof cellA === "object" &&
      cellB &&
      typeof cellB === "object" &&
      cellC &&
      typeof cellC === "object"
    ) {
      if (cellA.player === cellB.player && cellA.player === cellC.player) {
        return line;
      }
    }
  }

  return [];
}
