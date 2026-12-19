import { Music } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { blank, count, outcome, owner, place } from "./social/rules";
import { Frame, Grid, local, type Props, seat } from "./social/ui";

function Play({ c, finish }: Props) {
  const [b, set] = useState(() => blank());
  const n = count(b),
    who = n % 2,
    result = outcome(b);
  return (
    <Frame
      c={c}
      finish={finish}
      result={
        result && result !== "draw" ? `${seat(c, 1 - who)} · ${result}` : result
      }
      status={`${seat(c, who)} · ${owner(n, who)}`}
    >
      {!result && (
        <div>
          {[0, 1].map((i) => `${seat(c, i)} = ${owner(n, i)}`).join("  /  ")}
          <br />
          {local(c)(
            "Moves until swap",
            "Jugadas hasta el cambio",
            "Coups avant échange",
          )}{" "}
          · {2 - who}
        </div>
      )}
      <Grid
        b={b}
        choose={result ? undefined : (i) => set(place(b, i, owner(n, who)))}
      />
    </Frame>
  );
}
export default {
  name: ["Musical Chairs", "Sillas musicales", "Chaises musicales"],
  rule: [
    "Alternate seats. Every two moves swap all X and O ownership. Complete three before the swap to win.",
    "Alternen turnos. Cada dos jugadas intercambien las X y O. Gana quien alinee tres antes del cambio.",
    "Jouez à tour de rôle. Échangez les X et O tous les deux coups. Alignez trois avant l’échange pour gagner.",
  ],
  players: 2,
  minutes: 5,
  group: "social",
  icon: Music,
  Play,
} satisfies ArcadeGame;
