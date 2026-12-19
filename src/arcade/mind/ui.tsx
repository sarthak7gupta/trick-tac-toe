import { Eye, ShieldCheck } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Copy } from "../../copy";
import { coord, mark } from "./rules";
import "./mind.css";
export const tr = (c: Copy) => (en: string, es: string, fr: string) =>
  c.lang === "es" ? es : c.lang === "fr" ? fr : en;
export function useFinish(done: boolean, finish: () => void) {
  const sent = useRef(false);
  useEffect(() => {
    if (done && !sent.current) {
      sent.current = true;
      finish();
    }
  }, [done, finish]);
}
export function Round({
  c,
  outcome,
  children,
}: {
  c: Copy;
  outcome: number | null;
  children: ReactNode;
}) {
  const t = tr(c);
  return (
    <div className="mind">
      {outcome !== null && (
        <strong role="status">
          {outcome === 0
            ? c.t("draw")
            : t(
                `${mark(outcome)} wins!`,
                `¡Gana ${mark(outcome)}!`,
                `${mark(outcome)} gagne !`,
              )}
        </strong>
      )}
      {children}
    </div>
  );
}
export function Private({
  c,
  who,
  children,
}: {
  c: Copy;
  who: string;
  children: ReactNode;
}) {
  const [open, set] = useState(false);
  const t = tr(c);
  return open ? (
    children
  ) : (
    <div className="mind-gate">
      <ShieldCheck size={36} />
      <strong role="status">
        {t("Pass to", "Pasa a", "Passez à")} {who}
      </strong>
      {t(
        "Only this player should look.",
        "Solo debe mirar este jugador.",
        "Seul ce joueur doit regarder.",
      )}
      <button onClick={() => set(true)}>
        <Eye size={18} />
        {t("I’m ready", "Listo", "Je suis prêt")}
      </button>
    </div>
  );
}
export function Grid({
  board,
  play,
  allow,
  highlight = [],
  cover = false,
}: {
  board: number[];
  play?: (i: number) => void;
  allow?: (i: number) => boolean;
  highlight?: number[];
  cover?: boolean;
}) {
  return (
    <div className="mind-grid">
      {board.map((v, i) => {
        const symbol = cover ? "?" : mark(v);
        return (
          <button
            key={i}
            type="button"
            data-token={cover ? 0 : v}
            data-lit={highlight.includes(i) || undefined}
            aria-label={`${coord(i)} ${symbol}`}
            disabled={!play || !(allow ? allow(i) : v === 0)}
            onClick={() => play?.(i)}
          >
            <small>{coord(i)}</small>
            {symbol}
          </button>
        );
      })}
    </div>
  );
}
