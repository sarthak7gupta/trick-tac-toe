import { Vote } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { ballot, blank, outcome, place, turn } from "./social/rules";
import { Frame, Grid, local, type Props } from "./social/ui";

function Play({ c, finish }: Props) {
  const [b, set] = useState(() => blank());
  const [votes, record] = useState<number[]>([]);
  const [ready, show] = useState(false);
  const result = outcome(b),
    t = local(c);
  function vote(i: number) {
    const next = [...votes, i];
    show(false);
    if (next.length === 3) {
      set(place(b, ballot(next)));
      record([]);
    } else record(next);
  }
  return (
    <Frame
      c={c}
      finish={finish}
      result={result}
      status={
        t("Team", "Equipo", "Équipe") +
        " " +
        turn(b) +
        " · " +
        t("Voter", "Votante", "Électeur") +
        " " +
        (votes.length + 1) +
        "/3"
      }
    >
      {result || ready ? (
        <Grid b={b} choose={result ? undefined : vote} />
      ) : (
        <button onClick={() => show(true)}>
          {t("Ready to vote", "Listo para votar", "Prêt à voter")}
        </button>
      )}
    </Frame>
  );
}
export default {
  name: ["Democracy", "Democracia", "Démocratie"],
  rule: [
    "Two teams of three. Pass the screen for three private votes per turn. The majority picks the square. If all differ, the first voter decides. Align three to win.",
    "Dos equipos de tres. Pasen la pantalla para tres votos privados por turno. Decide la mayoría. Si todos difieren, decide el primer voto. Alineen tres para ganar.",
    "Deux équipes de trois. Passez l’écran pour trois votes privés par tour. La majorité choisit la case. En cas d’égalité, le premier vote décide. Alignez trois pour gagner.",
  ],
  players: 6,
  minutes: 5,
  group: "social",
  icon: Vote,
  Play,
} satisfies ArcadeGame;
