// Calibration study: under the background-only hypothesis, the global p-value must be (close to) uniform,
// i.e. a 5 % threshold must fire in about 5 % of null datasets. Writes a report to ../docs/validation.md.
// Run with: npm run validate  (takes ~1.5 min; skipped in the regular test run)
import { expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { analyze, type ScanConfig } from "./bumphunt";
import { gauss, poisson, rng } from "./math";

type Case = { name: string; make: (r: () => number) => { y: number[]; expected?: number[] }; cfg: Partial<ScanConfig> };

const cases: Case[] = [
  {
    name: "Poisson counts, known background (physics-like), 60 bins",
    make: (r) => { const b = Array.from({ length: 60 }, (_, i) => 200 * Math.exp(-i / 40)); return { y: b.map((x) => poisson(x, r)), expected: b }; },
    cfg: { maxWidth: 8, noise: "poisson" },
  },
  {
    name: "Daily counts with weekly rhythm, fitted baseline, 84 days",
    make: (r) => ({ y: Array.from({ length: 84 }, (_, i) => poisson(40 * (i % 7 >= 5 ? 1.3 : 1), r)) }),
    cfg: { maxWidth: 10, baseline: { period: 7, trend: true } },
  },
  {
    name: "Continuous metric with momentum (AR(1), rho = 0.5), 120 days",
    make: (r) => { let e = 0; return { y: Array.from({ length: 120 }, () => { e = 0.5 * e + Math.sqrt(0.75) * gauss(r); return 1000 + 50 * e; }) }; },
    cfg: { maxWidth: 12, noise: "gauss", baseline: { period: 0, trend: true } },
  },
];

it.skipIf(!process.env.VALIDATE)("global p-values are calibrated under the null", () => {
  const N = 300;
  const lines = ["# Validation: false-alarm rate under the null hypothesis", "",
    `For each scenario, ${N} datasets were generated with **no real effect**. Each was analysed exactly as in the app (scan + 300 pseudo-experiments, baseline refitted on each). A calibrated method raises a "5 %" alarm on about 5 % of them.`, "",
    "| Scenario | p < 0.32 (≈1σ) | p < 0.05 | p < 0.01 | p < 0.00135 (3σ) |", "| --- | ---: | ---: | ---: | ---: |"];
  for (const c of cases) {
    const r = rng(1000);
    const ps: number[] = [];
    for (let k = 0; k < N; k++) {
      const d = c.make(r);
      const res = analyze({ y: d.y, expected: d.expected, baseline: { period: 0, trend: false }, noise: "auto", minWidth: 1, maxWidth: 10, syst: 0, twoSided: false, toys: 300, seed: 7 + k, ...c.cfg } as ScanConfig);
      ps.push(res.pGlobal);
    }
    const frac = (t: number) => ps.filter((p) => p < t).length / N;
    lines.push(`| ${c.name} | ${(100 * frac(0.3173)).toFixed(1)} % | ${(100 * frac(0.05)).toFixed(1)} % | ${(100 * frac(0.01)).toFixed(1)} % | ${(100 * frac(0.00135)).toFixed(1)} % |`);
    expect(frac(0.05)).toBeLessThan(0.1);
  }
  lines.push("", "Expected for a perfectly calibrated method: 31.7 %, 5 %, 1 %, 0.13 %. With 300 datasets, the statistical uncertainty on 5 % is about ±1.3 points.");
  writeFileSync("../docs/validation.md", lines.join("\n") + "\n");
}, 600000);
