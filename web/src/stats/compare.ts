// Comparisons across many metrics or benchmarks (A/B tests, AI model evaluations),
// with a look-elsewhere correction across everything that was looked at.

import { normalSf, pToZ } from "./math";

export interface MetricResult {
  name: string;
  /** Effect of B relative to A (difference of means / rates). */
  delta: number;
  /** Standard error of delta. */
  se: number;
  /** Signed local significance (positive: B better). */
  z: number;
  /** Two-sided local p-value. */
  p: number;
  /** p-value after Holm correction across all metrics. */
  pHolm: number;
  /** Significance after Holm correction (two-sided convention). */
  zHolm: number;
  nA: number;
  nB: number;
  meanA: number;
  meanB: number;
  /** Data multiplier needed for this effect to reach the target after correction. */
  need: number;
  paired: boolean;
}

export interface CompareResult {
  metrics: MetricResult[];
  /** Global significance of the strongest metric: Šidák over all metrics. */
  zGlobal: number;
  pGlobal: number;
  zBestLocal: number;
  bestName: string;
  looks: number;
}

/** Two-sided convention: sigma such that P(|X| > Z) = p. */
export const twoSidedZ = (p: number): number => pToZ(p / 2);
const twoSidedP = (z: number): number => Math.min(1, 2 * normalSf(Math.abs(z)));

export interface SummaryRow {
  name: string;
  nA: number;
  xA: number;
  nB: number;
  xB: number;
}

/** Two-proportion z-test (pooled), e.g. conversion rate or benchmark accuracy from summary counts. */
export function proportionTest(r: SummaryRow): Omit<MetricResult, "pHolm" | "zHolm" | "need"> {
  const pa = r.xA / r.nA;
  const pb = r.xB / r.nB;
  const pool = (r.xA + r.xB) / (r.nA + r.nB);
  const se = Math.sqrt(pool * (1 - pool) * (1 / r.nA + 1 / r.nB)) || 1e-12;
  const z = (pb - pa) / se;
  return { name: r.name, delta: pb - pa, se, z, p: twoSidedP(z), nA: r.nA, nB: r.nB, meanA: pa, meanB: pb, paired: false };
}

/** Paired comparison on the same items (AI evals): McNemar for 0/1 scores, paired t (normal approx) otherwise. */
export function pairedTest(name: string, a: number[], b: number[]): Omit<MetricResult, "pHolm" | "zHolm" | "need"> {
  const n = Math.min(a.length, b.length);
  const binary = a.every((v) => v === 0 || v === 1) && b.every((v) => v === 0 || v === 1);
  const meanA = a.slice(0, n).reduce((s, v) => s + v, 0) / n;
  const meanB = b.slice(0, n).reduce((s, v) => s + v, 0) / n;
  let z: number;
  let se: number;
  if (binary) {
    let bOnly = 0;
    let aOnly = 0;
    for (let i = 0; i < n; i++) {
      if (b[i] === 1 && a[i] === 0) bOnly++;
      if (a[i] === 1 && b[i] === 0) aOnly++;
    }
    const disc = bOnly + aOnly;
    z = disc > 0 ? (bOnly - aOnly) / Math.sqrt(disc) : 0;
    se = disc > 0 ? Math.sqrt(disc) / n : 1e-12;
  } else {
    const d = Array.from({ length: n }, (_, i) => b[i] - a[i]);
    const m = d.reduce((s, v) => s + v, 0) / n;
    const v = d.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, n - 1);
    se = Math.sqrt(v / n) || 1e-12;
    z = m / se;
  }
  return { name, delta: meanB - meanA, se, z, p: twoSidedP(z), nA: n, nB: n, meanA, meanB, paired: true };
}

/** Apply Holm correction and Šidák global significance. `target` is the sigma level wanted after correction. */
export function finalize(raw: Omit<MetricResult, "pHolm" | "zHolm" | "need">[], target: number): CompareResult {
  const k = raw.length;
  const order = raw.map((m, i) => ({ p: m.p, i })).sort((a, b) => a.p - b.p);
  const holm = new Array<number>(k);
  let running = 0;
  order.forEach(({ p, i }, rank) => {
    running = Math.max(running, Math.min(1, (k - rank) * p));
    holm[i] = running;
  });
  const pTarget = twoSidedP(target);
  // local p needed so that the Šidák-corrected p reaches the target
  const pLocalNeeded = -Math.expm1(Math.log1p(-pTarget) / Math.max(1, k));
  const zLocalNeeded = twoSidedZ(pLocalNeeded);
  const metrics: MetricResult[] = raw.map((m, i) => ({
    ...m,
    pHolm: holm[i],
    zHolm: Math.sign(m.z) * twoSidedZ(holm[i]),
    need: Math.abs(m.z) > 1e-9 ? (zLocalNeeded / Math.abs(m.z)) ** 2 : Infinity,
  }));
  const best = metrics.reduce((a, b) => (b.p < a.p ? b : a), metrics[0]);
  const pGlobal = -Math.expm1(k * Math.log1p(-best.p));
  return { metrics, zGlobal: twoSidedZ(pGlobal), pGlobal, zBestLocal: Math.abs(best.z), bestName: best.name, looks: k };
}

/** Before/after comparison of two independent samples (Welch, normal approximation). */
export function twoSampleTest(name: string, a: number[], b: number[]): Omit<MetricResult, "pHolm" | "zHolm" | "need"> {
  const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
  const variance = (x: number[], m: number) => x.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, x.length - 1);
  const ma = mean(a);
  const mb = mean(b);
  const se = Math.sqrt(variance(a, ma) / a.length + variance(b, mb) / b.length) || 1e-12;
  const z = (mb - ma) / se;
  return { name, delta: mb - ma, se, z, p: twoSidedP(z), nA: a.length, nB: b.length, meanA: ma, meanB: mb, paired: false };
}
