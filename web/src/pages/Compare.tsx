import { MAX_FILE_BYTES } from "../components/DataInput";
import { T } from "../lib/i18n";
import { useMemo, useRef, useState } from "react";
import { NoteBox, ShareCard, VerdictPanel } from "../components/Verdict";
import { compareSamples, type CompareRow } from "../lib/samples";
import { finalize, pairedTest, proportionTest, type MetricResult } from "../stats/compare";
import { parseNumber, parseTable } from "../lib/parse";
import { useSize } from "../lib/useScan";
import { multiplierPhrase } from "../lib/words";

export default function Compare({ expert }: { expert: boolean }) {
  const [sid, setSid] = useState<string | null>(compareSamples[0].id);
  const [rows, setRows] = useState<CompareRow[]>(compareSamples[0].rows);
  const [paired, setPaired] = useState<Record<string, [number[], number[]]> | undefined>(undefined);
  const [labels, setLabels] = useState({ a: compareSamples[0].labelA, b: compareSamples[0].labelB });
  const [target, setTarget] = useState(3);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const pick = (id: string) => {
    const s = compareSamples.find((x) => x.id === id)!;
    setSid(id); setRows(s.rows); setPaired(s.paired); setLabels({ a: s.labelA, b: s.labelB }); setMsg("");
  };

  const res = useMemo(() => {
    const ok = (r: CompareRow) => r.nA > 0 && r.nB > 0 && r.xA >= 0 && r.xB >= 0 && r.xA <= r.nA && r.xB <= r.nB;
    const rowIndex = rows.map((r, i) => (ok(r) ? i : -1)).filter((i) => i >= 0);
    if (rowIndex.length === 0) return null;
    const raw = rowIndex.map((i) => rows[i]).map((r) => (paired?.[r.name] ? pairedTest(r.name, paired[r.name][0], paired[r.name][1]) : proportionTest(r)));
    // metricOf[i] = result for table row i (undefined for rows with invalid totals); robust to duplicate names
    const metricOf: (MetricResult | undefined)[] = [];
    const out = finalize(raw, target);
    rowIndex.forEach((ri, k) => { metricOf[ri] = out.metrics[k]; });
    return { ...out, metricOf };
  }, [rows, paired, target]);

  const update = (i: number, k: keyof CompareRow, v: string) => {
    setSid(null); setPaired(undefined);
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: k === "name" ? v : parseNumber(v) || 0 } : r)));
  };

  const load = async (f: File) => {
    if (f.size > MAX_FILE_BYTES) { setMsg(T("This file is larger than 5 MB. Summarise it first (one row per measure).", "Ce fichier dépasse 5 Mo. Résumez-le d’abord (une ligne par mesure).")); return; }
    const t = parseTable(await f.text());
    const H = t.headers.map((h) => h.toLowerCase().trim());
    const idx = (names: string[]) => H.findIndex((h) => names.includes(h));
    const iName = idx(["name", "metric", "benchmark", "task"]);
    const [inA, ixA, inB, ixB] = [idx(["na", "n_a", "total_a"]), idx(["xa", "x_a", "success_a", "correct_a"]), idx(["nb", "n_b", "total_b"]), idx(["xb", "x_b", "success_b", "correct_b"])];
    const [ia, ib] = [idx(["a", "score_a", "model_a"]), idx(["b", "score_b", "model_b"])];
    setSid(null);
    if (inA >= 0 && ixA >= 0 && inB >= 0 && ixB >= 0) {
      setPaired(undefined);
      setRows(t.rows.map((r, i) => ({ name: iName >= 0 ? r[iName] : `metric ${i + 1}`, nA: parseNumber(r[inA]), xA: parseNumber(r[ixA]), nB: parseNumber(r[inB]), xB: parseNumber(r[ixB]) })));
      setMsg(T(`Loaded ${t.rows.length} metrics (summary counts).`, `${t.rows.length} mesures chargées (totaux).`));
    } else if (ia >= 0 && ib >= 0) {
      const groups: Record<string, [number[], number[]]> = {};
      t.rows.forEach((r) => {
        const g = iName >= 0 ? r[iName] : "all items";
        (groups[g] ??= [[], []]);
        groups[g][0].push(parseNumber(r[ia]));
        groups[g][1].push(parseNumber(r[ib]));
      });
      setPaired(groups);
      setRows(Object.entries(groups).map(([name, [a, b]]) => ({ name, nA: a.length, xA: a.reduce((s, v) => s + v, 0), nB: b.length, xB: b.reduce((s, v) => s + v, 0) })));
      setMsg(T(`Loaded ${t.rows.length} items in ${Object.keys(groups).length} groups (paired: same items scored by A and B).`, `${t.rows.length} éléments chargés en ${Object.keys(groups).length} groupes (appariés : mêmes éléments notés par A et B).`));
    } else setMsg(T("Columns not recognised. Use name,nA,xA,nB,xB (summary) or benchmark,a,b (one row per item).", "Colonnes non reconnues. Utilisez name,nA,xA,nB,xB (totaux) ou benchmark,a,b (une ligne par élément)."));
  };

  const best = res?.metrics.reduce((p, c) => (c.p < p.p ? c : p), res.metrics[0]);
  const bestChange = best ? (best.meanA > 0 ? (best.meanB / best.meanA - 1) * 100 : 0) : 0;
  const question = sid ? compareSamples.find((s) => s.id === sid)!.title : `${labels.b} vs ${labels.a}`;

  return (
    <div className="wrap">
      <h1>{T("Is B really better than A?", "B est-il vraiment meilleur que A ?")}</h1>
      <p className="lede">{T("A/B tests, two AI models on a set of benchmarks, two ads, two suppliers. When you compare on many measures, one will look like a winner by chance. Unblind tells you which differences survive.", "Tests A/B, deux modèles d’IA sur des benchmarks, deux pubs, deux fournisseurs. Quand on compare sur beaucoup de mesures, l’une aura l’air gagnante par hasard. Unblind vous dit quels écarts tiennent.")}</p>
      <div className="cols" style={{ marginTop: 20 }}>
        <div className="stackv">
          <section className="panel stackv">
            <div className="row" role="group" aria-label="Examples">
              <span className="small muted">{T("Try an example:", "Essayez un exemple :")}</span>
              {compareSamples.map((s) => <button key={s.id} className={sid === s.id ? "primary" : ""} style={{ minHeight: 38, fontWeight: 500 }} onClick={() => pick(s.id)}>{s.title}</button>)}
            </div>
            {sid && <p className="small" style={{ margin: 0 }}><b>{T("Synthetic example.", "Exemple fictif.")}</b> {compareSamples.find((s) => s.id === sid)!.blurb}</p>}
            <div className="row">
              <label style={{ flex: 1 }}>{T("Name of A", "Nom de A")}<input value={labels.a} onChange={(e) => setLabels({ ...labels, a: e.target.value })} /></label>
              <label style={{ flex: 1 }}>{T("Name of B", "Nom de B")}<input value={labels.b} onChange={(e) => setLabels({ ...labels, b: e.target.value })} /></label>
            </div>
            {res && <Forest metrics={res.metrics} target={target} />}
            <div className="scroll">
              <table>
                <thead><tr><th>{T("Measure", "Mesure")}</th><th className="r">{labels.a}<br /><span style={{ fontWeight: 400 }}>{T("yes / total", "oui / total")}</span></th><th className="r">{labels.b}<br /><span style={{ fontWeight: 400 }}>{T("yes / total", "oui / total")}</span></th><th className="r">{T("Change", "Écart")}</th><th className="r">{expert ? "Local" : T("Alone", "Seule")}</th><th className="r">{expert ? "Holm" : T("Honest", "Honnête")}</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => {
                    const m = res?.metricOf[i];
                    const honest = m ? Math.abs(m.zHolm) : 0;
                    return (
                      <tr key={i}>
                        <td><input aria-label={T("Measure name", "Nom de la mesure")} style={{ minWidth: 150 }} value={r.name} onChange={(e) => update(i, "name", e.target.value)} /></td>
                        <td className="r"><span className="row" style={{ gap: 4, flexWrap: "nowrap" }}><input aria-label="A successes" style={{ width: 66 }} value={r.xA} onChange={(e) => update(i, "xA", e.target.value)} />/<input aria-label="A total" style={{ width: 76 }} value={r.nA} onChange={(e) => update(i, "nA", e.target.value)} /></span></td>
                        <td className="r"><span className="row" style={{ gap: 4, flexWrap: "nowrap" }}><input aria-label="B successes" style={{ width: 66 }} value={r.xB} onChange={(e) => update(i, "xB", e.target.value)} />/<input aria-label="B total" style={{ width: 76 }} value={r.nB} onChange={(e) => update(i, "nB", e.target.value)} /></span></td>
                        <td className="r">{m ? `${m.meanA > 0 ? ((m.meanB / m.meanA - 1) * 100).toFixed(1) : "–"}%` : ""}</td>
                        <td className="r">{m ? `${Math.abs(m.z).toFixed(1)}σ` : ""}</td>
                        <td className="r" style={{ color: honest >= target ? "var(--cobalt)" : undefined, fontWeight: honest >= target ? 700 : 400 }}>{m ? `${honest.toFixed(1)}σ` : ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="row">
              <button onClick={() => { setSid(null); setPaired(undefined); setRows([...rows, { name: `${T("Measure", "Mesure")} ${rows.length + 1}`, nA: 1000, xA: 100, nB: 1000, xB: 100 }]); }}>{T("Add a measure", "Ajouter une mesure")}</button>
              {rows.length > 1 && <button onClick={() => { setSid(null); setRows(rows.slice(0, -1)); }}>{T("Remove last", "Retirer la dernière")}</button>}
              <button onClick={() => file.current?.click()}>{T("Open a CSV", "Ouvrir un CSV")}</button>
              <input ref={file} type="file" accept=".csv,.tsv,.txt" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) load(f); e.target.value = ""; }} />
            </div>
            {msg && <p className="small" style={{ margin: 0 }}>{msg}</p>}
            {paired && <p className="small muted" style={{ margin: 0 }}>{T("Paired data: the same items were scored by both, so Unblind only counts the items where they disagree (McNemar test). This is much more precise than comparing two percentages.", "Données appariées : les mêmes éléments ont été notés par les deux, donc Unblind ne compte que ceux où ils divergent (test de McNemar). C’est bien plus précis que de comparer deux pourcentages.")}</p>}
            <p className="small muted" style={{ margin: 0 }}>{T("“Alone” is how a measure looks on its own. “Honest” accounts for all the measures you compared (Holm correction).", "« Seule » : la mesure prise isolément. « Honnête » : en tenant compte de toutes les mesures comparées (correction de Holm).")}</p>
          </section>
        </div>
        <aside className="stackv" style={{ position: "sticky", top: 76 }}>
          {res && best ? (
            <>
              <section className="panel row">
                <span className="small muted">{T("Bar to clear:", "Barre à franchir :")}</span>
                <div className="seg" role="group" aria-label={T("Required level", "Niveau exigé")}>
                  {([[2, T("common", "courant")], [3, T("solid", "solide")], [5, T("physics", "physique")]] as const).map(([t, l]) => <button key={t} className={target === t ? "on" : ""} onClick={() => setTarget(t)}>{t}σ · {l}</button>)}
                </div>
                <p className="small muted" style={{ margin: 0, flexBasis: "100%" }}>{T("Risk of being fooled by chance: 2σ ≈ 1 in 44 · 3σ ≈ 1 in 740 · 5σ ≈ 1 in 3.5 million.", "Risque de se faire avoir par le hasard : 2σ ≈ 1 fois sur 44 · 3σ ≈ 1 sur 740 · 5σ ≈ 1 sur 3,5 millions.")}</p>
              </section>
              <VerdictPanel zGlobal={res.zGlobal} pGlobal={res.pGlobal} zLocal={res.zBestLocal} searched={T(`${res.looks} measures were compared; the strongest one is shown`, `${res.looks} mesures ont été comparées ; la plus forte est retenue`)}
                what={T(`a gap as big as “${best.name}” (${bestChange >= 0 ? "+" : ""}${bestChange.toFixed(1)}%) on at least one of ${res.looks} measures`, `un écart aussi grand que « ${best.name} » (${bestChange >= 0 ? "+" : ""}${bestChange.toFixed(1)} %) sur au moins une de ${res.looks} mesures`)} expert={expert}
                details={[[T("Measures compared", "Mesures comparées"), String(res.looks)], [T("Strongest", "La plus forte"), best.name], ["Test", best.paired ? T("McNemar (paired)", "McNemar (apparié)") : T("two-proportion z", "z à deux proportions")], [T("Global", "Globale"), T("Šidák over all measures", "Šidák sur toutes les mesures")]]}>
                <p className="small muted" style={{ margin: "10px 0 0" }}>
                  {T(`${res.metrics.filter((m) => Math.abs(m.zHolm) >= target).length} of ${res.looks} measures clear ${target}σ honestly. For “${best.name}” to clear it:`, `${res.metrics.filter((m) => Math.abs(m.zHolm) >= target).length} mesure(s) sur ${res.looks} franchissent honnêtement ${target}σ. Pour que « ${best.name} » y arrive :`)} {multiplierPhrase(best.need)}. {T("Assumes the effect is as big as it looks; real effects are often smaller.", "En supposant que l’effet soit aussi grand qu’il en a l’air ; les vrais effets sont souvent plus petits.")}
                </p>
              </VerdictPanel>
              <ShareCard question={question} zGlobal={res.zGlobal} pGlobal={res.pGlobal} />
              <NoteBox lines={[
                `Question: ${question}`,
                T(`${res.looks} measures compared between ${labels.a} and ${labels.b}.`, `${res.looks} mesures comparées entre ${labels.a} et ${labels.b}.`),
                ...res.metrics.map((m) => `- ${m.name}: ${(m.meanA * 100).toFixed(2)}% → ${(m.meanB * 100).toFixed(2)}%, ${T("alone", "seule")} ${Math.abs(m.z).toFixed(2)}σ, ${T("after correction", "après correction")} ${Math.abs(m.zHolm).toFixed(2)}σ`),
                T(`Strongest measure: ${best.name}, global ${res.zGlobal.toFixed(2)}σ after accounting for all ${res.looks} measures.`, `Mesure la plus forte : ${best.name}, ${res.zGlobal.toFixed(2)}σ global en tenant compte des ${res.looks} mesures.`),
                T("Checked with Unblind.", "Vérifié avec Unblind."),
              ]} />
            </>
          ) : <section className="panel"><p className="muted">{T("Add at least one measure with totals above zero.", "Ajoutez au moins une mesure avec des totaux non nuls.")}</p></section>}
        </aside>
      </div>
    </div>
  );
}

