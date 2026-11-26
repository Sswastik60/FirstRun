# FirstRun Task Checklist

## Stage 1: Foundation, Docker & Warehouse Setup
- [x] Verify Docker Desktop daemon is running and `docker compose up -d` succeeds in `TOGGLEWARS/`
- [x] Verify Flagsmith local dashboard (`http://localhost:8000`) and local Postgres warehouse option
- [x] Initialize `.gitignore`, `.env.example`, `README.md`, `docs/screen-wireframes.md`, `tasks/plan.md`, `tasks/todo.md`
- [ ] Register all team members on WeMakeDevs (Track 01: Test Something Real) & assign Experiment Owner
- [ ] Connect Flagsmith Cloud Managed Warehouse (if using Cloud) and fire first test event immediately

## Stage 2: Minimum Working Loop
- [x] Scaffold `server/` (Express `/api/demo-request` + health check + CORS + `node:test` suite)
- [x] Scaffold `client/` (React + Vite + `@flagsmith/flagsmith` `^12.6.0`)
- [x] Implement persistent anonymous ID (`localStorage` UUID) and `identify` before reading flag
- [x] Implement Control A (blank) vs. Variant B (`prefilled`) driven strictly by `first_run_experience` via `useExperiment`
- [x] Implement deduplicated `flagsmith.trackEvent('first_request_success')` + `await flagsmith.flushEvents()` on server `200 OK`
- [x] Verify Control A and Variant B end-to-end with two fresh identities against live Flagsmith (`localhost:8000` or Cloud) and confirm counts in Flagsmith dashboard

## Stage 3: Evidence Gathering
- [ ] Start experiment with pre-committed 50/50 split, `first_request_success`, and fixed end time
- [ ] Run separate, clearly labeled synthetic pipeline simulation (`scripts/simulate-traffic.js`) with disclosed seed and assumptions
- [ ] Document simulation assumptions, sample sizes, and Flagsmith dashboard results in `docs/experiment-log.md`

## Stage 4: Freeze, Ship Decision, Demo & Submit
- [ ] Capture final dashboard numbers (exposures, successes, conversion rates, pp diff, win probability)
- [ ] Stop experiment and set flag default only if evidence justifies rollout
- [ ] Record 90-second demo video following the 4-part script
- [ ] Finalize `README.md` and verify clean clone/install/run with zero committed secrets
- [ ] Submit on WeMakeDevs before 29 Nov, 8:00 PM IST
