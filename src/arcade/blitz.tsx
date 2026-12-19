import { Timer } from "lucide-react";
import { useEffect, useState } from "react";
import type { ArcadeGame } from "../arcade";
import { initial, legal, play, type State } from "../engine";
import Playfield from "../Playfield";

export const rotation = [
  "classic",
  "gravity",
  "wild",
  "vanish",
  "sos",
  "four",
] as const;
export function challenge(index: number, random = Math.random): State {
  const mode = rotation[index % rotation.length];
  // Only serve positions reached through legal moves with an immediate win.
  for (let attempt = 0; attempt < 8; attempt++) {
    let state = initial(mode);
    for (let i = 0; i < 12 && !state.winner; i++) {
      const moves = legal(state);
      if (moves.some((m) => play(state, m).winner === state.turn)) return state;
      state = play(state, moves[Math.floor(random() * moves.length)]);
    }
  }
  const path =
    mode === "gravity"
      ? [0, 1, 0, 1]
      : mode === "four"
        ? [0, 5, 1, 6, 2, 7]
        : mode === "sos" || mode === "wild"
          ? [0, 1]
          : [0, 3, 1, 4];
  return path.reduce<State>(
    (s, position, i) =>
      play(
        s,
        mode === "sos"
          ? { position, symbol: i ? "O" : "S" }
          : mode === "wild"
            ? { position, symbol: "X" }
            : { position },
      ),
    initial(mode),
  );
}
export function remaining(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
export default {
  name: ["Blitz Arcade", "Arcade relámpago", "Arcade éclair"],
  rule: [
    "Win in one move as often as you can in 60 seconds. Every attempt changes the board.",
    "Gana en una jugada tantas veces como puedas en 60 segundos. Cada intento cambia el tablero.",
    "Gagnez en un coup le plus souvent possible en 60 secondes. Chaque essai change la grille.",
  ],
  players: 1,
  minutes: 1,
  group: "adventure",
  icon: Timer,
  Play({ c, finish }) {
    const [run, setRun] = useState<{
      deadline: number;
      state: State;
      score: number;
      tries: number;
      hit?: boolean;
    }>();
    const [seconds, setSeconds] = useState(60);
    const deadline = seconds ? run?.deadline : undefined;
    useEffect(() => {
      if (!deadline) return;
      const id = window.setInterval(() => {
        const left = remaining(deadline, Date.now());
        setSeconds(left);
        if (!left) {
          window.clearInterval(id);
          finish();
        }
      }, 100);
      return () => window.clearInterval(id);
    }, [deadline, finish]);
    if (!run)
      return (
        <button
          className="primary"
          type="button"
          style={{ margin: "auto" }}
          onClick={() =>
            setRun({
              deadline: Date.now() + 60000,
              state: challenge(0),
              score: 0,
              tries: 0,
            })
          }
        >
          {c.t("start")} · 60 s
        </button>
      );
    return (
      <div style={{ textAlign: "center" }}>
        <h2>
          {seconds ? `${seconds} s` : c.t("timeExpired")}　{" "}
          <span aria-live="polite">
            {run.hit === undefined ? "" : run.hit ? "✓" : "✕"} {c.t("wins")} ·{" "}
            {run.score}/{run.tries}
          </span>
        </h2>
        <progress
          value={seconds}
          max={60}
          aria-label="60 s"
          style={{ width: "min(100%,420px)", accentColor: "var(--x)" }}
        />
        {!!seconds && (
          <>
            <h3>
              {c.t(rotation[run.tries % rotation.length])} · {c.t("turn")}{" "}
              {run.state.turn}
            </h3>
            <p>{c.rule(run.state.mode)}</p>
            <Playfield
              key={run.tries}
              state={run.state}
              lang={c.lang}
              disabled={false}
              onMove={(move) => {
                if (Date.now() >= run.deadline) return;
                const hit = play(run.state, move).winner === run.state.turn;
                const tries = run.tries + 1;
                setRun({
                  ...run,
                  hit,
                  tries,
                  score: run.score + Number(hit),
                  state: challenge(tries),
                });
              }}
            />
          </>
        )}
      </div>
    );
  },
} satisfies ArcadeGame;
