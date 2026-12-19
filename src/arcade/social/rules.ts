export const marks = ["X", "O", "△", "◇"];
export const blank = (size = 3): string[] => Array(size * size).fill("");
export const count = (b: string[]) => b.filter(Boolean).length;
export const turn = (b: string[]) => marks[count(b) % 2];
export function place(b: string[], i: number, m = turn(b)) {
  return b[i] === "" ? b.map((v, j) => (i === j ? m : v)) : b;
}
export function line(
  b: string[],
  accept: (m: string) => boolean,
  through?: number,
) {
  const n = Math.sqrt(b.length);
  for (let i = 0; i < b.length; i++) {
    for (const d of [1, n, n + 1, n - 1]) {
      const cells = [i, i + d, i + 2 * d];
      if (
        cells[2] >= b.length ||
        (d === n - 1 ? i % n < 2 : d !== n && (i % n) + 2 >= n)
      )
        continue;
      if (
        (through === undefined || cells.includes(through)) &&
        cells.every((j) => accept(b[j]))
      )
        return cells;
    }
  }
  return [];
}
export const run = (b: string[], m: string) => line(b, (v) => v === m);
export function outcome(b: string[]) {
  const winners = marks.filter((m) => run(b, m).length);
  return winners.length === 1
    ? winners[0]
    : winners.length || !b.includes("")
      ? "draw"
      : "";
}
export function ballot(votes: number[]) {
  return (
    votes.find((v) => votes.filter((x) => v === x).length >= 2) ?? votes[0]
  );
}
export function partner(move: number) {
  return (move % 4) ^ [1, 2, 3][Math.floor(move / 4) % 3];
}
export function alliance(b: string[], last: number) {
  const ally = marks[partner(count(b) - 1)];
  return line(b, (m) => m === b[last] || m === ally, last);
}
export const owner = (move: number, seat: number) =>
  marks[seat ^ (Math.floor(move / 2) % 2)];
export function shift(b: string[], row: number) {
  return b.map((v, i) =>
    Math.floor(i / 3) === row ? b[row * 3 + ((i + 2) % 3)] : v,
  );
}
export function cursor(b: string[], step: number) {
  const free = b.flatMap((v, i) => (v ? [] : [i]));
  return free[step % free.length];
}
export function guided(b: string[], i: number) {
  const next = place(b, i, "X");
  if (next === b || outcome(next)) return next;
  const free = [4, 0, 8, 2, 6, 1, 3, 5, 7].filter((j) => !next[j]);
  for (const m of ["O", "X"]) {
    const j = free.find((k) => run(place(next, k, m), m).length);
    if (j !== undefined) return place(next, j, "O");
  }
  return place(next, free[0], "O");
}
export function timedMove(b: string[], i: number, remaining: number) {
  if (remaining <= 0) return { board: b, result: marks[1 - (count(b) % 2)] };
  const board = place(b, i);
  return { board, result: outcome(board) };
}
