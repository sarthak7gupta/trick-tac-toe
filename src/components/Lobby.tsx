import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  CreateGameInputSchema,
  type GameType,
  GameTypeSchema,
} from "../schemas/game";
import LiveRegion from "./LiveRegion";

const LAST_GAME_TYPE_KEY = "trick-tac-toe-last-game-type";

interface LobbyProps {
  playerName: string;
  onJoinGame: (gameId: Id<"games">) => void;
}

export default function Lobby({ playerName, onJoinGame }: LobbyProps) {
  const { t } = useTranslation();
  const [isCreating, setIsCreating] = useState(false);

  // Load last game type from localStorage, default to "classic"
  const getLastGameType = (): GameType => {
    if (typeof window === "undefined") return "classic";
    const lastType = localStorage.getItem(LAST_GAME_TYPE_KEY);
    if (lastType && GameTypeSchema.safeParse(lastType).success) {
      return lastType as GameType;
    }
    return "classic";
  };

  const [gameType, setGameType] = useState<GameType>(getLastGameType());
  const [announcement, setAnnouncement] = useState("");
  const createGame = useMutation(api.games.createGame);
  const joinGame = useMutation(api.games.joinGame);
  const availableGames = useQuery(api.games.listGames, { gameType: undefined });

  // Save game type to localStorage when it changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(LAST_GAME_TYPE_KEY, gameType);
    }
  }, [gameType]);

  const handleCreateGame = async () => {
    setIsCreating(true);
    setAnnouncement("");
    try {
      // Validate input with Zod
      const validatedInput = CreateGameInputSchema.parse({
        playerName,
        gameType,
      });

      const gameId = await createGame(validatedInput);
      setAnnouncement(t("lobby.createGame"));
      onJoinGame(gameId);
    } catch (error) {
      console.error("Failed to create game:", error);
      let errorMsg = t("errors.createGameFailed");

      // Handle Zod validation errors
      if (error instanceof Error && error.name === "ZodError") {
        errorMsg = t("errors.invalidInput");
      }

      setAnnouncement(errorMsg);
      alert(errorMsg);
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinGame = async (gameId: Id<"games">) => {
    setAnnouncement("");
    try {
      await joinGame({ gameId, playerName });
      setAnnouncement(t("lobby.joinGame"));
      onJoinGame(gameId);
    } catch (error) {
      console.error("Failed to join game:", error);
      const errorMessage =
        error instanceof Error ? error.message : t("errors.joinGameFailed");
      setAnnouncement(errorMessage);
      alert(errorMessage);
    }
  };

  return (
    <div className="lobby" role="region" aria-label={t("lobby.availableGames")}>
      <LiveRegion message={announcement} />
      <h1>{t("lobby.welcome", { name: playerName })}</h1>
      <div className="lobby-actions">
        <div className="game-type-selector">
          <label htmlFor="game-type-select" className="game-type-label">
            {t("lobby.gameType")}:
          </label>
          <select
            id="game-type-select"
            value={gameType}
            onChange={(e) => {
              const parsed = GameTypeSchema.safeParse(e.target.value);
              if (parsed.success) {
                setGameType(parsed.data);
              }
            }}
            className="game-type-select"
            disabled={isCreating}
          >
            <option value="classic">{t("lobby.classic")}</option>
            <option value="coverup">{t("lobby.coverup")}</option>
            <option value="misere">{t("lobby.misere")}</option>
            <option value="notakto">{t("lobby.notakto")}</option>
            <option value="ultimate">{t("lobby.ultimate")}</option>
            <option value="sos">{t("lobby.sos")}</option>
            <option value="treblecross">{t("lobby.treblecross")}</option>
          </select>
        </div>
        <button
          onClick={handleCreateGame}
          disabled={isCreating}
          className="create-game-button"
          aria-busy={isCreating}
          aria-label={isCreating ? t("lobby.creating") : t("lobby.createGame")}
        >
          {isCreating ? t("lobby.creating") : t("lobby.createGame")}
        </button>
      </div>

      <section
        className="available-games"
        aria-labelledby="available-games-heading"
      >
        <h2 id="available-games-heading">{t("lobby.availableGames")}</h2>
        {availableGames === undefined ? (
          <p aria-live="polite">{t("lobby.loadingGames")}</p>
        ) : availableGames.length === 0 ? (
          <p>{t("lobby.noGames")}</p>
        ) : (
          <div className="game-list" role="list">
            {availableGames.map((game) => (
              <article key={game._id} className="game-item" role="listitem">
                <div className="game-info">
                  <span>
                    {t("lobby.playerX")}: {game.playerX}
                  </span>
                  <span className="game-type-badge">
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
                  </span>
                  <span
                    className="game-status"
                    aria-label={`${t("lobby.status")}: ${game.status}`}
                  >
                    {game.status}
                  </span>
                </div>
                <button
                  onClick={() => handleJoinGame(game._id)}
                  className="join-button"
                  aria-label={`${t("lobby.joinGame")} - ${t("lobby.playerX")}: ${game.playerX}`}
                >
                  {t("lobby.joinGame")}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
