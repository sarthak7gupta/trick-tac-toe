import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useContext,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { CubeView } from "./CubeView";
import { Design } from "./design";
import { legal, type Move, type Size, type State } from "./engine";
import "./playfield.css";
import { variant } from "./registry";
import { VariantBoard } from "./VariantBoard";

type Props = {
  state: State;
  hint?: number | Move;
  disabled: boolean;
  zoomed?: boolean;
  onMove: (move: Move) => void;
  lang: "en" | "es" | "fr";
};

const copy = {
  en: {
    board: "Board",
    layer: "Layer",
    jump: "Use Page Up or Page Down to switch layers.",
    number: "Choose a number",
    first: "Choose the first square",
    second: "Choose a second square. Select the first again to cancel.",
    single: "Play the last square",
    selected: "Selected",
    row: "Row",
    col: "Column",
    empty: "Empty",
    last: "Last move",
    line: "Completed line",
    fade: "Disappears next",
    tie: "Draw",
    piece: "Choose or drag a piece",
    symbol: "Choose a letter",
    S: "Small",
    M: "Medium",
    L: "Large",
    left: "remaining",
    land: "Lands in row",
    keys: "Use arrow keys to move and Enter or Space to play.",
  },
  es: {
    board: "Tablero",
    layer: "Capa",
    jump: "Usa Re Pág o Av Pág para cambiar de capa.",
    number: "Elige un número",
    first: "Elige la primera casilla",
    second: "Elige otra casilla. Repite la primera para cancelar.",
    single: "Juega la última casilla",
    selected: "Seleccionada",
    row: "Fila",
    col: "Columna",
    empty: "Vacía",
    last: "Última jugada",
    line: "Línea completa",
    fade: "Desaparece en la próxima jugada",
    tie: "Empate",
    piece: "Elige o arrastra una ficha",
    symbol: "Elige una letra",
    S: "Pequeña",
    M: "Mediana",
    L: "Grande",
    left: "disponibles",
    land: "Cae en la fila",
    keys: "Usa las flechas para moverte y Entrar o Espacio para jugar.",
  },
  fr: {
    board: "Grille",
    layer: "Niveau",
    jump: "Utilisez Page précédente ou Page suivante pour changer de niveau.",
    number: "Choisissez un nombre",
    first: "Choisissez la première case",
    second:
      "Choisissez une autre case. Resélectionnez la première pour annuler.",
    single: "Jouez la dernière case",
    selected: "Sélectionnée",
    row: "Ligne",
    col: "Colonne",
    empty: "Vide",
    last: "Dernier coup",
    line: "Alignement complet",
    fade: "Disparaît au prochain coup",
    tie: "Égalité",
    piece: "Choisissez ou glissez un pion",
    symbol: "Choisissez une lettre",
    S: "Petit",
    M: "Moyen",
    L: "Grand",
    left: "en réserve",
    land: "Tombe à la ligne",
    keys: "Utilisez les flèches pour vous déplacer et Entrée ou Espace pour jouer.",
  },
};

const sizes: Size[] = ["S", "M", "L"];

