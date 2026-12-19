import { Pointer } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Table } from "./physics/Table";

export default {
  name: ["Flick Tac Toe", "Tres en un toque", "Morpion pichenette"],
  rule: [
    "Swipe up to bump discs off the board. Closest to each center owns it. Line up three in 18 shots.",
    "Desliza hacia arriba para expulsar fichas. Gana cada casilla la más cercana al centro. Alinea tres en 18 tiros.",
    "Glissez vers le haut pour éjecter les pions. Le plus proche du centre prend la case. Alignez trois en 18 tirs.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: Pointer,
  Play: (props) => <Table {...props} mode="flick" />,
} satisfies ArcadeGame;
