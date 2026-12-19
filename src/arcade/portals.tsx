import { Waypoints } from "lucide-react";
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

export const tunnels = [
  [0, 1, 14, 15],
  [2, 3, 12, 13],
];
const paths = [...square(4), ...tunnels];
export const gate = {
  board: blank(16),
  turn: "X" as Side,
  result: "" as Result,
};
export function warp(s: typeof gate, i: number) {
  if (s.result || s.board[i] !== "") return s;
  const board = put(s.board, i, s.turn);
  return { board, turn: other(s.turn), result: outcome(board, paths) };
}
export default {
  name: ["Portals", "Portales", "Portails"],
  rule: [
    "Make four in a row or follow a portal line. A connects the top left pair to the bottom right pair. B connects the other two corner pairs horizontally.",
    "Alinea cuatro o sigue un portal. A une el par superior izquierdo con el inferior derecho. B une los otros dos pares de esquinas en horizontal.",
    "Alignez quatre marques ou suivez un portail. A relie la paire en haut à gauche à celle en bas à droite. B relie horizontalement les deux autres paires.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: Waypoints,
  Play({ c, finish }) {
    const [s, play] = useMatch(gate, finish);
    return (
      <Frame
        c={c}
        {...s}
        note={
          tr(c, "Portal lines", "Líneas de portal", "Lignes de portail") +
          " · A ↘ B ↙"
        }
      >
        <Grid
          board={s.board}
          click={!s.result ? (i) => play(warp(s, i)) : undefined}
          cols={4}
          tag={(i) =>
            tunnels[0].includes(i) ? "A" : tunnels[1].includes(i) ? "B" : ""
          }
          glow={(i) => tunnels[0].includes(i)}
        />
      </Frame>
    );
  },
} satisfies ArcadeGame;
