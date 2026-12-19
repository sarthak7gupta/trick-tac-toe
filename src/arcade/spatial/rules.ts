export type Point = [number, number];
export type Mark = "X" | "O";
export type State = {
  cells: (Mark | null)[];
  turn: Mark;
  moves: number;
  line?: number[];
  winner?: Mark | "draw";
  last?: number;
  phase: number;
};
export type Board = {
  size: number;
  targets: (phase: number) => number[][];
  open?: (i: number, phase: number) => boolean;
};
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const polar = (r: number, a: number): Point => [
  200 + r * Math.sin(a),
  200 - r * Math.cos(a),
];
export const tau = 2 * Math.PI;
export function start(board: Board): State {
  return { cells: Array(board.size).fill(null), turn: "X", moves: 0, phase: 0 };
}
export function move(board: Board, s: State, i: number): State {
  if (s.winner || s.cells[i] !== null || board.open?.(i, s.phase) === false)
    return s;
  const cells = s.cells.slice();
  cells[i] = s.turn;
  const next: State = {
    cells,
    moves: s.moves + 1,
    turn: s.turn === "X" ? "O" : "X",
    last: i,
    phase: s.phase,
  };
  for (const phase of [s.phase, next.moves]) {
    next.phase = phase;
    const targets = board.targets(phase);
    for (const mark of [s.turn, next.turn]) {
      const line = targets.find((path) => path.every((j) => cells[j] === mark));
      if (line) return { ...next, line, winner: mark };
    }
  }
  if (next.moves === board.size) next.winner = "draw";
  return next;
}
export function gridLines(diagonal: boolean) {
  return range(25).flatMap((i) =>
    (diagonal ? [1, 5, 6, 4] : [1, 5]).flatMap((d) => {
      const end = i + 2 * d;
      return end < 25 && Math.abs((end % 5) - (i % 5)) <= 2
        ? [[i, i + d, end]]
        : [];
    }),
  );
}
export function circuits(columns: number, twisted = false) {
  return [
    ...range(columns).map((i) => [i, i + columns, i + 2 * columns]),
    ...range(3 * columns).map((i) =>
      range(3).map((k) => {
        const x = (i % columns) + k,
          y = Math.floor(i / columns);
        return (x % columns) + columns * (twisted && x >= columns ? 2 - y : y);
      }),
    ),
  ];
}
