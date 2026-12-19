import { ScrollText } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import {
  achieved,
  coord,
  fresh,
  mark,
  objectives,
  pick,
  put,
} from "./mind/rules";
import { Grid, Private, Round, tr, useFinish } from "./mind/ui";

function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [board, set] = useState(fresh);
  const [goals] = useState(() => {
    const g = pick(4);
    return [g, (g + 1 + pick(3)) % 4];
  });
  const [p, turn] = useState(1);
  const end = achieved(board, 1, goals[0])
    ? 1
    : achieved(board, 2, goals[1])
      ? 2
      : board.includes(0)
        ? null
        : 0;
  useFinish(end !== null, finish);
  const targets = (g: number) => objectives[g].map(coord).join(" · ");
  return (
    <Round c={c} outcome={end}>
      {end !== null ? (
        <>
          <Grid board={board} />
          {goals.map((g, i) => (
            <span key={g}>
              {mark(i + 1)} → {targets(g)}
            </span>
          ))}
        </>
      ) : (
        <Private c={c} who={mark(p)} key={p}>
          <strong>
            {mark(p)} ·{" "}
            {t("Claim any three", "Ocupa tres", "Prenez trois cases")}
          </strong>
          <span>{targets(goals[p - 1])}</span>
          <Grid
            board={board}
            highlight={objectives[goals[p - 1]]}
            play={(i) => {
              set(put(board, i, p));
              turn(3 - p);
            }}
          />
        </Private>
      )}
    </Round>
  );
}
export default {
  name: ["Secret Objectives", "Objetivos secretos", "Objectifs secrets"],
  rule: [
    "Claim any three of your private gold squares. Play elsewhere to block a rival. Ordinary lines don’t count.",
    "Ocupa tres de tus casillas doradas secretas. Juega en otras para bloquear. Las líneas normales no cuentan.",
    "Occupez trois de vos cases dorées secrètes. Jouez ailleurs pour bloquer. Les lignes classiques ne comptent pas.",
  ],
  icon: ScrollText,
  players: 2,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
