import { useCallback, useEffect, useState } from 'react';
import { IconActivity, IconChartBar, IconRefresh, IconSparkles } from './Icons.jsx';

function CredibleIntervalChart({ variants }) {
  const treatments = variants.filter((v) => !v.isBaseline && v.ciLowPct !== null);
  if (treatments.length === 0) return null;

  const minVal = Math.min(-25, ...treatments.map((t) => t.ciLowPct));
  const maxVal = Math.max(50, ...treatments.map((t) => t.ciHighPct));
  const span = Math.max(1, maxVal - minVal);
  const toX = (val) => 95 + ((val - minVal) / span) * 290;
  const rowH = 34;
  const height = treatments.length * rowH + 38;
  const ticks = [-25, 0, 25, 50].filter((t) => t >= minVal && t <= maxVal);

  return (
    <figure style={{ margin: '0.5rem 0 0 0' }}>
      <svg
        className="ci-chart-svg"
        viewBox={`0 0 420 ${height}`}
        role="img"
        aria-label="95% Credible Interval Lift Forest Plot"
      >
        {ticks.map((tick) => {
          const tx = toX(tick);
          return (
            <g key={tick}>
              <line
                x1={tx}
                y1={8}
                x2={tx}
                y2={height - 22}
                stroke={tick === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.12)'}
                strokeDasharray={tick === 0 ? '3 3' : undefined}
                strokeWidth={tick === 0 ? '1.3' : '1'}
              />
              <text
                x={tx}
                y={height - 6}
                textAnchor="middle"
                fill="#9aa4b2"
                fontSize="10"
                fontFamily="SF Pro Display, SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
              >
                {tick > 0 ? `+${tick}%` : `${tick}%`}
              </text>
            </g>
          );
        })}
        {treatments.map((t, i) => {
          const y = 20 + i * rowH;
          const x1 = toX(t.ciLowPct);
          const x2 = toX(t.ciHighPct);
          const xm = toX(t.liftPct ?? 0);
          const strokeColor = t.crossesZero
            ? '#f59e0b'
            : t.ciLowPct > 0
              ? '#c7f55d'
              : '#f87171';
          return (
            <g key={t.variant}>
              <text
                x="6"
                y={y + 4}
                fill="#eef2f7"
                fontSize="11"
                fontFamily="SF Pro Display, SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
              >
                {t.variant.slice(0, 11)}
              </text>
              <line
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                stroke={strokeColor}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx={xm} cy={y} r="5" fill="#0b0e14" stroke={strokeColor} strokeWidth="2.2" />
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function BayesianResultsPanel({ experiment, apiBaseUrl, signalTick }) {
  const [data, setData] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadStats = useCallback(
    async (refresh = false) => {
      setIsRefreshing(true);
      try {
        const res = await fetch(
          `${apiBaseUrl}/api/experiments/${encodeURIComponent(experiment.id)}/bayesian${
            refresh ? '?refresh=1' : ''
          }`,
        );
        const json = await res.json();
        if (res.ok && json?.ok) {
          setData(json);
        }
      } catch {
        // Keep previous stats on transient error.
      } finally {
        setIsRefreshing(false);
      }
    },
    [apiBaseUrl, experiment.id],
  );

  useEffect(() => {
    loadStats(false);
  }, [loadStats, signalTick]);

  const attention = data?.attention;
  const bayesian = data?.bayesian;
  const parsedMetrics = bayesian?.parsed?.metrics || [];
  const variantRows = Object.entries(attention?.variants || {});

  const totals = variantRows.reduce(
    (acc, [, v]) => {
      acc.views += Number(v.views || 0);
      acc.clicks += Number(v.clicks || 0);
      acc.scrollSum += Number(v.avgScrollPct || 0);
      if (v.avgTimeToClickMs) {
        acc.timeSum += Number(v.avgTimeToClickMs);
        acc.timeCount += 1;
      }
      return acc;
    },
    { views: 0, clicks: 0, scrollSum: 0, timeSum: 0, timeCount: 0 },
  );

  const ctrPct = totals.views > 0 ? ((totals.clicks / totals.views) * 100).toFixed(1) : '0.0';
  const avgScroll =
    variantRows.length > 0 ? Math.round(totals.scrollSum / variantRows.length) : 0;
  const avgClickSec =
    totals.timeCount > 0 ? `${(totals.timeSum / totals.timeCount / 1000).toFixed(1)}s` : '—';

  return (
    <div className="wb-card" aria-labelledby="insights-heading">
      <div className="prompt-header">
        <div>
          <h3 id="insights-heading" className="section-heading">
            <IconChartBar size={17} />
            Telemetry &amp; Flagsmith Bayesian Inference
          </h3>
          <p className="hint-text hint-text-spaced">
            CTA conversions, scroll depth guardrails, skipped sections, and 95% credible intervals.
          </p>
        </div>

        <button
          type="button"
          className="wb-btn wb-btn-secondary wb-btn-sm"
          disabled={isRefreshing}
          onClick={() => loadStats(true)}
        >
          <IconRefresh size={14} />
          {isRefreshing ? 'Refreshing…' : 'Refresh Bayesian Stats'}
        </button>
      </div>

      <div className="telemetry-ledger" role="group" aria-label="Experiment summary metrics">
        <div className="ledger-cell">
          <div className="ledger-label">Views</div>
          <div className="ledger-value">{totals.views}</div>
        </div>
        <div className="ledger-cell">
          <div className="ledger-label">Goal Clicks</div>
          <div className="ledger-value">{totals.clicks}</div>
        </div>
        <div className="ledger-cell">
          <div className="ledger-label">Observed CTR</div>
          <div className="ledger-value">{ctrPct}%</div>
        </div>
        <div className="ledger-cell">
          <div className="ledger-label">Avg Scroll</div>
          <div className="ledger-value">{avgScroll}%</div>
        </div>
        <div className="ledger-cell">
          <div className="ledger-label">Time to Click</div>
          <div className="ledger-value">{avgClickSec}</div>
        </div>
      </div>

      <div className="insights-grid">
        <div className="subpanel">
          <h4 className="subpanel-title">
            <IconActivity size={15} />
            Click, Scroll &amp; Section Attention
          </h4>
          {variantRows.length === 0 ? (
            <p className="hint-text">
              Interact with the live viewport or shareable <code>/live/{experiment.id}</code> link
              to record clicks and scroll reach.
            </p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="attention-table-caption"
              className="table-wrapper"
            >
              <table className="stats-table">
                <caption id="attention-table-caption">Per-variant interaction metrics</caption>
                <thead>
                  <tr>
                    <th scope="col">Variant</th>
                    <th scope="col">Views</th>
                    <th scope="col">Clicks</th>
                    <th scope="col">Avg Scroll</th>
                    <th scope="col">Avg Time</th>
                  </tr>
                </thead>
                <tbody>
                  {variantRows.map(([k, v]) => (
                    <tr key={k}>
                      <th scope="row">
                        <code>{k}</code>
                      </th>
                      <td data-label="Views">{v.views}</td>
                      <td data-label="Clicks">{v.clicks}</td>
                      <td data-label="Avg Scroll">{v.avgScrollPct}%</td>
                      <td data-label="Avg Time">
                        {v.avgTimeToClickMs
                          ? `${(v.avgTimeToClickMs / 1000).toFixed(1)}s`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {attention?.topElements?.length > 0 && (
            <div className="mt-3">
              <span className="field-label">Most Clicked UI Elements</span>
              <ul className="compact-list">
                {attention.topElements.slice(0, 5).map((el) => (
                  <li key={`${el.selector}-${el.label}`}>
                    <strong>{el.clicks}×</strong> {el.label || el.selector}{' '}
                    <code>{el.selector}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {attention?.sectionReach?.length > 0 && (
            <div className="mt-3">
              <span className="field-label">Sections Reached (Low views = skipped)</span>
              <ul className="compact-list">
                {attention.sectionReach.map((sec) => (
                  <li key={sec.selector}>
                    <strong>{sec.views} views</strong> · {sec.label} <code>{sec.selector}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="subpanel">
          <h4 className="subpanel-title">
            <IconSparkles size={15} />
            Flagsmith Bayesian Graph &amp; Credible Intervals
          </h4>
          {!bayesian?.available ? (
            <p className="hint-text">
              {bayesian?.reason ||
                'Open Designer (F12) -> AI & Sync and click "Approve & Sync to Flagsmith" to stream live Bayesian win probabilities.'}
            </p>
          ) : parsedMetrics.length > 0 ? (
            <div className="bayesian-bars">
              {parsedMetrics.map((metric) => (
                <div key={metric.metricId} className="metric-block">
                  <div className="field-label">
                    {metric.role === 'guardrail' ? 'Guardrail' : 'Primary'}:{' '}
                    <code>{metric.metricName}</code> ({metric.aggregation})
                  </div>
                  <CredibleIntervalChart variants={metric.variants} />
                  {metric.variants.map((item) => {
                    const pct = item.chanceToWinPct ?? 0;
                    return (
                      <div key={item.variant} className="bar-row">
                        <div className="bar-meta">
                          <span>
                            <strong>{item.variant}</strong> ({item.exposures} exp)
                          </span>
                          <span>
                            {item.aggregation === 'mean'
                              ? `Mean: ${item.rateOrMean}`
                              : `Rate: ${item.rateOrMean}%`}
                            {item.isBaseline
                              ? ' · Baseline'
                              : ` · Lift: ${item.liftPct > 0 ? '+' : ''}${item.liftPct}% · Win: ${pct}%`}
                          </span>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                          />
                        </div>
                        {!item.isBaseline && item.ciLowPct !== null && (
                          <div className="hint-text">
                            95% CI: [{item.ciLowPct}%, {item.ciHighPct}%] ·{' '}
                            {item.crossesZero
                              ? 'Crosses 0 — inconclusive, gather more traffic'
                              : item.ciLowPct > 0
                                ? 'Positive interval (above 0)'
                                : 'Negative interval (below 0)'}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
              {bayesian.refreshWarning && (
                <p className="hint-text">Note: {bayesian.refreshWarning}</p>
              )}
            </div>
          ) : (
            <div className="bayesian-bars">
              {bayesian?.exposures && Object.keys(bayesian.exposures).length > 0 && (
                <div className="metric-block">
                  <div className="field-label">
                    Live Flagsmith Exposures (<code>$flag_exposure</code>)
                  </div>
                  <div className="exposure-pills">
                    {Object.entries(bayesian.exposures).map(([arm, count]) => (
                      <span key={arm} className="meta-pill meta-pill-live">
                        {arm}: {count}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {bayesian?.warehouseSummary && (
                <div className="metric-block">
                  <div className="field-label">
                    Flagsmith Event Ingestion ({bayesian.warehouseSummary.name})
                  </div>
                  <div className="exposure-pills">
                    <span className="meta-pill meta-pill-live">
                      {bayesian.warehouseSummary.totalEventsReceived} events ingested
                    </span>
                    <span className="meta-pill">
                      {bayesian.warehouseSummary.uniqueEventsCount} event types
                    </span>
                    {Array.isArray(bayesian.warehouseSummary.eventNames) &&
                      bayesian.warehouseSummary.eventNames.slice(0, 4).map((ev) => (
                        <code key={ev}>{ev}</code>
                      ))}
                  </div>
                </div>
              )}
              <p className="hint-text">
                Flagsmith Experiment #{experiment.flagsmithSync?.flagsmithExperimentId} (<code>{experiment.flagKey}</code>) active ({bayesian.experimentStatus || 'running'}). Gathering 50+ identities per arm for full 95% credible intervals.
              </p>
              {bayesian.refreshWarning && (
                <p className="hint-text">Note: {bayesian.refreshWarning}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
