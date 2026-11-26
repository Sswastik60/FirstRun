import { shortId } from '../lib/identity.js';

export function HeaderBar({
  anonId,
  variantLabel,
  inExperiment,
  isConfigured,
  isResetting,
  onResetVisitor,
}) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand-group">
          <span className="brand-mark" aria-hidden="true">
            FR
          </span>
          <div>
            <h1 className="brand-title">FirstRun — API Quickstart Sandbox</h1>
            <p className="brand-subtitle">
              Flagsmith Experimentation · Track 01: Test Something Real
            </p>
          </div>
        </div>

        <div className="session-controls">
          <span className="meta-pill" title={anonId}>
            Visitor: {shortId(anonId)}
          </span>
          <span className="meta-pill">
            {!isConfigured
              ? 'Flagsmith: Setup Needed'
              : inExperiment
                ? `Experiment: ${variantLabel}`
                : `Flag: ${variantLabel}`}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onResetVisitor}
            disabled={isResetting}
          >
            {isResetting ? 'Switching…' : 'New Fresh Visitor'}
          </button>
        </div>
      </div>
    </header>
  );
}
