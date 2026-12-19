import { Sprout } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: ["Evolution", "Evolución", "Évolution"],
  rule: [
    "Line up four. Place a seed or move. Pieces age at the start of your turn. At age 2 they step one square in any direction. At 4 they can also capture.",
    "Alinea cuatro. Planta o mueve. Tus fichas envejecen al inicio del turno. A los 2 avanzan una casilla en cualquier dirección. A los 4 también capturan.",
    "Alignez quatre pièces. Plantez ou déplacez. Vos pièces vieillissent au début de votre tour. À 2 elles avancent d’une case dans toute direction. À 4 elles peuvent aussi capturer.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: Sprout,
  Play: (props) => <Board {...props} mode="evolution" />,
} satisfies ArcadeGame;
