# FirstRun Experiment Log & Integrity Disclosure

## 1. Pre-Committed Experiment Configuration
- **Feature Flag:** `first_run_experience` (Multivariate: `control` = `""`, `Variant_1` = `"prefilled"`)
- **Primary Metric:** `first_request_success` (Occurrence metric, triggered once per identity after server-confirmed `200 OK` from `POST /api/demo-request`)
- **Allocation:** 100% enrolled, 50/50 random split per visitor ID
- **Hypothesis:** A pre-filled, runnable API request builder (`prefilled`) will increase the proportion of new visitors completing their first successful API call within 5 minutes compared with a blank request builder.

## 2. Traffic Type & Integrity Disclosure
Due to the hackathon time frame, **Stage 3 evidence was generated using labeled synthetic visitors (`syn_<seed>_*`)** rather than external real human users.

- **What this proves:** End-to-end Flagsmith identity resolution, 50/50 bucketing, `$flag_exposure` recording at render, server-confirmed `first_request_success` tracking, event flushing, and Flagsmith's Bayesian analysis engine (`> 99%` win probability once both arms passed the 50-user guardrail).
- **What remains unmeasured:** Actual developer conversion lift in production (synthetic results validate the instrumentation and analytics pipeline, not the real-world product hypothesis).

## 3. Simulation Parameters & Seed
- **Script:** `npm run simulate` (`scripts/simulate-traffic.js`)
- **PRNG Algorithm:** Mulberry32
- **Seed:** `20261126`
- **Sample Size:** `200` synthetic visitors across two non-overlapping batches:
  - Batch 1 (`syn_20261126_001`–`100`): `47` Control, `53` Variant 1 (`prefilled`)
  - Batch 2 (`--offset=100 --users=100`, `syn_20261126_101`–`200`): `50` Control (`33` successes / `66%`), `50` Variant 1 (`39` successes / `78%`)
- **Assumed Conversion Probabilities:**
  - Control (`""`): `0.45` (45%)
  - Variant 1 (`prefilled`): `0.78` (78%)

## 4. Recorded Results (Flagsmith Dashboard — `trial_4`)
- **Snapshot Timestamp:** `26 Nov 2026, 10:50 UTC` (`16:20 IST`)
- **Users Enrolled:** `200` (`48.5%` Control vs. `81.6%` Variant 1)

| Variant | Exposures | Occurrence Rate | Relative Lift vs. Control | 95% Credible Interval | Win Probability (Flagsmith) |
|---|---:|---:|---:|---:|---:|
| Control (`""`) | 97 | 48.5% | Baseline | Baseline | < 1% |
| Variant 1 (`prefilled`) | 103 | 81.6% | +68.3% | [20.2%, 106.4%] | > 99% |

- **Absolute Percentage-Point Difference:** `+33.1 pp` (`81.6% - 48.5%`)
- **Milestone Note:** At `N = 100` (`10:34 UTC`), Control had `47` exposures (`29.8%`) and Variant 1 had `53` (`84.9%`); Flagsmith displayed `Collecting data` until Batch 2 brought both arms above the 50-identity guardrail.

![Flagsmith trial_4 experiment results](./assets/trial_4_results.png)

## 5. Stage 4 Rollout Decision
- **Pipeline Verdict:** Passed end-to-end (`> 99%` Flagsmith win probability on synthetic data).
- **Product Claim Verdict:** **Inconclusive for real-world developer behavior** because traffic was synthetic (`syn_20261126_*`). Keep Control as the default for external product claims until real-user evidence is gathered, and stop/freeze `trial_4` cleanly in the Flagsmith dashboard before submission.
