import { describe, expect, it } from "vitest";
import { gauss, normalIsf, normalSf, pToZ, rng, poisson, zToP } from "./math";
import { zAsimov, zObservedPoisson, zSignedPoissonSyst } from "./significance";
import { analyze } from "./bumphunt";
import { finalize, pairedTest, proportionTest } from "./compare";
import { fitBaseline } from "./baseline";

describe("normal distribution", () => {
  it("matches reference values", () => {
    expect(normalSf(0)).toBeCloseTo(0.5, 7);
    expect(normalSf(1.959964)).toBeCloseTo(0.025, 5);
    expect(zToP(5)).toBeCloseTo(2.8665e-7, 9);
    expect(normalIsf(2.8665e-7)).toBeCloseTo(5, 3);
    expect(pToZ(0.5)).toBeCloseTo(0, 6);
    expect(pToZ(0.00135)).toBeCloseTo(3, 2);
  });
});

describe("significance formulas", () => {
  it("reduces to s/sqrt(b) for s << b", () => {
    expect(zAsimov(10, 10000)).toBeCloseTo(0.1, 3);
  });
  it("observed Poisson significance", () => {
    expect(zObservedPoisson(10, 10)).toBe(0);
    // n=20 over b=10 : sqrt(2(20 ln2 + 10 - 20)) = 2.780
    expect(zObservedPoisson(20, 10)).toBeCloseTo(2.7795, 3);
  });
  it("background uncertainty lowers the significance", () => {
    const z0 = zSignedPoissonSyst(150, 100, 0);
    const z1 = zSignedPoissonSyst(150, 100, 10);
    expect(z1).toBeLessThan(z0);
    expect(z1).toBeGreaterThan(0);
  });
});

describe("baseline", () => {
  it("recovers a weekly pattern and ignores an outlier", () => {
    const y = Array.from({ length: 70 }, (_, i) => 100 + (i % 7 === 5 ? 40 : 0) + (i === 30 ? 300 : 0));
    const b = fitBaseline(y, { period: 7, trend: true });
    expect(b[5]).toBeCloseTo(140, 0);
    expect(b[30]).toBeLessThan(150);
  });
});

describe("bump hunt", () => {
  it("finds an injected bump and its global significance is below the local one", () => {
    const r = rng(1);
    const bkg = Array.from({ length: 120 }, () => 200);
    const y = bkg.map((b, i) => poisson(b + (i >= 60 && i < 66 ? 60 : 0), r));
    const res = analyze({ y, expected: bkg, baseline: { period: 0, trend: false }, noise: "auto", minWidth: 1, maxWidth: 12, syst: 0, twoSided: false, toys: 300, seed: 7 });
    expect(res.best.start).toBeGreaterThanOrEqual(56);
    expect(res.best.end).toBeLessThanOrEqual(70);
    expect(res.zLocal).toBeGreaterThan(5);
    expect(res.zGlobal).toBeLessThan(res.zLocal);
    expect(res.trialsFactor).toBeGreaterThan(5);
  });
  it("pure noise gives a modest global significance", () => {
    const r = rng(3);
    const bkg = Array.from({ length: 200 }, () => 50);
    const y = bkg.map((b) => poisson(b, r));
    const res = analyze({ y, expected: bkg, baseline: { period: 0, trend: false }, noise: "auto", minWidth: 1, maxWidth: 20, syst: 0, twoSided: false, toys: 300, seed: 9 });
    expect(res.zGlobal).toBeLessThan(2.5);
    expect(res.zLocal).toBeGreaterThan(res.zGlobal);
  });
});

describe("comparisons", () => {
  it("two-proportion test", () => {
    const t = proportionTest({ name: "conv", nA: 10000, xA: 1000, nB: 10000, xB: 1100 });
    expect(t.z).toBeCloseTo(2.31, 1);
  });
  it("McNemar on paired evals", () => {
    const a = [1, 1, 0, 0, 1, 0, 1, 0];
    const b = [1, 1, 1, 1, 1, 1, 0, 0];
    const t = pairedTest("bench", a, b);
    // b-only = 3, a-only = 1 -> z = 2/2 = 1
    expect(t.z).toBeCloseTo(1, 6);
  });
  it("look-elsewhere across metrics", () => {
    const rows = Array.from({ length: 20 }, (_, i) => proportionTest({ name: `m${i}`, nA: 1000, xA: 100, nB: 1000, xB: i === 0 ? 130 : 100 }));
    const res = finalize(rows, 3);
    expect(res.zGlobal).toBeLessThan(res.zBestLocal);
    expect(res.metrics[0].pHolm).toBeCloseTo(Math.min(1, rows[0].p * 20), 6);
  });
});

describe("autocorrelated noise", () => {
  it("does not over-claim on a random walk-like series", () => {
    const r = rng(5);
    let e = 0;
    const y = Array.from({ length: 150 }, () => {
      e = 0.7 * e + Math.sqrt(1 - 0.49) * gauss(r);
      return 100 + 8 * e;
    });
    const res = analyze({ y, baseline: { period: 0, trend: true }, noise: "gauss", minWidth: 1, maxWidth: 20, syst: 0, twoSided: false, toys: 300, seed: 2 });
    expect(res.rho).toBeGreaterThan(0.4);
    expect(res.zGlobal).toBeLessThan(2.5);
  });
});
