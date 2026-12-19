import {
  BrickWall,
  Castle,
  Circle,
  Hammer,
  Heart,
  Snowflake,
  Trophy,
  X,
} from "lucide-react";
import { useState } from "react";
import type { ArcadeProps } from "../../arcade";
import { read, write } from "../../store";
import {
  advance,
  bosses,
  levels,
  move,
  type Run,
  resume,
  rewards,
  rules,
  start,
  winning,
} from "./engine";
import { roster } from "./roster";
import "./tower.css";

export function Adventure({
  c,
  finish,
  standalone = false,
}: ArcadeProps & { standalone?: boolean }) {
  const key = standalone ? "bosses-v1" : "tower-v1";
  const [saved, setSaved] = useState(() => resume(read(key, null), standalone));
  const [r, setRun] = useState<Run | null>(() =>
    saved || standalone ? null : start(),
  );
  const [tool, setTool] = useState<"chisel" | "freeze">();
  const lang = { en: 0, es: 1, fr: 2 }[c.lang];
  const t = (en: string, es: string, fr: string) => [en, es, fr][lang];
  function update(next: Run) {
    const end = ["won", "lost", "draw"].includes(next.phase);
    write(key, end ? null : next);
    setTool(undefined);
    setRun(next);
    if (end) finish();
  }
  const floor = t("Floor", "Piso", "Étage");
  if (!r && saved)
    return (
      <div className="tw">
        <h2>
          {saved.solo
            ? roster[saved.solo][1][lang]
            : `${floor} ${saved.floor} / 20`}
        </h2>
        <div className="tw-row">
          <button className="tw-go" onClick={() => update(saved)}>
            {c.t("resume")}
          </button>
          <button
            onClick={() => {
              if (window.confirm(c.t("discardGame"))) {
                write(key, null);
                setSaved(null);
                if (!standalone) setRun(start());
              }
            }}
          >
            {c.t("replace")}
          </button>
        </div>
      </div>
    );
  if (!r)
    return (
      <div className="tw tw-list">
        {bosses.map((id) => {
          const [Icon, title, desc] = roster[id];
          return (
            <button key={id} onClick={() => update(start(id))}>
              <Icon size={28} />
              <span>
                <strong>{title[lang]}</strong>
                {desc[lang]}
              </span>
            </button>
          );
        })}
      </div>
    );
  const { boss, ambush, collapse } = rules(r.floor, r.solo);
  const Icon = boss ? roster[boss][0] : Castle;
  const title = boss ? roster[boss][1][lang] : `${floor} ${r.floor}`;
  const playing = r.phase === "play";
  const won = r.phase === "won" || r.phase === "reward";
  const lost =
    r.phase === "lost" ||
    (r.phase === "retry" &&
      r.boards.filter((b) => winning(b, "O")).length > r.boards.length / 2);
  const labels = {
    life: t("Extra life", "Vida extra", "Vie en plus"),
    chisel: t("Break a wall", "Romper un muro", "Briser un mur"),
    freeze: t("Skip one reply", "Saltar una respuesta", "Passer une riposte"),
  };
  const icons = { life: Heart, chisel: Hammer, freeze: Snowflake };
  const status = playing
    ? tool === "chisel"
      ? t("Choose a wall", "Elige un muro", "Choisissez un mur")
      : t("Your move · X", "Tu turno · X", "À vous · X")
    : won
      ? r.phase === "reward"
        ? t("Floor cleared", "Piso superado", "Étage réussi")
        : standalone
          ? t("Boss defeated", "Jefe vencido", "Boss vaincu")
          : t("Tower conquered", "Torre conquistada", "Tour conquise")
      : lost
        ? r.phase === "retry"
          ? t("One life lost", "Una vida menos", "Une vie perdue")
          : standalone
            ? t("Defeat", "Derrota", "Défaite")
            : t("Run over", "Fin de la partida", "Fin de la partie")
        : c.t("draw");
  return (
    <div className="tw">
      {!standalone && (
        <div className="tw-row tw-path">
          <span>
            {floor} {r.floor}/20
          </span>
          <div aria-hidden="true">
            {Array.from({ length: 20 }, (_, i) => (
              <i key={i} data-active={i < r.floor} />
            ))}
          </div>
          <span>
            <Heart size={18} fill="currentColor" /> {r.lives}
          </span>
        </div>
      )}
      <div className="tw-banner">
        <Icon size={34} />
        <div>
          <strong>{title}</strong>
          {boss && roster[boss][2][lang]}{" "}
          {r.boards[r.active].includes("#") &&
            t(
              "Walls block lines.",
              "Los muros bloquean líneas.",
              "Les murs bloquent les lignes.",
            )}{" "}
          {ambush && t("O starts.", "O empieza.", "O commence.")}{" "}
          {collapse &&
            t(
              "A wall rises on even turns unless frozen.",
              "Aparece un muro en turnos pares salvo si congelas.",
              "Un mur apparaît aux tours pairs sauf en cas de gel.",
            )}
        </div>
      </div>
      <div className="tw-row" role="status">
        <strong>
          {won && <Trophy size={19} />} {status}{" "}
          {playing && <small>#{r.turns + 1}</small>}
        </strong>
        {playing && r.event && (
          <small>
            ✦{" "}
            {r.event === "freeze"
              ? labels.freeze
              : r.event === "collapse"
                ? t("New wall", "Nuevo muro", "Nouveau mur")
                : roster[r.event][1][lang]}
          </small>
        )}
        {playing && (
          <select
            aria-label={c.t("difficulty")}
            value={r.level}
            onChange={(e) =>
              update({ ...r, level: e.target.value as Run["level"] })
            }
          >
            {levels.map((l) => (
              <option key={l} value={l}>
                O · {c.t(l)}
              </option>
            ))}
          </select>
        )}
      </div>
      {playing && !standalone && (
        <div className="tw-row">
          {(["chisel", "freeze"] as const).map((k) => {
            const Badge = icons[k];
            return (
              r[k] > 0 && (
                <button
                  key={k}
                  disabled={k === "chisel" && !r.boards[r.active].includes("#")}
                  aria-pressed={tool === k}
                  onClick={() => setTool(tool === k ? undefined : k)}
                >
                  <Badge size={18} />
                  {labels[k]} ×{r[k]}
                </button>
              )
            );
          })}
        </div>
      )}
      {r.boards.length > 1 && (
        <div className="tw-row">
          {r.boards.map((b, j) => (
            <span key={j} className="tw-world" aria-current={r.active === j}>
              {j + 1} ·{" "}
              {winning(b, "X")
                ? "X"
                : winning(b, "O")
                  ? "O"
                  : !b.includes("")
                    ? "="
                    : r.active === j
                      ? "▼"
                      : "…"}
            </span>
          ))}
        </div>
      )}
      {r.phase === "reward" && (
        <div>
          <p>
            {t(
              "Keep one for later floors",
              "Guarda uno para otros pisos",
              "Gardez un bonus pour la suite",
            )}
          </p>
          <div className="tw-row">
            {rewards.map((k) => {
              const Badge = icons[k];
              return (
                <button key={k} onClick={() => update(advance(r, k))}>
                  <Badge size={20} />
                  {k === "chisel"
                    ? t(
                        "+1 wall break per floor",
                        "+1 muro roto por piso",
                        "+1 mur à briser par étage",
                      )
                    : labels[k]}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {r.phase === "retry" && (
        <button className="tw-go" onClick={() => update(advance(r))}>
          {c.t("retry")}
        </button>
      )}
      <div className="tw-boards">
        {r.boards.map((b, j) => {
          const win = winning(b, "X") ?? winning(b, "O");
          const active = j === r.active;
          return (
            <div key={j} className="tw-grid" data-mini={!active}>
              {b.map((v, i) => {
                const Mark = v === "X" ? X : v === "O" ? Circle : BrickWall;
                return (
                  <button
                    key={i}
                    data-mark={v}
                    data-win={win?.includes(i)}
                    aria-label={`${j + 1} · ${"ABCD"[i % 4]}${1 + Math.floor(i / 4)} ${v === "#" ? t("Wall", "Muro", "Mur") : v}`}
                    disabled={
                      !playing ||
                      !active ||
                      (tool === "chisel" ? v !== "#" : !!v)
                    }
                    onClick={() => update(move(r, i, tool))}
                  >
                    {v && <Mark strokeWidth={v === "#" ? 2 : 3.5} />}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
