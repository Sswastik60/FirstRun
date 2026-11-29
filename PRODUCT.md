# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Builders, founders, and growth/CRO engineers who want to test live-site UI changes without writing deployment pipelines first. They inspect real URLs or sandboxes, edit variants visually, share a live link, and read Flagsmith Bayesian conversion and guardrail metrics.

## Product Purpose

FirstRun Studio lets teams paste any public website URL (or launch a built-in sandbox), synthesize AI-assisted A/B/C UI variants, refine copy/styles/section visibility in a visual F12 inspector, distribute a shareable `/live/:id` experiment URL, and evaluate real click, scroll-depth, and Flagsmith Bayesian win-probability outcomes.

## Positioning

Unlike static A/B mockup tools or code-only feature flag SDKs, FirstRun Studio combines a snapshot-first SSRF-safe live proxy, AI CRO variant generation, an in-browser click-to-edit DOM patcher, and direct Flagsmith Management API + Bayesian inference sync in one single-screen workbench.

## Operating Context

Used on desktop monitors for side-by-side variant authoring and F12 inspection, and on mobile/tablet viewports by visitors opening shared `/live/:id` experiment links or previewing responsive behavior.

## Capabilities and Constraints

- Express 5 backend (`server/src/app.js`) with snapshot caching, SSRF guard, Groq/Gemini/OpenAI CRO variant synthesis (heuristic fallback when unconfigured), attention/scroll telemetry, and Flagsmith Admin API sync.
- React 19 + Vite frontend (`client/src/`) with `@flagsmith/flagsmith` SDK, `postMessage` iframe DOM patching, Desktop/Tablet/Mobile viewport preview, and SVG 95% credible-interval forest plot.
- Must degrade gracefully to Preview Mode when Flagsmith points to an unreachable local Docker endpoint (`localhost:8000`) from a public origin.

## Brand Commitments

- Name: **FirstRun Studio**
- Aesthetic direction (user-confirmed): **High-Contrast Editorial Lab** — warm archival paper studio (`#F7F5F0` / `#FFFFFF`) with razor-sharp carbon ink rules (`#111315`), tabular metrics, and emerald conversion signals (`#059669`), paired with a precision dark carbon F12 inspector drawer.

## Evidence on Hand

- Live presets: `streamflix-demo`, `flagsmith-docs`, `wikipedia-ab`, `hacker-news`.
- Local backend unit/integration suite: `server/test/app.test.js`, `server/test/proxy.test.js`, and `server/test/variant-labels.test.js` (15 tests).
- No synthetic claims or fabricated customer benchmarks; any unconfigured Flagsmith/AI state must be labeled honestly.

## Product Principles

1. Show the live proxied interface immediately rather than burying controls under marketing chrome.
2. Keep Control A unmodified as an honest baseline; make Variant B/C mutations transparent and reversible.
3. Separate visual preview from real Flagsmith conversion tracking clearly so metrics stay trustworthy.
4. Preserve keyboard accessibility, responsive reflow, and zero console errors across all states.

## Accessibility & Inclusion

WCAG 2.1 AA: 4.5:1+ body text contrast, visible keyboard focus rings, ARIA tablist/tabpanel semantics, accessible table captions and column/row headers, and `prefers-reduced-motion` support.
