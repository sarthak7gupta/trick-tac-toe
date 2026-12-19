import { FoldHorizontal } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { BoardView } from "./spatial/Board";
import {
  type Board,
  gridLines,
  type Point,
  range,
  type State,
} from "./spatial/rules";

function open(i: number, phase: number) {
  const x = i % 5,
    y = Math.floor(i / 5);
  return (
    (y > 0 || phase >= 2) &&
    (x < 4 || phase >= 4) &&
    (y < 4 || phase >= 6) &&
    (x > 0 || phase >= 8)
  );
}
export const board: Board = { size: 25, targets: () => gridLines(true), open };
function layout(s: State) {
  const points = range(25).map((i): Point | null =>
    open(i, s.phase) ? [52 + 74 * (i % 5), 52 + 74 * Math.floor(i / 5)] : null,
  );
  return {
    points,
    art: (
      <>
        {points.map(
          (p, i) =>
            p && (
              <g transform={`translate(${p})`} key={i}>
                <rect
                  x="-37"
                  y="-37"
                  width="74"
                  height="74"
                  fill="var(--card)"
                  stroke="var(--track)"
                  strokeDasharray="5 4"
                />
                <path d="M-36 -36H36L-36 36Z" fill="var(--wash)" />
              </g>
            ),
        )}
        {range(4).map(
          (k) =>
            s.phase < 2 * k + 2 && (
              <g key={k} transform={`rotate(${90 * k} 200 200)`}>
                <path
                  d="M89 89L200 23L311 89Z"
                  fill={s.phase >= 2 * k ? "var(--accent)" : "var(--wash)"}
                  stroke="var(--track)"
                  strokeWidth="2"
                />
                <path d="M89 89L200 23V89Z" fill="var(--ink)" opacity=".09" />
              </g>
            ),
        )}
      </>
    ),
  };
}
export default {
  name: ["Origami", "Origami", "Origami"],
  rule: [
    "Line up three, including diagonals. A new flap opens every two moves, starting at the top and going clockwise.",
    "Alinea tres, también en diagonal. Cada dos turnos se abre una solapa, desde arriba en sentido horario.",
    "Alignez trois signes, diagonales comprises. Tous les deux coups, un volet s’ouvre, en partant du haut dans le sens horaire.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: FoldHorizontal,
  Play: (props) => (
    <BoardView {...props} board={board} layout={layout} radius={25} />
  ),
} satisfies ArcadeGame;
