import { Orbit } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { BoardView } from "./spatial/Board";
import {
  type Board,
  circuits,
  type Point,
  range,
  type State,
  tau,
} from "./spatial/rules";

export const board: Board = { size: 18, targets: () => circuits(6) };
function layout(_s: State, angle: number) {
  const points = range(18).map((i): Point | null => {
    const a = (((i % 6) - angle) * tau) / 6,
      y = (Math.floor(i / 6) - 1) * 104;
    return Math.cos(a) < 0
      ? null
      : [200 + Math.sqrt(174 ** 2 - y * y) * Math.sin(a), 200 + y];
  });
  return {
    points,
    art: (
      <>
        <circle
          cx="200"
          cy="200"
          r="174"
          fill="var(--wash)"
          stroke="var(--ink)"
          strokeWidth="3"
        />
        <g fill="none" stroke="var(--track)" strokeWidth="2">
          {[0, 104, -104].map((y) => (
            <path
              key={y}
              d={`M${200 - Math.sqrt(174 ** 2 - y * y)} ${200 + y}H${200 + Math.sqrt(174 ** 2 - y * y)}`}
            />
          ))}
          <ellipse cx="200" cy="200" rx="151" ry="174" />
          <path d="M200 26V374" />
        </g>
        {range(6).map((i) => (
          <circle
            key={i}
            cx={150 + i * 20}
            cy={389}
            r={i === angle ? 6 : 4}
            fill={i === angle ? "var(--o)" : "var(--track)"}
          />
        ))}
      </>
    ),
  };
}
export default {
  name: ["Planet Tac Toe", "Tres en órbita", "Morpion orbital"],
  rule: [
    "Rotate freely to see the far side. Take three neighbors around a latitude (including across the seam) or a whole meridian.",
    "Gira para ver el otro lado. Ocupa tres lugares seguidos en un paralelo, incluso cruzando el borde, o un meridiano entero.",
    "Tournez pour voir la face cachée. Prenez trois voisins sur un parallèle, même au-delà du bord, ou un méridien entier.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: Orbit,
  Play: (props) => (
    <BoardView
      {...props}
      board={board}
      layout={layout}
      views={6}
      center={(line) => line[1] % 6}
      radius={23}
    />
  ),
} satisfies ArcadeGame;
