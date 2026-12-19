import { CircleDot } from "lucide-react";
import { useEffect, useState } from "react";
import type { ArcadeGame } from "../arcade";
import { blank, cursor, outcome, place, turn } from "./social/rules";
import { Frame, Grid, local, type Props } from "./social/ui";

function Play({ c, finish }: Props) {
  const [b, set] = useState(() => blank());
  const [step, tick] = useState(0);
  const result = outcome(b),
    target = cursor(b, step);
  useEffect(() => {
    if (result) return;
    const id = setInterval(() => tick((s) => s + 1), 900);
    return () => clearInterval(id);
  }, [result]);
  return (
    <Frame
      c={c}
      finish={finish}
      result={result}
      status={`${c.t("turn")} · ${turn(b)}`}
    >
      <Grid b={b} lit={result ? undefined : [target]} />
      {!result && (
        <button style={{ width: "100%" }} onClick={() => set(place(b, target))}>
          {local(c)("Stamp", "Marcar", "Marquer")} {turn(b)} · {target + 1}
        </button>
      )}
    </Frame>
  );
}
export default {
  name: ["One Button", "Un botón", "Un bouton"],
  rule: [
    "The cursor cycles through open squares. Press the button when it reaches your target. First to three in a row wins.",
    "El cursor recorre las casillas libres. Pulsa cuando llegue a tu objetivo. Alinea tres para ganar.",
    "Le curseur parcourt les cases libres. Appuyez sur le bouton à la bonne case. Alignez trois pour gagner.",
  ],
  players: 2,
  minutes: 5,
  group: "social",
  icon: CircleDot,
  Play,
} satisfies ArcadeGame;
