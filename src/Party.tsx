import { ArrowLeft, Trophy } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { Copy } from "./copy";
import { partyRules as rules } from "./localRules";
import { NextGames } from "./NextGames";
import {
  type Board,
  board,
  bracket,
  counts,
  edge,
  type Mode,
  modes,
  place,
  side,
} from "./party";
import {
  loadParty,
  type PartySave,
  saveSession,
  useBoardKeys,
} from "./session";
import "./party.css";

const labels = {
  triple: ["Triple Threat", "Triple amenaza", "Triple menace"],
  corners: ["Four Corners", "Cuatro esquinas", "Quatre coins"],
  teams: ["Team Tac Toe", "Tres en raya por equipos", "Morpion en équipe"],
  royale: ["Ring Royale", "Reino de anillos", "Anneaux royaux"],
  battle: ["Battle Royale", "Batalla real", "Bataille royale"],
  tournament: ["Tournament", "Torneo", "Tournoi"],
  team: ["Team", "Equipo", "Équipe"],
  heat: ["Heat", "Grupo", "Groupe"],
  final: ["Final", "Final", "Finale"],
  champion: ["Champion", "Campeón", "Champion"],
  sizes: ["Small|Medium|Large", "Pequeño|Mediano|Grande", "Petit|Moyen|Grand"],
  out: ["Eliminated", "Eliminado", "Éliminé"],
  danger: ["Fading edge", "Borde en riesgo", "Bord menacé"],
  laps: ["Rounds to shrink", "Rondas para reducir", "Tours avant réduction"],
  discard: ["Discard save", "Borrar partida", "Effacer la sauvegarde"],
  confirm: [
    "Discard this game and its setup?",
    "¿Borrar esta partida y sus ajustes?",
    "Effacer cette partie et ses réglages ?",
  ],
  change: [
    "Return to setup and lose current progress?",
    "¿Volver a los ajustes y perder el progreso?",
    "Revenir aux réglages et perdre la progression ?",
  ],
  setup: ["Change setup", "Cambiar ajustes", "Modifier les options"],
  open: ["Empty", "Vacío", "Libre"],
  game: ["Game", "Juego", "Jeu"],
  advance: ["Start next match", "Siguiente partida", "Partie suivante"],
};
const marks = ["X", "O", "△", "□", "★", "◆"];
type Props = { c: Copy; home: () => void; game: string };
export function Party(props: Props) {
  return <Session key={props.game} {...props} />;
}

