import { useTranslation } from "react-i18next";

interface TreblecrossBoardProps {
  board: (string | null)[]; // 1-dimensional board (15 cells)
  onCellClick: (position: number) => void;
  disabled: boolean;
  winningCells: number[];
  currentPlayer: "X" | "O";
  playerSymbol: "X" | "O";
}

/**
 * Treblecross Board Component
 *
 * Displays a one-dimensional board (single row) where both players place X.
 * A player wins by creating three Xs in a row.
 */
export default function TreblecrossBoard({
  board,
  onCellClick,
  disabled,
  winningCells,
  currentPlayer,
  playerSymbol,
}: TreblecrossBoardProps) {
  const { t } = useTranslation();

  const getCellLabel = (index: number, cell: string | null) => {
    const position = t("board.cell", { position: `${index + 1}` });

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
      return `${baseLabel}. ${t("game.yourTurn", { symbol: "X" })}`;
    }
    return baseLabel;
  };

  return (
    <div
      className={`treblecross-board ${disabled ? "disabled" : ""}`}
      role="grid"
      aria-label={t("lobby.treblecross")}
    >
      {board.map((cell, index) => {
        const isWinning = winningCells.includes(index);

        return (
          <button
            key={index}
            className={`treblecross-cell ${isWinning ? "winning" : ""}`}
            onClick={() => onCellClick(index)}
            disabled={disabled || cell !== null}
            aria-label={getCellAriaLabel(index, cell)}
            aria-colindex={index + 1}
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
