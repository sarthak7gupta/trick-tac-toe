import { Crosshair } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Table } from "./physics/Table";

export default {
  name: ["Slingshot", "Tirachinas", "Lance-pierre"],
  rule: [
    "Pull back and release. Bank off side rails and knock rivals out. Nearest to each center scores. Line up three in 18 shots.",
    "Tira y suelta. Rebota en los lados y expulsa rivales. Puntúa la ficha más cercana al centro. Alinea tres en 18 tiros.",
    "Tirez et relâchez. Utilisez les bandes pour éjecter les pions. Le plus proche du centre prend la case. Alignez trois en 18 tirs.",
  ],
  players: 2,
  minutes: 5,
  group: "physics",
  icon: Crosshair,
  Play: (props) => <Table {...props} mode="slingshot" />,
} satisfies ArcadeGame;
