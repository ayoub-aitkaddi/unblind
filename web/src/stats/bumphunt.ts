// Sliding-window excess search ("bump hunt") with a global significance from pseudo-experiments.
// Inspired by BumpHunter (G. Choudalakis, arXiv:1101.0390) and the look-elsewhere treatment of
// E. Gross & O. Vitells (arXiv:1005.1891). When the background is fitted from data, it is refitted
// on every pseudo-experiment, so the global p-value accounts for the fit as well as for the scan.

import { fitBaseline, type BaselineOptions } from "./baseline";
import { gauss, madSigma, median, poisson, pToZ, rng, zToP } from "./math";
import { zAsimov, zSignedPoissonSyst } from "./significance";

export type NoiseModel = "poisson" | "gauss";

export interface ScanConfig {
  /** Observed values. */
  y: number[];
  /** Known expected background (e.g. simulation, forecast). If absent, a baseline is fitted. */
  expected?: number[];
  baseline: BaselineOptions;
  /** "auto" picks Poisson for integer, non over-dispersed counts and Gaussian otherwise. */
  noise: NoiseModel | "auto";
  minWidth: number;
  maxWidth: number;
  /** Relative systematic uncertainty on the background summed in a window (0.05 = 5 %). */
  syst: number;
  /** Also look for deficits (drops). */
  twoSided: boolean;
  toys: number;
  seed: number;
  /** Gaussian noise level measured elsewhere (e.g. on sidebands in a blind analysis). */
  fixedSigma?: number;
}

export interface Window {
  start: number;
  /** inclusive */
  end: number;
  observed: number;
  expected: number;
  z: number;
}

export interface ScanResult {
  noise: NoiseModel;
  /** Dispersion index (variance / mean of residuals) — >1.5 means counts are over-dispersed. */
  dispersion: number;
  sigma: number;
  /** Lag-1 autocorrelation of the residuals ("momentum"); accounted for in the Gaussian model. */
  rho: number;
  background: number[];
  best: Window;
  candidates: Window[];
  /** Significance of each single point on its own (for the heat strip). */
  localZ: number[];
  zLocal: number;
  pLocal: number;
  pGlobal: number;
  zGlobal: number;
  /** How the global p-value was obtained. */
  globalMethod: "toys" | "extrapolated";
  toyMaxZ: number[];
  trialsFactor: number;
  windowsTested: number;
  /** Data multiplier needed to reach 3σ / 5σ global with the same effect size (Infinity if systematics-limited). */
  needFor3: number;
  needFor5: number;
}

interface Core {
  noise: NoiseModel;
  sigma: number;
  syst: number;
  twoSided: boolean;
  minWidth: number;
  maxWidth: number;
  /** AR(1) coefficient of the noise (Gaussian model only). */
  rho: number;
}

/** Variance factor of a sum of w consecutive AR(1) terms with unit marginal variance. */
function arFactor(w: number, rho: number): number {
  if (rho <= 0) return w;
  let f = w;
  let rk = 1;
  for (let k = 1; k < w; k++) {
    rk *= rho;
    f += 2 * (w - k) * rk;
  }
  return f;
}

function windowZ(n: number, b: number, w: number, c: Core): number {
  if (c.noise === "poisson") return zSignedPoissonSyst(n, b, c.syst * b);
  const v = arFactor(w, c.rho) * c.sigma * c.sigma + (c.syst * b) ** 2;
  return v > 0 ? (n - b) / Math.sqrt(v) : 0;
}

