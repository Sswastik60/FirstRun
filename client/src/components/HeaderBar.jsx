import { shortId } from '../lib/identity.js';
import { IconRefresh } from './Icons.jsx';
import { formatVariantLabel } from '../lib/variantLabels.js';

export function HeaderBar({
  anonId,
  variantLabel,
  inExperiment,
  isConfigured,
  isLocalUrlOnRemoteHost,
  sdkError,
  isResetting,
  onResetVisitor,
}) {
  return (
    <div className="session-controls">
      <span className="meta-pill" title={anonId}>
        Visitor: {shortId(anonId)}
      </span>
      <span
        className={`meta-pill ${isConfigured && !sdkError ? 'meta-pill-live' : 'meta-pill-warn'}`}
      >
        <span className="status-dot" aria-hidden="true" />
        {isLocalUrlOnRemoteHost || sdkError
          ? 'Preview Mode · Flagsmith Offline'
          : !isConfigured
            ? 'Preview Mode'
            : inExperiment
              ? `Experiment · ${formatVariantLabel(variantLabel)}`
              : `Flag · ${formatVariantLabel(variantLabel)}`}
      </span>
      <button
        type="button"
        className="wb-btn wb-btn-secondary wb-btn-sm"
        onClick={onResetVisitor}
        disabled={isResetting}
      >
        <IconRefresh size={14} />
        {isResetting ? 'Switching…' : 'New Visitor'}
      </button>
    </div>
  );
}
