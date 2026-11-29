import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'firstrun-proxy-test-'));
process.env.FIRSTRUN_DATA_DIR = testDataDir;
test.after(() => {
  fs.rmSync(testDataDir, { recursive: true, force: true });
});

import { isPrivateIp, normalizeTargetUrl, assertSafePublicUrl } from '../src/ssrfGuard.js';
import { analyzeAndSuggestVariants } from '../src/pageAnalyzer.js';
import { rewriteProxiedHtml } from '../src/htmlProxy.js';
import { generateAiVariantSuggestions } from '../src/aiVariants.js';
import { parseFlagsmithResultsPayload } from '../src/flagsmithAdmin.js';
import { createApp } from '../src/app.js';

test('ssrfGuard blocks private, loopback, and metadata IPs', async () => {
  assert.equal(isPrivateIp('127.0.0.1'), true);
  assert.equal(isPrivateIp('10.0.0.5'), true);
  assert.equal(isPrivateIp('172.16.0.1'), true);
  assert.equal(isPrivateIp('192.168.1.10'), true);
  assert.equal(isPrivateIp('169.254.169.254'), true);
  assert.equal(isPrivateIp('::1'), true);
  assert.equal(isPrivateIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateIp('93.184.216.34'), false);

  assert.equal(normalizeTargetUrl('example.com').toString(), 'https://example.com/');
  await assert.rejects(() => assertSafePublicUrl('http://localhost:8000'), /Blocked non-public/);
  await assert.rejects(() => assertSafePublicUrl('http://127.0.0.1:3001'), /Blocked private/);
  await assert.rejects(() => assertSafePublicUrl('ftp://example.com'), /Only http/);
  await assert.rejects(() => assertSafePublicUrl('javascript:alert(1)'), /Only http/);
});

test('pageAnalyzer extracts DOM signals, sections, and suggests Control, Variant B, and Variant C', () => {
  const sampleHtml = `
    <html>
      <head><title>Acme Cloud Docs</title><meta name="description" content="Deploy APIs fast"></head>
      <body>
        <header id="hero-header"><h1 id="hero-title">Acme Cloud Documentation</h1><p>Ship flags in minutes.</p><a href="/quickstart" class="btn primary">Learn more</a></header>
        <section id="middle-bloat"><h2>Extra Details</h2><p>Long secondary text block here.</p></section>
      </body>
    </html>
  `;

  const result = analyzeAndSuggestVariants(sampleHtml, 'https://docs.acme.test/');
  assert.equal(result.summary.title, 'Acme Cloud Docs');
  assert.equal(result.summary.h1, 'Acme Cloud Documentation');
  assert.equal(result.summary.subheadline, 'Ship flags in minutes.');
  assert.equal(result.summary.ctas[0].text, 'Learn more');
  assert.equal(result.variants.control.headlineText, '');
  assert.match(result.variants.prefilled.headlineText, /Start in 60 Seconds/);
  assert.equal(result.variants.prefilled.ctaText, 'Start Interactive Guide →');
  assert.deepEqual(result.variants.variant_c.removeSelectors, ['#middle-bloat']);
});

test('pageAnalyzer strips inline <style> tags and prioritizes hero CTAs over nav buttons', () => {
  const googleLike = `
    <html><head><title>Search Engine</title></head><body>
      <nav><button>Menu</button><a href="/apps">Google apps</a></nav>
      <main>
        <button><style>.css-rule{display:none}</style>Get Started</button>
        <form><input type="submit" name="btnK" value="Google Search" /></form>
      </main>
    </body></html>
  `;
  const result = analyzeAndSuggestVariants(googleLike, 'https://www.google.com/');
  assert.equal(result.summary.ctas[0].text, 'Get Started');
  assert.equal(result.summary.ctas[1].text, 'Google Search');
  assert.equal(result.summary.ctas[1].selector, 'input[name="btnK"]');
});

