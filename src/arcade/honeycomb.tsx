import { Hexagon } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { BoardView } from "./spatial/Board";
import { type Board, type Point, polar, range, tau } from "./spatial/rules";

const axial = range(25)
  .map((i) => [(i % 5) - 2, Math.floor(i / 5) - 2])
  .filter(([q, r]) => Math.abs(q + r) <= 2);
const lines = axial.flatMap(([q, r]) =>
  [
    [1, 0],
    [0, 1],
    [1, -1],
  ]
    .map(([x, y]) =>
      range(4).map((k) =>
        axial.findIndex(([a, b]) => a === q + x * k && b === r + y * k),
      ),
    )
    .filter((line) => !line.includes(-1)),
);
export const board: Board = { size: 19, targets: () => lines };
function layout() {
  const points: Point[] = axial.map(([q, r]) => [
    200 + 76 * (q + r / 2),
    200 + 38 * Math.sqrt(3) * r,
  ]);
  return {
    points,
    art: points.map((p, i) => (
      <polygon
        key={i}
        transform={`translate(${p[0] - 200} ${p[1] - 200})`}
        points={range(6)
          .map((k) => polar(42, (k * tau) / 6))
          .join(" ")}
        fill={i % 2 ? "var(--wash)" : "var(--card)"}
        stroke="var(--track)"
        strokeWidth="2"
      />
    )),
  };
}
export default {
  name: ["Honeycomb", "Panal", "Rayon de miel"],
  rule: [
    "Line up four touching hexagons along any of the three axes.",
    "Alinea cuatro hexágonos contiguos en cualquiera de los tres ejes.",
    "Alignez quatre hexagones voisins sur l’un des trois axes.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: Hexagon,
  Play: (props) => (
    <BoardView {...props} board={board} layout={layout} radius={26} />
  ),
} satisfies ArcadeGame;
