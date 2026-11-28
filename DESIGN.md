---
name: FirstRun Studio
description: High-Contrast Editorial Lab for live-site DOM mutation, optical F12 editing, and Flagsmith Bayesian experimentation.
colors:
  emerald-signal: "#047857"
  emerald-hover: "#065f46"
  emerald-bright: "#10b981"
  emerald-tint: "#ecfdf5"
  emerald-rule: "#a7f3d0"
  paper-ground: "#f6f4ee"
  paper-surface: "#ffffff"
  paper-tint: "#efece4"
  paper-tint-hover: "#e6e2d8"
  rule-hairline: "#d6d1c7"
  rule-strong: "#9f998c"
  ink-carbon: "#101214"
  ink-secondary: "#34383d"
  ink-muted: "#585d64"
  ink-on-dark: "#f6f4ee"
  ink-muted-on-dark: "#a6abb2"
  dark-surface: "#101214"
  dark-elevated: "#191d22"
  dark-inset: "#0a0b0d"
  dark-rule: "#2a2f37"
  ochre-warn-bg: "#fef9ec"
  ochre-warn-rule: "#ebd292"
  ochre-warn-ink: "#854d0e"
  vermilion-err-bg: "#fef2f2"
  vermilion-err-rule: "#fecaca"
  vermilion-err-ink: "#991b1b"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.65rem, 2.8vw, 2.35rem)"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Schibsted Grotesk, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.72rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.05em"
rounded:
  xs: "4px"
  sm: "6px"
  md: "12px"
  pill: "999px"
spacing:
  space-1: "0.25rem"
  space-2: "0.5rem"
  space-3: "0.75rem"
  space-4: "1rem"
  space-5: "1.25rem"
  space-6: "1.5rem"
  space-8: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.emerald-signal}"
    textColor: "{colors.paper-surface}"
    rounded: "{rounded.sm}"
    padding: "0.45rem 0.9rem"
    height: "2.375rem"
  button-primary-hover:
    backgroundColor: "{colors.emerald-hover}"
  button-secondary:
    backgroundColor: "{colors.paper-surface}"
    textColor: "{colors.ink-carbon}"
    rounded: "{rounded.sm}"
    padding: "0.45rem 0.9rem"
    height: "2.375rem"
  button-active:
    backgroundColor: "{colors.ink-carbon}"
    textColor: "{colors.paper-surface}"
    rounded: "{rounded.sm}"
  omni-input:
    backgroundColor: "{colors.paper-ground}"
    textColor: "{colors.ink-carbon}"
    rounded: "{rounded.sm}"
    padding: "0 0.75rem"
    height: "2.625rem"
  preset-chip:
    backgroundColor: "{colors.paper-surface}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.pill}"
    padding: "0.35rem 0.85rem"
  preset-chip-active:
    backgroundColor: "{colors.ink-carbon}"
    textColor: "{colors.paper-surface}"
    rounded: "{rounded.pill}"
  card-surface:
    backgroundColor: "{colors.paper-surface}"
    textColor: "{colors.ink-carbon}"
    rounded: "{rounded.md}"
    padding: "1.25rem"
---

# Design System: FirstRun Studio

## Overview

**Creative North Star: "The Optical Instrument Press"**

FirstRun Studio is built around the clarity of a precision metrology bench on warm archival stock. Warm stone paper (`paper-ground`) separates cleanly from crisp white specimen sheets (`paper-surface`) using single-pixel architectural rules (`rule-hairline`) rather than decorative elevation blurs, keeping attention pinned on the live DOM proxy and statistical telemetry.

Where the interface leaves reading mode and enters inspection, it shifts cleanly into a localized dark optical instrument bay (`dark-surface` / `dark-inset`) for the F12 Designer Drawer. Signal Emerald (`emerald-signal`) serves exclusively as the commit and positive-lift indicator so statistical wins, primary actions, and focused targets cut through immediately without noisy gradients, neon glows, or decorative sci-fi chrome.

