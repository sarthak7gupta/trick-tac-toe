import { Atom } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import {
  blank,
  other,
  outcome,
  put,
  type Result,
  type Side,
} from "./reality/core";
import { Frame, Grid, tr, useMatch } from "./reality/ui";

export const wave = {
  board: blank(),
  cloud: Array<Side | "">(9).fill(""),
  turn: "X" as Side,
  result: "" as Result,
};
export function observe(s: typeof wave, i: number, roll: number) {
  if (s.result || s.board[i] !== "") return s;
  const p = s.cloud[i];
  const board = p ? put(s.board, i, roll < 0.75 ? p : other(p)) : s.board;
  const cloud = s.cloud.slice();
  cloud[i] = p ? "" : s.turn;
  return { board, cloud, turn: other(s.turn), result: outcome(board) };
}
export default {
  name: ["Schrödinger", "Schrödinger", "Schrödinger"],
  rule: [
    "Place a cloud or tap any cloud to observe it. It becomes the shown symbol 75% of the time, otherwise its opposite. Only solid marks count toward three.",
    "Crea una nube o toca una para observarla. El 75 % de las veces sale el símbolo indicado y el resto su opuesto. Alinea tres marcas sólidas.",
    "Posez un nuage ou touchez-en un pour l’observer. Il donne le symbole indiqué dans 75 % des cas, sinon son opposé. Alignez trois marques solides.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: Atom,
  Play({ c, finish }) {
    const [s, play] = useMatch(wave, finish);
    return (
      <Frame
        c={c}
        {...s}
        note={tr(c, "? · Observe", "? · Observar", "? · Observer")}
      >
        <div className="rv-cloud">
          <Grid
            board={s.board}
            active={(i) => !s.result && !s.board[i]}
            click={(i) => play(observe(s, i, Math.random()))}
            glow={(i) => !!s.cloud[i]}
            tag={(i) => (s.cloud[i] ? `${s.cloud[i]}? 75%` : "")}
          />
        </div>
      </Frame>
    );
  },
} satisfies ArcadeGame;
