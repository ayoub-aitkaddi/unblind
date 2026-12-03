import { T } from "../lib/i18n";
import { useMemo, useState } from "react";
import higgs from "../data/higgs.json";
import { SeriesChart, ToyHist } from "../components/Charts";
import { VerdictPanel } from "../components/Verdict";
import { useScan } from "../lib/useScan";
import { poisson, rng } from "../stats/math";
import { zAsimov } from "../stats/significance";
import type { ScanConfig } from "../stats/bumphunt";
import { fmtZ, multiplierPhrase } from "../lib/words";

const edges: number[] = higgs.bin_edges;
const S: number[] = higgs.signal;
const B: number[] = higgs.background;
const centers = edges.slice(0, -1).map((e, i) => (e + edges[i + 1]) / 2);
const labels = centers.map((c) => `${c.toFixed(1).replace(/\.5$/, ".5").replace(/\.0$/, "")}`);
const blindLo = centers.findIndex((c) => c >= 110);
const blindHi = centers.findIndex((c) => c > 140) - 1;

export default function Higgs({ expert }: { expert: boolean }) {
  const [lumi, setLumi] = useState(1);
  const [seed, setSeed] = useState(2012);
  const [unblinded, setUnblinded] = useState(false);
  const [syst, setSyst] = useState(0);
  const [showSignal, setShowSignal] = useState(false);

  const data = useMemo(() => {
    const r = rng(seed);
    return S.map((s, i) => poisson(lumi * (s + B[i]), r));
  }, [lumi, seed]);
  const bkg = useMemo(() => B.map((b) => b * lumi), [lumi]);
  const expected = Math.sqrt(S.reduce((acc, s, i) => acc + zAsimov(lumi * s, lumi * B[i]) ** 2, 0));
  const sigTotal = S.reduce((a, s) => a + s, 0) * lumi;

  const cfg = useMemo<ScanConfig | null>(() => (unblinded ? { y: data, expected: bkg, baseline: { period: 0, trend: false }, noise: "poisson", minWidth: 1, maxWidth: 8, syst, twoSided: false, toys: 1500, seed: 3 } : null), [unblinded, data, bkg, syst]);
  const { result: res, progress } = useScan(cfg);
  const win = res ? { start: res.best.start, end: res.best.end } : null;

  return (
    <div className="wrap">
      <h1>{T("Rediscover the Higgs boson", "Redécouvrez le boson de Higgs")}</h1>
      <p className="lede">{T("The same method, on particle-physics data. These are simulated ATLAS collisions where a Higgs boson decays to two tau leptons — a hard channel, buried under far more common processes. Hide the region where the Higgs should be, set up your analysis, then lift the blind.", "La même méthode, sur des données de physique des particules : des collisions ATLAS simulées où un boson de Higgs se désintègre en deux leptons tau. Un canal difficile, noyé sous des processus bien plus fréquents. Cachez la zone où le Higgs devrait se trouver, préparez votre analyse, puis levez l’aveugle.")}</p>
      <div className="cols" style={{ marginTop: 20 }}>
        <div className="stackv">
          <section className="panel">
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>{T("Reconstructed mass of the tau pair (GeV)", "Masse reconstruite de la paire de taus (GeV)")}</h3>
              <div className="legend"><span><i style={{ background: "var(--ink)" }} />{T("pseudo-data", "pseudo-données")}</span><span><i style={{ background: "var(--cobalt)" }} />{T("background only", "bruit de fond seul")}</span></div>
            </div>
            <SeriesChart y={data} b={showSignal ? bkg.map((b, i) => b + lumi * S[i]) : bkg} labels={labels} win={unblinded ? win : null}
              winLevel={res ? (res.zGlobal >= 5 ? "discovery" : res.zGlobal >= 3 ? "evidence" : "hint") : undefined}
              blind={unblinded ? null : { start: blindLo, end: blindHi }} errorBars bars height={340} />
            <p className="small muted" style={{ margin: "6px 0 0" }}>{T("Bins of 5 GeV. The big peak left of the hidden region is mostly Z bosons decaying to taus — a known background, already in the dashed line.", "Intervalles de 5 GeV. Le grand pic à gauche de la zone cachée vient surtout de bosons Z qui se désintègrent en taus : un bruit de fond connu, déjà inclus dans la ligne pointillée.")}{showSignal ? T(" Dashed line now shows background + expected Higgs signal.", " La ligne pointillée montre maintenant bruit de fond + signal de Higgs attendu.") : ""}</p>
          </section>
          <section className="panel stackv">
            <h3 style={{ margin: 0 }}>{T("Your analysis", "Votre analyse")}</h3>
            <label>{T("Amount of data:", "Quantité de données :")} <b className="num">{lumi === 1 ? T("as recorded in 2012 (≈20 fb⁻¹, about 1.5 million billion collisions)", "celle enregistrée en 2012 (≈20 fb⁻¹, environ 1,5 million de milliards de collisions)") : T(`${lumi}× the 2012 dataset`, `${lumi.toLocaleString("fr-FR")}× les données de 2012`)}</b>
              <input type="range" min={1} max={10} step={0.5} value={lumi} onChange={(e) => setLumi(+e.target.value)} disabled={unblinded} />
            </label>
            {expert && (
              <label>{T("Uncertainty on the background:", "Incertitude sur le bruit de fond :")} <b className="num">{(syst * 100).toFixed(1)}%</b>
                <input type="range" min={0} max={0.05} step={0.0025} value={syst} onChange={(e) => setSyst(+e.target.value)} disabled={unblinded} />
              </label>
            )}
            <label className="check"><input type="checkbox" checked={showSignal} onChange={(e) => setShowSignal(e.target.checked)} /> {T("Show the expected Higgs signal on the line", "Afficher le signal de Higgs attendu sur la ligne")}</label>
            <p className="small" style={{ margin: 0 }}>{T("Before looking, physicists compute what they expect: with this much data, a Higgs at 125 GeV should give about", "Avant de regarder, les physiciens calculent ce qu’ils attendent : avec autant de données, un Higgs à 125 GeV devrait donner environ")} <b className="num">{fmtZ(expected)}</b> ({Math.round(sigTotal)} {T("signal events over the whole range). That figure uses the shape of every bin; the simpler window search below is a little less sensitive.", "événements de signal sur toute la plage). Ce chiffre utilise la forme de chaque intervalle ; la recherche par fenêtre, plus simple, est un peu moins sensible.")}</p>
            <div className="row">
              {!unblinded ? (
                <button className="primary" onClick={() => setUnblinded(true)}>{T("Unblind 110–140 GeV", "Lever l’aveugle sur 110–140 GeV")}</button>
              ) : (
                <>
                  <button onClick={() => setUnblinded(false)}>{T("Blind again", "Remettre l’aveugle")}</button>
                  <button onClick={() => setSeed((s) => s + 1)}>{T("Another pseudo-experiment", "Autre pseudo-expérience")}</button>
                </>
              )}
            </div>
            <p className="small muted" style={{ margin: 0 }}>{T("Each pseudo-experiment draws new random collision counts from the simulation: the result fluctuates, exactly as a real experiment would.", "Chaque pseudo-expérience tire de nouveaux nombres de collisions au hasard à partir de la simulation : le résultat fluctue, exactement comme dans une vraie expérience.")}</p>
          </section>
        </div>
        <aside className="stackv" style={{ position: "sticky", top: 76 }}>
          {!unblinded ? (
            <section className="panel verdict hint">
              <span className="pill evidence">{T("Blind", "Aveugle")}</span>
              <p className="headline">{T("The signal region is hidden.", "La zone du signal est cachée.")}</p>
              <p>{T("Choose how much data to analyse and check what you expect to see. Then unblind — your settings lock, and the data speaks.", "Choisissez la quantité de données à analyser et regardez ce que vous devriez voir. Puis levez l’aveugle : vos réglages se verrouillent et les données parlent.")}</p>
            </section>
          ) : res ? (
            <>
              <VerdictPanel zGlobal={res.zGlobal} pGlobal={res.pGlobal} zLocal={res.zLocal} expert={expert} busy={progress}
                searched={T(`${res.windowsTested} mass windows were tested, across the whole 50–200 GeV range`, `${res.windowsTested} fenêtres de masse ont été testées, sur toute la plage 50–200 GeV`)}
                what={T(`an excess like this one (${labels[res.best.start]}–${labels[res.best.end]} GeV)`, `un excès comme celui-ci (${labels[res.best.start]}–${labels[res.best.end]} GeV)`)}
                details={[[T("Window", "Fenêtre"), `${edges[res.best.start]}–${edges[res.best.end + 1]} GeV`], [T("Observed / expected", "Observé / attendu"), `${Math.round(res.best.observed)} / ${Math.round(res.best.expected)}`], [T("Expected in advance (Asimov method)", "Attendu à l’avance (méthode Asimov)"), `${expected.toFixed(2)}σ`], [T("Windows tested", "Fenêtres testées"), String(res.windowsTested)], [T("Equivalent independent searches", "Recherches indépendantes équivalentes"), res.trialsFactor.toFixed(1)]]}>
                <p className="small muted" style={{ margin: "10px 0 0" }}>{T("For a 5σ discovery in this channel alone:", "Pour une découverte à 5σ dans ce seul canal :")} {multiplierPhrase(res.needFor5)}. {T("In 2012 ATLAS and CMS reached 5σ by combining several decay channels; this one alone was only seen with evidence-level significance later.", "En 2012, ATLAS et CMS ont atteint 5σ en combinant plusieurs canaux de désintégration ; celui-ci, seul, n’a atteint le niveau d’indication que plus tard.")}</p>
              </VerdictPanel>
              <section className="panel">
                <h3>{T("The look-elsewhere effect, live", "L’effet « regarder ailleurs », en direct")}</h3>
                <ToyHist toys={res.toyMaxZ} observed={res.zLocal} />
                <p className="small muted">{T(`Largest excess found anywhere in ${res.toyMaxZ.length} background-only pseudo-experiments. Your local ${res.zLocal.toFixed(1)}σ becomes ${res.zGlobal.toFixed(1)}σ once you admit you searched the whole mass range.`, `Plus gros excès trouvé n’importe où dans ${res.toyMaxZ.length} pseudo-expériences sans signal. Vos ${fmtZ(res.zLocal)} locaux deviennent ${fmtZ(res.zGlobal)} quand on admet avoir cherché sur toute la plage de masse.`)}</p>
              </section>
            </>
          ) : <section className="panel"><p className="muted">{T("Calculating…", "Calcul en cours…")}</p></section>}
          <section className="panel small">
            <h3>{T("About the data", "À propos des données")}</h3>
            <p>ATLAS Higgs Machine Learning Challenge 2014, CERN Open Data record 328 (doi:10.7483/OPENDATA.ATLAS.ZBP2.M5T8, CC0). {T("Simulated 8 TeV events weighted to the 2012 luminosity — not real collisions.", "Événements simulés à 8 TeV, pondérés à la luminosité de 2012 : pas de vraies collisions.")}</p>
            <p>{T("Selection: a gradient-boosted classifier (LightGBM) trained on the official training split", "Sélection : un classifieur à gradient boosting (LightGBM) entraîné sur la partie officielle d’entraînement")} <b>{T("without any mass variable", "sans aucune variable de masse")}</b>{T(", so it cannot carve an artificial bump; events above its 85th percentile, on the evaluation split. Mass: DER_mass_MMC.", ", pour qu’il ne puisse pas creuser une bosse artificielle ; événements au-dessus de son 85e centile, sur la partie d’évaluation. Masse : DER_mass_MMC.")}</p>
            <p className="muted">{T("ATLAS and CMS data are used under their open-data licence; Unblind is not affiliated with CERN or the ATLAS collaboration.", "Les données ATLAS sont utilisées selon leur licence de données ouvertes ; Unblind n’est lié ni au CERN ni à la collaboration ATLAS.")}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