test('parseFlagsmithResultsPayload computes CI, crossesZero, and guardrail metrics', () => {
  const parsed = parseFlagsmithResultsPayload({
    rawResults: {
      results: {
        as_of: '2026-11-26T12:55:59Z',
        payload: {
          srm_p_value: 0.72,
          metrics: [
            {
              metric_id: 3,
              variants: { control: { n: 99, sum: 48 }, Variant_1: { n: 103, sum: 84 } },
              inference: { Variant_1: { lift: 0.682, ci_low: 0.305, ci_high: 1.058, chance_to_win: 0.999 } },
            },
            {
              metric_id: 4,
              variants: { control: { n: 50, sum: 2500 }, Variant_1: { n: 50, sum: 2400 } },
              inference: { Variant_1: { lift: -0.04, ci_low: -0.15, ci_high: 0.08, chance_to_win: 0.25 } },
            },
          ],
        },
      },
    },
    experimentDetails: {
      metrics: [
        { metric: 3, metric_name: 'first_request_success', aggregation: 'occurrence' },
        { metric: 4, metric_name: 'max_scroll_pct', aggregation: 'mean' },
      ],
    },
  });
  assert.equal(parsed.metrics.length, 2);
  assert.equal(parsed.metrics[0].role, 'primary');
  assert.equal(parsed.metrics[0].variants[1].crossesZero, false);
  assert.equal(parsed.metrics[1].role, 'guardrail');
  assert.equal(parsed.metrics[1].variants[1].crossesZero, true);
});

test('missing Flagsmith inference stays pending and only control is baseline', () => {
  const parsed = parseFlagsmithResultsPayload({
    rawResults: { results: { payload: { metrics: [{ metric_id: 1, variants: {
      control: { n: 37, sum: 10 }, variant_b: { n: 34, sum: 14 },
    }, inference: { variant_b: null } }] } } },
    experimentDetails: { metrics: [{ metric: 1, metric_name: 'conversion', aggregation: 'occurrence' }] },
  });
  const [control, variant] = parsed.metrics[0].variants;
  assert.equal(control.isBaseline, true);
  assert.equal(variant.isBaseline, false);
  assert.equal(variant.ciLowPct, null);
  assert.equal(variant.chanceToWinPct, null);
});

test('aiVariants falls back gracefully to heuristic mode without LLM key', async () => {
  const analysis = analyzeAndSuggestVariants(
    '<html><head><title>Demo</title></head><body><h1>Hello World</h1><a href="/go" class="btn">Start</a></body></html>',
    'https://example.com/',
  );
  const res = await generateAiVariantSuggestions({
    targetUrl: 'https://example.com/',
    analysis,
    env: {},
  });
  assert.equal(res.generatedBy, 'heuristic');
  assert.ok(res.variants.prefilled.headlineText);
});

test('rewriteProxiedHtml injects <base>, strips meta CSP, and embeds runtime script safely', () => {
  const rawHtml = `
    <html>
      <head>
        <meta http-equiv="Content-Security-Policy" content="default-src 'self'">
        <link rel="stylesheet" href="/app.css">
      </head>
      <body><h1>Hello</h1></body>
    </html>
  `;

  const rewritten = rewriteProxiedHtml({
    html: rawHtml,
    finalUrl: 'https://example.com/guide',
    experimentId: 'exp_abc',
    variantKey: 'prefilled',
    variantConfig: {
      headlineText: 'Test </script><script>alert(1)</script>',
      removeSelectors: ['#noise'],
      customPatches: [
        { selector: 'h1', text: 'Custom', backgroundColor: '#0f766e', borderRadius: '999px' },
      ],
    },
    visitorId: 'anon_123',
    trackEndpoint: '/api/experiment/track',
    pickMode: true,
  });

  assert.ok(rewritten.includes('<base href="https://example.com/guide">'));
  assert.ok(!rewritten.includes('Content-Security-Policy'));
  assert.ok(rewritten.includes('data-firstrun-runtime="1"'));
  assert.ok(rewritten.includes('"pickMode":true'));
  assert.ok(rewritten.includes('FIRSTRUN_LIVE_PATCH'));
  assert.ok(rewritten.includes('#0f766e'));
  assert.ok(!rewritten.includes('</script><script>alert(1)</script>'));

  // Compile injected script in Node vm to guarantee zero regex/escape SyntaxErrors.
  const match = rewritten.match(/<script data-firstrun-runtime="1">([\s\S]*?)<\/script>/);
  assert.ok(match && match[1]);
  assert.doesNotThrow(() => new vm.Script(match[1]));
});

