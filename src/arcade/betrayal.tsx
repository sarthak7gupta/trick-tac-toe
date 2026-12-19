import { Handshake } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { alliance, blank, count, marks, partner, place } from "./social/rules";
import { Frame, Grid, local, type Props, seat } from "./social/ui";

function Play({ c, finish }: Props) {
  const [b, set] = useState(() => blank(4));
  const [last, remember] = useState(-1);
  const n = count(b),
    player = n % 4;
  const cells = last < 0 ? [] : alliance(b, last);
  const result =
    cells.length || n === 16 ? `${seat(c, (n - 1) % 4)} · ${b[last]}` : "";
  const t = local(c);
  return (
    <Frame
      c={c}
      finish={finish}
      result={result}
      status={`${seat(c, player)} · ${marks[player]}`}
    >
      {!result && (
        <div>
          {t("Your ally", "Tu aliado", "Votre allié")} · {seat(c, partner(n))}{" "}
          {marks[partner(n)]}
          <br />
          {t(
            "Moves until switch",
            "Jugadas hasta el cambio",
            "Coups avant échange",
          )}{" "}
          · {4 - player}
        </div>
      )}
      <Grid
        b={b}
        lit={cells}
        choose={
          result
            ? undefined
            : (i) => {
                set(place(b, i, marks[player]));
                remember(i);
              }
        }
      />
    </Frame>
  );
}
export default {
  name: ["Betrayal", "Traición", "Trahison"],
  rule: [
    "Four players change allies every four moves. Finish a line of three using your marks and/or your current ally’s. Only the finisher wins. If no line forms, the last move wins.",
    "Cuatro jugadores cambian de aliado cada cuatro turnos. Completa tres en línea con tus marcas o las de tu aliado actual. Solo gana quien completa la línea o, si no hay línea, la última casilla.",
    "Quatre joueurs changent d’allié tous les quatre coups. Alignez trois signes avec les vôtres ou ceux de votre allié actuel. Seul le joueur qui complète la ligne gagne, sinon la dernière case gagne.",
  ],
  players: 4,
  minutes: 5,
  group: "social",
  icon: Handshake,
  Play,
} satisfies ArcadeGame;
