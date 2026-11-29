# FirstRun Experiment Log & Integrity Disclosure

## Experiment 2: StreamFlix Showcase (`exp_0c4fbf46` · Flagsmith Experiment `#2969`)

### 1. Experiment Configuration
- **Target:** `StreamFlix (Netflix-Style)` (`https://streamflix.example.test/`)
- **Feature Flag:** `firstrun_exp_0c4fbf46` (Multivariate: `control`, `variant_b`, `variant_c`)
- **Primary Metric:** `first_request_success` (`occurrence` — primary CTA click/conversion)
- **Guardrail Metric:** `max_scroll_pct` (`mean` — maximum scroll depth `%` before exit)
- **Variants:**
  - **Variant A (Control):** Original StreamFlix hero (`"Unlimited movies, shows, and more"`, `"Get Started >"`)
  - **Variant B (`prefilled`):** Focused clarity copy (`"Unlimited movies, shows & more"`, `"Start Watching Now"`)
  - **Variant C (`variant_c`):** Urgency sticky banner (`"Limited Time: ₹149 for 30 days"` + `"Grab Offer"`), updated CTA (`"Claim ₹149 Trial"`), and `#faq-section` removed

### 2. Traffic Type & Integrity Disclosure
Because Flagsmith requires at least **50 participants per variant** before returning 95% credible intervals, we ran **175 labeled synthetic identities** (`synthetic_streamflix_2969_001`–`175`) via [scripts/simulate-streamflix-demo.mjs](../scripts/simulate-streamflix-demo.mjs), alongside live browser studio visits.

- **What this proves:** Automatic multivariate Flagsmith flag creation, live SDK bucketing across 3 arms, `$flag_exposure` + `first_request_success` + `max_scroll_pct` ingestion, bounded `Observed CTR <= 100%`, and direct rendering of Flagsmith's `/results/` Bayesian credible intervals.
- **What remains unmeasured:** Real-world external user conversion lift (the simulated showcase cohort validates the full Flagsmith experimentation pipeline, not live production demand).

### 3. Recorded Flagsmith Results (`29 Nov 2026, 14:39 UTC` / `20:09 IST`)
- **Flagsmith Visitors (`N = 179`):** `66` Control, `53` Variant B, `60` Variant C

| Variant | Exposures | Conversion Rate (`first_request_success`) | Lift vs. Control | 95% Credible Interval | Chance to Win | Scroll Mean (`max_scroll_pct`) |
|---|---:|---:|---:|---:|---:|---:|
| **Variant A (Control)** | 66 | 30.3% (20) | Baseline | Baseline | Baseline | 63.79% |
| **Variant B** | 53 | 47.17% (25) | +55.7% | [-17.1%, +128.5%] | 93.3% | 68.04% (+6.7%) |
| **Variant C** | 60 | 46.67% (28) | +54.0% | [-16.6%, +124.6%] | 93.3% | 57.10% (-10.5%) |

- **Interpretation:** Variant B leads slightly in both conversion rate (`47.17%`) and guardrail scroll depth (`68.04%`), while Variant C shows a lower scroll mean (`57.10%`) due to removing `#faq-section`. Because both 95% credible intervals still cross `0%`, FirstRun surfaces them accurately as needing additional real traffic before a full rollout decision.

---

## Experiment 1 (Historical Stage 1–3 Validation): Onboarding API Builder (`trial_4`)

### 1. Pre-Committed Experiment Configuration
- **Feature Flag:** `first_run_experience` (Multivariate: `control` = `""`, `Variant_1` = `"prefilled"`)
- **Primary Metric:** `first_request_success` (Occurrence metric, triggered once per identity after server-confirmed `200 OK` from `POST /api/demo-request`)
- **Allocation:** 100% enrolled, 50/50 random split per visitor ID
- **Hypothesis:** A pre-filled, runnable API request builder (`prefilled`) will increase the proportion of new visitors completing their first successful API call within 5 minutes compared with a blank request builder.

### 2. Traffic Type & Simulation Parameters
- **Script:** `npm run simulate` (`scripts/simulate-traffic.js`)
- **PRNG Algorithm:** Mulberry32 (`seed: 20261126`)
- **Sample Size:** `200` synthetic visitors (`syn_20261126_001`–`200`; assumed conversion probabilities `0.45` Control vs. `0.78` `prefilled`)

### 3. Recorded Results (Flagsmith Dashboard — `trial_4`, `26 Nov 2026, 10:50 UTC`)
- **Users Enrolled:** `200` (`48.5%` Control vs. `81.6%` Variant 1)

| Variant | Exposures | Occurrence Rate | Relative Lift vs. Control | 95% Credible Interval | Win Probability (Flagsmith) |
|---|---:|---:|---:|---:|---:|
| Control (`""`) | 97 | 48.5% | Baseline | Baseline | < 1% |
| Variant 1 (`prefilled`) | 103 | 81.6% | +68.3% | [20.2%, 106.4%] | > 99% |

![Flagsmith trial_4 experiment results](./assets/trial_4_results.png)

- **Decision:** Pipeline validation passed end-to-end (`> 99%` on synthetic data); Control remained default for external claims while evolving the product into **FirstRun Studio**.
