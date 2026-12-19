import { Network } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: ["Supply Lines", "Líneas de suministro", "Ravitaillement"],
  rule: [
    "Reach the opposite edge. Place on your home row (X top, O bottom) or extend by a shared side. Cut an adjacent rival to remove it and all troops disconnected from home.",
    "Llega al borde opuesto. Coloca en tu fila inicial (X arriba, O abajo) o avanza por lados. Corta una ficha rival contigua para eliminarla junto con las que pierdan conexión con su base.",
    "Atteignez le bord opposé. Posez sur votre base (X en haut, O en bas) ou prolongez par les côtés. Coupez une pièce voisine adverse pour l’éliminer avec les troupes isolées de leur base.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: Network,
  Play: (props) => <Board {...props} mode="supply" />,
} satisfies ArcadeGame;
