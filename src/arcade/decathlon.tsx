import { Trophy } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { initial, play, type State } from "../engine";
import Playfield from "../Playfield";

export const events = [
  "classic",
  "gravity",
  "misere",
  "wild",
  "four",
  "sos",
  "vanish",
  "numerical",
  "coverup",
  "treblecross",
] as const;
type Result = NonNullable<State["winner"]>;
export function entrant(round: number, mark: "X" | "O") {
  return ((round + (mark === "X" ? 0 : 1)) % 2) + 1;
}
export function standings(results: Result[]) {
  const points = [0, 0];
  results.forEach((winner, i) => {
    if (winner === "tie") {
      points[0]++;
      points[1]++;
    } else points[entrant(i, winner) - 1] += 2;
  });
  return points;
}
export default {
  name: ["Decathlon", "Decatlón", "Décathlon"],
  rule: [
    "Play ten games. P1 and P2 take turns starting as X. A win earns two points, a draw one each. Highest total wins.",
    "Diez juegos. P1 y P2 se alternan para empezar con X. Victoria 2 puntos, empate 1 por persona. Gana la mayor suma.",
    "Dix jeux. P1 et P2 commencent à tour de rôle avec X. Victoire 2 points, nul 1 chacun. Le meilleur total gagne.",
  ],
  players: 2,
  minutes: 15,
  group: "adventure",
  icon: Trophy,
  Play({ c, finish }) {
    const [state, setState] = useState(() => initial(events[0]));
    const [results, setResults] = useState<Result[]>([]);
    const round = results.length - Number(!!state.winner);
    const done = results.length === events.length;
    const [a, b] = standings(results);
    const x = entrant(round, "X");
    const o = 3 - x;
    const w = state.winner;
    return (
      <div style={{ textAlign: "center" }}>
        <h2 aria-live="polite">
          P1 · {a}　/　P2 · {b}
        </h2>
        {done ? (
          <h3>
            {a === b ? c.t("draw") : `${c.t("winner")} · P${a > b ? 1 : 2}`}
          </h3>
        ) : (
          <>
            <strong>
              {c.t("round")} {round + 1}/10 · {c.t(events[round])}
            </strong>
            <p>{c.rule(state.mode)}</p>
            <p aria-live="polite">
              P{x} = X　 P{o} = O　{" "}
              {w
                ? w === "tie"
                  ? c.t("draw")
                  : `${c.t("winner")} · P${entrant(round, w)}`
                : `${c.t("turn")} · P${entrant(round, state.turn)} (${state.turn})`}
            </p>
            {w && (
              <button
                className="primary"
                type="button"
                style={{ margin: "12px auto" }}
                onClick={() => setState(initial(events[round + 1]))}
              >
                {c.t("next")} · {c.t(events[round + 1])}
              </button>
            )}
          </>
        )}
        {!done && (
          <Playfield
            key={round}
            lang={c.lang}
            state={state}
            disabled={!!w}
            onMove={(move) => {
              const next = play(state, move);
              setState(next);
              if (next.winner) {
                setResults([...results, next.winner]);
                if (round === events.length - 1) finish();
              }
            }}
          />
        )}
        {results.length > 0 && (
          <ol style={{ maxWidth: 320, margin: "16px auto", textAlign: "left" }}>
            {results.map((result, i) => (
              <li key={events[i]}>
                {c.t(events[i])} ·{" "}
                {result === "tie"
                  ? c.t("draw")
                  : `P${entrant(i, result)} (${result})`}
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  },
} satisfies ArcadeGame;
