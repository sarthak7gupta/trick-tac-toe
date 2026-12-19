import { CircleDot } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Table } from "./physics/Table";

export default {
  name: ["Pinball", "Pinball", "Flipper"],
  rule: [
    "Aim through the pegs and spring bumpers. Balls stack in the nearest open column. Line up three.",
    "Apunta entre clavijas y rebotes. Las bolas caen en la columna libre más cercana. Alinea tres.",
    "Visez entre les plots et les butoirs. Les billes s’empilent dans la colonne libre la plus proche. Alignez trois.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: CircleDot,
  Play: (props) => <Table {...props} mode="pinball" />,
} satisfies ArcadeGame;
