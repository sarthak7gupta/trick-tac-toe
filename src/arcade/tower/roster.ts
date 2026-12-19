import {
  BrickWall,
  Clock3,
  Combine,
  Dices,
  FlipHorizontal2,
  Gem,
  Hand,
  Layers3,
  type LucideIcon,
  ScanLine,
  WandSparkles,
} from "lucide-react";
import type { Boss } from "./engine";

type Text = [string, string, string];
export const roster: Record<Boss, [LucideIcon, Text, Text]> = {
  magician: [
    WandSparkles,
    ["Magician", "Mago", "Magicien"],
    [
      "Teleports your second X to a random opening.",
      "Teletransporta tu segunda X a una casilla libre al azar.",
      "Téléporte votre deuxième X sur une case libre au hasard.",
    ],
  ],
  architect: [
    BrickWall,
    ["Architect", "Arquitecto", "Architecte"],
    [
      "Moves one wall before each reply.",
      "Mueve un muro antes de responder.",
      "Déplace un mur avant chaque riposte.",
    ],
  ],
  thief: [
    Hand,
    ["Thief", "Ladrón", "Voleur"],
    [
      "Steals your second X as its move.",
      "Roba tu segunda X como jugada.",
      "Vole votre deuxième X en guise de coup.",
    ],
  ],
  twins: [
    Combine,
    ["Twins", "Gemelos", "Jumeaux"],
    [
      "Plays two Os on turn two.",
      "Coloca dos O en el segundo turno.",
      "Pose deux O au deuxième tour.",
    ],
  ],
  gambler: [
    Dices,
    ["Gambler", "Apostador", "Parieur"],
    [
      "Adds a random X or O on turn two.",
      "Añade una X u O al azar en el segundo turno.",
      "Ajoute un X ou O au hasard au deuxième tour.",
    ],
  ],
  glitch: [
    ScanLine,
    ["Glitch", "Fallo", "Bug"],
    [
      "Every second turn, shifts your row one step right. The last tile wraps around.",
      "Cada dos turnos desplaza tu fila a la derecha. La última casilla pasa al inicio.",
      "Tous les deux tours, décale votre rangée vers la droite. La dernière case revient au début.",
    ],
  ],
  collector: [
    Gem,
    ["Collector", "Coleccionista", "Collectionneur"],
    [
      "Whenever you have three Xs, petrifies one unless you win.",
      "Cuando tienes tres X, convierte una en muro si no ganas.",
      "À trois X, transforme l’un d’eux en mur sauf si vous gagnez.",
    ],
  ],
  mirror: [
    FlipHorizontal2,
    ["Mirror", "Espejo", "Miroir"],
    [
      "Replies opposite your X through the center when possible.",
      "Responde al otro lado del centro si puede.",
      "Joue à l’opposé de votre X par rapport au centre si possible.",
    ],
  ],
  timekeeper: [
    Clock3,
    ["Timekeeper", "Guardián del tiempo", "Gardien du temps"],
    [
      "Rewinds your second move, then plays O.",
      "Deshace tu segunda jugada y coloca una O.",
      "Annule votre deuxième coup puis pose un O.",
    ],
  ],
  multiverse: [
    Layers3,
    ["Multiverse", "Multiverso", "Multivers"],
    [
      "Win two of three boards. Play them in order.",
      "Gana dos de tres tableros. Juega en orden.",
      "Gagnez deux grilles sur trois. Jouez dans l’ordre.",
    ],
  ],
};
