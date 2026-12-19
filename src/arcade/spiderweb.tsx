import { Radar } from "lucide-react";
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

export const board: Board = { size: 24, targets: () => circuits(8) };
function layout() {
  const points: Point[] = range(24).map((i) =>
    polar(62 + 56 * Math.floor(i / 8), (i * tau) / 8),
  );
  return {
    points,
    art: (
      <>
        <Tracks points={points} lines={board.targets(0).slice(0, 8)} />
        {[174, 118, 62].map((r, k) => (
          <path
            key={r}
            d={
              `M200 ${200 - r}` +
              range(8)
                .map(
                  (i) =>
                    `Q${polar(r * 0.8, ((i + 0.5) * tau) / 8)} ${polar(r, ((i + 1) * tau) / 8)}`,
                )
                .join("") +
              "Z"
            }
            fill={k % 2 ? "var(--paper)" : "var(--wash)"}
            fillOpacity=".6"
            stroke="var(--track)"
            strokeWidth="3"
          />
        ))}
      </>
    ),
  };
}
export default {
  name: ["Spiderweb", "Telaraña", "Toile d’araignée"],
  rule: [
    "Claim a full spoke or three consecutive knots around any ring, including past the top.",
    "Ocupa un radio entero o tres nudos seguidos en un anillo, incluso pasando por arriba.",
    "Prenez un rayon entier ou trois nœuds consécutifs sur un anneau, même en passant par le haut.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: Radar,
  Play: (props) => (
    <BoardView {...props} board={board} layout={layout} radius={20} />
  ),
} satisfies ArcadeGame;
