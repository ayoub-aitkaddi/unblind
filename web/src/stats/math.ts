// Numerical helpers: normal distribution, p-value <-> sigma conversions, seeded random numbers.

/** Complementary error function (W. J. Cody rational approximation via erfcx-free form, |rel err| < 1.2e-7). */
export function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z - 1.26551223 +
        t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
        t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}

/** One-sided upper tail probability of a standard normal: P(X > z). */
export function normalSf(z: number): number {
  return 0.5 * erfc(z / Math.SQRT2);
}

/** Inverse of normalSf (Acklam's algorithm refined by one Halley step). */
export function normalIsf(p: number): number {
  if (p <= 0) return Infinity;
  if (p >= 1) return -Infinity;
  // quantile of the lower tail q = 1 - p, computed symmetrically for accuracy
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const plow = 0.02425;
  const lower = (q: number): number => {
    if (q < plow) {
      const r = Math.sqrt(-2 * Math.log(q));
      return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
    }
    if (q <= 1 - plow) {
      const r = q - 0.5;
      const s = r * r;
      return ((((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r) / (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1);
    }
    return -lower(1 - q);
  };
  // P(X > z) = p  <=>  z = -Phi^{-1}(p)
  let z = -lower(p);
  // Halley refinement on f(z) = normalSf(z) - p
  const e = normalSf(z) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((z * z) / 2);
  z = z + u / (1 + (z * u) / 2);
  return z;
}

/** Convert a one-sided p-value to a significance in sigma (Z >= 0 convention used in HEP). */
export const pToZ = (p: number): number => Math.max(0, normalIsf(Math.min(Math.max(p, 1e-300), 0.5)));
/** Convert a significance in sigma to a one-sided p-value. */
export const zToP = (z: number): number => normalSf(z);

/** Small, fast, seedable PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal draw (Box–Muller). */
export function gauss(r: () => number): number {
  let u = 0;
  while (u === 0) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/** Poisson draw: Knuth for small means, normal approximation with continuity for large means. */
export function poisson(mean: number, r: () => number): number {
  if (mean <= 0) return 0;
  if (mean < 40) {
    const L = Math.exp(-mean);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= r();
    } while (p > L);
    return k - 1;
  }
  return Math.max(0, Math.round(mean + Math.sqrt(mean) * gauss(r)));
}

export function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Robust standard deviation estimate from the median absolute deviation. */
export function madSigma(xs: number[]): number {
  const m = median(xs);
  return 1.4826 * median(xs.map((x) => Math.abs(x - m)));
}

export function formatP(p: number): string {
  if (p >= 0.01) return p.toFixed(3);
  const e = Math.floor(Math.log10(p));
  const m = p / 10 ** e;
  return `${m.toFixed(1)}×10${superscript(e)}`;
}

/** "1 in N" phrasing that non-statisticians understand. */
export function oneIn(p: number): string {
  if (p <= 0) return "less than 1 in 10¹⁵";
  const n = 1 / p;
  if (n < 10) return `1 in ${n.toFixed(1)}`;
  if (n < 1e4) return `1 in ${Math.round(n).toLocaleString("en-US")}`;
  if (n < 1e6) return `1 in ${Math.round(n / 1e3).toLocaleString("en-US")} thousand`;
  if (n < 1e9) return `1 in ${(n / 1e6).toFixed(1)} million`;
  return `1 in ${(n / 1e9).toFixed(1)} billion`;
}

function superscript(n: number): string {
  const map: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return String(n).split("").map((c) => map[c] ?? c).join("");
}
