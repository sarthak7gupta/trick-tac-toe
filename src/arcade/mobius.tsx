import { Infinity as LoopIcon } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { BoardView, Tracks } from "./spatial/Board";
import {
  type Board,
  circuits,
  type Point,
  polar,
  range,
  tau,
} from "./spatial/rules";

export const board: Board = { size: 30, targets: () => circuits(10, true) };
function layout() {
  const points: Point[] = range(30).map((i) =>
    polar(80 + 49 * Math.floor(i / 10), (((i % 10) + 0.5) * tau) / 10),
  );
  return {
    points,
    art: (
      <>
        <circle
          cx="200"
          cy="200"
          r="129"
          fill="none"
          stroke="var(--wash)"
          strokeWidth="138"
        />
        <Tracks points={points} lines={board.targets(0).slice(0, 10)} />
        {range(3).map((y) => (
          <g key={y} fill="none" strokeLinecap="round">
            <polyline
              points={points.slice(y * 10, y * 10 + 10).join(" ")}
              stroke="var(--track)"
              strokeWidth="5"
            />
            <path
              d={`M${points[y * 10 + 9]}L${points[(2 - y) * 10]}`}
              stroke="var(--paper)"
              strokeWidth="14"
            />
            <path
              d={`M${points[y * 10 + 9]}L${points[(2 - y) * 10]}`}
              stroke="var(--accent)"
              strokeWidth="7"
            />
          </g>
        ))}
      </>
    ),
  };
}
export default {
  name: ["Möbius Loop", "Banda de Möbius", "Ruban de Möbius"],
  rule: [
    "Take three consecutive dots on a track or across the strip. At the gold twist, inner and outer tracks swap. Crossings aren’t stops.",
    "Toma tres puntos seguidos en una pista o a lo ancho. En el giro dorado se intercambian las pistas interior y exterior. Los cruces no cuentan.",
    "Prenez trois points consécutifs sur une piste ou en travers. À la torsion dorée, les pistes intérieure et extérieure s’inversent. Les croisements ne comptent pas.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: LoopIcon,
  Play: (props) => <BoardView {...props} board={board} layout={layout} />,
} satisfies ArcadeGame;
