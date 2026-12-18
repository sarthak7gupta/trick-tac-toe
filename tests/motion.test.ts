import { expect, it } from "vitest";
import { initial, legal, play, type State } from "../src/engine";
import { motion } from "../src/motion";

function sequence(mode: keyof typeof motion, ...positions: number[]) {
  return positions.reduce((s, p) => play(s, { position: p }), initial(mode));
}

it("rotates the rim only after O and leaves the center still", () => {
  expect(sequence("orbit", 0).board[0]).toBe("X");
  expect(sequence("orbit", 0, 4).board).toEqual([
    null,
    "X",
    null,
    null,
    "O",
    null,
    null,
    null,
    null,
  ]);
});

it("moves the hole one step, consuming marks and releasing its old cell", () => {
  const s = sequence("blackhole", 1);
  expect(s.board.slice(0, 2)).toEqual([null, "◉"]);
  expect(legal(s)).toContainEqual({ position: 0 });
  expect(() => play(s, { position: 1 })).toThrow();
});

it("blasts only direct neighbors and charges the actor once", () => {
  const s = sequence("bomb", 3, 4, 5, 8);
  const after = play(s, { position: 4, digit: 1 });
  expect(after.board.filter(Boolean)).toEqual(["X"]);
  expect(after.board[3]).toBe("X");
  expect(after.data).toEqual([0, 1]);
  expect(s.data).toEqual([1, 1]);
  expect(legal(play(after, { position: 2 })).some((m) => m.digit)).toBe(false);
});

it("pulls a friend and pushes a rival in the same move", () => {
  const s = sequence("magnetic", 2, 4, 0);
  expect(s.board.slice(0, 3)).toEqual(["X", "X", null]);
  expect(s.board[4]).toBeNull();
  expect(s.board[8]).toBe("O");
});

it("mirrors around the center without overwriting existing marks", () => {
  const s = sequence("mirror", 1, 12);
  expect(s.board[23]).toBe("X");
  expect(s.board.filter(Boolean)).toHaveLength(3);
  expect(() => play(s, { position: 23 })).toThrow();
});

it("allows one freeze per player and thaws overlapping effects separately", () => {
  const x = play(initial("freeze"), { position: 15, digit: 1 });
  const o = play(x, { position: 14, digit: 1 });
  expect(legal(o).some((m) => m.digit)).toBe(false);
  expect(() => play(o, { position: 15 })).toThrow();
  const next = play(o, { position: 0 });
  expect(next.board.slice(14)).toEqual(["❄", null]);
  expect(play(next, { position: 15 }).board[14]).toBeNull();
});

it("changes gravity between rounds and packs lanes in order", () => {
  expect(legal(initial("tide")).map((m) => m.position)).toEqual([
    12, 13, 14, 15,
  ]);
  const s = sequence("tide", 15, 13);
  expect(s.board.slice(12)).toEqual(["O", "X", null, null]);
  expect(legal(s).map((m) => m.position)).toEqual([0, 4, 8, 14]);
});

it("permanently blocks a wall and keeps the other player's charge", () => {
  const s = play(initial("fortress"), { position: 1, digit: 1 });
  expect(() => play(s, { position: 1 })).toThrow();
  expect(legal(s)).toContainEqual({ position: 0, digit: 1 });
  expect(legal(play(s, { position: 0 })).some((m) => m.digit)).toBe(false);
});

it("requires opposing marks to swap and draws on simultaneous lines", () => {
  const s = sequence("swap", 0, 4, 1, 5, 6, 2);
  expect(() => play(s, { position: 0, second: 1 })).toThrow();
  const after = play(s, { position: 6, second: 2 });
  expect(after.winner).toBe("tie");
  expect(after.data).toEqual([0, 1]);
});

it("selects a playable row or column from the seed", () => {
  const rolls = new Set<string>();
  for (let seed = 0; seed < 32; seed++) {
    const s = initial("dice", seed);
    const moves = legal(s).map((m) => m.position);
    expect(moves).toHaveLength(4);
    expect(
      moves.every((p) => p % 4 === moves[0] % 4) ||
        moves.every((p) => Math.floor(p / 4) === Math.floor(moves[0] / 4)),
    ).toBe(true);
    rolls.add(motion.dice.status(s)[0]);
  }
  expect(rolls.size).toBe(8);
});

it("converts an entire diagonal sandwich before checking lines", () => {
  const s = sequence("infection", 0, 6, 4, 12, 18);
  expect(s.winner).toBe("X");
  expect(s.line).toEqual([0, 6, 12, 18]);
});

it("recognizes a diagonal across the seam", () => {
  const s = sequence("torus", 3, 0, 4, 1, 9, 2, 14);
  expect(s.winner).toBe("X");
  expect(s.line).toEqual([3, 4, 9, 14]);
});

it("displays a separate countdown and expires only the oldest mark", () => {
  let s = sequence("decay", 0, 1);
  const n = s.data![1];
  expect(motion.decay.cell(s, 0)).toBe(`X${n - 1}`);
  for (const position of [3, 2, 5, 4, 6, 7, 8, 10, 11].slice(0, n - 1))
    s = play(s, { position });
  expect(s.board[0]).toBeNull();
  expect(s.data![1]).toBe(1);
});

it("recognizes each seeded target without rewarding straight lines", () => {
  const examples: Record<string, number[]> = {
    Square: [0, 1, 4, 5],
    Diamond: [1, 4, 6, 9],
    T: [0, 4, 8, 5],
    L: [0, 4, 8, 9],
    Cross: [1, 4, 5, 6, 9],
  };
  const seen = new Set<string>();
  for (let seed = 0; seed < 64; seed++) {
    const s = initial("shapes", seed);
    const target = motion.shapes.status(s)[0];
    seen.add(target);
    const run = (marks: number[]) =>
      marks.reduce((state: State, p, i) => {
        const next = play(state, { position: p });
        return i < marks.length - 1 ? play(next, { position: 12 + i }) : next;
      }, s);
    expect(run(examples[target]).winner).toBe("X");
    expect(run([0, 1, 2, 3]).winner).toBeNull();
  }
  expect(seen.size).toBe(5);
});

it.each(
  Object.keys(motion) as (keyof typeof motion)[],
)("%s stays finite and replays seeded games", (mode) => {
  for (let seed = 1; seed <= 12; seed++) {
    let s = initial(mode, seed);
    while (!s.winner && s.history.length < 40) {
      const moves = legal(s);
      s = play(s, moves[(seed * 31 + s.history.length * 7) % moves.length]);
    }
    expect(s.winner).toBeTruthy();
    expect(s.history.reduce(play, initial(mode, seed))).toStrictEqual(s);
  }
});
