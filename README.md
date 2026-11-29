# FirstRun Studio — Live-Site AI & Flagsmith Experimentation (Toggle Wars: Track 01)

**FirstRun Studio** is a live-site A/B/C experimentation workbench powered by **Flagsmith** and AI CRO synthesis. Paste any public webpage URL (or open the built-in **StreamFlix** sandbox), generate conversion-focused UI variants, refine copy/styles/section visibility in an F12 visual DOM designer, share a live `/live/:id` experiment link, and inspect **Flagsmith's Bayesian 95% credible intervals** without shipping production code first.

- **Live Deployment (Zerops):** [https://app-2b52-3001.prg1.zerops.app](https://app-2b52-3001.prg1.zerops.app)
- **Live Experimentation Studio:** [https://app-2b52-3001.prg1.zerops.app/studio](https://app-2b52-3001.prg1.zerops.app/studio)
- **GitHub Repository:** [https://github.com/Sswastik60/FirstRun](https://github.com/Sswastik60/FirstRun)

---

## Visual Preview

### 1. WebGL Refractive Landing Experience (`/`)
![FirstRun WebGL Landing Hero](./docs/assets/landing-hero.png)

### 2. Experimentation Studio & F12 Visual DOM Designer (`/studio`)
![FirstRun Studio Workbench](./docs/assets/studio-workbench.png)

### 3. Session Attention & Flagsmith Bayesian Results (`#insights-heading`)
![Telemetry and Flagsmith Bayesian Results](./docs/assets/results-bayesian.png)

---

## Problem & Solution

### The Problem
Small UI and copy changes—tightening a hero headline, reframing a CTA, or removing distracting clutter—can materially move conversion rates. In most teams, testing even one variation stalls behind engineering sprints, pull requests, and production redeploys before anyone knows whether the idea works.

### How FirstRun Studio Solves It
FirstRun Studio turns any public URL or HTML snapshot into a **Flagsmith-governed A/B/C experiment** in one browser workspace:
1. **Snapshot-First SSRF-Safe Proxy:** Fetches a target URL once (blocking private/loopback/metadata IPs across redirect hops), strips `X-Frame-Options` and restrictive CSP headers, injects `<base href>`, and caches the snapshot cleanly.
2. **AI CRO Variant Synthesis:** Analyzes the stripped DOM (`h1`, subheadline, CTAs, forms, sections) and generates **Variant B** and **Variant C** hypotheses alongside an unmodified **Variant A (Control)** using **Groq**, **Gemini**, or **OpenAI** (with deterministic heuristic fallback if no LLM key is configured).
3. **F12 Visual DOM Designer & Compare Mode:** Click any element inside the live iframe (`Pick element`) to edit copy, colors, border radius, padding, custom CSS, or hide noisy sections—and inspect variants side-by-side across Desktop, Tablet (`768px`), and Mobile (`390px`).
4. **Automatic Flagsmith Management Sync:** Programmatically creates the multivariate feature flag (`control`, `variant_b`, `variant_c`), attaches primary (`first_request_success`) and guardrail (`max_scroll_pct`) metrics, and starts the Flagsmith experiment via the Management API.
5. **Dual-Layer Observability:**
   - **Live Session Attention (Instant):** Tracks views, unique goal clicks per view (`Observed CTR` strictly bounded `<= 100%`), scroll depth, time-to-click, most-clicked elements, and section reach.
   - **Flagsmith Bayesian Results (`Source: Flagsmith`):** Renders the **95% Credible Interval** lift plot, conversion/scroll rates, and win probabilities exclusively from Flagsmith's `/results/` and `/exposures/` APIs, noting Flagsmith's ~5-minute refresh queue.

---

## Architecture

```mermaid
flowchart LR
  User["Visitor / Builder Browser"] -->|"/"| Landing["WebGL Landing (cinematic-frontend)"]
  User -->|"/studio & /live/:id"| Studio["Experimentation Studio (client)"]
  Studio <-->|"Same-Origin SDK & Events Proxy"| Express["Express 5 API & SSRF Proxy (server)"]
  Express -->|"DOM Analysis + CRO Synthesis"| AI["Groq / Gemini / OpenAI (or Heuristic)"]
  Express -->|"Flags, Metrics, Experiments, Results"| FSAdmin["Flagsmith Management API"]
  Express <-->|"SDK Evaluations & Events ($flag_exposure)"| FSEdge["Flagsmith Edge & Events API"]
  Express -->|"Cached Snapshots & Attention Telemetry"| Store["experimentStore.js + streamflixDemoSeed.js"]
```

### Repository Structure

| Path | Purpose |
|---|---|
| `client/` | React 19 + Vite Experimentation Studio (`/studio`), Flagsmith React SDK integration, F12 Visual Designer, and Flagsmith-only SVG `CredibleIntervalChart`. |
| `cinematic-frontend/` | React 19 + Three.js GLSL chromatic dispersion prism landing page (`/`) with procedural Web Audio and scroll architecture. |
| `server/src/app.js` | Express 5 server serving both built frontends, `/api/proxy`, `/live/:id`, same-origin `/api/flagsmith-sdk` & `/api/flagsmith-events` proxies, and experiment APIs. |
| `server/src/ssrfGuard.js` | Public-URL validation blocking loopback, private IPv4/IPv6, link-local, and cloud metadata endpoints across redirects. |
| `server/src/htmlProxy.js` | HTML sanitizer/rewriter (`cheerio`), `<base>` injection, live `postMessage` DOM patcher, element picker, and per-`viewId` deduplicated telemetry runtime. |
| `server/src/pageAnalyzer.js` & `aiVariants.js` | DOM signal extractor and LLM CRO variant generator (Gemini / Groq / OpenAI + heuristic fallback). |
| `server/src/flagsmithAdmin.js` & `flagsmithBridge.js` | Flagsmith Management API automation (flags, multivariate options, metrics, experiments, `/results/` normalization) and server-side `/live/:id` SDK bridge. |
| `server/src/experimentStore.js` & `streamflixDemoSeed.js` | Snapshot/telemetry JSON persistence and pre-seeded StreamFlix showcase (`exp_0c4fbf46` / Flagsmith Exp `#2969`). |
| `scripts/simulate-streamflix-demo.mjs` | Bounded Flagsmith SDK simulator targeting the isolated StreamFlix demo (`exp_0c4fbf46` / `#2969`). |
| `scripts/simulate-traffic.js` | Stage 1–2 deterministic Mulberry32 synthetic traffic validator against `first_run_experience` + `/api/demo-request`. |
| `server/test/` | `node --test` integration and unit tests (`app.test.js`, `proxy.test.js`, `variant-labels.test.js`). |
| `docker-compose.yml` & `zerops.yml` | Local self-hosted Flagsmith stack and Zerops production build/deploy configuration. |

---

## Local Setup & Quick Start

### Prerequisites
- **Node.js `22+`** and **npm**
- A **Flagsmith Cloud** account (with an Environment Key + Organisation Admin API Key) **or** Docker Desktop for local Flagsmith (`docker-compose.yml`)
- Optional: **Groq**, **Gemini**, or **OpenAI** API key for LLM-tailored CRO copy (falls back cleanly to built-in heuristics without one)

### 1. Install Dependencies
```powershell
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` (never commit `.env` or real tokens):
```powershell
Copy-Item .env.example .env
```

| Variable | Required | Purpose | Flagsmith Cloud Example | Local Docker Example |
|---|---|---|---|---|
| `VITE_FLAGSMITH_ENV_KEY` | Yes (for live flags) | Client-side Flagsmith Environment Key | `<cloud-env-key>` | `<local-env-key>` |
| `VITE_FLAGSMITH_API_URL` | Optional | Flagsmith SDK REST API base | Leave blank (`https://edge.api.flagsmith.com/api/v1/`) | `http://localhost:8000/api/v1/` |
| `VITE_FLAGSMITH_EVENTS_API_URL` | Optional | Flagsmith Events API URL (`$flag_exposure` & metrics) | Leave blank (`https://events.api.flagsmith.com/`) | `http://localhost:8000/api/` |
| `FLAGSMITH_ADMIN_TOKEN` | Yes (for auto-sync/results) | Flagsmith Organisation API Key (`Api-Key ...`) | `<admin-api-key>` | `<local-admin-api-key>` |
| `FLAGSMITH_ADMIN_API_URL` | Optional | Override Flagsmith Management API base | Leave blank (`https://api.flagsmith.com/api/v1`) | `http://localhost:8000/api/v1` |
| `FLAGSMITH_PROJECT_ID` | Optional | Flagsmith Project ID (defaults to first project) | `57079` | `1` |
| `FLAGSMITH_ENV_API_KEY` | Optional | Overrides `VITE_FLAGSMITH_ENV_KEY` for admin endpoints | Leave blank | Leave blank |
| `GROQ_API_KEY` / `GEMINI_API_KEY` / `OPENAI_API_KEY` | Optional | Any one key enables LLM CRO copy generation | `<key>` | `<key>` |
| `PORT` | Optional | Express server port (default `3001`) | `3001` | `3001` |

#### Option A: Flagsmith Cloud (Recommended for Live Studio)
1. Enable **Managed Warehouse** in Flagsmith Cloud (`Environment Settings -> Warehouse`) or ensure experimentation is enabled on your project.
2. Create an Organisation API key (`Organisation Settings -> API Keys`) for `FLAGSMITH_ADMIN_TOKEN`, and copy your client-side Environment Key into `VITE_FLAGSMITH_ENV_KEY`.
3. Create any experiment inside `/studio` — FirstRun will automatically create the multivariate flag (`firstrun_<expId>`), register `first_request_success` + `max_scroll_pct`, and start the Flagsmith experiment.

#### Option B: Local Flagsmith via Docker
1. Start local Flagsmith + PostgreSQL + Task Processor:
   ```powershell
   docker compose up -d
   ```
2. Open `http://localhost:8000`, create an account/project, enable **Flagsmith database** under **Environment Settings -> Warehouse**, and copy your environment key and admin API token into `.env`.

### 3. Run in Development or Production
```powershell
# Development (Express :3001 + Studio Vite :5173)
npm run dev

# Build both production frontends (client/dist + cinematic-frontend/dist)
npm run build

# Start unified production server on http://localhost:3001
npm start
```

### 4. Run Automated Tests
```powershell
npm test
```
Runs `15` passing tests across:
- [app.test.js](./server/test/app.test.js) — health check & `/api/demo-request` validation + error telemetry
- [proxy.test.js](./server/test/proxy.test.js) — SSRF IP blocking, DOM signal extraction, Flagsmith `/results/` payload parsing, heuristic AI fallback, HTML proxy rewriting + `vm.Script` syntax safety, same-origin Flagsmith SDK allowlist, bounded `Observed CTR <= 100%`, and `exp_0c4fbf46` demo seeding
- [variant-labels.test.js](./server/test/variant-labels.test.js) — clean display labels (`Variant A (Control)`, `Variant B`, `Variant C`) and ordering

---

## API Reference

| Method & Route | Description |
|---|---|
| `GET /api/health` | Service liveness check |
| `GET /api/status` | Reports active LLM provider (`groq`/`gemini`/`openai`/`heuristic`) and live Flagsmith Admin & SDK reachability |
| `GET /api/presets` | Returns built-in demo targets (`streamflix-demo`, `flagsmith-docs`, `wikipedia-ab`, `hacker-news`) |
| `POST /api/experiments` | Creates a snapshot experiment from `url`, `presetId`, or raw `html`, synthesizes variants, and auto-syncs to Flagsmith |
| `GET /api/experiments/:id` | Loads a saved (or seeded) experiment configuration |
| `PUT /api/experiments/:id/variants` | Persists F12 Visual Designer DOM patches and copy edits |
| `POST /api/experiments/:id/ai-regenerate` | Re-runs AI CRO variant generation against the cached HTML snapshot |
| `POST /api/experiments/:id/sync-flagsmith` | Creates/updates the Flagsmith multivariate flag, metrics, and running experiment |
| `GET /api/experiments/:id/bayesian` | Returns local session attention telemetry alongside Flagsmith `/results/` + `/exposures/` (pass `?refresh=1` to request a Flagsmith recalculation) |
| `GET /api/proxy` | Serves the sanitized snapshot HTML with variant patches and runtime script for Studio iframes |
| `GET /live/:id` | Standalone shareable experiment URL that buckets visitors via Flagsmith and tracks conversions server-side |
| `POST /api/experiment/attention` | Records `page_view`, deduplicated `cta_click`, `element_click`, `section_viewed`, and `scroll_depth` |
| `POST /api/experiment/track` | Server-side conversion & `max_scroll_pct` forwarding to Flagsmith for `/live/:id` visitors |
| `USE /api/flagsmith-sdk` & `/api/flagsmith-events` | Same-origin allowlisted proxy to Flagsmith Edge and Events APIs (avoids CORS/ad-blocker drops) |

---

## Deployment (`zerops.yml`)

The app builds and runs as a single Node.js 22 service (`zerops.yml`):
```powershell
zcli push app
```
- **Build:** Runs `npm run install:all` and `npm run build` (`client/dist` + `cinematic-frontend/dist`), deploying `server/`, `package.json`, built static bundles, and `@flagsmith/flagsmith`.
- **Runtime:** Serves `/` from `cinematic-frontend/dist`, `/studio` from `client/dist` (injecting runtime Flagsmith config into `window.__FIRSTRUN_CONFIG__`), and `/api/*` + `/live/:id` from Express on port `3001`.
- **Persistence Note:** `server/src/streamflixDemoSeed.js` guarantees the StreamFlix showcase (`exp_0c4fbf46` / Flagsmith Exp `#2969`) remains available immediately on fresh containers even without `server/data/` in version control.

---

## Experiment Evidence & Integrity Disclosure

### Showcase Experiment (`exp_0c4fbf46` · Flagsmith Experiment `#2969`)
- **Flag Key:** `firstrun_exp_0c4fbf46`
- **Primary Metric:** `first_request_success` (`occurrence`, direction `up`)
- **Guardrail Metric:** `max_scroll_pct` (`mean`, direction `up`)
- **Snapshot (`29 Nov 2026, 14:39 UTC` / `20:09 IST`):** `179` Flagsmith visitors (`175` simulated benchmark identities via `scripts/simulate-streamflix-demo.mjs` + `4` live session visitors)

| Variant | Exposures | Conversion Rate (`first_request_success`) | Lift vs. Control | 95% Credible Interval | Chance to Win (Flagsmith) | Guardrail Scroll Mean (`max_scroll_pct`) |
|---|---:|---:|---:|---:|---:|---:|
| **Variant A (Control)** | `66` | `30.3%` (`20`) | Baseline | Baseline | Baseline | `63.79%` |
| **Variant B** | `53` | `47.17%` (`25`) | `+55.7%` | `[-17.1%, +128.5%]` | `93.3%` | `68.04%` (`+6.7%`) |
| **Variant C** | `60` | `46.67%` (`28`) | `+54.0%` | `[-16.6%, +124.6%]` | `93.3%` | `57.10%` (`-10.5%`) |

### Important Caveats & Limitations
1. **Simulated Benchmark Cohort:** The StreamFlix showcase mixes **175 synthetic identities** (`synthetic_streamflix_2969_*`) with live studio clicks to exceed Flagsmith's 50-participant-per-variant inference threshold. These numbers verify end-to-end Flagsmith bucketing, event ingestion, and Bayesian reporting—they do **not** represent real-world consumer conversion lift.
2. **Flagsmith 5-Minute Queue:** Flagsmith Cloud aggregates exposure and conversion events asynchronously on a **~5-minute refresh queue**, so newly recorded live conversions appear immediately in the left **Click, Scroll & Section Attention** panel and populate into the Flagsmith Bayesian chart after Flagsmith's queue processes.
3. **Inconclusive 95% CIs at `n ≈ 53–66`:** Both treatment credible intervals still cross `0%`, so FirstRun accurately labels them as *"Crosses 0% — gather more traffic to confirm"* rather than declaring premature victory.

---

## Documentation Index
- Experiment log & full Stage 3/4 disclosure: [docs/experiment-log.md](./docs/experiment-log.md)
- Demo walkthrough & product pitch script: [docs/demo-script.md](./docs/demo-script.md)
- Product brief & design system specs: [PRODUCT.md](./PRODUCT.md), [DESIGN.md](./DESIGN.md)
- Stage 1 wireframe spec: [docs/screen-wireframes.md](./docs/screen-wireframes.md)
