import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Copy } from "./copy";
import type { Difficulty } from "./match";
import { NextGames } from "./NextGames";
import { loadWorkshop, type Play, saveSession, useBoardKeys } from "./session";
import { useSaved } from "./store";
import {
  begin,
  type computer,
  directions,
  grid,
  key,
  landing,
  move,
  other,
  preset,
  type Round,
  type Rules,
  type Seat,
  turnCap,
  xy,
} from "./workshop.ts";
import "./workshop.css";

type Props = { c: Copy; home: () => void; game: string };
export function Workshop(props: Props) {
  return <Session key={props.game} {...props} />;
}
function Session({ c, home, game }: Props) {
  const t = c.t;
  const l = (en: string, es: string, fr: string) =>
    c.lang === "en" ? en : c.lang === "es" ? es : fr;
  const custom = game === "custom",
    infinite = game === "infinite",
    sudden = game === "sudden",
    phantom = game === "phantom";
  const [saved] = useState(() => loadWorkshop(game));
  const [rules, setRules] = useState(() => saved?.rules ?? preset(game));
  const [round, setRound] = useState<Round | undefined>(saved?.round);
  const [moves, setMoves] = useState<Play[]>(saved?.moves ?? []);
  const [difficulty, setDifficulty] = useSaved<Difficulty>(
    `workshopLevel-${game}`,
    "hard",
  );
  const levelControl = (
    <select
      aria-label={t("difficulty")}
      value={difficulty}
      onChange={(e) => setDifficulty(e.target.value as Difficulty)}
    >
      {(["easy", "medium", "hard"] as const).map((d) => (
        <option key={d} value={d}>
          {t(d)}
        </option>
      ))}
    </select>
  );
  const [bot, setBot] = useState<Seat | undefined>(saved?.bot);
  const [letter, setLetter] = useState<"S" | "O">(saved?.letter ?? "S");
  const [secret, setSecret] = useState(saved?.secret ?? "");
  const [pass, setPass] = useState(saved?.pass ?? false);
  const [hideAt, setHideAt] = useState(saved?.hideAt ?? null);
  const [hidden, setHidden] = useState(
    () => hideAt !== null && hideAt <= Date.now(),
  );
  const [origin, setOrigin] = useState(saved?.origin ?? [0, 0]);
  const [failed, setFailed] = useState(false);
  const dirty =
    !!round || !!bot || JSON.stringify(rules) !== JSON.stringify(preset(game));
  const hadSession = useRef(!!saved);
  useLayoutEffect(() => {
    if (!dirty && !hadSession.current) return;
    hadSession.current = dirty;
    saveSession(
      game,
      dirty
        ? {
            rules,
            bot,
            letter,
            secret,
            pass,
            hideAt,
            origin,
            moves: round ? moves : null,
          }
        : null,
    );
  }, [
    game,
    dirty,
    rules,
    bot,
    letter,
    secret,
    pass,
    hideAt,
    origin,
    round,
    moves,
  ]);
  const [notice, setNotice] = useState("");
  const touch = useRef<number[]>();
  const { width: w, height: h, k, sos, blocks } = rules;
  const keys = useBoardKeys(w, w * h);
  const turn = sudden && bot ? other(bot) : secret ? "O" : (round?.turn ?? "X");
  const thinking =
    !!round && !round.winner && !!bot && (sudden ? !!secret : turn === bot);
  const title = custom
    ? l("Custom rules", "Reglas personalizadas", "Règles personnalisées")
    : infinite
      ? l("Infinite", "Infinito", "Infini")
      : phantom
        ? l("Phantom", "Fantasma", "Fantôme")
        : sudden
          ? l("Sudden Death", "Simultáneo", "Simultané")
          : l("Amoeba", "Ameba", "Amibe");
  function confirmReset() {
    return (
      !round ||
      !!round.winner ||
      window.confirm(
        l(
          "Lose current progress?",
          "¿Perder el progreso actual?",
          "Perdre la progression actuelle ?",
        ),
      )
    );
  }
  function reset(next?: Round) {
    keys.reset();
    setMoves([]);
    setHideAt(null);
    setFailed(false);
    setRound(next);
    setLetter("S");
    setSecret("");
    setPass(false);
    setHidden(false);
    setOrigin([0, 0]);
    setNotice("");
  }
  useEffect(() => {
    if (hideAt === null || hidden) return;
    const timer = setTimeout(
      () => setHidden(true),
      Math.max(0, hideAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [hideAt, hidden]);
  useLayoutEffect(() => {
    if (!round || !bot || !thinking || failed) return;
    let worker: Worker | undefined;
    const id = setTimeout(() => {
      try {
        worker = new Worker(new URL("./workshop.worker.ts", import.meta.url), {
          type: "module",
        });
        worker.onerror = () => setFailed(true);
        worker.onmessageerror = () => setFailed(true);
        worker.onmessage = ({
          data: { p, letter },
        }: MessageEvent<ReturnType<typeof computer>>) => {
          const play: Play = sudden
            ? [bot === "X" ? p : secret, "S", bot === "O" ? p : secret]
            : [p, letter];
          const next = move(round, ...play);
          if (next === round) {
            setFailed(true);
            return;
          }
          setMoves((previous) => [...previous, play]);
          setRound(next);
          setSecret("");
          if (phantom) {
            setHidden(false);
            setHideAt(Date.now() + 3000);
          }
          if (infinite) {
            const [x, y] = xy(p);
            setOrigin([x - 4, y - 4]);
          }
        };
        worker.postMessage({ round, bot, difficulty });
      } catch {
        setFailed(true);
      }
    }, 450);
    return () => {
      clearTimeout(id);
      worker?.terminate();
    };
  }, [
    round,
    bot,
    difficulty,
    thinking,
    secret,
    sudden,
    infinite,
    phantom,
    failed,
  ]);
  function choose(p: string) {
    if (!round) {
      if (rules.opening && p === key(Math.floor(w / 2), Math.floor(h / 2)))
        return;
      setRules({
        ...rules,
        blocks: blocks.includes(p)
          ? blocks.filter((q) => q !== p)
          : [...blocks, p],
      });
      return;
    }
    if (!landing(round, p)) {
      setNotice(t("tryagain"));
      return;
    }
    setNotice("");
    if (sudden || phantom) keys.reset();
    if (sudden && !secret) {
      setSecret(p);
      setPass(!bot);
      return;
    }
    const play: Play = sudden ? [secret, "S", p] : [p, letter];
    const n = move(round, ...play);
    setMoves([...moves, play]);
    setHideAt(null);
    setSecret("");
    setHidden(false);
    setRound(n);
    setPass(!n.winner && !bot && (phantom || sudden));
  }
  function patch(change: Partial<Rules>) {
    const next = { ...rules, ...change };
    const size = Math.min(next.width, next.height);
    if (change.width || change.height) next.blocks = [];
    if (size < 5) next.exact = false;
    next.k = next.exact ? 5 : Math.min(next.k, size);
    if (next.limit) next.limit = Math.max(next.limit, next.k);
    if (next.life) next.life = Math.max(next.life, next.k * 2 - 1);
    if (next.gravity >= 0 || size < 5) next.opening = false;
    if (next.gravity < 0) next.rotate = false;
    if (next.opening)
      next.blocks = next.blocks.filter(
        (p) =>
          p !== key(Math.floor(next.width / 2), Math.floor(next.height / 2)),
      );
    setRules(next);
  }
  function numeric(
    name: "width" | "height" | "k" | "limit" | "life",
    label: string,
    min: number,
    max: number,
    off = false,
  ) {
    return (
      <label>
        {label}
        <select
          value={rules[name]}
          onChange={(e) => patch({ [name]: Number(e.target.value) })}
        >
          {off && <option value={0}>∞</option>}
          {Array.from({ length: max - min + 1 }, (_, i) => (
            <option key={i}>{i + min}</option>
          ))}
        </select>
      </label>
    );
  }
  function toggle(name: "exact" | "opening" | "rotate", label: string) {
    return (
      <label>
        <input
          type="checkbox"
          checked={rules[name]}
          onChange={(e) => patch({ [name]: e.target.checked })}
        />
        {label}
      </label>
    );
  }
  const gravity = round?.gravity ?? rules.gravity;
  const line = l(
    `Align ${k} marks in any direction.`,
    `Alinea ${k} en cualquier dirección.`,
    `Alignez ${k} signes dans toutes les directions.`,
  );
  const guide = sos
    ? l(
        "Place S or O. Each SOS scores a point and earns another turn. Highest score on a full board wins.",
        "Coloca S u O. Cada SOS da un punto y otro turno. Gana quien tenga más puntos al llenar el tablero.",
        "Posez S ou O. Chaque SOS donne un point et un autre tour. Le meilleur score à la fin gagne.",
      )
    : [
        rules.exact
          ? l(
              "Only exactly five wins.",
              "Solo valen cinco exactas.",
              "Il faut exactement cinq signes.",
            )
          : line,
        rules.opening &&
          l(
            "X starts in the center, then outside the middle 3×3.",
            "X empieza en el centro y luego fuera del 3×3 central.",
            "X commence au centre puis joue hors du carré central 3×3.",
          ),
        gravity >= 0 &&
          l(
            "Select a lane to drop a mark.",
            "Elige una línea para soltar la ficha.",
            "Choisissez une rangée pour lâcher un pion.",
          ),
        rules.rotate &&
          l(
            "Gravity turns clockwise after each drop. Lines count after settling.",
            "La gravedad gira a la derecha tras cada jugada. Cuenta la posición final.",
            "La gravité tourne à droite après chaque coup. Seule la position finale compte.",
          ),
        !!rules.limit &&
          l(
            `Keep your newest ${rules.limit} marks.`,
            `Conserva tus últimas ${rules.limit} fichas.`,
            `Gardez vos ${rules.limit} derniers signes.`,
          ),
        !!rules.life &&
          l(
            `Marks last ${rules.life} turns total.`,
            `Las fichas duran ${rules.life} turnos.`,
            `Durée de vie de ${rules.life} tours.`,
          ),
        !!(rules.life || rules.limit) &&
          l(
            `Draw after ${turnCap(rules)} moves.`,
            `Empate tras ${turnCap(rules)} jugadas.`,
            `Nul après ${turnCap(rules)} coups.`,
          ),
        infinite &&
          l(
            "Swipe or use arrows to explore beyond the edges.",
            "Desliza o usa las flechas para ampliar el tablero.",
            "Balayez ou utilisez les flèches pour explorer la grille.",
          ),
        phantom &&
          l(
            "Memorize the board. Rival marks disappear after 3 seconds on your turn.",
            "Memoriza el tablero. Las marcas rivales se ocultan tras 3 segundos de tu turno.",
            "Mémorisez la grille. Les signes adverses disparaissent après 3 secondes à votre tour.",
          ),
        sudden &&
          l(
            "Choose secretly. Both moves appear together. Matching picks block the square. Two wins tie.",
            "Elige en secreto. Se revelan ambas jugadas juntas. Coincidir bloquea la casilla. Dos victorias empatan.",
            "Choisissez en secret. Les coups sont révélés ensemble. Un choix identique bloque la case. Deux victoires donnent un nul.",
          ),
      ]
        .filter(Boolean)
        .join(" ");
  const pan = (dx: number, dy: number) =>
    setOrigin(([x, y]) => [x + dx, y + dy]);
  const end = round?.winner;
  const last = round?.last[0];
  const setup = begin(rules);
  const playable =
    round || !custom
      ? true
      : grid(w, h).some((p) => landing(setup, p)) &&
        w * h - blocks.length >= (sos ? 3 : k * 2 - 1);
  return (
    <section className="wk">
      <div className="wk-row">
        <button onClick={home}>← {t("home")}</button>
        <h2>{title}</h2>
        {dirty && (
          <button
            onClick={() => {
              if (
                !window.confirm(
                  l(
                    "Discard this game and its setup?",
                    "¿Borrar esta partida y sus ajustes?",
                    "Effacer cette partie et ses réglages ?",
                  ),
                )
              )
                return;
              reset();
              setRules(preset(game));
              setBot(undefined);
            }}
          >
            {l("Discard save", "Borrar partida", "Effacer la sauvegarde")}
          </button>
        )}
        {round && (
          <button
            onClick={() => {
              if (confirmReset()) reset();
            }}
          >
            {l("Setup", "Ajustes", "Réglages")}
          </button>
        )}
      </div>
      {!round && (
        <>
          <div className="wk-row">
            {([undefined, "O", "X"] as const).map((b) => (
              <button
                key={b ?? "local"}
                aria-pressed={bot === b}
                onClick={() => setBot(b)}
              >
                {b
                  ? `${t("ai")} · ${l("You", "Tú", "Vous")} ${other(b)}`
                  : t("local")}
              </button>
            ))}
          </div>
          {bot && (
            <div className="wk-row">
              {t("difficulty")} {levelControl}
            </div>
          )}
          {custom && (
            <>
              <div className="wk-row">
                <button onClick={() => setRules(preset(game))}>
                  {l("Line", "Línea", "Ligne")}
                </button>
                <button onClick={() => setRules(preset(game, "connect"))}>
                  Connect Four
                </button>
                <button onClick={() => setRules(preset(game, "sos"))}>
                  SOS
                </button>
              </div>
              <div className="wk-form">
                {numeric("width", l("Columns", "Columnas", "Colonnes"), 3, 15)}
                {numeric("height", l("Rows", "Filas", "Lignes"), 3, 15)}
                {!sos && (
                  <>
                    {!rules.exact &&
                      numeric(
                        "k",
                        l("In a row", "En línea", "À aligner"),
                        3,
                        Math.min(w, h),
                      )}
                    <label>
                      {l("Gravity", "Gravedad", "Gravité")}
                      <select
                        value={gravity}
                        onChange={(e) =>
                          patch({ gravity: Number(e.target.value) })
                        }
                      >
                        <option value={-1}>—</option>
                        {directions.map((d, i) => (
                          <option key={d} value={i}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </label>
                    {numeric(
                      "limit",
                      l(
                        "Marks per player",
                        "Fichas por jugador",
                        "Signes par joueur",
                      ),
                      k,
                      Math.max(k, 20),
                      true,
                    )}
                    {numeric(
                      "life",
                      l(
                        "Lifespan (turns)",
                        "Duración (turnos)",
                        "Durée (tours)",
                      ),
                      k * 2 - 1,
                      40,
                      true,
                    )}
                    {Math.min(w, h) >= 5 &&
                      toggle(
                        "exact",
                        l("Exact five", "Cinco exactas", "Cinq exactement"),
                      )}
                    {Math.min(w, h) >= 5 &&
                      gravity < 0 &&
                      toggle(
                        "opening",
                        l(
                          "Restricted opening",
                          "Inicio restringido",
                          "Ouverture limitée",
                        ),
                      )}
                    {gravity >= 0 &&
                      toggle(
                        "rotate",
                        l(
                          "Rotate gravity",
                          "Girar gravedad",
                          "Gravité rotative",
                        ),
                      )}
                  </>
                )}
              </div>
            </>
          )}
        </>
      )}
      <p>{guide}</p>
      {!round ? (
        <>
          <button
            className="primary full"
            disabled={!playable}
            onClick={() => reset(begin(rules))}
          >
            {t("start")}
          </button>
          {custom && (
            <p>
              {l(
                "Tap squares to block or unblock them.",
                "Toca para bloquear o desbloquear casillas.",
                "Touchez pour bloquer ou débloquer les cases.",
              )}{" "}
              · {blocks.length}{" "}
              {!playable &&
                l(
                  "Unblock more squares to start.",
                  "Desbloquea más casillas para jugar.",
                  "Débloquez plus de cases pour jouer.",
                )}
            </p>
          )}
        </>
      ) : (
        <>
          <div className="wk-row" role="status">
            <h3>
              {end
                ? end === "draw"
                  ? t("draw")
                  : `${t("winner")} · ${end}`
                : thinking
                  ? t("thinking")
                  : `${t("turn")} · ${turn}`}
            </h3>
            {bot && (
              <span>
                {t("ai")} · {bot} {end ? t(difficulty) : levelControl}
              </span>
            )}
            {gravity >= 0 && (
              <strong>
                {directions[gravity]}
                {rules.rotate ? " ↻" : ""}
              </strong>
            )}
            {sos && (
              <strong>
                X {round.score.X} · O {round.score.O}
              </strong>
            )}
            {failed && (
              <button onClick={() => setFailed(false)}>
                {l(
                  "Retry computer move",
                  "Reintentar jugada de la IA",
                  "Réessayer le coup de l’IA",
                )}
              </button>
            )}
            <button
              onClick={() => {
                if (confirmReset()) reset(begin(rules));
              }}
            >
              {end ? t("rematch") : t("again")}
            </button>
          </div>
          {sos && !end && (
            <div className="wk-row">
              {(["S", "O"] as const).map((v) => (
                <button
                  key={v}
                  aria-pressed={letter === v}
                  onClick={() => setLetter(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
          {infinite && (
            <div className="wk-row">
              <span>⌖ {key(origin[0] + 4, origin[1] + 4)}</span>
              {directions.map((d, i) => (
                <button
                  key={d}
                  onClick={() => pan([0, -4, 0, 4][i], [4, 0, -4, 0][i])}
                >
                  {d}
                </button>
              ))}
              <button
                onClick={() => {
                  const [x, y] = xy(last ?? "4,4");
                  setOrigin([x - 4, y - 4]);
                }}
              >
                {l("Last", "Última", "Dernier")} · {last ?? "4,4"}
              </button>
            </div>
          )}
        </>
      )}
      {pass ? (
        <button
          className="wk-pass"
          onClick={() => {
            setPass(false);
            if (phantom) setHideAt(Date.now() + 3000);
          }}
        >
          {l("Pass to", "Pasa a", "Passez à")} {turn} ·{" "}
          {l("Reveal", "Mostrar", "Afficher")}
        </button>
      ) : (
        (round || custom) && (
          <div
            className="wk-scroll"
            data-pan={infinite}
            onTouchStart={(e) => {
              touch.current = [e.touches[0].clientX, e.touches[0].clientY];
            }}
            onTouchEnd={(e) => {
              if (!infinite || !touch.current) return;
              const dx = touch.current[0] - e.changedTouches[0].clientX,
                dy = touch.current[1] - e.changedTouches[0].clientY;
              if (Math.max(Math.abs(dx), Math.abs(dy)) > 30)
                pan(Math.round(dx / 45), Math.round(dy / 45));
            }}
          >
            <div
              className="wk-grid"
              style={{
                gridTemplateColumns: `repeat(${w},1fr)`,
                minWidth: infinite ? 0 : w * 34,
                maxWidth: w * 88,
              }}
            >
              {grid(w, h, ...origin).map((p, i) => {
                const piece = round?.board.get(p);
                const masked =
                  phantom &&
                  (hidden || thinking) &&
                  !end &&
                  piece &&
                  piece !== "#" &&
                  piece.owner !== (bot ? other(bot) : turn);
                const value = masked
                  ? ""
                  : piece === "#" || (!round && blocks.includes(p))
                    ? "#"
                    : (piece?.mark ?? "");
                const owner =
                  piece && piece !== "#" && !masked ? piece.owner : "";
                const [x, y] = xy(p);
                return (
                  <button
                    key={p}
                    {...keys.cell(i)}
                    aria-disabled={!!end || thinking}
                    data-owner={owner}
                    data-last={!masked && round?.last.includes(p)}
                    data-win={round?.line.includes(p)}
                    aria-label={`${infinite ? p : key(x + 1, y + 1)} ${value}`}
                    onClick={(e) => {
                      if (end || thinking) return;
                      if (sudden) e.currentTarget.blur();
                      choose(p);
                    }}
                  >
                    {value}
                  </button>
                );
              })}
              {game === "amoeba" && round?.line.length ? (
                <Outline round={round} />
              ) : null}
            </div>
          </div>
        )
      )}
      <div role="status">{notice}</div>
      {end && <NextGames c={c} id={game} standardOnly={!!bot} />}
    </section>
  );
}

// Trace the outer endpoints of each completed line through the last mark.
function Outline({ round }: { round: Round }) {
  const [x, y] = xy(round.last[0]);
  return (
    <svg
      className="wk-outline"
      aria-hidden="true"
      viewBox={`0 0 ${round.rules.width} ${round.rules.height}`}
    >
      {[
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ].map(([dx, dy]) => {
        const cells = round.line
          .map(xy)
          .filter(([a, b]) => (a - x) * dy === (b - y) * dx)
          .sort(([a, b], [c, d]) => a - c || b - d);
        if (cells.length < 5) return null;
        const [a, b] = cells[0],
          [c, d] = cells[cells.length - 1];
        const length = Math.hypot(c - a, d - b);
        return (
          <rect
            key={key(dx, dy)}
            x={a + 0.06}
            y={b + 0.06}
            width={length + 0.88}
            height=".88"
            rx=".44"
            transform={`rotate(${(Math.atan2(d - b, c - a) * 180) / Math.PI} ${a + 0.5} ${b + 0.5})`}
          />
        );
      })}
    </svg>
  );
}
