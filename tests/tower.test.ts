import { afterEach, describe, expect, it, vi } from "vitest";
import {
  advance,
  move,
  type Run,
  resume,
  rules,
  start,
  winning,
} from "../src/arcade/tower/engine";

afterEach(() => vi.restoreAllMocks());
function setup(r: Run, x: number[], o: number[] = []) {
  const b = r.boards[r.active];
  b.fill("");
  for (const i of x) b[i] = "X";
  for (const i of o) b[i] = "O";
  return r;
}
describe("Tower", () => {
  it("recognizes diagonals and never wraps a row", () => {
    const r = setup(start(), [2, 3, 4]);
    expect(winning(r.boards[0], "X")).toBeUndefined();
    expect(move(setup(r, [3, 6]), 9).phase).toBe("reward");
  });
  it("climbs twenty floors and ends only with two final wins", () => {
    let r = start();
    const guards = [];
    for (let n = 1; n <= 20; n++) {
      expect(r.floor).toBe(n);
      const { boss } = rules(n, null);
      if (boss) guards.push(boss);
      r = move(setup(r, [0, 1]), 2);
      if (n === 20) {
        expect(r.active).toBe(1);
        expect(r.phase).toBe("play");
        r = move(setup(r, [4, 5]), 6);
      } else {
        expect(r.phase).toBe("reward");
        r = advance(r, "life");
      }
    }
    expect(guards).toEqual(["architect", "timekeeper", "twins", "multiverse"]);
    expect(r.phase).toBe("won");
    expect(resume(r, false)).toBeNull();
  });
  it("keeps upgrades and difficulty through retries and refills the chisel", () => {
    const r = advance(
      { ...start(), phase: "reward", floor: 2, level: "hard" },
      "chisel",
    );
    const wall = r.boards[0].indexOf("#");
    expect(wall).toBeGreaterThanOrEqual(0);
    const broken = move(r, wall, "chisel");
    expect(broken.chisel).toBe(0);
    expect(broken.boards[0][wall]).toBe("");
    expect(r.boards[0][wall]).toBe("#");
    const loss = move(setup(broken, [], [0, 1]), 15);
    expect(loss.phase).toBe("retry");
    expect(advance(loss)).toMatchObject({
      floor: 3,
      lives: 2,
      level: "hard",
      chisel: 1,
    });
    const frozen = move({ ...start(), freeze: 1 }, 5, "freeze");
    expect(frozen.boards[0]).not.toContain("O");
    expect(frozen.freeze).toBe(0);
  });
  it("ends at zero lives and rejects further moves", () => {
    const r = move(
      setup({ ...start(), level: "hard", lives: 1 }, [], [0, 1]),
      10,
    );
    expect(r.phase).toBe("lost");
    expect(advance(r)).toBe(r);
    expect(move(r, 6)).toBe(r);
  });
  it("allows free retries for a draw", () => {
    const r = start();
    r.boards[0].fill("#");
    r.boards[0][4] = "";
    expect(move(r, 4)).toMatchObject({ phase: "retry", lives: 3 });
  });
  it("resumes only matching, intact saves", () => {
    const r = move(start("mirror"), 3);
    expect(resume(JSON.parse(JSON.stringify(r)), true)).toEqual(r);
    expect(resume(r, false)).toBeNull();
    expect(resume({ ...r, boards: [[1]] }, true)).toBeNull();
    expect(resume({ ...r, active: 4 }, true)).toBeNull();
    expect(resume({ ...r, phase: "won" }, true)).toBeNull();
  });
});
describe("Boss powers", () => {
  it("moves one wall, retaining the total", () => {
    const r = start("architect");
    const b = move(r, r.boards[0].indexOf("")).boards[0];
    expect(b.filter((v) => v === "#")).toHaveLength(3);
    expect(
      b.filter((v, i) => v === "#" && r.boards[0][i] !== "#"),
    ).toHaveLength(1);
  });
  it("mirrors through the center", () =>
    expect(move(start("mirror"), 3).boards[0][12]).toBe("O"));
  it.each([
    "magician",
    "thief",
    "twins",
    "gambler",
    "glitch",
    "timekeeper",
  ] as const)("triggers %s on turn two", (boss) => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const r = move(setup({ ...start(boss), turns: 1 }, [0], [1]), 10);
    expect(r.event).toBe(boss);
    const b = r.boards[0];
    if (boss === "magician") expect(b[2]).toBe("X");
    if (boss === "thief") expect(b[10]).toBe("O");
    if (boss === "twins" || boss === "gambler")
      expect(b.filter((v) => v === "O")).toHaveLength(3);
    if (boss === "glitch") expect(b[11]).toBe("X");
    if (boss === "timekeeper")
      expect(b.filter((v) => v === "X")).toHaveLength(1);
  });
  it("petrifies a scattered third X but cannot interrupt a win", () => {
    const r = setup(start("collector"), [0, 1]);
    expect(move(r, 15).boards[0]).toContain("#");
    expect(move(r, 2).phase).toBe("won");
  });
});

it("combines an opening O, walls, collapse and the Twins on floor 15", () => {
  const r = advance({ ...start(), floor: 14, phase: "reward" }, "freeze");
  const board = r.boards[0];
  expect(board.filter((v) => v === "O")).toHaveLength(1);
  expect(board.filter((v) => v === "#")).toHaveLength(3);
  vi.spyOn(Math, "random").mockReturnValue(0);
  const prepared = setup({ ...r, turns: 1 }, [0], [6, 15]);
  const next = move(prepared, 9);
  expect(next.event).toBe("twins");
  expect(next.boards[0].filter((v) => v === "O")).toHaveLength(4);
  expect(next.boards[0]).toContain("#");
});
it("resumes a tied multiverse and settles the deciding board", () => {
  const r = start("multiverse");
  r.level = "hard";
  const first = move(setup(r, [0, 1]), 2);
  const second = move(setup(first, [], [0, 1]), 15);
  expect(second.active).toBe(2);
  const saved = resume(JSON.parse(JSON.stringify(second)), true);
  expect(saved).toEqual(second);
  expect(move(setup(saved!, [], [4, 5]), 15).phase).toBe("lost");
});
