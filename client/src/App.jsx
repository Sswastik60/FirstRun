import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import flagsmith from '@flagsmith/flagsmith';
import { FlagsmithProvider, useFlagsmithLoading } from '@flagsmith/flagsmith/react';
import {
  LandingCapabilities,
  LandingChapterRail,
  LandingFooter,
  LandingHero,
  LandingMarquee,
  LandingNav,
  LandingProjects,
  LandingThesis,
} from './components/LandingSections.jsx';
import { HeaderBar } from './components/HeaderBar.jsx';
import { JudgePresetBar } from './components/JudgePresetBar.jsx';
import { EmptyWorkspaceState } from './components/EmptyWorkspaceState.jsx';
import { DevToolsDrawer } from './components/DevToolsDrawer.jsx';
import { LiveProxyViewport } from './components/LiveProxyViewport.jsx';
import { BayesianResultsPanel } from './components/BayesianResultsPanel.jsx';
import {
  buildFlagsmithOptions,
  getFlagsmithEnvConfig,
} from './lib/flagsmithConfig.js';
import { getOrCreateAnonId, rotateAnonId } from './lib/identity.js';

function getCurrentRoute() {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
  };
}

// The saved StreamFlix demonstration contains synthetic demo traffic. Reuse it
// instead of creating a fresh Flagsmith experiment each time the studio opens.
const STREAMFLIX_DEMO_EXPERIMENT = 'exp_0c4fbf46';

