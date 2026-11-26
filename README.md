# FirstRun — Developer Onboarding Experiment (Toggle Wars: Track 01)

**FirstRun** tests whether a pre-filled, runnable API request builder (`prefilled`) helps new developers complete their first successful API call faster and more reliably than an empty request builder (Control), powered by **Flagsmith Experimentation**.

---

## Problem Statement
Developer tools lose momentum when a user's very first API call requires copying URLs, headers, and JSON payloads into a blank form. FirstRun isolates **one UX change**—empty request builder vs. pre-filled runnable builder—while keeping instructions, endpoint, button placement, and response behavior identical.

---

## Architecture
- **Frontend (`client/`):** React 19 + Vite + `@flagsmith/flagsmith` (`^12.6.0`)
  - Generates a persistent anonymous ID (`anon_<uuid>`) in `localStorage` so repeat visits stay sticky to one variant (`New Fresh Visitor` rotates the ID for live two-identity demos).
  - Initializes Flagsmith with `enableEvents: true`, `cacheFlags: false`, and `identity: anonId` before rendering the builder.
  - Evaluates `first_run_experience` at the render site via `useExperiment('first_run_experience')`, automatically emitting one `$flag_exposure` event when enrolled.
  - Fires `flagsmith.trackEvent('first_request_success')` (deduplicated once per identity) and `await flagsmith.flushEvents()` only after a server-confirmed `200 OK` response, plus `pagehide`/`visibilitychange` flush listeners.
- **Backend (`server/`):** Express 5 deterministic demo API
  - `GET /api/health` — returns `{ ok: true, service: "firstrun-demo-api" }`.
  - `POST /api/demo-request` — validates `Content-Type: application/json`, valid JSON syntax, `project === "firstrun"`, and `action === "ping"`, returning deterministic `200 OK` JSON or structured `400`/`405` validation hints alongside descriptive secondary app logs.
  - Serves the production frontend (`client/dist`) when built.
- **Pipeline Validation (`scripts/simulate-traffic.js`):** Deterministic Mulberry32 seeded simulator (`seed: 20261126`) using `@flagsmith/flagsmith/isomorphic` and the live `/api/demo-request` endpoint.

---

## Experiment Design
- **Hypothesis:** A pre-filled, runnable request will increase the proportion of new visitors who complete their first successful API request within 5 minutes compared with an empty request builder.
- **Multivariate Flag:** `first_run_experience`
  - **Control (`control`):** blank (`""`)
  - **Treatment (`Variant_1`):** value `"prefilled"`
- **Allocation:** 100% enrolled, 50/50 split per visitor identity.
- **Primary Metric:** Occurrence metric `first_request_success` (logged once per identity after server-confirmed `200 OK`). *Note: Flagsmith evaluates occurrence per enrolled identity across the experiment; any time-window filtering is verified against the warehouse configuration.*
- **Secondary App Logs:** Descriptive server stdout logs (`anonId`, `variant`, `outcome`, `elapsedMs`) for engineering diagnostics only (not used as the primary test outcome).

---

## Flagsmith Setup (Local Docker or Cloud)

### Option A: Local Flagsmith (`docker-compose.yml`)
1. Start Docker Desktop, then run:
   ```powershell
   docker compose up -d
   ```
2. Open `http://localhost:8000`, create an admin account/project, navigate to **Environment Settings > Warehouse**, and select the **Flagsmith database** option.
3. Create multivariate flag **`first_run_experience`**:
   - **Control:** value = `""` (empty), weight = `50%`
   - **Treatment (`Variant_1`):** value = `prefilled`, weight = `50%`
4. Create occurrence metric **`first_request_success`** (case-sensitive).
5. Create and start an **Experiment** on `first_run_experience` tracking `first_request_success` at a **50/50** split.

### Option B: Flagsmith Cloud
1. Enable **Managed Warehouse** in your Flagsmith Cloud environment (provisioning can take hours) and send a test event.
2. Create the same flag (`first_run_experience`), metric (`first_request_success`), and 50/50 experiment.

---

## Environment Variables
Copy `.env.example` to `.env` (never commit `.env` or server keys to GitHub):
```powershell
Copy-Item .env.example .env
```

| Variable | Purpose | Local Docker Example | Flagsmith Cloud |
|---|---|---|---|
| `VITE_FLAGSMITH_ENV_KEY` | Client-side Flagsmith environment key | `<your-local-env-key>` | `<your-cloud-env-key>` |
| `VITE_FLAGSMITH_API_URL` | Flagsmith REST API base | `http://localhost:8000/api/v1/` | Leave blank (uses Cloud default) |
| `VITE_FLAGSMITH_EVENTS_API_URL` | Flagsmith events ingestion URL | `http://localhost:8000/api/` | Leave blank (uses `events.api.flagsmith.com`) |
| `PORT` | Express API port | `3001` | `3001` |
| `VITE_API_BASE_URL` | Optional split-origin API URL | Leave blank (Vite proxies `/api`) | Set only if API is on another origin |

---

## Run Commands
```powershell
# 1. Install server & client dependencies
npm run install:all

# 2. Run Express (:3001) + Vite (:5173) in development
npm run dev

# 3. Run backend unit tests (6 tests using node:test)
npm test

# 4. Run seeded synthetic pipeline validation (with npm run dev active)
npm run simulate

# 5. Build production frontend & serve everything from Express (:3001)
npm run build
npm start
```

---

## Results & Limitations (`trial_4`, Synthetic Pipeline Validation)
Due to the hackathon timeframe, external real-user recruitment was replaced with **200 labeled synthetic visitors** (`syn_20261126_001`–`200`, Mulberry32 seed `20261126`, assumed completion probabilities `0.45` Control vs. `0.78` `prefilled`) executed through the real Flagsmith SDK and Express API.

- **Snapshot:** `26 Nov 2026, 10:50 UTC` (`16:20 IST`)

| Variant | Exposures | Occurrence Rate (`first_request_success`) | Relative Lift vs. Control | 95% Credible Interval | Win Probability |
|---|---:|---:|---:|---:|---:|
| Control (`""`) | 97 | 48.5% | Baseline | Baseline | < 1% |
| Variant 1 (`prefilled`) | 103 | 81.6% | +68.3% (`+33.1 pp`) | [20.2%, 106.4%] | > 99% |

![Flagsmith trial_4 Experiment Dashboard](./docs/assets/trial_4_results.png)

### Limitations & Decision
1. **Synthetic Traffic Only:** These numbers validate that Flagsmith bucketing, `$flag_exposure` impression logging, server-verified `first_request_success` tracking, flushing, and Bayesian stats work end-to-end. They do **not** prove real-world developer behavior lift.
2. **Honest Rollout Decision:** Because no real external users were tested, we keep Control as the default for external product claims and disclose the synthetic assumptions clearly in [docs/experiment-log.md](./docs/experiment-log.md).

---

## Project Documentation
- Screen wireframes: [docs/screen-wireframes.md](./docs/screen-wireframes.md)
- Experiment log & assumptions: [docs/experiment-log.md](./docs/experiment-log.md)
- 90-second demo script: [docs/demo-script.md](./docs/demo-script.md)
- Implementation plan & task checklist: [tasks/plan.md](./tasks/plan.md), [tasks/todo.md](./tasks/todo.md)
