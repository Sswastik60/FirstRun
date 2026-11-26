# Implementation Plan: FirstRun (Toggle Wars — Track 01)

Source spec: Toggle Wars Action Plan PDF (26 Nov 2026)

## Overview
FirstRun is a developer-onboarding experiment built for **Track 01: Test Something Real** (Toggle Wars Hackathon). It tests whether a pre-filled, runnable API request builder (`prefilled`) increases the proportion of new visitors completing their first successful API call within 5 minutes compared to an empty request builder (Control A), using Flagsmith Experimentation as the core assignment and measurement engine.

## Architecture Decisions
- **Frontend:** React + Vite with `@flagsmith/flagsmith` (`12.4.0+`, `enableEvents: true`).
- **Backend:** Tiny Express server providing `/api/demo-request` (deterministic `200 OK` on valid sample request, structured `4xx` on invalid input) and optional descriptive timing/error logging.
- **Flagsmith Setup:**
  - Flag: `first_run_experience` (multivariate: blank control `""`, variant key `prefilled`).
  - Metric: `first_request_success` (occurrence metric, case-sensitive).
  - Experiment: 50/50 random split, 100% enrollment, sticky persistent anonymous ID via `localStorage`.
  - Primary Cloud target with local Docker (`docker-compose.yml`, `EXPERIMENTATION_ENABLED: 'true'`) verified first as development sandbox and Plan B fallback.

## Task List

### Stage 1: Foundation, Docker & Warehouse Setup (26 Nov)
- [ ] Task 1: Verify local Docker Flagsmith stack (`docker-compose.yml`) starts cleanly and serves UI/API on `localhost:8000`.
- [ ] Task 2: Initialize repo hygiene (`.gitignore`, `.env.example`), screen wireframes (`docs/screen-wireframes.md`), and task plan (`tasks/plan.md`, `tasks/todo.md`).
- [ ] Task 3: Register team on WeMakeDevs Track 01, connect Flagsmith Cloud managed warehouse (or verify local Flagsmith Postgres warehouse), and send a test event.

### Checkpoint: Stage 1
- [ ] Local Flagsmith Docker stack running & accessible at `http://localhost:8000` (or Cloud warehouse connection initiated).
- [ ] Wireframes and environment templates committed cleanly with zero secrets.

### Stage 2: Minimum Working Loop (27 Nov)
- [ ] Task 4: Build Express demo endpoint (`/api/demo-request`) with deterministic JSON success/error responses.
- [ ] Task 5: Build React + Vite UI with identical Control A and Variant B (`prefilled`) request builders.
- [ ] Task 6: Wire `@flagsmith/flagsmith` (`identify`, render-site flag read, deduplicated `trackEvent('first_request_success')`, `flushEvents()`).
- [ ] Task 7: End-to-end verification across two fresh identities (Control A + Variant B) and dashboard refresh check.

### Checkpoint: Stage 2
- [ ] Both variants work end-to-end; exposures and conversions appear accurately in Flagsmith.

### Stage 3: Evidence Gathering (28 Nov)
- [ ] Task 8: Pre-commit metric + end time, launch live experiment, collect neutral real-user runs.
- [ ] Task 9: Optionally run labeled synthetic pipeline-validation script in a **separate** experiment/environment.

### Checkpoint: Stage 3
- [ ] Real-user results and sample sizes captured without synthetic contamination.

### Stage 4: Freeze, Video, README & Submission (29 Nov, Submit by 5:00 PM IST)
- [ ] Task 10: Capture final Flagsmith metrics, end experiment, and set default flag if justified.
- [ ] Task 11: Record 90-second demo video + write full `README.md` + clean-env test + submit on WeMakeDevs before 8:00 PM IST.

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Flagsmith Cloud managed warehouse takes hours to connect | High | Enable immediately in Stage 1; keep verified local Docker Flagsmith (`docker-compose.yml`) ready as Plan B |
| Client-side events dropped on tab close | Med | Call `await flagsmith.flushEvents()` right after `trackEvent` and on `pagehide` |
| Synthetic traffic pollutes real-user stats | High | Enforce separate Flagsmith environment/experiment for any scripted load; disclose assumptions & seed |
| Few real users before deadline | Med | Report exact real sample sizes honestly (even if inconclusive); never fabricate metrics |
