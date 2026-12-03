import { lang } from "../lib/i18n";

export default function Method() {
  return lang === "fr" ? <MethodFr /> : <MethodEn />;
}

function MethodEn() {
  return (
    <div className="wrap prose">
      <h1>The method, in plain words and in full</h1>
      <p className="lede">Unblind applies, to everyday numbers, the statistical protocol that particle physicists use before claiming a discovery. Everything runs in your browser; here is exactly what it does and what it assumes.</p>

      <h2>Sigma: one scale for “how surprising”</h2>
      <p>A result’s significance is the probability that pure chance produces something at least as extreme, written as a number of standard deviations (σ) of a normal distribution. 2σ ≈ 1 in 44 (one-sided), 3σ ≈ 1 in 740, 5σ ≈ 1 in 3.5 million. Particle physics calls 3σ <i>evidence</i> and 5σ a <i>discovery</i>.</p>

      <h2>Local versus global: the look-elsewhere effect</h2>
      <p>If you test one pre-chosen day, a 3σ bump is rare. If you scan 120 days and every stretch of 1 to 14 days, some stretch will look like 3σ almost every time. The <b>local</b> significance describes the best stretch on its own; the <b>global</b> significance accounts for everywhere you looked. Unblind reports the global one as the verdict.</p>
      <p>How it is computed: the background-only hypothesis is simulated hundreds to thousands of times (“random histories” or pseudo-experiments). On each, the whole analysis is redone — including re-fitting the normal level — and the largest bump is recorded. The global p-value is the fraction of histories whose largest bump beats yours. When yours is beyond every simulated history, Unblind extrapolates with an effective number of independent trials estimated from the same simulations, p<sub>global</sub> ≈ 1 − (1 − p<sub>local</sub>)<sup>N<sub>eff</sub></sup>.</p>

      <h2>The test inside each window</h2>
      <p>For counts (orders, errors, collisions) Unblind uses the Poisson likelihood-ratio significance Z = √(2[n ln(n/b) + b − n]) for n observed over b expected. When the normal level itself is uncertain by σ<sub>b</sub>, it uses the profile-likelihood formula of Cowan et al., which can only lower the significance. For other numbers (revenue, sleep hours, pace), or for counts more variable than Poisson, it uses a Gaussian model whose noise level is measured robustly (median absolute deviation) from your data.</p>

      <h2>The normal level</h2>
      <p>By default: a constant level, a linear trend if there are 20 points or more, and a weekly (or 24-hour) rhythm when the data look daily (or hourly), fitted by iteratively re-weighted least squares with Huber weights so that a bump does not pull the baseline up. You can instead provide your own expected values — a forecast, last year, or, in physics, a simulation.</p>

      <h2>Blind mode</h2>
      <p>You choose the region you care about before seeing it. Unblind fits the normal level and measures the noise only on the visible data, then locks your settings with a fingerprint and a timestamp before revealing the hidden points. Because the region was fixed in advance, only windows inside it are tested: fewer places to look, fairer and stronger conclusions.</p>

      <h2>Comparing A and B on many measures</h2>
      <p>Each measure is tested on its own (two-proportion z-test, or the McNemar test when the same items were scored by both A and B, as in AI evaluations). Holm’s correction then adjusts every measure for the number compared, and the verdict uses the Šidák-corrected significance of the strongest measure.</p>

      <h2>Is it calibrated?</h2>
      <p>Yes, and it is tested. On hundreds of simulated datasets with no real effect (physics-like counts, daily counts with a weekly rhythm, a continuous metric with momentum), the “5 %” alarm fires on 3–4 % of them and the 3σ alarm almost never: the global p-value is honest, slightly conservative. The study is part of the code (<code>npm run validate</code>).</p>

      <h2>What Unblind does not know</h2>
      <ul>
        <li>Day-to-day persistence (“momentum”) makes bumps more common. For continuous metrics Unblind measures it (lag-1 autocorrelation) and uses AR(1) noise in both the test and the random histories. For counts it assumes independence; over-dispersed counts are switched to the continuous model.</li>
        <li>The Before / after test treats measurements as independent.</li>
        <li>“How much more data” assumes the effect is as large as observed. Observed winners tend to be overestimates (the winner’s curse), so treat it as a lower bound.</li>
        <li>The 5σ bar is a physics convention for extraordinary claims. For everyday decisions, 2σ or 3σ global is often enough — what matters is to use the global number.</li>
        <li>Statistics say whether something is unlikely under chance, not <i>why</i> it happened. A real bump can have a boring cause (a tracking bug, a holiday).</li>
        <li>“How many things did you check” only works if you answer honestly.</li>
        <li>Unblind is a decision aid, not medical, financial or legal advice.</li>
      </ul>

      <h2>References</h2>
      <ul className="cite">
        <li>G. Cowan, K. Cranmer, E. Gross, O. Vitells, Asymptotic formulae for likelihood-based tests of new physics, EPJC 71 (2011) 1554, arXiv:1007.1727.</li>
        <li>G. Cowan, Discovery sensitivity for a counting experiment with background uncertainty (2012).</li>
        <li>E. Gross, O. Vitells, Trial factors for the look elsewhere effect in high energy physics, EPJC 70 (2010) 525, arXiv:1005.1891.</li>
        <li>G. Choudalakis, On hypothesis testing, trials factor, hypertests and the BumpHunter, arXiv:1101.0390.</li>
        <li>J. R. Klein, A. Roodman, Blind analysis in nuclear and particle physics, Ann. Rev. Nucl. Part. Sci. 55 (2005) 141.</li>
        <li>ATLAS Collaboration, Observation of a new particle in the search for the Standard Model Higgs boson, PLB 716 (2012) 1, arXiv:1207.7214.</li>
        <li>ATLAS Higgs Machine Learning Challenge 2014 dataset, CERN Open Data record 328, doi:10.7483/OPENDATA.ATLAS.ZBP2.M5T8.</li>
      </ul>
      <p className="small muted">Unblind is an independent project. It is not affiliated with or endorsed by CERN or the ATLAS collaboration.</p>
    </div>
  );
}

