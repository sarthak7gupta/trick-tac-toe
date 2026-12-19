import { FlaskConical } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ArcadeGame } from "../arcade";

const options = {
  size: [3, 4, 5, 6, 7],
  goal: [3, 4, 5, 6, 7],
  players: [2, 3, 4],
  timer: [0, 5, 10, 20, 30],
  wrap: [0, 1],
  gravity: [0, 1],
  fade: [0, 1],
  rocks: [0, 1],
  portals: [0, 1],
  bombs: [0, 1],
  storm: [0, 1],
};
type Rules = Record<keyof typeof options, number>;
const keys = Object.keys(options) as (keyof Rules)[];
export const example: Rules = {
  size: 5,
  goal: 4,
  players: 2,
  timer: 0,
  wrap: 0,
  gravity: 1,
  fade: 1,
  rocks: 0,
  portals: 1,
  bombs: 1,
  storm: 0,
};
export function labHash(r: Rules) {
  return `#lab=1.${keys.map((k) => r[k]).join(".")}`;
}
function compatible(r: Rules) {
  return (
    r.goal <= r.size && r.players * (r.goal - 1) + 1 <= r.size ** 2 - r.rocks
  );
}
export function readLab(hash: string) {
  if (hash.length > 50 || !hash.startsWith("#lab=1.")) return null;
  const values = hash.slice(7).split(".").map(Number);
  if (
    values.length !== keys.length ||
    keys.some((k, i) => !options[k].includes(values[i]))
  )
    return null;
  const rules = Object.fromEntries(keys.map((k, i) => [k, values[i]])) as Rules;
  return compatible(rules) && labHash(rules) === hash ? rules : null;
}
const marks = ["X", "O", "△", "□"];
export function setup(r: Rules, now: number) {
  const board = Array<number>(r.size ** 2).fill(0);
  if (r.rocks) board[Math.floor(board.length / 2)] = -1;
  return {
    board,
    order: [] as number[],
    spent: [] as number[],
    turn: 1,
    count: 0,
    line: [] as number[],
    result: 0,
    deadline: now + r.timer * 1000,
    event: -1,
  };
}
type Lab = ReturnType<typeof setup>;
function gates(n: number) {
  return [n * n - n, n * n - 1];
}
export function landing(r: Rules, s: Lab, i: number) {
  const n = r.size;
  if (!Number.isInteger(i) || i < 0 || i >= n * n) return -1;
  if (r.gravity) {
    i = n * n - n + (i % n);
    while (i >= 0 && s.board[i]) i -= n;
  }
  if (i < 0 || s.board[i]) return -1;
  const [a, b] = gates(n);
  if (r.portals && !s.board[a] && !s.board[b]) {
    if (i === a) return b;
    if (i === b) return a;
  }
  return i;
}
function winning(r: Rules, board: number[], actor: number) {
  const n = r.size;
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== actor) continue;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
    ]) {
      const line: number[] = [];
      for (let k = 0; k < r.goal; k++) {
        const x = (i % n) + k * dx;
        if (!r.wrap && (x < 0 || x >= n)) break;
        const j = (Math.floor(i / n) + k * dy) * n + ((x + n) % n);
        if (board[j] !== actor) break;
        line.push(j);
      }
      if (line.length === r.goal) return line;
    }
  }
  return [];
}
export function step(
  r: Rules,
  s: Lab,
  target: number | null,
  bomb: boolean,
  now: number,
  random = Math.random,
): Lab {
  if (s.result) return s;
  const { turn } = s;
  const board = s.board.slice(),
    spent = s.spent.slice();
  let order = s.order.slice();
  const erase = (i: number) => {
    board[i] = 0;
    order = order.filter((j) => j !== i);
  };
  if (r.timer && now >= s.deadline) target = null;
  else if (target === null) return s;
  if (target !== null) {
    if (bomb) {
      if (!r.bombs || spent.includes(turn) || !(board[target] > 0)) return s;
      erase(target);
      spent.push(turn);
    } else {
      const i = landing(r, s, target);
      if (i < 0) return s;
      board[i] = turn;
      order.push(i);
      const own = order.filter((j) => board[j] === turn);
      if (r.fade && own.length > r.goal) erase(own[0]);
    }
  }
  const count = s.count + 1;
  const line = winning(r, board, turn);
  const result = line.length
    ? turn
    : !board.includes(0) || count >= r.size ** 2 * 4
      ? -1
      : 0;
  let event = -1;
  if (!result && r.storm && count % 5 === 0 && order.length) {
    event = order[Math.floor(random() * order.length)];
    erase(event);
  }
  return {
    board,
    order,
    spent,
    turn: (turn % r.players) + 1,
    count,
    line,
    result,
    deadline: now + r.timer * 1000,
    event,
  };
}
export default {
  name: ["Laboratory", "Laboratorio", "Laboratoire"],
  rule: [
    "Mix rules, share a recipe and race to make a line. A full board or four turns per square in total is a draw.",
    "Combina reglas, comparte la receta y forma una línea. Empate al llenar el tablero o alcanzar cuatro turnos por casilla en total.",
    "Combinez des règles, partagez la recette et formez une ligne. Nul si la grille est pleine ou après quatre tours par case au total.",
  ],
  players: 2,
  minutes: 5,
  group: "adventure",
  icon: FlaskConical,
  Play({ c, finish }) {
    const t = (en: string, es: string, fr: string) => ({ en, es, fr })[c.lang];
    const [r, setRules] = useState(() => readLab(location.hash) ?? example);
    const [s, setGame] = useState<Lab>();
    const [bomb, setBomb] = useState(false);
    const [now, setNow] = useState(Date.now);
    const [shared, setShared] = useState("");
    const deadline = s?.deadline;
    const result = s?.result;
    useEffect(() => {
      if (!deadline || !r.timer || result) return;
      const id = window.setInterval(() => {
        const time = Date.now();
        setNow(time);
        if (time >= deadline) {
          setBomb(false);
          setGame((prev) => prev && step(r, prev, null, false, time));
        }
      }, 150);
      return () => window.clearInterval(id);
    }, [deadline, result, r]);
    const reported = useRef(false);
    useEffect(() => {
      if (result && !reported.current) {
        reported.current = true;
        finish();
      }
    }, [result, finish]);
    const labels = {
      size: t("Side", "Lado", "Côté"),
      goal: t("In a row", "En línea", "À aligner"),
      players: t("Players", "Jugadores", "Joueurs"),
      timer: t("Seconds per turn", "Segundos por turno", "Secondes par tour"),
      wrap: t(
        "Join left and right edges",
        "Unir lados izquierdo y derecho",
        "Relier les bords gauche et droit",
      ),
      gravity: t(
        "Fill columns from below",
        "Llenar columnas desde abajo",
        "Remplir par le bas",
      ),
      fade: t(
        `Keep only your last ${r.goal} marks`,
        `Conservar tus últimas ${r.goal} marcas`,
        `Garder vos ${r.goal} derniers signes`,
      ),
      rocks: t(
        "Block a central square",
        "Bloquear una casilla central",
        "Bloquer une case centrale",
      ),
      portals: t(
        "Swap bottom corners when both are empty",
        "Intercambiar esquinas inferiores vacías",
        "Échanger les coins du bas si tous deux vides",
      ),
      bombs: t(
        "One bomb each to erase a mark instead of placing",
        "Una bomba por persona para borrar en vez de colocar",
        "Une bombe par personne pour effacer au lieu de poser",
      ),
      storm: t(
        "Erase a random mark every fifth turn",
        "Borrar una marca al azar cada cinco turnos",
        "Effacer un signe au hasard tous les cinq tours",
      ),
    };
    const off = t("Off", "No", "Non");
    return (
      <div style={{ maxWidth: 490, margin: "auto", display: "grid", gap: 12 }}>
        {!s ? (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                gap: 10,
              }}
            >
              {keys.slice(0, 4).map((k) => (
                <label key={k}>
                  {labels[k]}
                  <select
                    style={{
                      display: "block",
                      width: "100%",
                      padding: 8,
                      border: "1px solid var(--border)",
                      borderRadius: 10,
                      background: "var(--card)",
                    }}
                    value={r[k]}
                    onChange={(e) => {
                      const next = { ...r, [k]: Number(e.target.value) };
                      next.goal = Math.min(next.goal, next.size);
                      if (!compatible(next)) next.players = 3;
                      setRules(next);
                      setShared("");
                    }}
                  >
                    {options[k]
                      .filter(
                        (v) => k === "size" || compatible({ ...r, [k]: v }),
                      )
                      .map((v) => (
                        <option key={v} value={v}>
                          {v || off}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
            </div>
            {keys.slice(4).map((k) => (
              <label
                key={k}
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  minHeight: 36,
                  cursor: "pointer",
                }}
              >
                <input
                  style={{
                    width: 20,
                    height: 20,
                    flexShrink: 0,
                    accentColor: "var(--x)",
                  }}
                  type="checkbox"
                  disabled={!compatible({ ...r, [k]: 1 - r[k] })}
                  checked={!!r[k]}
                  onChange={() => {
                    setRules({ ...r, [k]: 1 - r[k] });
                    setShared("");
                  }}
                />
                {labels[k]}
              </label>
            ))}
            <button
              type="button"
              className="primary"
              onClick={() => {
                const time = Date.now();
                setNow(time);
                setGame(setup(r, time));
              }}
            >
              {c.t("start")}
            </button>
            <button
              type="button"
              className="plain"
              onClick={async () => {
                const url = new URL(location.href);
                url.hash = labHash(r);
                try {
                  await navigator.clipboard.writeText(url.href);
                  setShared(c.t("copied"));
                } catch {
                  setShared(url.href);
                }
              }}
            >
              {t(
                "Copy rules link",
                "Copiar enlace de reglas",
                "Copier le lien des règles",
              )}
            </button>
            {shared && (
              <output style={{ overflowWrap: "anywhere", userSelect: "all" }}>
                {shared}
              </output>
            )}
          </>
        ) : (
          <>
            <strong aria-live="polite">
              {s.result === -1
                ? c.t("draw")
                : s.result
                  ? `${c.t("winner")} · ${marks[s.result - 1]}`
                  : `${c.t("turn")} · ${marks[s.turn - 1]}`}
              　 {labels.goal} · {r.goal}
            </strong>
            {!!r.timer && !s.result && (
              <span>
                {Math.max(0, Math.ceil((s.deadline - now) / 1000))} s ·{" "}
                {t(
                  "Timeout skips your turn",
                  "Sin tiempo pierdes el turno",
                  "Temps écoulé, tour passé",
                )}
              </span>
            )}
            {!!r.bombs && !s.result && (
              <button
                type="button"
                className="plain"
                aria-pressed={bomb}
                disabled={!s.order.length || s.spent.includes(s.turn)}
                onClick={() => setBomb(!bomb)}
              >
                {bomb
                  ? t(
                      "Cancel · select a mark to erase",
                      "Cancelar · elige marca para borrar",
                      "Annuler · choisissez un signe à effacer",
                    )
                  : t("Bomb", "Bomba", "Bombe")}{" "}
                · {s.spent.includes(s.turn) ? 0 : 1}
              </button>
            )}
            <div className="pf-root">
              <div
                className="pf-board"
                style={{
                  gridTemplateColumns: `repeat(${r.size},minmax(0,1fr))`,
                }}
              >
                {s.board.map((v, i) => {
                  const gate = r.portals && gates(r.size).includes(i);
                  const target = bomb ? i : landing(r, s, i);
                  const mark =
                    v === -1
                      ? "■"
                      : v
                        ? marks[v - 1]
                        : gate
                          ? "↔"
                          : s.event === i
                            ? "·"
                            : "";
                  return (
                    <button
                      type="button"
                      key={i}
                      className="pf-cell"
                      aria-label={`${Math.floor(i / r.size) + 1}, ${(i % r.size) + 1} ${mark} ${target >= 0 && target !== i ? `→ ${Math.floor(target / r.size) + 1}, ${(target % r.size) + 1}` : ""}`}
                      disabled={!!s.result || (bomb ? v <= 0 : target < 0)}
                      style={{
                        opacity: 1,
                        fontSize: `clamp(21px,${50 / r.size}vw,48px)`,
                        color: s.line.includes(i)
                          ? "#203437"
                          : v === 1
                            ? "var(--x)"
                            : v === 2
                              ? "var(--o)"
                              : "var(--ink)",
                        ...(s.line.includes(i)
                          ? { background: "var(--accent)" }
                          : gate
                            ? { border: "2px dashed var(--o)" }
                            : s.event === i
                              ? { border: "2px dotted var(--x)" }
                              : {}),
                      }}
                      onClick={() => {
                        setGame(step(r, s, i, bomb, Date.now()));
                        setBomb(false);
                      }}
                    >
                      {mark}
                    </button>
                  );
                })}
              </div>
            </div>
            <small>
              {keys
                .slice(4)
                .filter((k) => r[k])
                .map((k) => labels[k])
                .join(" · ")}
            </small>
          </>
        )}
      </div>
    );
  },
} satisfies ArcadeGame;
