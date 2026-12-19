import { Flame } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: ["Elemental", "Elementos", "Éléments"],
  rule: [
    "Line up four of your pieces. Place freely or capture the next enemy element in the cycle. Fire beats wind, wind beats earth, earth beats water and water beats fire.",
    "Alinea cuatro fichas tuyas. Coloca o captura el siguiente elemento rival del ciclo. Fuego vence al viento, viento a tierra, tierra a agua y agua a fuego.",
    "Alignez quatre de vos pièces. Posez ou capturez l’élément adverse suivant dans le cycle. Le feu bat le vent, le vent bat la terre, la terre bat l’eau et l’eau bat le feu.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: Flame,
  Play: (props) => <Board {...props} mode="elemental" />,
} satisfies ArcadeGame;
