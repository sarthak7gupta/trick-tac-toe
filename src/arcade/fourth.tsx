import { Boxes } from "lucide-react";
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

const coords = (i: number) => [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)];
export const cubePaths: number[][] = [];
for (let a = 0; a < 27; a++) {
  for (let b = a + 1; b < 27; b++) {
    if (coords(a).every((v, k) => (v + coords(b)[k]) % 2 === 0))
      cubePaths.push([a, (a + b) / 2, b]);
  }
}
const paths = [
  ...Array.from({ length: 4 }, (_, n) =>
    cubePaths.map((path) => path.map((i) => i + 27 * n)),
  ).flat(),
  ...Array.from({ length: 27 }, (_, i) => [i, i + 27, i + 54, i + 81]),
];
export const space = {
  board: blank(108),
  turn: "X" as Side,
  result: "" as Result,
  last: -1,
};
export function extend(s: typeof space, i: number) {
  if (s.result || s.board[i] !== "") return s;
  const board = put(s.board, i, s.turn);
  return { board, turn: other(s.turn), result: outcome(board, paths), last: i };
}
export default {
  name: ["Fourth Dimension", "Cuarta dimensión", "Quatrième dimension"],
  rule: [
    "Each cube shows three layers. Align three in any direction inside one cube, or claim the same numbered position in all four cubes.",
    "Cada cubo muestra tres capas. Alinea tres en cualquier dirección dentro de un cubo o captura la misma posición numerada en los cuatro.",
    "Chaque cube montre trois couches. Alignez trois marques dans une direction du cube ou prenez la même position numérotée dans les quatre cubes.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: Boxes,
  Play({ c, finish }) {
    const [s, play] = useMatch(space, finish);
    const winning =
      s.result && s.result !== "draw"
        ? paths.find((path) => path.every((i) => s.board[i] === s.result))
        : undefined;
    return (
      <Frame
        c={c}
        {...s}
        note={`${tr(c, "Layers", "Capas", "Couches")} · 1 → 2 → 3`}
      >
        <div className="rv-space">
          {["A", "B", "C", "D"].map((id, n) => (
            <section key={id}>
              <div className="rv-set">
                {[0, 1, 2].map((l) => {
                  const offset = n * 27 + l * 9;
                  return (
                    <Grid
                      key={l}
                      label={`${id} · ${l + 1}`}
                      offset={offset}
                      board={s.board.slice(offset, offset + 9)}
                      click={!s.result ? (i) => play(extend(s, i)) : undefined}
                      glow={(i) =>
                        winning ? winning.includes(i) : i % 27 === s.last % 27
                      }
                      tag={(i) => (s.board[i] ? "" : String((i % 27) + 1))}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </Frame>
    );
  },
} satisfies ArcadeGame;
