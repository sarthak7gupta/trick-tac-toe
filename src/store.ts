import { useCallback, useState } from "react";
import { type Mode, type Move, modes } from "./engine";
import { type Match, reconstruct, type Stats } from "./match";

const choices: Record<string, readonly string[]> = {
  lang: ["en", "fr", "es"],
  mode: modes,
  kind: ["ai", "local", "online"],
  level: ["easy", "medium", "hard", "adaptive"],
};
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
function restore(mode: Mode, history: Move[]) {
  if (!Array.isArray(history) || history.length > 81)
    throw new Error("Invalid history");
  return reconstruct(mode, history);
}
function recoverMatch(m: Match) {
  if (
    typeof m.id !== "string" ||
    !m.id ||
    !["ai", "local"].includes(m.kind) ||
    !["easy", "medium", "hard"].includes(m.difficulty) ||
    !(m.adaptive === undefined || typeof m.adaptive === "boolean") ||
    ![1, 3].includes(m.bestOf) ||
    !count(m.round) ||
    m.round < 1 ||
    ![m.score.X, m.score.O].every(
      (n) => count(n) && n <= Math.ceil(m.bestOf / 2),
    )
  )
    return null;
  const state = restore(m.state.mode, m.state.history);
  return { ...m, state };
}
function recoverStats(s: Stats) {
  if (
    ![s.wins, s.draws, s.losses].every(count) ||
    typeof s.expert !== "boolean" ||
    !count(s.lastPuzzle + 1) ||
    !Number.isSafeInteger(s.lastPuzzle) ||
    !Array.isArray(s.variants) ||
    !s.variants.every((v) => modes.includes(v)) ||
    !Array.isArray(s.recent)
  )
    return null;
  const recent = s.recent.slice(0, 30).flatMap((item) => {
    try {
      if (
        typeof item.id !== "string" ||
        !count(item.date) ||
        item.date > 8640000000000000 ||
        !choices.kind.includes(item.kind) ||
        !["wins", "draws", "losses"].includes(item.outcome)
      )
        return [];
      return [{ ...item, history: restore(item.mode, item.history).history }];
    } catch {
      return [];
    }
  });
  return { ...s, recent };
}
export function read<T>(key: string, fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(`trick:${key}`) ?? "null");
    if (value == null) return fallback;
    if (key === "match") return (recoverMatch(value) ?? fallback) as T;
    if (key === "stats") return (recoverStats(value) ?? fallback) as T;
    if (choices[key] !== undefined && !choices[key].includes(value))
      return fallback;
    return typeof value === typeof fallback ? value : fallback;
  } catch {
    return fallback;
  }
}
export function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(`trick:${key}`, JSON.stringify(value));
  } catch {
    /* Private browsing may have no storage quota. */
  }
}
export function useSaved<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => read(key, initial));
  return [
    value,
    useCallback(
      (next: T) => {
        write(key, next);
        set(next);
      },
      [key],
    ),
  ] as const;
}
export function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function identity() {
  const stored = read("token", "");
  if (typeof stored === "string" && /^[0-9a-f]{64}$/i.test(stored))
    return stored;
  const token = randomId();
  write("token", token);
  return token;
}
