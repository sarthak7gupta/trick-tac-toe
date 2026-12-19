import { FoldHorizontal } from "lucide-react";
import type { ArcadeGame } from "../arcade";
import {
  type Board,
  blank,
  other,
  outcome,
  put,
  type Result,
  type Side,
} from "./reality/core";
import { Frame, Grid, tr, useMatch } from "./reality/ui";

export const paper = {
  board: blank(18),
  turn: "X" as Side,
  result: "" as Result,
};
export const crease = (i: number) =>
  Math.floor(i / 6) * 3 + Math.min(i % 6, 5 - (i % 6));
export function fold(b: Board) {
  const flat = blank();
  b.forEach((v, i) => {
    const j = crease(i);
    if (v) flat[j] = flat[j] && flat[j] !== v ? "XO" : v;
  });
  return flat;
}
export function press(s: typeof paper, i: number) {
  if (s.result || s.board[i] !== "") return s;
  let board = put(s.board, i, s.turn);
  if (board.length === 18 && board.filter(Boolean).length === 6)
    board = fold(board);
  return {
    board,
    turn: other(s.turn),
    result: board.length === 9 ? outcome(board) : ("" as Result),
  };
}
export default {
  name: ["Folding Paper", "Papel plegado", "Papier plié"],
  rule: [
    "After six moves the right half folds onto the left. Matching numbers overlap. Mixed squares count for both. Line up three after folding. Simultaneous lines draw.",
    "Tras seis jugadas la derecha se pliega sobre la izquierda. Los números iguales se superponen. Las casillas mixtas cuentan para ambos. Alinea tres tras el pliegue. Dos líneas rivales empatan.",
    "Après six coups, la droite se replie sur la gauche. Les mêmes numéros se superposent. Les cases mixtes comptent pour les deux. Alignez trois marques après le pli. Deux lignes adverses font match nul.",
  ],
  players: 2,
  minutes: 5,
  group: "reality",
  icon: FoldHorizontal,
  Play({ c, finish }) {
    const [s, play] = useMatch(paper, finish);
    const open = s.board.length === 18;
    return (
      <Frame
        c={c}
        {...s}
        note={
          open
            ? tr(
                c,
                "Moves to fold",
                "Jugadas hasta el pliegue",
                "Coups avant le pli",
              ) +
              " · " +
              (6 - s.board.filter(Boolean).length)
            : `XO · ${tr(c, "Shared", "Compartida", "Partagée")}`
        }
      >
        <div className={open ? "rv-wide" : "rv-fold"}>
          <Grid
            board={s.board}
            cols={open ? 6 : 3}
            glow={(i) => (open ? i % 6 >= 3 : s.board[i] === "XO")}
            tag={(i) => (open ? String(crease(i) + 1) : "")}
            click={!s.result ? (i) => play(press(s, i)) : undefined}
          />
        </div>
      </Frame>
    );
  },
} satisfies ArcadeGame;
