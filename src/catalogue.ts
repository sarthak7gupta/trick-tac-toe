import { arcade, arcadeGame } from "./arcade";
import { moodIds, moods } from "./collections";
import type { Copy } from "./copy";
import { type Mode, modes } from "./engine";
import { localRules } from "./localRules";
import { counts, type Mode as PartyMode } from "./party";
export const extras: Record<keyof typeof localRules, string[]> = {
  triple: ["Triple Threat", "Triple amenaza", "Triple menace"],
  corners: ["Four Corners", "Cuatro esquinas", "Quatre coins"],
  teams: ["Team Tac Toe", "Tres en raya por equipos", "Morpion en équipe"],
  royale: ["Ring Royale", "Reino de anillos", "Anneaux royaux"],
  battle: ["Battle Royale", "Batalla real", "Bataille royale"],
  tournament: ["Tournament", "Torneo", "Tournoi"],
  custom: ["Custom rules", "Reglas personalizadas", "Règles personnalisées"],
  infinite: ["Infinite", "Infinito", "Infini"],
  amoeba: ["Amoeba", "Ameba", "Amibe"],
  phantom: ["Phantom", "Fantasma", "Fantôme"],
  sudden: ["Sudden Death", "Simultáneo", "Simultané"],
};
export function groupSizes(id: string): number[] {
  if (id === "tournament") return [4, 9, 16, 25, 36];
  if (id === "laboratory") return [2, 3, 4];
  if (id === "impostor") return [3, 4, 5, 6];
  const game = arcadeGame(id);
  if (game) return [game.players];
  return (id !== "classic" && counts[id as PartyMode]) || [1, 2];
}

export function catalogue(c: Copy) {
  const i = { en: 0, es: 1, fr: 2 }[c.lang];
  return [
    ...modes.map((id) => ({ id, title: c.t(id), rule: c.rule(id) })),
    ...Object.entries(arcade).map(([id, game]) => ({
      id,
      title: game.name[i],
      rule: game.rule[i],
    })),
    ...Object.entries(extras).map(([id, names]) => ({
      id,
      title: names[i],
      rule: localRules[id as keyof typeof localRules][i],
    })),
  ];
}
export function related(c: Copy, id: string, standardOnly = false) {
  const family = arcadeGame(id)?.group;
  const shared = moodIds.filter((key) => moods[key].ids.includes(id));
  const sizes = groupSizes(id);
  function score(other: string) {
    if (id === "classic" && ["vanish", "wild"].includes(other)) return 100;
    return (
      (family && arcadeGame(other)?.group === family ? 4 : 0) +
      shared.filter((key) => moods[key].ids.includes(other)).length * 3 +
      (groupSizes(other).some((n) => sizes.includes(n)) ? 5 : 0)
    );
  }
  return catalogue(c)
    .filter(
      (item) =>
        item.id !== id && (!standardOnly || modes.includes(item.id as Mode)),
    )
    .sort((a, b) => score(b.id) - score(a.id))
    .slice(0, 2);
}
