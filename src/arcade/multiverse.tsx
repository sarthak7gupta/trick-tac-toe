import { Orbit } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import {
  type Board,
  blank,
  other,
  outcome,
  put,
  type Result,
  type Side,
} from "./reality/core";
import { Frame, Grid, tr, useMatch } from "./reality/ui";

export const universes = {
  boards: [blank(), blank(), blank()],
  turn: "X" as Side,
  result: "" as Result,
};
export function project(boards: Board[], i: number) {
  const col = i % 3,
    row = i - col;
  return [[i], [col + 6, col + 3, col], [row, row + 1, row + 2]].map(
    (path, k) =>
      outcome(boards[k]) ? undefined : path.find((j) => boards[k][j] === ""),
  );
}
export function split(s: typeof universes, i: number) {
  const targets = project(s.boards, i);
  if (
    s.result ||
    s.boards[0][i] === undefined ||
    targets.every((j) => j === undefined)
  )
    return s;
  const boards = s.boards.map((b, k) =>
    targets[k] === undefined ? b : put(b, targets[k], s.turn),
  );
  const scores = boards.map((b) => outcome(b));
  const result: Result =
    scores.filter((v) => v === s.turn).length >= 2
      ? s.turn
      : scores.every(Boolean)
        ? "draw"
        : "";
  return { boards, turn: other(s.turn), result };
}
export default {
  name: ["Multiverse", "Multiverso", "Multivers"],
  rule: [
    "Pick a square. Your mark lands directly, falls down and slides left in three worlds. Blocked worlds skip the move. Win two worlds.",
    "Elige una casilla. Tu marca se coloca, cae y se desliza a la izquierda en tres mundos. Se omiten los bloqueos. Gana dos mundos.",
    "Choisissez une case. La marque se pose, tombe et glisse à gauche dans trois mondes. Les coups bloqués sont ignorés. Gagnez deux mondes.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: Orbit,
  Play({ c, finish }) {
    const [s, play] = useMatch(universes, finish);
    return (
      <Frame c={c} {...s}>
        <div className="rv-set">
          {s.boards.map((b, k) => {
            const score = outcome(b);
            return (
              <Grid
                key={k}
                board={b}
                label={
                  ["◎", "↓", "←"][k] +
                  " · " +
                  [
                    tr(c, "Free", "Libre", "Libre"),
                    tr(c, "Gravity", "Gravedad", "Gravité"),
                    tr(c, "Drift", "Deriva", "Dérive"),
                  ][k] +
                  (score ? ` · ${score === "draw" ? c.t("draw") : score}` : "")
                }
                click={
                  !s.result && !score ? (i) => play(split(s, i)) : undefined
                }
                active={(i) => project(s.boards, i)[k] !== undefined}
              />
            );
          })}
        </div>
      </Frame>
    );
  },
} satisfies ArcadeGame;
