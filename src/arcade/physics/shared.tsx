import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Copy } from "../../copy";
import type { Side } from "./rules";
import "./style.css";
export type Props = { c: Copy; finish: () => void };
export type Result = Side | "draw" | null;
export const local = (c: Copy) => (en: string, es: string, fr: string) =>
  ({ en, es, fr })[c.lang];
export function useClock(active: boolean) {
  const [time, set] = useState(0);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    function tick(t: number) {
      set(t);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active]);
  return time;
}
export function Field({
  c,
  finish,
  side,
  result,
  children,
  info,
}: Props & {
  side: Side;
  result: Result;
  children: ReactNode;
  info: ReactNode;
}) {
  const done = useRef(false);
  useEffect(() => {
    if (result && !done.current) {
      done.current = true;
      finish();
    }
  }, [result, finish]);
  return (
    <div className="kinetic">
      <div className="kin-status" role="status">
        <strong>
          {result === "draw"
            ? c.t("draw")
            : result
              ? `${result} ${local(c)("wins!", "¡gana!", "gagne !")}`
              : `${c.t("turn")} · ${side}`}
        </strong>
        {info}
      </div>
      {children}
    </div>
  );
}
export const color = (side: Side) => (side === "X" ? "var(--x)" : "var(--o)");
