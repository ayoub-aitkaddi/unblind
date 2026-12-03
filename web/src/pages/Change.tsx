import { T } from "../lib/i18n";
import { useMemo, useState } from "react";
import { NoteBox, ShareCard, VerdictPanel } from "../components/Verdict";
import { changeSamples } from "../lib/samples";
import { parseNumber } from "../lib/parse";
import { twoSampleTest, twoSidedZ } from "../stats/compare";
import { useSize } from "../lib/useScan";
import { multiplierPhrase } from "../lib/words";

const nums = (t: string) => t.split(/[\s;]+|,(?=\s|$)/).map(parseNumber).filter((v) => !Number.isNaN(v));

/** log of binomial pmf terms for an exact test on counts. */
function lgamma(z: number): number {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z, y = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const c of g) ser += c / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}
function binomTwoSided(k: number, n: number, p: number): number {
  const lp = (i: number) => lgamma(n + 1) - lgamma(i + 1) - lgamma(n - i + 1) + i * Math.log(p) + (n - i) * Math.log(1 - p);
  let upper = 0, lower = 0;
  for (let i = k; i <= n; i++) upper += Math.exp(lp(i));
  for (let i = 0; i <= k; i++) lower += Math.exp(lp(i));
  return Math.min(1, 2 * Math.min(upper, lower));
}

