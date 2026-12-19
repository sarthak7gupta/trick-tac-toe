import { Move } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Grid } from "./physics/Grid";

export default {
  name: ["Tilt", "Inclinación", "Inclinaison"],
  rule: [
    "Choose a direction, then place a mark. All marks slide to that wall. Line up three after the slide.",
    "Elige dirección y coloca una ficha. Todas se deslizan hasta esa pared. Alinea tres al parar.",
    "Choisissez un sens et jouez. Tous les signes glissent vers ce bord. Alignez trois à l’arrêt.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: Move,
  Play: (props) => <Grid {...props} mode="tilt" />,
} satisfies ArcadeGame;
