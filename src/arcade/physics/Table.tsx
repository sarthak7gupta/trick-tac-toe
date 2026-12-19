import { type PointerEvent, useEffect, useRef, useState } from "react";
import {
  clamp,
  control,
  type Disc,
  type Point,
  pegs,
  pinShot,
  shoot,
} from "./flight";
import { actor, cells, outcome } from "./rules";
import { color, Field, local, type Props } from "./shared";

function point(e: PointerEvent<SVGSVGElement>) {
  const svg = e.currentTarget;
  const p = svg.createSVGPoint();
  p.x = e.clientX;
  p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM()!.inverse());
}
export function Table({
  mode,
  c,
  finish,
}: Props & { mode: "flick" | "slingshot" | "pinball" }) {
  const pin = mode === "pinball",
    sling = mode === "slingshot";
  const [board, set] = useState<Disc[]>([]);
  const [turn, next] = useState(0);
  const [frames, launch] = useState<Disc[][] | null>(null);
  const [frame, show] = useState(0);
  const [start, place] = useState(150);
  const [angle, aim] = useState(0);
  const [power, charge] = useState(pin ? 60 : sling ? 38 : 44);
  const [drag, hold] = useState<Point | null>(null);
  const pointer = useRef<number | null>(null);
  const side = actor(turn),
    l = local(c);
  const owners = control(board),
    result = outcome(owners, turn >= 18),
    locked = !!result || !!frames;
  const visible = frames?.[frame] ?? board;
  const offset = pin ? 210 : 0,
    scale = pin ? 0.54 : 1;
  const sy = pin ? 18 : 340;
  const radians = (angle * Math.PI) / 180,
    dx = Math.sin(radians),
    dy = -Math.cos(radians);
  const pull = drag && sling ? power * 0.84 : 0;
  const bx = start - dx * pull,
    by = sy - dy * pull;
  useEffect(() => {
    if (!frames) return;
    const startTime = performance.now();
    let raf = 0;
    function step(t: number) {
      if (!frames) return;
      const i = Math.floor(Math.max(0, t - startTime) / (pin ? 7 : 5));
      if (i >= frames.length) {
        set(frames[frames.length - 1]);
        next((n) => n + 1);
        launch(null);
        show(0);
      } else {
        show(i);
        raf = requestAnimationFrame(step);
      }
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [frames, pin]);
  function fire(a = angle, p = power) {
    if (locked) return;
    launch(
      pin
        ? pinShot(board, turn, start, a, p)
        : shoot(board, turn, start, a, p, sling),
    );
  }
  function gesture(e: PointerEvent<SVGSVGElement>, release: boolean) {
    if (!drag || pointer.current !== e.pointerId) return;
    const dest = point(e),
      sign = sling || pin ? -1 : 1;
    const x = (dest.x - drag.x) * sign,
      y = (drag.y - dest.y) * sign;
    if (release) {
      hold(null);
      pointer.current = null;
    }
    if (y < 6) return;
    const a = clamp(Math.round((Math.atan2(x, y) * 180) / Math.PI), -58, 58);
    const p = clamp(
      Math.round(Math.hypot(x, y) / (sling ? 0.84 : 1.8)),
      14,
      100,
    );
    aim(a);
    charge(p);
    if (release) fire(a, p);
  }
  const dials = [
    {
      label: l("Position", "Posición", "Position"),
      min: 18,
      max: 282,
      value: start,
      change: place,
    },
    {
      label: l("Angle", "Ángulo", "Angle"),
      min: -58,
      max: 58,
      value: angle,
      change: aim,
    },
    {
      label: l("Power", "Potencia", "Force"),
      min: 14,
      max: 100,
      value: power,
      change: charge,
    },
  ];
  const tip = sling
    ? l(
        "Pull down and release",
        "Tira hacia abajo y suelta",
        "Tirez vers le bas et relâchez",
      )
    : pin
      ? l("Swipe down to launch", "Desliza hacia abajo", "Glissez vers le bas")
      : l("Flick upwards", "Desliza hacia arriba", "Glissez vers le haut");
  return (
    <Field
      {...{ c, finish, side, result }}
      info={
        <span>
          {turn} / {pin ? 9 : 18}
        </span>
      }
    >
      <div className="kin-surface">
        <svg
          className="kin-table"
          viewBox={`0 0 300 ${sling ? 450 : 374}`}
          onPointerDown={(e) => {
            if (locked || pointer.current !== null || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = e.pointerId;
            const origin = point(e);
            place(clamp(Math.round(origin.x), 18, 282));
            hold(origin);
          }}
          onPointerMove={(e) => gesture(e, false)}
          onPointerUp={(e) => gesture(e, true)}
          onLostPointerCapture={(e) => {
            if (pointer.current === e.pointerId) {
              pointer.current = null;
              hold(null);
            }
          }}
        >
          <title>{tip}</title>
          {cells.map((i) => {
            const owner = owners.find((t) => t.cell === i)?.side;
            const x = (i % 3) * 100,
              y = offset + Math.floor(i / 3) * 100 * scale;
            return (
              <g key={i}>
                <rect
                  x={x + 2}
                  y={y + 2}
                  width={96}
                  height={100 * scale - 4}
                  rx={10}
                  fill="var(--card)"
                />
                {owner && !frames && (
                  <rect
                    x={x + 3}
                    y={y + 3}
                    width={94}
                    height={100 * scale - 6}
                    rx={10}
                    fill={color(owner)}
                    fillOpacity=".12"
                    stroke={color(owner)}
                    strokeWidth="2"
                  />
                )}
                <circle
                  cx={x + 50}
                  cy={y + 50 * scale}
                  r="3"
                  fill="var(--border)"
                />
              </g>
            );
          })}
          {pin &&
            pegs.map(([x, y, r]) => (
              <g key={`${x}-${y}`}>
                <circle cx={x} cy={y + 3} r={r} fill="var(--shadow)" />
                <circle
                  cx={x}
                  cy={y}
                  r={r}
                  fill={r > 10 ? "var(--accent)" : "var(--card)"}
                  stroke="var(--line)"
                  strokeWidth="2"
                />
                <circle cx={x} cy={y} r={r * 0.35} fill="var(--line)" />
              </g>
            ))}
          {sling && (
            <path d="M3 0V300M297 0V300" stroke="var(--o)" strokeWidth="6" />
          )}
          {!locked && (
            <g>
              <line
                x1={start}
                y1={sy}
                x2={start + dx * power * (pin ? 0.8 : 2)}
                y2={sy + dy * power * (pin ? -0.8 : 2)}
                stroke={color(side)}
                strokeWidth="3"
                strokeDasharray="5 6"
              />
              {sling && (
                <path
                  d={
                    "M" +
                    (start - 24) +
                    " 323L" +
                    bx +
                    " " +
                    by +
                    "L" +
                    (start + 24) +
                    " 323"
                  }
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth="5"
                />
              )}
            </g>
          )}
          {[
            ...visible,
            ...(locked
              ? []
              : [{ id: turn, side, x: bx, y: (by - offset) / scale }]),
          ].map((d) => {
            const y = offset + d.y * scale,
              r = pin && y < 210 ? 10 : 17;
            return (
              <g key={d.id} transform={`translate(${d.x} ${y})`}>
                <circle cy="2" r={r} fill="var(--shadow)" />
                <circle
                  r={r}
                  fill="var(--card)"
                  stroke={color(d.side)}
                  strokeWidth="3"
                />
                <text
                  y={r * 0.46}
                  fontSize={r * 1.4}
                  fontWeight="900"
                  textAnchor="middle"
                  fill={color(d.side)}
                >
                  {d.side}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {!result && (
        <>
          <div className="kin-dials">
            {dials.map((d) => (
              <label key={d.label}>
                {d.label} {d.value}
                <input
                  disabled={locked}
                  type="range"
                  min={d.min}
                  max={d.max}
                  value={d.value}
                  onChange={(e) => d.change(e.target.valueAsNumber)}
                />
              </label>
            ))}
          </div>
          <div className="kin-controls">
            <span>{tip}</span>
            <button
              className="kin-action"
              disabled={locked}
              onClick={() => fire()}
            >
              {l("Launch", "Lanzar", "Lancer")}
            </button>
          </div>
        </>
      )}
    </Field>
  );
}
