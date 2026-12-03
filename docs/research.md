# Notes de recherche (2026-12-03)

## Méthodes retenues
- **Significance observée, comptage, fond b connu** : Z = √(2[n·ln(n/b) + b − n]) si n > b, sinon 0. Cowan, Cranmer, Gross & Vitells, EPJC 71 (2011) 1554, arXiv:1007.1727.
- **Significance attendue (Asimov)** : Z_A = √(2[(s+b)ln(1+s/b) − s]).
- **Avec incertitude σ_b sur le fond** (Cowan, « Discovery sensitivity for a counting experiment with background uncertainty », éq. 20) :
  Z_A = √(2[(s+b)ln((s+b)(b+σ²)/(b²+(s+b)σ²)) − (b²/σ²)ln(1+σ²s/(b(b+σ²)))]).
- **Look-elsewhere** : Gross & Vitells, EPJC 70 (2010) 525, arXiv:1005.1891. On estime la p-value globale par pseudo-expériences (max de la statistique sur tout le scan). Pour les très petites p-values, on extrapole avec un nombre effectif d’essais : p_global ≈ 1 − (1 − p_local)^N_eff.
- **BumpHunter** : Choudalakis 2011, arXiv:1101.0390. On fait glisser des fenêtres de largeur variable et on prend t = max de la significance. La p-value globale vient des toys. Si le fond est ajusté sur les données, il faut le **réajuster sur chaque toy**.
- **Analyse en aveugle** : Klein & Roodman, Annu. Rev. Nucl. Part. Sci. 55 (2005) 141.
- **Données de démo** : ATLAS Higgs ML Challenge 2014, CERN Open Data record 328, DOI 10.7483/OPENDATA.ATLAS.ZBP2.M5T8, licence CC0.

## Marché
- **Tests A/B** : Optimizely (FDR, tests séquentiels), GrowthBook (Holm/BH, gratuit jusqu’à 3 utilisateurs), Statsig (racheté par OpenAI, 2025), Eppo (racheté par Datadog, 2025).
- **Anomalies** : Anodot (racheté par Glassbox, 2025), Sisu (absorbé par Snowflake).
- **Différenciateur** : aucun de ces outils n’affiche une significance **globale** corrigée du look-elsewhere sur un scan temporel, avec des systématiques explicites et un protocole en aveugle auditable.
- **Nom CERN** : le logo est protégé, pas de « by CERN » ni « CERN-approved ». Formulation sûre : « méthodes publiées par les physiciens du LHC », avec citations. Voie légitime pour aller plus loin : le CERN Knowledge Transfer (kt.cern).
- **Prix (hypothèses)** :
  - gratuit, 100 % dans le navigateur ;
  - Pro à environ 19–29 €/mois ;
  - Team ou agence à environ 99–199 €/mois ;
  - éducation gratuite.

## Faits citables
- **4 juillet 2012** : ATLAS et CMS annoncent la découverte à 5σ.
- **5σ** correspond à environ 1 chance sur 3,5 millions (p ≈ 2,9×10⁻⁷).
- **ATLAS** : 5,9σ local → environ 5,1σ global (arXiv:1207.7214).
- **CMS** : 5,0σ local → 4,6σ global (arXiv:1207.7235).
