import { expect, it } from "vitest";
import { recognize } from "../src/arcade/social/ink";
import {
  alliance,
  ballot,
  blank,
  count,
  cursor,
  guided,
  marks,
  outcome,
  owner,
  partner,
  place,
  run,
  shift,
  timedMove,
} from "../src/arcade/social/rules";

it("finds exactly eight lines on 3×3 and 24 on 4×4 without wrapping", () => {
  for (const [n, total] of [
    [3, 8],
    [4, 24],
  ]) {
    let found = 0;
    for (let i = 0; i < n * n; i++)
      for (let j = i + 1; j < n * n; j++)
        for (let k = j + 1; k < n * n; k++) {
          const b = blank(n);
          b[i] = b[j] = b[k] = "X";
          if (run(b, "X").length) found++;
        }
    expect(found).toBe(total);
  }
});
it("stops hot potato at the deadline even on a winning tap", () => {
  const b = ["X", "X", "", "O", "O", "", "", "", ""];
  expect(timedMove(b, 2, 1).result).toBe("X");
  expect(timedMove(b, 2, 0)).toEqual({ board: b, result: "O" });
  expect(timedMove(place(blank(), 4), 1, -1).result).toBe("X");
});
it("recognizes crossed diagonals, rejects parallel or undersized strokes", () => {
  const a = [
    { x: 0, y: 0 },
    { x: 80, y: 80 },
  ];
  const b = [
    { x: 80, y: 0 },
    { x: 0, y: 80 },
  ];
  expect(recognize([a, b])).toBe("X");
  expect(recognize([a, a])).toBe("");
  expect(
    recognize([
      a,
      [
        { x: 10, y: 0 },
        { x: 0, y: 10 },
      ],
    ]),
  ).toBe("");
});
it("recognizes a closed loop but rejects an open arc", () => {
  const loop = Array.from({ length: 25 }, (_, i) => ({
    x: 50 + 35 * Math.cos((i * Math.PI) / 12),
    y: 50 + 35 * Math.sin((i * Math.PI) / 12),
  }));
  expect(recognize([loop])).toBe("O");
  expect(recognize([loop.slice(0, 17)])).toBe("");
});
it("the pilot cannot overwrite or give the bot a turn after a win", () => {
  const b = guided(blank(), 0);
  expect(count(b)).toBe(2);
  expect(guided(b, 4)).toBe(b);
  const win = guided(["X", "X", "", "O", "O", "", "", "", ""], 2);
  expect(outcome(win)).toBe("X");
  expect(count(win)).toBe(5);
});
it("allows partners to beat the bot with a fork", () => {
  let b = blank();
  for (const i of [0, 8, 6, 7]) b = guided(b, i);
  expect(outcome(b)).toBe("X");
});
it("uses a majority then the first voter for a three-way split", () => {
  expect(ballot([4, 0, 0])).toBe(0);
  expect(ballot([4, 0, 1])).toBe(4);
});
it("rotates alliances among every pair and counts only the finishing line", () => {
  expect([0, 4, 8, 12].map(partner)).toEqual([1, 2, 3, 1]);
  const b = blank(4);
  for (const [move, i] of [0, 8, 1, 12, 2].entries()) b[i] = marks[move % 4];
  expect(alliance(b, 2)).toEqual([0, 1, 2]);
  b[1] = "O";
  expect(alliance(b, 2)).toEqual([]);
});
it("rotates symbol ownership after every pair of moves", () => {
  expect(Array.from({ length: 8 }, (_, i) => owner(i, i % 2)).join("")).toBe(
    "XOOXXOOX",
  );
});
it("cycles only through free squares", () => {
  const b = place(blank(), 1);
  expect(cursor(b, 1)).toBe(2);
  expect(cursor(b, 8)).toBe(0);
});
it("wraps controller shifts and detects simultaneous rival lines", () => {
  const b = ["X", "O", "", "O", "", "X", "X", "O", ""];
  expect(outcome(b)).toBe("");
  const next = shift(b, 1);
  expect(outcome(next)).toBe("draw");
  expect(shift(shift(next, 1), 1)).toEqual(b);
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import betrayal from "../src/arcade/betrayal";
import blindfold from "../src/arcade/blindfold";
import controller from "../src/arcade/controller";
import democracy from "../src/arcade/democracy";
import drawing from "../src/arcade/drawing";
import musical from "../src/arcade/musical";
import onebutton from "../src/arcade/onebutton";
import potato from "../src/arcade/potato";
import { copy } from "../src/copy";

for (const game of [
  potato,
  drawing,
  blindfold,
  democracy,
  betrayal,
  musical,
  onebutton,
  controller,
]) {
  it(`renders playable controls for ${game.name[0]} in each language`, () => {
    for (const lang of ["en", "es", "fr"] as const) {
      const html = renderToStaticMarkup(
        createElement(game.Play, {
          c: copy(lang),
          home: () => {},
          finish: () => {},
        }),
      );
      expect(html).toContain("<button");
      expect(html).not.toContain("undefined");
    }
  });
}
