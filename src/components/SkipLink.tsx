import { useTranslation } from "react-i18next";

export default function SkipLink({ targetId }: { targetId: string }) {
  const { t } = useTranslation();

  return (
    <a
      href={`#${targetId}`}
      className="skip-link"
      onClick={(e) => {
        e.preventDefault();
        const element = document.getElementById(targetId);
        if (element) {
          element.focus();
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }}
    >
      {t("a11y.skipToContent")}
    </a>
  );
}
