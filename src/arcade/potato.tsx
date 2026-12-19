import { TimerReset } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { blank, outcome, timedMove, turn } from "./social/rules";
import { Frame, Grid, type Props, Timer, useClock } from "./social/ui";

function Play({ c, finish }: Props) {
  const [end, start] = useState(0);
  const [b, set] = useState(() => blank());
  const win = outcome(b),
    ms = useClock(win ? 0 : end);
  const expired = end && !win && ms <= 0;
  const result = win || (expired ? timedMove(b, -1, 0).result : "");
  return (
    <Frame
      c={c}
      finish={finish}
      result={result}
      status={`${c.t("turn")} · ${turn(b)}`}
    >
      {!end ? (
        <button onClick={() => start(Date.now() + 10000)}>
          {c.t("start")}
        </button>
      ) : expired ? (
        <span>{c.t("timeExpired")}</span>
      ) : (
        !win && <Timer ms={ms} max={10000} />
      )}
      <Grid
        b={b}
        choose={
          end && !result
            ? (i) => set(timedMove(b, i, end - Date.now()).board)
            : undefined
        }
      />
    </Frame>
  );
}
export default {
  name: ["Hot Potato", "Patata caliente", "Patate chaude"],
  rule: [
    "Share one 10-second clock. Play three in a row or leave your rival on the clock at zero.",
    "Compartan 10 segundos. Alinea tres o deja a tu rival en turno al llegar a cero.",
    "Partagez 10 secondes. Alignez trois signes ou laissez la main à votre rival à zéro.",
  ],
  players: 2,
  minutes: 5,
  group: "social",
  icon: TimerReset,
  Play,
} satisfies ArcadeGame;