**Key Characteristics:**
- Warm archival paper ground framing crisp single-stroke white workspace containers.
- Deliberate polarity shift into a carbon-black optical drawer strictly for live DOM inspection and styling overrides.
- Signal Emerald reserved exclusively for primary actions, live sync readiness, and strictly positive Bayesian intervals.
- Tight geometric sans display type (`Archivo`) paired with neutral UI prose (`Schibsted Grotesk`) and tabular monospace (`JetBrains Mono`) telemetry.

## Colors

The palette balances warm low-glare studio paper with carbon-black structural ink and a disciplined emerald accent reserved for commit paths and verified lift.

### Primary
- **Signal Emerald** (`emerald-signal`): Primary submit CTAs ("Inspect & Mutate", "Flagsmith Live", "Save Custom Design"), active link/specimen URLs, focus rings, and Bayesian credible intervals strictly above zero lift.
- **Deep Emerald** (`emerald-hover`): Interactive hover and active darkening state on primary emerald buttons.
- **Optical Emerald** (`emerald-bright`): High-legibility accent reserved strictly for active tabs, labels, and selection highlights inside the dark carbon F12 drawer.
- **Emerald Paper Wash / Rule** (`emerald-tint`, `emerald-rule`): Subtle fill and border pairing for live sync armed badges and verified delivery states.

### Secondary
- **Caution Ochre** (`ochre-warn-bg`, `ochre-warn-rule`, `ochre-warn-ink`): Preview/offline notices and Bayesian credible intervals that still straddle zero lift (inconclusive traffic).
- **Diagnostic Vermilion** (`vermilion-err-bg`, `vermilion-err-rule`, `vermilion-err-ink`): Inline URL validation errors (`#url-validation-msg`), SSRF rejection notices, and negative lift alerts.

### Neutral
- **Warm Studio Paper & White Sheet** (`paper-ground`, `paper-surface`, `paper-tint`, `paper-tint-hover`): Layered archival studio canvas beneath crisp white working cards and quiet hover fills.
- **Architectural Hairline & Anchor** (`rule-hairline`, `rule-strong`): One-pixel borders separating specimen rows, table cells, and telemetry tiles without drop shadows.
- **Carbon Ink & Muted Graphites** (`ink-carbon`, `ink-secondary`, `ink-muted`): Primary headings, crisp data readouts, secondary descriptions, and metadata annotations.
- **Dark Optical Instrument Bay** (`dark-surface`, `dark-elevated`, `dark-inset`, `dark-rule`, `ink-on-dark`, `ink-muted-on-dark`): Scoped dark chrome used solely inside the F12 DOM Inspector Drawer.

### Named Rules
**The One-Signal Rule.** Reserve Signal Emerald strictly for primary actions, active arm/lift indicators, and focus states; secondary tools and presets stay monochrome paper and carbon so builders spot what actually commits or wins in a single glance.

**The Scoped Darkroom Rule.** Keep the global chrome light archival paper; confine dark carbon (`dark-surface`) strictly to the F12 DOM Inspector Drawer and live stream browser frame accents so DOM selection feels like an optical overlay on the page being inspected.

## Typography

**Display Font:** `Archivo` (variable self-hosted `.woff2`, fallback `ui-sans-serif, system-ui, sans-serif`)
**Body Font:** `Schibsted Grotesk` (variable self-hosted `.woff2`, fallback `ui-sans-serif, system-ui, -apple-system, sans-serif`)
**Label/Mono Font:** `JetBrains Mono` (variable self-hosted `.woff2`, fallback `ui-monospace, SFMono-Regular, Menlo, monospace`)

**Character:** Compact geometric letterforms in `Archivo` give headings editorial authority without width bloat, while `Schibsted Grotesk` sustains scannable long-form explanations and `JetBrains Mono` locks URLs, HTML tags, metrics, and experiment keys into alignment.

