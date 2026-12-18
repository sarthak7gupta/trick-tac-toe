import type { Move, Player, State } from "./engine";
export type Labels = [string, string, string];
export type Variant = {
  name: Labels;
  rule: Labels;
  width: number;
  height?: number;
  layers?: number;
  // Returns overrides for the initial state. Default is an empty board.
  setup?: () => Partial<State>;
  // Pure legal moves. The host filters finished games.
  legal: (state: State) => Move[];
  // Mutate a fresh copy. Host has already appended move, switched turn and cloned
  // board, small, pieces, line, links and data. actor is the player who moved.
  apply: (next: State, move: Move, actor: Player) => void;
  // Optional extra cell content, indexed by board position. Empty string for blank.
  cell?: (state: State, pos: number) => string;
  status?: (state: State) => Labels;
  // Choose an action before clicking a cell. Same strings group same actions.
  action?: (state: State, move: Move) => Labels;
  // If true, second is a second cell index to click AFTER position. Otherwise
  // action must disambiguate moves at one position including any second field.
  pair?: boolean;
  // Example moves, last move is player's guided action. Any legal example.
  example?: Move[];
  evaluate?: (state: State, player: Player) => number;
  // Variants with secret information or custom boards can use local-only play.
  localOnly?: boolean;
};
