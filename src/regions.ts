import type { Lang } from "./copy";
import type { State } from "./engine";

type Region = {
  row: number;
  col: number;
  span: number;
  result: State["winner"];
  name: string;
  active: boolean;
};

export function regions(state: State, targets: Iterable<number>, lang: Lang) {
  const deep = state.mode === "recursive";
  if (
    !deep &&
    state.mode !== "freeultimate" &&
    state.mode !== "reverseultimate"
  )
    return;

  const index = { en: 0, es: 1, fr: 2 }[lang];
  const board = ["Board", "Tablero", "Grille"][index];
  const area = ["Region", "Región", "Région"][index];
  const active = ["Active", "Activo", "Active"][index];
  const drawn = ["Draw", "Empate", "Égalité"][index];
  const won = ["Won by", "Ganador", "Victoire de"][index];
  const width = deep ? 27 : 9;
  const overlays: Region[] = [];
  const cells: Region[] = [];
  const results = [null, "X", "O", "tie"] as const;

  function add(
    row: number,
    col: number,
    span: number,
    name: string,
    result: State["winner"],
  ) {
    const region = { row, col, span, name, result, active: false };
    overlays.push(region);
    for (let y = row; y < row + span; y++)
      for (let x = col; x < col + span; x++) cells[y * width + x] = region;
  }

  // The engine groups nine leaves per region, unlike the screen's row order.
  for (const [n, result] of state.small.entries()) {
    const span = deep ? 9 : 3;
    const row = Math.floor(n / 3) * span;
    const col = (n % 3) * span;
    const name = `${deep ? area : board} ${n + 1}`;
    add(row, col, span, name, result);
    if (!deep || result) continue;
    for (let b = 0; b < 9; b++) {
      add(
        row + Math.floor(b / 3) * 3,
        col + (b % 3) * 3,
        3,
        `${name}, ${board} ${b + 1}`,
        results[state.data![n * 9 + b]],
      );
    }
  }
  for (const p of targets) cells[p].active = true;
  const closed: string[] = [];
  const choices: Region[] = [];
  for (const region of overlays) {
    if (region.result) {
      region.name +=
        region.result === "tie" ? `, ${drawn}` : `, ${won} ${region.result}`;
      closed.push(region.name);
    } else if (region.active) {
      choices.push(region);
    }
  }
  let target = "";
  if (choices.length === 1) target = choices[0].name;
  else if (choices.length) {
    target = [
      "Any open board",
      "Cualquier tablero abierto",
      "Toute grille ouverte",
    ][index];
    if (deep && state.next !== null)
      target = `${area} ${Math.floor(state.next / 9) + 1}, ${target}`;
  }
  for (const region of choices) region.name += `, ${active}`;
  return { overlays, cells, target, summary: closed.join(". ") };
}