function MethodFr() {
  return (
    <div className="wrap prose">
      <h1>La méthode, en mots simples et en détail</h1>
      <p className="lede">Unblind applique à vos chiffres de tous les jours le protocole statistique qu’utilisent les physiciens des particules avant d’annoncer une découverte. Tout tourne dans votre navigateur ; voici exactement ce qu’il fait et ce qu’il suppose.</p>

      <h2>Le sigma : une seule échelle pour « à quel point c’est surprenant »</h2>
      <p>La significance d’un résultat, c’est la probabilité que le hasard seul produise quelque chose d’au moins aussi extrême, exprimée en nombre d’écarts-types (σ) d’une loi normale. 2σ ≈ 1 fois sur 44 (unilatéral), 3σ ≈ 1 fois sur 740, 5σ ≈ 1 fois sur 3,5 millions. En physique des particules, 3σ est une <i>indication</i> (evidence) et 5σ une <i>découverte</i>.</p>

      <h2>Local ou global : l’effet « regarder ailleurs »</h2>
      <p>Si vous testez un seul jour choisi à l’avance, une bosse à 3σ est rare. Si vous parcourez 120 jours et toutes les périodes de 1 à 14 jours, l’une d’elles aura presque toujours l’air d’être à 3σ. La significance <b>locale</b> décrit la meilleure période prise isolément ; la significance <b>globale</b> tient compte de tous les endroits regardés. Le verdict d’Unblind est la globale.</p>
      <p>Comment elle est calculée : l’hypothèse « bruit seul » est simulée des centaines à des milliers de fois (« histoires aléatoires » ou pseudo-expériences). Sur chacune, toute l’analyse est refaite, y compris l’ajustement du niveau normal, et la plus grosse bosse est notée. La p-value globale est la fraction d’histoires dont la plus grosse bosse dépasse la vôtre. Quand la vôtre dépasse toutes les histoires simulées, Unblind extrapole avec un nombre effectif d’essais indépendants estimé sur ces mêmes simulations : p<sub>globale</sub> ≈ 1 − (1 − p<sub>locale</sub>)<sup>N<sub>eff</sub></sup>.</p>

      <h2>Le test dans chaque fenêtre</h2>
      <p>Pour des comptages (commandes, erreurs, collisions), Unblind utilise la significance du rapport de vraisemblance de Poisson Z = √(2[n ln(n/b) + b − n]) pour n observés et b attendus. Quand le niveau normal est lui-même incertain de σ<sub>b</sub>, il utilise la formule de vraisemblance profilée de Cowan et al., qui ne peut que diminuer la significance. Pour les autres grandeurs (chiffre d’affaires, heures de sommeil, allure), ou pour des comptages plus variables que Poisson, il utilise un modèle gaussien dont le niveau de bruit est mesuré de façon robuste (écart absolu médian) sur vos données.</p>

      <h2>Le niveau normal</h2>
      <p>Par défaut : un niveau constant, une tendance linéaire à partir de 20 points, et un rythme hebdomadaire (ou de 24 h) quand les données semblent journalières (ou horaires), ajustés par moindres carrés repondérés avec des poids de Huber pour qu’une bosse ne tire pas le niveau vers le haut. Vous pouvez aussi fournir vos propres valeurs attendues : une prévision, l’année dernière ou, en physique, une simulation.</p>

      <h2>Le mode aveugle</h2>
      <p>Vous choisissez la zone qui vous intéresse avant de la voir. Unblind ajuste le niveau normal et mesure le bruit uniquement sur les données visibles, puis verrouille vos réglages avec une empreinte et un horodatage avant de révéler les points cachés. Comme la zone a été fixée à l’avance, seules les fenêtres qui s’y trouvent sont testées : moins d’endroits regardés, des conclusions plus justes et plus fortes.</p>

      <h2>Comparer A et B sur plusieurs mesures</h2>
      <p>Chaque mesure est testée séparément (test z à deux proportions, ou test de McNemar quand les mêmes éléments ont été notés par A et par B, comme dans les évaluations d’IA). La correction de Holm ajuste ensuite chaque mesure selon le nombre de comparaisons, et le verdict utilise la significance de la mesure la plus forte corrigée par Šidák.</p>

      <h2>Est-ce bien calibré ?</h2>
      <p>Oui, et c’est testé. Sur des centaines de jeux de données simulés sans aucun effet réel (comptages façon physique, comptages journaliers avec rythme hebdomadaire, mesure continue avec inertie), l’alarme « 5 % » se déclenche sur 3 à 4 % d’entre eux et l’alarme 3σ presque jamais : la p-value globale est honnête, légèrement prudente. L’étude fait partie du code (<code>npm run validate</code>).</p>

      <h2>Ce qu’Unblind ne sait pas</h2>
      <ul>
        <li>La persistance d’un jour à l’autre (« inertie ») rend les bosses plus fréquentes. Pour les mesures continues, Unblind la mesure (autocorrélation à un pas) et utilise un bruit AR(1) dans le test comme dans les histoires aléatoires. Pour les comptages, il suppose l’indépendance ; les comptages surdispersés basculent sur le modèle continu.</li>
        <li>Le test Avant / après suppose des mesures indépendantes.</li>
        <li>« Combien de données en plus » suppose que l’effet est aussi grand qu’observé. Les gagnants observés sont souvent surestimés (la malédiction du vainqueur) : prenez-le comme un minimum.</li>
        <li>La barre des 5σ est une convention de physique pour les affirmations extraordinaires. Pour les décisions courantes, 2σ ou 3σ global suffit souvent : l’important est d’utiliser le chiffre global.</li>
        <li>Les statistiques disent si quelque chose est improbable par hasard, pas <i>pourquoi</i> c’est arrivé. Une vraie bosse peut avoir une cause banale (un bug de suivi, un jour férié).</li>
        <li>« Combien de choses avez-vous regardées » ne marche que si vous répondez honnêtement.</li>
        <li>Unblind est une aide à la décision, pas un avis médical, financier ou juridique.</li>
      </ul>

      <h2>Références</h2>
      <ul className="cite">
        <li>G. Cowan, K. Cranmer, E. Gross, O. Vitells, Asymptotic formulae for likelihood-based tests of new physics, EPJC 71 (2011) 1554, arXiv:1007.1727.</li>
        <li>G. Cowan, Discovery sensitivity for a counting experiment with background uncertainty (2012).</li>
        <li>E. Gross, O. Vitells, Trial factors for the look elsewhere effect in high energy physics, EPJC 70 (2010) 525, arXiv:1005.1891.</li>
        <li>G. Choudalakis, On hypothesis testing, trials factor, hypertests and the BumpHunter, arXiv:1101.0390.</li>
        <li>J. R. Klein, A. Roodman, Blind analysis in nuclear and particle physics, Ann. Rev. Nucl. Part. Sci. 55 (2005) 141.</li>
        <li>ATLAS Collaboration, Observation of a new particle in the search for the Standard Model Higgs boson, PLB 716 (2012) 1, arXiv:1207.7214.</li>
        <li>ATLAS Higgs Machine Learning Challenge 2014 dataset, CERN Open Data record 328, doi:10.7483/OPENDATA.ATLAS.ZBP2.M5T8.</li>
      </ul>
      <p className="small muted">Unblind est un projet indépendant, sans lien avec le CERN ni la collaboration ATLAS, et non approuvé par eux.</p>
    </div>
  );
}
