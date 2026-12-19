import { History } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { blank, other, outcome, type Result, type Side } from "./reality/core";
import { Frame, Grid, tr, useMatch } from "./reality/ui";

type Move = { at: number; side: Side };
export const timeline = {
  moves: [] as Move[],
  board: blank(),
  turn: "X" as Side,
  used: { X: false, O: false },
  result: "" as Result,
};
export function revise(s: typeof timeline, at: number, index = -1) {
  const edit = index !== -1;
  if (
    s.result ||
    s.board[at] === undefined ||
    (edit
      ? s.used[s.turn] ||
        s.moves[index]?.side !== s.turn ||
        s.moves.slice(0, index + 1).some((m) => m.at === at)
      : s.board[at])
  )
    return s;
  const board = blank(),
    moves: Move[] = [];
  const next = { at, side: s.turn };
  for (const m of edit
    ? s.moves.map((m, k) => (k === index ? next : m))
    : [...s.moves, next]) {
    if (board[m.at]) continue;
    board[m.at] = m.side;
    moves.push(m);
    if (outcome(board)) break;
  }
  return {
    board,
    moves,
    turn: other(s.turn),
    used: edit ? { ...s.used, [s.turn]: true } : s.used,
    result: outcome(board),
  };
}
export default {
  name: ["Time Travel", "Viaje temporal", "Voyage temporel"],
  rule: [
    "Once each, spend a turn moving an earlier mark. Later moves replay in order, skipping occupied squares. First line of three wins.",
    "Una vez por persona, usa un turno para mover una marca anterior. Se repiten las jugadas posteriores salvo las bloqueadas. Gana la primera línea de tres.",
    "Une fois par joueur, consacrez un tour à déplacer une ancienne marque. Les coups suivants sont rejoués sauf sur les cases prises. Premier à aligner trois marques.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: History,
  Play({ c, finish }) {
    const [s, play] = useMatch(timeline, finish);
    const [index, set] = useState(-1);
    return (
      <Frame
        c={c}
        {...s}
        note={
          index >= 0
            ? tr(
                c,
                "Choose a new destination",
                "Elige otro destino",
                "Choisissez la destination",
              )
            : null
        }
      >
        <Grid
          board={s.board}
          active={(i) => revise(s, i, index) !== s}
          glow={(i) => s.moves[index]?.at === i}
          click={(i) => {
            play(revise(s, i, index));
            set(-1);
          }}
          tag={(i) =>
            s.board[i] ? String(1 + s.moves.findIndex((m) => m.at === i)) : ""
          }
        />
        {!s.result && !s.used[s.turn] && (
          <div className="rv-tools">
            {s.moves.map(
              (m, k) =>
                m.side === s.turn && (
                  <button
                    key={k}
                    aria-pressed={index === k}
                    onClick={() => set(index === k ? -1 : k)}
                  >
                    ↶ {tr(c, "Move", "Jugada", "Coup")} {k + 1}
                  </button>
                ),
            )}
            {index >= 0 && (
              <button onClick={() => set(-1)}>{c.t("cancel")}</button>
            )}
          </div>
        )}
      </Frame>
    );
  },
} satisfies ArcadeGame;
