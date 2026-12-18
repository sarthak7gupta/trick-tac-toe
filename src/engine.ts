import { type ExtraMode, extraModes, variant } from "./registry";
import type { Variant } from "./variant";
export const modes: Mode[] = [
  "classic",
  "quantum",
  "cube",
  "wild",
  "numerical",
  "gravity",
  "vanish",
  "coverup",
  "four",
  "ultimate",
  "gomoku",
  "gomoku9",
  "misere",
  "notakto",
  "sos",
  "treblecross",
  ...extraModes,
];
export type Mode = BaseMode | ExtraMode;
export type BaseMode =
  | "classic"
  | "quantum"
  | "cube"
  | "wild"
  | "numerical"
  | "coverup"
  | "misere"
  | "notakto"
  | "ultimate"
  | "sos"
  | "treblecross"
  | "four"
  | "gravity"
  | "vanish"
  | "gomoku"
  | "gomoku9";
export type Player = "X" | "O";
export type Size = "S" | "M" | "L";
export type Move = {
  position: number;
  size?: Size;
  symbol?: "X" | "S" | "O";
  second?: number;
  digit?: number;
};
export type State = {
  mode: Mode;
  board: (null | string | { player: Player; size: Size })[];
  turn: Player;
  winner: Player | "tie" | null;
  line: number[];
  pieces: Record<Player, Record<Size, number>>;
  next: number | null;
  small: (Player | "tie" | null)[];
  history: Move[];
  links?: Move[];
  data?: number[];
  seed?: number;
};

const sizes: Size[] = ["S", "M", "L"];

// Index each winning segment by the cells that can complete it.
function grid(width: number, length: number, height = width) {
  const lines: number[][] = [];
  const through: number[][][] = Array.from(
    { length: width * height },
    () => [],
  );
  for (let i = 0; i < through.length; i++) {
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
    ]) {
      const x = (i % width) + dx * (length - 1);
      const y = Math.floor(i / width) + dy * (length - 1);
      if (x < 0 || x >= width || y >= height) continue;
      const line = Array.from({ length }, (_, j) => i + j * (dx + width * dy));
      lines.push(line);
      for (const cell of line) through[cell].push(line);
    }
  }
  return { lines, through };
}
const classic = grid(3, 3);
// Any line crossing layers joins two outer cells through an integral midpoint.
function cubeGrid() {
  const lines = [0, 9, 18].flatMap((offset) =>
    classic.lines.map((line) => line.map((i) => offset + i)),
  );
  for (let a = 0; a < 9; a++) {
    for (let b = 18; b < 27; b++) {
      if (((a % 3) + (b % 3)) % 2 === 0 && (a + b) % 2 === 0)
        lines.push([a, (a + b) / 2, b]);
    }
  }
  return {
    lines,
    through: Array.from({ length: 27 }, (_, i) =>
      lines.filter((line) => line.includes(i)),
    ),
  };
}

const grids = {
  quantum: classic,
  wild: classic,
  numerical: classic,
  cube: cubeGrid(),
  classic,
  coverup: classic,
  misere: classic,
  notakto: classic,
  vanish: classic,
  ultimate: classic,
  sos: grid(8, 3),
  treblecross: grid(1, 3, 15),
  four: grid(5, 4),
  gravity: grid(4, 3),
  gomoku9: grid(9, 5),
  gomoku: grid(15, 5),
};

export function fresh(mode: Mode) {
  return initial(mode, Math.floor(Math.random() * 0x100000000));
}
export function initial(mode: Mode, seed = 0): State {
  if (!modes.includes(mode)) throw new Error("Unknown mode");
  const game = variant(mode);
  const length = game
    ? game.width * (game.height ?? game.width) * (game.layers ?? 1)
    : mode === "ultimate"
      ? 81
      : grids[mode as BaseMode].through.length;
  return {
    mode,
    board: Array(length).fill(null),
    turn: "X",
    winner: null,
    line: [],
    pieces: { X: { S: 3, M: 3, L: 3 }, O: { S: 3, M: 3, L: 3 } },
    next: null,
    small: Array(9).fill(null),
    history: [],
    ...(mode === "quantum" ? { links: [] } : {}),
    ...(game ? { seed, ...game.setup?.() } : {}),
  };
}

