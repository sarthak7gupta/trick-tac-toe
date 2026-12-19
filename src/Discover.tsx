import {
  ArrowDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Artwork, tint } from "./Artwork";
import { arcadeGame } from "./arcade";
import { duration, localized, type MoodId, moods } from "./collections";
import type { Copy } from "./copy";
import "./discover.css";
import { groupSizes } from "./catalogue";

export type Listing = {
  id: string;
  title: string;
  rule: string;
  launch: () => void;
};
const features = [
  "tower",
  "flick",
  "multiverse",
  "planet",
  "blitz",
  "laboratory",
];
const shelves: MoodId[] = [
  "chaos",
  "party",
  "beyond",
  "quick",
  "brain",
  "lab",
  "rivalry",
  "speed",
  "calm",
  "compete",
];
function TowerArt() {
  return (
    <svg className="tower-art" viewBox="0 0 360 310" aria-hidden="true">
      <circle cx="188" cy="160" r="134" fill="#ffe59d" />
      <g
        stroke="#263848"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g fill="#fffaf0">
          <path d="M39 112q-1-17 19-16 14-32 41-8 15-4 21 16z" />
          <path d="M241 145q3-15 16-14 14-31 36-6 20-2 21 18z" />
        </g>
        <path
          fill="#ff647b"
          d="M184 85V16q21-13 55 0l-12 14 10 13q-35-9-53 0"
        />
        <path fill="#77b8d2" d="M95 255l-35 19 123 29 127-32-52-18Z" />
        <g className="tower-stack">
          {[2, 1, 0].map((layer) => (
            <g key={layer} transform={`translate(0 ${layer * 59})`}>
              <path fill="#f5a863" d="M119 96v50l65 19 62-20V96Z" />
              <path fill="#ffda89" d="M119 96v50l65 19v-55Z" />
              <path fill="#73c9e9" d="M93 84v25l91 26 90-28V84Z" />
              <path fill="#a8e7e1" d="M93 84l91-27 90 27-90 28Z" />
              <path
                fill="none"
                strokeWidth="3"
                d="M124 75l91 28m-61-37 91 27m-121 0 91-27m-61 37 91-28"
              />
              <path
                fill="#33465c"
                d="M144 150v-11q7-15 14 1v14zm69 2v-12q7-15 14-2v10Z"
              />
              <path
                fill="#fff7dc"
                d="M94 85l18 6V79l17 6v11l19 5V90l17 5v11l19 6v14L94 99Z"
              />
            </g>
          ))}
        </g>
        <g className="tower-stars" fill="#fffbf0">
          <path d="M81 146l5 14 14 5-14 5-5 14-5-14-14-5 14-5zm210-98 4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" />
        </g>
        <g transform="translate(51 224) rotate(-14)">
          <rect x="-26" y="-26" width="52" height="52" rx="12" fill="#ff657f" />
          <path stroke="white" strokeWidth="9" d="M-11-11l22 22m0-22-22 22" />
        </g>
        <g transform="translate(294 191) rotate(13)">
          <rect x="-26" y="-26" width="52" height="52" rx="12" fill="#56baf9" />
          <circle r="13" fill="none" stroke="white" strokeWidth="8" />
        </g>
      </g>
    </svg>
  );
}
export function Discover({
  spin,
  c,
  games,
  quick,
  recent,
  browse,
}: {
  c: Copy;
  games: Listing[];
  spin: () => void;
  quick: ReactNode;
  recent: string[];
  browse: (mood?: MoodId) => void;
}) {
  const l = (...s: string[]) => localized(c.lang, s);
  const byId = new Map(games.map((g) => [g.id, g]));
  const find = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const deck = find(features);
  const [index, slide] = useState(0);
  const game = deck[index % deck.length] ?? games[0];
  const recommended = shelves.find(
    (key) => recent.length && moods[key].ids.includes(recent[0]),
  );
  const groups = Array.from(
    new Set<MoodId>([
      recommended ?? "chaos",
      "beyond",
      "party",
      "quick",
      "brain",
    ]),
  ).slice(0, 3);
  return (
    <>
      <div className="discovery">
        <section
          className="spotlight"
          style={{ backgroundColor: tint(game.id) }}
        >
          <div className="spot-copy" aria-live="polite">
            <div className="spot-kicker">
              <Sparkles size={17} />
              {l("Featured", "Destacado", "À la une")} ·{" "}
              {arcadeGame(game.id)?.players === 1 ? "Solo" : c.t("local")}
            </div>
            <h1>
              {game.id === "tower"
                ? l("The Tower", "La torre", "La tour")
                : game.title}
            </h1>
            <p>
              {game.id === "tower"
                ? l(
                    "Three lives. Twenty floors. Build your powers and beat the boss every five floors.",
                    "Tres vidas. Veinte pisos. Mejora tus poderes y vence al jefe cada cinco pisos.",
                    "Trois vies. Vingt étages. Renforcez vos pouvoirs et battez un boss tous les cinq étages.",
                  )
                : game.rule}
            </p>
            <div className="spot-buttons">
              <button
                className="primary"
                aria-label={`${c.t("start")} · ${game.title}`}
                onClick={game.launch}
              >
                {l("Play now", "Jugar ya", "Jouer")}
                <ArrowRight />
              </button>
              {deck.length > 1 && (
                <div className="spot-pager">
                  <button
                    className="icon"
                    aria-label={l("Previous feature", "Anterior", "Précédent")}
                    onClick={() =>
                      slide((index + deck.length - 1) % deck.length)
                    }
                  >
                    <ChevronLeft />
                  </button>
                  <small>
                    {index + 1}/{deck.length}
                  </small>
                  <button
                    className="icon"
                    aria-label={l("Next feature", "Siguiente", "Suivant")}
                    onClick={() => slide((index + 1) % deck.length)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="spot-art" key={game.id}>
            {game.id === "tower" ? <TowerArt /> : <Artwork mode={game.id} />}
          </div>
        </section>
        {quick}
      </div>
      <div className="discover-head">
        <h2>
          {l(
            "Find your next game",
            "Elige tu próximo juego",
            "Votre prochaine partie",
          )}
        </h2>
        <div className="spot-buttons">
          <button className="plain" onClick={spin}>
            <Shuffle />
            {l("Spin the wheel", "Gira la ruleta", "Tourner la roue")}
          </button>
          <button className="plain" onClick={() => browse()}>
            {c.t("home")} · {games.length} <ArrowDown />
          </button>
        </div>
      </div>
      {groups.map((key, n) => {
        const collection = moods[key];
        const picks = find(collection.ids).sort(
          (a, b) =>
            Number(recent.includes(a.id)) - Number(recent.includes(b.id)),
        );
        const title = localized(c.lang, collection.name);
        return (
          picks.length > 0 && (
            <section key={key} className="shelf-row">
              <div className="row">
                <h3>
                  {n === 0 && recommended
                    ? l("Picked for you", "Para ti", "Pour vous")
                    : title}
                </h3>
                <button
                  className="row-more"
                  aria-label={`${l("See all", "Ver todo", "Tout voir")} · ${title}`}
                  onClick={() => browse(key)}
                >
                  {l("See all", "Ver todo", "Tout voir")}{" "}
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="shelf-strip">
                {picks.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    className="pick"
                    aria-label={`${c.t("start")} · ${item.title} · ${title}`}
                    onClick={item.launch}
                  >
                    <span style={{ backgroundColor: tint(item.id) }}>
                      <Artwork mode={item.id} />
                    </span>
                    <strong>{item.title}</strong>
                    <small>
                      {arcadeGame(item.id)?.players === 1
                        ? "Solo"
                        : !groupSizes(item.id).includes(1)
                          ? c.t("local")
                          : c.t("ai")}{" "}
                      · ~{duration(item.id)} min
                    </small>
                  </button>
                ))}
              </div>
            </section>
          )
        );
      })}
    </>
  );
}