function scan(y: number[], b: number[], c: Core, full: boolean) {
  const n = y.length;
  const Py = new Float64Array(n + 1);
  const Pb = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    Py[i + 1] = Py[i] + y[i];
    Pb[i + 1] = Pb[i] + b[i];
  }
  let best: Window = { start: 0, end: 0, observed: y[0] ?? 0, expected: b[0] ?? 0, z: -Infinity };
  const all: Window[] = [];
  const localZ = full ? new Array(n).fill(0) : [];
  let count = 0;
  const maxW = Math.min(c.maxWidth, n);
  for (let w = Math.max(1, c.minWidth); w <= maxW; w++) {
    for (let i = 0; i + w <= n; i++) {
      const o = Py[i + w] - Py[i];
      const e = Pb[i + w] - Pb[i];
      const z = windowZ(o, e, w, c);
      const score = c.twoSided ? Math.abs(z) : z;
      count++;
      if (score > (c.twoSided ? Math.abs(best.z) : best.z)) best = { start: i, end: i + w - 1, observed: o, expected: e, z };
      if (full) {
        all.push({ start: i, end: i + w - 1, observed: o, expected: e, z });
        // per-point strip: how unusual each single point is on its own
        if (w === 1) localZ[i] = !c.twoSided && z < 0 ? 0 : z;
      }
    }
  }
  return { best, all, localZ, count };
}

/** Pick the strongest non-overlapping windows. */
function topWindows(all: Window[], k: number, twoSided: boolean): Window[] {
  const sorted = [...all].sort((a, b) => (twoSided ? Math.abs(b.z) - Math.abs(a.z) : b.z - a.z));
  const out: Window[] = [];
  for (const w of sorted) {
    if (out.length >= k) break;
    if ((twoSided ? Math.abs(w.z) : w.z) < 1) break;
    if (out.some((o) => !(w.end < o.start || w.start > o.end))) continue;
    out.push(w);
  }
  return out;
}

function backgroundFor(y: number[], cfg: ScanConfig): number[] {
  return cfg.expected ?? fitBaseline(y, cfg.baseline);
}

/** Lag-1 autocorrelation of residuals over consecutive unmasked points, robust to a few outliers (clipped residuals). */
function lag1(res: number[], ok: boolean[], sigma: number): number {
  const c = (v: number) => Math.max(-3 * sigma, Math.min(3 * sigma, v));
  let num = 0, den = 0, m = 0, k = 0;
  res.forEach((v, i) => { if (ok[i]) { m += c(v); k++; } });
  m /= Math.max(1, k);
  for (let i = 0; i < res.length; i++) if (ok[i]) den += (c(res[i]) - m) ** 2;
  for (let i = 1; i < res.length; i++) if (ok[i] && ok[i - 1]) num += (c(res[i]) - m) * (c(res[i - 1]) - m);
  return den > 0 ? num / den : 0;
}

function estimateNoise(y: number[], b: number[], cfg: ScanConfig): { noise: NoiseModel; sigma: number; dispersion: number; rho: number } {
  const idx = y.map((_, i) => i).filter((i) => !cfg.baseline.mask?.[i]);
  const res = idx.map((i) => y[i] - b[i]);
  const sigma = cfg.fixedSigma ?? (madSigma(res) || 1e-9);
  const meanB = idx.reduce((s, i) => s + b[i], 0) / Math.max(1, idx.length);
  const dispersion = meanB > 0 ? (sigma * sigma) / meanB : Infinity;
  const integers = y.every((v) => Number.isInteger(v) && v >= 0);
  let noise: NoiseModel;
  if (cfg.noise !== "auto") noise = cfg.noise;
  else noise = integers && dispersion < 1.5 ? "poisson" : "gauss";
  // When the background is given as weighted expectations (e.g. simulation), Poisson is the natural model.
  if (cfg.noise === "auto" && cfg.expected && y.every((v) => v >= 0)) noise = "poisson";
  // Momentum: only modelled for the Gaussian case, and only when clearly present.
  const ok = y.map((_, i) => !cfg.baseline.mask?.[i]);
  const r1 = y.length >= 20 ? lag1(y.map((v, i) => v - b[i]), ok, sigma) : 0;
  const rho = noise === "gauss" && r1 > 0.15 ? Math.min(r1, 0.9) : 0;
  return { noise, sigma, dispersion, rho };
}

