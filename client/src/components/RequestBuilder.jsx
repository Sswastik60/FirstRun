import { useEffect, useState } from 'react';
import { useExperiment, useFlagsmith } from '@flagsmith/flagsmith/react';
import {
  CONVERSION_EVENT_NAME,
  DEMO_SPEC,
  EXPERIMENT_FLAG_KEY,
  PREFILLED_VARIANT_KEY,
} from '../lib/flagsmithConfig.js';
import { hasRecordedConversion, markConversionRecorded } from '../lib/identity.js';

function getInitialFields(isPrefilled) {
  if (isPrefilled) {
    return {
      method: DEMO_SPEC.method,
      url: DEMO_SPEC.url,
      headersText: DEMO_SPEC.headersText,
      bodyText: DEMO_SPEC.bodyText,
    };
  }
  return {
    method: '',
    url: '',
    headersText: '',
    bodyText: '',
  };
}

function parseHeadersInput(rawText) {
  if (!rawText.trim()) {
    return {};
  }
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Headers must be a JSON object, e.g. {"Content-Type": "application/json"}.');
  }
  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => [key, String(value)]),
  );
}

export function RequestBuilder({
  anonId,
  apiBaseUrl,
  isConfigured,
  exposedAtMs,
  onVariantResolved,
  onResult,
}) {
  const flagsmith = useFlagsmith();
  // Read experiment flag right at the render site so $flag_exposure records on impression.
  const experimentFlag = useExperiment(EXPERIMENT_FLAG_KEY);

  const isPrefilled =
    isConfigured &&
    (experimentFlag?.value === PREFILLED_VARIANT_KEY ||
      experimentFlag?.variant === PREFILLED_VARIANT_KEY);
  const hasUnlabeledTreatment =
    isConfigured &&
    !isPrefilled &&
    Boolean(experimentFlag?.variant) &&
    experimentFlag.variant !== 'control' &&
    !experimentFlag.value;
  const variantLabel = isPrefilled ? PREFILLED_VARIANT_KEY : 'control';
  const inExperiment = Boolean(experimentFlag?.experiment?.inExperiment);

  const [fields, setFields] = useState(() => getInitialFields(isPrefilled));
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    onVariantResolved({ variantLabel, inExperiment });
  }, [variantLabel, inExperiment, onVariantResolved]);

  // Reset form inputs when visitor identity or assigned variant changes.
  useEffect(() => {
    setFields(getInitialFields(isPrefilled));
  }, [anonId, isPrefilled]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isConfigured || isSending) return;

    setIsSending(true);
    const elapsedMs = Math.max(0, Date.now() - exposedAtMs);

    try {
      const method = fields.method.trim().toUpperCase();
      const rawUrl = fields.url.trim();

      if (!method) {
        onResult({
          status: 0,
          ok: false,
          elapsedMs,
          conversionStatus: null,
          payload: {
            ok: false,
            code: 'CLIENT_MISSING_METHOD',
            message: 'Select an HTTP method (POST) before running the request.',
          },
        });
        return;
      }

      if (!rawUrl) {
        onResult({
          status: 0,
          ok: false,
          elapsedMs,
          conversionStatus: null,
          payload: {
            ok: false,
            code: 'CLIENT_MISSING_URL',
            message: 'Enter the endpoint path (/api/demo-request) before running.',
          },
        });
        return;
      }

      let headers;
      try {
        headers = parseHeadersInput(fields.headersText);
      } catch (headerErr) {
        onResult({
          status: 0,
          ok: false,
          elapsedMs,
          conversionStatus: null,
          payload: {
            ok: false,
            code: 'CLIENT_INVALID_HEADERS_JSON',
            message: headerErr.message,
          },
        });
        return;
      }

      const targetUrl =
        rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
          ? rawUrl
          : `${apiBaseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;

      const fetchOptions = {
        method,
        headers: {
          ...headers,
          'x-firstrun-anon-id': anonId,
          'x-firstrun-variant': variantLabel,
          'x-firstrun-elapsed-ms': String(elapsedMs),
        },
      };

      if (method !== 'GET' && method !== 'HEAD') {
        fetchOptions.body = fields.bodyText;
      }

      const response = await fetch(targetUrl, fetchOptions);
      let payload;
      try {
        payload = await response.json();
      } catch {
        payload = {
          ok: false,
          message: `Server returned HTTP ${response.status} without JSON body.`,
        };
      }

      let conversionStatus = null;
      if (response.ok && payload?.ok === true) {
        if (hasRecordedConversion(anonId)) {
          conversionStatus = 'already_recorded';
        } else {
          markConversionRecorded(anonId);
          flagsmith.trackEvent(CONVERSION_EVENT_NAME, {
            metadata: {
              variant: variantLabel,
              elapsed_ms: elapsedMs,
            },
          });
          await flagsmith.flushEvents();
          conversionStatus = 'tracked_and_flushed';
        }
      }

      onResult({
        status: response.status,
        ok: Boolean(response.ok && payload?.ok === true),
        elapsedMs,
        conversionStatus,
        payload,
      });
    } catch (networkErr) {
      onResult({
        status: 0,
        ok: false,
        elapsedMs,
        conversionStatus: null,
        payload: {
          ok: false,
          code: 'NETWORK_ERROR',
          message: networkErr.message || 'Could not reach demo endpoint.',
        },
      });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section className="card" aria-labelledby="builder-heading">
      <div className="prompt-header">
        <h2 id="builder-heading" className="section-heading">
          Request Builder
        </h2>
        <span className="status-badge status-neutral">
          {isPrefilled ? 'Variant B (Pre-filled)' : 'Control A (Blank)'}
        </span>
      </div>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {hasUnlabeledTreatment && (
          <div className="banner" role="alert">
            <strong>Flagsmith variation value missing:</strong> Flagsmith assigned{' '}
            <code>{experimentFlag.variant}</code> with an empty value. Set that variation&apos;s
            value to <code>{PREFILLED_VARIANT_KEY}</code> in Flagsmith so Variant B renders.
          </div>
        )}
        <div className="field-row">
          <div className="field-group">
            <label className="field-label" htmlFor="req-method">
              Method
            </label>
            <select
              id="req-method"
              className="field-control"
              value={fields.method}
              onChange={(e) => setFields((prev) => ({ ...prev, method: e.target.value }))}
            >
              <option value="">Select…</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="req-url">
              Endpoint URL
            </label>
            <input
              id="req-url"
              type="text"
              className="field-control"
              placeholder="/api/demo-request"
              value={fields.url}
              onChange={(e) => setFields((prev) => ({ ...prev, url: e.target.value }))}
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="req-headers">
            Headers (JSON)
          </label>
          <textarea
            id="req-headers"
            className="field-control"
            rows={2}
            placeholder='{"Content-Type": "application/json"}'
            value={fields.headersText}
            onChange={(e) => setFields((prev) => ({ ...prev, headersText: e.target.value }))}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="req-body">
            JSON Body
          </label>
          <textarea
            id="req-body"
            className="field-control"
            rows={4}
            placeholder='{"project": "firstrun", "action": "ping"}'
            value={fields.bodyText}
            onChange={(e) => setFields((prev) => ({ ...prev, bodyText: e.target.value }))}
          />
        </div>

        <div className="form-actions">
          <span className="hint-text">
            {isConfigured
              ? 'Variant rendered from Flagsmith flag first_run_experience.'
              : 'Configure VITE_FLAGSMITH_ENV_KEY in .env to run experiment.'}
          </span>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!isConfigured || isSending}
          >
            {isSending ? 'Running…' : 'Run Request'}
          </button>
        </div>
      </form>
    </section>
  );
}
