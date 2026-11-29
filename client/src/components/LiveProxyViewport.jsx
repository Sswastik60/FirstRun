import { useEffect, useRef, useState } from 'react';
import { useExperiment, useFlagsmith } from '@flagsmith/flagsmith/react';
import {
  CONVERSION_EVENT_NAME,
  EXPERIMENT_FLAG_KEY,
  mapFlagToVariantKey,
} from '../lib/flagsmithConfig.js';
import { hasRecordedConversion, markConversionRecorded, shortId } from '../lib/identity.js';
import { formatVariantLabel } from '../lib/variantLabels.js';
import {
  IconActivity,
  IconBolt,
  IconCopy,
  IconCrosshair,
  IconDesktop,
  IconExternal,
  IconPhone,
  IconSliders,
  IconSplit,
  IconTablet,
} from './Icons.jsx';

const COMPARE_OPTIONS = [
  { key: 'control', label: 'Variant A (Control)' },
  { key: 'prefilled', label: 'Variant B' },
  { key: 'variant_c', label: 'Variant C' },
];

const DEVICE_MODES = [
  { id: 'desktop', label: 'Desktop viewport', Icon: IconDesktop },
  { id: 'tablet', label: 'Tablet viewport (768px)', Icon: IconTablet },
  { id: 'mobile', label: 'Mobile viewport (390px)', Icon: IconPhone },
];

