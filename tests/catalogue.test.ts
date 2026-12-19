import { expect, test } from "vitest";
import { catalogue, related } from "../src/catalogue";
import { moods } from "../src/collections";
import { copy } from "../src/copy";
import { modes } from "../src/engine";

test("all games have distinct IDs, translated names and rules and a mood", () => {
  const assigned = new Set(Object.values(moods).flatMap((mood) => mood.ids));
  for (const lang of ["en", "es", "fr"] as const) {
    const games = catalogue(copy(lang));
    expect(new Set(games.map((game) => game.id)).size).toBe(games.length);
    expect(games.filter((game) => !game.title || !game.rule)).toEqual([]);
    expect(
      games.map((game) => game.id).filter((id) => !assigned.has(id)),
    ).toEqual([]);
  }
});
test("recommendations exclude the current game and respect standard play", () => {
  const c = copy("en");
  for (const { id } of catalogue(c)) {
    const picks = related(c, id);
    expect(new Set([id, ...picks.map((game) => game.id)]).size).toBe(3);
    for (const game of related(c, id, true)) expect(modes).toContain(game.id);
  }
});
