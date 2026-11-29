export function AiVariantsPanel({
  experiment,
  currentVariant,
  isControlReadOnly,
  isRegenerating,
  isSyncing,
  flagsmithAdminConfigured,
  onUpdateVariantField,
  onRegenerateAi,
  onSyncFlagsmith,
}) {
  return (
    <div className="devtools-section">
      <div className="devtools-row-between">
        <span className="devtools-label">AI Engine: {experiment.generatedBy}</span>
        <button
          type="button"
          className="devtools-mini-btn"
          disabled={isRegenerating}
          onClick={onRegenerateAi}
        >
          {isRegenerating ? 'Generating…' : 'Regenerate AI'}
        </button>
      </div>

      <div className="designer-stack">
        <div className="field-group">
          <label className="devtools-field-label" htmlFor="dt-h1">
            Headline Copy
          </label>
          <input
            id="dt-h1"
            type="text"
            disabled={isControlReadOnly}
            className="devtools-input"
            value={currentVariant.headlineText || ''}
            onChange={(e) => onUpdateVariantField('headlineText', e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="devtools-field-label" htmlFor="dt-sub">
            Subheadline Copy
          </label>
          <input
            id="dt-sub"
            type="text"
            disabled={isControlReadOnly}
            className="devtools-input"
            value={currentVariant.subheadlineText || ''}
            onChange={(e) => onUpdateVariantField('subheadlineText', e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="devtools-field-label" htmlFor="dt-cta">
            Primary CTA Text
          </label>
          <input
            id="dt-cta"
            type="text"
            disabled={isControlReadOnly}
            className="devtools-input"
            value={currentVariant.ctaText || ''}
            onChange={(e) => onUpdateVariantField('ctaText', e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="devtools-field-label" htmlFor="dt-banner">
            Sticky Top Banner
          </label>
          <input
            id="dt-banner"
            type="text"
            disabled={isControlReadOnly}
            className="devtools-input"
            value={currentVariant.bannerText || ''}
            onChange={(e) => onUpdateVariantField('bannerText', e.target.value)}
          />
        </div>

        <p className="devtools-muted">
          <strong>Hypothesis:</strong> {currentVariant.hypothesis || 'Control baseline.'}
        </p>

        <button
          type="button"
          className="wb-btn wb-btn-secondary full-width"
          disabled={isSyncing || !flagsmithAdminConfigured}
          onClick={onSyncFlagsmith}
        >
          {isSyncing
            ? 'Syncing…'
            : experiment.flagsmithSync?.synced
              ? `Flagsmith Experiment #${experiment.flagsmithSync.flagsmithExperimentId} Active`
              : 'Approve & Sync to Flagsmith'}
        </button>
      </div>
    </div>
  );
}