export function LiveProxyViewport({
  experiment,
  draftVariants,
  anonId,
  apiBaseUrl,
  isConfigured,
  viewMode,
  compareLeftKey,
  compareRightKey,
  previewOverride,
  pickMode,
  showOverlay,
  revision,
  devToolsOpen,
  onChangeCompareLeft,
  onChangeCompareRight,
  onClearPreviewOverride,
  onToggleViewMode,
  onTogglePickMode,
  onToggleOverlay,
  onToggleDevTools,
  onElementPicked,
  onDomOutline,
  onConsoleLog,
  onVariantResolved,
  onConversionTracked,
}) {
  const flagsmith = useFlagsmith();
  const activeFlagKey = experiment.flagKey || EXPERIMENT_FLAG_KEY;
  const experimentFlag = useExperiment(activeFlagKey);
  const flagsmithVariantKey = isConfigured ? mapFlagToVariantKey(experimentFlag) : 'control';
  const activeSingleVariantKey = previewOverride || flagsmithVariantKey;
  const inExperiment = Boolean(experimentFlag?.experiment?.inExperiment);

  const leftFrameRef = useRef(null);
  const singleFrameRef = useRef(null);
  const rightFrameRef = useRef(null);
  const [conversionNotice, setConversionNotice] = useState(null);
  const [copiedLiveUrl, setCopiedLiveUrl] = useState(false);
  const [deviceSize, setDeviceSize] = useState('desktop');

  useEffect(() => {
    onVariantResolved({
      variantLabel: activeSingleVariantKey,
      inExperiment: !previewOverride && inExperiment,
    });
  }, [activeSingleVariantKey, inExperiment, previewOverride, onVariantResolved]);

  useEffect(() => {
    setConversionNotice(null);
    setCopiedLiveUrl(false);
  }, [anonId, experiment.id, previewOverride]);

  const flushedExposureRef = useRef('');
  useEffect(() => {
    if (!isConfigured || !flagsmith?.eventsEnabled || !inExperiment || previewOverride) return;
    const key = `${anonId}:${activeFlagKey}:${flagsmithVariantKey}:${experimentFlag?.experiment?.id}`;
    if (flushedExposureRef.current === key) return;
    flushedExposureRef.current = key;
    onConsoleLog?.(
      `Flagsmith exposure queued ($flag_exposure → ${activeFlagKey}: ${formatVariantLabel(flagsmithVariantKey)}, Exp #${experimentFlag?.experiment?.id})`,
    );
    flagsmith
      .flushEvents()
      .then(() => {
        onConsoleLog?.(`Flagsmith $flag_exposure registered for ${shortId(anonId)}`);
        onConversionTracked?.();
      })
      .catch(() => {});
  }, [
    isConfigured,
    flagsmith,
    inExperiment,
    previewOverride,
    anonId,
    activeFlagKey,
    flagsmithVariantKey,
    experimentFlag?.experiment?.id,
    onConsoleLog,
    onConversionTracked,
  ]);

  const syncFrameVariant = (frameEl, variantKey, allowPick) => {
    const win = frameEl?.contentWindow;
    if (!win) return;
    const variantPayload = draftVariants?.[variantKey];
    if (variantPayload) {
      win.postMessage({ type: 'FIRSTRUN_LIVE_PATCH', variant: variantPayload }, '*');
    }
    if (allowPick) {
      win.postMessage({ type: 'FIRSTRUN_SET_PICK_MODE', enabled: pickMode }, '*');
    }
  };

  useEffect(() => {
    if (viewMode === 'compare') {
      syncFrameVariant(leftFrameRef.current, compareLeftKey, false);
      syncFrameVariant(rightFrameRef.current, compareRightKey, true);
    } else {
      syncFrameVariant(singleFrameRef.current, activeSingleVariantKey, true);
    }
  }, [draftVariants, viewMode, compareLeftKey, compareRightKey, activeSingleVariantKey]);

  useEffect(() => {
    const targetFrame = viewMode === 'compare' ? rightFrameRef.current : singleFrameRef.current;
    if (targetFrame?.contentWindow) {
      targetFrame.contentWindow.postMessage(
        { type: 'FIRSTRUN_SET_PICK_MODE', enabled: pickMode },
        '*',
      );
    }
  }, [pickMode, viewMode]);

  useEffect(() => {
    async function handleFrameMessage(event) {
      const data = event?.data;
      if (!data || (data.experimentId && data.experimentId !== experiment.id)) return;

      if (data.type === 'FIRSTRUN_DOM_OUTLINE' && Array.isArray(data.nodes)) {
        onDomOutline(data.nodes);
        return;
      }

      if (data.type === 'FIRSTRUN_ELEMENT_PICKED') {
        onConsoleLog?.(`Picked ${data.selector} (<${data.tag}>)`);
        onElementPicked(data);
        return;
      }

      if (data.type === 'FIRSTRUN_GUARDRAIL_SCROLL') {
        onConsoleLog?.(`Guardrail scroll_depth: ${data.scrollPct}% (${formatVariantLabel(data.variantKey)})`);
        if (
          viewMode === 'single' &&
          !previewOverride &&
          isConfigured &&
          Number.isFinite(data.scrollPct)
        ) {
          flagsmith.trackEvent('max_scroll_pct', {
            value: data.scrollPct,
            metadata: { variant: flagsmithVariantKey, experiment_id: experiment.id },
          });
          flagsmith.flushEvents();
        }
        return;
      }

      if (data.type !== 'FIRSTRUN_GOAL_CLICK') return;

      onConsoleLog?.(
        `Goal click "${data.label || 'CTA'}" on ${formatVariantLabel(data.variantKey)} (${(data.elapsedMs / 1000).toFixed(1)}s)`,
      );

      if (viewMode === 'compare' || previewOverride) {
        setConversionNotice({
          mode: 'preview',
          text: `Click captured on "${data.label || 'CTA'}" (${formatVariantLabel(data.variantKey)}). Switch to Flagsmith Live or open /live to log real conversions.`,
        });
        onConversionTracked?.();
        return;
      }

      if (!isConfigured) {
        setConversionNotice({
          mode: 'unconfigured',
          text: `CTA clicked ("${data.label || 'CTA'}"). Configure VITE_FLAGSMITH_ENV_KEY to track ${CONVERSION_EVENT_NAME}.`,
        });
        onConversionTracked?.();
        return;
      }

      const dedupeId = `${anonId}:${experiment.id}`;
      if (hasRecordedConversion(dedupeId)) {
        setConversionNotice({
          mode: 'deduped',
          text: `Goal clicked ("${data.label || 'CTA'}"). ${CONVERSION_EVENT_NAME} already recorded for ${shortId(anonId)}.`,
        });
        onConversionTracked?.();
        return;
      }

      markConversionRecorded(dedupeId);
      const metricName = experiment.metricName || CONVERSION_EVENT_NAME;
      flagsmith.trackEvent(metricName, {
        value: data.elapsedMs,
        metadata: {
          variant: flagsmithVariantKey,
          target_url: experiment.targetUrl,
          experiment_id: experiment.id,
          cta_label: data.label || '',
        },
      });
      await flagsmith.flushEvents();

      setConversionNotice({
        mode: 'tracked',
        text: `Tracked & flushed ${metricName} (${(data.elapsedMs / 1000).toFixed(1)}s) for ${shortId(anonId)} on ${formatVariantLabel(flagsmithVariantKey)}.`,
      });
      onConversionTracked?.();
    }

    window.addEventListener('message', handleFrameMessage);
    return () => window.removeEventListener('message', handleFrameMessage);
  }, [
    anonId,
    experiment.id,
    experiment.metricName,
    experiment.targetUrl,
    flagsmith,
    flagsmithVariantKey,
    isConfigured,
    onConsoleLog,
    onConversionTracked,
    onDomOutline,
    onElementPicked,
    previewOverride,
    viewMode,
  ]);

  const buildProxyUrl = (variantKey) =>
    `${apiBaseUrl}/api/proxy?experimentId=${encodeURIComponent(
      experiment.id,
    )}&variant=${encodeURIComponent(variantKey)}&rev=${revision}&visitor=${encodeURIComponent(
      anonId,
    )}${showOverlay ? '&overlay=1' : ''}`;

  const standaloneLivePath = `${apiBaseUrl}/live/${encodeURIComponent(experiment.id)}?fresh=1`;
  const shareableLiveUrl =
    typeof window !== 'undefined' && standaloneLivePath.startsWith('/')
      ? `${window.location.origin}${standaloneLivePath}`
      : standaloneLivePath;

  async function handleCopyLiveLink() {
    try {
      await navigator.clipboard.writeText(shareableLiveUrl);
      setCopiedLiveUrl(true);
      onConsoleLog?.(`Copied live link: ${shareableLiveUrl}`);
      setTimeout(() => setCopiedLiveUrl(false), 2200);
    } catch {
      onConsoleLog?.(`Shareable link ready: ${shareableLiveUrl}`);
    }
  }

  return (
    <div className="wb-card viewport-card" aria-labelledby="viewport-heading">
      <div className="prompt-header">
        <div>
          <h3 id="viewport-heading" className="section-heading">
            <IconActivity size={17} />
            Live preview
          </h3>
          <p className="hint-text hint-text-spaced">
            {viewMode === 'compare'
              ? 'Compare the original and a variant side by side.'
              : pickMode
                ? 'Click a button, headline, or section in the preview to edit it.'
                : previewOverride
                  ? `Previewing ${formatVariantLabel(previewOverride)} — switch back to Flagsmith Live for real conversion tracking.`
                  : `Flagsmith Live (${activeFlagKey}): visitor ${shortId(anonId)} assigned ${formatVariantLabel(activeSingleVariantKey)}.`}
          </p>
        </div>

        <div className="session-controls">
          <button
            type="button"
            aria-pressed={viewMode === 'single' && !previewOverride}
            className={`wb-btn wb-btn-sm ${
              viewMode === 'single' && !previewOverride ? 'wb-btn-primary' : 'wb-btn-secondary'
            }`}
            onClick={() => {
              if (viewMode === 'compare') onToggleViewMode();
              onClearPreviewOverride?.();
            }}
          >
            <IconBolt size={14} />
            Flagsmith Live
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'compare'}
            className={`wb-btn wb-btn-sm ${viewMode === 'compare' ? 'wb-btn-active' : 'wb-btn-secondary'}`}
            onClick={onToggleViewMode}
          >
            <IconSplit size={14} />
            Compare
          </button>
          <button
            type="button"
            aria-pressed={devToolsOpen}
            className={`wb-btn wb-btn-sm ${devToolsOpen ? 'wb-btn-active' : 'wb-btn-secondary'}`}
            onClick={onToggleDevTools}
          >
            <IconSliders size={14} />
            Designer (F12)
          </button>
          <button
            type="button"
            aria-pressed={pickMode}
            className={`wb-btn wb-btn-sm ${pickMode ? 'wb-btn-active' : 'wb-btn-secondary'}`}
            onClick={onTogglePickMode}
          >
            <IconCrosshair size={14} />
            {pickMode ? 'Picking element' : 'Pick element'}
          </button>
          <button
            type="button"
            aria-pressed={showOverlay}
            className={`wb-btn wb-btn-sm ${showOverlay ? 'wb-btn-active' : 'wb-btn-secondary'}`}
            onClick={onToggleOverlay}
          >
            Click Badges
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-sm"
            onClick={handleCopyLiveLink}
          >
            <IconCopy size={14} />
            {copiedLiveUrl ? 'Copied /live' : 'Copy /live'}
          </button>
          <a
            href={standaloneLivePath}
            target="_blank"
            rel="noopener noreferrer"
            className="wb-btn wb-btn-secondary wb-btn-sm"
          >
            <IconExternal size={14} />
            Open /live
          </a>
        </div>
      </div>

      {conversionNotice && (
        <div
          className={
            conversionNotice.mode === 'tracked' || conversionNotice.mode === 'deduped'
              ? 'event-receipt'
              : 'banner'
          }
          role="status"
          aria-live="polite"
        >
          <span>{conversionNotice.text}</span>
          {conversionNotice.mode === 'preview' && (
            <button
              type="button"
              className="wb-btn wb-btn-sm wb-btn-primary"
              onClick={() => {
                if (viewMode === 'compare') onToggleViewMode();
                onClearPreviewOverride?.();
              }}
            >
              Switch to Flagsmith Live
            </button>
          )}
        </div>
      )}

      {viewMode === 'compare' ? (
        <div className="compare-grid">
          <div className="compare-pane">
            <div className="compare-pane-bar">
              <span className="status-badge status-neutral">Baseline Pane</span>
              <select
                aria-label="Left comparison variant"
                className="compare-select"
                value={compareLeftKey}
                onChange={(e) => onChangeCompareLeft(e.target.value)}
              >
                {COMPARE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <iframe
              ref={leftFrameRef}
              key={`left-${experiment.id}-${compareLeftKey}-${revision}-${showOverlay}`}
              title={`Left comparison view (${formatVariantLabel(compareLeftKey)})`}
              src={buildProxyUrl(compareLeftKey)}
              className="proxy-iframe compare-iframe"
              onLoad={() => syncFrameVariant(leftFrameRef.current, compareLeftKey, false)}
            />
          </div>

          <div className="compare-pane">
            <div className="compare-pane-bar">
              <span className="status-badge status-neutral">Editable Pane</span>
              <select
                aria-label="Right comparison variant"
                className="compare-select"
                value={compareRightKey}
                onChange={(e) => onChangeCompareRight(e.target.value)}
              >
                {COMPARE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <iframe
              ref={rightFrameRef}
              key={`right-${experiment.id}-${compareRightKey}-${revision}-${showOverlay}`}
              title={`Right comparison view (${formatVariantLabel(compareRightKey)})`}
              src={buildProxyUrl(compareRightKey)}
              className="proxy-iframe compare-iframe"
              onLoad={() => syncFrameVariant(rightFrameRef.current, compareRightKey, true)}
            />
          </div>
        </div>
      ) : (
        <div className="viewport-stage">
          <div className={`browser-chrome device-${deviceSize}`}>
            <div className="browser-toolbar">
              <div className="browser-dots" aria-hidden="true">
                <span className="browser-dot" />
                <span className="browser-dot" />
                <span className="browser-dot" />
              </div>
              <div className="browser-address" title={experiment.targetUrl}>
                {experiment.targetUrl}
              </div>
              <div className="device-switcher" role="group" aria-label="Viewport device width">
                {DEVICE_MODES.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    aria-pressed={deviceSize === id}
                    className={`device-btn ${deviceSize === id ? 'is-active' : ''}`}
                    onClick={() => setDeviceSize(id)}
                  >
                    <Icon size={14} />
                  </button>
                ))}
              </div>
              <span className="status-badge status-neutral">{formatVariantLabel(activeSingleVariantKey)}</span>
            </div>
            <iframe
              ref={singleFrameRef}
              key={`single-${experiment.id}-${activeSingleVariantKey}-${revision}-${showOverlay}`}
              title={`Live proxied experiment for ${experiment.targetUrl}`}
              src={buildProxyUrl(activeSingleVariantKey)}
              className="proxy-iframe"
              onLoad={() => syncFrameVariant(singleFrameRef.current, activeSingleVariantKey, true)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