function landing(board: State["board"], column: number) {
  for (let i = 12 + column; i >= 0; i -= 4) if (board[i] === null) return i;
  return -1;
}

function usableDigit(state: State, digit: number) {
  return (
    Number.isInteger(digit) &&
    digit >= 1 &&
    digit <= 9 &&
    digit % 2 === (state.turn === "X" ? 1 : 0) &&
    !state.board.includes(String(digit))
  );
}

function available(
  state: State,
  { position, size, symbol, second, digit }: Move,
) {
  const { mode, board, pieces, turn, small, next } = state;
  if (!Number.isInteger(position) || position < 0 || position >= board.length)
    return false;
  if (second !== undefined && mode !== "quantum") return false;
  if (digit !== undefined && mode !== "numerical") return false;
  const cell = board[position];
  if (mode === "coverup") {
    return (
      symbol === undefined &&
      size !== undefined &&
      sizes.includes(size) &&
      pieces[turn][size] > 0 &&
      (cell === null ||
        (typeof cell === "object" &&
          sizes.indexOf(cell.size) < sizes.indexOf(size)))
    );
  }
  if (cell !== null || size !== undefined) return false;
  if (mode === "wild") return symbol === "X" || symbol === "O";
  if (mode === "sos") return symbol === "S" || symbol === "O";
  if (symbol !== undefined) return false;
  if (mode === "numerical")
    return digit !== undefined && usableDigit(state, digit);
  if (mode === "quantum") {
    if (second === undefined)
      return board.filter((c) => c === null).length === 1;
    return (
      Number.isInteger(second) && position !== second && board[second] === null
    );
  }
  if (mode === "ultimate") {
    const index = Math.floor(position / 9);
    return small[index] === null && (next === null || next === index);
  }
  return true;
}

export function legal(state: State): Move[] {
  if (state.winner) return [];
  const game = variant(state.mode);
  if (game) return game.legal(state);
  const moves: Move[] = [];
  if (state.mode === "quantum") {
    const free = state.board.flatMap((cell, i) => (cell === null ? [i] : []));
    if (free.length === 1) return [{ position: free[0] }];
    for (const position of free)
      for (const second of free)
        if (second > position) moves.push({ position, second });
    return moves;
  }
  for (
    let i = 0;
    i < (state.mode === "gravity" ? 4 : state.board.length);
    i++
  ) {
    if (state.mode === "coverup") {
      for (const size of sizes)
        if (available(state, { position: i, size }))
          moves.push({ position: i, size });
    } else if (state.mode === "numerical") {
      if (state.board[i] !== null) continue;
      for (let digit = 1; digit <= 9; digit++)
        if (usableDigit(state, digit)) moves.push({ position: i, digit });
    } else if (state.mode === "sos" || state.mode === "wild") {
      if (state.board[i] === null)
        moves.push(
          { position: i, symbol: state.mode === "wild" ? "X" : "S" },
          { position: i, symbol: "O" },
        );
    } else {
      const position = state.mode === "gravity" ? landing(state.board, i) : i;
      if (available(state, { position })) moves.push({ position });
    }
  }
  return moves;
}

function mark(cell: State["board"][number]) {
  return typeof cell === "object" ? (cell?.player ?? null) : cell;
}

function localLine(board: State["board"], index: number, player: Player) {
  return (
    classic.lines
      .find((line) => line.every((i) => board[index * 9 + i] === player))
      ?.map((i) => index * 9 + i) ?? []
  );
}

