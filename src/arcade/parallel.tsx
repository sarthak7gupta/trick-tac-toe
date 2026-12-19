import { Columns2 } from "lucide-react";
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

export const twins = {
  a: blank(),
  b: blank(),
  turn: "X" as Side,
  result: "" as Result,
};
export const links = [2, 5, 0, 7, 4, 1, 8, 3, 6];
export function pair(s: typeof twins, i: number) {
  if (s.result || s.a[i] !== "") return s;
  const a = put(s.a, i, s.turn),
    b = put(s.b, links[i], other(s.turn));
  const result: Result =
    outcome(a) === s.turn || outcome(b) === other(s.turn)
      ? s.turn
      : a.includes("")
        ? ""
        : "draw";
  return { a, b, turn: other(s.turn), result };
}
export default {
  name: ["Parallel Lives", "Vidas paralelas", "Vies parallèles"],
  rule: [
    "Play either board. Matching numbers get opposite marks together. You own your symbol on A and its opposite on B. Make three on either board.",
    "Juega en cualquier tablero. Los números iguales reciben marcas opuestas. Tu símbolo es el habitual en A y el contrario en B. Alinea tres en cualquiera.",
    "Jouez sur l’un ou l’autre plateau. Les mêmes numéros reçoivent des marques opposées. Votre symbole est inversé sur B. Alignez trois marques sur un plateau.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: Columns2,
  Play({ c, finish }) {
    const [s, play] = useMatch(twins, finish);
    return (
      <Frame
        c={c}
        {...s}
        note={
          s.result ? null : tr(c, "Your marks", "Tus marcas", "Vos marques")
        }
      >
        <div className="rv-set">
          <Grid
            label={`A${s.result ? "" : ` · ${s.turn}`}`}
            board={s.a}
            click={!s.result ? (i) => play(pair(s, i)) : undefined}
            tag={(i) => String(i + 1)}
          />
          <Grid
            label={`B${s.result ? "" : ` · ${other(s.turn)}`}`}
            board={s.b}
            click={
              !s.result ? (i) => play(pair(s, links.indexOf(i))) : undefined
            }
            tag={(i) => String(links.indexOf(i) + 1)}
          />
        </div>
      </Frame>
    );
  },
} satisfies ArcadeGame;