### Hierarchy
- **Display** (`700`, `clamp(1.65rem, 2.8vw, 2.35rem)`, `1.12` line-height, `-0.03em` tracking): Reserved strictly for the opening thesis headline (`#onboarding-heading`).
- **Headline** (`700`, `1.05rem`, `1.25` line-height, `-0.02em` tracking): Card and workspace section headings (`section-heading`).
- **Title** (`700`, `0.92rem`, `1.3` line-height): Mechanism titles, Specimen Library rows, and telemetry subpanel headings.
- **Body** (`400`, `0.9375rem`, `1.55` line-height, `58ch` max lead width): Instructional hints, mechanism descriptions, and prose summaries.
- **Label / Mono** (`600`, `0.72rem`, `1.2` line-height, `0.05em` tracking): Monospace mechanism keys (`SNAPSHOT`, `MUTATE`, `PROVE`), URLs, DOM element rows, ledger labels, and SVG chart axis ticks.

### Named Rules
**The Tabular Figures Rule.** Set `font-variant-numeric: tabular-nums` on every KPI ledger tile, stats table, and Bayesian probability readout so numbers never jitter between live refreshes.

## Layout

The workspace centers inside a single fluid container (`max-inline-size: 1480px`) with outer padding (`1.25rem`) and consistent `1.25rem` (`space-5`) vertical stacking rhythm between primary bands: sticky top bar, Command Bar (`JudgePresetBar`), Workspace (Landing 2-column split or Browser + Inspector split), and Telemetry & Bayesian Inference panel.

- **Landing Split:** Below `960px`, the thesis and Specimen Library stack cleanly; at `>= 960px`, they divide `1.05fr / 0.95fr` cleanly inside the first viewport (`1440x900` desktop and `390x844` mobile) with zero ornamental side-cards.
- **Live Workspace Split:** The proxy viewport occupies left prominence while the carbon F12 Designer drawer anchors on the right (`>= 1024px`) and stacks below on narrow screens without losing single-line header tab controls (`min-inline-size: 0`).
- **Telemetry Ledger & Insights Grid:** Five equal summary tiles reflow seamlessly via `repeat(auto-fit, minmax(135px, 1fr))` over `paper-ground` using hairline borders; below them, `insights-grid` splits `1.1fr / 0.9fr` (`>= 940px`) for the container-responsive attention table and Bayesian SVG forest plot.
- **Container Query Table Reflow:** At `@container (inline-size < 460px)`, `.stats-table` and its `caption` switch together to `display: block` stacked cards with `data-label` prefixes so narrow viewports never clip or scroll horizontally.

## Elevation & Depth

FirstRun Studio is architectural and flat by design: depth comes from alternating warm paper ground (`paper-ground`), white specimen surfaces (`paper-surface`), and `1px` solid hairlines (`rule-hairline`) rather than heavy drop shadows. Only the sticky header uses subtle translucent blur (`backdrop-filter: blur(8px)`) over scrolling content, and dark chrome establishes clear figure-ground contrast through polarity inversion alone.

### Named Rules
**The Zero-Shadow Rule.** Never add ambient drop shadows (`box-shadow` blur) to cards, chips, or ledger tiles at rest; use `1px solid` rules and clean surface contrast instead. Reserve zero-blur `1px` `box-shadow` offsets strictly where CSS Grid hairline cells must close trailing seams cleanly.

## Shapes

Corners follow a restrained three-step radius scale calibrated to functional hierarchy:
- **Outer Workspace Containers** (`12px` / `md`): Section cards, carbon F12 drawer, and browser viewport frame.
- **Interactive Controls & Specimen Lists** (`6px` / `sm`): Buttons, Omni URL input shell, telemetry ledger box, and inner subpanels.
- **Inline Code, Table Wrappers, Close Icons & Tags** (`4px` / `xs`): Tight utility badges and DOM code snippets.
- **Status Pills & Preset Chips** (`999px` / `pill`): Header visitor/status pills, AI provider badges, and filter/preset pills.

## Components

Every control maintains crisp keyboard `:focus-visible` outlines (`2px` `emerald-signal` offset `2px`) and minimum hit targets (`2rem–2.625rem`).

