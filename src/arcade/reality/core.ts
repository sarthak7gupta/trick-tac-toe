export type Side = "X" | "O";
export type Cell = Side | "" | "XO";
export type Result = Side | "draw" | "";
export type Board = Cell[];
export const blank = (n = 9): Board => Array<Cell>(n).fill("");
export const other = (s: Side): Side => (s === "X" ? "O" : "X");
export const put = (b: Board, i: number, s: Cell): Board =>
  b.map((v, k) => (k === i ? s : v));
export function square(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  return [
    ...a.map((r) => a.map((c) => r * n + c)),
    ...a.map((c) => a.map((r) => r * n + c)),
    a.map((i) => i * (n + 1)),
    a.map((i) => (i + 1) * (n - 1)),
  ];
}
export const lines = square(3);
export function outcome(board: Board, paths = lines): Result {
  const has = (s: Side) =>
    paths.some((path) => path.every((i) => board[i].includes(s)));
  const x = has("X"),
    o = has("O");
  return x && o ? "draw" : x ? "X" : o ? "O" : board.includes("") ? "" : "draw";
}
