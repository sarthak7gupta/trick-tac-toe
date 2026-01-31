import { useTranslation } from "react-i18next";

type Symbol = "S" | "O";

interface SymbolSelectorProps {
  selectedSymbol: Symbol | null;
  onSelectSymbol: (symbol: Symbol) => void;
  disabled: boolean;
}

export default function SymbolSelector({
  selectedSymbol,
  onSelectSymbol,
  disabled,
}: SymbolSelectorProps) {
  const { t } = useTranslation();

  return (
    <div
      className="symbol-selector"
      role="group"
      aria-label={t("sos.selectSymbol")}
    >
      <div className="symbol-selector-label">{t("sos.selectSymbol")}</div>
      <div className="symbol-buttons">
        <button
          className={`symbol-button ${selectedSymbol === "S" ? "selected" : ""}`}
          onClick={() => !disabled && onSelectSymbol("S")}
          disabled={disabled}
          aria-label={`${t("sos.symbolS")}: ${selectedSymbol === "S" ? t("sos.selected") : ""}`}
          aria-pressed={selectedSymbol === "S"}
        >
          <span className="symbol-text">S</span>
        </button>
        <button
          className={`symbol-button ${selectedSymbol === "O" ? "selected" : ""}`}
          onClick={() => !disabled && onSelectSymbol("O")}
          disabled={disabled}
          aria-label={`${t("sos.symbolO")}: ${selectedSymbol === "O" ? t("sos.selected") : ""}`}
          aria-pressed={selectedSymbol === "O"}
        >
          <span className="symbol-text">O</span>
        </button>
      </div>
    </div>
  );
}
