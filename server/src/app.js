import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateDemoRequest } from './validation.js';
import { fetchPublicPage, rewriteProxiedHtml } from './htmlProxy.js';
import { analyzeAndSuggestVariants } from './pageAnalyzer.js';
import { STREAMFLIX_HTML } from './streamflixTemplate.js';
import { detectLlmProvider, generateAiVariantSuggestions } from './aiVariants.js';
import {
  checkFlagsmithConnectivity,
  fetchFlagsmithBayesianResults,
  getAdminSyncStatus,
  syncExperimentToFlagsmith,
} from './flagsmithAdmin.js';
import {
  createExperiment,
  getAttentionSummary,
  getExperiment,
  getExperimentSnapshot,
  JUDGE_PRESETS,
  recordAttentionEvent,
  updateExperimentFlagsmithSync,
  updateExperimentVariants,
} from './experimentStore.js';
import {
  evaluateFlagForVisitor,
  trackConversionForVisitor,
} from './flagsmithBridge.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '../../client/dist');
const cinematicDistDir = path.resolve(__dirname, '../../cinematic-frontend/dist');

function logSecondaryTelemetry(req, outcome, code = null) {
  const anonId = req.get('x-firstrun-anon-id') || 'unknown';
  const variant = req.get('x-firstrun-variant') || 'unknown';
  const elapsedMs = Number(req.get('x-firstrun-elapsed-ms'));

  console.log(
    JSON.stringify({
      type: 'secondary_app_log',
      timestamp: new Date().toISOString(),
      anonId,
      variant,
      outcome,
      code,
      elapsedMs: Number.isFinite(elapsedMs) ? elapsedMs : null,
    }),
  );
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function sendProxyResponse({
  res,
  htmlString,
  binaryBuffer = null,
  contentType = 'text/html; charset=utf-8',
  status = 200,
  finalUrl,
  experimentId,
  variantKey,
  variantConfig,
  visitorId = null,
  trackEndpoint = null,
  pickMode = false,
  overlayElements = [],
}) {
  res.removeHeader('X-Frame-Options');
  res.removeHeader('Content-Security-Policy');
  res.setHeader('Cache-Control', 'no-store');

  if (contentType.toLowerCase().includes('text/html') && htmlString !== null) {
    const rewritten = rewriteProxiedHtml({
      html: htmlString,
      finalUrl,
      experimentId,
      variantKey,
      variantConfig,
      visitorId,
      trackEndpoint,
      pickMode,
      overlayElements,
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(rewritten);
  }

  res.setHeader('Content-Type', contentType);
  return res.status(status).send(binaryBuffer);
}

/**
 * Creates the Express application with snapshot-first Live-Site Proxy,
 * AI CRO variant suggestions, Flagsmith Management API sync, and attention telemetry.
 */
export function createApp({ pageFetcher = fetchPublicPage, aiGenerator = generateAiVariantSuggestions } = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      logSecondaryTelemetry(req, 'error', 'MALFORMED_JSON');
      return res.status(400).json({
        ok: false,
        code: 'MALFORMED_JSON',
        message: 'Request body is not valid JSON.',
        hint: 'Check quotes, commas, and braces: {"project": "firstrun", "action": "ping"}.',
      });
    }
    return next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'firstrun-demo-api' });
  });

  app.get('/api/status', async (_req, res) => {
    const llm = detectLlmProvider();
    const probe = await checkFlagsmithConnectivity();
    res.json({
      ok: true,
      llmProvider: llm.provider,
      flagsmithAdminConfigured: probe.adminConfigured,
      flagsmithAdminReachable: probe.adminReachable,
      flagsmithSdkConfigured: probe.sdkConfigured,
      flagsmithSdkReachable: probe.sdkReachable,
      flagsmithReachableError: probe.reachableError,
    });
  });

  app.use('/api/flagsmith-sdk', async (req, res) => {
    try {
      if (!/^\/(flags|identities|traits|analytics\/flags)(\/|$)/.test(req.path)) {
        return res.status(403).json({ error: 'Only public Flagsmith SDK paths are allowed.' });
      }
      const upstreamBase = (
        process.env.VITE_FLAGSMITH_API_URL || 'https://edge.api.flagsmith.com/api/v1/'
      )
        .trim()
        .replace(/\/$/, '');
      const targetUrl = `${upstreamBase}${req.url}`;
      const headers = { Accept: 'application/json' };
      const envKey = req.get('x-environment-key') || (process.env.VITE_FLAGSMITH_ENV_KEY || '').trim();
      if (envKey) headers['X-Environment-Key'] = envKey;
      const sdkUa = req.get('flagsmith-sdk-user-agent');
      if (sdkUa) headers['Flagsmith-SDK-User-Agent'] = sdkUa;
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        headers['Content-Type'] = 'application/json';
      }

      const upstream = await fetch(targetUrl, {
        method: req.method,
        signal: AbortSignal.timeout(8000),
        headers,
        body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body || {}) : undefined,
      });
      const text = await upstream.text();
      const ct = upstream.headers.get('content-type') || 'application/json';
      res.setHeader('Content-Type', ct);
      return res.status(upstream.status).send(text);
    } catch (err) {
      return res.status(502).json({
        error: err?.message || 'Unable to reach Flagsmith SDK upstream.',
      });
    }
  });

  app.use('/api/flagsmith-events', async (req, res) => {
    try {
      if (req.method !== 'POST' || !/^\/v1\/events(\/|$)/.test(req.path)) {
        return res.status(403).json({ error: 'Only POST /v1/events is allowed.' });
      }
      const upstreamBase = (
        process.env.VITE_FLAGSMITH_EVENTS_API_URL || 'https://events.api.flagsmith.com/'
      )
        .trim()
        .replace(/\/$/, '');
      const targetUrl = `${upstreamBase}${req.url}`;
      const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      };
      const envKey = req.get('x-environment-key') || (process.env.VITE_FLAGSMITH_ENV_KEY || '').trim();
      if (envKey) headers['X-Environment-Key'] = envKey;
      const sdkUa = req.get('flagsmith-sdk-user-agent');
      if (sdkUa) headers['Flagsmith-SDK-User-Agent'] = sdkUa;

      const upstream = await fetch(targetUrl, {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers,
        body: JSON.stringify(req.body || {}),
      });
      const text = await upstream.text();
      const ct = upstream.headers.get('content-type') || 'application/json';
      res.setHeader('Content-Type', ct);
      return res.status(upstream.status).send(text);
    } catch (err) {
      return res.status(502).json({
        error: err?.message || 'Unable to reach Flagsmith Events upstream.',
      });
    }
  });

  app.get('/api/presets', (_req, res) => {
    res.json({ ok: true, presets: JUDGE_PRESETS });
  });

  app.post('/api/experiments', async (req, res) => {
    try {
      const presetId = req.body?.presetId || null;
      const customHtml = typeof req.body?.html === 'string' ? req.body.html.trim() : '';
      let targetUrl = req.body?.url;

      let html = '';
      let finalUrl = '';

      if (customHtml) {
        html = customHtml;
        finalUrl = targetUrl || 'https://custom-snapshot.example.test/';
      } else if (
        presetId === 'streamflix-demo' ||
        (typeof targetUrl === 'string' && targetUrl.includes('streamflix.example.test'))
      ) {
        html = STREAMFLIX_HTML;
        finalUrl = 'https://streamflix.example.test/';
      } else {
        if (!targetUrl && presetId) {
          const preset = JUDGE_PRESETS.find((p) => p.id === presetId);
          if (!preset) {
            return res.status(404).json({ ok: false, message: `Unknown preset: ${presetId}` });
          }
          targetUrl = preset.targetUrl;
        }

        const fetched = await pageFetcher(targetUrl);
        if (!fetched.contentType.toLowerCase().includes('text/html')) {
          return res.status(400).json({
            ok: false,
            message: `URL returned "${fetched.contentType}" instead of an HTML web page.`,
          });
        }
        html = fetched.buffer.toString('utf8');
        finalUrl = fetched.finalUrl;
      }

      const analysis = analyzeAndSuggestVariants(html, finalUrl);
      const aiResult = await aiGenerator({ targetUrl: finalUrl, analysis });

      let experiment = createExperiment({
        targetUrl: finalUrl,
        analysis,
        variants: aiResult.variants,
        snapshotHtml: html,
        generatedBy: aiResult.generatedBy,
        aiNote: aiResult.aiNote,
        presetId,
      });

      let flagsmithSyncError = null;
      if (getAdminSyncStatus().adminConfigured && req.body?.autoSyncFlagsmith !== false) {
        try {
          const syncInfo = await syncExperimentToFlagsmith({ experiment });
          experiment = updateExperimentFlagsmithSync(experiment.id, syncInfo);
        } catch (syncErr) {
          flagsmithSyncError = syncErr?.message || 'Flagsmith auto-sync failed.';
        }
      }

      return res.status(201).json({ ok: true, experiment, flagsmithSyncError });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        message: err?.message || 'Failed to inspect target website.',
      });
    }
  });

  app.get('/api/experiments/:id', (req, res) => {
    const experiment = getExperiment(req.params.id);
    if (!experiment) {
      return res.status(404).json({ ok: false, message: 'Experiment not found.' });
    }
    return res.json({ ok: true, experiment });
  });

  app.put('/api/experiments/:id/variants', (req, res) => {
    const existing = getExperiment(req.params.id);
    if (!existing) {
      return res.status(404).json({ ok: false, message: 'Experiment not found.' });
    }
    if (!req.body?.variants || typeof req.body.variants !== 'object') {
      return res.status(400).json({ ok: false, message: 'Missing variants object.' });
    }
    const updated = updateExperimentVariants(req.params.id, req.body.variants);
    return res.json({ ok: true, experiment: updated });
  });

  app.post('/api/experiments/:id/ai-regenerate', async (req, res) => {
    const existing = getExperiment(req.params.id);
    if (!existing) {
      return res.status(404).json({ ok: false, message: 'Experiment not found.' });
    }
    const snapshotHtml = getExperimentSnapshot(existing.id);
    if (!snapshotHtml) {
      return res.status(400).json({ ok: false, message: 'No HTML snapshot available for this experiment.' });
    }
    const analysis = analyzeAndSuggestVariants(snapshotHtml, existing.targetUrl);
    const aiResult = await aiGenerator({ targetUrl: existing.targetUrl, analysis });
    const updated = updateExperimentVariants(existing.id, aiResult.variants, {
      generatedBy: aiResult.generatedBy,
      aiNote: aiResult.aiNote,
    });
    return res.json({ ok: true, experiment: updated });
  });

  app.post('/api/experiments/:id/sync-flagsmith', async (req, res) => {
    try {
      const existing = getExperiment(req.params.id);
      if (!existing) {
        return res.status(404).json({ ok: false, message: 'Experiment not found.' });
      }
      const syncInfo = await syncExperimentToFlagsmith({ experiment: existing });
      const updated = updateExperimentFlagsmithSync(existing.id, syncInfo);
      return res.json({ ok: true, syncInfo, experiment: updated });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        message: err?.message || 'Flagsmith sync failed.',
      });
    }
  });

  app.get('/api/experiments/:id/bayesian', async (req, res) => {
    try {
      const existing = getExperiment(req.params.id);
      if (!existing) {
        return res.status(404).json({ ok: false, message: 'Experiment not found.' });
      }
      const refresh = req.query.refresh === '1';
      const attention = getAttentionSummary(existing.id);
      const bayesian = await fetchFlagsmithBayesianResults({
        flagsmithExperimentId: existing.flagsmithSync?.flagsmithExperimentId,
        refresh,
      });
      return res.json({ ok: true, bayesian, attention });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        message: err?.message || 'Failed to read Bayesian results.',
      });
    }
  });

  app.get('/api/proxy', async (req, res) => {
    try {
      const experimentId = String(req.query.experimentId || '').trim();
      const requestedVariant = String(req.query.variant || 'control').trim();
      const pickMode = req.query.pick === '1';
      const showOverlay = req.query.overlay === '1';
      const liveFetch = req.query.liveFetch === '1';
      const experiment = experimentId ? getExperiment(experimentId) : null;

      const snapshotHtml = experiment && !liveFetch ? getExperimentSnapshot(experiment.id) : null;
      const overlayElements =
        showOverlay && experiment ? getAttentionSummary(experiment.id).topElements : [];

      if (snapshotHtml) {
        const variantConfig =
          experiment?.variants?.[requestedVariant] || experiment?.variants?.control || {};
        return sendProxyResponse({
          res,
          htmlString: snapshotHtml,
          finalUrl: experiment.targetUrl,
          experimentId: experiment.id,
          variantKey: requestedVariant,
          variantConfig,
          pickMode,
          overlayElements,
        });
      }

      const targetUrl = experiment?.targetUrl || String(req.query.url || '').trim();
      if (!targetUrl) {
        return res.status(400).json({ ok: false, message: 'Missing target url or experimentId.' });
      }

      const fetched = await pageFetcher(targetUrl);
      const variantConfig =
        experiment?.variants?.[requestedVariant] || experiment?.variants?.control || {};

      return sendProxyResponse({
        res,
        htmlString: fetched.contentType.toLowerCase().includes('text/html')
          ? fetched.buffer.toString('utf8')
          : null,
        binaryBuffer: fetched.buffer,
        contentType: fetched.contentType,
        status: fetched.status,
        finalUrl: fetched.finalUrl,
        experimentId: experiment?.id || null,
        variantKey: requestedVariant,
        variantConfig,
        pickMode,
        overlayElements,
      });
    } catch (err) {
      return res.status(400).send(
        `<html><body style="font-family:'SF Pro Display','SF Pro Text',-apple-system,BlinkMacSystemFont,sans-serif;padding:24px;"><h2>Proxy Load Error</h2><p>${String(err?.message || 'Unable to load site.')}</p></body></html>`,
      );
    }
  });

  app.get('/live/:id', async (req, res) => {
    try {
      const experiment = getExperiment(req.params.id);
      if (!experiment) {
        return res.status(404).send('Experiment not found.');
      }

      const cookies = parseCookies(req.headers.cookie);
      let visitorId = cookies.firstrun_live_visitor;
      if (!visitorId || req.query.fresh === '1') {
        visitorId = `anon_${crypto.randomUUID()}`;
        res.setHeader(
          'Set-Cookie',
          `firstrun_live_visitor=${encodeURIComponent(visitorId)}; Path=/; SameSite=Lax`,
        );
      }

      const evalResult = await evaluateFlagForVisitor({
        visitorId,
        flagKey: experiment.flagKey,
      });
      const variantKey = evalResult.variantKey;
      const variantConfig =
        experiment.variants?.[variantKey] || experiment.variants?.control || {};

      const snapshotHtml = getExperimentSnapshot(experiment.id);
      if (snapshotHtml) {
        return sendProxyResponse({
          res,
          htmlString: snapshotHtml,
          finalUrl: experiment.targetUrl,
          experimentId: experiment.id,
          variantKey,
          variantConfig,
          visitorId,
          trackEndpoint: '/api/experiment/track',
        });
      }

      const fetched = await pageFetcher(experiment.targetUrl);
      return sendProxyResponse({
        res,
        htmlString: fetched.contentType.toLowerCase().includes('text/html')
          ? fetched.buffer.toString('utf8')
          : null,
        binaryBuffer: fetched.buffer,
        contentType: fetched.contentType,
        status: fetched.status,
        finalUrl: fetched.finalUrl,
        experimentId: experiment.id,
        variantKey,
        variantConfig,
        visitorId,
        trackEndpoint: '/api/experiment/track',
      });
    } catch (err) {
      return res.status(500).send(`Live experiment proxy failed: ${err?.message || 'error'}`);
    }
  });

  app.post('/api/experiment/attention', (req, res) => {
    const summary = recordAttentionEvent(req.body || {});
    if (!summary) {
      return res.status(400).json({ ok: false, message: 'Missing experimentId or eventType.' });
    }
    return res.json({ ok: true });
  });

  app.post('/api/experiment/track', async (req, res) => {
    try {
      const { experimentId, visitorId, variantKey, elapsedMs, metricName, value } = req.body || {};
      const experiment = getExperiment(experimentId);
      if (!experiment || !visitorId) {
        return res.status(400).json({ ok: false, message: 'Missing experimentId or visitorId.' });
      }
      const chosenMetric = metricName === 'max_scroll_pct' ? 'max_scroll_pct' : experiment.metricName;
      const numericValue = metricName === 'max_scroll_pct' ? Number(value) : elapsedMs;
      const result = await trackConversionForVisitor({
        visitorId,
        metricName: chosenMetric,
        variantKey,
        elapsedMs: numericValue,
        targetUrl: experiment.targetUrl,
      });
      return res.json({ ok: true, ...result });
    } catch (err) {
      return res.status(500).json({ ok: false, message: err?.message || 'Track failed.' });
    }
  });

  // Legacy Stage 2 deterministic endpoint (kept intact for backwards compatibility & tests).
  app.post('/api/demo-request', (req, res) => {
    const result = validateDemoRequest({
      contentType: req.get('content-type') || '',
      body: req.body,
    });

    if (!result.valid) {
      logSecondaryTelemetry(req, 'error', result.code);
      return res.status(result.status).json({
        ok: false,
        code: result.code,
        message: result.message,
        hint: result.hint,
      });
    }

    logSecondaryTelemetry(req, 'success');
    return res.status(200).json({
      ok: true,
      service: 'firstrun-demo-api',
      status: 'pong',
      message: 'First API call succeeded.',
      echo: result.echo,
      requestId: 'req_firstrun_demo_01',
    });
  });

  app.all('/api/demo-request', (req, res) => {
    logSecondaryTelemetry(req, 'error', 'METHOD_NOT_ALLOWED');
    return res.status(405).json({
      ok: false,
      code: 'METHOD_NOT_ALLOWED',
      message: `Method ${req.method} is not supported on /api/demo-request.`,
      hint: 'Use POST /api/demo-request.',
    });
  });

  if (fs.existsSync(clientDistDir)) {
    const indexPath = path.join(clientDistDir, 'index.html');
    const cinematicIndexPath = path.join(cinematicDistDir, 'index.html');
    const hasCinematicLanding = fs.existsSync(cinematicIndexPath);

    const serveConfiguredIndex = async (_req, res) => {
      const envKey = (process.env.VITE_FLAGSMITH_ENV_KEY || '').trim();
      const rawApi = (process.env.VITE_FLAGSMITH_API_URL || '').trim();
      const rawEvents = (process.env.VITE_FLAGSMITH_EVENTS_API_URL || '').trim();
      const probe = await checkFlagsmithConnectivity();
      const hasValidKey = Boolean(envKey) && !envKey.includes('your_client_side');
      const useSameOriginProxy = hasValidKey && (probe.sdkReachable || probe.adminReachable);

      const runtimeConfig = {
        VITE_FLAGSMITH_ENV_KEY: envKey,
        VITE_FLAGSMITH_API_URL: useSameOriginProxy ? '/api/flagsmith-sdk/' : rawApi,
        VITE_FLAGSMITH_EVENTS_API_URL: useSameOriginProxy ? '/api/flagsmith-events/' : rawEvents,
        FLAGSMITH_REACHABLE: Boolean(probe.sdkReachable || probe.adminReachable),
        FLAGSMITH_ERROR: probe.reachableError || null,
      };
      const safeJson = JSON.stringify(runtimeConfig).replace(/</g, '\\u003c');
      const html = fs.readFileSync(indexPath, 'utf8').replace(
        '</head>',
        `<script>window.__FIRSTRUN_CONFIG__=${safeJson};</script></head>`,
      );
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    };

    app.get('/', (req, res) =>
      hasCinematicLanding ? res.sendFile(cinematicIndexPath) : serveConfiguredIndex(req, res),
    );
    if (hasCinematicLanding) {
      app.use(express.static(cinematicDistDir, { index: false }));
    }
    app.use(express.static(clientDistDir, { index: false }));
    app.get(/^(?!\/api|\/live).*/, serveConfiguredIndex);
  }

  return app;
}
