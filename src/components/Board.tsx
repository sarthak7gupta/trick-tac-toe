import { useTranslation } from "react-i18next";

interface BoardProps {
  board: (string | null)[];
  onCellClick: (position: number) => void;
  disabled: boolean;
  winningCells: number[];
  currentPlayer: "X" | "O";
  playerSymbol: "X" | "O";
}

export default function Board({
  board,
  onCellClick,
  disabled,
  winningCells,
  currentPlayer,
  playerSymbol,
}: BoardProps) {
  const { t } = useTranslation();

  const getCellLabel = (index: number, cell: string | null) => {
    const row = Math.floor(index / 3) + 1;
    const col = (index % 3) + 1;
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
      className={`board ${disabled ? "disabled" : ""}`}
      role="grid"
      aria-label={t("game.title")}
    >
      {board.map((cell, index) => {
        const row = Math.floor(index / 3);
        const col = index % 3;
        const isWinning = winningCells.includes(index);

        return (
          <button
            type="button"
            key={index}
            className={`cell ${isWinning ? "winning" : ""}`}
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
