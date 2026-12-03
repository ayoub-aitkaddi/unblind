// Minimal two-language support (English / French). The language is chosen once at load
// (saved choice, else the browser language); switching reloads the page so every text,
// including example data labels, is rebuilt in the new language.

export type Lang = "en" | "fr";

function detect(): Lang {
  try {
    const saved = localStorage.getItem("unblind-lang");
    if (saved === "en" || saved === "fr") return saved;
  } catch {
    /* storage unavailable */
  }
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en";
}

export const lang: Lang = detect();

/** Pick the text for the current language. */
export const T = (en: string, fr: string): string => (lang === "fr" ? fr : en);

export function switchLang(l: Lang) {
  try {
    localStorage.setItem("unblind-lang", l);
  } catch {
    /* ignore */
  }
  location.reload();
}

/** Locale for number and date formatting. */
export const locale = lang === "fr" ? "fr-FR" : "en-US";
