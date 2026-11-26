import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateDemoRequest } from './validation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '../../client/dist');

/**
 * Logs descriptive secondary telemetry to stdout (never used as primary experiment metric).
 */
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

/**
 * Creates the Express application with deterministic demo API and optional static UI serving.
 */
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '32kb' }));

  // Handle malformed JSON cleanly instead of returning Express HTML error pages.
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
    app.use(express.static(clientDistDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  return app;
}
