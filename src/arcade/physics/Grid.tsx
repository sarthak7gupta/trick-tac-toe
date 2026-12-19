import { useEffect, useState } from "react";
import {
  actor,
  cells,
  type Direction,
  directions,
  drift,
  forecast,
  lane,
  outcome,
  slide,
  swing,
  type Token,
  target,
  tipped,
  token,
  torque,
  weight,
} from "./rules";
import { color, Field, local, type Props, useClock } from "./shared";

type Mode = "tilt" | "earthquake" | "balance" | "zero" | "pendulum";
export function Grid({ mode, c, finish }: Props & { mode: Mode }) {
  const [board, set] = useState<Token[]>([]);
  const [dir, choose] = useState<Direction>("↓");
  const [move, queue] = useState<{ from: Token[]; to: Token[] } | null>(null);
  const [moving, animate] = useState(false);
  const [blocked, notice] = useState(false);
  const turn = board.length,
    side = actor(turn),
    l = local(c);
  const quake = mode === "earthquake",
    balance = mode === "balance",
    zero = mode === "zero";
  const result =
    balance && tipped(board)
      ? side
      : outcome(
          board,
          zero &&
            directions.every((d) =>
              [0, 1, 2].every((i) => drift(board, d, i) === undefined),
            ),
        );
  const time = useClock(mode === "pendulum" && !result);
  const shown = move ? (moving ? move.to : move.from) : board;
  const { x, y } = torque(shown);
  const locked = !!move || !!result;
  useEffect(() => {
    if (!move) return;
    const start = setTimeout(() => animate(true), 100);
    const end = setTimeout(() => {
      set(move.to);
      queue(null);
      animate(false);
    }, 530);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [move]);
  function play(cell: number) {
    if (locked) return;
    if (board.some((t) => t.cell === cell)) {
      notice(true);
      return;
    }
    notice(false);
    const from = [...board, token(turn, cell, balance ? weight(turn) : 1)];
    if (mode === "pendulum") {
      set(from);
      return;
    }
    const to = quake
      ? slide(from, forecast(turn), 1)
      : mode === "tilt"
        ? slide(from, dir)
        : from;
    if (zero) {
      const path = lane(
        dir,
        dir === "↓" || dir === "↑" ? cell % 3 : Math.floor(cell / 3),
      );
      queue({ from: [...board, token(turn, path[2])], to });
    } else queue({ from, to });
  }
  const row = l("Row", "Fila", "Rangée");
  const label = l("Square", "Casilla", "Case");
  const info = balance ? (
    <span>
      {result && tipped(board)
        ? l("Tipped!", "¡Vuelco!", "Bascule !")
        : !result && `${l("Weight", "Peso", "Poids")} ${weight(turn)}`}{" "}
      · {Math.hypot(x, y).toFixed(1)} / 4
    </span>
  ) : quake && !result ? (
    <span>
      {l("Forecast", "Pronóstico", "Prévision")} <b>{forecast(turn)}</b> ·{" "}
      {forecast(turn + 1)}
    </span>
  ) : (
    <span>{turn} / 9</span>
  );
  return (
    <Field {...{ c, finish, side, result, info }}>
      {mode === "pendulum" ? (
        <>
          <div className="kin-surface kin-swing">
            {[0, 1, 2].map((i) => {
              const offset = result ? 0 : swing(time, i);
              const col = target(offset);
              return (
                <button
                  key={i}
                  disabled={!!result}
                  aria-label={
                    row +
                    " " +
                    (i + 1) +
                    " · " +
                    label +
                    " " +
                    (3 * i + col + 1)
                  }
                  style={{ transform: `translateX(${offset / 2.58}%)` }}
                  onClick={() => play(i * 3 + col)}
                >
                  {[0, 1, 2].map((j) => {
                    const mark = board.find((t) => t.cell === i * 3 + j);
                    return (
                      <span
                        key={j}
                        data-hit={!result && col === j}
                        style={{ color: mark ? color(mark.side) : undefined }}
                      >
                        {mark?.side ?? "·"}
                      </span>
                    );
                  })}
                </button>
              );
            })}
          </div>
          <div role="status">
            {blocked
              ? l(
                  "Occupied. Try again.",
                  "Ocupada. Reintenta.",
                  "Case prise. Réessayez.",
                )
              : !result &&
                l(
                  "Tap a row at the center line",
                  "Toca una fila al cruzar la línea",
                  "Touchez une rangée au passage de la ligne",
                )}
          </div>
        </>
      ) : (
        <>
          {(zero || mode === "tilt") && (
            <div className="kin-controls">
              {directions.map((d) => (
                <button
                  key={d}
                  disabled={locked}
                  aria-pressed={dir === d}
                  onClick={() => choose(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          )}
          <div
            className="kin-grid kin-surface"
            style={{
              transform: balance
                ? "perspective(950px) scale(.88) rotateX(" +
                  -y * 4 +
                  "deg) rotateY(" +
                  x * 4 +
                  "deg)"
                : undefined,
              animation: quake && moving ? "kin-rattle .12s 3" : undefined,
            }}
          >
            {cells.map((cell) => {
              const mark = shown.find((t) => t.cell === cell);
              const aim =
                zero && [0, 1, 2].some((i) => drift(board, dir, i) === cell);
              return (
                <button
                  className={`kin-cell${aim ? " kin-target" : ""}`}
                  key={cell}
                  disabled={locked || !!mark || (zero && !aim)}
                  aria-label={`${label} ${cell + 1}${mark ? ` ${mark.side}` : ""}`}
                  onClick={() => play(cell)}
                >
                  {!locked && aim && dir}
                </button>
              );
            })}
            {shown.map((t) => (
              <span
                key={t.id}
                className="kin-mark"
                style={{
                  color: color(t.side),
                  transform:
                    "translate(" +
                    (t.cell % 3) * 100 +
                    "%," +
                    Math.floor(t.cell / 3) * 100 +
                    "%)",
                }}
              >
                {t.side}
                {balance && <small>{t.mass}</small>}
              </span>
            ))}
          </div>
          {balance && (
            <div>
              {l("Torque", "Momento", "Couple")} · X {x} / Y {y}
            </div>
          )}
        </>
      )}
    </Field>
  );
}
