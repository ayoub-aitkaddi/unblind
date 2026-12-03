// Plain-language phrasing of statistical results, for people who never heard of a p-value.
import { verdict, type Verdict } from "../stats/significance";
import { lang, locale, T } from "./i18n";

export interface Plain {
  level: Verdict;
  headline: string;
  sentence: string;
  advice: string;
}

/** "1 in 3.5 million" / "1 fois sur 3,5 millions". */
export function oneIn(p: number): string {
  const fr = lang === "fr";
  if (p <= 0) return fr ? "moins d’une fois sur un million de milliards" : "less than 1 in 10¹⁵";
  const n = 1 / p;
  const num = (v: number, d: number) => v.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: d });
  if (n < 10) return fr ? `1 fois sur ${num(n, 1)}` : `1 in ${num(n, 1)}`;
  if (n < 1e4) return fr ? `1 fois sur ${num(Math.round(n), 0)}` : `1 in ${num(Math.round(n), 0)}`;
  if (n < 1e6) return fr ? `1 fois sur ${num(Math.round(n / 1e3), 0)}000` : `1 in ${num(Math.round(n / 1e3), 0)} thousand`;
  if (n < 1e9) return fr ? `1 fois sur ${num(n / 1e6, 1)} millions` : `1 in ${num(n / 1e6, 1)} million`;
  return fr ? `1 fois sur ${num(n / 1e9, 1)} milliards` : `1 in ${num(n / 1e9, 1)} billion`;
}

export function plainVerdict(zGlobal: number, pGlobal: number, zLocal: number, what = T("this", "cela")): Plain {
  const level = verdict(zGlobal);
  const chance = oneIn(pGlobal);
  const localWouldSay = zLocal >= 3 && zGlobal < 3;
  switch (level) {
    case "discovery":
      return {
        level,
        headline: T("Real. Almost certainly not luck.", "Réel. Presque sûrement pas de la chance."),
        sentence: T(
          `Pure chance would produce ${what} about ${chance} times. That is the standard physicists required to announce the Higgs boson.`,
          `Le hasard seul produirait ${what} environ ${chance} : c’est le niveau exigé par les physiciens pour annoncer le boson de Higgs.`,
        ),
        advice: T("You can act on it. Keep the note: it records exactly how this was checked.", "Vous pouvez agir. Gardez la note : elle dit exactement comment cela a été vérifié."),
      };
    case "evidence":
      return {
        level,
        headline: T("Probably real, not proven yet.", "Probablement réel, pas encore prouvé."),
        sentence: T(
          `Chance alone would produce ${what} about ${chance} times. That is strong evidence, but below the 5σ bar for a discovery.`,
          `Le hasard seul produirait ${what} environ ${chance}. C’est un indice solide, mais sous la barre des 5σ d’une découverte.`,
        ),
        advice: T("Worth acting on if being wrong is cheap. Otherwise, collect a bit more data to confirm.", "À suivre si se tromper coûte peu. Sinon, accumulez un peu plus de données pour confirmer."),
      };
    case "hint":
      return {
        level,
        headline: T("Maybe. Too early to tell.", "Peut-être. Trop tôt pour le dire."),
        sentence:
          T(`Chance alone produces ${what} about ${chance} times.`, `Le hasard seul produit ${what} environ ${chance}.`) +
          (localWouldSay
            ? T(" It looks striking on its own, but you looked in many places, and somewhere usually looks striking.", " Pris isolément, c’est frappant ; mais vous avez regardé à beaucoup d’endroits, et il y en a presque toujours un qui l’est.")
            : ""),
        advice: T("Don’t celebrate or panic yet. Keep watching.", "Ni fête ni panique pour l’instant. Continuez d’observer."),
      };
    default:
      return {
        level,
        headline: T("Most likely luck.", "Très probablement de la chance."),
        sentence:
          T(`Random ups and downs produce ${what} about ${chance} times: it is within normal noise.`, `Les hauts et les bas du hasard produisent ${what} environ ${chance} : c’est dans le bruit normal.`) +
          (localWouldSay
            ? T(" On its own it looks unusual, but you checked many places, which makes such a bump expected.", " Isolément, cela paraît inhabituel ; mais vous avez regardé à beaucoup d’endroits, ce qui rend une telle bosse attendue.")
            : ""),
        advice: T("Nothing to act on. Don’t change what you’re doing because of this.", "Rien à faire. Ne changez rien à cause de cela."),
      };
  }
}

export function multiplierPhrase(k: number): string {
  if (!isFinite(k)) return T("never, at this effect size: the uncertainty on the baseline dominates", "jamais, avec un effet de cette taille : l’incertitude sur le niveau normal domine");
  if (k <= 1) return T("already reached", "déjà atteint");
  if (k < 1.05) return T("just a little more data", "juste un peu plus de données");
  const v = k < 10 ? k.toLocaleString(locale, { maximumFractionDigits: 1 }) : Math.round(k).toLocaleString(locale);
  return T(`about ${v}× more data`, `environ ${v}× plus de données`);
}

export function fmtZ(z: number): string {
  return `${Math.max(0, z).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}σ`;
}

export function verdictName(v: Verdict): string {
  return {
    noise: T("Compatible with noise", "Compatible avec le bruit"),
    hint: T("Weak hint", "Piste faible"),
    evidence: T("Evidence", "Indication"),
    discovery: T("Discovery", "Découverte"),
  }[v];
}