/** Global p-value from the maximum of the scan statistic over pseudo-experiments. */
function globalP(zObs: number, toyMax: number[]): { p: number; method: "toys" | "extrapolated"; trials: number } {
  const T = toyMax.length;
  const zLoc = zObs;
  const pLoc = zToP(zLoc);
  // effective number of independent trials, from the median of the max distribution
  const m = median(toyMax);
  const pm = zToP(Math.max(m, 0.01));
  const trials = Math.max(1, Math.log(0.5) / Math.log1p(-pm));
  const above = toyMax.filter((t) => t >= zObs).length;
  if (T > 0 && above >= 10) return { p: above / T, method: "toys", trials };
  const pExt = -Math.expm1(trials * Math.log1p(-pLoc));
  return { p: Math.min(1, pExt), method: "extrapolated", trials };
}

/** Multiplier on the amount of data needed to reach a target global significance (Asimov). */
function dataNeeded(best: Window, c: Core, w: number, trials: number, zTarget: number): number {
  const s = best.observed - best.expected;
  const B = best.expected;
  if (s <= 0 || B <= 0) return Infinity;
  const pG = zToP(zTarget);
  const pL = -Math.expm1(Math.log1p(-pG) / trials);
  const zNeed = pToZ(pL);
  const zAt = (k: number): number => {
    if (c.noise === "poisson") {
      const sb = c.syst * k * B;
      return sb > 0 ? zSignedPoissonSyst(k * (s + B), k * B, sb) : zAsimov(k * s, k * B);
    }
    const v = k * arFactor(w, c.rho) * c.sigma * c.sigma + (c.syst * k * B) ** 2;
    return (k * s) / Math.sqrt(v);
  };
  if (zAt(1e6) < zNeed) return Infinity;
  let lo = 1e-3;
  let hi = 1e6;
  for (let i = 0; i < 100; i++) {
    const mid = Math.sqrt(lo * hi);
    if (zAt(mid) >= zNeed) hi = mid;
    else lo = mid;
  }
  return hi;
}

export function analyze(cfg: ScanConfig, onProgress?: (f: number) => void): ScanResult {
  const b = backgroundFor(cfg.y, cfg);
  const { noise, sigma, dispersion, rho } = estimateNoise(cfg.y, b, cfg);
  const core: Core = { noise, sigma, syst: cfg.syst, twoSided: cfg.twoSided, minWidth: cfg.minWidth, maxWidth: cfg.maxWidth, rho };
  const obs = scan(cfg.y, b, core, true);
  const zLocal = cfg.twoSided ? Math.abs(obs.best.z) : Math.max(0, obs.best.z);

  // Pseudo-experiments under the background-only hypothesis.
  const r = rng(cfg.seed);
  const toyMax: number[] = [];
  for (let t = 0; t < cfg.toys; t++) {
    let e = 0;
    const yt = b.map((bi, i) => {
      if (noise === "poisson") return poisson(bi, r);
      // AR(1) noise with the measured momentum and marginal standard deviation sigma
      e = i === 0 ? gauss(r) : rho * e + Math.sqrt(1 - rho * rho) * gauss(r);
      return bi + sigma * e;
    });
    const bt = cfg.expected ? b : fitBaseline(yt, cfg.baseline);
    let ct = core;
    if (!cfg.expected && noise === "gauss" && cfg.fixedSigma === undefined) {
      const res = yt.map((v, i) => v - bt[i]);
      ct = { ...core, sigma: madSigma(res) || sigma };
    }
    const s = scan(yt, bt, ct, false);
    toyMax.push(cfg.twoSided ? Math.abs(s.best.z) : Math.max(0, s.best.z));
    if (onProgress && t % 25 === 0) onProgress(t / cfg.toys);
  }
  const g = globalP(zLocal, toyMax);
  const w = obs.best.end - obs.best.start + 1;
  return {
    noise,
    dispersion,
    sigma,
    rho,
    background: b,
    best: obs.best,
    candidates: topWindows(obs.all, 5, cfg.twoSided),
    localZ: obs.localZ,
    zLocal,
    pLocal: zToP(zLocal),
    pGlobal: g.p,
    zGlobal: pToZ(g.p),
    globalMethod: g.method,
    toyMaxZ: toyMax,
    trialsFactor: g.trials,
    windowsTested: obs.count,
    needFor3: dataNeeded(obs.best, core, w, g.trials, 3),
    needFor5: dataNeeded(obs.best, core, w, g.trials, 5),
  };
}
