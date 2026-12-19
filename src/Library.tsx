import { CircleHelp, Heart, History, Search, Shuffle } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Artwork, tint } from "./Artwork";
import { arcade, arcadeGame } from "./arcade";
import { localized, type MoodId, moodIds, moods } from "./collections";
import type { Copy } from "./copy";
import { Discover } from "./Discover";
import { type Mode, modes } from "./engine";
import { localRules } from "./localRules";
import { blank } from "./match";
import { read, useSaved, write } from "./store";
import { Wheel } from "./Wheel";
import "./library.css";

export const extras: Record<keyof typeof localRules, string[]> = {
  triple: ["Triple Threat", "Triple amenaza", "Triple menace"],
  corners: ["Four Corners", "Cuatro esquinas", "Quatre coins"],
  teams: ["Team Tac Toe", "Tres en raya por equipos", "Morpion en équipe"],
  royale: ["Ring Royale", "Reino de anillos", "Anneaux royaux"],
  battle: ["Battle Royale", "Batalla real", "Bataille royale"],
  tournament: ["Tournament", "Torneo", "Tournoi"],
  custom: ["Custom rules", "Reglas personalizadas", "Règles personnalisées"],
  infinite: ["Infinite", "Infinito", "Infini"],
  amoeba: ["Amoeba", "Ameba", "Amibe"],
  phantom: ["Phantom", "Fantasma", "Fantôme"],
  sudden: ["Sudden Death", "Simultáneo", "Simultané"],
};
const labels = {
  adventure: ["Adventures", "Aventuras", "Aventures"],
  reality: ["Reality twists", "Realidades", "Réalités"],
  physics: ["Physics", "Física", "Physique"],
  mind: ["Mind games", "Engaños", "Bluff"],
  tactics: ["Strategy", "Estrategia", "Stratégie"],
  social: ["Party", "Fiesta", "Soirée"],
  spatial: ["Geometry", "Geometría", "Géométrie"],
  mood: ["All moods", "Todos los ánimos", "Toutes les envies"],
  all: ["All", "Todos", "Tous"],
  favorites: ["Favorites", "Favoritos", "Favoris"],
  recent: ["Recently played", "Recientes", "Récents"],
  lines: ["Connect", "Alinear", "Alignements"],
  twists: ["Twists", "Giros", "Variantes"],
  puzzles: ["Logic", "Lógica", "Logique"],
  motion: ["Movement", "Movimiento", "Mouvement"],
  large: ["Big boards", "Tableros grandes", "Grandes grilles"],
  local: ["Local only", "Solo local", "En local"],
  search: ["Search games", "Buscar juegos", "Rechercher un jeu"],
  difficulty: ["All difficulties", "Todas las dificultades", "Tous niveaux"],
  surprise: ["Surprise me", "Sorpréndeme", "Au hasard"],
  reset: ["Clear filters", "Quitar filtros", "Effacer les filtres"],
  empty: [
    "No games match your filters.",
    "Ningún juego coincide.",
    "Aucun jeu trouvé.",
  ],
  save: [
    "Tap a heart to save a game here.",
    "Pulsa un corazón para guardar un juego aquí.",
    "Touchez un cœur pour ajouter un jeu ici.",
  ],
  play: [
    "Start a game to see it here.",
    "Empieza una partida para verla aquí.",
    "Lancez une partie pour la retrouver ici.",
  ],
  add: ["Add to favorites", "Añadir a favoritos", "Ajouter aux favoris"],
  remove: [
    "Remove from favorites",
    "Quitar de favoritos",
    "Retirer des favoris",
  ],
};
const categories = [
  "all",
  "favorites",
  "recent",
  "lines",
  "twists",
  "puzzles",
  "motion",
  "large",
  "local",
  ...new Set(Object.values(arcade).map((game) => game.group)),
] as const;
type Category = (typeof categories)[number];
const levels = ["easy", "medium", "hard"] as const;
type LibraryView = {
  query: string;
  filter: Category;
  level: string;
  top?: number;
  mood?: MoodId | "";
};

