# FirstRun Studio — Pivoted MVP Checklist

## Stage 1: Credentials & Snapshot Proxy Foundation
- [ ] Gather `LLM_API_KEY` (Gemini / Groq / OpenAI) and `FLAGSMITH_ADMIN_TOKEN` + `FLAGSMITH_PROJECT_ID` in `.env`
- [ ] Enable Flagsmith Cloud Managed Warehouse (if deploying live) and verify local Docker Flagsmith API access
- [x] Add HTML snapshot caching to `experimentStore.js` + pasted-HTML / StreamFlix hero fallback

## Stage 2: AI Variants + Automatic Flagsmith Registration
- [x] Implement AI CRO Variant Generator (`server/src/aiVariants.js`) producing structured DOM patches (`text`, `style`, `remove`)
- [x] Implement Visual Click-to-Edit picker inside the proxied iframe (manual text/CTA/remove-section edits)
- [x] Implement Flagsmith Management API sync (`server/src/flagsmithAdmin.js`) to auto-create multivariate options & start experiments (ready for `FLAGSMITH_ADMIN_TOKEN`)

## Stage 3: Click/Scroll Insights, Bayesian Graph & Live Traffic
- [x] Track `cta_click`, `max_scroll_pct`, `time_to_click_ms`, and per-element click / section-reach counts
- [x] Render live Bayesian win-probability graph + Element Click & Skipped-Section overlay + Flagsmith sync status in `BayesianResultsPanel.jsx`
- [ ] Verify end-to-end with live `LLM_API_KEY` + `FLAGSMITH_ADMIN_TOKEN` and deploy publicly for real visitor traffic via `/live/:id`

## Stage 4: Freeze, Video, README & Submit
- [ ] Capture final Bayesian graph and Flagsmith dashboard screenshots
- [ ] Record 90s–2min demo video showing AI variant creation -> automatic Flagsmith detection -> live clicks -> Bayesian graph
- [ ] Update `README.md`, verify clean build/tests, push to GitHub when approved, and submit before 29 Nov, 8:00 PM IST