### Buttons
Minimal tactile buttons anchored on crisp surface fills and clean `160ms ease` color transitions without bounce transforms.
- **Shape:** Small control corners (`6px` / `sm`), compact inline row height (`2.375rem`, or `2rem` on `.btn-sm`).
- **Primary:** Solid `emerald-signal` fill with `paper-surface` white text and inline 15px crisp SVG icon (`padding: 0.45rem 0.9rem`).
- **Hover / Focus:** Shifts cleanly to `emerald-hover`; `:focus-visible` shows a crisp 2px emerald focus ring with `2px` offset.
- **Secondary & Active:** Secondary buttons use `paper-surface` fill with a `1px` `rule-hairline` stroke shifting to `paper-tint` and `rule-strong` on hover; pressed toggle states invert cleanly to solid `ink-carbon` (`btn-active`).

### Chips
Compact pill controls used for preset selection (hidden on landing to avoid duplicating the Specimen Library) and live environment status.
- **Style:** Full pill radius (`999px`), `1px` `rule-hairline` border on `paper-surface`, medium secondary label text.
- **State:** Active preset flips cleanly to solid `ink-carbon` fill with `paper-surface` white text.

### Cards / Containers
Unadorned architectural plates on `paper-surface` separated cleanly across the studio canvas.
- **Corner Style:** Medium container radius (`12px` / `md`).
- **Background:** Crisp `paper-surface` against `paper-ground`.
- **Shadow Strategy:** Zero ambient blur; crisp `1px solid rule-hairline`.
- **Internal Padding:** Responsive padding stepping from `0.75rem` (`space-3`) on phones to `1.25rem` (`space-5`) at `>= 640px`.

### Inputs / Fields
Monospace precision fields built to frame URLs, HTML payloads, and CSS selectors without visual clutter.
- **Style:** `paper-ground` fill nested inside a `1px` `rule-hairline` border (`6px` / `sm` radius, `2.625rem` minimum height on the Omni URL input).
- **Focus:** Smooth transition to `paper-surface` background with `emerald-signal` stroke and `2px` `:focus-visible` ring (`:has(.omni-input:focus-visible)`).
- **Error:** Inline `#url-validation-msg` message beneath the shell rendered in bold `vermilion-err-ink`.

### Navigation
Sticky full-bleed header bar anchored cleanly above the Command Bar without competing tab noise.
- **Style & Typography:** Brand mark (`IconBrandLogo`), bold `Archivo` title, pill tags (`Experiment Lab`, visitor identity, Flagsmith link state), and compact `New Visitor` reset button; wraps gracefully onto balanced rows at `375px` mobile without horizontal overflow.

### Optical F12 Inspector Drawer & Bayesian Forest Plot
Signature pairing defining FirstRun Studio's workflow: on the canvas, interactive DOM inspection lives inside the carbon-black drawer (`Pick`, `Elements`, `AI & Sync`, `Console (N)` fitted on one line down to `375px`); below it, Bayesian lift renders both probability bars and an explicit SVG 95% Credible Interval Forest Plot (`-25% / 0% / +25% / +50%` dashed zero line, emerald above zero, ochre crossing zero).

## Do's and Don'ts

### Do:
- **Do** validate empty or invalid URLs with crisp inline feedback (`#url-validation-msg`) directly below the input without shifting cards awkwardly.
- **Do** include `caption` inside container-query block reflow (`@container (inline-size < 460px)`) whenever a data table switches to stacked cards on mobile.
- **Do** self-host every font weight cleanly in `/fonts/` (`font-display: swap`) so offline and restricted proxy environments render identically to local builds.
- **Do** suppress Flagsmith requests to loopback (`localhost` / `127.0.0.1`) automatically when running on a remote deployment host so visitor consoles remain error-free.

### Don't:
- **Don't** add glowing neon shadows, gradient fills, dark hero slabs, or floating 3-column icon+heading marketing cards above the workspace fold.
- **Don't** duplicate preset selection controls when `EmptyWorkspaceState` already presents the Specimen Library on landing.
- **Don't** rely on `gap: 1px` plus an accent background on wrapping CSS Grid ribbons (like `.telemetry-ledger`) where odd item counts leave an empty trailing dark block on 2-column mobile.
- **Don't** emit bare ungrounded percentages or unverified decorative metrics above the fold.
