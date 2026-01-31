import { useTranslation } from "react-i18next";

interface SOSBoardProps {
  board: (string | null)[]; // 64 cells (8x8 grid)
  onCellClick: (position: number) => void;
  disabled: boolean;
  winningCells: number[];
  currentPlayer: "X" | "O";
  playerSymbol: "X" | "O";
}

/**
 * SOS Board Component
 *
 * Displays an 8x8 grid where players place "S" or "O" symbols.
 * A player wins by completing an SOS sequence (S-O-S) in any direction.
 */
export default function SOSBoard({
  board,
  onCellClick,
  disabled,
  winningCells,
  currentPlayer,
  playerSymbol,
}: SOSBoardProps) {
  const { t } = useTranslation();

  const getCellLabel = (index: number, cell: string | null) => {
    const row = Math.floor(index / 8) + 1;
    const col = (index % 8) + 1;
    const position = t("board.cell", { position: `${row}-${col}` });

    if (cell) {
      return `${position}, ${t("board.marked", { symbol: cell })}`;
    }
    return `${position}, ${t("board.empty")}`;
  };

  const getCellAriaLabel = (index: number, cell: string | null) => {
    const baseLabel = getCellLabel(index, cell);
    if (winningCells.includes(index)) {
      return `${baseLabel}, ${t("board.winning")}`;
    }
    if (!disabled && !cell) {
      return `${baseLabel}. ${t("game.yourTurn", { symbol: currentPlayer })}`;
    }
    return baseLabel;
  };

  return (
    <div
      className={`sos-board board ${disabled ? "disabled" : ""}`}
      role="grid"
      aria-label={t("lobby.sos")}
    >
      {board.map((cell, index) => {
        const row = Math.floor(index / 8);
        const col = index % 8;
        const isWinning = winningCells.includes(index);

        return (
          <button
            key={index}
            className={`cell sos-cell ${cell ? `symbol-${cell.toLowerCase()}` : ""} ${
              isWinning ? "winning" : ""
            }`}
            onClick={() => onCellClick(index)}
            disabled={disabled || cell !== null}
            aria-label={getCellAriaLabel(index, cell)}
            aria-rowindex={row + 1}
            aria-colindex={col + 1}
            aria-pressed={cell !== null}
            data-position={index}
          >
            <span aria-hidden="true">{cell || ""}</span>
          </button>
        );
      })}
    </div>
  );
}
