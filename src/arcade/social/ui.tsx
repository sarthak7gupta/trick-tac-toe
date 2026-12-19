import { type ReactNode, useEffect, useRef, useState } from "react";
import type { ArcadeProps } from "../../arcade";
import type { Copy } from "../../copy";
import { outcome, run } from "./rules";
import "./social.css";
export type Props = ArcadeProps;
export const local = (c: Copy) => (en: string, es: string, fr: string) =>
  ({ en, es, fr })[c.lang];
export const seat = (c: Copy, n: number) => `${c.t("player")} ${n + 1}`;
export function Frame({
  c,
  finish,
  result,
  status,
  children,
}: Omit<Props, "home"> & {
  result: string;
  status: ReactNode;
  children: ReactNode;
}) {
  const sent = useRef(false);
  useEffect(() => {
    if (result && !sent.current) {
      sent.current = true;
      finish();
    }
  }, [result, finish]);
  return (
    <section className="soc">
      <div className="soc-title" role="status">
        {result === "draw"
          ? c.t("draw")
          : result
            ? local(c)(
                `${result} wins!`,
                `¡Gana ${result}!`,
                `${result} gagne !`,
              )
            : status}
      </div>
      {children}
    </section>
  );
}
export function Grid({
  b,
  choose,
  lit = outcome(b) ? run(b, outcome(b)) : [],
  mask = false,
}: {
  b: string[];
  choose?: (i: number) => void;
  lit?: number[];
  mask?: boolean;
}) {
  return (
    <div
      className="soc-grid"
      style={{ gridTemplateColumns: `repeat(${Math.sqrt(b.length)},1fr)` }}
    >
      {b.map((v, i) => {
        const mark = mask ? "" : v;
        const props = {
          "data-mark": mark,
          "data-lit": lit.includes(i),
          className: "soc-cell",
          "aria-label": [i + 1, mark].join(" "),
        };
        return choose ? (
          <button
            key={i}
            {...props}
            disabled={!!mark}
            onClick={() => choose(i)}
          >
            {mark || i + 1}
          </button>
        ) : (
          <span key={i} {...props}>
            {mark || i + 1}
          </span>
        );
      })}
    </div>
  );
}
export function useClock(end: number) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => {
      const tick = Date.now();
      set(tick);
      if (tick >= end) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [end]);
  return Math.max(0, end - Math.max(now, Date.now()));
}
export function Timer({ ms, max }: { ms: number; max: number }) {
  return (
    <div className="soc-time">
      <meter aria-label="s" value={ms} max={max} />
      {(ms / 1000).toFixed(1)} s
    </div>
  );
}
