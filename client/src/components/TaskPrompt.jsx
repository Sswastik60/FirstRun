import { DEMO_SPEC } from '../lib/flagsmithConfig.js';

export function TaskPrompt() {
  return (
    <section className="card" aria-labelledby="task-heading">
      <div className="prompt-header">
        <h2 id="task-heading" className="section-heading">
          Quickstart Task: Make Your First Successful API Call
        </h2>
      </div>
      <p className="prompt-text">
        Use the request builder below to call the built-in demo endpoint with the exact sample
        details shown here.
      </p>
      <div className="spec-grid">
        <div className="spec-item">
          <span className="spec-label">Method &amp; Endpoint</span>
          <code className="spec-code">
            {DEMO_SPEC.method} {DEMO_SPEC.url}
          </code>
        </div>
        <div className="spec-item">
          <span className="spec-label">Required Header</span>
          <code className="spec-code">{'{"Content-Type": "application/json"}'}</code>
        </div>
        <div className="spec-item">
          <span className="spec-label">Sample JSON Body</span>
          <code className="spec-code">{'{"project": "firstrun", "action": "ping"}'}</code>
        </div>
      </div>
    </section>
  );
}
