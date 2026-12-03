import { T, locale } from "../lib/i18n";
import { useMemo, useState } from "react";
import { SeriesChart, ToyHist } from "../components/Charts";
import { NoteBox, ShareCard, VerdictPanel } from "../components/Verdict";
import { DataInput } from "../components/DataInput";
import { seriesSamples } from "../lib/samples";
import { looksDaily, numericColumns, parseNumber, parseTable } from "../lib/parse";
import { useScan } from "../lib/useScan";
import { fitBaseline } from "../stats/baseline";
import { madSigma } from "../stats/math";
import type { ScanConfig } from "../stats/bumphunt";
import { fmtZ, multiplierPhrase, verdictName } from "../lib/words";
import { verdict } from "../stats/significance";
import { prettyRange } from "../lib/format";

function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

export default function Spike({ expert }: { expert: boolean }) {
  const [text, setText] = useState(seriesSamples[0].csv);
  const [sampleId, setSampleId] = useState<string | null>(seriesSamples[0].id);
  const table = useMemo(() => parseTable(text), [text]);
  const numCols = useMemo(() => numericColumns(table), [table]);
  const [valueColPick, setValueCol] = useState<number | null>(null);
  const [expectedColPick, setExpectedCol] = useState<number>(-1);
  const valueCol = valueColPick !== null && numCols.includes(valueColPick) ? valueColPick : numCols[numCols.length - 1] ?? 0;
  const expectedCol = numCols.includes(expectedColPick) && expectedColPick !== valueCol ? expectedColPick : -1;
  const labelCol = table.headers.findIndex((_, i) => !numCols.includes(i));
  const y = useMemo(() => table.rows.map((r) => parseNumber(r[valueCol] ?? "")).filter((v) => !Number.isNaN(v)), [table, valueCol]);
  const labels = useMemo(() => (labelCol >= 0 ? table.rows.map((r) => r[labelCol]) : y.map((_, i) => String(i + 1))), [table, labelCol, y]);
  const expectedCol0 = expectedCol >= 0 ? table.rows.map((r) => parseNumber(r[expectedCol] ?? "")) : undefined;

  const daily = labelCol >= 0 && looksDaily(table, labelCol);
  const hourly = labels.length > 48 && labels.slice(0, 3).every((l) => /\d{1,2}:00/.test(l));
  const [rhythm, setRhythm] = useState<"auto" | "none" | "weekly" | "daily">("auto");
  const period = rhythm === "weekly" ? 7 : rhythm === "daily" ? 24 : rhythm === "none" ? 0 : daily ? 7 : hourly ? 24 : 0;
  const [drops, setDrops] = useState(false);
  const [syst, setSyst] = useState(0);
  const [maxW, setMaxW] = useState(14);
  const [toys, setToys] = useState(600);

  // Blind analysis: hide the last N points until settings are locked.
  const [blindOn, setBlindOn] = useState(false);
  const [blindN, setBlindN] = useState(10);
  const [locked, setLocked] = useState<{ hash: string; at: string } | null>(null);
  const n = y.length;
  const blindRegion = blindOn ? { start: Math.max(0, n - blindN), end: n - 1 } : null;
  const hidden = blindOn && !locked;

  const cfg = useMemo<ScanConfig | null>(() => {
    if (n < 8) return null;
    const baseline = { period: period > 1 && n >= 3 * period ? period : 0, trend: n >= 20, log: y.every((v) => v >= 0) && Math.max(...y) > 50 * Math.max(1, Math.min(...y.filter((v) => v > 0))) };
    if (blindRegion) {
      if (!locked) return null;
      // Fit the baseline on the visible part only, measure noise there, then test only the pre-registered region.
      const mask = y.map((_, i) => i >= blindRegion.start);
      const b = expectedCol0 ?? fitBaseline(y, { ...baseline, mask });
      const res = y.filter((_, i) => !mask[i]).map((v, i) => v - b[i]);
      const sigma = madSigma(res) || 1;
      const meanB = b.filter((_, i) => !mask[i]).reduce((s, v) => s + v, 0) / Math.max(1, blindRegion.start);
      const integers = y.every((v) => Number.isInteger(v) && v >= 0);
      const noise = integers && (sigma * sigma) / Math.max(meanB, 1e-9) < 1.5 ? "poisson" : "gauss";
      return {
        y: y.slice(blindRegion.start), expected: b.slice(blindRegion.start), baseline: { period: 0, trend: false },
        noise, fixedSigma: noise === "gauss" ? sigma : undefined, minWidth: 1, maxWidth: Math.min(maxW, blindN), syst, twoSided: drops, toys, seed: 1,
      };
    }
    return { y, expected: expectedCol0, baseline, noise: "auto", minWidth: 1, maxWidth: maxW, syst, twoSided: drops, toys, seed: 1 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [y, expectedCol, period, drops, syst, maxW, toys, blindOn, blindN, locked?.hash]);

  const { result: res, progress } = useScan(cfg);
  const offset = blindRegion && locked ? blindRegion.start : 0;
  const fullBackground = res ? (offset ? [...new Array(offset).fill(NaN), ...res.background] : res.background) : undefined;
  const win = res ? { start: res.best.start + offset, end: res.best.end + offset } : null;
  const lvl = res ? verdict(res.zGlobal) : undefined;
  const question = sampleId ? seriesSamples.find((s) => s.id === sampleId)?.blurb.split(". ").slice(-1)[0] ?? "" : T(`Is the bump in “${table.headers[valueCol]}” real?`, `Le pic de « ${table.headers[valueCol]} » est-il réel ?`);

  const lock = () => {
    const settings = { valueCol, expectedCol, period, drops, syst, maxW, toys, blindN, n };
    setLocked({ hash: hash(JSON.stringify(settings)), at: new Date().toLocaleString(locale) });
  };

  const what = res ? T(`a bump like the one on ${prettyRange(labels[win!.start], labels[win!.end])}`, `une bosse comme celle du ${prettyRange(labels[win!.start], labels[win!.end])}`) : T("this", "cela");

  return (
    <div className="wrap">
      <h1>{T("Is that spike real?", "Ce pic est-il réel ?")}</h1>
      <p className="lede">{T("Paste daily sales, views, sign-ups, errors — any numbers over time. Unblind learns your normal rhythm, finds the most unusual stretch, and tells you whether it would happen by luck.", "Collez vos ventes, vues, inscriptions ou erreurs du quotidien : n’importe quels chiffres dans le temps. Unblind apprend votre rythme normal, trouve la période la plus inhabituelle et vous dit si le hasard suffit à l’expliquer.")}</p>

      <div className="cols" style={{ marginTop: 20 }}>
        <div className="stackv">
          <section className="panel">
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>{table.headers[valueCol] ?? T("Your numbers", "Vos chiffres")}</h3>
              <div className="legend"><span><i style={{ background: "var(--ink)" }} />{T("observed", "observé")}</span><span><i style={{ background: "var(--cobalt)" }} />{T("normal level", "niveau normal")}</span>{win && <span><i style={{ background: lvl === "discovery" ? "var(--cobalt)" : lvl === "evidence" ? "var(--amber)" : "var(--slate)", height: 10 }} />{T("most unusual stretch", "période la plus inhabituelle")}</span>}</div>
            </div>
            <SeriesChart y={y} b={hidden ? undefined : fullBackground} labels={labels}
              win={hidden ? null : win} winLevel={lvl} blind={hidden ? blindRegion : null} localZ={hidden || !res || offset ? undefined : res.localZ} />
            {!hidden && res && !offset && <p className="small muted" style={{ margin: "6px 0 0" }}>{T("The strip under the chart shows how unusual each point looks on its own.", "La bande sous le graphique montre à quel point chaque point est inhabituel, pris seul.")}</p>}
          </section>

          <DataInput
            text={text}
            onText={(t) => { setText(t); setSampleId(null); setLocked(null); }}
            samples={seriesSamples.map((s) => ({ id: s.id, title: s.title, blurb: s.blurb }))}
            sampleId={sampleId}
            onSample={(id) => { const s = seriesSamples.find((x) => x.id === id)!; setText(s.csv); setSampleId(id); setLocked(null); setValueCol(null); setExpectedCol(-1); }}
            hint={T("Two columns work best: a date (or label) and a number. One number per line also works.", "Idéal : deux colonnes, une date (ou une étiquette) et un nombre. Un nombre par ligne marche aussi.")}
          >
            {numCols.length > 1 && (
              <div className="row">
                <label style={{ flex: 1 }}>{T("Number to check", "Chiffre à vérifier")}
                  <select value={valueCol} onChange={(e) => setValueCol(+e.target.value)} disabled={!!locked}>
                    {numCols.map((i) => <option key={i} value={i}>{table.headers[i]}</option>)}
                  </select>
                </label>
                <label style={{ flex: 1 }}>{T("Expected values (optional)", "Valeurs attendues (facultatif)")}
                  <select value={expectedCol} onChange={(e) => setExpectedCol(+e.target.value)} disabled={!!locked}>
                    <option value={-1}>{T("Learn the normal level for me", "Apprendre le niveau normal pour moi")}</option>
                    {numCols.filter((i) => i !== valueCol).map((i) => <option key={i} value={i}>{table.headers[i]}</option>)}
                  </select>
                </label>
              </div>
            )}
            {table.rows.length > 0 && (
              <p className="small muted" style={{ margin: 0 }} aria-live="polite">
                {T(`Read ${n} values from “${table.headers[valueCol] ?? "value"}”`, `${n} valeurs lues dans « ${table.headers[valueCol] ?? "valeur"} »`)}
                {table.rows.length - n > 0 ? T(` · ${table.rows.length - n} lines skipped (not a number)`, ` · ${table.rows.length - n} lignes ignorées (pas un nombre)`) : ""}
                {n > 0 && n < 20 ? T(" · fewer than 20 points: the answer will be rough", " · moins de 20 points : la réponse sera approximative") : ""}
              </p>
            )}
          </DataInput>

          <section className="panel stackv">
            <h3 style={{ margin: 0 }}>{T("Settings", "Réglages")}</h3>
            <div className="row">
              <span className="small muted">{T("Your numbers have a rhythm:", "Vos chiffres ont un rythme :")}</span>
              <div className="seg" role="group" aria-label="Rhythm">
                {(["auto", "none", "weekly", "daily"] as const).map((r) => (
                  <button key={r} className={rhythm === r ? "on" : ""} onClick={() => setRhythm(r)} disabled={!!locked}>
                    {r === "auto" ? `Auto${period ? (period === 7 ? T(" (weekly)", " (hebdo)") : " (24 h)") : ""}` : r === "none" ? T("None", "Aucun") : r === "weekly" ? T("Weekly", "Hebdomadaire") : T("Every 24 h", "Toutes les 24 h")}
                  </button>
                ))}
              </div>
            </div>
            <label className="check"><input type="checkbox" checked={drops} onChange={(e) => setDrops(e.target.checked)} disabled={!!locked} /> {T("Also look for drops, not only rises", "Chercher aussi les baisses, pas seulement les hausses")}</label>
            <label className="check"><input type="checkbox" checked={blindOn} onChange={(e) => { setBlindOn(e.target.checked); setLocked(null); }} /> {T("Blind mode: hide the latest points until I lock my settings", "Mode aveugle : masquer les derniers points jusqu’à ce que je fige mes réglages")}</label>
            {blindOn && (
              <div className="blindbar">
                <label style={{ flex: "1 1 220px" }}>{T("Hide the last", "Masquer les")} <b className="num">{blindN}</b> {T("points", "derniers points")}
                  <input type="range" min={3} max={Math.max(4, Math.floor(n / 3))} value={blindN} onChange={(e) => setBlindN(+e.target.value)} disabled={!!locked} />
                </label>
                {!locked ? (
                  <button className="primary" onClick={lock}>{T("Lock settings and reveal", "Figer les réglages et révéler")}</button>
                ) : (
                  <div className="small">{T("Locked", "Figé le")} {locked.at} · {T("fingerprint", "empreinte")} <span className="hash">{locked.hash}</span> <button onClick={() => setLocked(null)} style={{ marginLeft: 8 }}>{T("Start over", "Recommencer")}</button></div>
                )}
                <p className="small" style={{ margin: 0, flexBasis: "100%" }}>{T("Physicists hide the data where they expect a signal until their method is final, so they can’t fool themselves. Bonus: because you decide where to look in advance, the test is fairer and stronger.", "Les physiciens cachent les données là où ils attendent un signal tant que leur méthode n’est pas figée, pour ne pas se tromper eux-mêmes. Bonus : comme vous choisissez d’avance où regarder, le test est plus juste et plus puissant.")}</p>
              </div>
            )}
            {expert && (
              <div className="row">
                <label style={{ flex: "1 1 180px" }}>{T("Uncertainty on the normal level:", "Incertitude sur le niveau normal :")} <b className="num">{Math.round(syst * 100)}%</b>
                  <input type="range" min={0} max={0.3} step={0.01} value={syst} onChange={(e) => setSyst(+e.target.value)} disabled={!!locked} />
                </label>
                <label style={{ flex: "1 1 180px" }}>{T("Longest stretch tested:", "Période la plus longue testée :")} <b className="num">{maxW}</b>
                  <input type="range" min={1} max={Math.max(2, Math.min(60, Math.floor(n / 2)))} value={maxW} onChange={(e) => setMaxW(+e.target.value)} disabled={!!locked} />
                </label>
                <label style={{ flex: "1 1 180px" }}>{T("Random histories:", "Histoires aléatoires :")} <b className="num">{toys}</b>
                  <input type="range" min={100} max={3000} step={100} value={toys} onChange={(e) => setToys(+e.target.value)} disabled={!!locked} />
                </label>
              </div>
            )}
          </section>
        </div>

        <aside className="stackv" style={{ position: "sticky", top: 76 }}>
          {hidden ? (
            <section className="panel verdict hint">
              <span className="pill evidence">{T("Blind", "Aveugle")}</span>
              <p className="headline">{T(`The latest ${blindN} points are hidden.`, `Les ${blindN} derniers points sont masqués.`)}</p>
              <p>{T("Set everything up on the visible data: rhythm, drops, uncertainty. When you are happy, lock the settings. Only then does Unblind look at the hidden points — once, with the settings you committed to.", "Réglez tout sur les données visibles : rythme, baisses, incertitude. Quand c’est bon, figez les réglages. Alors seulement Unblind regarde les points cachés, une seule fois, avec les réglages auxquels vous vous êtes engagé.")}</p>
            </section>
          ) : res ? (
            <>
              <VerdictPanel zGlobal={res.zGlobal} pGlobal={res.pGlobal} zLocal={res.zLocal} what={what} expert={expert} busy={progress}
                searched={T(`${res.windowsTested.toLocaleString("en-US")} stretches of your data were tested, from 1 point long to ${cfg?.maxWidth ?? maxW} points long`, `${res.windowsTested.toLocaleString("fr-FR")} périodes de vos données ont été testées, de 1 à ${cfg?.maxWidth ?? maxW} points de long`)}
                details={[
                  [T("Stretch", "Période"), prettyRange(labels[win!.start], labels[win!.end])],
                  [T("Observed / expected", "Observé / attendu"), `${fmt(res.best.observed)} / ${fmt(res.best.expected)}`],
                  [T("Change", "Variation"), `${res.best.expected > 0 ? ((res.best.observed / res.best.expected - 1) * 100).toFixed(0) : "–"}%`],
                  [T("Noise model", "Modèle de bruit"), res.noise === "poisson" ? T("Poisson counts", "Comptages de Poisson") : `${T("Gaussian", "Gaussien")}, σ = ${fmt(res.sigma)}`],
                  [T("Extra variability (over-dispersion)", "Variabilité en plus (surdispersion)"), res.dispersion.toFixed(2)],
                  [T("Day-to-day inertia (lag-1 autocorrelation)", "Inertie d’un jour à l’autre (autocorrélation)"), res.rho > 0 ? res.rho.toFixed(2) : T("none detected", "aucun détecté")],
                  [T("Windows tested", "Fenêtres testées"), res.windowsTested.toLocaleString(locale)],
                  [T("Effective trials", "Essais effectifs"), res.trialsFactor.toFixed(0)],
                  [T("Global p from", "p globale issue de"), res.globalMethod === "toys" ? `${res.toyMaxZ.length} ${T("random histories", "histoires aléatoires")}` : T("trials-factor extrapolation", "extrapolation du facteur d’essais")],
                ]}>
                {res.rho >= 0.3 && <p className="small" style={{ margin: "10px 0 0" }}>{T("Your numbers have momentum: a high day tends to be followed by another. Unblind accounts for it, which makes streaks less surprising.", "Vos chiffres ont de l’élan : un jour haut est souvent suivi d’un autre. Unblind en tient compte, ce qui rend les séries moins surprenantes.")}</p>}
                <p className="small muted" style={{ margin: "10px 0 0" }}>
                  {T("To be sure (3σ):", "Pour être sûr (3σ) :")} {multiplierPhrase(res.needFor3)}. {T("For a physics-grade discovery (5σ):", "Pour une découverte digne de la physique (5σ) :")} {multiplierPhrase(res.needFor5)}. {T("Assumes the effect is as big as it looks; real effects are often smaller.", "En supposant que l’effet soit aussi grand qu’il en a l’air ; les vrais effets sont souvent plus petits.")}
                </p>
              </VerdictPanel>
              <section className="panel">
                <h3>{T("Why not just trust the bump?", "Pourquoi ne pas croire la bosse ?")}</h3>
                <p className="small">{T(`We replayed your data ${res.toyMaxZ.length} times with no real effect, only normal randomness, and looked for the biggest bump each time — exactly as we did on yours.`, `Nous avons rejoué vos données ${res.toyMaxZ.length} fois sans aucun effet réel, avec le seul hasard normal, et cherché la plus grosse bosse à chaque fois, exactement comme sur les vôtres.`)}</p>
                <ToyHist toys={res.toyMaxZ} observed={res.zLocal} />
                <p className="small muted">{Math.round(100 * res.toyMaxZ.filter((t) => t >= res.zLocal).length / Math.max(1, res.toyMaxZ.length))}{T("% of random histories had a bump at least as big as yours. Physicists call this the look-elsewhere effect.", " % des histoires aléatoires ont une bosse au moins aussi grande que la vôtre. Les physiciens appellent cela l’effet « regarder ailleurs ».")}</p>
              </section>
              {expert && res.candidates.length > 1 && (
                <section className="panel">
                  <h3>{T("Other unusual stretches", "Autres périodes inhabituelles")}</h3>
                  <table><thead><tr><th>{T("Stretch", "Période")}</th><th className="r">Obs.</th><th className="r">{T("Exp.", "Att.")}</th><th className="r">Local</th></tr></thead>
                    <tbody>{res.candidates.map((c, i) => (
                      <tr key={i}><td>{prettyRange(labels[c.start + offset], labels[c.end + offset])}</td><td className="r">{fmt(c.observed)}</td><td className="r">{fmt(c.expected)}</td><td className="r">{fmtZ(Math.abs(c.z))}</td></tr>
                    ))}</tbody></table>
                </section>
              )}
              <ShareCard question={question} zGlobal={res.zGlobal} pGlobal={res.pGlobal} />
              <NoteBox lines={[
                `Question: ${question}`,
                T(`Data: ${n} points of “${table.headers[valueCol]}”`, `Données : ${n} points de « ${table.headers[valueCol]} »`) + (blindOn && locked ? T(`, last ${blindN} hidden until settings were locked (${locked.at}, fingerprint ${locked.hash})`, `, les ${blindN} derniers masqués jusqu’au verrouillage des réglages (${locked.at}, empreinte ${locked.hash})`) : "") + ".",
                T(`Most unusual stretch: ${prettyRange(labels[win!.start], labels[win!.end])}, observed ${fmt(res.best.observed)} vs expected ${fmt(res.best.expected)}.`, `Période la plus inhabituelle : ${prettyRange(labels[win!.start], labels[win!.end])}, observé ${fmt(res.best.observed)} contre ${fmt(res.best.expected)} attendu.`),
                T(`Local significance ${res.zLocal.toFixed(2)}σ; global ${res.zGlobal.toFixed(2)}σ after the look-elsewhere effect (${res.windowsTested} windows, ${res.toyMaxZ.length} pseudo-experiments).`, `Significance locale ${res.zLocal.toFixed(2)}σ ; globale ${res.zGlobal.toFixed(2)}σ après l’effet « regarder ailleurs » (${res.windowsTested} fenêtres, ${res.toyMaxZ.length} pseudo-expériences).`),
                T(`Baseline: ${expectedCol >= 0 ? `column “${table.headers[expectedCol]}”` : `robust fit${period ? `, ${period === 7 ? "weekly" : "24-hour"} rhythm` : ""}`}; uncertainty on baseline ${Math.round(syst * 100)}%.`, `Niveau normal : ${expectedCol >= 0 ? `colonne « ${table.headers[expectedCol]} »` : `ajustement robuste${period ? `, rythme ${period === 7 ? "hebdomadaire" : "de 24 h"}` : ""}`} ; incertitude ${Math.round(syst * 100)} %.`),
                `Verdict: ${verdictName(verdict(res.zGlobal))}.`,
                T("Method: sliding-window search with global p-value from pseudo-experiments (Choudalakis 2011; Gross & Vitells 2010). Checked with Unblind.", "Méthode : recherche par fenêtre glissante, p-value globale par pseudo-expériences (Choudalakis 2011 ; Gross & Vitells 2010). Vérifié avec Unblind."),
              ]} />
            </>
          ) : (
            <section className="panel"><p className="muted">{n < 8 ? T("Add at least 8 numbers to start.", "Ajoutez au moins 8 nombres pour commencer.") : T("Calculating…", "Calcul en cours…")}</p></section>
          )}
        </aside>
      </div>
    </div>
  );
}

function fmt(v: number): string {
  if (Math.abs(v) >= 100) return Math.round(v).toLocaleString("en-US");
  return v.toFixed(1);
}
