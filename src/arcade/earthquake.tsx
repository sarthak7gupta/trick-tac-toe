import { Activity } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Grid } from "./physics/Grid";

export default {
  name: ["Earthquake", "Terremoto", "Séisme"],
  rule: [
    "Place a mark. The first forecast arrow shakes all marks one space unless blocked. Line up three after the quake.",
    "Coloca una ficha. La primera flecha mueve todas una casilla si pueden. Alinea tres tras el temblor.",
    "Jouez un signe. La première flèche déplace chaque signe libre d’une case. Alignez trois après la secousse.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: Activity,
  Play: (props) => <Grid {...props} mode="earthquake" />,
} satisfies ArcadeGame;
