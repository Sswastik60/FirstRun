# FirstRun — 90-Second Demo Script (Toggle Wars Track 01)

Keep the recording crisp (**90 seconds total**), showing the working product and real Flagsmith dashboard rather than slides.

## Pre-Recording Checklist
- Local Flagsmith running at `http://localhost:8000` (keep `trial_4` tab open on the Results view).
- App running via `npm run dev` at `http://localhost:5173`.
- Verify `http://localhost:5173` loads cleanly and click **New Fresh Visitor** before recording until you have a clean first identity ready.

---

## Script & Screen Cues

### `0:00 – 0:15` · The Problem (App Landing Screen)
> *"Developer tools lose momentum when the very first API call is hard. FirstRun uses Flagsmith Experimentation to test a simple onboarding question: does a pre-filled, runnable API example get more developers to their first successful call than an empty setup screen?"*

### `0:15 – 0:40` · Product & Flagsmith Assignment (`http://localhost:5173`)
* **Action 1:** Show the current anonymous visitor pill (`Visitor: anon_...`) and variant pill (`Experiment: control` or `Experiment: prefilled`).
  * If **Control A (blank)**: show the empty builder with instructions, type/paste `POST`, `/api/demo-request`, `{"Content-Type": "application/json"}`, and `{"project": "firstrun", "action": "ping"}`, click **Run Request**, and highlight **`200 OK`** + **`Event first_request_success sent and flushed to Flagsmith`**.
* **Action 2:** Click **New Fresh Visitor** until you land on the opposite variant (e.g., **Variant B `prefilled`**) so judges see two fresh identities receive different experiences from Flagsmith. Click **Run Request** directly and show the same deterministic **`200 OK`** response and flushed event receipt.
> *"Every visitor gets a persistent anonymous ID, Flagsmith assigns Control or Variant B at render time, and `first_request_success` fires once only after our Express endpoint confirms `200 OK`."*

### `0:40 – 1:05` · Flagsmith Dashboard (`http://localhost:8000`)
* **Action:** Switch to Flagsmith dashboard showing flag **`first_run_experience`** (`""` vs. `prefilled`), metric **`first_request_success`**, and **`trial_4`** (50/50 split).
> *"Inside Flagsmith, `first_run_experience` splits traffic 50/50 between blank Control and `prefilled`, and our warehouse-backed experiment tracks `first_request_success` conversions against `$flag_exposure` impressions."*

### `1:05 – 1:30` · Honest Results & Finding (`trial_4` Results Table)
* **Action:** Scroll over the `Users enrolled: 200`, `48.5%` vs. `81.6%`, `+68.3%` lift, and `> 99%` Win Probability cards.
> *"Because of the hackathon time window, we validated the pipeline using 200 seeded synthetic visitors (`seed 20261126`): Control recorded 97 exposures at 48.5%, Variant 1 recorded 103 exposures at 81.6%, a +33.1 percentage-point difference and > 99% win probability in Flagsmith. Because this run is synthetic, it validates our Flagsmith tracking and Bayesian pipeline—not real-world user lift—so we keep Control as default until tested with live developers. Thank you!"*
