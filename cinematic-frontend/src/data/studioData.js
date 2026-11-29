export const STUDIO_URL =
  import.meta.env.VITE_STUDIO_URL ||
  (typeof window !== 'undefined' && window.location.port === '5174'
    ? 'http://localhost:5173/studio'
    : '/studio');

export const TELEMETRY_FEED = [
  {
    date: '2026.11.29',
    tag: 'CORE / ENGINE',
    text: 'FirstRun Studio v2 · SSRF-safe HTML proxy, <base> rewriting, and CSP stripping for live URL testing.',
  },
  {
    date: '2026.11.24',
    tag: 'FLAGSMITH / SYNC',
    text: 'Deterministic identity hashing & Flagsmith trait sync shipped with zero-redeploy variant overrides.',
  },
  {
    date: '2026.11.18',
    tag: 'BAYESIAN / PROOF',
    text: 'Real-time posterior exposure vs conversion engine computing 95% credible intervals per variant.',
  },
];

export const WORKFLOW_MODULES = [
  {
    id: 'proxy',
    index: '01',
    date: '2026.11.29',
    kicker: 'STAGE 01 / LIVE URL PROXY',
    title: 'Proxy Any Live Webpage Safely',
    summary:
      'Enter any public URL. FirstRun snapshots the DOM server-side, blocks private & metadata IPs, strips X-Frame-Options and restrictive CSP headers, and injects an isolated experimentation bridge.',
    tags: ['SSRF Guard', 'HTML Rewrite', 'Zero Origin Edits'],
    palette: ['#c7f55d', '#6ef3ff'],
    demoQuery: '',
  },
  {
    id: 'variants',
    index: '02',
    date: '2026.11.24',
    kicker: 'STAGE 02 / AI SYNTHESIS',
    title: 'Fork Control, Variant B & C Instantly',
    summary:
      'Extracts headline hierarchy, primary calls-to-action, and DOM signals automatically to propose distinct conversion hypotheses tailored to your real page.',
    tags: ['DOM Extraction', 'Multi-Variant AI', 'Heuristic Fallback'],
    palette: ['#72e9ff', '#b47eff'],
    demoQuery: '',
  },
  {
    id: 'inspector',
    index: '03',
    date: '2026.11.19',
    kicker: 'STAGE 03 / F12 INSPECTOR',
    title: 'Edit Typography & Contrast Directly',
    summary:
      'Toggle F12 visual pick mode directly over the proxied viewport. Click any node to tune copy, color contrast, spacing, or section emphasis visually without pushing code.',
    tags: ['Click-to-Pick', 'Live CSS Patch', 'Side-by-Side Diff'],
    palette: ['#c7f55d', '#ffffff'],
    demoQuery: '',
  },
  {
    id: 'flagsmith',
    index: '04',
    date: '2026.11.14',
    kicker: 'STAGE 04 / FLAGSMITH CONTROL',
    title: 'Deterministic Bucketing & Remote Flags',
    summary:
      'Sync experiment configurations straight to Flagsmith flags and splits. Anonymous visitor IDs hash consistently into Control, Variant B, or Variant C with zero flicker.',
    tags: ['Flagsmith SDK', 'Trait Rules', 'Identity Rotation'],
    palette: ['#9f7aea', '#5ef2c8'],
    demoQuery: '?demo=flagsmith-docs',
  },
  {
    id: 'bayesian',
    index: '05',
    date: '2026.11.09',
    kicker: 'STAGE 05 / SIGNAL & SANDBOXES',
    title: 'Prove Lift With Bayesian Confidence',
    summary:
      'Track exposures and conversion goals live to measure credible lift intervals—and test prebuilt sandboxes like StreamFlix or Docs Lab in a single click.',
    tags: ['Credible Intervals', 'StreamFlix Sandbox', 'Docs Lab'],
    palette: ['#c7f55d', '#58b4ff'],
    demoQuery: '?demo=streamflix',
  },
];

export const ARCHITECTURE_PILLARS = [
  {
    code: 'SYS.01',
    name: 'Server-Side Proxy & Bridge',
    description:
      'Rewrites upstream HTML securely with <base> URL resolution, strips restrictive frame policies, and mounts postMessage selector highlighting.',
    metric: '< 18ms rewrite',
  },
  {
    code: 'SYS.02',
    name: 'Visual F12 Variant Authoring',
    description:
      'Inspect live DOM trees in real time, fork multiple variant trees simultaneously, and persist overrides right into your studio experiment store.',
    metric: 'Control · B · C',
  },
  {
    code: 'SYS.03',
    name: 'Flagsmith & Bayesian Proof',
    description:
      'Bind UI mutations directly to Flagsmith remote flags and evaluate conversion probabilities using live beta-posterior credible intervals.',
    metric: '95% Credible CI',
  },
];

export const SECTION_LINKS = [
  { id: 'top', rail: 'TOP' },
  { id: 'workflow', rail: 'WORK' },
  { id: 'about', rail: 'ABOUT' },
  { id: 'engine', rail: 'ENGINE' },
  { id: 'launch', rail: 'LAUNCH' },
];
