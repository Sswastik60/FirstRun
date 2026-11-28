import { IconArrowRight } from './Icons.jsx';

export function EmptyWorkspaceState({ presets, isLoading, onSelectPreset }) {
  return (
    <div className="wb-card" aria-labelledby="specimen-library-heading">
      <div className="empty-hero">
        <div>
          <h3 id="specimen-library-heading" className="section-heading">
            Start with an example
          </h3>
          <p className="empty-lead">
            Choose a ready-made site, or bring your own URL above. Once it loads, use the designer to make it yours.
          </p>

          <ul className="mechanism-ledger">
            <li className="mechanism-row">
              <span className="mechanism-key">Step 01</span>
              <div>
                <h4 className="mechanism-title">Pick or paste a target</h4>
                <p className="mechanism-desc">
                  Open an example or enter a public website.
                </p>
              </div>
            </li>
            <li className="mechanism-row">
              <span className="mechanism-key">Step 02</span>
              <div>
                <h4 className="mechanism-title">Edit directly inside the frame</h4>
                <p className="mechanism-desc">
                  Change headlines, calls to action, and styles in the preview.
                </p>
              </div>
            </li>
            <li className="mechanism-row">
              <span className="mechanism-key">Step 03</span>
              <div>
                <h4 className="mechanism-title">Verify clicks and Bayesian intervals</h4>
                <p className="mechanism-desc">
                  Compare variants and see how visitors respond.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="subpanel-title">Try a sample site</h4>
          <div className="specimen-list">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="specimen-row"
                disabled={isLoading}
                onClick={() => onSelectPreset(preset.id)}
              >
                <div className="specimen-meta">
                  <div className="specimen-title">{preset.name}</div>
                  <div className="specimen-url">
                    {preset.isTemplate ? 'Built-in sandbox' : preset.targetUrl}
                  </div>
                  <div className="specimen-desc">{preset.tagline}</div>
                </div>
                <span className="specimen-action" aria-hidden="true">
                  Open
                  <IconArrowRight size={14} />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
