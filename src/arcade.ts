import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import type { Copy } from "./copy";
export type ArcadeProps = { c: Copy; home: () => void; finish: () => void };
export type ArcadeGame = {
  name: readonly [string, string, string];
  rule: readonly [string, string, string];
  icon: LucideIcon;
  players: number;
  minutes: number;
  group:
    | "reality"
    | "physics"
    | "mind"
    | "tactics"
    | "social"
    | "spatial"
    | "adventure";
  Play: ComponentType<ArcadeProps>;
};

// A mode is registered by its file. Removing its entry also removes its card.
const modules = import.meta.glob<ArcadeGame>("./arcade/*.tsx", {
  eager: true,
  import: "default",
});
export const arcade: Record<string, ArcadeGame> = Object.fromEntries(
  Object.entries(modules).map(([path, game]) => [
    path.slice("./arcade/".length, -4),
    game,
  ]),
);
const registered = new Set(Object.keys(arcade));
export function arcadeGame(id: string): ArcadeGame | undefined {
  return registered.has(id) ? arcade[id] : undefined;
}
