import { Scissors } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: [
    "Rock Paper Scissors",
    "Piedra, papel o tijeras",
    "Pierre, feuille, ciseaux",
  ],
  rule: [
    "Line up four of your signs. Play on a blank or replace a rival sign you beat. Rock crushes scissors, scissors cut paper, paper covers rock.",
    "Alinea cuatro fichas tuyas. Coloca o captura un signo rival más débil. Piedra rompe tijeras, tijeras cortan papel y papel cubre piedra.",
    "Alignez quatre de vos signes. Posez ou remplacez un signe adverse plus faible. La pierre bat les ciseaux, les ciseaux battent la feuille et la feuille bat la pierre.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: Scissors,
  Play: (props) => <Board {...props} mode="rps" />,
} satisfies ArcadeGame;
