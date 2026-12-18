import {
  CalendarDays,
  Languages,
  Moon,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ContinueGames } from "./ContinueGames";
import { type Copy, copy, type Lang } from "./copy";
import { bot, legal, type Player, play } from "./engine";
import {
  adapt,
  advance,
  blank,
  daily,
  type Match,
  record,
  restart,
  seriesOver,
} from "./match";
import { RankedStatus, Room } from "./Online";
import { Party } from "./Party.tsx";
import Playfield from "./Playfield";
import { decodeReplay } from "./review";
import { Shelf } from "./Shelf";
import { chime, unlock } from "./sound";
import { read, retryStorage, useSaved, useStorageWarning } from "./store";
import { Dialog, Profile, Replay, Share, Table } from "./Table";
import { Workshop } from "./Workshop.tsx";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./studio.css";

function Puzzle({
  c,
  day,
  solved,
  finish,
  close,
}: {
  c: Copy;
  day: number;
  solved: boolean;
  finish: () => void;
  close: () => void;
}) {
  const board = useMemo(() => daily(day), [day]);
  const [result, set] = useState(() =>
    solved
      ? (legal(board)
          .map((move) => play(board, move))
          .find((next) => next.winner === board.turn) ?? board)
      : board,
  );
  const failed = result !== board && result.winner !== board.turn;
  return (
    <Dialog c={c} title={c.t("daily")} close={close}>
      <p>
        {c.t(board.mode)} · {c.rule(board.mode)}
      </p>
      <h3 role="status">
        {solved
          ? c.t("solved")
          : failed
            ? c.t("tryagain")
            : `${c.t("solve")} · ${board.turn}`}
      </h3>
      <Playfield
        lang={c.lang}
        state={result}
        disabled={solved || failed}
        onMove={(move) => {
          const next = play(board, move);
          set(next);
          if (next.winner === board.turn) finish();
        }}
      />
      {solved && (
        <Share
          c={c}
          label="shareDaily"
          value={`Trick Tac Toe · ${c.t("daily")} · ${new Date(day * 86400000).toISOString().slice(0, 10)} · ${c.t(board.mode)} ✓ ${c.t("solved")} ${location.origin}${location.pathname}#daily`}
        />
      )}
      {failed && (
        <button className="primary full" onClick={() => set(board)}>
          {c.t("retry")}
        </button>
      )}
    </Dialog>
  );
}
function sharedReplay() {
  const code = new URLSearchParams(location.hash.slice(1)).get("replay");
  return code === null ? undefined : decodeReplay(code);
}
function utcDay() {
  return Math.floor(Date.now() / 86400000);
}
function currentRoom() {
  return new URLSearchParams(location.hash.slice(1)).get("room");
}
export default function Studio() {
  const browser = navigator.language.slice(0, 2);
  const [lang, language] = useSaved<Lang>(
    "lang",
    browser === "fr" || browser === "es" ? browser : "en",
  );
  const c = copy(lang),
    { t } = c;
  const [dark, theme] = useSaved(
    "dark",
    matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [sound, audio] = useSaved("sound", true);
  const [extra, openExtra] = useState<string>();
  const [room, setRoom] = useState(currentRoom);
  const [match, set] = useSaved<Match | null>("match", null);
  const storageWarning = useStorageWarning();
  const [paused, storePaused] = useSaved<{ version: 1; games: Match[] }>(
    "paused",
    { version: 1, games: [] },
  );
  const [replacement, requestReplace] = useState<Match>();
  const sameSlot = (a: Match, b: Match) =>
    a.state.mode === b.state.mode && a.kind === b.kind;
  function discard(game: Match) {
    storePaused({
      version: 1,
      games: paused.games.filter((item) => !sameSlot(item, game)),
    });
  }
  function resume(game: Match) {
    set(game);
    discard(game);
    requestReplace(undefined);
    window.scrollTo(0, 0);
  }
  function start(game: Match) {
    if (paused.games.some((item) => sameSlot(item, game))) requestReplace(game);
    else set(game);
  }
  const seat = match?.kind === "ai" ? (match.humanSeat ?? "X") : "X";
  const [stats, save] = useSaved("stats", blank);
  const [panel, show] = useState<"stats" | "daily" | null>(
    location.hash === "#daily" ? "daily" : null,
  );
  const [day, setDay] = useState(utcDay);
  const [shared, setShared] = useState(sharedReplay);
  useEffect(() => {
    let timer: number;
    function sync() {
      const today = utcDay();
      setDay(today);
      clearTimeout(timer);
      timer = window.setTimeout(
        sync,
        Math.max(1, (today + 1) * 86400000 - Date.now()),
      );
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#132326" : "#faf6e9");
  }, [lang, dark]);
  useEffect(() => {
    const sync = () => {
      setRoom(currentRoom());
      requestReplace(undefined);
      setShared(sharedReplay());
      show(location.hash === "#daily" ? "daily" : null);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (
      !match ||
      room ||
      match.kind !== "ai" ||
      match.state.turn === seat ||
      match.state.winner
    )
      return;
    const { state, difficulty } = match;
    let worker: Worker | undefined;
    const timer = window.setTimeout(() => {
      const fallback = () => set(advance(match, bot(state, difficulty)));
      try {
        worker = new Worker(new URL("./bot.worker.ts", import.meta.url), {
          type: "module",
        });
        worker.onmessage = ({ data }) => set(advance(match, data));
        worker.onerror = fallback;
        worker.postMessage({ state, difficulty });
      } catch {
        fallback();
      }
    }, 420);
    return () => {
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [match, room, seat, set]);
  function complete(m: Match, p: Player) {
    save(record(read("stats", blank), m, p, Date.now()));
  }
  function home() {
    if (room) location.hash = "";
    else if (match) {
      if (
        (!match.state.winner && match.state.history.length > 0) ||
        (match.bestOf === 3 &&
          !seriesOver(match) &&
          (match.round > 1 || match.state.winner))
      ) {
        storePaused({
          version: 1,
          games: [
            match,
            ...paused.games.filter((item) => !sameSlot(item, match)),
          ],
        });
      }
      set(null);
    }
  }
  function activate() {
    if (sound) unlock();
  }
  return (
    <div
      className="shell"
      onPointerDownCapture={activate}
      onKeyDownCapture={activate}
    >
      <button
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        {t("skip")}
      </button>
      <header>
        <div className="brand">
          <img src="/mark.svg" alt="" />
          Trick Tac Toe
        </div>
        <nav>
          <button
            className="plain daily"
            aria-label={t("daily")}
            onClick={() => show("daily")}
          >
            <CalendarDays />
            <span>{t("daily")}</span>
            {stats.lastPuzzle === day && "✓"}
          </button>
          <button
            className="icon"
            aria-label={t("stats")}
            title={t("stats")}
            onClick={() => show("stats")}
          >
            <Trophy />
          </button>
          <button
            className="icon"
            aria-label={t("sound")}
            title={t("sound")}
            aria-pressed={sound}
            onClick={() => {
              if (!sound) {
                unlock();
                chime("X");
              }
              audio(!sound);
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className="icon"
            aria-label={t("theme")}
            title={t("theme")}
            aria-pressed={dark}
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <label className="language">
            <Languages />
            <select
              aria-label={t("language")}
              value={lang}
              onChange={(e) => language(e.target.value as Lang)}
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="es">ES</option>
            </select>
          </label>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        {storageWarning && (
          <aside className="save-warning" role="alert">
            {t("storageWarning")}
            <button className="plain" onClick={retryStorage}>
              {t("retry")}
            </button>
          </aside>
        )}
        <RankedStatus c={c} room={room} />
        {room ? (
          <Room
            key={room}
            c={c}
            id={room}
            home={home}
            complete={complete}
            sound={sound}
          />
        ) : match ? (
          <Table
            key={match.id + match.round}
            c={c}
            match={match}
            sound={sound}
            seat={seat}
            complete={complete}
            names={
              match.kind === "ai"
                ? {
                    X: t(seat === "X" ? "you" : "ai"),
                    O: t(seat === "O" ? "you" : "ai"),
                  }
                : { X: `${t("player")} 1`, O: `${t("player")} 2` }
            }
            leave={home}
            move={(move) => set(advance(match, move))}
            rematch={() =>
              set({
                ...restart(match),
                difficulty: match.adaptive
                  ? adapt(read("stats", stats), match.state.mode)
                  : match.difficulty,
              })
            }
          />
        ) : extra ? (
          ["custom", "infinite", "amoeba", "phantom", "sudden"].includes(
            extra,
          ) ? (
            <Workshop c={c} game={extra} home={() => openExtra(undefined)} />
          ) : (
            <Party c={c} game={extra} home={() => openExtra(undefined)} />
          )
        ) : (
          <>
            <ContinueGames
              c={c}
              games={paused.games}
              open={openExtra}
              resume={resume}
              discard={discard}
            />
            <Shelf open={openExtra} c={c} start={start} />
            {replacement && (
              <Dialog
                c={c}
                title={t("replaceGame")}
                close={() => requestReplace(undefined)}
              >
                <p>
                  {t(replacement.state.mode)} · {t(replacement.kind)}
                </p>
                <div className="row foot">
                  <button
                    className="plain"
                    onClick={() => requestReplace(undefined)}
                  >
                    {t("cancel")}
                  </button>
                  <button
                    className="primary"
                    onClick={() => resume(replacement)}
                  >
                    {t("replace")}
                  </button>
                </div>
              </Dialog>
            )}
          </>
        )}
      </main>
      {shared && (
        <Replay
          key={location.hash}
          state={shared}
          c={c}
          close={() => {
            location.hash = "";
          }}
        />
      )}
      {shared === null && (
        <Dialog
          title={t("invalid")}
          c={c}
          close={() => {
            location.hash = "";
          }}
        >
          <button
            className="primary full"
            onClick={() => {
              location.hash = "";
            }}
          >
            {t("home")}
          </button>
        </Dialog>
      )}
      {panel === "stats" && (
        <Profile c={c} stats={stats} close={() => show(null)} />
      )}
      {panel === "daily" && (
        <Puzzle
          key={day}
          c={c}
          day={day}
          solved={stats.lastPuzzle === day}
          finish={() => {
            save({ ...read("stats", blank), lastPuzzle: day });
            if (sound) chime("win");
          }}
          close={() => {
            show(null);
            if (location.hash === "#daily") location.hash = "";
          }}
        />
      )}
    </div>
  );
}
