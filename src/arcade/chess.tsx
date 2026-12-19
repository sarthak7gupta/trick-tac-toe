import { ChessKnight } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import { Board } from "./tactics/Board";
export default {
  name: ["Chess Tac Toe", "Tres en raya de ajedrez", "Morpion échecs"],
  rule: [
    "Line up three. Place one of each piece, then move to empty squares. Rooks slide straight, bishops diagonally and knights jump in an L.",
    "Alinea tres. Coloca una pieza de cada tipo y luego mueve a casillas libres. Torre en recta, alfil en diagonal y caballo en L.",
    "Alignez trois pièces. Posez une pièce de chaque type puis déplacez-les vers une case libre. La tour va tout droit, le fou en diagonale et le cavalier saute en L.",
  ],
  players: 2,
  minutes: 5,
  group: "tactics",
  icon: ChessKnight,
  Play: (props) => <Board {...props} mode="chess" />,
} satisfies ArcadeGame;