export default function Change({ expert }: { expert: boolean }) {
  const [sid, setSid] = useState<string | null>(changeSamples[0].id);
  const s0 = changeSamples[0];
  const [kind, setKind] = useState<"values" | "counts">(s0.kind);
  const [before, setBefore] = useState(s0.before);
  const [after, setAfter] = useState(s0.after);
  const [tA, setTA] = useState(30);
  const [tB, setTB] = useState(30);
  const [looks, setLooks] = useState(1);
  const [title, setTitle] = useState(s0.title);

  const pick = (id: string) => {
    const s = changeSamples.find((x) => x.id === id)!;
    setSid(id); setKind(s.kind); setBefore(s.before); setAfter(s.after); setTA(s.daysBefore ?? 30); setTB(s.daysAfter ?? 30); setLooks(s.looks); setTitle(s.title);
  };

  const a = useMemo(() => nums(before), [before]);
  const b = useMemo(() => nums(after), [after]);

  const r = useMemo(() => {
    if (kind === "counts") {
      const xA = a[0] ?? 0, xB = b[0] ?? 0;
      const x = Math.round(xA + xB);
      if (x === 0 || tA <= 0 || tB <= 0) return null;
      const p0 = tB / (tA + tB);
      const p = binomTwoSided(Math.round(xB), x, p0);
      const rateA = xA / tA, rateB = xB / tB;
      const z = Math.sign(rateB - rateA) * twoSidedZ(p);
      return { p, z, meanA: rateA, meanB: rateB, nA: xA, nB: xB, unit: T("per day", "par jour") };
    }
    if (a.length < 2 || b.length < 2) return null;
    const t = twoSampleTest("change", a, b);
    return { p: t.p, z: t.z, meanA: t.meanA, meanB: t.meanB, nA: t.nA, nB: t.nB, unit: "" };
  }, [kind, a, b, tA, tB]);

  const pGlobal = r ? -Math.expm1(looks * Math.log1p(-r.p)) : 1;
  const zGlobal = twoSidedZ(pGlobal);
  const zLocal = r ? Math.abs(r.z) : 0;
  const change = r && r.meanA !== 0 ? (r.meanB / r.meanA - 1) * 100 : 0;
  const need = (target: number) => {
    const pt = 2 * (1 - 0.5 * (1 + erf(target / Math.SQRT2)));
    const pl = -Math.expm1(Math.log1p(-pt) / looks);
    return zLocal > 0 ? (twoSidedZ(pl) / zLocal) ** 2 : Infinity;
  };

  return (
    <div className="wrap">
      <h1>{T("Did it really change?", "Ça a vraiment changé ?")}</h1>
      <p className="lede">{T("A new habit, a new price, new photos, a new training plan. Put your numbers from before and after: Unblind tells you if the difference is bigger than ordinary ups and downs.", "Une nouvelle habitude, un nouveau prix, de nouvelles photos, un nouveau plan d’entraînement. Entrez vos chiffres d’avant et d’après : Unblind vous dit si l’écart dépasse les hauts et les bas ordinaires.")}</p>
      <div className="cols" style={{ marginTop: 20 }}>
        <div className="stackv">
          <section className="panel stackv">
            <div className="row" role="group" aria-label="Examples">
              <span className="small muted">{T("Try an example:", "Essayez un exemple :")}</span>
              {changeSamples.map((s) => (
                <button key={s.id} className={sid === s.id ? "primary" : ""} style={{ minHeight: 38, fontWeight: 500 }} onClick={() => pick(s.id)}>{s.title}</button>
              ))}
            </div>
            {sid && <p className="small" style={{ margin: 0 }}><b>{T("Synthetic example.", "Exemple fictif.")}</b> {changeSamples.find((s) => s.id === sid)!.blurb}</p>}
            <label>{T("What changed?", "Qu’est-ce qui a changé ?")}<input value={title} onChange={(e) => { setTitle(e.target.value); setSid(null); }} /></label>
            <div className="seg" role="group" aria-label="Kind of data">
              <button className={kind === "values" ? "on" : ""} onClick={() => setKind("values")}>{T("A list of measurements", "Une liste de mesures")}</button>
              <button className={kind === "counts" ? "on" : ""} onClick={() => setKind("counts")}>{T("A count over a period", "Un total sur une période")}</button>
            </div>
            {kind === "values" ? (
              <div className="row" style={{ alignItems: "stretch" }}>
                <label style={{ flex: "1 1 200px" }}>{T("Before (one number per line)", "Avant (un nombre par ligne)")}<textarea value={before} onChange={(e) => { setBefore(e.target.value); setSid(null); }} /></label>
                <label style={{ flex: "1 1 200px" }}>{T("After", "Après")}<textarea value={after} onChange={(e) => { setAfter(e.target.value); setSid(null); }} /></label>
              </div>
            ) : (
              <div className="row">
                <label style={{ flex: "1 1 140px" }}>{T("How many before", "Combien avant")}<input inputMode="decimal" value={before} onChange={(e) => { setBefore(e.target.value); setSid(null); }} /></label>
                <label style={{ flex: "1 1 140px" }}>{T("over how many days", "sur combien de jours")}<input inputMode="decimal" value={tA} onChange={(e) => setTA(parseNumber(e.target.value) || 0)} /></label>
                <label style={{ flex: "1 1 140px" }}>{T("How many after", "Combien après")}<input inputMode="decimal" value={after} onChange={(e) => { setAfter(e.target.value); setSid(null); }} /></label>
                <label style={{ flex: "1 1 140px" }}>{T("over how many days", "sur combien de jours")}<input inputMode="decimal" value={tB} onChange={(e) => setTB(parseNumber(e.target.value) || 0)} /></label>
              </div>
            )}
            <label>{T("How many things did you check before noticing this one?", "Combien de choses avez-vous regardées avant de remarquer celle-ci ?")} <b className="num">{looks}</b>
              <input type="range" min={1} max={50} value={looks} onChange={(e) => setLooks(+e.target.value)} />
            </label>
            <p className="small muted" style={{ margin: 0 }}>{T("Be honest: if you looked at 10 habits or 10 statistics and this is the one that moved, say 10. The more you look, the more likely one moves by luck.", "Soyez honnête : si vous avez regardé 10 habitudes ou 10 statistiques et que c’est celle-ci qui a bougé, mettez 10. Plus on regarde, plus il est probable qu’une bouge par hasard.")}</p>
            <p className="small muted" style={{ margin: 0 }}>{T("This test treats each measurement as independent. If your numbers drift slowly (weight, sleep over weeks), use the Spike page instead: it accounts for momentum.", "Ce test traite chaque mesure comme indépendante. Si vos chiffres dérivent lentement (poids, sommeil sur des semaines), utilisez plutôt la page Pic : elle tient compte de l’élan.")}</p>
          </section>
          {r && <Compare2 a={kind === "values" ? a : null} b={kind === "values" ? b : null} meanA={r.meanA} meanB={r.meanB} unit={r.unit} countsA={kind === "counts" ? r.nA : undefined} countsB={kind === "counts" ? r.nB : undefined} tA={tA} tB={tB} />}
        </div>
        <aside className="stackv" style={{ position: "sticky", top: 76 }}>
          {r ? (
            <>
              <VerdictPanel zGlobal={zGlobal} pGlobal={pGlobal} zLocal={zLocal} searched={looks > 1 ? T(`You said you checked ${looks} things before this one stood out`, `Vous avez indiqué avoir regardé ${looks} choses avant que celle-ci ressorte`) : T("You checked only this one thing", "Vous n’avez regardé que cette chose-là")} what={T(`a change of ${change >= 0 ? "+" : ""}${change.toFixed(0)}%`, `une variation de ${change >= 0 ? "+" : ""}${change.toFixed(0)} %`)} expert={expert}
                details={[
                  [T("Before (mean)", "Avant (moyenne)"), r.meanA.toFixed(3)], [T("After (mean)", "Après (moyenne)"), r.meanB.toFixed(3)], [T("Change", "Variation"), `${change.toFixed(1)}%`],
                  ["Test", kind === "counts" ? T("exact binomial on counts", "binomial exact sur les totaux") : T("Welch, normal approx.", "Welch, approx. normale")], [T("Things checked", "Choses regardées"), String(looks)],
                ]}>
                <p className="small muted" style={{ margin: "10px 0 0" }}>{T("To be sure (3σ):", "Pour être sûr (3σ) :")} {multiplierPhrase(need(3))}. {T("For 5σ:", "Pour 5σ :")} {multiplierPhrase(need(5))}. {T("Assumes the effect is as big as it looks; real effects are often smaller.", "En supposant que l’effet soit aussi grand qu’il en a l’air ; les vrais effets sont souvent plus petits.")}</p>
              </VerdictPanel>
              <ShareCard question={title} zGlobal={zGlobal} pGlobal={pGlobal} />
              <NoteBox lines={[
                `Question: ${title}`,
                kind === "counts" ? T(`Data: ${r.nA} in ${tA} days before, ${r.nB} in ${tB} days after.`, `Données : ${r.nA} en ${tA} jours avant, ${r.nB} en ${tB} jours après.`) : T(`Data: ${r.nA} measurements before (mean ${r.meanA.toFixed(3)}), ${r.nB} after (mean ${r.meanB.toFixed(3)}).`, `Données : ${r.nA} mesures avant (moyenne ${r.meanA.toFixed(3)}), ${r.nB} après (moyenne ${r.meanB.toFixed(3)}).`),
                T(`Change: ${change.toFixed(1)}%. Local significance ${zLocal.toFixed(2)}σ; ${looks} thing(s) checked → global ${zGlobal.toFixed(2)}σ.`, `Variation : ${change.toFixed(1)} %. Significance locale ${zLocal.toFixed(2)}σ ; ${looks} chose(s) regardée(s) → globale ${zGlobal.toFixed(2)}σ.`),
                T("Checked with Unblind.", "Vérifié avec Unblind."),
              ]} />
            </>
          ) : <section className="panel"><p className="muted">{T("Enter at least two numbers before and two after.", "Entrez au moins deux nombres avant et deux après.")}</p></section>}
        </aside>
      </div>
    </div>
  );
}

