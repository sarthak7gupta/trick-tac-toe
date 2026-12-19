import {
  ArrowRight,
  BookOpen,
  Bot,
  Globe,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Artwork } from "./Artwork";
import type { Copy } from "./copy";
import { fresh, type Mode, type Player } from "./engine";
import { Library, remember } from "./Library";
import { adapt, blank, type Difficulty, type Match } from "./match";
import { Lobby } from "./Online";
import {
  randomId,
  read,
  retryStorage,
  useSaved,
  useStorageWarning,
} from "./store";
import { Dialog, Tutorial } from "./Table";

const types = { ai: Bot, local: Users, online: Globe };
export function Shelf({
  initialSetup = false,
  c,
  start,
  open,
}: {
  initialSetup?: boolean;
  open: (game: string) => void;
  c: Copy;
  start: (m: Match) => void;
}) {
  const { t } = c;
  const [mode, select] = useSaved<Mode>("mode", "classic");
  const [kind, opponent] = useSaved<Match["kind"]>("kind", "ai");
  const [difficulty, level] = useSaved<Difficulty | "adaptive">(
    "level",
    "medium",
  );
  const [humanSeat, chooseSeat] = useSaved<Player>("humanSeat", "X");
  const [best, series] = useSaved("best", false);
  const actual =
    difficulty === "adaptive" ? adapt(read("stats", blank), mode) : difficulty;
  const bestOf = best ? 3 : 1;
  const [how, show] = useState(false);
  const [setup, setSetup] = useState(initialSetup);
  const warning = useStorageWarning();
  function choose(next: Mode) {
    select(next);
    setSetup(true);
  }
  function play() {
    if (kind === "online") {
      setSetup(true);
      return;
    }
    setSetup(false);
    remember(mode);
    start({
      state: fresh(mode),
      kind,
      humanSeat: kind === "ai" ? humanSeat : undefined,
      difficulty: actual,
      adaptive: kind === "ai" && difficulty === "adaptive",
      id: randomId(),
      round: 1,
      bestOf,
      score: { X: 0, O: 0 },
    });
  }
  const quick = (
    <section className="fast-play" aria-hidden={setup}>
      <span className="eyebrow">{t("quickPlay")}</span>
      <Artwork mode={mode} />
      <div>
        <h2>{t(mode)}</h2>
        <small>
          {t(kind)}
          {kind === "ai" && ` · ${t(difficulty)}`}
          {best && ` · ${t("best")}`}
        </small>
      </div>
      <button className="plain" onClick={() => choose(mode)}>
        <SlidersHorizontal />
        {t("setup")}
      </button>
      <button className="primary full" onClick={play}>
        {kind === "online" ? t("online") : t("start")}
        <ArrowRight />
      </button>
    </section>
  );
  return (
    <>
      <Library c={c} mode={mode} choose={choose} open={open} quick={quick} />
      {setup && (
        <Dialog title={t(mode)} c={c} close={() => setSetup(false)}>
          <div className="settings setup-panel">
            {warning && (
              <div className="save-warning" role="alert">
                {t("storageWarning")}
                <button className="plain" onClick={retryStorage}>
                  {t("retry")}
                </button>
              </div>
            )}
            <div className="row">
              <Artwork mode={mode} />
              <p>{c.rule(mode)}</p>
            </div>
            <button className="plain rules" onClick={() => show(true)}>
              <BookOpen />
              {t("how")}
            </button>
            <fieldset>
              <legend>{t("opponent")}</legend>
              <div className="options">
                {(Object.keys(types) as Match["kind"][]).map((k) => {
                  const Icon = types[k];
                  return (
                    <button
                      key={k}
                      aria-pressed={kind === k}
                      onClick={() => opponent(k)}
                    >
                      <Icon />
                      {t(k)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {kind === "ai" && (
              <fieldset>
                <legend>{t("difficulty")}</legend>
                <div className="options levels">
                  {(["easy", "medium", "hard", "adaptive"] as const).map(
                    (d) => (
                      <button
                        key={d}
                        aria-pressed={difficulty === d}
                        onClick={() => level(d)}
                      >
                        {t(d)}
                      </button>
                    ),
                  )}
                </div>
                {difficulty === "adaptive" && (
                  <small>
                    {t(actual)} · {t("adjusts")}
                  </small>
                )}
              </fieldset>
            )}
            {kind === "ai" && (
              <fieldset>
                <legend>{t("turnOrder")}</legend>
                <div className="options turn-order">
                  {(["X", "O"] as const).map((seat) => (
                    <button
                      key={seat}
                      aria-pressed={humanSeat === seat}
                      onClick={() => chooseSeat(seat)}
                    >
                      {t(seat === "X" ? "goFirst" : "goSecond")}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <label className="switch">
              <input
                type="checkbox"
                checked={best}
                onChange={(e) => series(e.target.checked)}
              />
              {t("best")}
            </label>
            {kind === "online" ? (
              <Lobby c={c} mode={mode} bestOf={bestOf} />
            ) : (
              <button className="primary full" onClick={play}>
                {t("start")}
                <ArrowRight />
              </button>
            )}
          </div>
        </Dialog>
      )}
      {how && <Tutorial c={c} mode={mode} close={() => show(false)} />}
    </>
  );
}
