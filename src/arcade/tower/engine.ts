export const bosses = [
  "magician",
  "architect",
  "thief",
  "twins",
  "gambler",
  "glitch",
  "collector",
  "mirror",
  "timekeeper",
  "multiverse",
] as const;
export type Boss = (typeof bosses)[number];
export const levels = ["easy", "medium", "hard"] as const;
export const rewards = ["life", "chisel", "freeze"] as const;
export type Reward = (typeof rewards)[number];
type Cell = "" | "X" | "O" | "#";
type Board = Cell[];
type Phase = "play" | "reward" | "retry" | "won" | "lost" | "draw";
export type Run = {
  solo: Boss | null;
  floor: number;
  lives: number;
  level: (typeof levels)[number];
  capacity: number;
  chisel: number;
  freeze: number;
  boards: Board[];
  active: number;
  turns: number;
  phase: Phase;
  event: Boss | "collapse" | "freeze" | null;
};

const guardians: Record<number, Boss> = {
  5: "architect",
  10: "timekeeper",
  15: "twins",
  20: "multiverse",
};
export function rules(floor: number, solo: Boss | null) {
  const boss = solo ?? guardians[floor] ?? null;
  return {
    boss,
    walls:
      boss === "architect" ? 3 : solo ? 0 : Math.min(3, Math.floor(floor / 3)),
    collapse: !solo && floor >= 7 && floor % 2 === 1,
    ambush: !solo && floor >= 12 && floor % 3 === 0,
  };
}
const lines: number[][] = [];
for (let i = 0; i < 16; i++) {
  for (const [x, y] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [-1, 1],
  ]) {
    const end = (i % 4) + 2 * x;
    if (end >= 0 && end < 4 && Math.floor(i / 4) + 2 * y < 4)
      lines.push([i, i + x + 4 * y, i + 2 * x + 8 * y]);
  }
}
export function winning(b: Board, p: "X" | "O") {
  return lines.find((line) => line.every((i) => b[i] === p));
}
function result(b: Board) {
  return winning(b, "X")
    ? "X"
    : winning(b, "O")
      ? "O"
      : b.includes("")
        ? null
        : "draw";
}
function tiles(b: Board, cell: Cell = "") {
  return b.flatMap((v, i) => (v === cell ? [i] : []));
}
function pick(items: number[]) {
  return items[Math.floor(Math.random() * items.length)];
}
function place(b: Board, cell: Cell) {
  const i = pick(tiles(b));
  if (i !== undefined) b[i] = cell;
}
function room(run: Run): Run {
  const { boss, walls, ambush } = rules(run.floor, run.solo);
  const boards = Array.from({ length: boss === "multiverse" ? 3 : 1 }, () => {
    const b: Board = Array(16).fill("");
    for (let j = 0; j < walls; j++) place(b, "#");
    if (ambush) place(b, "O");
    return b;
  });
  return {
    ...run,
    boards,
    chisel: run.capacity,
    turns: 0,
    active: 0,
    phase: "play",
    event: null,
  };
}
export function start(solo: Boss | null = null): Run {
  return room({
    solo,
    level: "medium",
    floor: 1,
    lives: solo ? 1 : 3,
    capacity: 0,
    chisel: 0,
    freeze: 0,
    boards: [],
    active: 0,
    turns: 0,
    phase: "play",
    event: null,
  });
}
export function advance(r: Run, reward?: Reward) {
  if (r.phase === "retry") return room(r);
  if (r.phase !== "reward" || !reward) return r;
  const next = { ...r, floor: r.floor + 1 };
  if (reward === "life") next.lives++;
  else if (reward === "chisel") next.capacity++;
  else next.freeze++;
  return room(next);
}

