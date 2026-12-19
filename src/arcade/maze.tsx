import { BrickWall } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { BoardView, Tracks } from "./spatial/Board";
import {
  type Board,
  gridLines,
  type Point,
  range,
  type State,
} from "./spatial/rules";

export function walls(phase: number) {
  return [
    [1, 2],
    [6, 7],
    [7, 12],
    [8, 13],
    [10, 11],
    [15, 16],
    [17, 18],
    [19, 24],
    [21, 22],
    [3, 8],
  ].map((pair) =>
    pair.map((i) => {
      let v = i;
      for (let k = 0; k < phase % 4; k++)
        v = (v % 5) * 5 + 4 - Math.floor(v / 5);
      return v;
    }),
  );
}
export const board: Board = {
  size: 25,
  targets: (phase) => {
    const blocked = walls(phase);
    return gridLines(false).filter(
      (line) => !blocked.some(([a, b]) => line.includes(a) && line.includes(b)),
    );
  },
};
function layout(s: State) {
  const points: Point[] = range(25).map((i) => [
    52 + 74 * (i % 5),
    52 + 74 * Math.floor(i / 5),
  ]);
  return {
    points,
    art: (
      <>
        <rect
          x="12"
          y="12"
          width="376"
          height="376"
          rx="20"
          fill="var(--wash)"
          stroke="var(--ink)"
          strokeWidth="4"
        />
        <Tracks points={points} lines={gridLines(false)} />
        {walls(s.phase).map(([a, b]) => {
          const [x, y] = points[a],
            [u, v] = points[b];
          return (
            <g
              key={`${a}-${b}`}
              transform={`translate(${(x + u) / 2} ${(y + v) / 2}) rotate(${x === u ? 90 : 0})`}
            >
              <rect
                x="-6"
                y="-37"
                width="12"
                height="74"
                rx="5"
                fill="var(--ink)"
              />
              <path d="M0 -29V29" stroke="var(--accent)" strokeWidth="3" />
            </g>
          );
        })}
      </>
    ),
  };
}
export default {
  name: ["Living Maze", "Laberinto vivo", "Labyrinthe vivant"],
  rule: [
    "Connect three horizontally or vertically without crossing walls. Walls turn clockwise after each nonwinning move. Opened paths can win for either player, mover first.",
    "Conecta tres en horizontal o vertical sin cruzar muros. Si no ganas, los muros giran en sentido horario. Las nuevas líneas pueden dar la victoria a ambos, con prioridad para quien jugó.",
    "Reliez trois cases horizontalement ou verticalement sans traverser de mur. Sinon les murs tournent dans le sens horaire. Les lignes ouvertes peuvent faire gagner chaque camp, priorité au dernier joueur.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: BrickWall,
  Play: (props) => (
    <BoardView {...props} board={board} layout={layout} radius={24} />
  ),
} satisfies ArcadeGame;
