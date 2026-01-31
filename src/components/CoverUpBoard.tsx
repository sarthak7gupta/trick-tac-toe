import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

type CellData = { player: "X" | "O"; size: "S" | "M" | "L" } | null;

interface CoverUpBoardProps {
  board: CellData[];
  onCellClick: (position: number, droppedSize?: "S" | "M" | "L") => void;
  disabled: boolean;
  winningCells: number[];
  currentPlayer: "X" | "O";
  playerSymbol: "X" | "O";
  selectedSize: "S" | "M" | "L" | null;
}

interface DragData {
  pieceSize: "S" | "M" | "L";
  playerSymbol: "X" | "O";
}

export default function CoverUpBoard({
  board,
  onCellClick,
  disabled,
  winningCells,
  currentPlayer,
  playerSymbol,
  selectedSize,
}: CoverUpBoardProps) {
  const { t } = useTranslation();
  const [dragOverPosition, setDragOverPosition] = useState<number | null>(null);
  const [dragData, setDragData] = useState<DragData | null>(null);
  const dragDataRef = useRef<DragData | null>(null);

  // Listen for drag events globally to capture data
  useEffect(() => {
    const handleGlobalDragOver = (e: DragEvent) => {
      if (dragDataRef.current) return; // Already have data

      try {
        const pieceSize = e.dataTransfer?.getData("piece-size") as
          | "S"
          | "M"
          | "L"
          | "";
        const playerSym = e.dataTransfer?.getData("player-symbol") as
          | "X"
          | "O"
          | "";

        if (
          pieceSize &&
          playerSym &&
          (pieceSize === "S" || pieceSize === "M" || pieceSize === "L")
        ) {
          const newData = {
            pieceSize: pieceSize as "S" | "M" | "L",
            playerSymbol: playerSym as "X" | "O",
          };
          dragDataRef.current = newData;
          setDragData(newData);
        } else {
          // Try to get from data attributes
          const dragSource = document.querySelector("[data-dragging-size]");
          if (dragSource) {
            const size = dragSource.getAttribute("data-dragging-size") as
              | "S"
              | "M"
              | "L"
              | null;
            const player = dragSource.getAttribute("data-dragging-player") as
              | "X"
              | "O"
              | null;
            if (
              size &&
              player &&
              (size === "S" || size === "M" || size === "L")
            ) {
              const newData = {
                pieceSize: size,
                playerSymbol: player,
              };
              dragDataRef.current = newData;
              setDragData(newData);
            }
          }
        }
      } catch (_err) {
        // Ignore errors
      }
    };

    document.addEventListener("dragover", handleGlobalDragOver);
    return () => {
      document.removeEventListener("dragover", handleGlobalDragOver);
    };
  }, []);

  const getCellLabel = (index: number, cell: CellData) => {
    const row = Math.floor(index / 3) + 1;
    const col = (index % 3) + 1;
    const position = t("board.cell", { position: `${row}-${col}` });

    if (cell) {
      const sizeLabel = t(`coverup.${cell.size.toLowerCase()}`);
      const colorLabel =
        cell.player === "X" ? t("coverup.blue") : t("coverup.orange");
      return `${position}, ${colorLabel} ${sizeLabel} piece`;
    }
    return `${position}, ${t("board.empty")}`;
  };

  const getCellAriaLabel = (index: number, cell: CellData) => {
    const baseLabel = getCellLabel(index, cell);
    if (winningCells.includes(index)) {
      return `${baseLabel}, ${t("board.winning")}`;
    }
    if (!disabled && selectedSize) {
      const sizeLabel = t(`coverup.${selectedSize.toLowerCase()}`);
      return `${baseLabel}. ${t("coverup.placePiece", { size: sizeLabel })}`;
    }
    return baseLabel;
  };

  const canPlaceOnCell = (
    cell: CellData,
    pieceSize?: "S" | "M" | "L",
  ): boolean => {
    const sizeToCheck = pieceSize || selectedSize;
    if (!sizeToCheck) return false;
    if (cell === null) return true;
    const sizeOrder = { S: 1, M: 2, L: 3 };
    return sizeOrder[sizeToCheck] > sizeOrder[cell.size];
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    // Store drag data when entering the board
    // Note: getData might not work in dragenter, but we try anyway
    // Also check data attributes from the drag source
    try {
      // Try to get from data attributes first (more reliable)
      const dragSource = document.querySelector("[data-dragging-size]");
      if (dragSource) {
        const size = dragSource.getAttribute("data-dragging-size") as
          | "S"
          | "M"
          | "L"
          | null;
        const player = dragSource.getAttribute("data-dragging-player") as
          | "X"
          | "O"
          | null;
        if (size && player && (size === "S" || size === "M" || size === "L")) {
          const newData = {
            pieceSize: size,
            playerSymbol: player,
          };
          dragDataRef.current = newData;
          setDragData(newData);
          return;
        }
      }

      // Fallback to dataTransfer
      const pieceSize = e.dataTransfer.getData("piece-size") as
        | "S"
        | "M"
        | "L"
        | "";
      const playerSym = e.dataTransfer.getData("player-symbol") as
        | "X"
        | "O"
        | "";

      if (
        pieceSize &&
        playerSym &&
        (pieceSize === "S" || pieceSize === "M" || pieceSize === "L")
      ) {
        const newData = {
          pieceSize: pieceSize as "S" | "M" | "L",
          playerSymbol: playerSym as "X" | "O",
        };
        dragDataRef.current = newData;
        setDragData(newData);
      }
    } catch (_err) {
      // getData might not be available in dragenter
    }
  };

  const handleDragOver = (
    e: React.DragEvent<HTMLButtonElement>,
    position: number,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    // Try to get drag data - prioritize data attributes as they're more reliable
    if (!dragDataRef.current) {
      try {
        // First try data attributes (most reliable)
        const dragSource = document.querySelector("[data-dragging-size]");
        if (dragSource) {
          const size = dragSource.getAttribute("data-dragging-size") as
            | "S"
            | "M"
            | "L"
            | null;
          const player = dragSource.getAttribute("data-dragging-player") as
            | "X"
            | "O"
            | null;
          if (
            size &&
            player &&
            (size === "S" || size === "M" || size === "L")
          ) {
            const newData = {
              pieceSize: size,
              playerSymbol: player,
            };
            dragDataRef.current = newData;
            setDragData(newData);
          }
        }

        // Fallback to dataTransfer if data attributes didn't work
        if (!dragDataRef.current) {
          const pieceSize = e.dataTransfer.getData("piece-size") as
            | "S"
            | "M"
            | "L"
            | "";
          const playerSym = e.dataTransfer.getData("player-symbol") as
            | "X"
            | "O"
            | "";
          if (
            pieceSize &&
            playerSym &&
            (pieceSize === "S" || pieceSize === "M" || pieceSize === "L")
          ) {
            const newData = {
              pieceSize: pieceSize as "S" | "M" | "L",
              playerSymbol: playerSym as "X" | "O",
            };
            dragDataRef.current = newData;
            setDragData(newData);
          }
        }
      } catch (_err) {
        // getData might not work in dragover
      }
    }

    if (
      dragDataRef.current &&
      canPlaceOnCell(board[position], dragDataRef.current.pieceSize)
    ) {
      e.dataTransfer.dropEffect = "move";
      if (dragOverPosition !== position) {
        setDragOverPosition(position);
      }
    } else {
      e.dataTransfer.dropEffect = "none";
      if (dragOverPosition === position) {
        setDragOverPosition(null);
      }
    }
  };

  const handleDragLeave = (
    e: React.DragEvent<HTMLButtonElement>,
    position: number,
  ) => {
    // Only clear if we're actually leaving the cell (not just moving to a child element)
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;

    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      if (dragOverPosition === position) {
        setDragOverPosition(null);
      }
    }
  };

  const handleDrop = (
    e: React.DragEvent<HTMLButtonElement>,
    position: number,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const pieceSize = e.dataTransfer.getData("piece-size") as
      | "S"
      | "M"
      | "L"
      | "";
    const draggedSize =
      pieceSize && (pieceSize === "S" || pieceSize === "M" || pieceSize === "L")
        ? (pieceSize as "S" | "M" | "L")
        : dragDataRef.current?.pieceSize;

    if (draggedSize && canPlaceOnCell(board[position], draggedSize)) {
      onCellClick(position, draggedSize);
    }

    setDragOverPosition(null);
  };

  const handleDragEnd = () => {
    setDragOverPosition(null);
    dragDataRef.current = null;
    setDragData(null);
    // Clear data attributes
    document.querySelectorAll("[data-dragging-size]").forEach((el) => {
      el.removeAttribute("data-dragging-size");
      el.removeAttribute("data-dragging-player");
    });
  };

  return (
    <div
      className={`board coverup-board ${disabled ? "disabled" : ""}`}
      role="grid"
      aria-label={t("game.title")}
      onDragEnter={handleDragEnter}
      onDragEnd={handleDragEnd}
    >
      {board.map((cell, index) => {
        const row = Math.floor(index / 3);
        const col = index % 3;
        const isWinning = winningCells.includes(index);
        const canPlace = canPlaceOnCell(cell);
        const isPlaceable = !disabled && selectedSize && canPlace;
        const isDragOver = dragOverPosition === index;

        // Get drag data - use state for reactivity
        const currentDragData = dragData || dragDataRef.current;
        const draggedPieceSize = currentDragData?.pieceSize || null;
        const draggedPlayerSym = currentDragData?.playerSymbol || null;

        // Show can-drop class when dragging a valid piece over any valid cell
        const canDrop =
          draggedPieceSize &&
          canPlaceOnCell(cell, draggedPieceSize) &&
          !disabled;

        // Show preview when dragging over this specific cell and it's valid (empty or has smaller piece)
        const showDragPreview =
          isDragOver &&
          draggedPieceSize &&
          canPlaceOnCell(cell, draggedPieceSize);

        return (
          <button
            key={index}
            className={`cell coverup-cell ${isWinning ? "winning" : ""} ${
              cell
                ? `player-${cell.player.toLowerCase()} piece-${cell.size.toLowerCase()}`
                : ""
            } ${isPlaceable ? "placeable" : ""} ${canDrop ? "can-drop" : ""} ${isDragOver ? "drag-over" : ""}`}
            onClick={() => {
              if (isPlaceable) {
                onCellClick(index);
              }
            }}
            onDragOver={(e) => {
              // Always prevent default to allow drop
              e.preventDefault();
              if (!disabled) {
                handleDragOver(e, index);
              }
            }}
            onDragLeave={(e) => handleDragLeave(e, index)}
            onDrop={(e) => {
              if (!disabled) {
                handleDrop(e, index);
              }
            }}
            aria-label={getCellAriaLabel(index, cell)}
            aria-rowindex={row + 1}
            aria-colindex={col + 1}
            aria-pressed={cell !== null}
            data-position={index}
          >
            {cell ? (
              <div
                className={`piece-stack player-${cell.player.toLowerCase()}`}
              >
                <div
                  className={`piece-color piece-${cell.size.toLowerCase()}`}
                  aria-label={`${t(`coverup.${cell.size.toLowerCase()}`)} piece`}
                >
                  <span
                    className="piece-size-indicator"
                    aria-label={t(`coverup.${cell.size.toLowerCase()}`)}
                  >
                    {cell.size}
                  </span>
                </div>
              </div>
            ) : (
              <>
                {showDragPreview && draggedPieceSize && draggedPlayerSym && (
                  <div
                    className="piece-preview piece-drag-preview"
                    aria-hidden="true"
                  >
                    <div
                      className={`piece-stack player-${draggedPlayerSym.toLowerCase()}`}
                    >
                      <div
                        className={`piece-color piece-${draggedPieceSize.toLowerCase()} player-${draggedPlayerSym.toLowerCase()}`}
                      >
                        <span
                          className="piece-size-indicator"
                          aria-label={t(
                            `coverup.${draggedPieceSize.toLowerCase()}`,
                          )}
                        >
                          {draggedPieceSize}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                {!showDragPreview && selectedSize && canPlace && (
                  <div className="piece-preview" aria-hidden="true">
                    <div
                      className={`piece-color piece-${selectedSize.toLowerCase()} player-${playerSymbol.toLowerCase()}`}
                    >
                      <span className="piece-size-indicator">
                        {selectedSize}
                      </span>
                    </div>
                  </div>
                )}
                {!showDragPreview && !selectedSize && (
                  <span aria-hidden="true"></span>
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
