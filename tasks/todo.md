# FirstRun Studio — Submission Checklist

## Stage 1: Credentials & Snapshot Proxy Foundation
- [x] Configure Flagsmith Cloud SDK + Admin tokens (`VITE_FLAGSMITH_ENV_KEY`, `FLAGSMITH_ADMIN_TOKEN`) and Groq LLM key in `.env` / Zerops
- [x] Enable Flagsmith experimentation warehouse and verify live event ingestion
- [x] Add HTML snapshot caching to `experimentStore.js` + pasted-HTML / StreamFlix hero sandbox + `streamflixDemoSeed.js`

## Stage 2: AI Variants + Automatic Flagsmith Registration
- [x] Implement AI CRO Variant Generator (`server/src/aiVariants.js`) producing structured DOM overrides (`text`, `style`, `remove`)
- [x] Implement Visual Click-to-Edit F12 picker inside the proxied iframe (manual text/CTA/style/remove-section edits)
- [x] Implement Flagsmith Management API sync (`server/src/flagsmithAdmin.js`) to auto-create multivariate flags (`control`, `variant_b`, `variant_c`) & start experiments

## Stage 3: Click/Scroll Insights, Bayesian Graph & Live Deploy
- [x] Track deduplicated `cta_click`, `max_scroll_pct`, `time_to_click_ms`, and bounded `Observed CTR <= 100%`
- [x] Render Flagsmith-only 95% credible interval graphs + Element Click & Skipped-Section insights + ~5-minute refresh queue note in `BayesianResultsPanel.jsx`
- [x] Deploy publicly on Zerops (`https://app-2b52-3001.prg1.zerops.app`) connected to Flagsmith Cloud with 175+ showcase exposures (`exp_0c4fbf46` / Exp `#2969`)

## Stage 4: Freeze, Video, README & Submit
- [x] Capture final live landing, studio, and Flagsmith Bayesian graph screenshots (`docs/assets/`)
- [x] Record narrated 1:50 demo video showing WebGL landing -> StreamFlix Studio -> Compare Mode -> Flagsmith-only Bayesian graph -> Flagsmith Cloud dashboard
- [x] Polish `README.md`, `docs/experiment-log.md`, `docs/demo-script.md`, verify clean tests/build, and push to GitHub
