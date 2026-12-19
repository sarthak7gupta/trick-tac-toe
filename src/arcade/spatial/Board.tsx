import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { ArcadeProps } from "../../arcade";
import { type Board, move, type Point, type State, start } from "./rules";
import "./Board.css";
type Props = ArcadeProps & {
  board: Board;
  layout: (
    s: State,
    angle: number,
  ) => { points: (Point | null)[]; art: ReactNode };
  radius?: number;
  views?: number;
  inspect?: boolean;
  closed?: boolean;
  center?: (line: number[]) => number;
};
export function Tracks({
  points,
  lines,
}: {
  points: (Point | null)[];
  lines: number[][];
}) {
  return (
    <g stroke="var(--track)" strokeWidth={2.5} fill="none">
      {lines.map(
        (line, i) =>
          line.every((j) => points[j]) && (
            <polyline key={i} points={line.map((j) => points[j]).join(" ")} />
          ),
      )}
    </g>
  );
}
export function BoardView({
  board,
  c,
  finish,
  layout,
  radius = 19,
  views = 0,
  inspect = false,
  closed = false,
  center,
}: Props) {
  const [s, set] = useState(() => start(board));
  const [angle, rotate] = useState(0);
  const [target, select] = useState(0);
  const t = (en: string, es: string, fr: string) => ({ en, es, fr })[c.lang];
  const { points, art } = layout(s, angle);
  const targets = board.targets(s.phase);
  const path = s.line ?? (inspect ? targets[target] : undefined);
  const mark = s.winner ?? s.turn;
  function play(i: number) {
    const next = move(board, s, i);
    if (next === s) return;
    set(next);
    if (next.line && center) rotate(center(next.line));
    if (next.winner) finish();
  }
  function step(
    label: string,
    value: number,
    n: number,
    change: (j: number) => void,
  ) {
    return (
      <div className="spatial-tools">
        <button
          type="button"
          aria-label={`${label} −`}
          onClick={() => change((value + n - 1) % n)}
        >
          <ChevronLeft />
        </button>
        <span>
          {label} {value + 1} / {n}
        </span>
        <button
          type="button"
          aria-label={`${label} +`}
          onClick={() => change((value + 1) % n)}
        >
          <ChevronRight />
        </button>
      </div>
    );
  }
  return (
    <div className="spatial-board">
      <div className="spatial-status" role="status">
        {mark === "draw" ? (
          c.t("draw")
        ) : (
          <>
            {c.t(s.winner ? "winner" : "turn")}{" "}
            <strong style={{ color: mark === "X" ? "var(--x)" : "var(--o)" }}>
              {mark}
            </strong>
          </>
        )}
      </div>
      <div className="spatial-map">
        <svg viewBox="0 0 400 400" aria-hidden="true">
          {art}
          {path?.every((j) => points[j]) && (
            <polyline
              points={(closed ? [...path, path[0]] : path)
                .map((j) => points[j])
                .join(" ")}
              stroke="var(--accent)"
              strokeWidth={10}
              strokeLinejoin="round"
              fill="none"
            />
          )}
          {points.map((p, i) => {
            if (!p) return null;
            const m = s.cells[i];
            return (
              <g key={i} transform={`translate(${p})`}>
                {path?.includes(i) && (
                  <circle r={radius + 4} fill="var(--accent)" />
                )}
                <circle
                  r={radius}
                  fill={s.last === i ? "var(--wash)" : "var(--card)"}
                  stroke={s.last === i ? "var(--ink)" : "var(--track)"}
                  strokeWidth={s.last === i ? 3 : 2}
                />
                {m ? (
                  <g
                    transform={`scale(${radius / 19})`}
                    fill="none"
                    strokeWidth={5}
                    strokeLinecap="round"
                  >
                    {m === "X" ? (
                      <path d="M-8 -8L8 8M-8 8L8 -8" stroke="var(--x)" />
                    ) : (
                      <circle r="10" stroke="var(--o)" />
                    )}
                  </g>
                ) : (
                  <text
                    y="5"
                    fontSize={14}
                    fontWeight={800}
                    textAnchor="middle"
                    fill="var(--muted)"
                  >
                    {i + 1}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {points.map(
          (p, i) =>
            p && (
              <button
                type="button"
                key={i}
                style={{
                  left: `${p[0] / 4}%`,
                  top: `${p[1] / 4}%`,
                  width: `${(radius + 3) / 2}%`,
                }}
                aria-label={`${t("Cell", "Casilla", "Case")} ${i + 1} · ${s.cells[i] ?? t("empty", "vacía", "vide")}${path?.includes(i) ? " ★" : ""}`}
                disabled={!!s.winner || !!s.cells[i]}
                onClick={() => play(i)}
              />
            ),
        )}
      </div>
      {views > 0 && step(t("Rotate", "Girar", "Tourner"), angle, views, rotate)}
      {inspect &&
        !s.winner &&
        step(t("Target", "Objetivo", "Cible"), target, targets.length, select)}
      {path && (
        <div aria-live="polite">{path.map((i) => i + 1).join(" · ")}</div>
      )}
    </div>
  );
}
