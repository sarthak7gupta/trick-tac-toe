import { Boxes } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { BoardView, Tracks } from "./spatial/Board";
import { type Board, type Point, range, type State } from "./spatial/rules";

const axes = [1, 2, 4, 8];
const faces = axes.flatMap((a, i) =>
  axes.slice(i + 1).flatMap((b) =>
    range(16)
      .filter((v) => !(v & (a | b)))
      .map((v) => [v, v + a, v + a + b, v + b]),
  ),
);
const edges = axes.flatMap((a) =>
  range(16)
    .filter((v) => !(v & a))
    .map((v) => [v, v + a]),
);
export const board: Board = { size: 16, targets: () => faces };
function layout(_s: State, angle: number) {
  const points: Point[] = range(16).map((v) => {
    // Quarter turns in successive coordinate planes permute the projected axes.
    let coords: number[] = axes.map((a) => (v & a ? 1 : -1));
    for (let k = 0; k < angle; k++) {
      const [x, y, z, w] = coords;
      coords = [y, z, w, -x];
    }
    const [x, y, z, w] = coords;
    const r = w > 0 ? 142 : 65;
    return [200 + x * r + z * 25, 200 + y * r + z * 20];
  });
  return {
    points,
    art: (
      <>
        {faces
          .filter((_, i) => i < 4)
          .map((face, i) => (
            <polygon
              key={i}
              points={face.map((j) => points[j]).join(" ")}
              fill="var(--wash)"
              opacity=".55"
            />
          ))}
        <Tracks points={points} lines={edges} />
      </>
    ),
  };
}
export default {
  name: ["Tesseract", "Teseracto", "Tesseract"],
  rule: [
    "Own all four corners of any square face. Rotate through dimensions or browse the 24 faces in gold. You can play anywhere.",
    "Ocupa las cuatro esquinas de una cara. Gira entre dimensiones o explora las 24 caras en dorado. Puedes jugar en cualquier punto.",
    "Prenez les quatre coins d’une face. Tournez entre les dimensions ou parcourez les 24 faces en or. Jouez où vous voulez.",
  ],
  players: 2,
  minutes: 5,
  group: "spatial",
  icon: Boxes,
  Play: (props) => (
    <BoardView
      {...props}
      board={board}
      layout={layout}
      views={8}
      closed
      inspect
      radius={18}
    />
  ),
} satisfies ArcadeGame;