function resolveUltimate(state: State, position: number, player: Player) {
  const index = Math.floor(position / 9);
  const { board, small } = state;
  if (localLine(board, index, player).length) small[index] = player;
  else if (board.slice(index * 9, index * 9 + 9).every(Boolean))
    small[index] = "tie";
  const won = classic.through[index].find((line) =>
    line.every((i) => small[i] === player),
  );
  if (won) {
    state.winner = player;
    state.line = won.flatMap((i) => localLine(board, i, player));
  } else if (small.every(Boolean)) state.winner = "tie";
  state.next = state.winner || small[position % 9] ? null : position % 9;
}

// Active links form a forest. Tentatively pin the new mark to the lower
// endpoint and trace the forced assignments. Commit only if the path closes.
function resolveQuantum(
  state: State,
  position: number,
  second: number,
  turn: Player,
) {
  const links = state.links ?? [];
  const forced = new Map<number, Player>([[Math.min(position, second), turn]]);
  for (const cell of forced.keys()) {
    for (const link of links) {
      if (link.second === undefined || link.digit === undefined) continue;
      if (link.position !== cell && link.second !== cell) continue;
      const next = link.position === cell ? link.second : link.position;
      if (!forced.has(next)) forced.set(next, link.digit % 2 ? "X" : "O");
    }
  }
  if (!forced.has(Math.max(position, second))) {
    state.links = [...links, { position, second, digit: state.history.length }];
    return;
  }
  state.links = links.filter((link) => !forced.has(link.position));
  for (const [cell, player] of forced) state.board[cell] = player;
  for (const line of classic.lines) {
    const player = state.board[line[0]];
    if (
      (player === "X" || player === "O") &&
      line.every((i) => state.board[i] === player)
    ) {
      if (state.winner && state.winner !== player) {
        state.winner = "tie";
        state.line = [];
        return;
      }
      state.winner = player;
      state.line = line.slice();
    }
  }
  if (!state.winner && state.board.every(Boolean)) state.winner = "tie";
}

export function sameMove(a: Move, b: Move) {
  return (
    a.position === b.position &&
    a.second === b.second &&
    a.size === b.size &&
    a.symbol === b.symbol &&
    a.digit === b.digit
  );
}
// Only use moves returned by the rule module here. Network and replay input
// must go through play() first.
function applyVariant(game: Variant, state: State, move: Move): State {
  const next: State = {
    ...state,
    board: state.board.slice(),
    small: state.small.slice(),
    line: [],
    pieces: { X: { ...state.pieces.X }, O: { ...state.pieces.O } },
    history: [...state.history, move],
    turn: state.turn === "X" ? "O" : "X",
  };
  if (state.data) next.data = state.data.slice();
  if (state.links) next.links = state.links.slice();
  game.apply(next, move, state.turn);
  if (!next.winner && (next.history.length >= 1024 || !game.legal(next).length))
    next.winner = "tie";
  return next;
}
export function play(state: State, move: Move): State {
  const { mode, turn, history } = state;
  const { size, symbol, second, digit } = move;
  let { position } = move;
  if (
    state.winner ||
    !Number.isInteger(position) ||
    position < 0 ||
    position >= state.board.length
  )
    throw new Error("Illegal move");
  const game = variant(mode);
  if (game) {
    const action = game
      .legal(state)
      .find((candidate) => sameMove(candidate, move));
    if (!action) throw new Error("Illegal move");
    return applyVariant(game, state, action);
  }
  if (mode === "gravity") position = landing(state.board, position % 4);
  if (!available(state, { position, size, symbol, second, digit }))
    throw new Error("Illegal move");
  const action: Move = size
    ? { position, size }
    : symbol
      ? { position, symbol }
      : second !== undefined
        ? { position, second }
        : digit !== undefined
          ? { position, digit }
          : { position };
  const board = state.board.slice();
  const other = turn === "X" ? "O" : "X";
  const result: State = {
    ...state,
    board,
    turn: other,
    history: [...history, action],
  };
  if (second !== undefined) {
    resolveQuantum(result, position, second, turn);
    return result;
  }
  if (digit !== undefined) {
    board[position] = String(digit);
  } else if (size) {
    const stock = state.pieces[turn];
    result.pieces = {
      ...state.pieces,
      [turn]: { ...stock, [size]: stock[size] - 1 },
    };
    board[position] = { player: turn, size };
  } else {
    board[position] =
      symbol ?? (mode === "notakto" || mode === "treblecross" ? "X" : turn);
  }
  // In Vanish turns always alternate, so the fourth-most-recent own mark is six plies back.
  if (mode === "vanish" && history.length >= 6)
    board[history[history.length - 6].position] = null;
  if (mode === "ultimate") {
    result.small = state.small.slice();
    resolveUltimate(result, position, turn);
    return result;
  }
  const line = grids[mode as BaseMode].through[position].find((cells) =>
    mode === "gomoku"
      ? exactFive(board, cells, turn)
      : mode === "numerical"
        ? cells.every((i) => board[i] !== null) &&
          cells.reduce((sum, i) => sum + Number(board[i]), 0) === 15
        : cells.every(
            (i, j) =>
              mark(board[i]) ===
              (mode === "sos" ? "SOS"[j] : mark(board[position])),
          ),
  );
  if (line) {
    result.line = line.slice();
    result.winner = mode === "misere" || mode === "notakto" ? other : turn;
  } else if (mode === "coverup") {
    if (!legal(result).length) {
      result.turn = turn;
      if (!legal(result).length) result.winner = "tie";
    }
  } else if (
    board.every(Boolean) ||
    (mode === "vanish" && result.history.length >= 60)
  ) {
    result.winner = "tie";
  }
  return result;
}

