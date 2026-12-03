# Unblind — real or luck?

**Unblind tells anyone whether a spike, a change or a "winner" in their numbers is real or just chance, using the discovery statistics of particle physics.**

Sales jumped, views spiked, model v2 scored higher on a benchmark. People act on these signals every day, and most of them are noise. Physicists at the LHC faced the same problem when they searched for the Higgs boson, and they built a protocol against fooling themselves:

- a **5σ** threshold for a discovery and 3σ for evidence;
- a correction for the **look-elsewhere effect**: when you scan many places, somewhere looks significant by chance;
- **blind analysis**: the interesting data stay hidden until the method is frozen;
- **systematic uncertainties** on the expected background.

Unblind puts this protocol in a web app that needs no statistics background. Everything runs in the browser, so the data never leave the device. The interface is available in English and French (browser language by default, switch in the header).

**Live demo:** [ayoub-aitkaddi.github.io/unblind](https://ayoub-aitkaddi.github.io/unblind/) · **Calibration:** global p-values verified on 900 null datasets ([docs/validation.md](docs/validation.md))

![Unblind home page: a creator's "breakthrough" day turns out to be within normal noise once the look-elsewhere effect is accounted for](docs/img/home.jpg)

## What it does

| Page | Question | Method |
| --- | --- | --- |
| **Spike** | "Is that bump in my daily numbers real?" | Robust baseline (trend + weekly or daily rhythm, Huber IRLS). Sliding-window excess search. Global significance from pseudo-experiments, with the baseline **refitted on every pseudo-experiment**. Optional blind mode. |
| **Before / after** | "Did my new habit / price / photos change anything?" | Welch test, or an exact binomial test on counts over periods. The user declares how many things they checked (Šidák correction). |
| **A vs B** | "Is B really better, on any of my metrics?" | Two-proportion z-tests, or a **McNemar paired test** for AI evaluations (same items scored by both models). Holm and Šidák corrections across metrics. |
| **Higgs lab** | "Can I rediscover the Higgs?" | The same bump hunt on ATLAS open data (H→ττ), with a blinded 110–140 GeV signal region and a luminosity scan. |

Each result comes with:
- a plain-language verdict ("Most likely luck", "Probably real, not proven yet", …);
- a **sigma dial** showing the local significance (before the look-elsewhere correction) and the global one (after);
- the distribution of the largest bump found in random histories;
- how much more data would be needed to reach 3σ or 5σ;
- a copyable report note and a shareable image card.

## Statistics

- **Window test (counts):** observed Poisson likelihood-ratio significance Z = √(2[n ln(n/b) + b − n]). With an uncertainty σ_b on the background, the profile-likelihood formula of Cowan *et al.* is used.
- **Window test (other data, or over-dispersed counts):** Gaussian model whose noise level is estimated by the median absolute deviation. Day-to-day persistence is measured (lag-1 autocorrelation of residuals). When present, the window variance and the pseudo-experiments use AR(1) noise.
- **Global p-value:** fraction of background-only pseudo-experiments whose maximum statistic exceeds the observed one. When the observed value lies beyond all pseudo-experiments, the p-value is extrapolated with an effective trials factor, p_global ≈ 1 − (1 − p_local)^N_eff. N_eff is estimated from the same pseudo-experiments.
- **Blind mode:** the baseline and noise are measured on the visible data only. The settings are fingerprinted and timestamped, then only the pre-registered region is scanned. This means fewer trials and a fairer test.

The engine (`web/src/stats/`) is dependency-free TypeScript, with unit tests against reference values (`npm test`).

### Validation

`npm run validate` generates 300 datasets with no real effect for each of three scenarios and runs the full analysis on each:
- physics-like counts over a known background;
- daily counts with a weekly rhythm and a fitted baseline;
- a continuous metric with AR(1) momentum.

The "5 %" alarm fires on 3.0–4.3 % of the null datasets, and the 3σ alarm on 0–0.3 %. The global p-value is therefore calibrated, and slightly conservative. Full table: [docs/validation.md](docs/validation.md).

### Assumptions and limitations

- Counts are modelled as Poisson around the baseline. Over-dispersed counts (variance > 1.5 × mean) switch to the Gaussian model, which is approximate for very small counts. A negative-binomial model would be the next step.
- The Before / after page assumes independent measurements.
- The data multiplier needed to reach 3σ or 5σ assumes the true effect equals the observed one. Because of the winner's curse, it is a lower bound.
- For p-values beyond all pseudo-experiments, the effective-trials extrapolation is an approximation. The Gross–Vitells upcrossing method would be more principled, and more pseudo-experiments give a direct estimate.
- Higgs lab: removing mass variables from the classifier inputs reduces, but does not by itself rule out, sculpting of the background mass shape, because other kinematic variables correlate with mass. The background template is taken from simulation after the same selection, so a sculpted shape is predicted rather than mistaken for a signal. A before/after shape comparison is planned. The pseudo-data ignore the statistical uncertainty of the weighted simulation.

### References
- G. Cowan, K. Cranmer, E. Gross, O. Vitells, *EPJC* 71 (2011) 1554, [arXiv:1007.1727](https://arxiv.org/abs/1007.1727)
- E. Gross, O. Vitells, *EPJC* 70 (2010) 525, [arXiv:1005.1891](https://arxiv.org/abs/1005.1891)
- G. Choudalakis, BumpHunter, [arXiv:1101.0390](https://arxiv.org/abs/1101.0390)
- J. R. Klein, A. Roodman, Blind analysis, *Ann. Rev. Nucl. Part. Sci.* 55 (2005) 141
- ATLAS Collaboration, *PLB* 716 (2012) 1, [arXiv:1207.7214](https://arxiv.org/abs/1207.7214)

## Physics demo data

The Higgs lab uses the **ATLAS Higgs Machine Learning Challenge 2014** dataset ([CERN Open Data record 328](https://opendata.cern.ch/record/328), doi:10.7483/OPENDATA.ATLAS.ZBP2.M5T8, CC0). It contains simulated 8 TeV events, not real collisions.

`tools/build_higgs_demo.py` builds the binned spectrum shipped with the app (`web/src/data/higgs.json`):
1. Train LightGBM on the official training split **without any mass variable**, so the selection cannot sculpt a bump into the background.
2. Keep the events above its 85th score percentile on the evaluation split.
3. Histogram `DER_mass_MMC` in 5 GeV bins for signal and background, weighted to the 2012 luminosity.

Pseudo-data are Poisson draws from signal + background. With the 2012 luminosity, the expected significance in this single channel is about 3.6σ (full shape). The window search with the look-elsewhere correction typically gives a 2–3σ hint. This matches physics history: H→ττ alone was not a 2012 discovery.

The other examples in the app are synthetic and labelled as such.

## Run it

```bash
cd web
npm install
npm run dev      # http://localhost:5173
npm test         # statistics unit tests
npm run build    # static site in web/dist (works from any folder: GitHub Pages, any static host)
```

It is an installable web app (manifest + offline service worker): on a phone, "Add to Home Screen". A native store release can wrap the same build with Capacitor.

## Project structure

```
web/src/stats/      statistics engine (significance, baseline, bump hunt, comparisons) + tests
web/src/lib/        parsing, example data, plain-language wording, Web Worker runner
web/src/components/ charts (series, sigma dial, pseudo-experiment histogram), verdict, data input
web/src/pages/      Home, Spike, Before/after, A vs B, Higgs lab, Method
tools/              Higgs spectrum builder (Python), icon generator
docs/               concept and research notes (French)
```

## Security and privacy

- Everything runs in the browser; no data is sent anywhere. Fonts are self-hosted, so a visit makes no request to any third party.
- The production build ships a Content-Security-Policy that only allows resources from the site itself, and `no-referrer`.
- Files above 5 MB are refused before parsing, so a huge file cannot freeze the tab. User text is only rendered through React (no raw HTML).
- The offline service worker caches only successful same-origin responses and removes old caches.
- CI runs lint, `npm audit` and the tests; GitHub Actions are pinned to commit SHAs with read-only permissions, and Dependabot proposes updates weekly.

## Design

The visual identity, "Deep field", is built around the detector event display: the home page draws a new simulated collision every few seconds instead of using stock imagery. Newsreader (serif) for titles, Hanken Grotesk for text; deep-field navy, paper, vermilion for a signal that is real and gold for evidence. The Higgs lab runs in the night palette.

## Disclaimer

Unblind is an independent project. It is not affiliated with or endorsed by CERN or the ATLAS collaboration. Unblind is a decision aid, not medical, financial or legal advice.

## Licence

MIT. See `LICENSE`.
