import { Radio } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import {
  blank,
  other,
  outcome,
  put,
  type Result,
  type Side,
  square,
} from "./reality/core";
import { Frame, Grid, tr, useMatch } from "./reality/ui";

const paths = square(4);
export const clock = {
  board: blank(16),
  turn: "X" as Side,
  result: "" as Result,
  queue: [] as { at: number; side: Side }[],
};
export const shift = (i: number) => (i % 4 === 3 ? i - 3 : i + 1);
export function repeat(s: typeof clock, i: number) {
  if (s.result || s.board[i] !== "") return s;
  let board = put(s.board, i, s.turn);
  const queue = [...s.queue, { at: shift(i), side: s.turn }];
  if (!outcome(board, paths) && queue.length === 3) {
    const due = queue.shift();
    if (due && !board[due.at]) board = put(board, due.at, due.side);
  }
  return { board, turn: other(s.turn), result: outcome(board, paths), queue };
}
export default {
  name: ["Temporal Echo", "Eco temporal", "Écho temporel"],
  rule: [
    "Line up four. Before the third following turn, each mark repeats one square right, wrapping within its row. Occupied squares block echoes. Numbers count down to each echo.",
    "Alinea cuatro. Al inicio del tercer turno posterior, cada marca se repite a la derecha, volviendo al inicio de la fila. Las casillas ocupadas bloquean ecos. Los números indican la espera.",
    "Alignez quatre marques. Au début du troisième tour suivant, chaque marque se répète à droite, avec retour en début de ligne. Les cases prises bloquent les échos. Les nombres indiquent le délai.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: Radio,
  Play({ c, finish }) {
    const [s, play] = useMatch(clock, finish);
    return (
      <Frame
        c={c}
        {...s}
        note={
          !s.result &&
          `${tr(c, "Upcoming echoes", "Próximos ecos", "Échos à venir")} · →`
        }
      >
        <Grid
          cols={4}
          board={s.board}
          click={!s.result ? (i) => play(repeat(s, i)) : undefined}
          glow={(i) =>
            !s.result && !s.board[i] && s.queue.some((q) => q.at === i)
          }
          tag={(i) => {
            const n = s.queue.findIndex((q) => q.at === i);
            return s.result || n < 0 || s.board[i]
              ? ""
              : `${s.queue[n].side} · ${3 - s.queue.length + n}`;
          }}
        />
      </Frame>
    );
  },
} satisfies ArcadeGame;
