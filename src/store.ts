import { useCallback, useState, useSyncExternalStore } from "react";
import { styles } from "./design";
import { type Mode, type Move, modes } from "./engine";
import { type Match, reconstruct, type Stats } from "./match";

import { withEnding } from "./review";

const choices: Record<string, readonly string[]> = {
  design: styles,
  lang: ["en", "fr", "es"],
  mode: modes,
  kind: ["ai", "local", "online"],
  humanSeat: ["X", "O"],
  level: ["easy", "medium", "hard", "adaptive"],
};
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
function restore(mode: Mode, history: Move[], seed = 0) {
  if (
    !Array.isArray(history) ||
    history.length > 1024 ||
    !count(seed) ||
    seed > 0xffffffff
  )
    throw new Error("Invalid history");
  return reconstruct(mode, history, seed);
}
function recoverMatch(m: Match) {
  if (
    typeof m.id !== "string" ||
    !m.id ||
    !["ai", "local"].includes(m.kind) ||
    !["easy", "medium", "hard"].includes(m.difficulty) ||
    !(m.adaptive === undefined || typeof m.adaptive === "boolean") ||
    (m.humanSeat !== undefined && !choices.humanSeat.includes(m.humanSeat)) ||
    ![1, 3].includes(m.bestOf) ||
    !count(m.round) ||
    m.round < 1 ||
    ![m.score.X, m.score.O].every(
      (n) => count(n) && n <= Math.ceil(m.bestOf / 2),
    )
  )
    return null;
  const state = restore(
    m.state.mode === "gomoku" && m.state.board?.length === 81
      ? "gomoku9"
      : m.state.mode,
    m.state.history,
    m.state.seed,
  );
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
      const mode =
        item.mode === "gomoku" && !item.version ? "gomoku9" : item.mode;
      return [
        {
          ...item,
          mode,
          history: withEnding(
            restore(mode, item.history, item.seed),
            item.ending,
          ).history,
        },
      ];
    } catch {
      return [];
    }
  });
  return {
    ...s,
    version: 2,
    variants: s.variants.map((v) =>
      v === "gomoku" && !s.version ? "gomoku9" : v,
    ),
    recent,
  };
}
// Keep dirty values in this tab if quota or privacy settings block storage.
// A later successful write to the same key replaces the temporary copy.
const pending = new Map<string, string>();
const listeners = new Set<() => void>();
let unavailable = false;
let cachedStats: { raw: string; value: Stats } | undefined;
function notify() {
  for (const listener of listeners) listener();
}
export function subscribeStorage(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
export function useStorageWarning() {
  return useSyncExternalStore(
    subscribeStorage,
    () => unavailable || pending.size > 0,
  );
}
function stored(key: string) {
  if (pending.has(key)) return pending.get(key);
  try {
    return localStorage.getItem(`trick:${key}`);
  } catch {
    if (!unavailable) {
      unavailable = true;
      queueMicrotask(notify);
    }
    return null;
  }
}
export function read<T>(key: string, fallback: T): T {
  try {
    const raw = stored(key);
    if (!raw) return fallback;
    if (key === "stats" && cachedStats?.raw === raw)
      return cachedStats.value as T;
    const value = JSON.parse(raw);
    if (value == null) return fallback;
    if (key === "match") return (recoverMatch(value) ?? fallback) as T;
    if (key === "paused") {
      if (value.version !== 1 || !Array.isArray(value.games)) return fallback;
      const games = value.games
        .slice(0, modes.length * 2)
        .flatMap((game: Match) => {
          try {
            const valid = recoverMatch(game);
            return valid ? [valid] : [];
          } catch {
            return [];
          }
        });
      return { version: 1, games } as T;
    }
    if (key === "stats") {
      const recovered = recoverStats(value);
      if (!recovered) return fallback;
      cachedStats = { raw, value: recovered };
      return recovered as T;
    }
    if (choices[key] !== undefined && !choices[key].includes(value))
      return fallback;
    return typeof value === typeof fallback ? value : fallback;
  } catch {
    return fallback;
  }
}
function persist(key: string, raw: string) {
  try {
    localStorage.setItem(`trick:${key}`, raw);
    if (localStorage.getItem(`trick:${key}`) !== raw)
      throw new Error("Write failed");
    pending.delete(key);
    unavailable = false;
  } catch {
    pending.set(key, raw);
  }
}
export function write<T>(key: string, value: T) {
  const raw = JSON.stringify(value);
  persist(key, raw);
  notify();
}
export function retryStorage() {
  for (const [key, raw] of pending) persist(key, raw);
  try {
    localStorage.getItem("trick:token");
    unavailable = false;
  } catch {
    unavailable = true;
  }
  notify();
}
export function persistentIdentity(token: string) {
  try {
    return (
      /^[0-9a-f]{64}$/i.test(token) &&
      localStorage.getItem("trick:token") === JSON.stringify(token)
    );
  } catch {
    return false;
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
