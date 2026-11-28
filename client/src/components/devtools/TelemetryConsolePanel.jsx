export function TelemetryConsolePanel({ consoleLogs }) {
  return (
    <div className="devtools-section">
      <span className="devtools-label">Live Flagsmith &amp; Telemetry Stream</span>
      <div className="console-feed" aria-live="polite">
        {consoleLogs.length === 0 ? (
          <p className="devtools-muted">
            Click buttons or scroll inside the preview to watch live events stream here.
          </p>
        ) : (
          consoleLogs.map((entry, idx) => (
            <div key={`${entry.ts}-${idx}`} className="console-line">
              <span className="console-ts">{entry.ts}</span>
              <span>{entry.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
