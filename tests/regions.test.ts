import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { advanced } from "../src/advanced";
import { initial, legal, play, type State } from "../src/engine";
import { regions } from "../src/regions";
import { VariantBoard } from "../src/VariantBoard";

function layout(s: State) {
  return regions(
    s,
    legal(s).map((m) => m.position),
    "en",
  )!;
}

it("shows one result per closed Free Ultimate board and keeps all open boards active", () => {
  let s = initial("freeultimate");
  for (const position of [0, 9, 1, 10, 2]) s = play(s, { position });
  const view = layout(s);
  expect(view.summary).toBe("Board 1, Won by X");
  expect(view.cells[20]).toBe(view.cells[0]);
  expect(view.cells[20].active).toBe(false);
  expect(view.overlays.filter((r) => r.active)).toHaveLength(8);
  expect(view.target).toBe("Any open board");
});

it("highlights the opposite board and announces a draw when play reopens", () => {
  const s = play(initial("reverseultimate"), { position: 0 });
  const view = layout(s);
  expect(view.target).toBe("Board 9");
  expect(view.cells[60]).toMatchObject({ row: 6, col: 6, active: true });
  s.small[0] = "tie";
  const open = play(s, { position: 80 });
  expect(layout(open).target).toBe("Any open board");
  expect(regions(open, [], "es")?.summary).toBe("Tablero 1, Empate");
});

it("maps Recursive targets to screen coordinates and relaxes within a region", () => {
  const s = play(initial("recursive"), { position: 5 });
  const view = layout(s);
  expect(view.target).toBe("Region 2, Board 3");
  expect(view.cells[71]).toMatchObject({ row: 0, col: 15, active: true });
  s.data![11] = 2;
  const open = layout(s);
  expect(open.target).toBe("Region 2, Any open board");
  expect(open.overlays.filter((r) => r.active)).toHaveLength(8);
  expect(open.cells[71].result).toBe("O");
  expect(regions(s, [], "fr")?.summary).toBe(
    "Région 2, Grille 3, Victoire de O",
  );
});

it("supersedes inner results when an outer region closes and clears finished targets", () => {
  const s = initial("recursive");
  s.data![80] = 3;
  s.small[8] = "X";
  s.winner = "X";
  const view = layout(s);
  expect(view.cells[728]).toMatchObject({
    span: 9,
    row: 18,
    col: 18,
    result: "X",
  });
  expect(view.summary).toBe("Region 9, Won by X");
  expect(view.target).toBe("");
});

it("keeps one tab stop and announces the guided board without duplicating marks", () => {
  const state = initial("freeultimate");
  state.small[0] = "O";
  const html = renderToStaticMarkup(
    createElement(VariantBoard, {
      state,
      game: advanced.freeultimate,
      lang: "es",
      disabled: false,
      onMove: () => {},
      hint: 3,
    }),
  );
  expect(html.match(/data-pos="/g)).toHaveLength(81);
  expect(html.match(/tabindex="0"/gi)).toHaveLength(1);
  expect(html.match(/data-active="true"/g)).toHaveLength(1);
  expect(html.match(/aria-disabled="false"/g)).toHaveLength(1);
  expect(html).toContain("Tablero 1, Ganador O, Fila 1, Columna 1, Vacía");
  expect(html).toContain("Tablero 2, Activo, Fila 1, Columna 4");
  expect(html).toContain('aria-hidden="true" data-result="O"');
});