function Mark({ value, size }: { value: string; size?: Size }) {
  const tiles = useContext(Design) === "tiles";
  return (
    <svg
      className="pf-mark"
      data-mark={value}
      data-size={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <path
        d={
          value === "X"
            ? tiles
              ? "M20 16L80 84M80 16L20 84"
              : "M17 16Q47 40 82 83 M81 14C64 33 40 59 16 82"
            : value === "S"
              ? "M76 23C58 5 21 14 24 34S79 43 76 67C73 91 36 92 19 75"
              : tiles
                ? "M50 14a36 36 0 1 0 0 72a36 36 0 1 0 0-72Z"
                : "M59 13C30 6 10 30 13 58C16 86 48 95 71 80C95 64 91 20 57 13"
        }
      />
    </svg>
  );
}

// In Ultimate and Cube, swapping the inner row and outer column converts in either direction.
function transpose(position: number) {
  return (
    27 * Math.floor(position / 27) +
    9 * (Math.floor(position / 3) % 3) +
    3 * (Math.floor(position / 9) % 3) +
    (position % 3)
  );
}

type Drag = {
  id: number;
  x: number;
  y: number;
  size: Size;
  position?: number;
  state: State;
};

export default function Playfield(props: Props) {
  const game =
    props.state.mode === "gomoku"
      ? {
          width: 15,
          name: ["Gomoku", "Gomoku", "Gomoku"] as [string, string, string],
        }
      : variant(props.state.mode);
  if (game)
    return <VariantBoard key={props.state.mode} game={game} {...props} />;
  return <Board key={props.state.mode} {...props} />;
}

function Board({ state, disabled, onMove, lang, hint }: Props) {
  const { mode, board, history, turn, winner, line } = state;
  const t = copy[lang];
  const ultimate = mode === "ultimate";
  const gravity = mode === "gravity";
  const cover = mode === "coverup";
  const sos = mode === "sos";
  const cube = mode === "cube";
  const numerical = mode === "numerical";
  const quantum = mode === "quantum";
  const wild = mode === "wild";
  const width = cube ? 3 : mode === "treblecross" ? 1 : Math.sqrt(board.length);
  const locked = disabled || !!winner;
  const lastMove = history[history.length - 1];
  const guide = typeof hint === "number" ? { position: hint } : hint;
  const fading =
    mode === "vanish" && !winner
      ? history[history.length - 6]?.position
      : undefined;
  const grid = useRef<HTMLDivElement>(null);
  const [hovered, hover] = useState<number>();
  const [focus, setFocus] = useState(0);
  const [choice, setChoice] = useState<Size>();
  const [letterChoice, setSymbol] = useState<Move["symbol"]>();
  const [digitChoice, setDigit] = useState<number>();
  const [anchor, setAnchor] = useState<{ position: number; state: State }>();
  const first =
    !locked && anchor?.state === state ? anchor.position : undefined;
  const suggested =
    first !== undefined && first === guide?.position
      ? guide?.second
      : guide?.position;
  const [drag, setDrag] = useState<Drag | null>(null);
  const activeDrag = !locked && drag?.state === state ? drag : null;
  const moves = legal(state);
  const digits = numerical
    ? [
        ...new Set(
          moves.flatMap((m) => (m.digit === undefined ? [] : [m.digit])),
        ),
      ].sort((a, b) => a - b)
    : [];
  const digit =
    digitChoice !== undefined && digits.includes(digitChoice)
      ? digitChoice
      : guide?.digit !== undefined && digits.includes(guide.digit)
        ? guide.digit
        : digits[0];
  const letters = wild ? (["X", "O"] as const) : (["S", "O"] as const);
  const symbol = letterChoice ?? guide?.symbol ?? letters[0];
  const available = new Set(moves.map((m) => m.size));
  const preferred = choice ?? guide?.size ?? "S";
  const size = available.has(preferred) ? preferred : moves[0]?.size;
  const selected = activeDrag?.size ?? size;
  const targets = new Map<number, Move>();
  for (const move of moves) {
    if (quantum && move.second !== undefined) {
      // The engine stores an unordered pair once. Either endpoint can start it.
      if (first === undefined || first === move.second)
        targets.set(move.position, move);
      if (first === undefined || first === move.position)
        targets.set(move.second, move);
      continue;
    }
    if (
      (cover && move.size !== selected) ||
      ((sos || wild) && move.symbol !== symbol) ||
      (numerical && move.digit !== digit)
    )
      continue;
    targets.set(gravity ? move.position % width : move.position, move);
  }

  function navigate(e: KeyboardEvent<HTMLButtonElement>, pos: number) {
    if (e.altKey || e.metaKey) return;
    if (e.key === "Escape" && first !== undefined) {
      e.preventDefault();
      e.stopPropagation();
      setAnchor(undefined);
      return;
    }
    const current = ultimate ? transpose(pos) : pos;
    const col = current % width;
    let next = current;
    switch (e.key) {
      case "PageDown":
      case "PageUp":
        if (!cube) return;
        next += e.key === "PageDown" ? 9 : -9;
        break;
      case "ArrowLeft":
        if (col) next--;
        break;
      case "ArrowRight":
        if (col < width - 1) next++;
        break;
      case "ArrowDown":
        next += width;
        break;
      case "ArrowUp":
        next -= width;
        break;
      case "Home":
        next = e.ctrlKey ? 0 : current - col;
        break;
      case "End":
        next = e.ctrlKey ? board.length - 1 : current - col + width - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    grid.current
      ?.querySelector<HTMLButtonElement>(
        `[data-pos="${ultimate ? transpose(next) : next}"]`,
      )
      ?.focus();
  }

  function hit(e: PointerEvent) {
    const button = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-pos]");
    if (button && grid.current?.contains(button))
      return Number(button.dataset.pos);
  }
  function start(e: PointerEvent<HTMLButtonElement>, piece: Size) {
    if (locked || !e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({
      state,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      size: piece,
    });
  }
  function drop(e: PointerEvent<HTMLButtonElement>) {
    if (!activeDrag || activeDrag.id !== e.pointerId) return;
    const position = hit(e);
    setDrag(null);
    const move = position === undefined ? undefined : targets.get(position);
    if (move) onMove(move);
  }

  function cell(pos: number) {
    const visual = ultimate ? transpose(pos) : pos;
    const row = Math.floor((cube ? pos % 9 : visual) / width) + 1;
    const col = (visual % width) + 1;
    const item = board[pos];
    const piece = typeof item === "object" ? item : null;
    const value = typeof item === "string" ? item : piece?.player;
    const move = targets.get(gravity ? pos % width : pos);
    const playable = (!!move || first === pos) && !locked;
    const last = pos === lastMove?.position || pos === lastMove?.second;
    const links = quantum
      ? state.links?.filter((m) => m.position === pos || m.second === pos)
      : undefined;
    const tags = links?.map((m) => ((m.digit ?? 0) % 2 ? "X" : "O") + m.digit);
    const number = numerical && value ? Number(value) : undefined;
    const winning = line.includes(pos);
    const name = [
      cube && `${t.layer} ${Math.floor(pos / 9) + 1}`,
      `${t.row} ${row}`,
      `${t.col} ${col}`,
      tags?.length ? tags.join(", ") : (value ?? t.empty),
      first === pos && t.selected,
      pos === suggested &&
        { en: "Suggested move", es: "Jugada sugerida", fr: "Coup suggéré" }[
          lang
        ],
      piece && t[piece.size],
      last && t.last,
      winning && t.line,
      pos === fading && t.fade,
      gravity && move && `${t.land} ${Math.floor(move.position / width) + 1}`,
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <button
        type="button"
        key={pos}
        className="pf-cell"
        data-pos={pos}
        data-tile={
          number ? (number % 2 ? "X" : "O") : value === "S" ? "X" : value
        }
        data-aligned={
          (cube &&
            !winner &&
            hovered !== undefined &&
            hovered !== pos &&
            hovered % 9 === pos % 9) ||
          undefined
        }
        onPointerEnter={
          cube
            ? (e) => {
                if (e.pointerType !== "touch") hover(pos);
              }
            : undefined
        }
        onPointerLeave={cube ? () => hover(undefined) : undefined}
        onBlur={cube ? () => hover(undefined) : undefined}
        data-hint={pos === suggested || undefined}
        aria-label={name}
        aria-disabled={!playable}
        data-last={last || undefined}
        data-line={winning || undefined}
        data-fade={pos === fading || undefined}
        data-target={
          (playable &&
            (first === pos ||
              activeDrag?.position === pos ||
              (gravity && move?.position === pos))) ||
          undefined
        }
        tabIndex={focus === pos ? 0 : -1}
        onFocus={(e) => {
          setFocus(pos);
          if (cube && e.currentTarget.matches(":focus-visible")) hover(pos);
        }}
        onKeyDown={(e) => navigate(e, pos)}
        onClick={() => {
          if (!playable) return;
          if (pos === first) setAnchor(undefined);
          else if (move) {
            if (quantum && first === undefined && move.second !== undefined) {
              setAnchor({ position: pos, state });
              return;
            }
            setAnchor(undefined);
            setDigit(undefined);
            onMove(move);
          }
        }}
      >
        {tags && tags.length > 0 && (
          <span className="pf-links">
            {tags.map((tag) => (
              <b key={tag} data-owner={tag[0]}>
                {tag}
              </b>
            ))}
          </span>
        )}
        {value && (
          <span key={last ? history.length : 0} className="pf-stamp">
            {number !== undefined ? (
              <b className="pf-digit" data-owner={number % 2 ? "X" : "O"}>
                {number}
              </b>
            ) : (
              <Mark value={value} size={piece?.size} />
            )}
          </span>
        )}
      </button>
    );
  }

  const surface = (
    <div
      className="pf-board"
      role="group"
      aria-label={`${t.board}. ${t.keys}${cube ? ` ${t.jump}` : ""}`}
      ref={grid}
      style={{ "--pf-n": ultimate ? 3 : width } as CSSProperties}
    >
      {cube
        ? [0, 1, 2].map((layer) => (
            <div
              key={layer}
              className="pf-layer"
              role="group"
              aria-label={`${t.layer} ${layer + 1}`}
            >
              <span aria-hidden="true">
                {t.layer} {layer + 1}
              </span>
              <div className="pf-mini">
                {Array.from({ length: 9 }, (_, j) => cell(layer * 9 + j))}
              </div>
            </div>
          ))
        : ultimate
          ? state.small.map((result, i) => {
              const won = line.some((p) => Math.floor(p / 9) === i);
              return (
                <div
                  key={i}
                  className="pf-mini"
                  role="group"
                  aria-label={[
                    `${t.board} ${i + 1}`,
                    result === "tie" ? t.tie : result,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  data-active={state.next === i || undefined}
                  data-closed={!!result || undefined}
                  data-line={won || undefined}
                >
                  {Array.from({ length: 9 }, (_, j) => cell(i * 9 + j))}
                  {result && (
                    <span aria-hidden="true" className="pf-result">
                      {result === "tie" ? "=" : <Mark value={result} />}
                    </span>
                  )}
                </div>
              );
            })
          : board.map((_, i) => cell(i))}
    </div>
  );
  return (
    <div
      className="pf-root"
      lang={lang}
      data-mode={mode}
      data-dense={width >= 8 || undefined}
      data-player={turn}
    >
      {quantum && !winner && (
        <div className="pf-prompt" role="status">
          {first !== undefined
            ? t.second
            : moves[0]?.second === undefined
              ? t.single
              : t.first}
        </div>
      )}
      {(cover || sos || wild || digits.length > 0) && (
        <fieldset className="pf-options" disabled={locked}>
          <legend>{cover ? t.piece : numerical ? t.number : t.symbol}</legend>
          <div className="pf-choices">
            {cover
              ? sizes.map((piece) => {
                  const count = state.pieces[turn][piece];
                  return (
                    <button
                      key={piece}
                      type="button"
                      className="pf-option"
                      disabled={!available.has(piece)}
                      aria-pressed={piece === selected}
                      aria-label={`${t[piece]}, ${count} ${t.left}`}
                      onClick={() => setChoice(piece)}
                      onPointerDown={(e) => start(e, piece)}
                      onPointerMove={(e) => {
                        if (activeDrag?.id === e.pointerId)
                          setDrag({
                            ...activeDrag,
                            x: e.clientX,
                            y: e.clientY,
                            position: hit(e),
                          });
                      }}
                      onPointerUp={drop}
                      onLostPointerCapture={() => setDrag(null)}
                      onPointerCancel={() => setDrag(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setDrag(null);
                      }}
                    >
                      <Mark value={turn} size={piece} />
                      <span>
                        {t[piece]} <b>×{count}</b>
                      </span>
                    </button>
                  );
                })
              : numerical
                ? digits.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="pf-option"
                      aria-pressed={digit === n}
                      onClick={() => setDigit(n)}
                    >
                      {n}
                    </button>
                  ))
                : letters.map((letter) => (
                    <button
                      className="pf-option"
                      type="button"
                      key={letter}
                      aria-label={letter}
                      disabled={!moves.some((m) => m.symbol === letter)}
                      aria-pressed={symbol === letter}
                      onClick={() => setSymbol(letter)}
                    >
                      <Mark value={letter} />
                    </button>
                  ))}
          </div>
        </fieldset>
      )}
      {cube ? (
        <CubeView state={state} lang={lang}>
          {surface}
        </CubeView>
      ) : (
        surface
      )}
      {mode === "vanish" && (
        <div className="pf-note" role="status">
          {fading !== undefined && (
            <>
              <i aria-hidden="true" />
              {t.fade}
              <span className="pf-sr">
                {t.row} {Math.floor(fading / width) + 1}, {t.col}{" "}
                {(fading % width) + 1}
              </span>
            </>
          )}
        </div>
      )}
      {activeDrag &&
        createPortal(
          <div
            aria-hidden="true"
            className="pf-ghost"
            style={{
              left: activeDrag.x,
              top: activeDrag.y,
              color: `var(--${turn.toLowerCase()})`,
            }}
          >
            <Mark value={turn} size={activeDrag.size} />
          </div>,
          document.body,
        )}
    </div>
  );
}
