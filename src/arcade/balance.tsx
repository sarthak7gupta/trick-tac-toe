import { Scale } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Grid } from "./physics/Grid";

export default {
  name: ["Balance", "Equilibrio", "Équilibre"],
  rule: [
    "Line up three. Each weight pulls toward its square. If the total torque exceeds 4, you lose even with a line.",
    "Alinea tres. Cada peso tira hacia su casilla. Si el momento supera 4, pierdes incluso con una línea.",
    "Alignez trois signes. Chaque poids tire vers sa case. Si le couple dépasse 4, vous perdez même avec une ligne.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: Scale,
  Play: (props) => <Grid {...props} mode="balance" />,
} satisfies ArcadeGame;
