import { T } from "./i18n";
// Synthetic example datasets (clearly labelled as such in the UI). Deterministic: seeded random numbers.
import { gauss, poisson, rng } from "../stats/math";

function dates(n: number, start = "2026-08-01"): string[] {
  const d0 = new Date(start + "T12:00:00");
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(d0);
    d.setDate(d0.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
}

export interface SeriesSample {
  id: string;
  title: string;
  blurb: string;
  csv: string;
}

function toCsv(header: string, labels: string[], values: number[]): string {
  return [header, ...labels.map((l, i) => `${l},${values[i]}`)].join("\n");
}

export const seriesSamples: SeriesSample[] = (() => {
  const out: SeriesSample[] = [];
  // 1. Online shop: weekly rhythm, a real promotion effect
  {
    const r = rng(11);
    const n = 112;
    const v = Array.from({ length: n }, (_, i) => {
      const dow = i % 7;
      const base = 38 * (1 + 0.0015 * i) * (dow === 5 || dow === 6 ? 1.35 : 1);
      const promo = i >= 86 && i <= 89 ? 1.75 : 1;
      return poisson(base * promo, r);
    });
    out.push({ id: "shop", title: T("Orders in a small online shop", "Commandes d’une petite boutique en ligne"), blurb: T("112 days. The owner ran a 4-day promotion. Did it really work?", "112 jours. La gérante a fait une promo de 4 jours. A-t-elle vraiment marché ?"), csv: toCsv(T("date,orders", "date,commandes"), dates(n), v) });
  }
  // 2. Creator views: noisy, one "viral" day that is actually within the noise
  {
    const r = rng(5);
    const n = 90;
    const v = Array.from({ length: n }, (_, i) => Math.round(2400 * Math.exp(0.32 * gauss(r)) * (i === 61 ? 1.25 : 1)));
    out.push({ id: "views", title: T("Daily views of a video creator", "Vues quotidiennes d’un créateur vidéo"), blurb: T("90 days. One day looked like a breakthrough. Was it?", "90 jours. Un jour a ressemblé à une percée. Vraiment ?"), csv: toCsv(T("date,views", "date,vues"), dates(n, "2026-09-01"), v) });
  }
  // 3. Hourly app errors: a quiet 6-hour degradation
  {
    const r = rng(23);
    const n = 168;
    const v = Array.from({ length: n }, (_, i) => poisson((14 + 6 * Math.sin(((i % 24) - 8) / 24 * 2 * Math.PI)) * (i >= 118 && i < 127 ? 1.7 : 1), r));
    const labels = Array.from({ length: n }, (_, i) => `${T("day", "jour")} ${1 + Math.floor(i / 24)} ${String(i % 24).padStart(2, "0")}:00`);
    out.push({ id: "errors", title: T("Hourly errors of a web app", "Erreurs horaires d’une appli web"), blurb: T("One week, hour by hour. Is something breaking, or is it a normal week?", "Une semaine, heure par heure. Quelque chose casse, ou c’est une semaine normale ?"), csv: toCsv(T("hour,errors", "heure,erreurs"), labels, v) });
  }
  return out;
})();

export interface ChangeSample {
  id: string;
  title: string;
  blurb: string;
  before: string;
  after: string;
  kind: "values" | "counts";
  daysBefore?: number;
  daysAfter?: number;
  looks: number;
}

export const changeSamples: ChangeSample[] = (() => {
  const r = rng(42);
  const sleepBefore = Array.from({ length: 21 }, () => (6.7 + 0.6 * gauss(r)).toFixed(1));
  const sleepAfter = Array.from({ length: 21 }, () => (6.9 + 0.6 * gauss(r)).toFixed(1));
  const pace = Array.from({ length: 12 }, () => (5.6 + 0.15 * gauss(r)).toFixed(2));
  const paceAfter = Array.from({ length: 12 }, () => (5.35 + 0.15 * gauss(r)).toFixed(2));
  return [
    { id: "sleep", title: T("Sleep since taking magnesium", "Sommeil depuis le magnésium"), blurb: T("Hours slept, 3 weeks before and 3 weeks after.", "Heures de sommeil, 3 semaines avant et 3 semaines après."), before: sleepBefore.join("\n"), after: sleepAfter.join("\n"), kind: "values", looks: 1 },
    { id: "sales", title: T("Sales after new product photos", "Ventes après de nouvelles photos"), blurb: T("12 sales in the 30 days before, 21 in the 30 days after.", "12 ventes dans les 30 jours avant, 21 dans les 30 jours après."), before: "12", after: "21", kind: "counts", daysBefore: 30, daysAfter: 30, looks: 1 },
    { id: "run", title: T("Running pace with a new training plan", "Allure en course avec un nouveau plan"), blurb: T("Minutes per km on 12 runs before and 12 runs after.", "Minutes par km sur 12 sorties avant et 12 après."), before: pace.join("\n"), after: paceAfter.join("\n"), kind: "values", looks: 1 },
  ];
})();

export interface CompareRow {
  name: string;
  nA: number;
  xA: number;
  nB: number;
  xB: number;
}

export interface CompareSample {
  id: string;
  title: string;
  blurb: string;
  labelA: string;
  labelB: string;
  rows: CompareRow[];
  /** Per-item paired data for AI evaluations: benchmark -> [a scores, b scores]. */
  paired?: Record<string, [number[], number[]]>;
}

export const compareSamples: CompareSample[] = (() => {
  const r = rng(77);
  const ab: CompareRow[] = [
    [T("Sign-ups", "Inscriptions"), 9800, 0.051, 0.0545],
    [T("Add to cart", "Ajout au panier"), 9800, 0.182, 0.184],
    [T("Checkout started", "Paiement commencé"), 9800, 0.094, 0.092],
    [T("Purchases", "Achats"), 9800, 0.031, 0.036],
    ["Newsletter", 9800, 0.022, 0.021],
    [T("Returning in 7 days", "Retour sous 7 jours"), 9800, 0.27, 0.273],
    [T("Support contacts", "Contacts support"), 9800, 0.012, 0.011],
    [T("Shares", "Partages"), 9800, 0.008, 0.0095],
  ].map(([name, n, pa, pb]) => {
    const nn = n as number;
    const draw = (p: number) => Math.round(nn * p + Math.sqrt(nn * p * (1 - p)) * gauss(r));
    return { name: name as string, nA: nn, xA: draw(pa as number), nB: nn, xB: draw(pb as number) };
  });
  // AI evaluation: model v2 vs v1, paired items, 10 benchmarks; tiny true gains on two of them
  const benches: [string, number, number, number][] = [
    [T("Math word problems", "Problèmes de maths"), 300, 0.62, 0.66],
    [T("Code generation", "Génération de code"), 164, 0.48, 0.5],
    [T("Reading comprehension", "Compréhension de texte"), 400, 0.81, 0.81],
    [T("Multilingual QA", "Questions multilingues"), 250, 0.57, 0.58],
    [T("Logic puzzles", "Énigmes logiques"), 120, 0.35, 0.42],
    [T("Science QA", "Questions de sciences"), 300, 0.71, 0.7],
    [T("Summaries (judge)", "Résumés (juge)"), 200, 0.64, 0.66],
    [T("Tool use", "Usage d’outils"), 150, 0.52, 0.55],
    [T("Safety refusals", "Refus de sécurité"), 250, 0.9, 0.9],
    [T("Long context", "Contexte long"), 100, 0.44, 0.47],
  ];
  const paired: Record<string, [number[], number[]]> = {};
  const evalRows: CompareRow[] = benches.map(([name, n, pa, pb]) => {
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < n; i++) {
      const difficulty = r();
      const ai = difficulty < pa ? 1 : 0;
      // strong correlation between models on the same item; 12 % of items are answered independently
      // (this keeps each model's accuracy unbiased)
      let bi = difficulty < pb ? 1 : 0;
      if (r() < 0.12) bi = r() < pb ? 1 : 0;
      a.push(ai);
      b.push(bi);
    }
    paired[name] = [a, b];
    return { name, nA: n, xA: a.reduce((s, v) => s + v, 0), nB: n, xB: b.reduce((s, v) => s + v, 0) };
  });
  return [
    { id: "ab", title: T("Website A/B test, 8 metrics", "Test A/B d’un site, 8 métriques"), blurb: T("New landing page (B) vs the old one (A). The team wants to ship B because purchases went up.", "Nouvelle page d’accueil (B) contre l’ancienne (A). L’équipe veut garder B parce que les achats ont monté."), labelA: T("Old page", "Ancienne page"), labelB: T("New page", "Nouvelle page"), rows: ab },
    { id: "ai", title: T("AI model v2 vs v1 on 10 benchmarks", "Modèle d’IA v2 contre v1 sur 10 benchmarks"), blurb: T("Same questions answered by both models. The release note says v2 is better at maths and logic.", "Les deux modèles répondent aux mêmes questions. L’annonce dit que v2 est meilleur en maths et en logique."), labelA: T("Model v1", "Modèle v1"), labelB: T("Model v2", "Modèle v2"), rows: evalRows, paired },
  ];
})();
