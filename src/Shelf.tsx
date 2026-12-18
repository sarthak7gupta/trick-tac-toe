import {
  ArrowRight,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Globe,
  Users,
} from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Artwork, tint } from "./Artwork";
import type { Copy } from "./copy";
import { initial, type Mode, modes } from "./engine";
import { adapt, blank, type Difficulty, type Match } from "./match";
import { Lobby } from "./Online";
import { randomId, read, useSaved } from "./store";
import { Tutorial } from "./Table";

const types = { ai: Bot, local: Users, online: Globe };
export function Shelf({ c, start }: { c: Copy; start: (m: Match) => void }) {
  const { t } = c;
  const [mode, select] = useSaved<Mode>("mode", "classic");
  const [kind, opponent] = useSaved<Match["kind"]>("kind", "ai");
  const [difficulty, level] = useSaved<Difficulty | "adaptive">(
    "level",
    "medium",
  );
  const [best, series] = useSaved("best", false);
  const actual =
    difficulty === "adaptive" ? adapt(read("stats", blank), mode) : difficulty;
  const bestOf = best ? 3 : 1;
  const [how, show] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = track.current?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]',
    );
    if (
      el &&
      track.current &&
      el.offsetLeft + el.offsetWidth > track.current.clientWidth
    )
      track.current.scrollLeft = el.offsetLeft;
  }, []);
  function slide(dir: number) {
    const el = track.current!;
    el.scrollBy({
      left: dir * el.clientWidth * 0.83,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <>
      <section className="feature">
        <div className="illustration" style={{ backgroundColor: tint(mode) }}>
          <Artwork key={mode} mode={mode} />
        </div>
        <div className="settings">
          <div className="row">
            <h1>{t(mode)}</h1>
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
              onClick={() =>
                start({
                  state: initial(mode),
                  kind,
                  difficulty: actual,
                  adaptive: kind === "ai" && difficulty === "adaptive",
                  id: randomId(),
                  round: 1,
                  bestOf,
                  score: { X: 0, O: 0 },
                })
              }
            >
              {t("start")}
              <ArrowRight />
            </button>
          )}
        </div>
      </section>
      <div className="row library">
        <h2>
          {t("games")} <span>{modes.length}</span>
        </h2>
        <div>
          <button
            className="icon"
            aria-label={t("previous")}
            onClick={() => slide(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label={t("forward")}
            onClick={() => slide(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="track" ref={track}>
        {modes.map((m) => (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={(e) => {
              select(m);
              e.currentTarget.scrollIntoView({
                block: "nearest",
                inline: "nearest",
              });
            }}
          >
            <span style={{ backgroundColor: tint(m) }}>
              <Artwork mode={m} />
            </span>
            {t(m)}
          </button>
        ))}
      </div>
      {how && <Tutorial c={c} mode={mode} close={() => show(false)} />}
    </>
  );
}
