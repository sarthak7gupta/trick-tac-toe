import { Castle } from "lucide-react";
import { useEffect, useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import { coord, fresh, mark, recall, result } from "./mind/rules";
import { Grid, Private, Round, tr, useFinish } from "./mind/ui";

function Preview({
  board,
  play,
  c,
}: {
  board: number[];
  play: (i: number) => void;
  c: ArcadeProps["c"];
}) {
  const [hidden, hide] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => hide(true), 2000);
    return () => clearTimeout(timer);
  }, []);
  const t = tr(c);
  return (
    <>
      <strong role="status">
        {hidden
          ? t(
              "Find an empty square",
              "Busca una casilla libre",
              "Trouvez une case libre",
            )
          : t("Memorize · 2s", "Memoriza · 2s", "Mémorisez · 2s")}
      </strong>
      <Grid
        board={board}
        cover={hidden}
        play={hidden ? play : undefined}
        allow={() => true}
      />
    </>
  );
}
function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [board, set] = useState(fresh);
  const [n, turn] = useState(0);
  const [last, report] = useState("");
  const p = 1 + (n % 2);
  const end = result(board) ?? (n >= 30 ? 0 : null);
  useFinish(end !== null, finish);
  return (
    <Round c={c} outcome={end}>
      {last && <span role="status">{last}</span>}
      {end !== null ? (
        <Grid board={board} />
      ) : (
        <Private key={n} c={c} who={mark(p)}>
          <span>
            {mark(p)} · {n + 1}/30
          </span>
          <Preview
            board={board}
            c={c}
            play={(i) => {
              report(
                [
                  mark(p),
                  coord(i),
                  board[i] === 0
                    ? t("Placed", "Colocada", "Posé")
                    : board[i] === p
                      ? t("Erased", "Borrada", "Effacé")
                      : t("Blocked", "Bloqueo", "Bloqué"),
                ].join(" · "),
              );
              set(recall(board, p, i));
              turn(n + 1);
            }}
          />
        </Private>
      )}
    </Round>
  );
}
export default {
  name: ["Memory Palace", "Palacio de la memoria", "Palais de la mémoire"],
  rule: [
    "Memorize the board for two seconds each turn. Choose blind. Your own mark vanishes on a hit, theirs costs a turn. Line up three within 30 turns.",
    "Memoriza dos segundos y elige a ciegas. Tocar tu ficha la borra y tocar la rival pierde el turno. Alinea tres en 30 turnos.",
    "Mémorisez deux secondes puis jouez à l’aveugle. Toucher votre signe l’efface, toucher l’autre coûte un tour. Alignez trois signes en 30 tours.",
  ],
  icon: Castle,
  players: 2,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