function exactFive(board: State["board"], cells: number[], player: Player) {
  if (!cells.every((i) => board[i] === player)) return false;
  const step = cells[1] - cells[0];
  const continues = (i: number, j: number) =>
    Math.abs((i % 15) - (j % 15)) <= 1 && board[j] === player;
  return (
    !continues(cells[0], cells[0] - step) &&
    !continues(cells[4], cells[4] + step)
  );
}
const win = 1_000_000;
function outcome(state: State, player: Player) {
  if (state.winner === "tie") return 0;
  return (state.winner === player ? 1 : -1) * (win - state.history.length);
}

// Reward unblocked lines, weighting near-complete ones more heavily.
function potential(cells: State["board"], lines: number[][], player: Player) {
  let score = 0;
  for (const line of lines) {
    let own = 0;
    let enemy = 0;
    for (const i of line) {
      const value = mark(cells[i]);
      if (value === player) own++;
      else if (value) enemy++;
    }
    if (!enemy && own) score += 6 ** own;
    if (!own && enemy) score -= 6 ** enemy;
  }
  return score;
}

function estimate(state: State, player: Player) {
  const { mode, board, small } = state;
  if (mode === "ultimate") {
    let score = potential(small, classic.lines, player) * 100;
    for (let i = 0; i < 9; i++) {
      if (!small[i])
        score += potential(
          board.slice(i * 9, i * 9 + 9),
          classic.lines,
          player,
        );
    }
    return score;
  }
  if (mode === "numerical") {
    let score = 0;
    for (const line of classic.lines) {
      const filled = line.filter((i) => board[i] !== null);
      if (filled.length !== 2) continue;
      const needed = 15 - Number(board[filled[0]]) - Number(board[filled[1]]);
      if (usableDigit(state, needed)) score++;
    }
    return state.turn === player ? score : -score;
  }
  if (mode === "wild") {
    const threats = classic.lines.filter((line) => {
      const filled = line.map((i) => board[i]).filter(Boolean);
      return filled.length === 2 && filled[0] === filled[1];
    });
    return threats.length * (state.turn === player ? 1 : -1);
  }
  if (mode === "sos" || mode === "treblecross" || mode === "notakto") {
    // A pair in a shared sequence gives the next player a finishing move.
    const target = mode === "sos" ? "SOS" : "XXX";
    let threats = 0;
    for (const line of grids[mode].lines) {
      if (
        line.every((i, j) => !board[i] || board[i] === target[j]) &&
        line.filter((i) => board[i]).length === 2
      )
        threats++;
    }
    return (
      threats * (state.turn === player ? 1 : -1) * (mode === "notakto" ? -1 : 1)
    );
  }
  return (
    potential(board, grids[mode as BaseMode].lines, player) *
    (mode === "misere" ? -1 : 1)
  );
}