// Keep the return point tab-local, including when a saved match is reloaded.
let lastView: LibraryView = { query: "", filter: "all", level: "" };
function restoreView(): LibraryView {
  try {
    const view = JSON.parse(sessionStorage.getItem("libraryView") ?? "null");
    if (
      typeof view?.query === "string" &&
      (!view.mood || moodIds.includes(view.mood)) &&
      categories.includes(view.filter) &&
      (view.level === "" || levels.includes(view.level)) &&
      (view.top === undefined || Number.isFinite(view.top))
    )
      return view;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return lastView;
}
function saveView(view: LibraryView) {
  lastView = view;
  try {
    sessionStorage.setItem("libraryView", JSON.stringify(view));
  } catch {
    // The in-memory view still survives navigation within this page.
  }
}
function category(id: string) {
  const entry = arcadeGame(id);
  if (entry) return entry.group;
  if (id in extras) return "local";
  if (
    [
      "classic",
      "four",
      "treblecross",
      "trio",
      "quick",
      "double",
      "shapes",
      "order",
      "scoring",
    ].includes(id)
  )
    return "lines";
  if (
    [
      "numerical",
      "quantum",
      "sos",
      "notakto",
      "multina",
      "suddenna",
      "checklines",
      "pick15",
      "words",
      "collapse",
    ].includes(id)
  )
    return "puzzles";
  if (
    [
      "gravity",
      "push",
      "morris",
      "terni",
      "rotate",
      "orbit",
      "magnetic",
      "tide",
      "vanish",
      "swap",
      "decay",
    ].includes(id)
  )
    return "motion";
  if (
    [
      "ultimate",
      "reverseultimate",
      "freeultimate",
      "recursive",
      "gomoku",
      "gomoku9",
      "cube",
      "cubegravity",
      "qubic",
      "pente",
      "torus",
    ].includes(id)
  )
    return "large";
  return "twists";
}
function complexity(id: string) {
  const entry = arcadeGame(id);
  if (entry)
    return entry.group === "tactics" || entry.minutes > 8
      ? "hard"
      : entry.minutes <= 2 || entry.group === "social"
        ? "easy"
        : "medium";
  if (
    [
      "classic",
      "quick",
      "trio",
      "gravity",
      "four",
      "sos",
      "wild",
      "misere",
      "notakto",
      "treblecross",
      "randomturn",
      "dice",
      "triple",
      "teams",
      "sudden",
    ].includes(id)
  )
    return "easy";
  if (
    [
      "quantum",
      "multina",
      "collapse",
      "infection",
      "phantom",
      "amoeba",
      "infinite",
      "checklines",
      "morris",
    ].includes(id) ||
    category(id) === "large"
  )
    return "hard";
  return "medium";
}
function list(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((id) => typeof id === "string")
    : [];
}
function launches() {
  const entries: unknown = read("recentGames", []);
  return Array.isArray(entries)
    ? entries.filter(
        (entry): entry is { id: string; date: number } =>
          typeof entry?.id === "string" && Number.isFinite(entry.date),
      )
    : [];
}
function history() {
  const played = read("stats", blank).recent.map(({ mode, date }) => ({
    id: mode,
    date,
  }));
  const entries = [...launches(), ...played].sort((a, b) => b.date - a.date);
  return [...new Set(entries.map((entry) => entry.id))].slice(0, 10);
}
export function remember(id: string) {
  write(
    "recentGames",
    [
      { id, date: Date.now() },
      ...launches().filter((entry) => entry.id !== id),
    ].slice(0, 10),
  );
}
function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
function RulesTip({
  id,
  title,
  rule,
}: {
  id: string;
  title: string;
  rule: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tip = ref.current!;
    const anchor = tip.parentElement!;
    function position() {
      const box = anchor.getBoundingClientRect();
      const center = box.left + box.width / 2;
      const left = Math.max(
        12,
        Math.min(
          center - tip.offsetWidth / 2,
          document.documentElement.clientWidth - tip.offsetWidth - 12,
        ),
      );
      tip.style.left = `${left - box.left}px`;
      tip.style.setProperty("--pointer", `${center - left}px`);
      tip.dataset.side =
        box.top >= tip.offsetHeight + 18 || box.top > innerHeight - box.bottom
          ? "above"
          : "below";
    }
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, []);
  return (
    <div className="rules-tip" role="tooltip" id={id} ref={ref}>
      <strong aria-hidden="true">{title}</strong>
      {rule}
    </div>
  );
}

export function Library({
  quick,
  c,
  mode,
  choose,
  open,
}: {
  c: Copy;
  quick: ReactNode;
  mode: Mode;
  choose: (mode: Mode) => void;
  open: (game: string) => void;
}) {
  const i = { en: 0, es: 1, fr: 2 }[c.lang];
  const label = (key: keyof typeof labels) => labels[key][i];
  const [saved, save] = useSaved<string[]>("favorites", []);
  const favorites = list(saved);
  const [recent] = useState(history);
  const [initial] = useState(restoreView);
  const [query, search] = useState(initial.query);
  const [filter, show] = useState<Category>(initial.filter);
  const [mood, setMood] = useState<MoodId | "">(initial.mood ?? "");
  const [level, setLevel] = useState(initial.level);
  const catalog = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (initial.top !== undefined && catalog.current) {
      window.scrollBy(
        0,
        catalog.current.getBoundingClientRect().top - initial.top,
      );
    }
  }, [initial]);
  useLayoutEffect(() => {
    saveView({ query, filter, level, mood });
  }, [query, filter, level, mood]);
  function launchFromLibrary(launch: () => void) {
    // Setup changes height with the selected game, so anchor to the catalog.
    saveView({
      query,
      filter,
      level,
      mood,
      top: catalog.current?.getBoundingClientRect().top,
    });
    dismiss();
    launch();
  }
  const [pinned, pin] = useState<string>();
  const [preview, previewGame] = useState<string>();
  const timer = useRef<number>();
  const dismissingTap = useRef(false);
  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current);
    previewGame(undefined);
    pin(undefined);
  }, []);
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") dismiss();
    }
    function outside(e: Event) {
      if (
        !(
          e.target instanceof Element &&
          e.target.closest(".preview-game, .rules-tip")
        )
      )
        dismiss();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside, true);
    document.addEventListener("keydown", handleEscape);
    return () => {
      window.clearTimeout(timer.current);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside, true);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [dismiss]);
  const games = [
    ...modes.map((id) => ({
      id,
      title: c.t(id),
      rule: c.rule(id),
      launch: () => choose(id),
    })),
    ...Object.entries(arcade).map(([id, game]) => ({
      id,
      title: game.name[i],
      rule: game.rule[i],
      launch: () => {
        remember(id);
        open(id);
      },
    })),
    ...Object.entries(extras).map(([id, names]) => ({
      id,
      title: names[i],
      rule: localRules[id as keyof typeof localRules][i],
      launch: () => {
        remember(id);
        open(id);
      },
    })),
  ];
  const aliases: Record<string, string> = {
    push: "quixo edge push",
    rotate: "rotating tic tac toe",
    trio: "otrio rings",
    checklines: "check lines",
    morris: "three mens morris",
    quick: "quick tic tac toe",
    pick15: "number scrabble",
    words: "word tic tac toe",
    randomturn: "random turn",
    multina: "multi board notakto",
    suddenna: "three boards sudden notakto",
    torus: "toroidal",
    custom: "connect four gravity blocked cells sos",
    terni: "terni lapilli",
    shapes: "shape hunter",
    double: "twice crosses circles",
    amoeba: "amőba",
  };
  const term = normalize(query);
  const results = games.filter(({ id, title }) => {
    if (mood && !moods[mood].ids.includes(id)) return false;
    if (level && level !== complexity(id)) return false;
    if (
      term &&
      !normalize(title).includes(term) &&
      !normalize(id).includes(term) &&
      !normalize(aliases[id] ?? "").includes(term)
    )
      return false;
    if (filter === "favorites") return favorites.includes(id);
    if (filter === "recent") return recent.includes(id);
    if (filter === "local" && arcadeGame(id)) return true;
    return filter === "all" || filter === category(id);
  });
  if (filter === "recent")
    results.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id));
  const [wheel, setWheel] = useState<"all" | "filtered">();
  return (
    <>
      {wheel && (
        <Wheel
          c={c}
          recent={recent}
          games={wheel === "all" ? games : results}
          close={() => setWheel(undefined)}
          launch={(entry) => {
            setWheel(undefined);
            if (wheel === "filtered") launchFromLibrary(entry.launch);
            else entry.launch();
          }}
        />
      )}
      <Discover
        spin={() => setWheel("all")}
        quick={quick}
        c={c}
        games={games}
        recent={recent}
        browse={(key) => {
          search("");
          show("all");
          setLevel("");
          setMood(key ?? "");
          requestAnimationFrame(() => {
            catalog.current?.scrollIntoView({ block: "start" });
            catalog.current
              ?.querySelector("input")
              ?.focus({ preventScroll: true });
          });
        }}
      />
      <section ref={catalog} className="catalog" aria-labelledby="game-library">
        <div className="catalog-head">
          <h2 id="game-library">
            {c.t("games")} <output aria-live="polite">{results.length}</output>
          </h2>
          <button
            className="plain surprise"
            disabled={!results.length}
            onClick={() => setWheel("filtered")}
          >
            <Shuffle />
            {label("surprise")}
          </button>
        </div>
        <div className="catalog-tools">
          <label>
            <Search size={19} />
            <input
              type="search"
              aria-label={label("search")}
              placeholder={label("search")}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label={label("mood")}
            value={mood}
            onChange={(e) => setMood(e.target.value as MoodId | "")}
          >
            <option value="">{label("mood")}</option>
            {moodIds.map((id) => (
              <option key={id} value={id}>
                {localized(c.lang, moods[id].name)}
              </option>
            ))}
          </select>
          <select
            aria-label={label("difficulty")}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="">{label("difficulty")}</option>
            {levels.map((d) => (
              <option key={d} value={d}>
                {c.t(d)}
              </option>
            ))}
          </select>
        </div>
        <div className="catalog-tabs">
          {categories.map((key) => (
            <button
              key={key}
              aria-pressed={filter === key}
              onClick={() => show(key)}
            >
              {key === "favorites" ? (
                <Heart />
              ) : key === "recent" ? (
                <History />
              ) : null}
              {label(key)}
            </button>
          ))}
        </div>
        <div className="catalog-grid">
          {results.map(({ id, title, rule, launch }) => {
            const liked = favorites.includes(id);
            const group = category(id);
            const favoriteLabel = label(liked ? "remove" : "add");
            return (
              <div
                className="catalog-item"
                key={id}
                onPointerLeave={(e) => {
                  if (!pinned && e.pointerType !== "touch") dismiss();
                }}
              >
                {preview === id && (
                  <RulesTip id={`rules-${id}`} title={title} rule={rule} />
                )}
                <div
                  className={
                    arcadeGame(id)
                      ? "arcade-card"
                      : group === "local"
                        ? "standalone"
                        : "track"
                  }
                >
                  <button
                    className="game-card"
                    aria-label={title}
                    aria-pressed={
                      arcadeGame(id) || group === "local"
                        ? undefined
                        : mode === id
                    }
                    aria-describedby={
                      preview === id ? `rules-${id}` : undefined
                    }
                    onPointerEnter={(e) => {
                      if (pinned || e.pointerType === "touch") return;
                      dismiss();
                      timer.current = window.setTimeout(
                        () => previewGame(id),
                        350,
                      );
                    }}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(":focus-visible")) {
                        dismiss();
                        previewGame(id);
                      }
                    }}
                    onBlur={dismiss}
                    onPointerDown={(e) => {
                      dismissingTap.current =
                        e.pointerType === "touch" && !!pinned && pinned !== id;
                    }}
                    onClick={(e) => {
                      if (e.detail && dismissingTap.current) {
                        dismissingTap.current = false;
                        return;
                      }
                      launchFromLibrary(launch);
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: `color-mix(in srgb, ${tint(id)} var(--art-tint, 100%), var(--card))`,
                      }}
                    >
                      <Artwork mode={id} />
                    </span>
                    <strong>{title}</strong>
                    <small>
                      {label(group)} · {c.t(complexity(id))}
                    </small>
                  </button>
                </div>
                <button
                  className="preview-game"
                  aria-label={`${c.t("how")} · ${title}`}
                  aria-expanded={pinned === id}
                  aria-controls={pinned === id ? `rules-${id}` : undefined}
                  aria-describedby={pinned === id ? `rules-${id}` : undefined}
                  onClick={() => {
                    dismiss();
                    if (pinned !== id) {
                      pin(id);
                      previewGame(id);
                    }
                  }}
                >
                  <CircleHelp aria-hidden="true" />
                </button>
                <button
                  className="save-game"
                  title={favoriteLabel}
                  aria-label={`${favoriteLabel} · ${title}`}
                  aria-pressed={liked}
                  onClick={() =>
                    save(
                      liked
                        ? favorites.filter((item) => item !== id)
                        : [...favorites, id],
                    )
                  }
                >
                  <Heart fill={liked ? "#ff674b" : "none"} />
                </button>
              </div>
            );
          })}
        </div>
        {!results.length && (
          <div className="catalog-empty">
            <p>
              {label(
                filter === "favorites" && !favorites.length
                  ? "save"
                  : filter === "recent" && !recent.length
                    ? "play"
                    : "empty",
              )}
            </p>
            <button
              className="plain"
              onClick={() => {
                show("all");
                search("");
                setLevel("");
                setMood("");
              }}
            >
              {label("reset")}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
