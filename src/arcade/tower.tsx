import { Castle } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Adventure } from "./tower/Adventure";

export default {
  name: [
    "Roguelike · The Tower",
    "Roguelike · La torre",
    "Roguelike · La tour",
  ],
  rule: [
    "Connect three as X in any direction. Climb 20 floors with three lives. A loss costs one life, a draw lets you retry. Choose a reward after each win. At zero lives the run ends.",
    "Alinea tres X en cualquier dirección. Sube 20 pisos con tres vidas. Pierdes una por derrota. Los empates se repiten. Elige un premio al ganar. Sin vidas termina la partida.",
    "Alignez trois X dans toute direction. Grimpez 20 étages avec trois vies. Une défaite coûte une vie, une égalité se rejoue. Choisissez un bonus après chaque victoire. À zéro vie, la partie se termine.",
  ],
  players: 1,
  minutes: 20,
  group: "adventure",
  icon: Castle,
  Play: Adventure,
} satisfies ArcadeGame;
