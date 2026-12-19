import { EyeOff } from "lucide-react";
import { useState } from "react";
import type { ArcadeGame } from "../arcade";
import { bot, initial } from "../engine";
import type { Difficulty } from "../match";
import { blank, guided, outcome, place } from "./social/rules";
import { Frame, Grid, local, type Props } from "./social/ui";

function Play({ c, finish }: Props) {
  const [level, change] = useState<Difficulty>("medium");
  const [b, set] = useState(() => blank());
  const [hidden, hide] = useState(false);
  const [passed, pass] = useState(false);
  const [error, warn] = useState(false);
  const result = outcome(b),
    t = local(c);
  return (
    <Frame
      c={c}
      finish={finish}
      result={result}
      status={
        passed
          ? t("Pass back to guide", "Devolver al guía", "Rendre au guide")
          : hidden
            ? t(
                "Pilot · press the called number",
                "Piloto · pulsa el número indicado",
                "Pilote · appuyez sur le numéro annoncé",
              )
            : t(
                "Guide · call a square for X",
                "Guía · indica una casilla para X",
                "Guide · annoncez une case pour X",
              )
      }
    >
      <label>
        {c.t("difficulty")}{" "}
        <select
          disabled={!!result}
          value={level}
          onChange={(e) => change(e.target.value as Difficulty)}
        >
          {(["easy", "medium", "hard"] as const).map((l) => (
            <option key={l} value={l}>
              {c.t(l)}
            </option>
          ))}
        </select>
      </label>
      {passed ? (
        <button onClick={() => pass(false)}>
          {t("Reveal board", "Mostrar tablero", "Afficher la grille")}
        </button>
      ) : (
        <Grid
          b={b}
          mask={hidden}
          choose={
            hidden
              ? (i) => {
                  if (b[i]) {
                    warn(true);
                    return;
                  }
                  const placed = place(b, i, "X");
                  const next = outcome(placed)
                    ? placed
                    : level === "medium"
                      ? guided(b, i)
                      : place(
                          placed,
                          bot(
                            {
                              ...initial("classic"),
                              turn: "O",
                              board: placed.map((m) => m || null),
                            },
                            level,
                          ).position,
                          "O",
                        );
                  set(next);
                  pass(!outcome(next));
                  hide(false);
                  warn(false);
                }
              : undefined
          }
        />
      )}
      {error && (
        <span role="alert">
          {t(
            "Occupied. Try again.",
            "Ocupada. Intenta de nuevo.",
            "Case prise. Réessayez.",
          )}
        </span>
      )}
      {!passed && !result && !hidden && (
        <button onClick={() => hide(true)}>
          {t(
            "Hide and pass to pilot",
            "Ocultar y pasar al piloto",
            "Masquer et passer au pilote",
          )}
        </button>
      )}
    </Frame>
  );
}
export default {
  name: ["Blindfolded Partners", "Pareja a ciegas", "Duo à l’aveugle"],
  rule: [
    "Work together as X against the O bot. Only the guide looks at the board and calls a number. Hide it, then the pilot taps from memory and passes back immediately. Align three.",
    "Jueguen como X contra el bot O. Solo el guía mira el tablero y dice un número. Ocúltenlo. El piloto pulsa de memoria y devuelve la pantalla de inmediato. Alineen tres.",
    "Jouez ensemble avec X contre le robot O. Seul le guide regarde et annonce un numéro. Masquez la grille. Le pilote joue de mémoire et rend aussitôt l’écran. Alignez trois.",
  ],
  players: 2,
  minutes: 5,
  group: "social",
  icon: EyeOff,
  Play,
} satisfies ArcadeGame;
