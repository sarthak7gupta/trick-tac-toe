import { SearchCheck } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import { coord, fresh, inspect, mark, put, result } from "./mind/rules";
import { Grid, Private, Round, tr, useFinish } from "./mind/ui";

function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [board, set] = useState(fresh);
  const [spies, hide] = useState([-1, -1]);
  const [guess, accuse] = useState(-1);
  const [p, turn] = useState(1);
  const line = result(board);
  const spy = spies[2 - p];
  const end = line === 0 ? 0 : guess < 0 ? null : inspect(p, spy, guess);
  useFinish(end !== null, finish);
  const recruit = board.filter((v) => v === p).length === 2 && spies[p - 1] < 0;
  function play(i: number) {
    if (line) {
      accuse(i);
      return;
    }
    if (recruit) {
      hide(spies.map((v, j) => (j === p - 1 ? i : v)));
      turn(3 - p);
      return;
    }
    const next = put(board, i, p);
    set(next);
    if (next.filter((v) => v === p).length !== 2 && result(next) === null)
      turn(3 - p);
  }
  return (
    <Round c={c} outcome={end}>
      {end !== null ? (
        <>
          <Grid board={board} highlight={spies} />
          <span>
            {t("Agents", "Agentes", "Agents")} · X {coord(spies[0])} / O{" "}
            {coord(spies[1])}
          </span>
          {guess >= 0 && (
            <span>
              {t("Accused", "Acusación", "Accusation")} · {coord(guess)}
            </span>
          )}
        </>
      ) : (
        <Private key={p} c={c} who={mark(p)}>
          <strong>
            {mark(p)} ·{" "}
            {line
              ? t(
                  "Find their agent",
                  "Encuentra a su agente",
                  "Trouvez son agent",
                )
              : recruit
                ? t("Hide your agent", "Oculta tu agente", "Cachez votre agent")
                : t("Place your mark", "Coloca tu ficha", "Posez votre signe")}
          </strong>
          <Grid
            board={board}
            play={play}
            allow={(i) => board[i] === (line ? 3 - p : recruit ? p : 0)}
          />
        </Private>
      )}
    </Round>
  );
}
export default {
  name: ["Double Agent", "Agente doble", "Agent double"],
  rule: [
    "After your second move secretly designate one of your two marks as an agent. Make three in a row, then identify the enemy agent. A wrong accusation loses.",
    "Tras tu segunda jugada elige una de tus dos fichas como agente secreto. Alinea tres y descubre al agente rival. Si fallas, pierdes.",
    "Après votre deuxième coup, désignez en secret un de vos deux signes comme agent. Alignez trois signes et trouvez l’agent adverse. Une erreur vous fait perdre.",
  ],
  icon: SearchCheck,
  players: 2,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
