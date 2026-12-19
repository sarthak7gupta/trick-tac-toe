import {
  type CSSProperties,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from "react";
import type { Lang } from "./copy";
import { legal, type Move, type State } from "./engine";
import { regions } from "./regions";
import type { Variant } from "./variant";
import "./variants.css";

type Props = {
  state: State;
  game: Pick<
    Variant,
    | "name"
    | "width"
    | "height"
    | "layers"
    | "action"
    | "cell"
    | "status"
    | "pair"
  >;
  hint?: number | Move;
  lang: Lang;
  onMove: (m: Move) => void;
  disabled: boolean;
  zoomed?: boolean;
};
export function VariantBoard({
  state,
  game,
  hint,
  lang,
  onMove,
  disabled,
  zoomed,
}: Props) {
  const { mode, board, history, turn, line, winner } = state;
  const { width, layers = 1, height = width } = game;
  const i = { en: 0, es: 1, fr: 2 }[lang];
  const label = (en: string, es: string, fr: string) => [en, es, fr][i];
  const [selection, select] = useState<{
    key: string;
    step: number;
    from?: number;
  }>();
  const [localZoom, setZoom] = useState(false);
  const zoom = zoomed ?? localZoom;
  const [focus, setFocus] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const summaryId = useId();
  const moves = legal(state);
  const guide = typeof hint === "number" ? { position: hint } : hint;
  const locked = disabled || !!winner;
  const step = history.length;
  const action = (move: Move) => game.action?.(state, move)?.[i] ?? "";
  const actions = [...new Set(moves.map(action))];
  const guidedAction = guide && !locked ? action(guide) : undefined;
  const choice =
    selection?.step === step &&
    actions.includes(selection.key) &&
    (guidedAction === undefined || selection.key === guidedAction)
      ? selection
      : undefined;
  const key = choice?.key ?? (guide ? action(guide) : actions[0]);
  const from = choice?.from;
  const options = moves.filter((m) => action(m) === key);
  const paired = game.pair && options.some((m) => m.second !== undefined);
  const targets = new Map<number, Move>();
  for (const m of options) {
    if (from === undefined) {
      targets.set(m.position, m);
      if (mode === "collapse" && m.second !== undefined)
        targets.set(m.second, m);
    } else if (m.position === from && m.second !== undefined)
      targets.set(m.second, m);
    else if (mode === "collapse" && m.second === from)
      targets.set(m.position, m);
  }
  const last = history[step - 1];
  const nested = regions(
    state,
    guide && !locked && targets.has(guide.position)
      ? [guide.position]
      : targets.keys(),
    lang,
  );
  const status = nested?.target ?? game.status?.(state)?.[i];
  const isCube = mode === "qubic" || mode === "cubegravity";
  const plane = width * height;
  const layerTitle = isCube
    ? label("Layer", "Capa", "Niveau")
    : label("Board", "Tablero", "Grille");
  function navigate(e: KeyboardEvent<HTMLButtonElement>, p: number) {
    let next = p;
    switch (e.key) {
      case "ArrowRight":
        if ((p + 1) % width) next++;
        break;
      case "ArrowLeft":
        if (p % width) next--;
        break;
      case "ArrowUp":
        next -= width;
        break;
      case "ArrowDown":
        next += width;
        break;
      case "Home":
        next = e.ctrlKey ? 0 : p - (p % width);
        break;
      case "End":
        next = e.ctrlKey ? board.length - 1 : p + width - 1 - (p % width);
        break;
      case "PageDown":
        if (layers === 1) return;
        next += plane;
        break;
      case "PageUp":
        if (layers === 1) return;
        next -= plane;
        break;
      case "Escape":
        if (from === undefined) return;
        e.stopPropagation();
        select({ step, key });
        break;
      default:
        return;
    }
    e.preventDefault();
    root.current
      ?.querySelector<HTMLButtonElement>(`[data-pos="${next}"]`)
      ?.focus();
  }
  function cell(p: number) {
    const item = board[p];
    const owner = typeof item === "object" ? item?.player : item;
    const text = (!nested && game.cell?.(state, p)) || owner || "";
    const move = targets.get(p);

    const guided = p === (from === undefined ? guide?.position : guide?.second);
    const playable = !locked && (p === from || (!!move && (!guide || guided)));
    const col = p % width,
      row = Math.floor((p % plane) / width);
    const name = [
      nested?.cells[p].name,
      layers > 1 && `${layerTitle} ${Math.floor(p / plane) + 1}`,
      `${label("Row", "Fila", "Ligne")} ${row + 1}`,
      `${label("Column", "Columna", "Colonne")} ${col + 1}`,
      text || label("Empty", "Vacía", "Vide"),
      owner !== text && owner,
      typeof item === "object" && item?.size,
      line.includes(p) &&
        label("Winning line", "Línea ganadora", "Ligne gagnante"),
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <button
        key={p}
        type="button"
        className="pf-cell"
        data-pos={p}
        data-owner={owner || undefined}
        data-settled={nested?.cells[p].result || undefined}
        data-zone={
          (nested && (Math.floor(row / 3) + Math.floor(col / 3)) % 2 === 1) ||
          undefined
        }
        data-hint={guided || undefined}
        data-line={line.includes(p) || undefined}
        data-last={last?.position === p || undefined}
        data-selected={from === p || undefined}
        data-destination={(from !== undefined && !!move) || undefined}
        data-size={typeof item === "object" ? item?.size : undefined}
        tabIndex={focus === p ? 0 : -1}
        onFocus={() => setFocus(p)}
        onKeyDown={(e) => navigate(e, p)}
        aria-label={name}
        aria-disabled={!playable}
        onClick={() => {
          if (!playable) return;
          if (from === p) {
            select({ step, key });
            return;
          }
          if (!move) return;
          if (paired && from === undefined) {
            select({ step, key, from: p });
            return;
          }
          select(undefined);
          onMove(move);
        }}
      >
        {mode === "trio" ? (
          <span className="rings" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <i key={n} data-owner={text[n]} />
            ))}
          </span>
        ) : (
          <span className="v-mark" data-long={text.length > 2 || undefined}>
            {text}
          </span>
        )}
      </button>
    );
  }
  return (
    <div
      className="pf-root variant"
      lang={lang}
      data-mode={mode}
      data-dense={width >= 8 || undefined}
      data-player={turn}
      data-layers={layers}
      data-cube={isCube || undefined}
      style={
        {
          "--cols": width,
          "--rows": height,
          "--planes": layers,
        } as CSSProperties
      }
    >
      {nested?.summary && (
        <span hidden id={summaryId}>
          {nested.summary}
        </span>
      )}
      {status && (
        <p role="status" className="v-status">
          {status}
        </p>
      )}
      {actions[0] && !locked && (
        <div className="v-options">
          {actions.map((a) => (
            <button
              type="button"
              key={a}
              aria-pressed={a === key}
              disabled={guidedAction !== undefined && a !== guidedAction}
              onClick={() => select({ step, key: a })}
            >
              {a}
            </button>
          ))}
        </div>
      )}
      {paired && !locked && (
        <p className="v-status">
          {from === undefined
            ? label(
                "Choose the first square",
                "Elige la primera casilla",
                "Choisissez la première case",
              )
            : label(
                "Choose a destination or tap again to cancel",
                "Elige destino o repite para cancelar",
                "Choisissez la destination ou rappuyez pour annuler",
              )}
        </p>
      )}
      {width >= 15 && zoomed === undefined && (
        <button
          type="button"
          className="plain v-zoom"
          aria-pressed={zoom}
          onClick={() => setZoom(!zoom)}
        >
          {zoom
            ? label("Fit board", "Ajustar", "Ajuster")
            : label("Zoom in", "Ampliar", "Agrandir")}
        </button>
      )}
      <div className="v-window" data-zoom={zoom || undefined} ref={root}>
        <div
          className="pf-board"
          role="group"
          aria-label={game.name[i]}
          aria-describedby={nested?.summary ? summaryId : undefined}
        >
          {Array.from({ length: layers }, (_, layer) => (
            <div
              key={layer}
              className="v-plane"
              data-closed={(!!state.small[layer] && layers > 1) || undefined}
            >
              {layers > 1 && (
                <b>
                  {layerTitle} {layer + 1}
                </b>
              )}
              <div className="v-grid">
                {Array.from({ length: plane }, (_, n) =>
                  cell(n + layer * plane),
                )}
                {nested?.overlays.map(({ row, col, span, result, active }) => (
                  <span
                    key={`${row}-${col}-${span}`}
                    className="v-region"
                    aria-hidden="true"
                    data-outer={span === 9 || undefined}
                    data-active={active || undefined}
                    data-result={result || undefined}
                    style={{
                      gridRow: `${row + 1} / span ${span}`,
                      gridColumn: `${col + 1} / span ${span}`,
                    }}
                  >
                    {result && <b>{result === "tie" ? "–" : result}</b>}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
