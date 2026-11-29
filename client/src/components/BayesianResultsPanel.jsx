import { useCallback, useEffect, useMemo, useState } from 'react';
import { IconActivity, IconChartBar, IconRefresh, IconSparkles } from './Icons.jsx';
import { formatVariantLabel, getVariantSortRank, sortVariantEntries } from '../lib/variantLabels.js';

function formatMetricTitle(metricName, role) {
  if (metricName === 'first_request_success') return 'Primary Goal · CTA Conversion';
  if (metricName === 'max_scroll_pct') return 'Guardrail · Page Scroll Depth';
  return role === 'guardrail' ? 'Guardrail Metric' : 'Primary Metric';
}

function formatAsOfTimestamp(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getBoundedConversions(variantStats) {
  const views = Math.max(0, Number(variantStats?.views || 0));
  if (views === 0) return 0;
  const raw = Number.isFinite(variantStats?.conversions)
    ? Number(variantStats.conversions)
    : Number(variantStats?.clicks || 0);
  return Math.max(0, Math.min(views, raw));
}

/**
 * Renders the 95% credible interval lift forest plot exclusively from
 * Flagsmith's experiment results payload (`ciLowPct`, `ciHighPct`, `liftPct`).
 */
function CredibleIntervalChart({ variants }) {
  const treatments = variants
    .filter((v) => !v.isBaseline && Number.isFinite(v.ciLowPct) && Number.isFinite(v.ciHighPct))
    .sort((a, b) => getVariantSortRank(a.variant) - getVariantSortRank(b.variant));
  if (treatments.length === 0) return null;

  const rawMin = Math.min(-25, ...treatments.map((t) => t.ciLowPct));
  const rawMax = Math.max(50, ...treatments.map((t) => t.ciHighPct));
  const targetStep = (rawMax - rawMin) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, targetStep)));
  const step = [1, 2, 5, 10].find((factor) => factor * magnitude >= targetStep) * magnitude;
  const minVal = Math.floor(rawMin / step) * step;
  const maxVal = Math.ceil(rawMax / step) * step;
  const span = Math.max(1, maxVal - minVal);
  const toX = (val) => 96 + ((val - minVal) / span) * 314;
  const rowH = 38;
  const topPad = 14;
  const height = topPad + treatments.length * rowH + 26;
  const ticks = Array.from(
    { length: Math.round((maxVal - minVal) / step) + 1 },
    (_, index) => minVal + index * step,
  );

  return (
    <figure className="ci-chart-figure">
      <figcaption className="ci-chart-caption">
        <span>95% Credible Interval — Lift vs. Variant A (Control)</span>
        <span className="ci-chart-source">Source: Flagsmith</span>
      </figcaption>
      <svg
        className="ci-chart-svg"
        viewBox={`0 0 436 ${height}`}
        role="img"
        aria-label="Flagsmith 95% Credible Interval Lift Chart"
      >
        {ticks.map((tick) => {
          const tx = toX(tick);
          return (
            <g key={tick}>
              <line
                x1={tx}
                y1={topPad - 4}
                x2={tx}
                y2={height - 22}
                stroke={tick === 0 ? 'rgba(255,255,255,0.36)' : 'rgba(255,255,255,0.1)'}
                strokeDasharray={tick === 0 ? '3 3' : undefined}
                strokeWidth={tick === 0 ? '1.3' : '1'}
              />
              <text
                x={tx}
                y={height - 6}
                textAnchor="middle"
                fill={tick === 0 ? '#eef2f7' : '#9aa4b2'}
                fontSize="10"
                fontWeight={tick === 0 ? '600' : '400'}
                fontFamily="SF Pro Display, SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
              >
                {tick > 0 ? `+${tick}%` : `${tick}%`}
              </text>
            </g>
          );
        })}
        {treatments.map((t, i) => {
          const y = topPad + 16 + i * rowH;
          const x1 = toX(t.ciLowPct);
          const x2 = toX(t.ciHighPct);
          const xm = Number.isFinite(t.liftPct) ? toX(t.liftPct) : null;
          const strokeColor = t.crossesZero
            ? '#f59e0b'
            : t.ciLowPct > 0
              ? '#c7f55d'
              : '#f87171';
          const liftLabel = Number.isFinite(t.liftPct)
            ? `${t.liftPct > 0 ? '+' : ''}${t.liftPct}%`
            : null;
          return (
            <g key={t.variant}>
              <text
                x="4"
                y={y + 4}
                fill="#eef2f7"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="SF Pro Display, SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
              >
                {formatVariantLabel(t.variant)}
              </text>
              <line
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                stroke={strokeColor}
                strokeOpacity="0.88"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {xm !== null && (
                <>
                  <circle
                    cx={xm}
                    cy={y}
                    r="5"
                    fill="#080a0f"
                    stroke={strokeColor}
                    strokeWidth="2.4"
                  />
                  {liftLabel && (
                    <text
                      x={xm}
                      y={y - 9}
                      textAnchor="middle"
                      fill={strokeColor}
                      fontSize="9.5"
                      fontWeight="600"
                      fontFamily="SF Pro Display, SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
                    >
                      {liftLabel}
                    </text>
                  )}
                </>
              )}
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
  const [refreshRequested, setRefreshRequested] = useState(false);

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
          if (refresh) setRefreshRequested(true);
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
    setRefreshRequested(false);
    loadStats(false);
  }, [loadStats, signalTick]);

  const attention = data?.attention;
  const bayesian = data?.bayesian;
  const isSimulatedDemo =
    experiment.id === 'exp_0c4fbf46' &&
    experiment.flagsmithSync?.flagsmithExperimentId === 2969;

  const parsedMetrics = useMemo(
    () =>
      (bayesian?.parsed?.metrics || [])
        .filter((metric) => metric.variants?.length > 0)
        .map((metric) => {
          const sortedVariants = [...metric.variants].sort(
            (a, b) =>
              getVariantSortRank(a.variant) - getVariantSortRank(b.variant) ||
              String(a.variant).localeCompare(String(b.variant)),
          );
          const hasControl = sortedVariants.some(
            (item) => String(item.variant).toLowerCase() === 'control',
          );
          return {
            ...metric,
            variants: hasControl
              ? sortedVariants.map((item) => ({
                  ...item,
                  isBaseline: String(item.variant).toLowerCase() === 'control',
                }))
              : sortedVariants,
          };
        }),
    [bayesian?.parsed?.metrics],
  );

  const exposureEntries = useMemo(
    () =>
      sortVariantEntries(
        Object.entries(bayesian?.exposures || {}).filter(
          ([, count]) => Number.isFinite(Number(count)) && Number(count) >= 0,
        ),
      ),
    [bayesian?.exposures],
  );
  const exposedIdentities = exposureEntries.reduce((sum, [, count]) => sum + Number(count), 0);

  const variantRows = useMemo(
    () => sortVariantEntries(Object.entries(attention?.variants || {})),
    [attention?.variants],
  );

  const totals = variantRows.reduce(
    (acc, [, v]) => {
      const views = Math.max(0, Number(v.views || 0));
      const conversions = getBoundedConversions(v);
      acc.views += views;
      acc.conversions += conversions;
      acc.scrollSum += Number(v.avgScrollPct || 0);
      if (v.avgTimeToClickMs) {
        acc.timeSum += Number(v.avgTimeToClickMs);
        acc.timeCount += 1;
      }
      return acc;
    },
    { views: 0, conversions: 0, scrollSum: 0, timeSum: 0, timeCount: 0 },
  );

  const ctrPct =
    totals.views > 0
      ? Math.min(100, (totals.conversions / totals.views) * 100).toFixed(1)
      : '0.0';
  const avgScroll =
    variantRows.length > 0 ? Math.round(totals.scrollSum / variantRows.length) : 0;
  const avgClickSec =
    totals.timeCount > 0 ? `${(totals.timeSum / totals.timeCount / 1000).toFixed(1)}s` : '—';
  const asOfFormatted = formatAsOfTimestamp(bayesian?.parsed?.asOf);

  return (
    <div className="wb-card" aria-labelledby="insights-heading">
      <div className="prompt-header">
        <div>
          <h3 id="insights-heading" className="section-heading">
            <IconChartBar size={17} />
            Telemetry &amp; Experiment Results
          </h3>
          <p className="hint-text hint-text-spaced">
            Live session interactions paired with Flagsmith Bayesian conversion and scroll metrics.
          </p>
          {isSimulatedDemo && (
            <p className="hint-text hint-text-spaced" role="note">
              Showcase cohort combines 175 simulated Flagsmith visitors with live preview sessions.
            </p>
          )}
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

      <div className="telemetry-ledger" role="group" aria-label="Live preview session metrics">
        <div className="ledger-cell">
          <div className="ledger-label">Views</div>
          <div className="ledger-value">{totals.views}</div>
        </div>
        <div className="ledger-cell">
          <div className="ledger-label">Goal Clicks</div>
          <div className="ledger-value">{totals.conversions}</div>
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
              to record views, clicks, and scroll reach.
            </p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="attention-table-caption"
              className="table-wrapper"
            >
              <table className="stats-table">
                <caption id="attention-table-caption">
                  Per-variant session interaction metrics (unique goal clicks per view)
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Variant</th>
                    <th scope="col">Views</th>
                    <th scope="col">Goal Clicks</th>
                    <th scope="col">CTR</th>
                    <th scope="col">Avg Scroll</th>
                    <th scope="col">Avg Time</th>
                  </tr>
                </thead>
                <tbody>
                  {variantRows.map(([k, v]) => {
                    const rowConversions = getBoundedConversions(v);
                    const rowCtr =
                      v.views > 0
                        ? Math.min(100, (rowConversions / v.views) * 100).toFixed(1)
                        : '0.0';
                    return (
                      <tr key={k}>
                        <th scope="row">{formatVariantLabel(k)}</th>
                        <td data-label="Views">{v.views}</td>
                        <td data-label="Goal Clicks">{rowConversions}</td>
                        <td data-label="CTR">{rowCtr}%</td>
                        <td data-label="Avg Scroll">{v.avgScrollPct}%</td>
                        <td data-label="Avg Time">
                          {v.avgTimeToClickMs
                            ? `${(v.avgTimeToClickMs / 1000).toFixed(1)}s`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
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
                    <strong>
                      {sec.views} {sec.views === 1 ? 'view' : 'views'}
                    </strong>{' '}
                    · {sec.label} <code>{sec.selector}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="subpanel">
          <div className="subpanel-head-row">
            <h4 className="subpanel-title">
              <IconSparkles size={15} />
              Flagsmith Experiment Results
            </h4>
            {asOfFormatted && (
              <span className="hint-text">Updated {asOfFormatted}</span>
            )}
          </div>

          <p className="hint-text queue-note" role={refreshRequested ? 'status' : 'note'}>
            {refreshRequested
              ? 'Refresh requested — Flagsmith has a ~5-minute queue before refreshing new experiment metrics.'
              : 'Note: Flagsmith has a ~5-minute queue before refreshing new experiment metrics.'}
          </p>

          {bayesian?.available && exposureEntries.length > 0 && (
            <div className="metric-block mt-2">
              <div className="field-label">
                Flagsmith Visitors: {exposedIdentities}
              </div>
              <div className="exposure-pills">
                {exposureEntries.map(([arm, count]) => (
                  <span key={arm} className="meta-pill">
                    {formatVariantLabel(arm)}: {count}
                  </span>
                ))}
              </div>
            </div>
          )}

          {!data && isRefreshing ? (
            <p className="hint-text mt-2" role="status">
              Loading Flagsmith experiment results…
            </p>
          ) : !bayesian?.available ? (
            <p className="hint-text mt-2">
              {bayesian?.reason ||
                (experiment.flagsmithSync?.synced
                  ? `Waiting for Flagsmith Experiment #${experiment.flagsmithSync.flagsmithExperimentId} results.`
                  : 'Open Designer (F12) -> AI & Sync and click "Approve & Sync to Flagsmith" to stream live Bayesian win probabilities.')}
            </p>
          ) : parsedMetrics.length > 0 ? (
            <div className="bayesian-bars mt-3">
              {parsedMetrics.map((metric) => (
                <div key={metric.metricId} className="metric-block">
                  <div className="metric-header-line">
                    <span className="field-label">
                      {formatMetricTitle(metric.metricName, metric.role)}
                    </span>
                    <code>{metric.metricName}</code>
                  </div>
                  {metric.variants.some(
                    (item) =>
                      !item.isBaseline &&
                      (!Number.isFinite(item.ciLowPct) || !Number.isFinite(item.ciHighPct)),
                  ) && (
                    <p className="hint-text">
                      Waiting for Flagsmith to finish Bayesian credible intervals for all variants.
                    </p>
                  )}
                  <CredibleIntervalChart variants={metric.variants} />
                  {metric.variants.map((item) => {
                    const pct = Number.isFinite(item.chanceToWinPct)
                      ? item.chanceToWinPct
                      : null;
                    const lift = Number.isFinite(item.liftPct)
                      ? `${item.liftPct > 0 ? '+' : ''}${item.liftPct}%`
                      : '—';
                    return (
                      <div key={item.variant} className="bar-row">
                        <div className="bar-meta">
                          <span>
                            <strong>{formatVariantLabel(item.variant)}</strong> · {item.exposures}{' '}
                            visitors
                            {metric.aggregation !== 'mean' && Number.isFinite(item.sum)
                              ? ` (${item.sum} conversions)`
                              : ''}
                          </span>
                          <span>
                            {metric.aggregation === 'mean'
                              ? `Avg scroll: ${item.rateOrMean}%`
                              : `Rate: ${item.rateOrMean}%`}
                            {item.isBaseline
                              ? ' · Baseline'
                              : ` · Lift: ${lift} · Win chance: ${pct === null ? '—' : `${pct}%`}`}
                          </span>
                        </div>
                        {pct !== null && (
                          <div className="bar-track">
                            <div
                              className="bar-fill"
                              style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                            />
                          </div>
                        )}
                        {!item.isBaseline &&
                          Number.isFinite(item.ciLowPct) &&
                          Number.isFinite(item.ciHighPct) && (
                            <div className="hint-text">
                              95% CI: [{item.ciLowPct}%, {item.ciHighPct}%] ·{' '}
                              {item.crossesZero
                                ? 'Crosses 0% — gather more traffic to confirm'
                                : item.ciLowPct > 0
                                  ? 'Statistically positive (> 0%)'
                                  : 'Below baseline (< 0%)'}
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
            <div className="bayesian-bars mt-3">
              {bayesian?.warehouseSummary && (
                <div className="metric-block">
                  <div className="field-label">
                    Flagsmith Event Pipeline ({bayesian.warehouseSummary.name})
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
                Flagsmith Experiment #{experiment.flagsmithSync?.flagsmithExperimentId} (
                <code>{experiment.flagKey}</code>) is {bayesian.experimentStatus || 'running'}.
                Results will populate once Flagsmith processes incoming events.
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
