# FirstRun Studio — Product Narrative & Demo Script

## Product Narrative (Pitch Overview)
Every product team knows that the smallest UI changes—rewriting a headline, sharpening a call-to-action button, or removing a distracting section—can swing conversion rates dramatically. Yet testing those ideas usually gets stuck behind engineering sprints, pull requests, and production redeploys before you even know if a change works.

**FirstRun Studio** is a live-site experimentation workbench built on **Flagsmith** that lets founders, builders, and growth teams test UI and copy variations on any real webpage in seconds—without touching production code.

Instead of building static mockups or wiring feature flags by hand, you start by entering any public website URL, pasting raw HTML, or opening a built-in sandbox like **StreamFlix**. FirstRun fetches and caches the page through an SSRF-safe proxy, strips restrictive framing headers (`X-Frame-Options` and CSP), and extracts the live DOM structure.

From that snapshot, FirstRun's AI CRO engine generates **Variant B** and **Variant C** alongside your unmodified **Variant A (Control)** baseline—each with a clear conversion hypothesis, rewritten copy, CTA styling, or clutter removal. In the **F12 Visual Designer**, you can click any element on the page to edit copy, colors, shapes, or hide sections, and preview variants side-by-side in **Compare** mode.

Every synced experiment automatically creates a multivariate Flagsmith feature flag, registers primary conversion (`first_request_success`) and scroll-depth guardrail (`max_scroll_pct`) metrics, and starts the experiment via Flagsmith's Management API. The **Telemetry & Experiment Results** view pairs instant session feedback (with `Observed CTR` bounded cleanly under `100%` per unique view) alongside Flagsmith's own **Bayesian 95% credible intervals**, lift estimates, and win probabilities.

---

## Walkthrough Script (Aligned to Live Zerops Deployment)

1. **WebGL Landing & Variant Fork (`/`):**
   > "Meet FirstRun Studio, an AI-powered, Flagsmith-backed live experimentation workbench. It snapshots any live webpage safely, generates A, B, and C variants, and wires them straight into Flagsmith. You can preview how an experiment forks from Control to Variant B and Variant C before production ever sees it. Let's launch the live studio."
2. **Live StreamFlix Experiment & Compare Mode (`/studio`):**
   > "This opens our StreamFlix demo, synced to Flagsmith Experiment #2969, bucketing our visitor live into their assigned variant. In Compare mode, we inspect Control side-by-side with Variant B, or flip to Variant C with an urgency banner and simplified layout. Clicking in Flagsmith Live tracks and flushes real conversion and scroll events directly to Flagsmith."
3. **Session Telemetry & Flagsmith-Only Graph (`#insights-heading`):**
   > "In Telemetry and Experiment Results, live session metrics update on the left with Observed CTR bounded under 100% per unique view. On the right, the 95% credible interval charts pull strictly from Flagsmith across 179 visitors, alongside a note on Flagsmith's ~5-minute refresh queue."
4. **Flagsmith Cloud Proof:**
   > "In Flagsmith Cloud, we see the exact same 179 visitors, with Variant B leading at 93.3% chance to win. Back in the studio, everything stays synced from the Flagsmith API as the 5-minute queue updates, proving the full pipeline end-to-end before shipping to real users."