function LiveProxyWorkspace({ anonId, envConfig, sdkError, onResetVisitor }) {
  const [route, setRoute] = useState(getCurrentRoute);
  const isStudio = route.pathname.replace(/\/$/, '') === '/studio';
  const openedRoute = useRef(null);
  const loadingState = useFlagsmithLoading();
  const [presets, setPresets] = useState([]);
  const [statusInfo, setStatusInfo] = useState(null);
  const [activePresetId, setActivePresetId] = useState(null);
  const [experiment, setExperiment] = useState(null);
  const [draftVariants, setDraftVariants] = useState(null);
  const [editingKey, setEditingKey] = useState('prefilled');
  const [viewMode, setViewMode] = useState('single');
  const [compareLeftKey, setCompareLeftKey] = useState('control');
  const [compareRightKey, setCompareRightKey] = useState('prefilled');
  const [devToolsOpen, setDevToolsOpen] = useState(true);
  const [previewOverride, setPreviewOverride] = useState(null);
  const [pickMode, setPickMode] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [pickedElement, setPickedElement] = useState(null);
  const [domOutline, setDomOutline] = useState([]);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [revision, setRevision] = useState(1);
  const [signalTick, setSignalTick] = useState(0);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [variantState, setVariantState] = useState({
    variantLabel: 'control',
    inExperiment: false,
  });
  const [isResetting, setIsResetting] = useState(false);

  const apiBase = envConfig.apiBaseUrl;

  const navigateTo = useCallback((nextHref) => {
    const url = new URL(nextHref, window.location.origin);
    if (url.pathname === window.location.pathname && url.search === window.location.search) {
      return;
    }
    window.history.pushState({}, '', url.pathname + url.search);
    setRoute(getCurrentRoute());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getCurrentRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const appendLog = useCallback((message) => {
    const ts = new Date().toLocaleTimeString();
    setConsoleLogs((prev) => [{ ts, message }, ...prev].slice(0, 40));
  }, []);

  useEffect(() => {
    fetch(`${apiBase}/api/presets`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.presets)) {
          setPresets(data.presets);
        }
      })
      .catch(() => {});

    fetch(`${apiBase}/api/status`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok) setStatusInfo(data);
      })
      .catch(() => {});
  }, [apiBase]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'F12') {
        e.preventDefault();
        setDevToolsOpen((open) => !open);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    function handlePageExit() {
      if (flagsmith.eventsEnabled) {
        flagsmith.flushEvents();
      }
    }
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        handlePageExit();
      }
    }
    window.addEventListener('pagehide', handlePageExit);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', handlePageExit);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleVariantResolved = useCallback((nextState) => {
    setVariantState((prev) =>
      prev.variantLabel === nextState.variantLabel &&
      prev.inExperiment === nextState.inExperiment
        ? prev
        : nextState,
    );
  }, []);

  const refreshFlagsmithForCurrentVisitor = useCallback(
    async (expectedFlagKey = null) => {
      if (!envConfig.isConfigured) return;
      const runIdentify = async () => {
        try {
          await flagsmith.identify(anonId);
          if (!expectedFlagKey) return true;
          const allFlags = flagsmith.getAllFlags?.() || {};
          const f = allFlags[expectedFlagKey.toLowerCase()];
          return Boolean(f?.enabled && f?.experiment?.inExperiment);
        } catch (err) {
          appendLog(`Flagsmith SDK refresh failed: ${err?.message || 'error'}`);
          return true;
        }
      };

      const ready = await runIdentify();
      if (!ready && expectedFlagKey) {
        // Flagsmith Cloud Edge replicates new flags asynchronously (~1-3s); poll cleanly in background
        for (const delay of [900, 1500, 2200]) {
          await new Promise((r) => setTimeout(r, delay));
          if (await runIdentify()) break;
        }
      }
    },
    [envConfig.isConfigured, anonId, appendLog],
  );

  const launchExperiment = useCallback(
    async (payload, presetId = null) => {
      // Invalidate an in-flight saved-experiment request before choosing a new target.
      openedRoute.current = null;
      setIsInspecting(true);
      setApiError(null);
      setActivePresetId(presetId);
      setPickedElement(null);
      setDomOutline([]);
      setPickMode(false);
      try {
        const res = await fetch(`${apiBase}/api/experiments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          throw new Error(data?.message || `Failed to inspect URL (HTTP ${res.status})`);
        }
        const createdExp = data.experiment;
        if (createdExp?.flagsmithSync?.synced) {
          appendLog(
            `Auto-created Flagsmith flag ${createdExp.flagsmithSync.flagKey} & started Experiment #${createdExp.flagsmithSync.flagsmithExperimentId}`,
          );
          // Show workbench immediately while syncing Edge flags without blocking the initial paint
          void refreshFlagsmithForCurrentVisitor(createdExp.flagsmithSync.flagKey);
        } else if (data.flagsmithSyncError) {
          appendLog(`Flagsmith auto-sync warning: ${data.flagsmithSyncError}`);
        }
        setExperiment(createdExp);
        setDraftVariants(createdExp.variants);
        setPreviewOverride(null);
        setDevToolsOpen(true);
        setRevision((r) => r + 1);
        setSignalTick((t) => t + 1);
        appendLog(
          `Loaded ${createdExp.targetUrl} (AI: ${createdExp.generatedBy || 'heuristic'})`,
        );
      } catch (err) {
        setApiError(err?.message || 'Unable to inspect target site.');
      } finally {
        setIsInspecting(false);
      }
    },
    [apiBase, appendLog, refreshFlagsmithForCurrentVisitor],
  );

  const openSavedExperiment = useCallback((experimentId, routeKey) => {
    openedRoute.current = routeKey;
    setIsInspecting(true);
    setApiError(null);
    setExperiment(null);
    fetch(`${apiBase}/api/experiments/${encodeURIComponent(experimentId)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data?.ok || !data.experiment) {
          throw new Error(experimentId === STREAMFLIX_DEMO_EXPERIMENT
            ? 'The saved StreamFlix demo is unavailable on this server. Choose another example or create an experiment from a URL.'
            : (data?.message || 'Experiment could not be opened.'));
        }
        if (openedRoute.current !== routeKey) return;
        const loaded = data.experiment;
        setExperiment(loaded);
        setDraftVariants(loaded.variants);
        setActivePresetId(loaded.presetId || null);
        setPreviewOverride(null);
        setPickedElement(null);
        setDomOutline([]);
        setPickMode(false);
        setDevToolsOpen(true);
        setRevision((r) => r + 1);
        setSignalTick((t) => t + 1);
        if (loaded.flagsmithSync?.synced) void refreshFlagsmithForCurrentVisitor(loaded.flagKey);
        appendLog(`Opened experiment ${loaded.id}`);
      })
      .catch((err) => {
        if (openedRoute.current === routeKey) setApiError(err?.message || 'Unable to open experiment.');
      })
      .finally(() => {
        if (openedRoute.current === routeKey) setIsInspecting(false);
      });
  }, [apiBase, appendLog, refreshFlagsmithForCurrentVisitor]);

  const selectPreset = useCallback((presetId) => {
    if (presetId === 'streamflix-demo') {
      openSavedExperiment(STREAMFLIX_DEMO_EXPERIMENT, `experiment:${STREAMFLIX_DEMO_EXPERIMENT}`);
    } else {
      launchExperiment({ presetId }, presetId);
    }
  }, [openSavedExperiment, launchExperiment]);

  useEffect(() => {
    if (!isStudio) {
      openedRoute.current = null;
      setIsInspecting(false);
      return;
    }
    const params = new URLSearchParams(route.search);
    const requestedExperiment = params.get('experiment');
    const demoParam = params.get('demo');
    const demoPresetMap = {
      streamflix: 'streamflix-demo',
      'streamflix-demo': 'streamflix-demo',
      'flagsmith-docs': 'flagsmith-docs',
      'hacker-news': 'hacker-news',
      'wikipedia-ab': 'wikipedia-ab',
    };
    const presetId = demoParam ? demoPresetMap[demoParam] : null;
    const experimentId = requestedExperiment || (!demoParam || presetId === 'streamflix-demo' ? STREAMFLIX_DEMO_EXPERIMENT : null);
    const routeKey = experimentId ? `experiment:${experimentId}` : presetId ? `preset:${presetId}` : null;
    if (!routeKey) {
      if (openedRoute.current?.startsWith('experiment:')) setIsInspecting(false);
      openedRoute.current = null;
      return;
    }
    if (openedRoute.current === routeKey) return;
    openedRoute.current = routeKey;

    if (experimentId) {
      if (!/^exp_[a-zA-Z0-9_-]+$/.test(experimentId)) {
        setApiError('Invalid experiment ID.');
        return;
      }
      openSavedExperiment(experimentId, routeKey);
    } else if (presetId) {
      launchExperiment({ presetId }, presetId);
    }
  }, [isStudio, route.search, launchExperiment, openSavedExperiment]);

  async function handleSaveVariants(nextVariants) {
    if (!experiment) return;
    setIsSaving(true);
    setApiError(null);
    try {
      const res = await fetch(
        `${apiBase}/api/experiments/${encodeURIComponent(experiment.id)}/variants`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ variants: nextVariants }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || 'Failed to save variant edits.');
      }
      setExperiment(data.experiment);
      setDraftVariants(data.experiment.variants);
      setPickMode(false);
      setRevision((r) => r + 1);
      appendLog(`Saved custom edits for ${experiment.id}`);
    } catch (err) {
      setApiError(err?.message || 'Failed to update variants.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRegenerateAi() {
    if (!experiment) return;
    setIsRegenerating(true);
    setApiError(null);
    try {
      const res = await fetch(
        `${apiBase}/api/experiments/${encodeURIComponent(experiment.id)}/ai-regenerate`,
        { method: 'POST' },
      );
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || 'AI regeneration failed.');
      }
      setExperiment(data.experiment);
      setDraftVariants(data.experiment.variants);
      setRevision((r) => r + 1);
      appendLog(`Regenerated variants via ${data.experiment.generatedBy}`);
    } catch (err) {
      setApiError(err?.message || 'AI regeneration failed.');
    } finally {
      setIsRegenerating(false);
    }
  }

  async function handleSyncFlagsmith() {
    if (!experiment) return;
    setIsSyncing(true);
    setApiError(null);
    try {
      const res = await fetch(
        `${apiBase}/api/experiments/${encodeURIComponent(experiment.id)}/sync-flagsmith`,
        { method: 'POST' },
      );
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || 'Flagsmith sync failed.');
      }
      setExperiment(data.experiment);
      await refreshFlagsmithForCurrentVisitor(data.syncInfo?.flagKey || data.experiment?.flagKey);
      setSignalTick((t) => t + 1);
      appendLog(
        `Synced to Flagsmith flag ${data.syncInfo?.flagKey} (Experiment #${data.syncInfo?.flagsmithExperimentId})`,
      );
    } catch (err) {
      setApiError(err?.message || 'Flagsmith sync failed.');
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleReset() {
    setIsResetting(true);
    try {
      await onResetVisitor();
      setRevision((r) => r + 1);
      setSignalTick((t) => t + 1);
    } finally {
      setIsResetting(false);
    }
  }

  function handleHighlightSelector(selector) {
    const frames = document.querySelectorAll('.proxy-iframe');
    const targetFrame = viewMode === 'compare' && frames.length > 1 ? frames[1] : frames[0];
    if (targetFrame?.contentWindow) {
      targetFrame.contentWindow.postMessage(
        { type: 'FIRSTRUN_HIGHLIGHT_SELECTOR', selector },
        '*',
      );
    }
  }

  const isWaitingForInitialFlags =
    envConfig.isConfigured &&
    !sdkError &&
    (Boolean(loadingState?.isLoading) || isResetting);

  if (!isStudio) {
    return (
      <div className="site-root lp-page view-transition-fade" key="landing-view">
        <LandingNav onNavigate={navigateTo} />
        <LandingChapterRail />
        <main id="top" tabIndex={-1}>
          <LandingHero
            onNavigate={navigateTo}
            onRunHeroDemo={() => navigateTo('/studio?demo=streamflix')}
          />
          <LandingMarquee />
          <LandingThesis onNavigate={navigateTo} />
          <LandingCapabilities />
          <LandingProjects onNavigate={navigateTo} />
        </main>
        <LandingFooter onNavigate={navigateTo} />
      </div>
    );
  }

  return (
    <div className="site-root studio-view-enter" key="studio-view">
      <header className="studio-page-nav">
        <a
          href="/"
          className="studio-brand-back"
          aria-label="Back to FirstRun Landing Page"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <polygon points="12,3 22,20 2,20" stroke="#c7f55d" strokeWidth="1.8" fill="none" />
            <polygon points="12,9 17.5,18 6.5,18" stroke="#eef2f7" strokeWidth="1.2" fill="none" />
          </svg>
          <span>← FIRSTRUN</span>
        </a>

        <div className="studio-nav-center">
          <span className="studio-nav-mode is-active">Experimentation Studio</span>
          {experiment?.flagsmithSync?.synced && (
            <span className="studio-nav-flag" title={`Flagsmith Feature: ${experiment.flagsmithSync.flagKey}`}>
              {experiment.flagsmithSync.flagKey} · Exp #{experiment.flagsmithSync.flagsmithExperimentId}
            </span>
          )}
        </div>

        <HeaderBar
          anonId={anonId}
          variantLabel={variantState.variantLabel}
          inExperiment={variantState.inExperiment}
          isConfigured={envConfig.isConfigured}
          isLocalUrlOnRemoteHost={envConfig.isLocalUrlOnRemoteHost || envConfig.serverUnreachable}
          sdkError={sdkError}
          isResetting={isResetting}
          onResetVisitor={handleReset}
        />
      </header>
      <main id="top" tabIndex={-1}>
        <section
          id="workbench"
          className={`section workbench-section ${experiment || isInspecting ? 'is-workspace-open' : ''}`}
          data-screen="free"
          aria-labelledby="workbench-heading"
        >
          <div className="wrap workbench-wrap">
            <div className="workbench-head-row">
              <div className="section-head workbench-section-head">
                <h2 id="workbench-heading">
                  Live experiment workbench.{' '}
                  <span className="muted">Enter any URL to auto-create Flagsmith flags, launch A/B/C variants, and stream real events.</span>
                </h2>
              </div>
            </div>

            {!envConfig.isConfigured && (
              <div className="banner" role="alert">
                <span>
                  <strong>Flagsmith Offline:</strong>{' '}
                  {envConfig.serverError ||
                    'Set reachable VITE_FLAGSMITH_ENV_KEY, VITE_FLAGSMITH_API_URL, and FLAGSMITH_ADMIN_TOKEN so Flagsmith creates live experiments and logs events.'}
                </span>
              </div>
            )}

            <JudgePresetBar
              presets={presets}
              activePresetId={activePresetId}
              hasExperiment={Boolean(experiment)}
              currentUrl={experiment?.targetUrl || ''}
              statusInfo={statusInfo}
              isLoading={isInspecting}
              onSelectPreset={selectPreset}
              onSubmitUrl={(url) => launchExperiment({ url }, null)}
              onSubmitHtml={(html, url) => launchExperiment({ html, url }, null)}
            />

            {apiError && (
              <div className="banner banner-error" role="alert">
                <span>
                  <strong>Error:</strong> {apiError}
                </span>
              </div>
            )}

            {!experiment && !isInspecting && (
              <EmptyWorkspaceState
                presets={presets}
                isLoading={isInspecting}
                onSelectPreset={selectPreset}
              />
            )}

            {isInspecting && !experiment && (
              <div
                className="skeleton-block"
                role="status"
                aria-busy="true"
                aria-label="Snapshotting site and generating AI variants"
              />
            )}

            {experiment && (
              <div className="workbench-active-stack">
                <div className={`studio-workspace ${devToolsOpen ? 'with-devtools' : ''}`}>
                  {isWaitingForInitialFlags ? (
                    <div
                      className="skeleton-block"
                      role="status"
                      aria-busy="true"
                      aria-label="Loading Flagsmith assignment"
                    />
                  ) : (
                    <LiveProxyViewport
                      experiment={experiment}
                      draftVariants={draftVariants || experiment.variants}
                      anonId={anonId}
                      apiBaseUrl={apiBase}
                      isConfigured={envConfig.isConfigured}
                      viewMode={viewMode}
                      compareLeftKey={compareLeftKey}
                      compareRightKey={compareRightKey}
                      previewOverride={previewOverride}
                      pickMode={pickMode}
                      showOverlay={showOverlay}
                      revision={revision}
                      devToolsOpen={devToolsOpen}
                      onChangeCompareLeft={setCompareLeftKey}
                      onChangeCompareRight={(key) => {
                        setCompareRightKey(key);
                        if (key !== 'control') setEditingKey(key);
                      }}
                      onClearPreviewOverride={() => setPreviewOverride(null)}
                      onToggleViewMode={() =>
                        setViewMode((m) => (m === 'compare' ? 'single' : 'compare'))
                      }
                      onToggleDevTools={() => setDevToolsOpen((o) => !o)}
                      onTogglePickMode={() => {
                        setPickMode((v) => !v);
                        setDevToolsOpen(true);
                      }}
                      onToggleOverlay={() => setShowOverlay((v) => !v)}
                      onElementPicked={(el) => {
                        setPickedElement(el);
                        setPickMode(false);
                        setDevToolsOpen(true);
                      }}
                      onDomOutline={setDomOutline}
                      onConsoleLog={appendLog}
                      onVariantResolved={handleVariantResolved}
                      onConversionTracked={() => setSignalTick((t) => t + 1)}
                    />
                  )}

                  {devToolsOpen && (
                    <DevToolsDrawer
                      experiment={experiment}
                      draftVariants={draftVariants || experiment.variants}
                      editingKey={editingKey}
                      domOutline={domOutline}
                      pickedElement={pickedElement}
                      pickMode={pickMode}
                      consoleLogs={consoleLogs}
                      isSaving={isSaving}
                      isRegenerating={isRegenerating}
                      isSyncing={isSyncing}
                      flagsmithAdminConfigured={Boolean(statusInfo?.flagsmithAdminConfigured)}
                      onChangeEditingKey={(nextKey) => {
                        setEditingKey(nextKey);
                        if (viewMode === 'compare' && nextKey !== 'control') {
                          setCompareRightKey(nextKey);
                        } else if (viewMode === 'single') {
                          setPreviewOverride(nextKey);
                        }
                      }}
                      onDraftChange={setDraftVariants}
                      onTogglePickMode={() => setPickMode((v) => !v)}
                      onHighlightSelector={handleHighlightSelector}
                      onSaveVariants={handleSaveVariants}
                      onRegenerateAi={handleRegenerateAi}
                      onSyncFlagsmith={handleSyncFlagsmith}
                      onClose={() => setDevToolsOpen(false)}
                    />
                  )}
                </div>

                <BayesianResultsPanel
                  experiment={experiment}
                  apiBaseUrl={apiBase}
                  signalTick={signalTick}
                />
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function App() {
  const [anonId, setAnonId] = useState(() => getOrCreateAnonId());
  const [sdkError, setSdkError] = useState(null);
  const envConfig = useMemo(() => getFlagsmithEnvConfig(), []);

  const flagsmithOptions = useMemo(() => {
    if (!envConfig.isConfigured) {
      return undefined;
    }
    return buildFlagsmithOptions({
      anonId,
      onError: (err) => setSdkError(err?.message || 'Failed to fetch Flagsmith flags'),
    });
  }, [envConfig.isConfigured]);

  const handleResetVisitor = useCallback(async () => {
    const nextAnonId = rotateAnonId();
    setSdkError(null);
    if (envConfig.isConfigured) {
      await flagsmith.identify(nextAnonId);
    }
    setAnonId(nextAnonId);
  }, [envConfig.isConfigured]);

  return (
    <FlagsmithProvider flagsmith={flagsmith} options={flagsmithOptions}>
      <LiveProxyWorkspace
        anonId={anonId}
        envConfig={envConfig}
        sdkError={sdkError}
        onResetVisitor={handleResetVisitor}
      />
    </FlagsmithProvider>
  );
}
