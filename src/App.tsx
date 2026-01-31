import { ConvexProvider, ConvexReactClient } from "convex/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import DarkModeToggle from "./components/DarkModeToggle";
import Game from "./components/Game";
import LanguageSwitcher from "./components/LanguageSwitcher";
import Lobby from "./components/Lobby";
import SkipLink from "./components/SkipLink";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

function App() {
  const { t } = useTranslation();
  const [playerNameInput, setPlayerNameInput] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [gameId, setGameId] = useState<string | null>(null);

  const handleSubmitName = () => {
    const trimmed = playerNameInput.trim();
    if (trimmed) {
      setPlayerName(trimmed);
    }
  };

  if (!playerName) {
    return (
      <ConvexProvider client={convex}>
        <div className="app">
          <SkipLink targetId="main-content" />
          <div className="top-controls">
            <DarkModeToggle />
            <LanguageSwitcher />
          </div>
          <main id="main-content" className="login-container">
            <h1>{t("app.title")}</h1>
            <label htmlFor="player-name-input" className="sr-only">
              {t("app.enterName")}
            </label>
            <input
              id="player-name-input"
              type="text"
              placeholder={t("app.enterName")}
              value={playerNameInput}
              onChange={(e) => setPlayerNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSubmitName();
                }
              }}
              className="name-input"
              aria-required="true"
            />
            <button
              type="button"
              onClick={handleSubmitName}
              className="start-button"
              aria-label={t("app.startPlaying")}
            >
              {t("app.startPlaying")}
            </button>
          </main>
        </div>
      </ConvexProvider>
    );
  }

  return (
    <ConvexProvider client={convex}>
      <div className="app">
        <SkipLink targetId="main-content" />
        <div className="top-controls">
          <DarkModeToggle />
          <LanguageSwitcher />
        </div>
        <main id="main-content">
          {gameId ? (
            <Game
              gameId={gameId}
              playerName={playerName}
              onBack={() => setGameId(null)}
            />
          ) : (
            <Lobby playerName={playerName} onJoinGame={setGameId} />
          )}
        </main>
      </div>
    </ConvexProvider>
  );
}

export default App;
