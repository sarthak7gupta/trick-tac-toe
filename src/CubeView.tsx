import { Layers, RotateCcw, RotateCw } from "lucide-react";
import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { State } from "./engine";
import "./cube.css";

const labels = {
  en: ["Cube view", "Rotate left", "Rotate right", "Spread layers"],
  es: [
    "Vista del cubo",
    "Girar a la izquierda",
    "Girar a la derecha",
    "Separar capas",
  ],
  fr: [
    "Vue du cube",
    "Tourner à gauche",
    "Tourner à droite",
    "Espacer les niveaux",
  ],
};

export function CubeView({
  children,
  state,
  lang,
}: {
  children: ReactNode;
  state: State;
  lang: "en" | "es" | "fr";
}) {
  const [turns, rotate] = useState(0);
  const [spread, setSpread] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const stroke = useRef<SVGPolylineElement>(null);
  const [view, left, right, expand] = labels[lang];
  const line = state.line;

  // Track transformed centers during camera transitions without polling an idle board.
  useLayoutEffect(() => {
    const root = stage.current;
    const path = stroke.current;
    if (!root || !path) return;
    const cells = line.map((p) =>
      root.querySelector<HTMLElement>(`.pf-cell[data-pos="${p}"]`),
    );
    const plane = root.querySelector(".pf-mini");
    let frame = 0;
    const measure = () => {
      const bounds = root.getBoundingClientRect();
      const points = cells.map((cell) => {
        const rect = cell!.getBoundingClientRect();
        return `${rect.left + rect.width / 2 - bounds.left},${rect.top + rect.height / 2 - bounds.top}`;
      });
      path.setAttribute("points", points.join(" "));
      cancelAnimationFrame(frame);
      if (plane?.getAnimations().some((a) => a.playState === "running"))
        frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    plane?.addEventListener("transitionrun", measure);
    plane?.addEventListener("transitionend", measure);
    plane?.addEventListener("transitioncancel", measure);
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      plane?.removeEventListener("transitionrun", measure);
      plane?.removeEventListener("transitionend", measure);
      plane?.removeEventListener("transitioncancel", measure);
    };
  });

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType !== "mouse" ||
      event.buttons ||
      state.winner ||
      !matchMedia("(prefers-reduced-motion: no-preference)").matches
    )
      return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty(
      "--cube-yaw",
      `${((event.clientX - rect.left) / rect.width) * 4 - 2}deg`,
    );
    el.style.setProperty(
      "--cube-pitch",
      `${((event.clientY - rect.top) / rect.height) * 3 - 1.5}deg`,
    );
  }

  return (
    <>
      <div className="cube-controls" role="group" aria-label={view}>
        <button
          type="button"
          aria-label={left}
          title={left}
          onClick={() => rotate((n) => n - 1)}
        >
          <RotateCcw size={18} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={right}
          title={right}
          onClick={() => rotate((n) => n + 1)}
        >
          <RotateCw size={18} aria-hidden />
        </button>
        <button
          type="button"
          aria-pressed={spread}
          onClick={() => setSpread((s) => !s)}
        >
          <Layers size={18} aria-hidden />
          {expand}
        </button>
      </div>
      <div
        className="cube-stage"
        ref={stage}
        data-spread={spread || undefined}
        style={{ "--cube-angle": `${turns * 90 - 18}deg` } as CSSProperties}
        onPointerMove={tilt}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty("--cube-yaw");
          e.currentTarget.style.removeProperty("--cube-pitch");
        }}
      >
        {children}
        {line.length > 0 && (
          <svg className="cube-win" aria-hidden="true">
            <polyline key={line.join("-")} ref={stroke} pathLength="1" />
          </svg>
        )}
      </div>
    </>
  );
}
