import { describe, expect, it } from "vitest";
import {
  initial,
  legal,
  type Mode,
  type Move,
  play,
  type State,
} from "../src/engine";

function moves(mode: Mode, ...actions: (number | Move)[]) {
  return actions.reduce<State>((state, action) => {
    const move = typeof action === "number" ? { position: action } : action;
    expect(legal(state)).toContainEqual(move);
    return play(state, move);
  }, initial(mode));
}

function finished(state: State, winner: "X" | "O" | "tie") {
  expect(state.winner).toBe(winner);
  expect(legal(state)).toEqual([]);
  expect(() => play(state, { position: 8 })).toThrow();
}

it("Misère penalizes either player for their own line, but allows a draw", () => {
  finished(moves("misere", 0, 1, 4, 2, 8), "O");
  finished(moves("misere", 1, 2, 3, 4, 7, 6), "X");
  finished(moves("misere", 0, 1, 2, 4, 3, 5, 7, 6, 8), "tie");
});

describe.each(["wild", "order"] as const)("%s shared symbols", (mode) => {
  it("offers either symbol to both seats only on empty squares", () => {
    const start = initial(mode);
    expect(start.board).toHaveLength(mode === "wild" ? 9 : 36);
    const next = play(start, { position: 0, symbol: "O" });
    expect(next.turn).toBe("O");
    for (const state of [start, next]) {
      const choices = legal(state);
      expect(choices).toHaveLength(
        2 * (state.board.length - state.history.length),
      );
      for (const [position, cell] of state.board.entries()) {
        for (const symbol of ["X", "O"] as const) {
          const move = { position, symbol };
          if (cell === null) expect(choices).toContainEqual(move);
          else expect(() => play(state, move)).toThrow();
        }
      }
      expect(() => play(state, { position: 1 })).toThrow();
      expect(() => play(state, { position: 1, symbol: "S" })).toThrow();
    }
  });
});

const x = (position: number): Move => ({ position, symbol: "X" });
const o = (position: number): Move => ({ position, symbol: "O" });

it("Wild awards the line to the finisher even when using the opposite mark", () => {
  finished(moves("wild", o(0), o(4), o(8)), "X");
  finished(moves("wild", o(0), x(2), x(4), x(6)), "O");
});

describe("15×15 Gomoku", () => {
  it("offers all 225 positions and never joins separate rows", () => {
    expect(initial("gomoku").board).toHaveLength(225);
    expect(legal(initial("gomoku"))).toHaveLength(225);
    expect(
      moves("gomoku", 13, 30, 14, 32, 15, 34, 16, 36, 17).winner,
    ).toBeNull();
  });

  it.each([1, 15, 16, 14])("requires exactly five at stride %i", (step) => {
    const end = step === 14 ? 210 : 224;
    const line = Array.from({ length: 5 }, (_, i) => end - (4 - i) * step);
    const state = moves(
      "gomoku",
      line[0],
      0,
      line[1],
      2,
      line[2],
      4,
      line[3],
      6,
      end,
    );
    finished(state, "X");
    expect([...state.line].sort((a, b) => a - b)).toEqual(line);

    // Fill the gap last so no earlier move has made a five.
    const six = moves(
      "gomoku",
      line[0] - step,
      0,
      line[0],
      2,
      line[2],
      4,
      line[3],
      6,
      end,
      8,
      line[1],
    );
    expect(six.winner).toBeNull();
    expect(six.line).toEqual([]);
    expect(legal(six)).toContainEqual({ position: 1 });
  });

  it("also recognizes an exact five by O", () => {
    finished(moves("gomoku", 0, 15, 2, 16, 4, 17, 6, 18, 8, 19), "O");
  });
});

describe("Order and Chaos", () => {
  it("awards Order any five, including a line made by Chaos or a run of six", () => {
    finished(moves("order", x(1), x(8), x(15), x(22), x(29)), "X");
    finished(moves("order", x(0), o(5), o(10), o(15), o(20), o(25)), "X");
    finished(moves("order", o(0), o(1), o(3), o(4), o(5), o(2)), "X");
  });

  it("awards Chaos only a full board with no five", () => {
    const rows = ["XOXOXO", "XOXOXO", "OXOXOX", "OXOXOX", "XOXOXO", "XOXOXO"];
    const board = [...rows.join("")].map((s, i) => (s === "X" ? x(i) : o(i)));
    const state = moves("order", ...board.slice(0, 35));
    expect(state.winner).toBeNull();
    finished(play(state, board[35]), "O");

    // Chaos fills the board but completes five on that same move.
    const lastRow = moves(
      "order",
      ...board.slice(0, 30),
      x(30),
      o(31),
      o(32),
      o(33),
      o(34),
    );
    finished(play(lastRow, o(35)), "X");
  });
});

describe("three simultaneous X-only boards", () => {
  it.each([
    0, 9, 18,
  ])("Sudden Death ends on the first line on board offset %i", (a) => {
    const b = (a + 9) % 27;
    const c = (a + 18) % 27;
    const start = initial("suddenna");
    expect(legal(start)).toHaveLength(27);
    const state = moves("suddenna", a, b, c, a + 4);
    for (const i of [a, b, c, a + 4]) expect(state.board[i]).toBe("X");
    finished(play(state, { position: a + 8 }), "O");
    finished(moves("suddenna", a, b, c, a + 4, b + 1, a + 8), "X");
  });

  it("never joins cells across boards", () => {
    expect(moves("suddenna", 7, 8, 9, 10).winner).toBeNull();
  });

  it("Multi closes only completed boards and penalizes the last finisher", () => {
    const state = moves("multina", 18, 0, 19, 9, 20);
    expect(state.winner).toBeNull();
    expect(state.board[0]).toBe("X");
    expect(legal(state)).toHaveLength(16);
    expect(() => play(state, { position: 21 })).toThrow();
    const two = play(play(state, { position: 1 }), { position: 2 });
    expect(two.winner).toBeNull();
    expect(
      legal(two)
        .map((m) => m.position)
        .sort((a, b) => a - b),
    ).toEqual([10, 11, 12, 13, 14, 15, 16, 17]);
    expect(() => play(two, { position: 3 })).toThrow();
    const threat = play(two, { position: 13 });
    finished(play(threat, { position: 17 }), "O");
    finished(play(play(threat, { position: 10 }), { position: 17 }), "X");
  });
});
