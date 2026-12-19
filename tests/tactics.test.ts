import { expect, it } from "vitest";
import {
  limit,
  line,
  type Mode,
  mark,
  moves,
  play,
  resolve,
  score,
  start,
} from "../src/arcade/tactics/rules";

it("spends one card, draws the next and protects shields from attacks", () => {
  const g = start("tactical");
  g.deck.X = ["shield", "duplicate", "teleport", "destroy", "steal"];
  g.deck.O = ["destroy", "steal"];
  g.board[0] = mark("X");
  const protectedGame = play(g, { action: "shield", to: 0 });
  expect(protectedGame.deck.X).toEqual([
    "duplicate",
    "teleport",
    "destroy",
    "steal",
  ]);
  expect(moves(protectedGame).every((m) => m.to !== 0)).toBe(true);
  expect(g.board[0]?.kind).toBe("place");
  expect(play(g, { action: "duplicate", from: 0, to: 5 })).toBe(g);
  expect(score(play(g, { action: "duplicate", from: 0, to: 4 }), "X")).toBe(2);
  expect(play(g, { action: "teleport", from: 0, to: 15 }).board[0]).toBeNull();
  g.turn = "O";
  expect(play(g, { action: "destroy", to: 0 }).board[0]).toBeNull();
  expect(play(g, { action: "steal", to: 0 }).board[0]?.side).toBe("O");
});
it("fortifications absorb one paid raid and territory decides the final count", () => {
  const g = start("kingdoms");
  g.board[0] = mark("X");
  g.board[1] = mark("O");
  g.board[2] = mark("O");
  g.coins.O = 3;
  g.ply = 22;
  const fortified = play(g, { action: "fort", to: 0 });
  expect(fortified.coins.X).toBe(0);
  const end = play(fortified, { action: "raid", to: 0 });
  expect(end.board[0]).toEqual(mark("X"));
  expect(end.coins.O).toBe(0);
  expect(end.result).toBe("O");
});
it("enforces chess paths, knight jumps and diagonal wins", () => {
  const g = start("chess");
  g.board[0] = mark("X", "rook");
  g.board[1] = mark("X", "knight");
  expect(play(g, { action: "rook", to: 7 })).toBe(g);
  g.board[6] = mark("X", "bishop");
  expect(play(g, { action: "move", from: 0, to: 2 })).toBe(g);
  expect(play(g, { action: "move", from: 1, to: 10 }).board[10]?.kind).toBe(
    "knight",
  );
  expect(play(g, { action: "move", from: 6, to: 9 }).board[9]?.kind).toBe(
    "bishop",
  );
  g.board[6] = null;
  g.board[5] = mark("X", "bishop");
  expect(play(g, { action: "move", from: 1, to: 10 }).result).toBe("X");
});
it("only permits winning captures in each cycle", () => {
  const g = start("rps");
  g.board[1] = mark("O", "rock");
  expect(play(g, { action: "scissors", to: 1 })).toBe(g);
  expect(play(g, { action: "paper", to: 1 }).board[1]?.side).toBe("X");
  const e = start("elemental");
  e.board[1] = mark("O", "fire");
  expect(play(e, { action: "earth", to: 1 })).toBe(e);
  expect(play(e, { action: "water", to: 1 }).board[1]?.side).toBe("X");
});
it("ages once per personal turn and unlocks stepping before capture", () => {
  let g = start("evolution");
  for (const to of [0, 1, 8, 9]) g = play(g, { action: "place", to });
  expect(g.board[0]?.age).toBe(2);
  expect(play(g, { action: "move", from: 0, to: 4 }).board[4]?.age).toBe(2);
  expect(play(g, { action: "move", from: 0, to: 1 })).toBe(g);
  for (const to of [10, 12, 14, 15]) g = play(g, { action: "place", to });
  expect(play(g, { action: "move", from: 0, to: 1 }).board[1]?.side).toBe("X");
});
it("cuts only disconnected branches and wins by reaching the far edge", () => {
  const g = start("supply");
  for (const i of [0, 5, 10, 15]) g.board[i] = mark("X");
  for (const i of [21, 16, 11, 6, 22]) g.board[i] = mark("O");
  expect(
    play(g, { action: "cut", to: 16 }).board.filter((p) => p?.side === "O"),
  ).toHaveLength(2);
  expect(play(g, { action: "place", to: 20 }).result).toBe("X");
  expect(play(g, { action: "place", to: 14 })).toBe(g);
});
it("resolves in pairs, cancels clashes, skips taken targets and rejects duplicate commands", () => {
  const g = start("programmer");
  expect(resolve(g, [0, 0, 1], [3, 2, 1])).toBe(g);
  const next = resolve(g, [0, 1, 2], [0, 2, 3]);
  expect(next.board.slice(0, 4)).toEqual([
    null,
    mark("X"),
    mark("O"),
    mark("O"),
  ]);
});
it("ends immediately when both queues complete lines together", () => {
  const g = start("programmer");
  for (const i of [0, 1, 2]) {
    g.board[i] = mark("X");
    g.board[i + 4] = mark("O");
  }
  const end = resolve(g, [3, 9, 10], [7, 11, 12]);
  expect(end.result).toBe("draw");
  expect(end.board[9]).toBeNull();
});
it("does not wrap horizontal lines over an edge", () => {
  const g = start("tactical");
  for (const i of [2, 3, 4, 5]) g.board[i] = mark("X");
  expect(line(g, "X")).toBe(false);
});
const modes: Mode[] = [
  "chess",
  "evolution",
  "supply",
  "tactical",
  "elemental",
  "rps",
  "kingdoms",
  "programmer",
];
it.each(modes)("reaches a terminal result in %s and locks play", (mode) => {
  let g = start(mode);
  while (!g.result && g.ply < limit(mode)) {
    if (mode === "programmer") g = resolve(g, [0, 1, 2], [0, 1, 2]);
    else {
      const legal = moves(g);
      expect(legal.length).toBeGreaterThan(0);
      g = play(g, legal[0]);
    }
  }
  expect(g.result).toBeTruthy();
  expect(moves(g)).toHaveLength(0);
});
