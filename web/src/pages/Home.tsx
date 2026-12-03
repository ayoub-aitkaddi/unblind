import { useMemo } from "react";
import { SeriesChart, SigmaDial } from "../components/Charts";
import { EventDisplay } from "../components/EventDisplay";
import { seriesSamples } from "../lib/samples";
import { parseNumber, parseTable } from "../lib/parse";
import { useScan } from "../lib/useScan";
import { fmtZ, plainVerdict } from "../lib/words";
import { T, lang } from "../lib/i18n";

const doorIcons = {
  spike: <svg viewBox="0 0 200 64"><polyline points="0,54 20,50 40,53 60,48 80,51 100,12 120,50 140,52 160,47 180,51 200,49" fill="none" stroke="var(--ink)" strokeWidth="1.6" /><circle cx="100" cy="12" r="5" fill="var(--cobalt)" /></svg>,
  change: <svg viewBox="0 0 200 64"><rect x="30" y="32" width="50" height="28" fill="var(--slate)" opacity=".5" /><rect x="120" y="14" width="50" height="46" fill="var(--cobalt)" /><line x1="0" y1="60" x2="200" y2="60" stroke="var(--ink)" /></svg>,
  compare: <svg viewBox="0 0 200 64">{[12, 26, 40, 54].map((y, i) => <g key={y}><line x1={60 + i * 8} x2={120 + i * 10} y1={y} y2={y} stroke={i === 1 ? "var(--cobalt)" : "var(--slate)"} strokeWidth="2.5" /><circle cx={90 + i * 9} cy={y} r="4" fill="var(--bg)" stroke={i === 1 ? "var(--cobalt)" : "var(--ink)"} strokeWidth="1.6" /></g>)}<line x1="100" x2="100" y1="2" y2="62" stroke="var(--muted)" strokeDasharray="3 3" /></svg>,
  higgs: <svg viewBox="0 0 200 64"><rect x="96" y="2" width="30" height="60" fill="var(--amber-soft)" /><path d="M0,10 C40,22 70,36 90,40 C100,42 104,24 110,24 C116,24 118,44 130,46 C160,52 180,54 200,56" fill="none" stroke="var(--ink)" strokeWidth="1.6" /></svg>,
};

