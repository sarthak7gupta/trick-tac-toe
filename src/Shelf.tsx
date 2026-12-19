import { ArrowRight, BookOpen, Bot, Globe, Users } from "lucide-react";
import { useRef, useState } from "react";
import { Artwork, tint } from "./Artwork";
import type { Copy } from "./copy";
import { fresh, type Mode, type Player } from "./engine";
import { Library, remember } from "./Library";
import { adapt, blank, type Difficulty, type Match } from "./match";
import { Lobby } from "./Online";
import { randomId, read, useSaved } from "./store";
import { Tutorial } from "./Table";

const types = { ai: Bot, local: Users, online: Globe };
export function Shelf({
  c,
  start,
  open,
}: {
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
  const title = useRef<HTMLHeadingElement>(null);
  function choose(next: Mode) {
    select(next);
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true });
      title.current?.closest(".settings")?.scrollIntoView({ block: "end" });
    });
  }
  return (
    <>
      <section className="feature">
        <div
          className="illustration"
          style={{ backgroundColor: `var(--hero-color, ${tint(mode)})` }}
        >
          <Artwork key={mode} mode={mode} />
        </div>
        <div className="settings">
          <div className="row">
            <h1 ref={title} tabIndex={-1}>
              {t(mode)}
            </h1>
            <button className="plain rules" onClick={() => show(true)}>
              <BookOpen />
              {t("how")}
            </button>
          </div>
          <p>{c.rule(mode)}</p>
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
                {(["easy", "medium", "hard", "adaptive"] as const).map((d) => (
                  <button
                    key={d}
                    aria-pressed={difficulty === d}
                    onClick={() => level(d)}
                  >
                    {t(d)}
                  </button>
                ))}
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
            <button
              className="primary full"
              onClick={() => {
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
              }}
            >
              {t("start")}
              <ArrowRight />
            </button>
          )}
        </div>
      </section>
      <Library c={c} mode={mode} choose={choose} open={open} />
      {how && <Tutorial c={c} mode={mode} close={() => show(false)} />}
    </>
  );
}
