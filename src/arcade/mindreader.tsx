import { Brain } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import { coord, fresh, mark, predict, put, result } from "./mind/rules";
import { Grid, Private, Round, tr, useFinish } from "./mind/ui";

function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [board, set] = useState(fresh);
  const [p, turn] = useState(1);
  const [guess, choose] = useState(-1);
  const [last, report] = useState("");
  const end = result(board);
  useFinish(end !== null, finish);
  const reader = guess < 0;
  const who = mark(reader ? 3 - p : p);
  function move(i: number) {
    const owner = predict(p, guess, i);
    report(
      [
        mark(3 - p),
        t("predicted", "predijo", "a prédit"),
        coord(guess),
        "·",
        coord(i),
        "→",
        mark(owner),
      ].join(" "),
    );
    set(put(board, i, owner));
    turn(3 - p);
    choose(-1);
  }
  return (
    <Round c={c} outcome={end}>
      {last && <span role="status">{last}</span>}
      {end !== null ? (
        <Grid board={board} />
      ) : (
        <Private key={String(reader)} who={who} c={c}>
          <strong>
            {who} ·{" "}
            {reader
              ? t("Predict their move", "Predice su jugada", "Devinez son coup")
              : t("Place your mark", "Coloca tu ficha", "Posez votre signe")}
          </strong>
          <Grid board={board} play={reader ? choose : move} />
        </Private>
      )}
    </Round>
  );
}
export default {
  name: ["Mind Reader", "Telepatía", "Télépathie"],
  rule: [
    "Secretly predict the next move. A match steals the square. Swap roles after each move. First line of three wins.",
    "Predice la siguiente jugada en secreto. Si aciertas, robas la casilla. Cambiad de rol tras cada jugada. Alinea tres.",
    "Devinez le prochain coup en secret. Une bonne réponse vole la case. Inversez les rôles à chaque coup. Alignez trois signes.",
  ],
  icon: Brain,
  players: 2,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
