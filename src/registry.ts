import { advanced } from "./advanced";
import { motion } from "./motion";
import { puzzles } from "./puzzles";
import { strategy } from "./strategy";
import type { Variant } from "./variant";

const catalogue = { ...strategy, ...puzzles, ...motion, ...advanced };
export type ExtraMode = keyof typeof catalogue;
export const extraModes = Object.keys(catalogue) as ExtraMode[];
export function variant(mode: string): Variant | undefined {
  return extraModes.includes(mode as ExtraMode)
    ? catalogue[mode as ExtraMode]
    : undefined;
}
