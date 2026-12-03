// Significance formulas used in LHC discovery statistics.
// References:
//  - G. Cowan, K. Cranmer, E. Gross, O. Vitells, EPJC 71 (2011) 1554, arXiv:1007.1727
//  - G. Cowan, "Discovery sensitivity for a counting experiment with background uncertainty" (2012)

/** Observed significance of a Poisson count n over a known background b (likelihood ratio, one-sided). */
export function zObservedPoisson(n: number, b: number): number {
  if (b <= 0) return n > 0 ? 8 : 0;
  if (n <= b) return 0;
  return Math.sqrt(2 * (n * Math.log(n / b) + b - n));
}

/** Signed version: negative for deficits (useful to also flag drops). */
export function zSignedPoisson(n: number, b: number): number {
  if (b <= 0) return 0;
  const q = n > 0 ? 2 * (n * Math.log(n / b) + b - n) : 2 * b;
  return Math.sign(n - b) * Math.sqrt(Math.max(0, q));
}

/**
 * Observed significance of n over background b with an absolute uncertainty sigmaB on b.
 * This is Cowan's formula with the expected signal s replaced by the observed excess n - b
 * (profile likelihood with a Gaussian-approximated control measurement). Signed.
 */
export function zSignedPoissonSyst(n: number, b: number, sigmaB: number): number {
  if (sigmaB <= 1e-12 * b) return zSignedPoisson(n, b);
  if (b <= 0) return 0;
  const s = n - b;
  if (s === 0) return 0;
  const v = sigmaB * sigmaB;
  const nn = Math.max(n, 1e-9);
  const t1 = nn * Math.log((nn * (b + v)) / (b * b + nn * v));
  const t2 = ((b * b) / v) * Math.log(1 + (v * (nn - b)) / (b * (b + v)));
  const q = 2 * (t1 - t2);
  return Math.sign(s) * Math.sqrt(Math.max(0, q));
}

/** Expected (Asimov) discovery significance for signal s on background b. */
export function zAsimov(s: number, b: number): number {
  if (b <= 0 || s <= 0) return 0;
  return Math.sqrt(2 * ((s + b) * Math.log(1 + s / b) - s));
}

/** Gaussian significance of a summed residual with statistical variance varStat and systematic sigmaSyst. */
export function zGauss(sumResidual: number, varStat: number, sigmaSyst = 0): number {
  const v = varStat + sigmaSyst * sigmaSyst;
  return v > 0 ? sumResidual / Math.sqrt(v) : 0;
}

export type Verdict = "noise" | "hint" | "evidence" | "discovery";

/** HEP conventions: 3σ = evidence, 5σ = discovery. Below 2σ we call it noise. */
export function verdict(zGlobal: number): Verdict {
  if (zGlobal >= 5) return "discovery";
  if (zGlobal >= 3) return "evidence";
  if (zGlobal >= 2) return "hint";
  return "noise";
}

export const verdictLabel: Record<Verdict, string> = {
  noise: "Compatible with noise",
  hint: "Weak hint",
  evidence: "Evidence",
  discovery: "Discovery",
};
