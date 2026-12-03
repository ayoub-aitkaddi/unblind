// Background ("baseline") models for a 1-D series.
// For time series: robust linear trend + optional weekly seasonality, fitted by iteratively
// re-weighted least squares (Huber weights) so that bumps do not drag the baseline up.

export interface BaselineOptions {
  /** Period of the seasonal component in points (7 for daily data with a weekly cycle). 0 disables it. */
  period: number;
  /** Include a linear trend. */
  trend: boolean;
  /** Indices excluded from the fit (blind region, or a window under test). */
  mask?: boolean[];
  /** Fit in log space (multiplicative seasonality), good for counts spanning orders of magnitude. */
  log?: boolean;
}

/** Solve a small dense linear system A x = y (Gaussian elimination with partial pivoting). */
function solve(A: number[][], y: number[]): number[] {
  const n = y.length;
  const M = A.map((row, i) => [...row, y[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c];
    if (Math.abs(d) < 1e-12) continue;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / d;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => (Math.abs(row[i]) < 1e-12 ? 0 : row[n] / row[i]));
}

function design(i: number, n: number, o: BaselineOptions): number[] {
  const row = [1];
  if (o.trend) row.push(n > 1 ? i / (n - 1) - 0.5 : 0);
  if (o.period > 1) for (let k = 1; k < o.period; k++) row.push(i % o.period === k ? 1 : 0);
  return row;
}

/** Fit the baseline and return the expected value at every index. */
export function fitBaseline(y: number[], o: BaselineOptions): number[] {
  const n = y.length;
  const tf = (v: number) => (o.log ? Math.log(Math.max(v, 0) + 1) : v);
  const inv = (v: number) => (o.log ? Math.exp(v) - 1 : v);
  const X = y.map((_, i) => design(i, n, o));
  const z = y.map(tf);
  const p = X[0].length;
  let w: number[] = y.map((_, i) => (o.mask?.[i] ? 0 : 1));
  let beta = new Array(p).fill(0);
  for (let iter = 0; iter < 8; iter++) {
    const A = Array.from({ length: p }, () => new Array(p).fill(0));
    const b = new Array(p).fill(0);
    for (let i = 0; i < n; i++) {
      if (w[i] === 0) continue;
      const xi = X[i];
      for (let a = 0; a < p; a++) {
        b[a] += w[i] * xi[a] * z[i];
        for (let c = 0; c < p; c++) A[a][c] += w[i] * xi[a] * xi[c];
      }
    }
    beta = solve(A, b);
    // Huber re-weighting on residuals, scale from MAD
    const res = z.map((zi, i) => zi - dot(X[i], beta));
    const active = res.filter((_, i) => !(o.mask?.[i]));
    const sorted = active.map(Math.abs).sort((a, c) => a - c);
    const s = 1.4826 * (sorted[sorted.length >> 1] || 1e-9) || 1e-9;
    const k = 1.5 * s;
    w = res.map((r, i) => (o.mask?.[i] ? 0 : Math.abs(r) <= k ? 1 : k / Math.abs(r)));
  }
  return X.map((xi) => Math.max(0, inv(dot(xi, beta))));
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
