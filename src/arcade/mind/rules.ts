export const fresh = () => Array<number>(9).fill(0);
export const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
export const aligned = (b: number[], p: number) =>
  lines.some((line) => line.every((i) => b[i] === p));
export const result = (b: number[]) =>
  aligned(b, 1)
    ? aligned(b, 2)
      ? 0
      : 1
    : aligned(b, 2)
      ? 2
      : b.includes(0)
        ? null
        : 0;
export const put = (b: number[], i: number, p: number) =>
  b.map((v, j) => (i === j ? p : v));
export const mark = (p: number) =>
  p === 1 ? "X" : p === 2 ? "O" : p === -1 ? "◆" : "";
export const coord = (i: number) => "ABC"[i % 3] + (1 + Math.floor(i / 3));
export const pick = (n: number) => Math.floor(Math.random() * n);
export function resolveClaim(p: number, bluff: boolean, challenge: boolean) {
  return {
    owner: challenge && bluff ? 3 - p : p,
    next: challenge && !bluff ? p : 3 - p,
  };
}
export const predict = (p: number, guess: number, move: number) =>
  guess === move ? 3 - p : p;
export function settle(bank: number[], first: number, a: number, b: number) {
  const winner = a >= b ? first : 3 - first;
  return {
    winner,
    bank: bank.map((coins, i) =>
      i + 1 === winner ? coins - Math.max(a, b) : coins,
    ),
  };
}
export const objectives = [
  [0, 2, 6, 8],
  [1, 3, 5, 7],
  [0, 2, 4, 6, 8],
  [1, 3, 4, 5, 7],
];
export function achieved(board: number[], p: number, goal: number) {
  return objectives[goal].filter((i) => board[i] === p).length >= 3;
}
export function inspect(p: number, spy: number, guess: number) {
  return spy === guess ? p : 3 - p;
}
export const release = (board: number[], held: number[]) =>
  board.map((v, i) => (held.includes(i) ? 2 - held.indexOf(i) : v));
export function recall(board: number[], p: number, i: number) {
  return board[i] === 0
    ? put(board, i, p)
    : board[i] === p
      ? put(board, i, 0)
      : board;
}
export function ballot(
  board: number[],
  votes: number[],
  spy: number,
  offset: number,
) {
  const blocked = votes[spy];
  const counts = fresh();
  votes.forEach((v, i) => {
    if (i !== spy) counts[v]++;
  });
  const target =
    (counts
      .slice(offset)
      .concat(counts.slice(0, offset))
      .indexOf(Math.max(...counts)) +
      offset) %
    9;
  const next = put(board, blocked, -1);
  return target === blocked ? next : put(next, target, 1);
}
