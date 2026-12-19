import { Castle } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: ["Kingdoms", "Reinos", "Royaumes"],
  rule: [
    "Claim any first tile, then expand or raid across shared edges. A fort absorbs one raid. Most tiles after 24 turns or a deadlock wins.",
    "Empieza donde quieras y luego expande o asalta por lados contiguos. Un fuerte resiste un asalto. Gana quien tenga más casillas tras 24 turnos o un bloqueo.",
    "Commencez où vous voulez puis étendez votre royaume ou attaquez par les côtés. Un fort absorbe un raid. Dominez en nombre de cases après 24 tours ou en cas de blocage.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: Castle,
  Play: (props) => <Board {...props} mode="kingdoms" />,
} satisfies ArcadeGame;
