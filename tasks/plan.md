# Implementation Plan: FirstRun Studio — AI Live-Site Experimentation on Flagsmith

Source spec: Pivoted Toggle Wars Track 01 MVP (26 Nov 2026, 17:15 IST)

## Overview
FirstRun Studio lets builders and founders paste any live website URL (or tap a Judge Preset), use an AI CRO agent + direct visual click-to-edit to create 2–3 UI variants (including hiding/removing noisy sections), **automatically register those variants and launch an experiment inside Flagsmith via the Management API**, share one live `/live/:id` link, and analyze real visitor clicks, scroll reach, and **Flagsmith's Bayesian win-probability graph** in real time.

## Architecture Decisions
- **Snapshot-First SSRF-Safe Proxy (`server/`):** Fetch & sanitize live HTML once on experiment creation (stripping `X-Frame-Options` & CSP, injecting `<base href>`), cache snapshot on disk so `/live/:id` loads fast without upstream bans, and support pasted HTML / Netflix-style template fallback when WAFs block datacenter fetches.
- **AI Variant Generator + Direct Click-to-Edit (`server/src/aiVariants.js` + `client/`):** LLM generates structured DOM patch arrays (`[{ selector, action: "text"|"style"|"remove", value, hypothesis }]`) for `variant_b` and `variant_c`; users can also click elements directly inside the preview iframe to edit text, restyle CTAs, or remove sections.
- **Automatic Flagsmith Sync (`server/src/flagsmithAdmin.js`):** Uses `FLAGSMITH_ADMIN_TOKEN` (`Authorization: Api-Key ...`) to programmatically create/update multivariate flags, store variant patch payloads, attach metrics (`cta_click`, `max_scroll_pct`, `time_to_click_ms`), create and start experiments, refresh results, and fetch Bayesian chart data.
- **Real-Time Attention & Conversion Runtime:** Injected script emits `$flag_exposure`, CTA/form clicks, `max_scroll_pct`, `time_to_click_ms`, and per-element click/section-reach telemetry for an optional "Click & Scroll Overlay" alongside Flagsmith's Bayesian analysis.

## Stage Roadmap (26 Nov – 29 Nov, 8:00 PM IST)

### Stage 1: API Keys, Cloud Warehouse & Snapshot Foundation (26 Nov Evening)
- [ ] Collect `LLM_API_KEY` (Gemini/Groq/OpenAI) and `FLAGSMITH_ADMIN_TOKEN` + `FLAGSMITH_PROJECT_ID`.
- [ ] Enable Flagsmith Cloud Managed Warehouse (if deploying publicly) and fire a test event immediately.
- [ ] Upgrade proxy store to cache HTML snapshots cleanly + add pasted HTML / Netflix-style hero fallback for strict WAF sites.

### Stage 2: AI Variant Generator + Auto-Sync to Flagsmith (27 Nov Morning – Afternoon)
- [ ] Build `aiVariants.js`: takes extracted DOM summary (title, headings, sections, forms, CTAs) and returns 2–3 structured JSON patch variants with conversion hypotheses.
- [ ] Build Visual Click-to-Edit picker in the proxy iframe (click element -> edit text, highlight CTA, or **Remove/Hide Section**).
- [ ] Build `flagsmithAdmin.js`: auto-create/update multivariate flag options (`control`, `variant_b`, `variant_c`), auto-create & start Flagsmith Experiment, and verify Flagsmith dashboard automatically detects the AI-generated variants.

### Stage 3: Attention Telemetry, Bayesian Graph & Live Deploy (27 Nov Evening – 28 Nov)
- [ ] Upgrade injected runtime for `cta_click`, `form_submitted`, `max_scroll_pct`, `time_to_click_ms`, and per-element click/section-reach overlay ("what catches eyes / what gets skipped").
- [ ] Build live **Bayesian Results & Attention Panel** fetching Flagsmith's experiment results (`POST .../results/refresh/`, `GET .../results/`) + 1-click "Complete & Promote Winner" workflow.
- [ ] Deploy publicly (Render / Railway / Zerops) connected to Flagsmith Cloud and collect real user clicks via shareable `/live/:id` links (plus optional clearly labeled separate synthetic pipeline test).

### Stage 4: Freeze, Video Demo, README & Early Submission (29 Nov, Target 5:00 PM IST)
- [ ] Capture final live Flagsmith Bayesian graph + Element Click/Scroll insights screenshots.
- [ ] Freeze experiment and record 90s–2min demo video (URL/preset -> AI generates 3 variants -> auto-detected in Flagsmith -> share `/live/...` link -> real clicks + Bayesian winner graph).
- [ ] Finalize `README.md` with clean-env verification, push to GitHub, and submit under Track 01 before 8:00 PM IST.

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Strict WAF/bot blocks (`netflix.com`) on cloud IP | High | Snapshot once + HTML paste & built-in Netflix-style streaming hero sandbox fallback |
| Flagsmith Admin API payload schema nuances | Med | Test against local `localhost:8000` first before Cloud |
| Building full analytics instead of Flagsmith core | High | Keep telemetry lightweight; all A/B assignments, metrics, and Bayesian graphs run natively in Flagsmith |
