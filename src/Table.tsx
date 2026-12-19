import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  History,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { tint } from "./Artwork";
import type { Copy as Text } from "./copy";
import { initial, type Mode, type Move, type Player, play } from "./engine";
import {
  lesson,
  type Match,
  reconstruct,
  type Stats,
  seriesOver,
} from "./match";
import { NextGames } from "./NextGames";
import Playfield from "./Playfield";
import { variant } from "./registry";
import {
  type analyze,
  describe,
  encodeReplay,
  type ReplayState,
  withEnding,
} from "./review";
import { chime } from "./sound";

export function Dialog({
  c,
  title,
  close,
  children,
}: {
  c: Text;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="row">
        <h2>{title}</h2>
        <button className="icon" aria-label={c.t("close")} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Tutorial({
  c,
  mode,
  close,
}: {
  c: Text;
  mode: Mode;
  close: () => void;
}) {
  const example = lesson(mode);
  const [state, set] = useState(example.state);
  const [practice, free] = useState(false);
  const [failed, fail] = useState(false);
  const solved =
    !practice && state.history.length > example.state.history.length;
  const target = example.target;
  const hint = variant(mode)
    ? "guide"
    : mode === "quantum"
      ? "collapsePair"
      : mode === "coverup"
        ? "mediumPiece"
        : mode === "ultimate"
          ? "smallWin"
          : mode === "notakto" || mode === "misere"
            ? "avoid"
            : "solve";
  return (
    <Dialog c={c} title={c.t(mode)} close={close}>
      <p>{c.rule(mode)}</p>
      <h3 aria-live="polite">
        {practice
          ? state.winner
            ? state.winner === "tie"
              ? c.t("draw")
              : `${c.t("winner")} · ${state.winner}`
            : `${c.t("turn")} · ${state.turn}`
          : solved
            ? c.t("correct")
            : failed
              ? c.t("tryagain")
              : c.t(hint)}
      </h3>
      {!practice && !solved && !variant(mode) && (
        <p>
          {c.t("guide")} · {describe(target)}
        </p>
      )}
      <Playfield
        state={state}
        lang={c.lang}
        hint={!practice && !solved ? target : undefined}
        disabled={solved}
        onMove={(move) => {
          if (
            !practice &&
            (move.position !== target.position ||
              move.size !== target.size ||
              move.digit !== target.digit ||
              move.second !== target.second ||
              move.symbol !== target.symbol)
          ) {
            fail(true);
            return;
          }
          set(play(state, move));
        }}
      />
      <div className="row foot">
        <button
          className="plain"
          onClick={() => {
            free(true);
            set(initial(mode));
          }}
        >
          <RotateCcw />
          {c.t(practice ? "again" : "practice")}
        </button>
        <button className="primary" onClick={close}>
          {c.t("done")}
        </button>
      </div>
    </Dialog>
  );
}

export function Replay({
  c,
  state,
  close,
}: {
  c: Text;
  state: ReplayState;
  close: () => void;
}) {
  const [step, set] = useState(0);
  const [auto, run] = useState(true);
  const length = state.history.length;
  const code = encodeReplay(state);
  const [analysis, report] = useState<ReturnType<typeof analyze> | null>();
  useEffect(() => {
    report(undefined);
    if (!length) {
      report([]);
      return;
    }
    const worker = new Worker(
      new URL("./analysis.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.onmessage = ({ data }) => report(data);
    worker.onerror = () => report(null);
    worker.postMessage(code);
    return () => worker.terminate();
  }, [code, length]);
  const notes = analysis ?? [];
  const note = notes.find((n) => n.step === step);
  useEffect(() => {
    if (!auto || step === length) return;
    const timer = setTimeout(() => set(step + 1), 750);
    return () => clearTimeout(timer);
  }, [step, length, auto]);
  function seek(n: number) {
    run(false);
    set(n);
  }
  const board = reconstruct(
    state.mode,
    state.history.slice(0, step),
    state.seed,
  );
  return (
    <Dialog c={c} title={`${c.t("replay")} · ${c.t(state.mode)}`} close={close}>
      <div className="row foot">
        <button
          className="icon"
          disabled={!step}
          aria-label={c.t("previous")}
          onClick={() => seek(step - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="plain"
          onClick={() => {
            if (step === length) {
              set(0);
              run(true);
            } else run(!auto);
          }}
        >
          {auto && step < length ? "Ⅱ" : "▶"} {c.t("move")} {step}/{length}
        </button>
        <button
          className="icon"
          disabled={step === length}
          aria-label={c.t("forward")}
          onClick={() => seek(step + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <input
        className="scrub"
        type="range"
        aria-label={c.t("move")}
        min={0}
        max={length}
        value={step}
        onChange={(e) => seek(+e.target.value)}
      />
      <Playfield
        state={board}
        disabled
        hint={!auto ? note?.better : undefined}
        lang={c.lang}
        onMove={() => {}}
      />
      {step === length && state.reason && (
        <p className="replay-ending" role="status">
          {c.t(state.reason === "timeout" ? "timeExpired" : "forfeited")} ·{" "}
          {c.t("winner")} · {state.winner}
        </p>
      )}
      {(length > 0 || state.reason) && (
        <Share
          c={c}
          label="shareReplay"
          value={`${location.origin + location.pathname}#replay=${code}`}
        />
      )}
      <h3>{c.t("analysis")}</h3>
      {!notes.length && (
        <p role="status">
          {c.t(
            analysis === undefined
              ? "thinking"
              : analysis === null
                ? "error"
                : "safe",
          )}
        </p>
      )}
      {notes.map((n) => (
        <button
          key={n.step}
          className="review-note"
          aria-pressed={!auto && step === n.step}
          onClick={() => seek(n.step)}
        >
          {n.step + 1}. {n.player} · {c.t(n.reason)}
          <small>
            {describe(n.move)} → {c.t("instead")} {describe(n.better)}
          </small>
        </button>
      ))}
      <details>
        <summary>{c.t("history")}</summary>
        <div className="moves">
          {state.history.map((move, i) => (
            <button
              key={i}
              aria-pressed={step === i + 1}
              onClick={() => seek(i + 1)}
            >
              {i + 1}. {describe(move)}
            </button>
          ))}
        </div>
      </details>
    </Dialog>
  );
}

export function Profile({
  c,
  stats,
  close,
}: {
  c: Text;
  stats: Stats;
  close: () => void;
}) {
  const { t } = c;
  const [replay, set] = useState<ReplayState>();
  const awards = {
    first: stats.wins > 0,
    explorer: stats.variants.length >= 5,
    expert: stats.expert,
    solver: stats.lastPuzzle >= 0,
  };
  return (
    <Dialog c={c} title={t("stats")} close={close}>
      <div className="metrics">
        {(["wins", "losses", "draws"] as const).map((k) => (
          <div key={k}>
            <strong>{stats[k]}</strong>
            {t(k)}
          </div>
        ))}
      </div>
      <p>
        {t("nostats")} · {t("saved")}
      </p>
      <h3>{t("medals")}</h3>
      <div className="awards">
        {(Object.keys(awards) as (keyof typeof awards)[]).map((k) => (
          <span key={k} className={awards[k] ? "earned" : ""}>
            {awards[k] ? "★" : "☆"} {t(k)}
          </span>
        ))}
      </div>
      <h3>{t("recent")}</h3>
      {stats.recent.map((entry) => (
        <button
          className="list"
          key={entry.id}
          onClick={() =>
            set(
              withEnding(
                reconstruct(entry.mode, entry.history, entry.seed),
                entry.ending,
              ),
            )
          }
        >
          <span>
            {t(entry.mode)} · {t(entry.kind)}
            <small>{new Date(entry.date).toLocaleDateString(c.lang)}</small>
          </span>
          {t(entry.outcome)} <History />
        </button>
      ))}
      {replay && <Replay c={c} state={replay} close={() => set(undefined)} />}
    </Dialog>
  );
}

export function Invite({ c }: { c: Text }) {
  return <Share c={c} label="invite" value={location.href} />;
}
export function Share({
  c,
  label,
  value,
}: {
  c: Text;
  label: "invite" | "shareReplay" | "shareDaily";
  value: string;
}) {
  const [status, set] = useState("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      set("copied");
    } catch {
      set("manual");
    }
  }
  return (
    <>
      <button className="plain" onClick={copy}>
        {status === "copied" ? <Check /> : <Copy />}
        {c.t(status === "copied" ? "copied" : label)}
      </button>
      {status === "manual" && (
        <input
          aria-label={c.t(label)}
          readOnly
          value={value}
          onFocus={(e) => e.target.select()}
        />
      )}
    </>
  );
}

type Props = {
  c: Text;
  match: Match;
  changeLevel?: (level: Match["difficulty"] | "adaptive") => void;
  names: Record<Player, string>;
  seat: Player | null;
  sound: boolean;
  ranked?: boolean;
  onlineInfo?: ReactNode;
  locked?: boolean;
  disconnected?: boolean;
  ready?: Player[];
  move: (m: Move) => void;
  rematch: () => void;
  leave: () => void;
  complete: (match: Match, seat: Player) => void;
};
export function Table({
  c,
  match,
  changeLevel,
  names,
  seat,
  sound,
  ranked,
  onlineInfo,
  locked,
  disconnected,
  ready = [],
  move,
  rematch,
  leave,
  complete,
}: Props) {
  const { t } = c;
  const { state, kind, bestOf, round, score } = match;
  const { mode, winner, history, turn } = state;
  const [panel, show] = useState<"how" | "replay" | "leave" | null>(null);
  const last = useRef(history.length);
  const [zoomed, zoom] = useState(false);
  const canZoom = mode === "gomoku" || (variant(mode)?.width ?? 0) >= 15;
  const saved = useRef(false);
  useEffect(() => {
    if (sound && last.current < history.length)
      chime(
        winner
          ? winner === "tie"
            ? "tie"
            : winner === seat || kind === "local"
              ? "win"
              : "loss"
          : history[history.length - 1].symbol === "O" || turn === "X"
            ? "O"
            : "X",
      );
    last.current = history.length;
    if (winner && seat && !saved.current) {
      saved.current = true;
      complete(match, seat);
    }
  }, [sound, history, winner, turn, match, seat, kind, complete]);
  const mine = kind === "local" || seat === turn;
  const title =
    winner === "tie"
      ? t("draw")
      : winner
        ? bestOf === 3 && seriesOver(match)
          ? `${t("series")} · ${names[winner]}`
          : winner === seat && kind !== "local"
            ? t("won")
            : `${t("winner")} · ${names[winner]}`
        : kind === "ai" && !mine
          ? t("thinking")
          : mine && kind !== "local"
            ? t("yourTurn")
            : `${t("turn")} · ${names[turn]}`;
  const online = kind === "online";
  const accepted = !!seat && ready.includes(seat);
  return (
    <section
      className="table"
      style={{ "--tint": tint(mode) } as CSSProperties}
    >
      <div className="row">
        <button
          className="plain"
          onClick={() =>
            online && seat && !disconnected && !(ranked && winner)
              ? show("leave")
              : leave()
          }
        >
          <ArrowLeft />
          {t(
            online && seat && !disconnected && !(ranked && winner)
              ? "leave"
              : "home",
          )}
        </button>
        <button className="plain" onClick={() => show("how")}>
          <BookOpen />
          {t("how")}
        </button>
      </div>
      <div className="topline">
        {t(mode)} · {t("round")} {round}
        {bestOf === 3 ? ` · ${t("best")}` : ""}
        {!seat ? ` · ${t("spectator")}` : ""}
      </div>
      {onlineInfo}
      <div className="players">
        {(["X", "O"] as const).map((p) => (
          <div key={p} data-active={(winner || turn) === p}>
            <b className={p}>{p}</b>
            <span>
              {mode === "order" && (
                <strong>{t(p === "X" ? "orderRole" : "chaosRole")} · </strong>
              )}
              {names[p]}
              {kind === "ai" &&
                p !== seat &&
                (winner || !changeLevel ? (
                  <small className="bot-level">
                    {match.adaptive && `${t("adaptive")} · `}
                    {t(match.difficulty)}
                  </small>
                ) : (
                  <select
                    className="bot-level"
                    aria-label={t("difficulty")}
                    value={match.adaptive ? "adaptive" : match.difficulty}
                    onChange={(e) =>
                      changeLevel(
                        e.target.value as Match["difficulty"] | "adaptive",
                      )
                    }
                  >
                    {(["easy", "medium", "hard", "adaptive"] as const).map(
                      (level) => (
                        <option key={level} value={level}>
                          {t(level)}
                          {level === "adaptive" &&
                            match.adaptive &&
                            ` · ${t(match.difficulty)}`}
                        </option>
                      ),
                    )}
                  </select>
                ))}
              {online && p === seat ? ` (${t("you")})` : ""}
            </span>
            {bestOf === 3 && <strong>{score[p]}</strong>}
          </div>
        ))}
      </div>
      <h2 role="status">{title}</h2>
      {winner && seat && !ranked && (
        <div className="result">
          {ready.length > 0 && !accepted && <span>{t("wants")}</span>}
          <button
            className="primary"
            disabled={locked || accepted}
            onClick={rematch}
          >
            <RotateCcw />
            {t(
              accepted
                ? "ready"
                : bestOf === 3 && !seriesOver(match)
                  ? "next"
                  : "rematch",
            )}
          </button>
        </div>
      )}
      <Playfield
        state={state}
        disabled={!!locked || !mine || !!winner}
        lang={c.lang}
        onMove={move}
        zoomed={zoomed}
      />
      <div className="actions">
        {online && !ranked && <Invite c={c} />}
        <button
          className="plain"
          disabled={!history.length && !match.reason}
          onClick={() => show("replay")}
        >
          <History />
          {t("replay")} · {winner ? t("analysis") : history.length}
        </button>
        {canZoom && (
          <div className="board-scale">
            <button
              className="icon"
              aria-label={t("zoomOut")}
              title={t("zoomOut")}
              disabled={!zoomed}
              onClick={() => zoom(false)}
            >
              <Minus />
            </button>
            <button
              className="icon"
              aria-label={t("zoomIn")}
              title={t("zoomIn")}
              disabled={zoomed}
              onClick={() => zoom(true)}
            >
              <Plus />
            </button>
          </div>
        )}
      </div>
      {winner && seat && (bestOf === 1 || seriesOver(match)) && (
        <NextGames
          c={c}
          id={match.state.mode}
          standardOnly={kind !== "local"}
        />
      )}
      {panel === "how" && (
        <Tutorial c={c} mode={mode} close={() => show(null)} />
      )}
      {panel === "replay" && (
        <Replay
          c={c}
          state={{ ...state, reason: match.reason }}
          close={() => show(null)}
        />
      )}
      {panel === "leave" && !disconnected && (
        <Dialog
          c={c}
          title={t(ranked ? "forfeit" : "confirm")}
          close={() => show(null)}
        >
          <div className="row foot">
            <button className="plain" onClick={() => show(null)}>
              {t("cancel")}
            </button>
            <button
              className="primary"
              onClick={() => {
                show(null);
                leave();
              }}
            >
              {t("leave")}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
