import { describe, expect, it } from "vitest";
import echo, { clock, repeat, shift } from "../src/arcade/echo";
import folding, { paper, press } from "../src/arcade/folding";
import fourth, { cubePaths, extend, space } from "../src/arcade/fourth";
import multiverse, { split, universes } from "../src/arcade/multiverse";
import parallel, { pair, twins } from "../src/arcade/parallel";
import portals, { gate, warp } from "../src/arcade/portals";
import schrodinger, { observe, wave } from "../src/arcade/schrodinger";
import timetravel, { revise, timeline } from "../src/arcade/timetravel";

describe("Reality games", () => {
  it("projects marks under three different laws and ends at a majority", () => {
    const first = split(universes, 4);
    expect(first.boards.map((b) => b.indexOf("X"))).toEqual([4, 7, 3]);
    const end = [0, 3, 1, 4, 2].reduce(split, universes);
    expect(end.result).toBe("X");
    expect(split(end, 8)).toBe(end);
  });
  it("replays legal history, drops conflicts and spends the player's revision", () => {
    const s = [0, 4, 1, 6].reduce((s, i) => revise(s, i), timeline);
    expect(revise(s, 0, 2)).toBe(s);
    expect(revise(s, 3, 1)).toBe(s);
    const t = revise(s, 4, 0);
    expect(t.moves.map((m) => m.at)).toEqual([4, 1, 6]);
    expect(t.board[4]).toBe("X");
    const u = revise(t, 8);
    expect(revise(u, 7, 0)).toBe(u);
  });
  it("clouds stay unresolved until observation and flip at the threshold", () => {
    const a = observe(wave, 0, 0.9);
    expect(a.board[0]).toBe("");
    expect(observe(a, 0, 0.749).board[0]).toBe("X");
    expect(observe(a, 0, 0.75).board[0]).toBe("O");
    expect(
      [0, 0, 1, 1, 2, 2].reduce((s, i) => observe(s, i, 0.5), wave).result,
    ).toBe("X");
  });
  it("wins through the portal without a conventional line", () => {
    expect([0, 4, 1, 5, 14, 7, 15].reduce(warp, gate).result).toBe("X");
  });
  it("folds mixed marks into shared squares and draws simultaneous wins", () => {
    const before = [0, 5, 1, 4, 2].reduce(press, paper);
    expect(before.board).toHaveLength(18);
    const after = press(before, 3);
    expect(after.board.slice(0, 3)).toEqual(["XO", "XO", "XO"]);
    expect(after.result).toBe("draw");
  });
  it("recognizes all 49 cube lines including space diagonals", () => {
    expect(cubePaths).toHaveLength(49);
    expect([0, 27, 13, 28, 26].reduce(extend, space).result).toBe("X");
  });
  it("requires all four matching coordinates between cubes", () => {
    const s = [0, 1, 27, 3, 54, 6].reduce(extend, space);
    expect(s.result).toBe("");
    expect(extend(s, 81).result).toBe("X");
  });
  it("awards a win on B to the owner of its inverted mark", () => {
    const s = [2, 1, 5, 3, 0].reduce(pair, twins);
    expect(s.b.slice(0, 3)).toEqual(["O", "O", "O"]);
    expect(s.result).toBe("X");
  });
  it("applies an echo before turn four and respects blockers", () => {
    expect(shift(3)).toBe(0);
    const s = [3, 9].reduce(repeat, clock);
    expect(s.board[0]).toBe("");
    expect(repeat(s, 5).board[0]).toBe("X");
    expect([3, 0, 5].reduce(repeat, clock).board[0]).toBe("O");
  });
  it("can win on an echo", () => {
    expect([0, 8, 2, 10, 6].reduce(repeat, clock).result).toBe("X");
  });
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { copy } from "../src/copy";

it.each([
  "en",
  "es",
  "fr",
] as const)("renders localized playable openings in %s", (lang) => {
  const c = copy(lang);
  for (const game of [
    echo,
    folding,
    fourth,
    multiverse,
    parallel,
    portals,
    schrodinger,
    timetravel,
  ]) {
    const markup = renderToStaticMarkup(
      createElement(game.Play, {
        c,
        home: () => {},
        finish: () => {
          throw Error("premature finish");
        },
      }),
    );
    expect(markup).toContain(c.t("turn"));
    expect(markup).toContain("aria-label=");
    expect(markup).not.toContain("disabled=");
  }
});
