import { type KeyboardEvent, useState } from "react";
import { board, bracket, counts, type Mode, modes, place } from "./party";
import { read, write } from "./store";
import {
  begin,
  key,
  landing,
  move,
  preset,
  type Rules,
  type Seat,
  xy,
} from "./workshop";

export type PartySave = {
  mode: Mode;
  seats: number;
  names: string[];
  wins: number[];
  size: number;
  first: number | null;
  moves: [number, number][];
};
export type Play = [string, "S" | "O", string?];
export type WorkshopSave = {
  rules: Rules;
  bot?: Seat;
  letter: "S" | "O";
  origin: number[];
  secret: string;
  pass: boolean;
  hideAt: number | null;
  moves: Play[] | null;
};

const integer = (n: number, min: number, max: number) =>
  Number.isSafeInteger(n) && n >= min && n <= max;
const coordinate = (p: string) => {
  const [x, y] = xy(p);
  return [x, y].every((v) => integer(v, -1e9, 1e9)) && key(x, y) === p;
};

function party(game: string, data: PartySave) {
  const { mode, seats, names, wins, size, first, moves } = data;
  if (
    !modes.includes(mode) ||
    (game !== "tournament" && mode !== game) ||
    !counts[mode].includes(seats) ||
    !Array.isArray(names) ||
    names.length > 36 ||
    !names.every(
      (n) => n === null || (typeof n === "string" && n.length <= 18),
    ) ||
    !Array.isArray(wins) ||
    !Array.isArray(moves) ||
    moves.length > 100 ||
    !integer(size, 0, mode === "royale" ? 2 : 0)
  )
    return;
  const heats = bracket(mode, seats, []);
  if (
    wins.length > (game === "tournament" ? heats.length - 1 : 0) ||
    !wins.every((n, i) => heats[i].includes(n))
  )
    return;
  if (first === null) {
    if (moves.length || wins.length || size) return;
    return { ...data, match: null };
  }
  if (!integer(first, 0, seats - 1)) return;
  let match = board(mode, seats, first);
  for (const step of moves) {
    if (
      !Array.isArray(step) ||
      step.length !== 2 ||
      !integer(step[0], 0, 48) ||
      !integer(step[1], 0, 2)
    )
      return;
    const next = place(match, ...step);
    if (next === match) return;
    match = next;
  }
  if (match.winner === null && !match.cells.some((cell) => cell[size] === -1))
    return;
  return { ...data, match };
}

function validRules(game: string, r: Rules) {
  if (
    game !== r.game ||
    !["custom", "infinite", "phantom", "sudden", "amoeba"].includes(game)
  )
    return false;
  const { width: w, height: h, k, blocks, gravity, limit, life } = r;
  if (game !== "custom")
    return JSON.stringify(r) === JSON.stringify(preset(game));
  const mid = key(Math.floor(w / 2), Math.floor(h / 2));
  return (
    integer(w, 3, 15) &&
    integer(h, 3, 15) &&
    integer(k, 3, Math.min(w, h)) &&
    integer(gravity, -1, 3) &&
    (limit === 0 || integer(limit, k, 20)) &&
    (life === 0 || integer(life, 2 * k - 1, 40)) &&
    [r.rotate, r.opening, r.exact, r.sos].every(
      (v) => typeof v === "boolean",
    ) &&
    (!r.exact || k === 5) &&
    (!r.rotate || gravity >= 0) &&
    (!r.sos || (k === 3 && gravity === -1 && !limit && !life && !r.opening)) &&
    Array.isArray(blocks) &&
    blocks.length <= w * h &&
    new Set(blocks).size === blocks.length &&
    (!r.opening ||
      (Math.min(w, h) >= 5 && gravity === -1 && !blocks.includes(mid))) &&
    blocks.every((p) => {
      const [x, y] = xy(p);
      return coordinate(p) && integer(x, 0, w - 1) && integer(y, 0, h - 1);
    })
  );
}

function workshop(game: string, data: WorkshopSave) {
  const { rules, bot, letter, origin, secret, pass, hideAt, moves } = data;
  if (
    !validRules(game, rules) ||
    (bot !== undefined && bot !== "X" && bot !== "O") ||
    (letter !== "S" && !(rules.sos && letter === "O")) ||
    !Array.isArray(origin) ||
    origin.length !== 2 ||
    !origin.every((n) =>
      game === "infinite" ? integer(n, -1e9, 1e9) : n === 0,
    ) ||
    typeof secret !== "string" ||
    typeof pass !== "boolean" ||
    (hideAt !== null &&
      (game !== "phantom" || !integer(hideAt, 0, Number.MAX_SAFE_INTEGER)))
  )
    return;
  if (moves === null) {
    if (secret || pass || hideAt !== null) return;
    return { ...data, round: undefined };
  }
  if (!Array.isArray(moves) || (game !== "infinite" && moves.length > 450))
    return;
  let round = begin(rules);
  const sudden = game === "sudden";
  for (const step of moves) {
    if (
      !Array.isArray(step) ||
      step.length !== (sudden ? 3 : 2) ||
      !coordinate(step[0]) ||
      (step[1] !== "S" && !(rules.sos && step[1] === "O")) ||
      (sudden && (!step[2] || !coordinate(step[2])))
    )
      return;
    const next = move(round, ...step);
    if (next === round) return;
    round = next;
  }
  if (secret && (!sudden || !coordinate(secret) || !landing(round, secret)))
    return;
  if (pass && (bot || round.winner || (!sudden && game !== "phantom"))) return;
  if (
    game === "phantom" &&
    !round.winner &&
    round.ply &&
    !pass &&
    round.turn !== bot &&
    hideAt === null
  )
    return;
  return { ...data, round };
}

function recover<T, R>(game: string, decode: (game: string, data: T) => R) {
  try {
    const saved = read<{ version: number; data: T } | null>(
      `session:${game}`,
      null,
    );
    if (saved?.version === 1) return decode(game, saved.data);
  } catch {
    // Malformed storage must never prevent a fresh game.
  }
}
export const loadParty = (game: string) => recover(game, party);
export const loadWorkshop = (game: string) => recover(game, workshop);
export function hasSession(game: string): boolean {
  return !!(game === "tournament" || modes.some((m) => m === game)
    ? loadParty(game)
    : loadWorkshop(game));
}
export function saveSession(
  game: string,
  data: PartySave | WorkshopSave | null,
) {
  write(`session:${game}`, data && { version: 1, data });
}

export function destination(
  index: number,
  width: number,
  total: number,
  key: string,
  ctrl = false,
) {
  const left = index - (index % width);
  switch (key) {
    case "ArrowLeft":
      return Math.max(left, index - 1);
    case "ArrowRight":
      return Math.min(left + width - 1, index + 1);
    case "ArrowUp":
      return index >= width ? index - width : index;
    case "ArrowDown":
      return index + width < total ? index + width : index;
    case "Home":
      return ctrl ? 0 : left;
    case "End":
      return ctrl ? total - 1 : left + width - 1;
  }
}
export function useBoardKeys(width: number, total: number) {
  const [active, setActive] = useState(0);
  return {
    reset: () => setActive(0),
    cell: (i: number) => ({
      tabIndex: i === (active < total ? active : 0) ? 0 : -1,
      onFocus: () => setActive(i),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        const target = destination(
          i,
          width,
          total,
          event.key,
          event.ctrlKey || event.metaKey,
        );
        if (target === undefined) return;
        event.preventDefault();
        event.currentTarget.parentElement
          ?.querySelectorAll("button")
          [target]?.focus();
      },
    }),
  };
}