function bot(b: Board, r: Run) {
  const open = tiles(b);
  if (!open.length) return;
  const chance =
    r.level === "easy"
      ? 0.68
      : r.level === "medium"
        ? 0.4 - r.floor * 0.015
        : 0;
  if (Math.random() < chance) {
    place(b, "O");
    return;
  }
  let best = -1;
  let choices: number[] = [];
  for (const i of open) {
    let score = 0;
    for (const line of lines) {
      if (!line.includes(i) || line.some((j) => b[j] === "#")) continue;
      const x = line.filter((j) => b[j] === "X").length;
      const o = line.filter((j) => b[j] === "O").length;
      score +=
        o === 2 ? 10000 : x === 2 ? 1000 : x && o ? 0 : o ? 5 : x ? 3 : 1;
    }
    if (score > best) {
      choices = [];
      best = score;
    }
    if (score === best) choices.push(i);
  }
  b[pick(choices)] = "O";
}
function power(r: Run, b: Board, i: number, boss: Boss | null) {
  const turn = r.turns;
  const xs = tiles(b, "X");
  const empty = tiles(b);
  if (!empty.length) return false;
  if (boss === "architect" && tiles(b, "#").length) {
    const wall = pick(tiles(b, "#"));
    place(b, "#");
    b[wall] = "";
  } else if (boss === "magician" && turn === 2) {
    b[i] = "";
    b[pick(empty)] = "X";
  } else if (boss === "thief" && turn === 2) {
    b[i] = "O";
    r.event = boss;
    return true;
  } else if (boss === "twins" && turn === 2) {
    place(b, "O");
  } else if (boss === "gambler" && turn === 2) {
    place(b, Math.random() < 0.5 ? "O" : "X");
  } else if (boss === "glitch" && turn % 2 === 0) {
    const row = i - (i % 4);
    b.splice(row, 4, b[row + 3], ...b.slice(row, row + 3));
  } else if (boss === "collector" && xs.length === 3) {
    b[pick(xs)] = "#";
  } else if (boss === "mirror" && !b[15 - i]) {
    b[15 - i] = "O";
    r.event = boss;
    return true;
  } else if (boss === "timekeeper" && turn === 2) {
    b[i] = "";
  } else return false;
  r.event = boss;
  return false;
}
function settle(r: Run) {
  const outcomes = r.boards.map(result);
  const wins = outcomes.filter((v) => v === "X").length;
  const losses = outcomes.filter((v) => v === "O").length;
  const target = r.boards.length === 1 ? 1 : 2;
  if (wins === target) r.phase = r.solo || r.floor === 20 ? "won" : "reward";
  else if (losses === target) {
    r.lives--;
    r.phase = r.lives ? "retry" : "lost";
  } else if (outcomes[r.active]) {
    const next = outcomes.indexOf(null);
    if (next < 0) r.phase = r.solo ? "draw" : "retry";
    else {
      r.active = next;
      r.turns = 0;
      r.event = null;
    }
  }
  return r;
}
export function move(run: Run, i: number, tool?: "freeze" | "chisel"): Run {
  if (
    run.phase !== "play" ||
    !Number.isInteger(i) ||
    i < 0 ||
    i >= 16 ||
    (tool && !run[tool])
  )
    return run;
  const b = run.boards[run.active].slice();
  const r: Run = { ...run, boards: run.boards.slice(), event: null };
  r.boards[r.active] = b;
  if (tool === "chisel") {
    if (b[i] !== "#") return run;
    b[i] = "";
    r.chisel--;
    return r;
  }
  if (b[i]) return run;
  b[i] = "X";
  r.turns++;
  if (result(b)) return settle(r);
  if (tool === "freeze") {
    r.freeze--;
    r.event = "freeze";
    return r;
  }
  const { boss, collapse } = rules(r.floor, r.solo);
  const replaced = power(r, b, i, boss);
  if (!result(b) && !replaced) bot(b, r);
  if (!result(b) && collapse && r.turns % 2 === 0) {
    place(b, "#");
    if (!r.event) r.event = "collapse";
  }
  return settle(r);
}

export function resume(raw: unknown, standalone: boolean): Run | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Run;
  if (standalone ? !bosses.includes(r.solo as Boss) : r.solo !== null)
    return null;
  if (
    ![
      r.floor,
      r.lives,
      r.capacity,
      r.chisel,
      r.freeze,
      r.turns,
      r.active,
    ].every((n) => Number.isInteger(n) && n >= 0 && n <= 22) ||
    r.floor < 1 ||
    r.floor > 20 ||
    r.chisel > r.capacity ||
    !r.lives ||
    !levels.includes(r.level)
  )
    return null;
  if (
    !["play", "reward", "retry"].includes(r.phase) ||
    (standalone && (r.phase !== "play" || r.floor !== 1)) ||
    (r.phase === "reward" && r.floor === 20)
  )
    return null;
  if (
    r.event !== null &&
    r.event !== "freeze" &&
    r.event !== "collapse" &&
    !bosses.includes(r.event)
  )
    return null;
  const size = rules(r.floor, r.solo).boss === "multiverse" ? 3 : 1;
  if (
    !Array.isArray(r.boards) ||
    r.boards.length !== size ||
    r.active >= size ||
    !r.boards.every(
      (b) =>
        Array.isArray(b) &&
        b.length === 16 &&
        b.every((v) => ["", "X", "O", "#"].includes(v)),
    )
  )
    return null;
  if (r.phase === "play" && result(r.boards[r.active])) return null;
  return r;
}
