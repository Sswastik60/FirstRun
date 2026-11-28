import { IconArrowRight } from './Icons.jsx';

export function EmptyWorkspaceState({ presets, isLoading, onSelectPreset }) {
  return (
    <div className="wb-card" aria-labelledby="specimen-library-heading">
      <div className="empty-hero">
        <div>
          <h3 id="specimen-library-heading" className="section-heading">
            Choose a live specimen to inspect
          </h3>
          <p className="empty-lead">
            Open any specimen on the right or paste your own public HTTPS address above. Pressing{' '}
            <code>F12</code> toggles the optical DOM designer once a page loads.
          </p>

          <ul className="mechanism-ledger">
            <li className="mechanism-row">
              <span className="mechanism-key">Step 01</span>
              <div>
                <h4 className="mechanism-title">Pick or paste a target</h4>
                <p className="mechanism-desc">
                  The server verifies public DNS resolution and builds an isolated snapshot.
                </p>
              </div>
            </li>
            <li className="mechanism-row">
              <span className="mechanism-key">Step 02</span>
              <div>
                <h4 className="mechanism-title">Edit directly inside the frame</h4>
                <p className="mechanism-desc">
                  Click any headline, call to action, or noisy block in Desktop, Tablet, or Mobile.
                </p>
              </div>
            </li>
            <li className="mechanism-row">
              <span className="mechanism-key">Step 03</span>
              <div>
                <h4 className="mechanism-title">Verify clicks and Bayesian intervals</h4>
                <p className="mechanism-desc">
                  Track scroll reach, time to click, and 95% credible lift per experiment arm.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="subpanel-title">Built-in &amp; live specimens</h4>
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
                    {preset.isTemplate ? 'streamflix.example.test (Built-in Sandbox)' : preset.targetUrl}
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