test('experiment snapshot, StreamFlix preset, attention tracking, and proxy routes work end-to-end', async () => {
  const fakeHtml = '<html><head><title>Live Demo</title></head><body><h1>Welcome</h1><a href="/go" class="btn">Get Started</a></body></html>';
  let fetchCount = 0;
  const app = createApp({
    pageFetcher: async (url) => {
      fetchCount += 1;
      return {
        status: 200,
        finalUrl: url,
        contentType: 'text/html; charset=utf-8',
        buffer: Buffer.from(fakeHtml, 'utf8'),
      };
    },
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const statusRes = await fetch(`${baseUrl}/api/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = await statusRes.json();
    assert.equal(statusJson.ok, true);

    // 1. Built-in StreamFlix preset needs zero external fetch
    const streamRes = await fetch(`${baseUrl}/api/experiments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presetId: 'streamflix-demo' }),
    });
    assert.equal(streamRes.status, 201);
    const streamJson = await streamRes.json();
    assert.equal(streamJson.experiment.hasSnapshot, true);
    assert.equal(fetchCount, 0);

    // 2. External URL creates a cached snapshot (fetched once, served from disk thereafter)
    const createRes = await fetch(`${baseUrl}/api/experiments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com' }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    const expId = created.experiment.id;
    assert.equal(fetchCount, 1);

    const updatedVariants = structuredClone(created.experiment.variants);
    updatedVariants.prefilled.headlineText = 'Custom Headline Override';
    await fetch(`${baseUrl}/api/experiments/${expId}/variants`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variants: updatedVariants }),
    });

    const proxyRes = await fetch(`${baseUrl}/api/proxy?experimentId=${expId}&variant=prefilled`);
    assert.equal(proxyRes.status, 200);
    assert.equal(proxyRes.headers.get('x-frame-options'), null);
    assert.equal(fetchCount, 1); // Served from cached snapshot!
    const html = await proxyRes.text();
    assert.ok(html.includes('Custom Headline Override'));

    // 3. Record attention event & read Bayesian/attention summary
    const attRes = await fetch(`${baseUrl}/api/experiment/attention`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        experimentId: expId,
        variantKey: 'prefilled',
        eventType: 'cta_click',
        selector: 'a.btn',
        label: 'Get Started',
        elapsedMs: 2400,
      }),
    });
    assert.equal(attRes.status, 200);

    const bayesianRes = await fetch(`${baseUrl}/api/experiments/${expId}/bayesian`);
    assert.equal(bayesianRes.status, 200);
    const bayesianJson = await bayesianRes.json();
    assert.equal(bayesianJson.attention.variants.prefilled.clicks, 1);
    assert.equal(bayesianJson.attention.topElements[0].selector, 'a.btn');

    // 4. Same-origin Flagsmith SDK proxy enforces strict public SDK allowlist (blocks Admin paths)
    const blockedAdminRes = await fetch(`${baseUrl}/api/flagsmith-sdk/projects/1/features/`);
    assert.equal(blockedAdminRes.status, 403);
    const blockedEventsGet = await fetch(`${baseUrl}/api/flagsmith-events/v1/events`);
    assert.equal(blockedEventsGet.status, 403);

    // 5. Observed CTR stays bounded <= 100% when one page view clicks multiple times or fires element_click
    await fetch(`${baseUrl}/api/experiment/attention`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        experimentId: expId,
        variantKey: 'variant_c',
        eventType: 'page_view',
        viewId: 'view_single_1',
      }),
    });
    for (let i = 0; i < 4; i += 1) {
      await fetch(`${baseUrl}/api/experiment/attention`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experimentId: expId,
          variantKey: 'variant_c',
          eventType: 'cta_click',
          selector: '#hero-cta',
          label: 'Claim Trial',
          elapsedMs: 1200 + i * 200,
          viewId: 'view_single_1',
        }),
      });
    }
    await fetch(`${baseUrl}/api/experiment/attention`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        experimentId: expId,
        variantKey: 'variant_c',
        eventType: 'element_click',
        selector: 'a[href="#signin"]',
        label: 'Sign In',
        viewId: 'view_single_1',
      }),
    });

    const ctrCheckRes = await fetch(`${baseUrl}/api/experiments/${expId}/bayesian`);
    const ctrCheckJson = await ctrCheckRes.json();
    const vcStats = ctrCheckJson.attention.variants.variant_c;
    assert.equal(vcStats.views, 1);
    assert.equal(vcStats.conversions, 1);
    assert.equal(vcStats.ctrPct, 100);

    // 6. Seeded StreamFlix demo (exp_0c4fbf46) is always resolvable with Flagsmith Exp #2969 & CTR <= 100%
    const seedRes = await fetch(`${baseUrl}/api/experiments/exp_0c4fbf46`);
    assert.equal(seedRes.status, 200);
    const seedJson = await seedRes.json();
    assert.equal(seedJson.experiment.flagsmithSync?.flagsmithExperimentId, 2969);
    const seedBayRes = await fetch(`${baseUrl}/api/experiments/exp_0c4fbf46/bayesian`);
    const seedBayJson = await seedBayRes.json();
    for (const vStat of Object.values(seedBayJson.attention.variants)) {
      assert.ok(vStat.ctrPct <= 100);
      assert.ok(vStat.conversions <= vStat.views);
    }
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
