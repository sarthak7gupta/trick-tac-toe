import { arcadeGame } from "./arcade";
import type { Lang } from "./copy";

type Mood = { name: [string, string, string]; ids: string[] };
function mood(en: string, es: string, fr: string, ids: string): Mood {
  return { name: [en, es, fr], ids: ids.split(" ") };
}
export const moods = {
  quick: mood(
    "Coffee break",
    "Pausa para el café",
    "Pause café",
    "classic wild misere quick four gravity randomturn treblecross onebutton drawing",
  ),
  chaos: mood(
    "What just happened?",
    "¿Qué ha pasado?",
    "Que s’est-il passé ?",
    "multiverse quantum bomb earthquake blackhole orbit echo dice collapse timetravel controller musical schrodinger tilt",
  ),
  calm: mood(
    "Relax and think",
    "Sin prisa",
    "Sans se presser",
    "constellations numerical sos pick15 words spiderweb checklines scoring morris terni honeycomb",
  ),
  brain: mood(
    "Big brain energy",
    "Grandes desafíos",
    "Défis cérébraux",
    "tower programmer ultimate recursive qubic freeultimate reverseultimate cubegravity fourth tesseract parallel chess multina tactical kingdoms supply evolution",
  ),
  rivalry: mood(
    "Ruin a friendship",
    "Pon a prueba la amistad",
    "Amis ou ennemis",
    "liar revenge infection auction swap mindreader hostage secret agent betrayal push coverup uncover freeze fortress wildmisere rps",
  ),
  party: mood(
    "Pass the phone",
    "Pasa el móvil",
    "Passe le téléphone",
    "impostor drawing democracy blindfold controller betrayal musical potato triple corners teams royale battle tournament trio sudden",
  ),
  speed: mood(
    "Under a minute",
    "Menos de un minuto",
    "Moins d’une minute",
    "blitz quick treblecross sudden potato onebutton drawing",
  ),
  beyond: mood(
    "Beyond the grid",
    "Más allá del tablero",
    "Au-delà de la grille",
    "planet folding cube mobius honeycomb origami spiderweb torus tesseract maze constellations portals infinite",
  ),
  compete: mood(
    "Competitive",
    "Competición",
    "Compétition",
    "ultimate gomoku pente decathlon gomoku9 order qubic four tournament bosses",
  ),
  lab: mood(
    "Experimental",
    "Experimental",
    "Expérimental",
    "laboratory flick multiverse origami pinball balance zero slingshot pendulum elemental quantum phantom mirror magnetic vanish decay shapes tide rotate double suddenna notakto amoeba custom memory",
  ),
};
export type MoodId = keyof typeof moods;
export const moodIds = Object.keys(moods) as MoodId[];
export function localized(lang: Lang, labels: readonly string[]) {
  return labels[{ en: 0, es: 1, fr: 2 }[lang]];
}
export function duration(id: string) {
  if (moods.speed.ids.includes(id)) return 1;
  return (
    arcadeGame(id)?.minutes ??
    (moods.quick.ids.includes(id)
      ? 2
      : moods.brain.ids.includes(id) || moods.compete.ids.includes(id)
        ? 12
        : 5)
  );
}
