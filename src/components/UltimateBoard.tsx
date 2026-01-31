import { useTranslation } from "react-i18next";

interface UltimateBoardProps {
  board: (string | null)[]; // 81 cells: 9 small boards × 9 cells each
  onCellClick: (position: number) => void;
  disabled: boolean;
  currentPlayer: "X" | "O";
  playerSymbol: "X" | "O";
  nextSmallBoard: number | null; // Which small board must be played next (0-8, or null for any)
  smallBoardWinners: ("X" | "O" | "tie" | null)[]; // Winners of each small board
}

/**
 * Ultimate Tic-Tac-Toe Board Component
 *
 * Displays a 3x3 grid of 3x3 small boards (81 cells total).
 * Each small board can be won, tied, or still in play.
 * The nextSmallBoard indicates which board the current player must play in.
 */
export default function UltimateBoard({
  board,
  onCellClick,
  disabled,
  currentPlayer,
  playerSymbol,
  nextSmallBoard,
  smallBoardWinners,
}: UltimateBoardProps) {
  const { t } = useTranslation();

  /**
   * Get the cells of a specific small board (0-8)
   */
  const getSmallBoardCells = (smallBoardIndex: number): (string | null)[] => {
    const start = smallBoardIndex * 9;
    return board.slice(start, start + 9);
  };

  /**
   * Get the winning cells for a small board (for highlighting)
   */
  const getWinningCells = (smallBoard: (string | null)[]): number[] => {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8], // rows
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8], // columns
      [0, 4, 8],
      [2, 4, 6], // diagonals
    ];

    for (const line of lines) {
      const [a, b, c] = line;
      if (
        smallBoard[a] &&
        smallBoard[a] === smallBoard[b] &&
        smallBoard[a] === smallBoard[c]
      ) {
        return line;
      }
    }
    return [];
  };

  /**
   * Check if a small board is playable
   */
  const isSmallBoardPlayable = (smallBoardIndex: number): boolean => {
    // Board is won or tied
    if (smallBoardWinners[smallBoardIndex] !== null) {
      return false;
    }

    // Check if board is full
    const cells = getSmallBoardCells(smallBoardIndex);
    if (cells.every((cell) => cell !== null)) {
      return false;
    }

    // If nextSmallBoard is set, must play in that board
    if (nextSmallBoard !== null && nextSmallBoard !== smallBoardIndex) {
      return false;
    }

    return true;
  };

  /**
   * Get accessibility label for a cell
   */
  const getCellLabel = (
    smallBoardIndex: number,
    cellIndex: number,
    cell: string | null,
  ): string => {
    const bigRow = Math.floor(smallBoardIndex / 3) + 1;
    const bigCol = (smallBoardIndex % 3) + 1;
    const smallRow = Math.floor(cellIndex / 3) + 1;
    const smallCol = (cellIndex % 3) + 1;
    const position = t("board.cell", {
      position: `${bigRow}-${bigCol}, ${smallRow}-${smallCol}`,
    });

    if (cell) {
      return `${position}, ${t("board.marked", { symbol: cell })}`;
    }
    return `${position}, ${t("board.empty")}`;
  };

  return (
    <div
      className="ultimate-board"
      role="grid"
      aria-label={t("lobby.ultimate")}
    >
      <div className="ultimate-board-grid">
        {Array.from({ length: 9 }, (_, smallBoardIndex) => {
          const smallBoard = getSmallBoardCells(smallBoardIndex);
          const winner = smallBoardWinners[smallBoardIndex];
          const isPlayable = isSmallBoardPlayable(smallBoardIndex);
          const isTarget = nextSmallBoard === smallBoardIndex;
          const winningCells =
            winner && winner !== "tie" ? getWinningCells(smallBoard) : [];

          return (
            <div
              key={smallBoardIndex}
              className={`ultimate-small-board ${
                !isPlayable ? "disabled" : ""
              } ${isTarget ? "target" : ""} ${
                winner ? `won-${winner.toLowerCase()}` : ""
              }`}
              role="grid"
              aria-label={`Small board ${smallBoardIndex + 1}${
                winner ? `, won by ${winner}` : ""
              }`}
            >
              {winner ? (
                <div
                  className="small-board-winner"
                  aria-label={`Won by ${winner}`}
                >
                  {winner === "tie" ? "=" : winner}
                </div>
              ) : (
                <div className="small-board-grid">
                  {smallBoard.map((cell, cellIndex) => {
                    const globalPosition = smallBoardIndex * 9 + cellIndex;
                    const isWinning = winningCells.includes(cellIndex);
                    const isClickable =
                      !disabled && isPlayable && cell === null;

                    return (
                      <button
                        key={cellIndex}
                        className={`ultimate-cell ${
                          cell ? `player-${cell.toLowerCase()}` : ""
                        } ${isWinning ? "winning" : ""} ${
                          !isClickable ? "disabled" : ""
                        }`}
                        onClick={() =>
                          isClickable && onCellClick(globalPosition)
                        }
                        disabled={!isClickable}
                        aria-label={getCellLabel(
                          smallBoardIndex,
                          cellIndex,
                          cell,
                        )}
                        aria-rowindex={Math.floor(cellIndex / 3) + 1}
                        aria-colindex={(cellIndex % 3) + 1}
                        aria-pressed={cell !== null}
                        data-position={globalPosition}
                      >
                        <span aria-hidden="true">{cell || ""}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
