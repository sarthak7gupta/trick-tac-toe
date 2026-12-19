import { RotateCw, Shuffle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Artwork, tint } from "./Artwork";
import { arcadeGame } from "./arcade";
import { duration, localized, moods } from "./collections";
import type { Copy } from "./copy";
import type { Listing } from "./Discover";
import { counts, type Mode } from "./party";
import { Dialog } from "./Table";
import "./wheel.css";

export function groupSizes(id: string): number[] {
  if (id === "tournament") return [4, 9, 16, 25, 36];
  if (id === "laboratory") return [2, 3, 4];
  if (id === "impostor") return [3, 4, 5, 6];
  const game = arcadeGame(id);
  if (game) return [game.players];
  return (id !== "classic" && counts[id as Mode]) || [1, 2];
}
function sample(pool: Listing[]) {
  const choices = pool.slice();
  for (let i = 0; i < Math.min(8, choices.length); i++) {
    const j = i + Math.floor(Math.random() * (choices.length - i));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices.slice(0, 8);
}
export function Wheel({
  c,
  games,
  recent,
  close,
  launch,
}: {
  c: Copy;
  games: Listing[];
  recent: string[];
  close: () => void;
  launch: (entry: Listing) => void;
}) {
  const t = (...s: string[]) => localized(c.lang, s);
  const [players, setPlayers] = useState(0);
  const [time, setTime] = useState(0);
  const [skip, setSkip] = useState(false);
  const [style, setStyle] = useState("all");
  const [spinning, spin] = useState(false);
  const [result, select] = useState<Listing>();
  const [degrees, turn] = useState(0);
  const [choices, deal] = useState(() => sample(games));
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const pool = games.filter(
    ({ id }) =>
      (!players || groupSizes(id).includes(players)) &&
      (!time || duration(id) <= time) &&
      (!skip || !recent.includes(id)) &&
      (style === "all" ||
        (style === "new" && !recent.includes(id)) ||
        (style === "known" && recent.includes(id)) ||
        (style === "chaos" &&
          (moods.chaos.ids.includes(id) || moods.lab.ids.includes(id)))),
  );
  const visible = spinning || result ? choices : pool.slice(0, 8);
  function roll() {
    if (spinning || !pool.length) return;
    const items = sample(pool);
    const index = Math.floor(Math.random() * items.length);
    deal(items);
    select(undefined);
    const angle = 360 - (360 * index) / items.length;
    turn(degrees + 1080 + angle - (degrees % 360));
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
      select(items[index]);
      return;
    }
    spin(true);
    timer.current = window.setTimeout(() => {
      spin(false);
      select(items[index]);
    }, 1800);
  }
  const label = t("Spin the wheel", "Gira la ruleta", "Tourner la roue");
  return (
    <Dialog c={c} title={label} close={close}>
      <fieldset
        className="wheel-filters"
        disabled={spinning}
        onChange={() => select(undefined)}
      >
        <select
          aria-label={c.t("player")}
          value={players}
          onChange={(e) => setPlayers(Number(e.target.value))}
        >
          <option value={0}>
            {t("Any group", "Cualquier grupo", "Tout groupe")}
          </option>
          {[1, 2, 3, 4, 5, 6, 9, 16, 25, 36].map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "Solo" : `${c.t("player")} × ${n}`}
            </option>
          ))}
        </select>
        <select
          aria-label={t("Duration", "Duración", "Durée")}
          value={time}
          onChange={(e) => setTime(Number(e.target.value))}
        >
          <option value={0}>
            {t("Any length", "Sin límite", "Durée libre")}
          </option>
          {[1, 5, 15].map((n) => (
            <option key={n} value={n}>
              ≤ {n} min
            </option>
          ))}
        </select>
        <select
          aria-label={t("Preference", "Preferencia", "Préférence")}
          value={style}
          onChange={(e) => {
            setStyle(e.target.value);
            setSkip(false);
          }}
        >
          <option value="all">{t("Anything", "Todo", "Tout")}</option>
          <option value="known">{t("Familiar", "Conocido", "Familier")}</option>
          <option value="new">
            {t("Something new", "Algo nuevo", "Nouveauté")}
          </option>
          <option value="chaos">
            {t("Total chaos", "Caos total", "Chaos total")}
          </option>
        </select>
        {style !== "known" && style !== "new" && (
          <label>
            <input
              type="checkbox"
              checked={skip}
              onChange={(e) => setSkip(e.target.checked)}
            />
            {t(
              "Skip recent games",
              "Omitir recientes",
              "Exclure les parties récentes",
            )}
          </label>
        )}
      </fieldset>
      {pool.length > 0 ? (
        <>
          <div className="wheel" aria-hidden>
            <svg
              aria-hidden="true"
              viewBox="-120 -120 240 240"
              style={{
                transform: `rotate(${degrees}deg)`,
                transition: spinning
                  ? "transform 1.8s cubic-bezier(.13,.61,.16,1)"
                  : "none",
              }}
            >
              {visible.map(({ id }, i) => {
                const arc = 360 / visible.length;
                const a = (arc * Math.PI) / 360;
                const x = Math.sin(a) * 115,
                  y = -Math.cos(a) * 115;
                return (
                  <g
                    key={id}
                    transform={`rotate(${arc * i})`}
                    stroke="#344054"
                    strokeWidth="2"
                  >
                    {visible.length === 1 ? (
                      <circle r="115" fill={tint(id)} />
                    ) : (
                      <path
                        d={`M0 0L${-x} ${y}A115 115 0 0 1 ${x} ${y}Z`}
                        fill={tint(id)}
                      />
                    )}
                    <svg
                      aria-hidden="true"
                      x="-28"
                      y="-107"
                      width="56"
                      height="56"
                      stroke="none"
                    >
                      <Artwork mode={id} />
                    </svg>
                  </g>
                );
              })}
              <circle
                r="24"
                fill="var(--card)"
                stroke="#344054"
                strokeWidth="3"
              />
            </svg>
            <Shuffle className="hub" />
          </div>
          <div className="wheel-result" aria-live="polite">
            {result ? (
              <>
                <h3>
                  {result.title} · ~{duration(result.id)} min
                </h3>
                <p>{result.rule}</p>
              </>
            ) : (
              <p>
                {spinning
                  ? t("Spinning…", "Girando…", "En cours…")
                  : `${pool.length} · ${c.t("games")}`}
              </p>
            )}
          </div>
          <div className="actions">
            <button
              className={result ? "plain" : "primary"}
              disabled={spinning}
              onClick={roll}
            >
              <RotateCw />
              {result
                ? t("Spin again", "Otra vez", "Relancer")
                : t("Spin", "Girar", "Tourner")}
            </button>
            {result && (
              <button className="primary" onClick={() => launch(result)}>
                {c.t("start")}
              </button>
            )}
          </div>
        </>
      ) : (
        <p role="status">
          {t(
            "No matches. Try a different filter.",
            "Sin resultados. Cambia los filtros.",
            "Aucun résultat. Changez les filtres.",
          )}
        </p>
      )}
    </Dialog>
  );
}
