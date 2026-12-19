import {
  CalendarDays,
  Check,
  Moon,
  Settings,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ArcadeRoom } from "./ArcadeRoom";
import { Artwork } from "./Artwork";
import { arcadeGame } from "./arcade";
import { ContinueGames } from "./ContinueGames";
import { type Copy, copy, type Lang } from "./copy";
import { Design, type Style, styles } from "./design";
import { bot, legal, type Mode, modes, type Player, play } from "./engine";
import { remember } from "./Library";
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
import { NextGame } from "./NextGames";
import { RankedStatus, Room } from "./Online";
import { Party } from "./Party.tsx";
import Playfield from "./Playfield";
import { decodeReplay } from "./review";
import { Shelf } from "./Shelf";
import { chime, unlock } from "./sound";
import {
  read,
  retryStorage,
  useSaved,
  useStorageWarning,
  write,
} from "./store";
import { Dialog, Profile, Replay, Share, Table } from "./Table";
import { Workshop } from "./Workshop.tsx";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./studio.css";
import "./tiles.css";

// A quick tap can start and end between paints. Play the release from full depth.
function release(event: React.MouseEvent) {
  const button =
    event.target instanceof Element && event.target.closest("button");
  if (
    !button ||
    button.matches(":disabled, [aria-disabled=true]") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  button.animate([{ "--press": "1" }, { "--press": "0" }], {
    duration: 205,
    easing: "cubic-bezier(.2, 1.65, .42, 1)",
  });
}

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
  const [design, chooseDesign] = useSaved<Style>("design", "paper");
  const logo = design === "tiles" ? "/tiles.svg" : "/mark.svg";
  const [sound, audio] = useSaved("sound", true);
  const [extra, openExtra] = useState<string>();
  const [lab, setLab] = useState(() =>
    location.hash.startsWith("#lab=") ? location.hash : "",
  );
  const activeId = lab ? "laboratory" : extra;
  const arcadeEntry = activeId && arcadeGame(activeId);
  useLayoutEffect(() => {
    if (activeId) window.scrollTo(0, 0);
  }, [activeId]);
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
  const [panel, show] = useState<"stats" | "daily" | "settings" | null>(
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
  useLayoutEffect(() => {
    document.documentElement.dataset.design = design;
    document.querySelector('link[rel="icon"]')?.setAttribute("href", logo);
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        getComputedStyle(document.documentElement)
          .getPropertyValue("--paper")
          .trim(),
      );
  }, [lang, dark, design, logo]);
  useEffect(() => {
    const sync = () => {
      setRoom(currentRoom());
      setLab(location.hash.startsWith("#lab=") ? location.hash : "");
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
      lab ||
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
  }, [match, room, seat, set, lab]);
  function complete(m: Match, p: Player) {
    save(record(read("stats", blank), m, p, Date.now()));
  }
  function home() {
    if (room) location.hash = "";
    else pause();
  }
  const [recommended, recommend] = useState(false);
  useEffect(() => {
    if (recommended) recommend(false);
  }, [recommended]);
  function next(id: string) {
    pause();
    if (room || lab) location.hash = "";
    setRoom(null);
    setLab("");
    if (modes.includes(id as Mode)) {
      write("mode", id);
      openExtra(undefined);
      recommend(true);
    } else {
      remember(id);
      openExtra(id);
    }
  }
  function pause() {
    if (match) {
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
    <Design.Provider value={design}>
      <NextGame.Provider value={next}>
        <div
          className="shell"
          onPointerDownCapture={activate}
          onClickCapture={design === "tiles" ? release : undefined}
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
              <img src={logo} alt="" />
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
                aria-label={t("settings")}
                title={t("settings")}
                aria-haspopup="dialog"
                onClick={() => show("settings")}
              >
                <Settings />
              </button>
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
            ) : arcadeEntry ? (
              <ArcadeRoom
                key={lab || extra}
                c={c}
                id={activeId!}
                game={arcadeEntry}
                home={() => {
                  openExtra(undefined);
                  if (lab) location.hash = "";
                }}
              />
            ) : match ? (
              <Table
                key={match.id + match.round}
                c={c}
                match={match}
                changeLevel={(level) =>
                  set({
                    ...match,
                    adaptive: level === "adaptive",
                    difficulty:
                      level === "adaptive"
                        ? adapt(read("stats", stats), match.state.mode)
                        : level,
                  })
                }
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
                <Workshop
                  c={c}
                  game={extra}
                  home={() => openExtra(undefined)}
                />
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
                <Shelf
                  initialSetup={recommended}
                  open={openExtra}
                  c={c}
                  start={start}
                />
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
          {panel === "settings" && (
            <Dialog c={c} title={t("settings")} close={() => show(null)}>
              <fieldset className="design-picker">
                <legend>{t("appearance")}</legend>
                {styles.map((style) => (
                  <button
                    key={style}
                    aria-pressed={design === style}
                    onClick={() => chooseDesign(style)}
                  >
                    <Artwork mode="classic" preview={style} />
                    {t(style)}
                    {design === style && <Check aria-hidden="true" />}
                  </button>
                ))}
              </fieldset>
              <button
                className="preference"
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
                {t("sound")}
                <span aria-hidden="true" />
              </button>
              <button
                className="preference"
                aria-label={t("theme")}
                title={t("theme")}
                aria-pressed={dark}
                onClick={() => theme(!dark)}
              >
                {dark ? <Sun /> : <Moon />}
                {t("theme")}
                <span aria-hidden="true" />
              </button>
              <label className="preference">
                {t("language")}
                <select
                  aria-label={t("language")}
                  value={lang}
                  onChange={(e) => language(e.target.value as Lang)}
                >
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                  <option value="es">Español</option>
                </select>
              </label>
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
      </NextGame.Provider>
    </Design.Provider>
  );
}
