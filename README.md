# FirstRun — Developer Onboarding Experiment (Toggle Wars: Track 01)

**FirstRun** tests whether a pre-filled, runnable API request builder (`prefilled`) increases the proportion of new developers who complete their first successful API call within 5 minutes compared to an empty request builder (Control A), powered by **Flagsmith Experimentation**.

## Architecture
- **Frontend (`client/`):** React + Vite + `@flagsmith/flagsmith` (`^12.6.0`)
  - Generates and persists an anonymous visitor ID (`anon_<uuid>`) in `localStorage`.
  - Initializes Flagsmith with `enableEvents: true` and `identity: anonId` before rendering the builder.
  - Evaluates `first_run_experience` at the render site via `useExperiment('first_run_experience')`, which records one `$flag_exposure` event when enrolled.
  - Fires `flagsmith.trackEvent('first_request_success')` (deduplicated once per identity) and `await flagsmith.flushEvents()` only after a server-confirmed `200 OK` from `/api/demo-request`.
- **Backend (`server/`):** Express 5 deterministic demo API
  - `GET /api/health` — service health check.
  - `POST /api/demo-request` — validates `Content-Type: application/json` and `{"project": "firstrun", "action": "ping"}`, returning deterministic `200 OK` JSON or structured `400`/`405` validation errors, plus descriptive secondary app logs.
  - Automatically serves the production build (`client/dist`) when present.

## Flagsmith Setup (Local Docker or Cloud)

### Option A: Local Flagsmith (`docker-compose.yml`)
1. Start Docker Desktop, then run:
   ```powershell
   docker compose up -d
   ```
2. Open `http://localhost:8000`, create your admin account/project, go to **Environment Settings > Warehouse**, and select the **Flagsmith database** option.
3. Create multivariate flag `first_run_experience`:
   - Control value: `""` (blank)
   - Variant value/key: `prefilled`
4. Create occurrence metric `first_request_success` (case-sensitive).
5. Create an Experiment on `first_run_experience` with a **50/50** split.

### Option B: Flagsmith Cloud
1. Enable **Managed Warehouse** in your Flagsmith Cloud environment immediately (first provisioning can take hours) and send a test event.
2. Create the same flag (`first_run_experience`), metric (`first_request_success`), and 50/50 experiment.

## Environment Variables
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
- `VITE_FLAGSMITH_ENV_KEY`: Client-side environment key from Flagsmith.
- `VITE_FLAGSMITH_API_URL`: `http://localhost:8000/api/v1/` for local Docker, or leave blank for Flagsmith Cloud.
- `VITE_FLAGSMITH_EVENTS_API_URL`: `http://localhost:8000/api/` for local Docker, or leave blank for Flagsmith Cloud default (`https://events.api.flagsmith.com/`).
- `PORT`: Backend port (default `3001`).

## Run Commands
```powershell
# Install dependencies (once)
npm run install:all

# Run dev servers (Express :3001 + Vite :5173)
npm run dev

# Run backend unit tests
npm test

# Build production frontend & serve everything from Express (:3001)
npm run build
npm start
```

## Project Docs
- Screen wireframes: [docs/screen-wireframes.md](./docs/screen-wireframes.md)
- Implementation plan & checklist: [tasks/plan.md](./tasks/plan.md), [tasks/todo.md](./tasks/todo.md)
