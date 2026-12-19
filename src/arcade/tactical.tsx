import { Layers } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: ["Tactical Tic Tac Toe", "Tres en raya táctico", "Morpion tactique"],
  rule: [
    "Line up four. Place or spend one card from your hand of three. Shield blocks attacks, teleport moves anywhere, duplicate copies next door, destroy removes and steal converts. Each card appears once.",
    "Alinea cuatro. Coloca o usa una de tres cartas. Escudo protege, teletransporte mueve a cualquier lugar, duplicar copia al lado, destruir elimina y robar convierte. Cada carta aparece una vez.",
    "Alignez quatre signes. Posez ou jouez une carte sur trois. Le bouclier protège, la téléportation déplace partout, la copie va à côté. Détruisez ou volez une pièce adverse. Chaque carte est unique.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: Layers,
  Play: (props) => <Board {...props} mode="tactical" />,
} satisfies ArcadeGame;
