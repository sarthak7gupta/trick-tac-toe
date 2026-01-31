import { useTranslation } from "react-i18next";

const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
];

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();

  return (
    <div
      className="language-switcher"
      role="region"
      aria-label={t("a11y.languageSwitcher")}
    >
      <label htmlFor="language-select" className="sr-only">
        {t("a11y.selectLanguage")}
      </label>
      <select
        id="language-select"
        value={i18n.language}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        className="language-select"
        aria-label={t("a11y.selectLanguage")}
        aria-describedby="current-language"
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName}
          </option>
        ))}
      </select>
      <span id="current-language" className="sr-only">
        {t("a11y.currentLanguage", {
          lang: languages.find((l) => l.code === i18n.language)?.nativeName,
        })}
      </span>
    </div>
  );
}
