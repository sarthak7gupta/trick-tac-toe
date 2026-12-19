import { Crown } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Adventure } from "./tower/Adventure";

export default {
  name: ["Boss Battles", "Duelos de jefes", "Défis des boss"],
  rule: [
    "Choose a rival. Place X to connect three horizontally, vertically or diagonally before O. Your winning move beats any power.",
    "Elige rival. Alinea tres X en horizontal, vertical o diagonal antes que O. Tu jugada ganadora anula cualquier poder.",
    "Choisissez un adversaire. Alignez trois X horizontalement, verticalement ou en diagonale avant O. Votre coup gagnant prime sur les pouvoirs.",
  ],
  players: 1,
  minutes: 20,
  group: "adventure",
  icon: Crown,
  Play: (props) => <Adventure {...props} standalone />,
} satisfies ArcadeGame;