// For these games the board determines every future option, including whose turn it is.
const solvable = new Set<Mode>([
  "classic",
  "misere",
  "notakto",
  "treblecross",
  "wild",
]);
function solve(
  state: State,
  player: Player,
  memo: Map<string, number>,
): number {
  if (state.winner) return outcome(state, player);
  const key = state.board.map((cell) => cell ?? "-").join("");
  const cached = memo.get(key);
  if (cached !== undefined) return cached;
  const maximize = state.turn === player;
  let best = maximize ? -Infinity : Infinity;
  for (const move of legal(state)) {
    const score = solve(play(state, move), player, memo);
    best = maximize ? Math.max(best, score) : Math.min(best, score);
  }
  memo.set(key, best);
  return best;
}

function search(
  state: State,
  player: Player,
  depth: number,
  alpha: number,
  beta: number,
): number {
  if (state.winner) return outcome(state, player);
  if (!depth) return estimate(state, player);
  // Cover Up can give the same player consecutive moves.
  const maximize = state.turn === player;
  let best = maximize ? -Infinity : Infinity;
  for (const move of legal(state)) {
    const score = search(play(state, move), player, depth - 1, alpha, beta);
    if (maximize) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }
    if (alpha >= beta) break;
  }
  return best;
}

export function bot(
  state: State,
  difficulty: "easy" | "medium" | "hard",
): Move {
  const moves = legal(state);
  if (!moves.length) throw new Error("No legal moves");
  if (difficulty === "easy")
    return moves[Math.floor(Math.random() * moves.length)];
  const { turn, mode } = state;
  const game = variant(mode);
  if (game) {
    // Explore immediate wins and safe replies with a bounded reply budget
    // on high-branching boards.
    let best = -Infinity;
    let chosen = moves[0];
    const candidates = moves.map((move) => ({
      move,
      next: applyVariant(game, state, move),
    }));
    const winNow = candidates.find((c) => c.next.winner === turn);
    if (winNow) return winNow.move;
    for (const { move, next } of candidates) {
      const col = move.position % game.width;
      const row =
        Math.floor(move.position / game.width) % (game.height ?? game.width);
      const middle = (game.width - 1) / 2;
      let score = next.winner
        ? outcome(next, turn)
        : (game.evaluate?.(next, turn) ??
          1 / (1 + Math.abs(col - middle) + Math.abs(row - middle)));
      if (difficulty === "hard" && !next.winner && next.turn !== turn) {
        const replies = game.legal(next);
        if (replies.length * moves.length <= 6500) {
          let worst = Infinity;
          for (const reply of replies) {
            const future = applyVariant(game, next, reply);
            worst = Math.min(
              worst,
              future.winner
                ? outcome(future, turn)
                : (game.evaluate?.(future, turn) ?? 0),
            );
            if (worst < -win / 2) break;
          }
          score += worst;
        }
      }
      if (score > best) {
        chosen = move;
        best = score;
      }
    }
    return chosen;
  }
  const memo = new Map<string, number>();
  const exact = difficulty === "hard" && solvable.has(mode);
  const depth =
    difficulty === "medium"
      ? 0
      : mode === "gravity"
        ? 6
        : mode === "vanish"
          ? 5
          : mode === "coverup" ||
              mode === "four" ||
              mode === "cube" ||
              mode === "quantum" ||
              mode === "numerical"
            ? 2
            : 1;
  let choice = moves[0];
  let best = -Infinity;
  for (const move of moves) {
    const child = play(state, move);
    if (child.winner === turn) return move;
    const score = exact
      ? solve(child, turn, memo)
      : search(child, turn, depth, best, Infinity);
    if (score > best) {
      best = score;
      choice = move;
    }
  }
  return choice;
}
