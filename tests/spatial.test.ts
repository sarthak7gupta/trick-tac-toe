import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import constellations, { board as stars } from "../src/arcade/constellations";
import honeycomb, { board as hex } from "../src/arcade/honeycomb";
import maze, { board as labyrinth, walls } from "../src/arcade/maze";
import mobius, { board as strip } from "../src/arcade/mobius";
import origami, { board as paper } from "../src/arcade/origami";
import planet, { board as globe } from "../src/arcade/planet";
import { type Board, move, range, start } from "../src/arcade/spatial/rules";
import spiderweb, { board as web } from "../src/arcade/spiderweb";
import tesseract, { board as cube } from "../src/arcade/tesseract";
import { copy } from "../src/copy";

function play(b: Board, ids: number[]) {
  return ids.reduce((s, i) => move(b, s, i), start(b));
}
for (const [game, b, ids] of [
  [planet, globe, [5, 7, 0, 8, 1]],
  [mobius, strip, [8, 1, 9, 2, 20]],
  [spiderweb, web, [7, 9, 0, 10, 1]],
  [honeycomb, hex, [7, 0, 8, 1, 9, 2, 10]],
  [constellations, stars, [0, 4, 1, 7, 2, 8, 5]],
  [tesseract, cube, [0, 4, 1, 5, 3, 6, 2]],
  [origami, paper, [6, 7, 12, 8, 18]],
  [maze, labyrinth, [2, 0, 7, 5, 12, 21]],
] as const) {
  it(`${game.name[0]} renders localized controls and locks on a win`, () => {
    for (const lang of ["en", "es", "fr"] as const) {
      const html = renderToStaticMarkup(
        createElement(game.Play, {
          c: copy(lang),
          home: () => {},
          finish: () => {},
        }),
      );
      expect(html).toContain("<svg");
      expect(html).toContain("aria-label");
      expect(html).not.toContain("NaN");
    }
    const final = play(b, [...ids]);
    expect(final.winner).toBe("X");
    expect(final.moves).toBe(ids.length);
    expect(move(b, final, 11)).toBe(final);
    expect(new Set(b.targets(0).flat()).size).toBe(b.size);
  });
}
it("distinguishes the flipped seam, closed rings and spokes", () => {
  expect(strip.targets(0)).not.toContainEqual([8, 9, 0]);
  expect(strip.targets(0)).toContainEqual([29, 0, 1]);
  expect(strip.targets(0)).toContainEqual([19, 10, 11]);
  expect(web.targets(0)).toContainEqual([1, 9, 17]);
  expect(globe.targets(0)).toContainEqual([11, 6, 7]);
});
it("has twelve straight hex runs and twenty-four unique square faces", () => {
  expect(hex.targets(0)).toHaveLength(12);
  expect(
    new Set(cube.targets(0).map((a) => a.slice().sort().join())),
  ).toHaveLength(24);
  for (const [a, b, c, d] of cube.targets(0)) {
    expect(a ^ b).toBe(c ^ d);
    expect(a ^ d).toBe(b ^ c);
    expect([1, 2, 4, 8]).toContain(a ^ b);
    expect([1, 2, 4, 8]).toContain(a ^ d);
  }
});
it("unfolds one edge every two moves and rejects hidden or occupied cells", () => {
  const initial = start(paper);
  expect(move(paper, initial, 1)).toBe(initial);
  const s = play(paper, [6, 7]);
  expect(move(paper, s, 6)).toBe(s);
  expect(move(paper, s, 1).moves).toBe(3);
  expect(
    [0, 2, 4, 6, 8].map(
      (k) => range(25).filter((i) => paper.open?.(i, k)).length,
    ),
  ).toEqual([9, 12, 16, 20, 25]);
});
it("awards a previously blocked route when the opponent shifts a wall", () => {
  expect(walls(0)).toEqual(walls(4));
  const s = play(labyrinth, [2, 0, 7, 5, 12]);
  expect(s.winner).toBeUndefined();
  expect(move(labyrinth, s, 21).line).toEqual([2, 7, 12]);
});
it("ends on a full board without a completed pattern", () => {
  expect(play(stars, range(14)).winner).toBe("draw");
});
