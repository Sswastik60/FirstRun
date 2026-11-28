import { useEffect, useState } from 'react';
import { IconBolt, IconCode, IconGlobe, IconSparkles, IconTerminal } from './Icons.jsx';

export function JudgePresetBar({
  presets,
  activePresetId,
  hasExperiment,
  currentUrl,
  statusInfo,
  isLoading,
  onSelectPreset,
  onSubmitUrl,
  onSubmitHtml,
}) {
  const [urlInput, setUrlInput] = useState(currentUrl || '');
  const [urlError, setUrlError] = useState('');
  const [showPasteHtml, setShowPasteHtml] = useState(false);
  const [htmlInput, setHtmlInput] = useState('');

  useEffect(() => {
    if (currentUrl) {
      setUrlInput(currentUrl);
      setUrlError('');
    }
  }, [currentUrl]);

  function handleUrlSubmit(e) {
    e.preventDefault();
    if (isLoading) return;
    if (!urlInput.trim()) {
      setUrlError('Enter a public URL (for example https://docs.flagsmith.com) or pick a specimen below.');
      document.getElementById('target-url-input')?.focus();
      return;
    }
    setUrlError('');
    onSubmitUrl(urlInput.trim());
  }

  function handleHtmlSubmit(e) {
    e.preventDefault();
    if (!htmlInput.trim() || isLoading) return;
    onSubmitHtml(htmlInput.trim(), urlInput.trim());
  }

  return (
    <div className="wb-card" aria-labelledby="launch-heading">
      <div className="prompt-header">
        <div>
          <h3 id="launch-heading" className="section-heading">
            <IconTerminal size={17} />
            Experiment Command Bar
          </h3>
          <p className="hint-text hint-text-spaced">
            Inspect any public URL to snapshot the DOM, synthesize A/B/C variants with AI, and
            publish a shareable Flagsmith link.
          </p>
        </div>

        <div className="session-controls">
          <span className="meta-pill">AI: {statusInfo?.llmProvider || 'heuristic'}</span>
          <span
            className={`meta-pill ${
              statusInfo?.flagsmithAdminConfigured ? 'meta-pill-live' : 'meta-pill-warn'
            }`}
          >
            <span className="status-dot" aria-hidden="true" />
            Flagsmith Sync:{' '}
            {statusInfo?.flagsmithAdminConfigured ? 'Armed' : 'Needs Admin Key'}
          </span>
        </div>
      </div>

      {hasExperiment && (
        <div className="preset-row" role="group" aria-label="Switch experiment target">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-chip ${activePresetId === preset.id ? 'is-active' : ''}`}
              disabled={isLoading}
              title={preset.tagline}
              onClick={() => {
                setUrlInput(preset.targetUrl);
                onSelectPreset(preset.id);
              }}
            >
              <IconBolt size={14} />
              {isLoading && activePresetId === preset.id ? 'Loading…' : preset.name}
            </button>
          ))}
        </div>
      )}

      <form className="url-form" onSubmit={handleUrlSubmit} noValidate>
        <label htmlFor="target-url-input" className="visually-hidden">
          Target Website URL
        </label>
        <div className="omni-input-shell">
          <IconGlobe size={17} />
          <input
            id="target-url-input"
            type="text"
            className="omni-input"
            placeholder="https://docs.flagsmith.com"
            aria-invalid={Boolean(urlError)}
            aria-describedby={urlError ? 'url-validation-msg' : undefined}
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (urlError) setUrlError('');
            }}
          />
        </div>
        <button type="submit" className="wb-btn wb-btn-primary" disabled={isLoading}>
          <IconSparkles size={16} />
          {isLoading ? 'Synthesizing Variants…' : 'Inspect & Mutate'}
        </button>
        <button
          type="button"
          className="wb-btn wb-btn-secondary"
          aria-expanded={showPasteHtml}
          onClick={() => setShowPasteHtml((v) => !v)}
        >
          <IconCode size={15} />
          {showPasteHtml ? 'Hide HTML' : 'Paste HTML'}
        </button>
      </form>

      {urlError && (
        <p id="url-validation-msg" className="hint-text field-error mt-2" role="alert">
          {urlError}
        </p>
      )}

      {showPasteHtml && (
        <form className="html-fallback-form" onSubmit={handleHtmlSubmit}>
          <div className="field-group">
            <label htmlFor="raw-html-input" className="field-label">
              Raw HTML Snapshot (for strict WAF-protected origins)
            </label>
            <textarea
              id="raw-html-input"
              className="field-control"
              rows={4}
              placeholder="Paste full HTML source here…"
              value={htmlInput}
              onChange={(e) => setHtmlInput(e.target.value)}
            />
          </div>
          <div className="html-fallback-actions">
            <button
              type="submit"
              className="wb-btn wb-btn-secondary"
              disabled={isLoading || !htmlInput.trim()}
            >
              Create Snapshot from Pasted HTML
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
