# Validation: false-alarm rate under the null hypothesis

For each scenario, 300 datasets were generated with **no real effect**. Each was analysed exactly as in the app (scan + 300 pseudo-experiments, baseline refitted on each). A calibrated method raises a "5 %" alarm on about 5 % of them.

| Scenario | p < 0.32 (≈1σ) | p < 0.05 | p < 0.01 | p < 0.00135 (3σ) |
| --- | ---: | ---: | ---: | ---: |
| Poisson counts, known background (physics-like), 60 bins | 35.3 % | 3.3 % | 0.7 % | 0.3 % |
| Daily counts with weekly rhythm, fitted baseline, 84 days | 26.7 % | 4.3 % | 1.0 % | 0.0 % |
| Continuous metric with momentum (AR(1), rho = 0.5), 120 days | 31.3 % | 3.0 % | 2.0 % | 0.0 % |

Expected for a perfectly calibrated method: 31.7 %, 5 %, 1 %, 0.13 %. With 300 datasets, the statistical uncertainty on 5 % is about ±1.3 points.
