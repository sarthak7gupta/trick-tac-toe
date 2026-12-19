import { Terminal } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: ["Programmer", "Programador", "Programmation"],
  rule: [
    "Secretly queue three empty tiles each, or all remaining. Run in simultaneous pairs. Clashes cancel and occupied targets skip. First line of four wins, simultaneous lines tie. On a full board or after eight rounds, most tiles wins.",
    "Elige en secreto tres casillas libres o las que queden. Se ejecutan por pares. Choques se anulan y ocupadas se omiten. Alinea cuatro primero o empata si ambos lo logran a la vez. Al llenar o tras ocho rondas gana la mayoría.",
    "Programmez en secret trois cases libres ou celles qui restent. Les ordres partent par paires. Les conflits s’annulent et les cases prises sont ignorées. Alignez quatre en premier, égalité si simultané. À grille pleine ou après huit manches, la majorité gagne.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: Terminal,
  Play: (props) => <Board {...props} mode="programmer" />,
} satisfies ArcadeGame;
