import { type ReactNode, useState } from "react";
import type { Copy } from "../../copy";
import type { Board, Result, Side } from "./core";
import "./style.css";
export const tr = (c: Copy, en: string, es: string, fr: string) =>
  ({ en, es, fr })[c.lang];
export function useMatch<T extends { result: Result }>(
  initial: T,
  finish: () => void,
) {
  const [state, set] = useState(initial);
  function play(next: T) {
    if (state.result) return;
    set(next);
    if (next.result) finish();
  }
  return [state, play] as const;
}
export function Frame({
  c,
  turn,
  result,
  children,
  note,
}: {
  c: Copy;
  turn: Side;
  result: Result;
  children: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="rv">
      <div className="rv-status" role="status">
        <strong data-side={result || turn}>
          {result === "draw"
            ? c.t("draw")
            : result
              ? tr(
                  c,
                  `${result} wins!`,
                  `¡Gana ${result}!`,
                  `${result} gagne !`,
                )
              : `${c.t("turn")} · ${turn}`}
        </strong>
        {note && <div>{note}</div>}
      </div>
      {children}
    </div>
  );
}
export function Grid({
  board,
  click,
  label = "",
  cols = 3,
  tag,
  active,
  glow,
  offset = 0,
}: {
  board: Board;
  click?: (i: number) => void;
  label?: string;
  cols?: number;
  tag?: (i: number) => string;
  active?: (i: number) => boolean;
  glow?: (i: number) => boolean;
  offset?: number;
}) {
  return (
    <div className="rv-pane">
      {label && <div className="rv-label">{label}</div>}
      <div
        className="rv-grid"
        style={{ gridTemplateColumns: `repeat(${cols},1fr)` }}
      >
        {board.map((v, k) => {
          const i = k + offset;
          const hint = tag?.(i);
          return (
            <button
              key={i}
              type="button"
              aria-label={[label, k + 1, v, hint].filter(Boolean).join(" · ")}
              data-side={v}
              data-lit={glow?.(i)}
              disabled={!click || !(active ? active(i) : !v)}
              onClick={() => click?.(i)}
            >
              {v}
              {hint && <small>{hint}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
