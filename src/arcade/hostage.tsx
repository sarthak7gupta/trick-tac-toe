import { Handshake } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import { coord, fresh, mark, put, release, result } from "./mind/rules";
import { Grid, Round, tr, useFinish } from "./mind/ui";

function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [board, set] = useState(fresh);
  const [held, capture] = useState([-1, -1]);
  const [p, turn] = useState(1);
  const [trade, offer] = useState<"open" | "pending" | "closed">("open");
  const [last, report] = useState("");
  const end = result(board);
  useFinish(end !== null, finish);
  function play(i: number) {
    if (board[i]) {
      capture(held.map((v, j) => (j === p - 1 ? i : v)));
      set(put(board, i, -1));
      report(`${mark(p)} · ${t("Captured", "Captura", "Capture")} ${coord(i)}`);
    } else {
      set(put(board, i, p));
      report("");
    }
    turn(3 - p);
  }
  function decide(yes: boolean) {
    if (yes) set(release(board, held));
    offer("closed");
    report(
      yes
        ? t("Both returned", "Ambas liberadas", "Libération mutuelle")
        : t("Trade refused", "Intercambio rechazado", "Échange refusé"),
    );
  }
  const canTake = held[p - 1] < 0 && board.includes(3 - p);
  return (
    <Round c={c} outcome={end}>
      {last && <span role="status">{last}</span>}
      {end === null &&
        (trade === "pending" ? (
          <>
            <strong>
              {mark(3 - p)} ·{" "}
              {t("Release both?", "¿Liberar ambas?", "Libérer les deux ?")}
            </strong>
            <div className="mind-actions">
              <button onClick={() => decide(true)}>
                {t("Accept", "Aceptar", "Accepter")}
              </button>
              <button onClick={() => decide(false)}>
                {t("Refuse", "Rechazar", "Refuser")}
              </button>
            </div>
          </>
        ) : (
          <>
            <strong>
              {mark(p)} · {c.t("turn")}
            </strong>
            {canTake && (
              <span>
                {t(
                  "Pick an enemy mark to capture it or play an empty square.",
                  "Captura una ficha rival o juega en una casilla libre.",
                  "Capturez un signe adverse ou jouez une case libre.",
                )}
              </span>
            )}
            {trade === "open" && !held.includes(-1) && (
              <button onClick={() => offer("pending")}>
                {t(
                  "Offer exchange",
                  "Proponer intercambio",
                  "Proposer un échange",
                )}
              </button>
            )}
          </>
        ))}
      <Grid
        board={board}
        play={end === null && trade !== "pending" ? play : undefined}
        allow={(i) => !board[i] || (canTake && board[i] === 3 - p)}
      />
      {held.map((v, i) =>
        v >= 0 && board[v] === -1 ? (
          <span key={v}>
            ◆ {coord(v)} · {mark(2 - i)}
          </span>
        ) : null,
      )}
    </Round>
  );
}
export default {
  name: ["Hostage", "Rehenes", "Otages"],
  rule: [
    "Line up three. Once each, spend a turn locking an enemy mark. When both are held, either player can propose a single exchange before moving. Agreement restores both in place.",
    "Alinea tres. Una vez por jugador, usa un turno para bloquear una ficha rival. Con dos cautivas, cualquiera puede proponer un único intercambio antes de jugar. Si se acepta, ambas vuelven a su sitio.",
    "Alignez trois signes. Chacun peut consacrer un tour à bloquer un signe adverse. Avec deux otages, proposez un seul échange avant de jouer. Un accord rétablit les deux signes.",
  ],
  icon: Handshake,
  players: 2,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
