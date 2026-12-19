import { Orbit } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Grid } from "./physics/Grid";

export default {
  name: ["Zero Gravity", "Gravedad cero", "Apesanteur"],
  rule: [
    "Choose a heading and tap a landing arrow. Your mark drifts from the opposite edge until blocked. Line up three.",
    "Elige rumbo y toca una flecha. Tu ficha viaja desde el borde opuesto hasta chocar. Alinea tres.",
    "Choisissez un cap et touchez une flèche. Votre signe dérive du bord opposé jusqu’au premier obstacle. Alignez trois.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: Orbit,
  Play: (props) => <Grid {...props} mode="zero" />,
} satisfies ArcadeGame;
