import { expect, it } from "vitest";
import { advanced } from "../src/advanced";
import { initial, legal, type Move, play, type State } from "../src/engine";

type Game = keyof typeof advanced;
function run(mode: Game, ...moves: (number | Move)[]) {
  return moves.reduce<State>(
    (s, m) => play(s, typeof m === "number" ? { position: m } : m),
    initial(mode),
  );
}

for (const id of Object.keys(advanced) as Game[]) {
  it(`${id} has a playable example and unambiguous controls`, () => {
    let s = initial(id);
    const game = advanced[id];
    for (const move of game.example!) {
      const options = legal(s);
      const keys = options.map((m) =>
        [game.action?.(s, m)[0], m.position, game.pair ? m.second : ""].join(
          "/",
        ),
      );
      expect(new Set(keys).size).toBe(keys.length);
      expect(options).toContainEqual(move);
      s = play(s, move);
    }
  });
}

it("closes won boards and highlights the three winning lines", () => {
  const first = run("freeultimate", 0, 9, 1, 10, 2);
  expect(first.small[0]).toBe("X");
  expect(first.next).toBeNull();
  expect(legal(first)).toHaveLength(72);
  expect(() => play(first, { position: 11 })).toThrow();
  const end = run(
    "freeultimate",
    0,
    9,
    1,
    10,
    2,
    27,
    3,
    12,
    4,
    13,
    5,
    28,
    6,
    15,
    7,
    16,
    8,
  );
  expect(end.winner).toBe("X");
  expect(end.line).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

it("routes to the opposite board unless closed", () => {
  const s = run("reverseultimate", 0);
  expect(s.next).toBe(8);
  expect(legal(s).map((m) => m.position)).toEqual([
    60, 61, 62, 69, 70, 71, 78, 79, 80,
  ]);
  s.small[0] = "tie";
  const next = play(s, { position: 80 });
  expect(next.next).toBeNull();
  expect(legal(next)).toHaveLength(71);
});

it("routes by both inner coordinates and relaxes one level at a time", () => {
  const s = initial("recursive");
  expect(legal(s)).toHaveLength(729);
  const routed = play(s, { position: 5 });
  expect(routed.next).toBe(11);
  expect(legal(routed).map((m) => m.position)).toEqual([
    15, 16, 17, 42, 43, 44, 69, 70, 71,
  ]);
  s.data![11] = 3;
  const open = play(s, { position: 5 });
  expect(legal(open)).toHaveLength(72);
  expect(legal(open)).toContainEqual({ position: 9 });
  s.small[1] = "O";
  expect(legal(play(s, { position: 5 }))).toHaveLength(647);
});

it("propagates a win through all three levels", () => {
  const s = initial("recursive");
  for (let p = 0; p < 26; p++) s.board[p] = "X";
  for (const leaf of [0, 1, 2, 9, 10, 11, 18, 19]) s.data![leaf] = 1;
  s.small[0] = s.small[1] = "X";
  const after = play(s, { position: 26 });
  expect(after.data![20]).toBe(1);
  expect(after.small[2]).toBe("X");
  expect(after.winner).toBe("X");
  expect(after.line).toEqual(Array.from({ length: 27 }, (_, i) => i));
});

it("restores hidden pieces and awards an exposed line even if the mover forms one", () => {
  const s = run(
    "uncover",
    ...[4, 0, 0, 1, 5, 2].map(
      (position, i): Move => ({ position, size: i === 2 ? "M" : "S" }),
    ),
  );
  expect(() => play(s, { position: 1, second: 4 })).toThrow();
  expect(() => play(s, { position: 3, second: 1 })).toThrow();
  expect(play(s, { position: 1, second: 0 }).winner).toBe("O");
  const end = play(s, { position: 3, second: 0 });
  expect(end.board[0]).toEqual({ player: "O", size: "S" });
  expect(end.pieces).toEqual(s.pieces);
  expect(end.winner).toBe("O");
  expect(end.line).toEqual([0, 1, 2]);
});

it("offers either pin, forces branches, preserves unrelated links and lets the chooser move", () => {
  const s = run(
    "collapse",
    { position: 0, second: 1 },
    { position: 1, second: 2 },
    { position: 0, second: 3 },
    { position: 4, second: 5 },
    { position: 0, second: 2 },
  );
  expect(legal(s)).toEqual([{ position: 0 }, { position: 2 }]);
  const a = play(s, { position: 0 }),
    b = play(s, { position: 2 });
  expect(a.board.slice(0, 4)).toEqual(["X", "X", "O", "X"]);
  expect(b.board.slice(0, 4)).toEqual(["X", "O", "X", "X"]);
  expect(a.links).toMatchObject([{ position: 4, second: 5 }]);
  expect(a.turn).toBe("O");
  expect(s.links).toHaveLength(5);
  expect(legal(a)).toContainEqual({ position: 4, second: 5 });
});

it("collapses parallel edges and allows a final singleton", () => {
  let s = initial("collapse");
  for (const position of [0, 2, 4, 6]) {
    const edge = { position, second: position + 1 };
    s = play(play(play(s, edge), edge), {
      position: position % 4 === 0 ? position : edge.second,
    });
  }
  expect(legal(s)).toEqual([{ position: 8 }]);
  expect(play(s, { position: 8 }).winner).toBeTruthy();
});

it("requires support, fills stacks and recognizes a space diagonal", () => {
  const s = run("cubegravity", 18);
  expect(() => play(s, { position: 0 })).toThrow();
  expect(legal(s)).toContainEqual({ position: 9 });
  const end = run("cubegravity", 18, 22, 13, 26, 19, 17, 8);
  expect(end.winner).toBe("X");
  expect(end.line.slice().sort((a, b) => a - b)).toEqual([8, 13, 18]);
});

it("draws when one collapse completes both lines", () => {
  let s = initial("collapse");
  for (const position of [0, 1, 2]) {
    const edge = { position, second: position + 3 };
    s = play(play(s, edge), edge);
    expect(s.links?.map((m) => m.digit)).toEqual([
      2 * position + 1,
      2 * position + 2,
    ]);
    s = play(s, { position });
  }
  expect(s.winner).toBe("tie");
  expect(s.line).toEqual([]);
});

it("ends repeated stack movement after 60 moves", () => {
  let s = run(
    "uncover",
    { position: 0, size: "S" },
    { position: 8, size: "S" },
  );
  const cycle = [
    { position: 1, second: 0 },
    { position: 7, second: 8 },
    { position: 0, second: 1 },
    { position: 8, second: 7 },
  ];
  for (let i = 0; i < 58; i++) s = play(s, cycle[i % 4]);
  expect(s.winner).toBe("tie");
});

it("closes a drawn recursive leaf without claiming the region", () => {
  const s = initial("recursive");
  for (const p of [0, 2, 27, 55]) s.board[p] = "X";
  for (const p of [1, 28, 29, 54]) s.board[p] = "O";
  const next = play(s, { position: 56 });
  expect(next.data![0]).toBe(3);
  expect(next.small[0]).toBeNull();
  expect(next.next).toBe(8);
});
