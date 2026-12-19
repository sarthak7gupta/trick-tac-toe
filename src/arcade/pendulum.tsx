import { Timer } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Grid } from "./physics/Grid";

export default {
  name: ["Pendulum", "Péndulo", "Pendule"],
  rule: [
    "Tap a swinging row to claim its highlighted square. Occupied squares let you retry. Line up three.",
    "Toca una fila oscilante para marcar la casilla resaltada. Si está ocupada, reintenta. Alinea tres.",
    "Touchez une rangée en mouvement pour prendre la case éclairée. Réessayez si elle est prise. Alignez trois.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: Timer,
  Play: (props) => <Grid {...props} mode="pendulum" />,
} satisfies ArcadeGame;
