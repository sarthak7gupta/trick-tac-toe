import { Gamepad2 } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { blank, count, outcome, place, shift, turn } from "./social/rules";
import { Frame, Grid, local, type Props, seat } from "./social/ui";

function Play({ c, finish }: Props) {
  const [b, set] = useState(() => blank());
  const [event, toggle] = useState(false);
  const result = outcome(b);
  const t = local(c);
  return (
    <Frame
      c={c}
      finish={finish}
      result={result === "draw" ? seat(c, 2) : result}
      status={
        event
          ? seat(c, 2) +
            " · " +
            t("Shift right", "Mover a la derecha", "Décaler à droite")
          : `${c.t("turn")} · ${turn(b)}`
      }
    >
      <Grid
        b={b}
        choose={
          result || event
            ? undefined
            : (i) => {
                set(place(b, i));
                toggle(count(b) % 2 === 1);
              }
        }
      />
      {event && !result && (
        <div className="soc-actions">
          {[0, 1, 2].map((r) => (
            <button
              key={r}
              onClick={() => {
                set(shift(b, r));
                toggle(false);
              }}
            >
              {t("Row", "Fila", "Ligne")} {r + 1} →
            </button>
          ))}
        </div>
      )}
    </Frame>
  );
}
export default {
  name: ["Chaos Controller", "Control del caos", "Maître du chaos"],
  rule: [
    "X and O race to three. After each pair of moves, player 3 slides one row right with wraparound. Player 3 wins a draw or simultaneous lines.",
    "X y O buscan alinear tres. Cada dos turnos, el jugador 3 gira una fila a la derecha. Gana si hay empate o dos líneas rivales simultáneas.",
    "X et O cherchent à aligner trois signes. Tous les deux coups, le joueur 3 fait tourner une ligne à droite. Il gagne en cas de nul ou de lignes adverses simultanées.",
  ],
  players: 3,
  minutes: 5,
  group: "social",
  icon: Gamepad2,
  Play,
} satisfies ArcadeGame;