/** Forest plot: each measure's change with ±2 standard errors; green zone means the change clears the bar honestly. */
function Forest({ metrics, target }: { metrics: ReturnType<typeof finalize>["metrics"]; target: number }) {
  const [ref, { w }] = useSize<HTMLDivElement>();
  const rowH = 30;
  const H = metrics.length * rowH + 34;
  const narrow = w < 520;
  const padL = narrow ? 110 : 190, padR = 16;
  const rel = metrics.map((m) => ({ d: m.meanA > 0 ? (m.meanB / m.meanA - 1) * 100 : 0, e: m.meanA > 0 ? (2 * m.se / m.meanA) * 100 : 0 }));
  const span = Math.max(1, ...rel.map((r) => Math.abs(r.d) + r.e)) * 1.1;
  const X = (v: number) => padL + ((v + span) / (2 * span)) * (w - padL - padR);
  return (
    <div ref={ref} style={{ height: H, position: "relative" }}>
      <svg width="100%" height={H} role="img" aria-label={T("Change per measure with uncertainty", "Écart par mesure avec incertitude")}>
        <line x1={X(0)} x2={X(0)} y1={0} y2={H - 24} stroke="var(--muted)" strokeDasharray="3 3" />
        {metrics.map((m, i) => {
          const y = i * rowH + 16;
          const ok = Math.abs(m.zHolm) >= target;
          const c = ok ? "var(--cobalt)" : Math.abs(m.z) >= 2 ? "var(--amber)" : "var(--slate)";
          return (
            <g key={m.name}>
              <text x={padL - 10} y={y + 4} textAnchor="end" className="lab" style={{ fill: "var(--ink)" }}>{narrow && m.name.length > 14 ? m.name.slice(0, 13) + "…" : m.name}</text>
              <line x1={X(rel[i].d - rel[i].e)} x2={X(rel[i].d + rel[i].e)} y1={y} y2={y} stroke={c} strokeWidth="2.5" strokeLinecap="round" />
              <circle cx={X(rel[i].d)} cy={y} r={ok ? 6 : 5} fill={ok ? c : "var(--panel)"} stroke={c} strokeWidth="2" />
            </g>
          );
        })}
        {[-span * 0.8, 0, span * 0.8].map((t) => <text key={t} x={X(t)} y={H - 6} textAnchor="middle" className="lab">{t > 0 ? "+" : ""}{t.toFixed(span < 5 ? 1 : 0)}%</text>)}
      </svg>
    </div>
  );
}
