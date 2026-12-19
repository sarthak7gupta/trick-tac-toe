import {
  Castle,
  ChessBishop,
  ChessKnight,
  ChessRook,
  CopyPlus,
  Crosshair,
  Droplets,
  Flame,
  Hand,
  HandFist,
  Mountain,
  Move,
  Plus,
  Scissors,
  Shield,
  Shuffle,
  Swords,
  Trash2,
  Wind,
  Zap,
} from "lucide-react";
import { useState } from "react";
import type { ArcadeProps } from "../../arcade";
import {
  type Action,
  elements,
  limit,
  type Mode,
  moves,
  play,
  resolve,
  rps,
  score,
  start,
} from "./rules";
import "./board.css";

const icons = {
  place: Plus,
  fort: Castle,
  raid: Swords,
  shield: Shield,
  destroy: Trash2,
  steal: Shuffle,
  duplicate: CopyPlus,
  teleport: Zap,
  move: Move,
  knight: ChessKnight,
  bishop: ChessBishop,
  rook: ChessRook,
  rock: HandFist,
  paper: Hand,
  scissors: Scissors,
  fire: Flame,
  water: Droplets,
  earth: Mountain,
  wind: Wind,
  cut: Crosshair,
};
const labels: Record<Action, string[]> = {
  place: ["Place", "Colocar", "Poser"],
  fort: ["Fort −2", "Fuerte −2", "Fort −2"],
  raid: ["Raid −3", "Asalto −3", "Raid −3"],
  shield: ["Shield", "Escudo", "Bouclier"],
  destroy: ["Destroy", "Destruir", "Détruire"],
  steal: ["Steal", "Robar", "Voler"],
  duplicate: ["Duplicate", "Duplicar", "Dupliquer"],
  teleport: ["Teleport", "Teletransportar", "Téléporter"],
  move: ["Move", "Mover", "Déplacer"],
  knight: ["Knight", "Caballo", "Cavalier"],
  bishop: ["Bishop", "Alfil", "Fou"],
  rook: ["Rook", "Torre", "Tour"],
  rock: ["Rock", "Piedra", "Pierre"],
  paper: ["Paper", "Papel", "Papier"],
  scissors: ["Scissors", "Tijeras", "Ciseaux"],
  fire: ["Fire", "Fuego", "Feu"],
  water: ["Water", "Agua", "Eau"],
  earth: ["Earth", "Tierra", "Terre"],
  wind: ["Wind", "Viento", "Vent"],
  cut: ["Cut", "Cortar", "Couper"],
};
export function Board({ mode, c, finish }: ArcadeProps & { mode: Mode }) {
  const [g, setGame] = useState(() => start(mode));
  const [choice, choose] = useState<Action>();
  const [source, select] = useState<number>();
  const [queue, setQueue] = useState<number[]>([]);
  const [sealed, seal] = useState<number[]>([]);
  const [passing, pass] = useState(false);
  const [last, record] = useState<number[]>([]);
  const lang = { en: 0, es: 1, fr: 2 }[c.lang];
  const t = (en: string, es: string, fr: string) => [en, es, fr][lang];
  const name = (a: Action) => labels[a][lang];
  const coord = (i: number) =>
    String.fromCharCode(65 + (i % g.n)) + (1 + Math.floor(i / g.n));
  const program = mode === "programmer";
  const side = sealed.length ? "O" : g.turn;
  const legal = moves(g);
  const cycle = mode === "rps" ? rps : mode === "elemental" ? elements : null;
  const actions: Action[] =
    mode === "tactical"
      ? ["place", ...g.deck[side].slice(0, 3)]
      : mode === "kingdoms"
        ? ["place", "fort", "raid"]
        : cycle
          ? [...cycle]
          : [...new Set(legal.map((m) => m.action))];
  const active =
    choice ??
    (legal.some((m) => m.action === "place")
      ? "place"
      : actions.find((a) => legal.some((m) => m.action === a)));
  const options = legal.filter((m) => m.action === active);
  const picking =
    options.some((m) => m.from !== undefined) && source === undefined;
  const size = Math.min(3, g.board.filter((p) => !p).length);
  function update(next: typeof g) {
    setGame(next);
    choose(undefined);
    select(undefined);
    record(
      next.board.flatMap((p, i) =>
        p?.side !== g.board[i]?.side || p?.kind !== g.board[i]?.kind ? [i] : [],
      ),
    );
    if (next.result) finish();
  }
  function lock() {
    if (!sealed.length) {
      seal(queue);
      pass(true);
    } else {
      update(resolve(g, sealed, queue));
      seal([]);
    }
    setQueue([]);
  }
  if (passing)
    return (
      <section className="tk-wrap tk-pass">
        <h3>{t("Pass to O", "Pasa a O", "Passez à O")}</h3>
        <button onClick={() => pass(false)}>
          {t("I’m O · Start", "Soy O · Empezar", "Je suis O · Commencer")}
        </button>
      </section>
    );
  return (
    <section className="tk-wrap" data-side={side}>
      <div className="tk-status" role="status">
        <strong>
          {g.result
            ? g.result === "draw"
              ? c.t("draw")
              : t(`${g.result} wins`, `Gana ${g.result}`, `${g.result} gagne`)
            : `${c.t("turn")} · ${side}`}
        </strong>
        <span>
          {t(
            program ? "Round" : "Turn",
            program ? "Ronda" : "Turno",
            program ? "Manche" : "Tour",
          )}{" "}
          {g.ply + (g.result ? 0 : 1)} / {limit(mode)}
        </span>
      </div>
      {(mode === "kingdoms" || program) && (
        <div className="tk-score">
          {(["X", "O"] as const).map((s) => (
            <span key={s}>
              {s} · {score(g, s)} {t("tiles", "casillas", "cases")}{" "}
              {mode === "kingdoms" &&
                ` · ${g.coins[s]} ${t("gold", "oro", "or")}`}
            </span>
          ))}
        </div>
      )}
      {!g.result && !program && (
        <div className="tk-tools">
          {actions.map((a) => {
            const Icon = icons[a];
            return (
              <button
                key={a}
                disabled={!legal.some((m) => m.action === a)}
                aria-pressed={a === active}
                onClick={() => {
                  choose(a);
                  select(undefined);
                }}
              >
                <Icon size={17} />
                {name(a)}
                {mode === "kingdoms" && a === "place" && " +1"}
              </button>
            );
          })}
        </div>
      )}
      {!g.result && (
        <div className="tk-hint" aria-live="polite">
          {program
            ? t("Queue", "Cola", "File") +
              " · " +
              queue.map(coord).join(" → ") +
              " (" +
              queue.length +
              "/" +
              size +
              ")"
            : picking
              ? t(
                  "Choose your piece",
                  "Elige tu ficha",
                  "Choisissez votre pièce",
                )
              : source !== undefined
                ? coord(source) +
                  " → " +
                  t("Choose a target", "Elige destino", "Choisissez la cible")
                : cycle
                  ? [...cycle, cycle[0]].map(name).join(" › ")
                  : mode === "supply"
                    ? "X ↓ · O ↑"
                    : t(
                        "Choose a highlighted tile",
                        "Elige una casilla resaltada",
                        "Choisissez une case marquée",
                      )}
        </div>
      )}
      <div
        className="tk-grid"
        style={{ gridTemplateColumns: `repeat(${g.n},1fr)` }}
      >
        {g.board.map((p, i) => {
          const target = options.find((m) => m.from === source && m.to === i);
          const enabled =
            !g.result &&
            (program
              ? !p && (queue.includes(i) || queue.length < size)
              : picking
                ? options.some((m) => m.from === i)
                : !!target || source === i);
          const Icon = p && p.kind !== "place" ? icons[p.kind] : null;
          const rank = queue.indexOf(i) + 1;
          const age = mode === "evolution" && p ? p.age : null;
          return (
            <button
              key={i}
              className="tk-tile"
              data-owner={p?.side}
              data-last={last.includes(i)}
              data-selected={source === i || !!rank}
              disabled={!enabled}
              aria-label={[
                coord(i),
                p?.side,
                p && p.kind !== "place" ? name(p.kind) : "",
                age !== null ? `${t("Age", "Edad", "Âge")} ${age}` : "",
                rank || "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => {
                if (program)
                  setQueue(rank ? queue.filter((v) => v !== i) : [...queue, i]);
                else if (picking) select(i);
                else if (i === source) select(undefined);
                else if (target) update(play(g, target));
              }}
            >
              {Icon && <Icon />}
              {p && <b className={Icon ? "tk-tag" : ""}>{p.side}</b>}
              {age !== null && <small>{age}</small>}
              {rank || null}
            </button>
          );
        })}
      </div>
      {program && !g.result && (
        <button
          className="tk-lock"
          disabled={queue.length !== size}
          onClick={lock}
        >
          {sealed.length
            ? t(
                "Run both queues",
                "Ejecutar ambas colas",
                "Exécuter les deux files",
              )
            : t("Lock & hide", "Confirmar y ocultar", "Valider et masquer")}
        </button>
      )}
      {!g.result && !program && mode !== "kingdoms" && (
        <small>
          {t(
            "Draw at 60 turns or if blocked",
            "Empate a los 60 turnos o sin jugadas",
            "Nul après 60 tours ou si bloqué",
          )}
        </small>
      )}
    </section>
  );
}
