import { describe, expect, it } from "vitest";
import {
  begin,
  computer,
  landing,
  move,
  preset,
  type Round,
  turnCap,
} from "../src/workshop.ts";

function play(s: Round, moves: string) {
  return moves.split(" ").reduce((r, p) => move(r, p), s);
}
describe("Workshop", () => {
  it("requires the center and a distant second X", () => {
    const s = begin({ ...preset("custom"), opening: true });
    expect(move(s, "0,0")).toBe(s);
    const n = play(s, "2,2 1,2");
    expect(move(n, "1,1")).toBe(n);
    expect(move(n, "4,4").ply).toBe(3);
    expect(s.board.size).toBe(0);
  });
  it("rejects an overline in exact five", () => {
    const s = begin({ ...preset("custom"), width: 6, k: 5, exact: true });
    const n = play(s, "0,0 1,2 1,0 1,3 2,0 0,4 4,0 2,4 5,0 4,4 3,0");
    expect(n.board.size).toBe(11);
    expect(n.winner).toBeUndefined();
  });
  it.each([
    { limit: 6 },
    { life: 11 },
  ])("recognizes a five revealed by removal %o", (options) => {
    const s = begin({
      ...preset("custom"),
      width: 6,
      k: 5,
      exact: true,
      ...options,
    });
    expect(
      play(s, "0,0 1,2 1,0 1,3 2,0 0,4 4,0 2,4 5,0 4,4 3,0 5,1 5,2").winner,
    ).toBe("X");
  });
  it("drops from every edge and stops above obstacles", () => {
    const r = preset("custom");
    expect(
      [0, 1, 2, 3].map((gravity) => landing(begin({ ...r, gravity }), "2,2")),
    ).toEqual(["2,4", "0,2", "2,0", "4,2"]);
    const s = begin({ ...r, gravity: 0, blocks: ["2,2"] });
    expect(
      landing(begin({ ...r, gravity: 0, blocks: ["2,0"] }), "2,4"),
    ).toBeUndefined();
    expect(landing(s, "2,4")).toBe("2,1");
    expect(landing(play(s, "2,1 2,4"), "2,0")).toBeUndefined();
  });
  it("settles the entire board after each clockwise turn", () => {
    const n = play(
      begin({ ...preset("custom"), gravity: 0, rotate: true }),
      "2,2 4,4",
    );
    expect(n.gravity).toBe(2);
    expect(n.board.get("0,0")).toMatchObject({ owner: "X" });
    expect(n.last).toEqual(["1,0"]);
  });
  it("plays Connect Four and locks the win", () => {
    const n = play(
      begin(preset("custom", "connect")),
      "0,0 1,0 0,0 1,0 0,0 1,0 0,0",
    );
    expect(n.winner).toBe("X");
    expect(n.line).toHaveLength(4);
    expect(move(n, "3,3")).toBe(n);
  });
  it("keeps the newest pieces and expires by overall turn count", () => {
    const r = preset("custom");
    const moves = "0,0 0,1 2,2 1,2 4,0 0,3";
    const n = play(begin({ ...r, limit: 3 }), moves);
    expect(n.board.size).toBe(6);
    expect(move(n, "3,3").board.has("0,0")).toBe(false);
    expect(play(begin({ ...r, life: 5 }), moves).board.has("0,0")).toBe(false);
    expect(move({ ...n, ply: turnCap(r) - 1 }, "3,3").winner).toBe("draw");
  });
  it("awards crossing SOS words and a bonus turn", () => {
    const s = play(begin(preset("custom", "sos")), "1,0 1,2 0,1 2,1");
    expect(computer(s)).toEqual({ p: "1,1", letter: "O" });
    const n = move(s, "1,1", "O");
    expect(n.score.X).toBe(2);
    expect(n.turn).toBe("X");
  });
  it("finds a five across negative coordinates", () => {
    const s = play(
      begin(preset("infinite")),
      "-3,0 40,40 -2,0 41,40 -1,0 40,39 0,0 40,38 1,0",
    );
    expect(s.winner).toBe("X");
  });
  it("outlines a diagonal five", () => {
    const n = play(
      begin(preset("amoeba")),
      "4,0 7,2 3,1 6,1 2,2 8,3 1,3 7,4 0,4",
    );
    expect(n.line).toHaveLength(5);
    expect(n.winner).toBe("X");
  });
  it("keeps hidden pieces occupied and blocks a threat", () => {
    const s = play(begin(preset("phantom")), "0,0 0,1 1,0");
    expect(move(s, "0,0")).toBe(s);
    expect(computer(s).p).toBe("2,0");
  });
  it("resolves simultaneous choices atomically", () => {
    const s = begin(preset("sudden"));
    expect(move(s, "0,0")).toBe(s);
    const n = move(s, "2,2", "S", "2,2");
    expect(n.board.get("2,2")).toBe("#");
    expect(move(n, "0,0", "S", "2,2")).toBe(n);
    const a = move(move(n, "0,0", "S", "0,1"), "1,0", "S", "1,1");
    expect(move(a, "2,0", "S", "2,1").winner).toBe("draw");
    expect(move(a, "0,2", "S", "2,1").winner).toBe("O");
  });
});
