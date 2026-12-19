import { VenetianMask } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import { ballot, coord, fresh, pick, result } from "./mind/rules";
import { Grid, Private, tr, useFinish } from "./mind/ui";

function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [count, start] = useState(0);
  const [spy, assign] = useState(-1);
  const [board, set] = useState(fresh);
  const [votes, vote] = useState<number[]>([]);
  const [round, next] = useState(0);
  const [show, reveal] = useState(false);
  const end = result(board);
  useFinish(end !== null, finish);
  const player = (i: number) => `${c.t("player")} ${i + 1}`;
  const role = t("Impostor", "Impostor", "Imposteur");
  function cast(i: number) {
    const all = [...votes, i];
    if (all.length < count) {
      vote(all);
      return;
    }
    set(ballot(board, all, spy, round));
    next(round + 1);
    vote([]);
    reveal(true);
  }
  return (
    <div className="mind">
      {!count ? (
        <>
          <strong>{t("Players", "Jugadores", "Joueurs")}</strong>
          <div className="mind-actions">
            {[3, 4, 5, 6].map((n) => (
              <button
                key={n}
                onClick={() => {
                  assign(pick(n));
                  start(n);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      ) : end !== null ? (
        <>
          <strong role="status">
            {end === 1
              ? t("Crew wins!", "¡Gana el equipo!", "L’équipe gagne !")
              : t(
                  "Impostor wins!",
                  "¡Gana el impostor!",
                  "L’imposteur gagne !",
                )}
          </strong>
          {role} · {player(spy)}
          <Grid board={board} />
        </>
      ) : show ? (
        <>
          <strong>
            {t("Round", "Ronda", "Manche")} {round}
          </strong>
          <Grid board={board} />
          <button onClick={() => reveal(false)}>
            {t("Discuss, then vote", "Debatid y votad", "Discutez puis votez")}
          </button>
        </>
      ) : (
        <Private key={votes.length} c={c} who={player(votes.length)}>
          <strong>
            {votes.length === spy
              ? `${role} · ${t("Block", "Bloquear", "Bloquer")} ◆`
              : t("Crew · Vote X", "Equipo · Vota X", "Équipe · Votez X")}
          </strong>
          <span>
            {t("Tie order starts at", "Desempate desde", "Priorité depuis")}{" "}
            {coord(round)}
          </span>
          <Grid board={board} play={cast} />
        </Private>
      )}
    </div>
  );
}
export default {
  name: ["The Impostor", "El impostor", "L’imposteur"],
  rule: [
    "Discuss a plan. Vote privately each round. Crew places X by most votes (ties follow reading order from the shown square, wrapping around). One hidden impostor blocks a square first, cancelling X there. Crew needs three in line before the board fills.",
    "Debatid y votad en secreto. El equipo coloca X por mayoría (empates por orden de lectura circular desde la casilla indicada). Un impostor oculto bloquea antes una casilla y anula X allí. Alinead tres antes de llenar el tablero.",
    "Discutez et votez en secret. L’équipe pose X à la majorité (égalité selon l’ordre de lecture circulaire depuis la case indiquée). Un imposteur bloque d’abord une case, y annulant X. Alignez trois X avant de remplir la grille.",
  ],
  icon: VenetianMask,
  players: 3,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