function Session({ c, home, game }: Props) {
  const tournament = game === "tournament";
  const [saved] = useState(() => loadParty(game));
  const initial = modes.find((m) => m === game) ?? "classic";
  const [mode, setMode] = useState<Mode>(saved?.mode ?? initial);
  const [seats, setSeats] = useState(saved?.seats ?? counts[mode][0]);
  const [names, rename] = useState<string[]>(saved?.names ?? []);
  const [match, setMatch] = useState<Board | null>(saved?.match ?? null);
  const [wins, setWins] = useState<number[]>(saved?.wins ?? []);
  const [size, resize] = useState(saved?.size ?? 0);
  const [moves, setMoves] = useState<PartySave["moves"]>(saved?.moves ?? []);
  const dirty =
    !!match ||
    mode !== initial ||
    seats !== counts[initial][0] ||
    names.some(Boolean);
  const hadSession = useRef(!!saved);
  useLayoutEffect(() => {
    if (!dirty && !hadSession.current) return;
    hadSession.current = dirty;
    saveSession(
      game,
      dirty
        ? { mode, seats, names, wins, size, first: match?.first ?? null, moves }
        : null,
    );
  }, [game, dirty, mode, seats, names, wins, size, match, moves]);
  const width = match ? match.width - match.inset * 2 : 0;
  const keys = useBoardKeys(width, width * width);
  function clear() {
    setMatch(null);
    setWins([]);
    setMoves([]);
    resize(0);
    keys.reset();
  }
  const lang = { en: 0, es: 1, fr: 2 }[c.lang];
  const t = (key: keyof typeof labels) => labels[key][lang];
  const title = (m: Mode) => (m === "classic" ? c.t("classic") : t(m));
  const teams = mode === "teams";
  const heats = bracket(mode, seats, wins);
  const entries = teams ? 2 : seats;
  const champion =
    wins.length === entries &&
    match &&
    match.winner !== null &&
    match.winner >= 0
      ? heats[entries][match.winner]
      : undefined;
  const group = tournament ? heats[Math.min(wins.length, entries)] : heats[0];
  const placeholder = (id: number) =>
    `${teams ? t("team") : c.t("player")} ${id + 1}`;
  const name = (id: number) => names[id]?.trim() || placeholder(id);
  const who = (p: number) => name(group[p]);
  const heat = (i: number) =>
    i === entries ? t("final") : `${t("heat")} ${i + 1}`;
  const sizes = t("sizes").split("|");
  function start(first = 0) {
    setMoves([]);
    keys.reset();
    setMatch(board(mode, seats, first));
    resize(0);
  }
  function turn(b: Board, p: number) {
    const id = side(b, p);
    return `${marks[id] + (teams ? (p < 2 ? "₁" : "₂") : "")} · ${who(id)}`;
  }
  return (
    <section className="party">
      <div className="party-bar">
        <button className="plain" onClick={home}>
          <ArrowLeft aria-hidden />
          {c.t("home")}
        </button>
        {dirty && (
          <button
            className="plain"
            onClick={() => {
              if (!window.confirm(t("confirm"))) return;
              clear();
              setMode(initial);
              setSeats(counts[initial][0]);
              rename([]);
            }}
          >
            {t("discard")}
          </button>
        )}
        {match && (
          <button
            className="plain"
            onClick={() => {
              if (window.confirm(t("change"))) clear();
            }}
          >
            {t("setup")}
          </button>
        )}
      </div>
      <h1>{tournament ? t("tournament") : title(mode)}</h1>
      {!match ? (
        <div className="party-card party-config">
          {tournament && (
            <label>
              {t("game")}{" "}
              <select
                value={mode}
                onChange={(e) => {
                  const m = e.target.value as Mode;
                  setMode(m);
                  setSeats(counts[m][0]);
                  rename([]);
                }}
              >
                {modes.map((m) => (
                  <option key={m} value={m}>
                    {title(m)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {counts[mode].length > 1 && (
            <label>
              {c.t("player")} ×{" "}
              <select
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
              >
                {counts[mode].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
          <p>{mode === "classic" ? c.rule(mode) : rules[mode][lang]}</p>
          {tournament && <p>{rules.tournament[lang]}</p>}
          {(tournament ? heats.slice(0, entries) : [group]).map((g, i) => (
            <div key={i}>
              {tournament && <h3>{heat(i)}</h3>}
              <div className="party-names">
                {g.map((id, p) => (
                  <label key={id}>
                    <b data-p={p}>{marks[p]}</b>
                    <input
                      aria-label={placeholder(id)}
                      maxLength={18}
                      placeholder={placeholder(id)}
                      value={names[id] ?? ""}
                      onChange={(e) => {
                        const next = names.slice();
                        next[id] = e.target.value;
                        rename(next);
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button className="primary" onClick={() => start()}>
            {c.t("start")}
          </button>
        </div>
      ) : (
        <div className="party-play">
          <div className="party-card">
            {tournament && (
              <strong>
                {title(mode)} · {heat(Math.min(entries, wins.length))}
              </strong>
            )}
            <h2 role="status">
              {champion !== undefined ? (
                <>
                  <Trophy aria-hidden /> {t("champion")} · {name(champion)}
                </>
              ) : match.winner === null ? (
                `${c.t("turn")} · ${turn(match, match.turn)}`
              ) : match.winner === -1 ? (
                c.t("draw")
              ) : (
                `${c.t("winner")} · ${who(match.winner)}`
              )}
            </h2>
            {mode === "battle" && match.inset < 2 && match.winner === null && (
              <p>
                {t("laps")} · {2 - (match.laps % 2)}
              </p>
            )}
            {mode === "royale" && (
              <div className="party-bar">
                {sizes.map((s, k) => (
                  <button
                    className="plain"
                    key={k}
                    aria-pressed={size === k}
                    disabled={
                      match.winner !== null ||
                      !match.cells.some((cell) => cell[k] === -1)
                    }
                    onClick={() => resize(k)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div
              className="party-grid"
              style={{
                gridTemplateColumns: `repeat(${match.width - 2 * match.inset},1fr)`,
              }}
            >
              {match.cells.map((cell, i) => {
                const d = edge(match.width, i);
                if (d < match.inset) return null;
                const danger =
                  mode === "battle" && match.inset < 2 && d === match.inset;
                const occupied = cell
                  .map(
                    (p, k) =>
                      (cell.length > 1 ? `${sizes[k]} ` : "") +
                      (p < 0 ? t("open") : who(p)),
                  )
                  .join(", ");
                const blocked = match.winner !== null || cell[size] !== -1;
                return (
                  <button
                    key={i}
                    {...keys.cell(
                      (Math.floor(i / match.width) - match.inset) * width +
                        (i % match.width) -
                        match.inset,
                    )}
                    className={
                      match.line.includes(i)
                        ? "party-win"
                        : danger
                          ? "party-risk"
                          : ""
                    }
                    aria-label={`${String.fromCharCode(65 + (i % match.width))}${1 + Math.floor(i / match.width)} · ${occupied}${danger ? ` · ${t("danger")}` : ""}`}
                    aria-disabled={blocked}
                    onClick={() => {
                      if (blocked) return;
                      const next = place(match, i, size);
                      setMoves([...moves, [i, size]]);
                      setMatch(next);
                      if (
                        mode === "royale" &&
                        next.winner === null &&
                        !next.cells.some((v) => v[size] === -1)
                      )
                        resize(
                          cell.findIndex((_, k) =>
                            next.cells.some((v) => v[k] === -1),
                          ),
                        );
                    }}
                  >
                    {cell.map((p, k) =>
                      cell.length === 1 ? (
                        <b key={k} data-p={p}>
                          {marks[p]}
                        </b>
                      ) : (
                        <span key={k} data-p={p} className={`party-ring r${k}`}>
                          {p >= 0 && <b>{marks[p]}</b>}
                        </span>
                      ),
                    )}
                  </button>
                );
              })}
            </div>
            {match.winner !== null && (
              <button
                className="primary"
                onClick={() => {
                  if (champion !== undefined) {
                    setWins([]);
                    start();
                    return;
                  }
                  if (
                    tournament &&
                    match.winner !== null &&
                    match.winner >= 0
                  ) {
                    setWins([...wins, group[match.winner]]);
                    start();
                  } else start((match.first + 1) % seats);
                }}
              >
                {champion !== undefined
                  ? c.t("again")
                  : tournament && match.winner >= 0
                    ? t("advance")
                    : c.t("rematch")}
              </button>
            )}
          </div>
          <aside className="party-card">
            <h3>{c.t("turnOrder")}</h3>
            {Array.from(
              { length: seats },
              (_, offset) => (offset + match.first) % seats,
            ).map((p) => (
              <div
                className="party-seat"
                key={p}
                data-p={side(match, p)}
                aria-current={match.turn === p && match.winner === null}
              >
                {turn(match, p)} {!match.active.includes(p) && ` · ${t("out")}`}
              </div>
            ))}
            <h3>{c.t("how")}</h3>
            <p>{mode === "classic" ? c.rule(mode) : rules[mode][lang]}</p>
            {tournament &&
              heats.map((g, i) => (
                <div key={i}>
                  <h3>{heat(i)}</h3>
                  <p>{g.map(name).join(" · ") || "—"}</p>
                  {(wins[i] ?? (i === entries ? champion : undefined)) !==
                    undefined && (
                    <strong>✓ {name(wins[i] ?? champion!)}</strong>
                  )}
                </div>
              ))}
          </aside>
        </div>
      )}
      {match &&
        match.winner !== null &&
        (!tournament || champion !== undefined) && (
          <NextGames c={c} id={game} />
        )}
    </section>
  );
}
