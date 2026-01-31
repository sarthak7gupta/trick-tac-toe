import { useTranslation } from "react-i18next";
import type { PieceSize, PlayerSymbol } from "../schemas/game";

interface PieceSelectorProps {
  availablePieces: { S: number; M: number; L: number };
  opponentPieces?: { S: number; M: number; L: number };
  selectedSize: PieceSize | null;
  onSelectSize: (size: PieceSize) => void;
  disabled: boolean;
  playerSymbol: PlayerSymbol;
  opponentSymbol?: PlayerSymbol;
}

export default function PieceSelector({
  availablePieces,
  opponentPieces,
  selectedSize,
  onSelectSize,
  disabled,
  playerSymbol,
  opponentSymbol,
}: PieceSelectorProps) {
  const { t } = useTranslation();

  const sizes: { size: PieceSize; label: string }[] = [
    { size: "S", label: t("coverup.small") },
    { size: "M", label: t("coverup.medium") },
    { size: "L", label: t("coverup.large") },
  ];

  const handleDragStart = (
    e: React.DragEvent<HTMLButtonElement>,
    size: PieceSize,
  ) => {
    if (disabled || availablePieces[size] === 0) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.effectAllowed = "move";
    // Use text/plain as fallback for better browser compatibility
    e.dataTransfer.setData("text/plain", ""); // Required for some browsers
    e.dataTransfer.setData("piece-size", size);
    e.dataTransfer.setData("player-symbol", playerSymbol);
    // Also store in a way that's accessible
    (e.target as HTMLElement).setAttribute("data-dragging-size", size);
    (e.target as HTMLElement).setAttribute(
      "data-dragging-player",
      playerSymbol,
    );
    // Create a custom drag image showing the piece with size indicator
    const dragImage = document.createElement("div");
    dragImage.className = `piece-stack player-${playerSymbol.toLowerCase()}`;
    dragImage.style.position = "absolute";
    dragImage.style.top = "-1000px";
    dragImage.style.width = "auto";
    dragImage.style.height = "auto";
    dragImage.style.pointerEvents = "none";

    const pieceColor = document.createElement("div");
    pieceColor.className = `piece-color piece-${size.toLowerCase()} player-${playerSymbol.toLowerCase()}`;

    const sizeIndicator = document.createElement("span");
    sizeIndicator.className = "piece-size-indicator";
    sizeIndicator.textContent = size;
    sizeIndicator.style.position = "absolute";
    sizeIndicator.style.top = "50%";
    sizeIndicator.style.left = "50%";
    sizeIndicator.style.transform = "translate(-50%, -50%)";

    pieceColor.appendChild(sizeIndicator);
    dragImage.appendChild(pieceColor);
    document.body.appendChild(dragImage);

    // Calculate center of the piece for drag offset
    const offsetX = pieceColor.offsetWidth / 2;
    const offsetY = pieceColor.offsetHeight / 2;

    e.dataTransfer.setDragImage(dragImage, offsetX, offsetY);

    // Add visual feedback to the button being dragged
    (e.target as HTMLElement).style.opacity = "0.5";

    setTimeout(() => {
      document.body.removeChild(dragImage);
    }, 0);
  };

  const handleDragEnd = (e: React.DragEvent<HTMLButtonElement>) => {
    // Restore button appearance after drag ends
    (e.target as HTMLElement).style.opacity = "";
    (e.target as HTMLElement).style.transform = "";
    // Clear data attributes
    (e.target as HTMLElement).removeAttribute("data-dragging-size");
    (e.target as HTMLElement).removeAttribute("data-dragging-player");
  };

  return (
    <div
      className="piece-selector"
      role="group"
      aria-label={t("coverup.selectPiece")}
    >
      <div className="piece-selector-label">{t("coverup.selectPiece")}</div>
      <div className="piece-buttons">
        {sizes.map(({ size, label }) => {
          const count = availablePieces[size];
          const opponentCount = opponentPieces?.[size] ?? 0;
          const isSelected = selectedSize === size;
          const isDisabled = disabled || count === 0;

          return (
            <div key={size} className="piece-button-wrapper">
              <button
                className={`piece-button piece-${size.toLowerCase()} player-${playerSymbol.toLowerCase()} ${isSelected ? "selected" : ""} ${!isDisabled ? "draggable" : ""}`}
                onClick={() => !isDisabled && onSelectSize(size)}
                onDragStart={(e) => handleDragStart(e, size)}
                onDragEnd={handleDragEnd}
                draggable={!isDisabled}
                disabled={isDisabled}
                aria-label={`${label}: ${count} ${t("coverup.available")}`}
                aria-pressed={isSelected}
              >
                <div
                  className={`piece-color piece-${size.toLowerCase()}`}
                  aria-hidden="true"
                ></div>
                <span className="piece-size-label">{label}</span>
                <span
                  className="piece-count"
                  aria-label={t("coverup.count", { count })}
                >
                  {count}
                </span>
              </button>
              {opponentPieces && opponentSymbol && (
                <div
                  className="opponent-piece-info"
                  aria-label={`${t("game.playerO")}: ${opponentCount} ${label}`}
                >
                  <div
                    className={`piece-color piece-${size.toLowerCase()} player-${opponentSymbol.toLowerCase()} opponent-piece`}
                    aria-hidden="true"
                  ></div>
                  <span className="opponent-piece-count">{opponentCount}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
