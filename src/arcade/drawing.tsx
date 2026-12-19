import { Pencil } from "lucide-react";
import { type PointerEvent, useState } from "react";
import type { ArcadeGame } from "../arcade";
import { type Point, recognize } from "./social/ink";
import { blank, outcome, place, turn } from "./social/rules";
import { Frame, Grid, local, type Props, Timer, useClock } from "./social/ui";

function point(e: PointerEvent<SVGSVGElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  return {
    x: (100 * (e.clientX - r.left)) / r.width,
    y: (100 * (e.clientY - r.top)) / r.height,
  };
}
function Play({ c, finish }: Props) {
  const [b, set] = useState(() => blank());
  const [end, start] = useState(0);
  const [target, select] = useState(-1);
  const [paths, draw] = useState<Point[][]>([]);
  const [bad, warn] = useState(false);
  const win = outcome(b),
    ms = useClock(win ? 0 : end),
    m = turn(b),
    t = local(c);
  const expired = end && !win && !ms;
  const result = win || (expired ? (m === "X" ? "O" : "X") : "");
  function check(next: Point[][]) {
    if (Date.now() >= end) return;
    if (recognize(next) === m) {
      const board = place(b, target);
      set(board);
      select(-1);
      draw([]);
      warn(false);
      start(0);
    } else {
      warn(true);
      draw([]);
    }
  }
  function append(p: Point) {
    return [...paths.slice(0, -1), [...(paths[paths.length - 1] ?? []), p]];
  }
  return (
    <Frame
      c={c}
      finish={finish}
      result={result}
      status={
        target < 0
          ? `${c.t("turn")} · ${m}`
          : `${t("Draw", "Dibuja", "Tracez")} ${m} · #${target + 1}`
      }
    >
      {expired ? (
        <span>{c.t("timeExpired")}</span>
      ) : (
        !!end && !win && <Timer ms={ms} max={12000} />
      )}
      {target < 0 || result ? (
        <Grid
          b={b}
          choose={
            result
              ? undefined
              : (i) => {
                  select(i);
                  start(Date.now() + 12000);
                }
          }
        />
      ) : (
        <>
          <svg
            className="soc-pad"
            viewBox="0 0 100 100"
            role="img"
            aria-label={m}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              warn(false);
              draw([...paths, [point(e)]]);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                draw(append(point(e)));
            }}
            onPointerCancel={() => draw([])}
            onPointerUp={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const next = append(point(e));
              if (m === "O" || next.length >= 2) check(next);
              else draw(next);
            }}
          >
            <title>{m}</title>
            {paths.map((s, i) => (
              <polyline
                key={i}
                points={s.map((p) => `${p.x},${p.y}`).join(" ")}
                stroke={m === "X" ? "var(--x)" : "var(--o)"}
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </svg>
          {bad && (
            <span role="alert">
              {t("Try again", "Inténtalo de nuevo", "Réessayez")}
            </span>
          )}
          <button onClick={() => draw([])}>
            {t("Clear", "Borrar", "Effacer")}
          </button>
          <details>
            <summary>
              {t("Trace with keys", "Trazar con teclas", "Tracer au clavier")}
            </summary>
            <div className="soc-trace">
              {Array.from({ length: 9 }, (_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    const p = {
                      x: 15 + (i % 3) * 35,
                      y: 15 + Math.floor(i / 3) * 35,
                    };
                    draw(paths.length ? append(p) : [[p]]);
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="soc-actions">
              <button onClick={() => draw([...paths, []])}>
                {t("Lift pen", "Levantar lápiz", "Lever le crayon")}
              </button>
              <button onClick={() => check(paths)}>{c.t("confirm")}</button>
            </div>
          </details>
        </>
      )}
    </Frame>
  );
}
export default {
  name: ["Drawing Mode", "Modo dibujo", "Mode dessin"],
  rule: [
    "Pick a square, then draw a large X in two diagonal strokes or O in one loop. You have 12 seconds to get it right or lose. Align three.",
    "Elige casilla y dibuja una X grande en dos diagonales o una O de un trazo. Tienes 12 segundos para acertar o pierdes. Alinea tres.",
    "Choisissez une case et tracez un grand X en deux diagonales ou un O en une boucle. Réussissez en 12 secondes ou perdez. Alignez trois.",
  ],
  players: 2,
  minutes: 5,
  group: "social",
  icon: Pencil,
  Play,
} satisfies ArcadeGame;
