import { describe, expect, it } from "vitest";
import { play as applyMove, initial, type Move } from "../src/engine";
import { strategy } from "../src/strategy";

function game(id: keyof typeof strategy) {
  const s = initial(id);
  function play(move: Move) {
    Object.assign(s, applyMove(s, move));
  }
  return { s, play };
}

describe("strategy", () => {
  for (const [id, v] of Object.entries(strategy)) {
    it(`has a playable ${id} example`, () => {
      const { play } = game(id as keyof typeof strategy);
      for (const m of v.example!) play(m);
    });
  }
  it.each([
    [1, 1, 1],
    [1, 2, 3],
    [3, 2, 1],
  ])("wins with rings %i %i %i", (a, b, c) => {
    const { s, play } = game("trio");
    play({ position: 0, digit: a });
    expect(strategy.trio.legal(s)).not.toContainEqual({
      position: 0,
      digit: a,
    });
    play({ position: 0, digit: a === 1 ? 2 : 1 });
    play({ position: 1, digit: b });
    play({ position: 8, digit: 1 });
    play({ position: 2, digit: c });
    expect(s.winner).toBe("X");
  });
  it("nests all three sizes in one cell", () => {
    const { s, play } = game("trio");
    for (const [i, position] of [4, 1, 4, 5, 4].entries())
      play({ position, digit: 1 + Math.floor(i / 2) });
    expect(s.line).toEqual([4]);
    expect(s.winner).toBe("X");
  });
  it("shifts only the selected segment and excludes hostile edges and interiors", () => {
    const { s, play } = game("push");
    s.board[1] = "O";
    s.board[3] = "O";
    expect(
      strategy.push.legal(s).some((m) => [1, 3, 6].includes(m.position)),
    ).toBe(false);
    play({ position: 2, second: 4 });
    expect(s.board.slice(0, 5)).toEqual([null, "O", "O", null, "X"]);
  });
  it("awards simultaneous push lines to the opponent", () => {
    const { s, play } = game("push");
    for (const i of [0, 5, 10, 15]) s.board[i] = "O";
    for (const i of [4, 9, 14, 19]) s.board[i] = "X";
    s.board[21] = "O";
    play({ position: 20, second: 24 });
    expect(s.winner).toBe("O");
  });
  it("allows jumps only in Terni", () => {
    const { s, play } = game("morris");
    for (const position of [0, 3, 1, 5, 4, 7]) play({ position });
    const jump = { position: 0, second: 8 };
    expect(strategy.morris.legal(s)).not.toContainEqual(jump);
    expect(strategy.terni.legal(s)).toContainEqual(jump);
    play({ position: 4, second: 2 });
    expect(s.board[4]).toBeNull();
    expect(s.winner).toBe("X");
  });
  it("awards Order a line of Os completed by Chaos", () => {
    const { s, play } = game("order");
    for (const position of [0, 1, 2, 3, 8, 4])
      play({ position, symbol: position === 8 ? "X" : "O" });
    expect(s.winner).toBe("X");
  });
  it("awards Chaos a filled grid without a line", () => {
    const { s, play } = game("order");
    for (let position = 0; position < 36; position++) {
      play({
        position,
        symbol:
          ((position % 6) + 2 * Math.floor(position / 6)) % 4 < 2 ? "X" : "O",
      });
    }
    expect(s.winner).toBe("O");
  });
  it("captures two pairs on one move to reach five", () => {
    const { s, play } = game("pente");
    s.data = [3, 0];
    for (const i of [181, 182, 160, 140]) s.board[i] = "O";
    s.board[183] = s.board[120] = "X";
    play({ position: 180 });
    expect(s.data).toEqual([5, 0]);
    expect(s.winner).toBe("X");
    for (const i of [181, 182, 160, 140]) expect(s.board[i]).toBeNull();
  });
  it("does not capture across a row boundary", () => {
    const { s, play } = game("pente");
    s.board[19] = s.board[20] = "O";
    s.board[21] = "X";
    play({ position: 18 });
    expect(s.data).toEqual([0, 0]);
  });
  it("wins with five stones", () => {
    const { s, play } = game("pente");
    for (const position of [0, 1, 20, 2, 40, 3, 60, 4, 80]) play({ position });
    expect(s.winner).toBe("X");
  });
  it("rotates the new mark in either direction", () => {
    for (const digit of [1, 2]) {
      const { s, play } = game("rotate");
      play({ position: 0, digit });
      expect(s.board[digit === 1 ? 1 : 4]).toBe("X");
      expect(s.board[0]).toBeNull();
    }
  });
  it("draws when rotation creates opposing lines", () => {
    const { s, play } = game("rotate");
    for (const i of [4, 2, 3]) s.board[i] = "X";
    for (const i of [1, 5, 6, 7]) s.board[i] = "O";
    play({ position: 0, digit: 1 });
    expect(s.winner).toBe("tie");
  });
  it.each([
    [5, "O"],
    [8, "X"],
  ] as const)("resolves a final revenge move at %i", (last, winner) => {
    const { s, play } = game("revenge");
    for (const position of [0, 3, 1, 4, 2, last]) play({ position });
    expect(s.winner).toBe(winner);
    expect(s.line).toEqual(winner === "O" ? [3, 4, 5] : [0, 1, 2]);
  });
  it("recognizes all 76 straight Qubic lines without wrapping", () => {
    const wins = new Set<string>();
    for (let start = 0; start < 64; start++)
      for (let step = 1; start + 3 * step < 64; step++) {
        const { s } = game("qubic");
        for (let i = 0; i < 3; i++) s.board[start + i * step] = "X";
        strategy.qubic.apply(s, { position: start + step * 3 }, "X");
        if (s.winner === "X") wins.add(s.line.join(","));
      }
    expect(wins.size).toBe(76);
    expect(wins.has("3,22,41,60")).toBe(true);
  });
});
