import { Gavel } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame, ArcadeProps } from "../arcade";
import { coord, fresh, mark, put, result, settle } from "./mind/rules";
import { Grid, Private, Round, tr, useFinish } from "./mind/ui";

function Play({ c, finish }: ArcadeProps) {
  const t = tr(c);
  const [board, set] = useState(fresh);
  const [bank, pay] = useState([100, 100]);
  const [first, turn] = useState(1);
  const [lot, choose] = useState(-1);
  const [a, seal] = useState(-1);
  const [bid, change] = useState(0);
  const [last, report] = useState("");
  const end = result(board);
  useFinish(end !== null, finish);
  const p = a < 0 ? first : 3 - first;
  function submit() {
    change(0);
    if (a < 0) {
      seal(bid);
      return;
    }
    const settled = settle(bank, first, a, bid);
    report(
      [
        coord(lot),
        mark(first),
        a,
        "·",
        mark(p),
        bid,
        "→",
        mark(settled.winner),
      ].join(" "),
    );
    set(put(board, lot, settled.winner));
    pay(settled.bank);
    turn(3 - first);
    seal(-1);
    choose(-1);
  }
  return (
    <Round c={c} outcome={end}>
      <span>
        {t("Coins", "Monedas", "Pièces")} · X {bank[0]} / O {bank[1]}
      </span>
      {last && <span role="status">{last}</span>}
      {lot < 0 ? (
        <>
          {end === null && (
            <strong>
              {mark(first)} ·{" "}
              {t("Choose a lot", "Elige una casilla", "Choisissez une case")}
            </strong>
          )}
          <Grid board={board} play={end === null ? choose : undefined} />
        </>
      ) : (
        <Private c={c} who={mark(p)} key={p}>
          <strong>
            {mark(p)} · {coord(lot)} · {bid}
          </strong>
          <Grid board={board} highlight={[lot]} />
          <input
            aria-label={t("Bid", "Oferta", "Enchère")}
            type="range"
            min={0}
            max={bank[p - 1]}
            value={bid}
            onChange={(e) => change(Number(e.target.value))}
          />
          <div className="mind-actions">
            <button onClick={() => change(Math.max(0, bid - 1))}>−1</button>
            <button onClick={submit}>
              {t("Seal bid", "Pujar", "Miser")} · {bid}
            </button>
            <button onClick={() => change(Math.min(bank[p - 1], bid + 1))}>
              +1
            </button>
          </div>
        </Private>
      )}
    </Round>
  );
}
export default {
  name: ["Auction", "Subasta", "Enchères"],
  rule: [
    "Start with 100 coins each. Alternate choosing a square. Both bid secretly. Highest pays and claims it, with ties going to the chooser. Connect three.",
    "Con 100 monedas cada uno, turnaos para elegir casilla. Pujad en secreto. La oferta mayor paga y gana. Elige y ganas los empates. Alinea tres.",
    "Chacun a 100 pièces. Choisissez une case à tour de rôle. Misez en secret. La meilleure offre paie et gagne. À égalité, le choix de la case départage. Alignez trois signes.",
  ],
  icon: Gavel,
  players: 2,
  minutes: 5,
  group: "mind",
  Play,
} satisfies ArcadeGame;
