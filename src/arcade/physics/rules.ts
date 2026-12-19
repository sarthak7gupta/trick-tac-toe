export type Side = "X" | "O";
export type Token = { id: number; side: Side; cell: number; mass: number };
export type Direction = "↑" | "→" | "↓" | "←";
export const directions: Direction[] = ["↑", "→", "↓", "←"];
export const actor = (turn: number): Side => (turn % 2 ? "O" : "X");
export const cells = Array.from({ length: 9 }, (_, i) => i);
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
export function outcome(tokens: Token[], expired = false) {
  const winners = (["X", "O"] as const).filter((side) =>
    lines.some((line) =>
      line.every((cell) =>
        tokens.some((t) => t.cell === cell && t.side === side),
      ),
    ),
  );
  return winners.length === 1
    ? winners[0]
    : winners.length || tokens.length === 9 || expired
      ? "draw"
      : null;
}
export function token(turn: number, cell: number, mass = 1): Token {
  return { side: actor(turn), cell, id: turn, mass };
}
export const weight = (turn: number) => [2, 1, 3, 2, 3, 1][turn % 6];
export function torque(board: Token[]) {
  return board.reduce(
    ({ x, y }, { mass, cell }) => ({
      x: x + mass * ((cell % 3) - 1),
      y: y + mass * (Math.floor(cell / 3) - 1),
    }),
    { x: 0, y: 0 },
  );
}
export function tipped(board: Token[]) {
  const { x, y } = torque(board);
  return Math.hypot(x, y) > 4;
}
export const forecast = (turn: number) =>
  directions[[1, 2, 3, 3, 0, 1, 0, 2, 1][turn % 9]];
// Ordered from the destination wall towards the launch edge.
export function lane(dir: Direction, i: number) {
  const path =
    dir === "↑" || dir === "↓"
      ? [i, i + 3, i + 6]
      : [3 * i, 3 * i + 1, 3 * i + 2];
  return dir === "↓" || dir === "→" ? path.reverse() : path;
}
export function drift(board: Token[], dir: Direction, i: number) {
  const path = lane(dir, i);
  const hit = path.reduce(
    (last, cell, index) => (board.some((t) => t.cell === cell) ? index : last),
    -1,
  );
  return path[hit + 1] as number | undefined;
}
export function slide(board: Token[], dir: Direction, steps = 2) {
  return [0, 1, 2].flatMap((i) => {
    const path = lane(dir, i);
    const row = path.flatMap((cell) => board.filter((t) => t.cell === cell));
    return row.map((t, index) => ({
      ...t,
      cell: path[Math.max(index, path.indexOf(t.cell) - steps)],
    }));
  });
}
export function swing(ms: number, row: number) {
  return Math.sin(ms * (0.002 + row * 0.00032) + row * 2.1) * 86;
}
export function target(offset: number) {
  return offset > 36 ? 0 : offset < -36 ? 2 : 1;
}
