import { CONVERSION_EVENT_NAME } from '../lib/flagsmithConfig.js';
import { shortId } from '../lib/identity.js';

export function ResponsePanel({ result, anonId }) {
  let badgeClass = 'status-badge status-neutral';
  let badgeText = 'Waiting for request';

  if (result) {
    if (result.ok) {
      badgeClass = 'status-badge status-success';
      badgeText = `✓ ${result.status} OK · ${(result.elapsedMs / 1000).toFixed(1)}s`;
    } else {
      badgeClass = 'status-badge status-error';
      badgeText = result.status
        ? `✕ ${result.status} Error`
        : '✕ Client Validation Error';
    }
  }

  return (
    <section className="card" aria-labelledby="response-heading" aria-live="polite">
      <div className="prompt-header">
        <h2 id="response-heading" className="section-heading">
          Demo Endpoint Response
        </h2>
        <span className={badgeClass}>{badgeText}</span>
      </div>

      <pre className="code-viewer">
        {result
          ? JSON.stringify(result.payload, null, 2)
          : '// Click "Run Request" to inspect the response from /api/demo-request.'}
      </pre>

      {result?.conversionStatus === 'tracked_and_flushed' && (
        <div className="event-receipt" role="status">
          ✓ Event <code>{CONVERSION_EVENT_NAME}</code> sent and flushed to Flagsmith for{' '}
          <code>{shortId(anonId)}</code>.
        </div>
      )}

      {result?.conversionStatus === 'already_recorded' && (
        <div className="event-receipt" role="status">
          ✓ Success verified. Conversion <code>{CONVERSION_EVENT_NAME}</code> was already
          deduplicated for <code>{shortId(anonId)}</code>.
        </div>
      )}
    </section>
  );
}