export default function Home() {
  const sample = seriesSamples[1];
  const t = useMemo(() => parseTable(sample.csv), [sample]);
  const y = useMemo(() => t.rows.map((r) => parseNumber(r[1])), [t]);
  const cfg = useMemo(() => ({ y, baseline: { period: 7, trend: true, log: false }, noise: "auto" as const, minWidth: 1, maxWidth: 14, syst: 0, twoSided: false, toys: 600, seed: 1 }), [y]);
  const { result } = useScan(cfg);
  const v = result ? plainVerdict(result.zGlobal, result.pGlobal, result.zLocal) : null;

  const doors: [keyof typeof doorIcons, string, string][] = [
    ["spike", T("A spike in my numbers", "Un pic dans mes chiffres"), T("Sales, views, sign-ups, errors, bills — any numbers over time.", "Ventes, vues, inscriptions, erreurs, factures : tout chiffre qui évolue dans le temps.")],
    ["change", T("Did it really change?", "Ça a vraiment changé ?"), T("Before and after a new habit, price, photo, plan or treatment.", "Avant et après une nouvelle habitude, un prix, une photo, un programme.")],
    ["compare", T("Is B better than A?", "B est-il meilleur que A ?"), T("A/B tests, two AI models on benchmarks, two ads or suppliers.", "Tests A/B, deux modèles d’IA sur des benchmarks, deux pubs ou fournisseurs.")],
    ["higgs", T("Rediscover the Higgs", "Redécouvrir le Higgs"), T("The same method on ATLAS open data. Hide the signal, set up, reveal.", "La même méthode sur les données ouvertes d’ATLAS. Cacher le signal, préparer, dévoiler.")],
  ];

  return (
    <>
      <section className="deep hero-deep">
        <EventDisplay />
        <div className="inner">
          <p className="eyebrow" style={{ color: "#a3a9b8" }}>{T("The statistics of the Large Hadron Collider, for your numbers", "Les statistiques du Grand collisionneur de hadrons, pour vos chiffres")}</p>
          <h1>{T("Real, or just luck?", "Vrai, ou coup de chance ?")}</h1>
          <p className="lede">{T("Your sales jumped. Your views spiked. The new version scored higher. Before you celebrate — or panic — check whether chance alone could have done it, the way physicists checked the Higgs boson.", "Vos ventes ont bondi. Vos vues ont explosé. La nouvelle version a mieux scoré. Avant de fêter ça, ou de paniquer, vérifiez si le hasard seul aurait pu le faire, comme les physiciens l’ont vérifié pour le boson de Higgs.")}</p>
          <div className="row">
            <a className="go accent" href="#spike"><i>→</i>{T("Check my numbers", "Vérifier mes chiffres")}</a>
            <a className="go" href="#higgs" style={{ color: "#f1f0ea" }}><i style={{ background: "#f1f0ea", color: "var(--deep)" }}>→</i>{T("Rediscover the Higgs", "Redécouvrir le Higgs")}</a>
          </div>
        </div>
        <p className="caption">{T("A collision generated live in your browser. Bright tracks: a candidate.", "Une collision générée en direct dans votre navigateur. Traces vives : un candidat.")}</p>
      </section>

      <section className="band">
        <div className="wrap split">
          <div>
            <p className="eyebrow">{T("A worked example", "Un exemple concret")}</p>
            <h2>{T("The best day of the season was luck.", "Le meilleur jour de la saison, c’était de la chance.")}</h2>
            <p className="lede">{T("A creator sees one day far above the rest and wonders what they did right. Looked at alone, it is striking. But with 90 days to choose from, one of them was bound to stand out.", "Un créateur voit un jour bien au-dessus des autres et se demande ce qu’il a fait de bien. Pris isolément, c’est frappant. Mais sur 90 jours, il fallait bien qu’un jour sorte du lot.")}</p>
            <p className="muted small">{T("Free, nothing to install, no account. Your data never leave your device.", "Gratuit, rien à installer, pas de compte. Vos données ne quittent jamais votre appareil.")}</p>
          </div>
          <div className="panel" aria-label={T("Live example", "Exemple en direct")}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b style={{ font: "400 21px var(--title)" }}>{T("A creator’s daily views", "Les vues quotidiennes d’un créateur")}</b>
              <span className="small muted">{T("synthetic example", "exemple fictif")}</span>
            </div>
            <SeriesChart y={y} b={result?.background} labels={t.rows.map((r) => r[0])} win={result ? { start: result.best.start, end: result.best.end } : null} winLevel={v?.level} height={210} />
            {result && v && (
              <>
                <p style={{ margin: "10px 0 2px", fontWeight: 600 }}>{T(`${shortDate(t.rows[result.best.start][0])} looked like a breakthrough: ${(100 * (result.best.observed / result.best.expected - 1)).toFixed(0)}% above normal.`, `Le ${shortDate(t.rows[result.best.start][0])} ressemblait à une percée : ${(100 * (result.best.observed / result.best.expected - 1)).toFixed(0)} % au-dessus de la normale.`)}</p>
                <p className="small muted" style={{ margin: 0 }}>{T("On its own:", "Isolément :")} {fmtZ(result.zLocal)}. {T(`Once you account for checking all ${y.length} days:`, `En tenant compte des ${y.length} jours examinés :`)} {result.zGlobal < 0.5 ? T("no better than chance", "pas mieux que le hasard") : fmtZ(result.zGlobal)} — {v.headline.toLowerCase()}</p>
                <SigmaDial zGlobal={result.zGlobal} zLocal={result.zLocal} compact />
              </>
            )}
          </div>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <h2>{T("What do you want to check?", "Que voulez-vous vérifier ?")}</h2>
          <hr className="rule" />
          <div className="doors">
            {doors.map(([id, title, text], i) => (
              <a key={id} className="door" href={`#${id}`}>
                <span className="n">0{i + 1}</span>
                {doorIcons[id]}
                <b>{title}</b>
                <span>{text}</span>
                <span className="go"><i>→</i></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="band deep">
        <div className="wrap">
          <p className="eyebrow">{T("From the laboratory", "Venu du laboratoire")}</p>
          <h2>{T("Why physicists don’t trust a bump", "Pourquoi les physiciens se méfient d’une bosse")}</h2>
          <hr className="rule" style={{ borderTopColor: "#f1f0ea" }} />
          <div className="facts">
            <div className="fact"><b>5σ</b>{T("The bar for announcing a discovery at the Large Hadron Collider: about a 1 in 3.5 million chance that background alone fluctuates that much.", "La barre pour annoncer une découverte au Grand collisionneur de hadrons : environ 1 chance sur 3,5 millions que le bruit de fond seul fluctue autant.")}</div>
            <div className="fact"><b>{T("5.9 → 5.1", "5,9 → 5,1")}</b>{T("ATLAS’s Higgs signal in July 2012, in σ, before and after correcting for having searched a wide mass range: the look-elsewhere effect.", "Le signal du Higgs chez ATLAS en juillet 2012, en σ, avant et après correction pour avoir cherché sur une large plage de masse : l’effet « regarder ailleurs ».")}</div>
            <div className="fact"><b>{T("Blind", "Aveugle")}</b>{T("Analyses are designed with the interesting data hidden, so researchers can’t tune their method until they see what they hoped for.", "Les analyses sont conçues données intéressantes cachées, pour que personne ne puisse ajuster sa méthode jusqu’à voir ce qu’il espérait.")}</div>
          </div>
          <p className="small muted" style={{ marginTop: 28 }}>Sources{T(":", " :")} ATLAS, Phys. Lett. B 716 (2012) 1, arXiv:1207.7214 ; Gross & Vitells, EPJC 70 (2010) 525 ; Klein & Roodman, Ann. Rev. Nucl. Part. Sci. 55 (2005) 141.</p>
        </div>
      </section>

      <section className="band">
        <div className="wrap split" style={{ alignItems: "start" }}>
          <div>
            <h2>{T("Stop fooling yourself", "Arrêter de se raconter des histoires")}</h2>
            <hr className="rule" />
            <ul className="uses">
              <li>{T("A creator checks whether a new posting time really grew their views.", "Une créatrice vérifie si son nouvel horaire de publication a vraiment fait grimper ses vues.")}</li>
              <li>{T("A shop owner checks whether last week’s promotion did anything.", "Un commerçant vérifie si la promo de la semaine dernière a servi à quelque chose.")}</li>
              <li>{T("An engineer checks whether errors are rising or it’s a normal Monday.", "Un ingénieur vérifie si les erreurs augmentent ou si c’est un lundi normal.")}</li>
              <li>{T("An AI team checks whether model v2 really beats v1 before announcing it.", "Une équipe IA vérifie si le modèle v2 bat vraiment la v1 avant de l’annoncer.")}</li>
              <li>{T("A teacher shows a class why “a streak” is usually chance.", "Une prof montre à sa classe pourquoi « une série » relève souvent du hasard.")}</li>
            </ul>
          </div>
          <div className="steps">
            <h2>{T("How it works", "Comment ça marche")}</h2>
            <hr className="rule" />
            <p><b>{T("Learn what normal looks like", "Apprendre ce qui est normal")}</b>{T("Unblind fits your usual level, trend and weekly rhythm, without being fooled by outliers.", "Unblind ajuste votre niveau habituel, votre tendance et votre rythme de la semaine, sans se laisser tromper par les valeurs aberrantes.")}</p>
            <p><b>{T("Search everywhere, honestly", "Chercher partout, honnêtement")}</b>{T("It tests every stretch of your data and keeps the most unusual one — then replays your data hundreds of times with pure chance to see how often chance does as well.", "Il teste chaque période de vos données et garde la plus inhabituelle, puis rejoue vos données des centaines de fois au pur hasard pour voir combien de fois le hasard fait aussi bien.")}</p>
            <p><b>{T("Answer in plain words", "Répondre en mots simples")}</b>{T("“Most likely luck” or “Real”, with the odds, and how much more data would settle it.", "« Très probablement de la chance » ou « Réel », avec les probabilités, et combien de données en plus il faudrait pour trancher.")}</p>
            <a className="go" href="#method"><i>→</i>{T("Read the full method", "Lire la méthode complète")}</a>
          </div>
        </div>
      </section>
    </>
  );
}

function shortDate(iso: string): string {
  const d = new Date(iso + "T12:00:00");
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long" });
}
