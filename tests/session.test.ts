import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { board, counts, modes, place } from "../src/party";
import {
  destination,
  hasSession,
  loadParty,
  loadWorkshop,
  type PartySave,
  saveSession,
  type WorkshopSave,
} from "../src/session";
import { begin, move, preset } from "../src/workshop";

const values = new Map<string, string>();
beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const tournament: PartySave = {
  mode: "teams",
  names: ["A", "B", "C", "D"],
  seats: 4,
  wins: [0, 3],
  first: 1,
  size: 0,
  moves: [
    [0, 0],
    [4, 0],
  ],
};
function setup(game: string): WorkshopSave {
  return {
    rules: preset(game),
    letter: "S",
    origin: [0, 0],
    secret: "",
    pass: false,
    hideAt: null,
    moves: [],
  };
}

it.each(modes)("reconstructs %s boards including the selected ring", (mode) => {
  const seats = counts[mode][0],
    size = mode === "royale" ? 2 : 0;
  saveSession(mode, {
    ...tournament,
    mode,
    seats,
    size,
    wins: [],
    moves: [[1, size]],
  });
  expect(loadParty(mode)?.match).toEqual(place(board(mode, seats, 1), 1, size));
  expect(loadParty(mode)?.size).toBe(size);
});

it("preserves finalists and isolates setup, match and discard by game", () => {
  saveSession("tournament", tournament);
  saveSession("custom", {
    ...setup("custom"),
    rules: preset("custom", "connect"),
    moves: null,
  });
  expect(loadParty("tournament")).toMatchObject(tournament);
  expect(loadWorkshop("custom")?.rules.gravity).toBe(0);
  expect(loadWorkshop("custom")?.round).toBeUndefined();
  saveSession("custom", null);
  expect(values.get("trick:session:custom")).toBe("null");
  expect(hasSession("custom")).toBe(false);
  expect(hasSession("tournament")).toBe(true);
});

it("restores custom blocks, scores and selected SOS letter", () => {
  const rules = { ...preset("custom", "sos"), blocks: ["4,4"] };
  saveSession("custom", {
    ...setup("custom"),
    rules,
    bot: "O",
    letter: "O",
    moves: [
      ["0,0", "S"],
      ["1,0", "O"],
      ["2,0", "S"],
    ],
  });
  const saved = loadWorkshop("custom");
  expect(saved?.round?.board.get("4,4")).toBe("#");
  expect(saved?.round?.score.X).toBe(1);
  expect(saved?.letter).toBe("O");
  expect(saved?.bot).toBe("O");
});

it("replays rotating gravity from the original lane and preserves infinite offsets", () => {
  const rules = {
    ...preset("custom", "connect"),
    rotate: true,
    life: 10,
    limit: 4,
  };
  saveSession("custom", { ...setup("custom"), rules, moves: [["6,2", "S"]] });
  expect(loadWorkshop("custom")?.round).toEqual(move(begin(rules), "6,2"));
  saveSession("infinite", {
    ...setup("infinite"),
    origin: [-18, 22],
    moves: [["-12,25", "S"]],
  });
  expect(loadWorkshop("infinite")?.origin).toEqual([-18, 22]);
  expect(loadWorkshop("infinite")?.round?.board.has("-12,25")).toBe(true);
});

it("keeps a pending sudden choice off the board for both pass and bot turns", () => {
  for (const bot of [undefined, "X", "O"] as const) {
    saveSession("sudden", {
      ...setup("sudden"),
      bot,
      secret: "1,2",
      pass: !bot,
      moves: [["0,0", "S", "0,0"]],
    });
    const saved = loadWorkshop("sudden");
    expect(saved?.secret).toBe("1,2");
    expect(saved?.pass).toBe(!bot);
    expect(saved?.round?.board.get("0,0")).toBe("#");
    expect(saved?.round?.board.has("1,2")).toBe(false);
  }
});

it("preserves a Phantom handoff and never renews an expired reveal", () => {
  const data: WorkshopSave = { ...setup("phantom"), moves: [["1,1", "S"]] };
  saveSession("phantom", { ...data, pass: true });
  expect(loadWorkshop("phantom")?.pass).toBe(true);
  saveSession("phantom", { ...data, hideAt: 10 });
  expect(loadWorkshop("phantom")?.hideAt).toBe(10);
  saveSession("phantom", data);
  expect(hasSession("phantom")).toBe(false);
});

it("rejects unknown versions, impossible finalists, invalid moves and unsafe dimensions", () => {
  values.set(
    "trick:session:tournament",
    JSON.stringify({ version: 2, data: tournament }),
  );
  expect(hasSession("tournament")).toBe(false);
  saveSession("tournament", { ...tournament, wins: [3] });
  expect(hasSession("tournament")).toBe(false);
  saveSession("tournament", {
    ...tournament,
    moves: [
      [1, 0],
      [1, 0],
    ],
  });
  expect(hasSession("tournament")).toBe(false);
  saveSession("amoeba", {
    ...setup("amoeba"),
    moves: [
      ["1,1", "S"],
      ["1,1", "S"],
    ],
  });
  expect(hasSession("amoeba")).toBe(false);
  saveSession("custom", {
    ...setup("custom"),
    rules: { ...preset("custom"), width: 1e9 },
  });
  expect(hasSession("custom")).toBe(false);
  saveSession("sudden", { ...setup("sudden"), secret: "3,3" });
  expect(hasSession("sudden")).toBe(false);
});

it("keeps arrows within the grid and supports row and board boundaries", () => {
  expect(destination(4, 4, 12, "ArrowLeft")).toBe(4);
  expect(destination(7, 4, 12, "ArrowRight")).toBe(7);
  expect(destination(5, 4, 12, "ArrowUp")).toBe(1);
  expect(destination(5, 4, 12, "ArrowDown")).toBe(9);
  expect(destination(5, 4, 12, "Home")).toBe(4);
  expect(destination(5, 4, 12, "End")).toBe(7);
  expect(destination(5, 4, 12, "Home", true)).toBe(0);
  expect(destination(5, 4, 12, "End", true)).toBe(11);
  expect(destination(5, 4, 12, "Enter")).toBeUndefined();
});
