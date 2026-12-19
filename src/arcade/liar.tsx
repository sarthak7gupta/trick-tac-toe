import { Drama } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import { coord, fresh, mark, put, resolveClaim, result } from "./mind/rules";
import { Grid, Private, Round, tr, useFinish } from "./mind/ui";

function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [board, set] = useState(fresh);
  const [p, turn] = useState(1);
  const [cards, spend] = useState([2, 2]);
  const [cell, select] = useState(-1);
  const [secret, seal] = useState<boolean | null>(null);
  const [last, report] = useState("");
  const end = result(board);
  useFinish(end !== null, finish);
  function respond(challenge: boolean) {
    const { owner, next } = resolveClaim(p, !!secret, challenge);
    if (!secret) spend(cards.map((n, i) => (i === p - 1 ? n - 1 : n)));
    report(
      [
        coord(cell),
        secret ? t("Bluff", "Farol", "Bluff") : t("Truth", "Verdad", "Vérité"),
        challenge
          ? t("Challenged", "Desafío", "Contesté")
          : t("Accepted", "Aceptado", "Accepté"),
        "→",
        mark(owner),
      ].join(" "),
    );
    set(put(board, cell, owner));
    turn(next);
    seal(null);
    select(-1);
  }
  return (
    <Round c={c} outcome={end}>
      {last && <span role="status">{last}</span>}
      {end !== null ? (
        <Grid board={board} />
      ) : secret === null ? (
        <Private c={c} key="claim" who={mark(p)}>
          <strong>
            {mark(p)} ·{" "}
            {t("Pick a square", "Elige casilla", "Choisissez une case")}
          </strong>
          <Grid board={board} play={select} highlight={[cell]} />
          {cell >= 0 && (
            <div className="mind-actions">
              {cards[p - 1] > 0 && (
                <button onClick={() => seal(false)}>
                  {t("Truth", "Verdad", "Vérité")} × {cards[p - 1]}
                </button>
              )}
              <button onClick={() => seal(true)}>
                {t("Bluff", "Farol", "Bluff")}
              </button>
            </div>
          )}
        </Private>
      ) : (
        <Private c={c} key="respond" who={mark(3 - p)}>
          <strong>
            {mark(p)} · {coord(cell)} ?
          </strong>
          <Grid board={board} highlight={[cell]} />
          <div className="mind-actions">
            <button onClick={() => respond(false)}>
              {t("Accept", "Aceptar", "Accepter")}
            </button>
            <button onClick={() => respond(true)}>
              {t("Challenge", "Desafiar", "Contester")}
            </button>
          </div>
        </Private>
      )}
    </Round>
  );
}
export default {
  name: ["Liar’s Tic Tac Toe", "Tres en raya mentiroso", "Morpion menteur"],
  rule: [
    "Claim a square face down with one of two truths or unlimited bluffs. Accept to grant it, or challenge to steal a bluff. A challenged truth grants another turn. Line up three.",
    "Reclama una casilla boca abajo con dos verdades o faroles ilimitados. Acepta o desafía para robar un farol. Desafiar una verdad da otro turno al rival. Alinea tres.",
    "Revendiquez une case face cachée avec deux vérités ou des bluffs illimités. Acceptez ou contestez pour voler un bluff. Une vérité contestée fait rejouer. Alignez trois signes.",
  ],
  icon: Drama,
  players: 2,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
