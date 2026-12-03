import { lang } from "./i18n";
/** "2026-10-26" -> "26 Oct 2026"; other labels unchanged. */
export function pretty(label: string | undefined): string {
  if (!label) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label.trim());
  if (!m) return label;
  const months = lang === "fr" ? ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${+m[3]} ${months[+m[2] - 1]} ${m[1]}`;
}

/** Range of two labels, dropping the repeated year for dates. */
export function prettyRange(a: string | undefined, b: string | undefined): string {
  if (a === b || !b) return pretty(a);
  const pa = pretty(a), pb = pretty(b);
  const ya = pa.slice(-4), yb = pb.slice(-4);
  if (/^\d{4}$/.test(ya) && ya === yb) return `${pa.slice(0, -5)} – ${pb}`;
  return `${pa} – ${pb}`;
}
