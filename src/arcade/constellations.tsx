import { Sparkles } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { BoardView, Tracks } from "./spatial/Board";
import { type Board, type Point, range } from "./spatial/rules";

const patterns = [
  [0, 1, 2, 5],
  [2, 3, 6, 9],
  [0, 4, 7, 10],
  [1, 5, 8, 11],
  [4, 5, 6, 3],
  [7, 8, 9, 12],
  [10, 11, 12, 13],
  [6, 8, 10, 13],
];
export const board: Board = { size: 14, targets: () => patterns };
function layout() {
  const points: Point[] = [
    [45, 95],
    [140, 44],
    [241, 83],
    [348, 48],
    [89, 163],
    [174, 126],
    [304, 151],
    [44, 252],
    [196, 220],
    [354, 230],
    [106, 307],
    [213, 353],
    [294, 294],
    [360, 356],
  ];
  return {
    points,
    art: (
      <>
        {range(85).map((i) => (
          <circle
            key={i}
            cx={12 + ((i * 137) % 377)}
            cy={12 + ((i * i * 31) % 377)}
            r={(i % 3) + 1}
            fill="var(--track)"
            opacity=".5"
          />
        ))}
        <Tracks points={points} lines={patterns} />
        {points.map((p, i) => (
          <path
            key={i}
            transform={`translate(${p})`}
            d="M0 -33L11 -11L33 0L11 11L0 33L-11 11L-33 0L-11 -11Z"
            fill="var(--accent)"
          />
        ))}
      </>
    ),
  };
}
export default {
  name: ["Constellations", "Constelaciones", "Constellations"],
  rule: [
    "Complete one of eight four-star patterns. Browse the gold outlines to plan your move. Every star is playable.",
    "Completa una de ocho figuras de cuatro estrellas. Explora los trazos dorados para planear tu jugada. Todas las estrellas están disponibles.",
    "Complétez une des huit figures de quatre étoiles. Parcourez les tracés dorés pour préparer votre coup. Toutes les étoiles sont jouables.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: Sparkles,
  Play: (props) => (
    <BoardView {...props} board={board} layout={layout} inspect radius={20} />
  ),
} satisfies ArcadeGame;