function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
}

/** Before vs after: every measurement as a dot, the means as bars with ±1 standard-error whiskers. */
function Compare2(p: { a: number[] | null; b: number[] | null; meanA: number; meanB: number; unit: string; countsA?: number; countsB?: number; tA: number; tB: number }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const pts = [...(p.a ?? []), ...(p.b ?? [])];
  const seA = p.a ? sd(p.a) / Math.sqrt(p.a.length) : Math.sqrt(p.countsA ?? 0) / p.tA;
  const seB = p.b ? sd(p.b) / Math.sqrt(p.b.length) : Math.sqrt(p.countsB ?? 0) / p.tB;
  const lo0 = Math.min(...pts, p.meanA - 2 * seA, p.meanB - 2 * seB);
  const hi0 = Math.max(...pts, p.meanA + 2 * seA, p.meanB + 2 * seB);
  const pad = (hi0 - lo0) * 0.12 || 1;
  const lo = p.a ? lo0 - pad : 0, hi = hi0 + pad;
  const Y = (v: number) => 16 + (1 - (v - lo) / (hi - lo)) * (h - 48);
  const cols = [w * 0.3, w * 0.7];
  return (
    <section className="panel">
      <h3>{T("Before and after", "Avant et après")}</h3>
      <div className="fig" ref={ref} style={{ minHeight: 260 }}>
        <svg role="img" aria-label="Before and after comparison">
          {[[T("Before", "Avant"), p.a, p.meanA, seA], [T("After", "Après"), p.b, p.meanB, seB]].map(([label, arr, m, se], k) => {
            const x = cols[k];
            return (
              <g key={label as string}>
                {(arr as number[] | null)?.map((v, i) => (
                  <circle key={i} cx={x - 40 + ((i * 37) % 80)} cy={Y(v)} r="4" fill="var(--slate)" opacity="0.55" />
                ))}
                <line x1={x - 60} x2={x + 60} y1={Y(m as number)} y2={Y(m as number)} stroke={k ? "var(--cobalt)" : "var(--ink)"} strokeWidth="3" />
                <rect x={x - 60} width="120" y={Y((m as number) + (se as number))} height={Math.max(1, Y((m as number) - (se as number)) - Y((m as number) + (se as number)))} fill={k ? "var(--cobalt-soft)" : "var(--grid)"} />
                <text x={x} y={h - 10} textAnchor="middle" className="lab" style={{ fontWeight: 600, fill: "var(--ink)" }}>{label as string}: {(m as number).toFixed(2)} {p.unit}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="small muted" style={{ margin: 0 }}>{T("Shaded bands show the typical uncertainty on each average. If they overlap a lot, the change can easily be luck.", "Les bandes grisées montrent l’incertitude typique de chaque moyenne. Si elles se chevauchent beaucoup, l’écart peut facilement venir du hasard.")}</p>
    </section>
  );
}

function sd(x: number[]): number {
  const m = x.reduce((s, v) => s + v, 0) / x.length;
  return Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, x.length - 1));
}
