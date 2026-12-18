export const modes = [
  "classic",
  "triple",
  "corners",
  "teams",
  "royale",
  "battle",
] as const;
export type Mode = (typeof modes)[number];
export const counts: Record<Mode, number[]> = {
  classic: [2],
  triple: [3],
  corners: [4],
  teams: [4],
  royale: [2, 3, 4],
  battle: [3, 4, 5, 6],
};
const widths = {
  classic: 3,
  triple: 5,
  corners: 5,
  teams: 3,
  royale: 3,
  battle: 7,
};
export type Board = {
  mode: Mode;
  width: number;
  seats: number;
  cells: number[][];
  first: number;
  turn: number;
  active: number[];
  laps: number;
  inset: number;
  winner: number | null;
  line: number[];
};
export function board(mode: Mode, seats = counts[mode][0], starter = 0): Board {
  if (!counts[mode].includes(seats))
    throw new RangeError("Invalid player count");
  const width = widths[mode];
  const cells = Array.from({ length: width ** 2 }, () =>
    Array<number>(mode === "royale" ? 3 : 1).fill(-1),
  );
  if (mode === "corners")
    [0, 4, 24, 20].forEach((p, i) => {
      cells[p][0] = i;
    });
  return {
    mode,
    width,
    seats,
    cells,
    first: starter,
    turn: starter,
    active: Array.from({ length: seats }, (_, i) => (i + starter) % seats),
    laps: 0,
    inset: 0,
    winner: null,
    line: [],
  };
}
export function side(b: Board, seat: number) {
  return b.mode === "teams" ? seat % 2 : seat;
}
export function edge(width: number, i: number) {
  const x = i % width,
    y = Math.floor(i / width);
  return Math.min(x, y, width - 1 - x, width - 1 - y);
}
function victory(b: Board, i: number, mark: number) {
  const { width: w, mode, cells } = b;
  const x = i % w,
    y = Math.floor(i / w);
  if (mode === "royale" && cells[i].every((v) => v === mark)) return [i];
  const n = mode === "triple" || mode === "corners" ? 4 : 3;
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ]) {
    for (let offset = 0; offset < n; offset++) {
      const a = x - offset * dx,
        d = y - offset * dy;
      if (
        a < 0 ||
        a + (n - 1) * dx >= w ||
        d < 0 ||
        d >= w ||
        d + (n - 1) * dy < 0 ||
        d + (n - 1) * dy >= w
      )
        continue;
      const line = Array.from(
        { length: n },
        (_, k) => (d + k * dy) * w + a + k * dx,
      );
      if (
        cells[i].some((_, size) =>
          line.every((j) => cells[j][size] === mark),
        ) ||
        (mode === "royale" &&
          (line.every((j, k) => cells[j][k] === mark) ||
            line.every((j, k) => cells[j][2 - k] === mark)))
      )
        return line;
    }
  }
  return [];
}
export function place(prev: Board, i: number, size = 0): Board {
  if (
    prev.winner !== null ||
    prev.cells[i]?.[size] !== -1 ||
    edge(prev.width, i) < prev.inset
  )
    return prev;
  const b = { ...prev, cells: prev.cells.slice() };
  const mark = side(b, b.turn);
  b.cells[i] = b.cells[i].slice();
  b.cells[i][size] = mark;
  b.line = victory(b, i, mark);
  if (b.line.length) {
    if (b.mode !== "battle" || b.active.length === 2)
      return { ...b, winner: mark };
    // A completed line knocks out the next surviving opponent. Spend the
    // line as well, so it cannot eliminate anyone twice.
    const out = b.active[(b.active.indexOf(mark) + 1) % b.active.length];
    b.active = b.active.filter((p) => p !== out);
    b.cells = b.cells.map((cell, p) =>
      cell[0] === out || b.line.includes(p) ? [-1] : cell,
    );
    b.line = [];
  }
  const count = b.active.length;
  const next = b.active.indexOf(b.turn) + 1;
  if (next === b.active.length) {
    b.laps++;
    if (b.mode === "battle" && b.laps % 2 === 0 && b.inset < 2) {
      b.inset++;
      b.cells = b.cells.map((cell, j) =>
        edge(b.width, j) < b.inset ? [-1] : cell,
      );
      b.active = b.active.filter((p) => b.cells.some((cell) => cell[0] === p));
      if (b.active.length <= 1) return { ...b, winner: b.active[0] ?? -1 };
    }
  }
  b.turn = b.active[next === count ? 0 : next];
  if (
    !b.cells.some((cell, j) => edge(b.width, j) >= b.inset && cell.includes(-1))
  )
    b.winner = -1;
  return b;
}

// Each heat produces one finalist. Team entries represent pairs, not seats.
export function bracket(mode: Mode, seats: number, winners: number[]) {
  const n = mode === "teams" ? 2 : seats;
  const heats = Array.from({ length: n }, (_, k) =>
    Array.from({ length: n }, (_, j) => k * n + j),
  );
  return [...heats, winners.slice(0, n)];
}
