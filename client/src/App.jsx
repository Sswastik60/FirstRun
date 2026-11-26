import { useCallback, useEffect, useMemo, useState } from 'react';
import flagsmith from '@flagsmith/flagsmith';
import { FlagsmithProvider, useFlagsmithLoading } from '@flagsmith/flagsmith/react';
import { HeaderBar } from './components/HeaderBar.jsx';
import { TaskPrompt } from './components/TaskPrompt.jsx';
import { RequestBuilder } from './components/RequestBuilder.jsx';
import { ResponsePanel } from './components/ResponsePanel.jsx';
import {
  buildFlagsmithOptions,
  getFlagsmithEnvConfig,
} from './lib/flagsmithConfig.js';
import { getOrCreateAnonId, rotateAnonId } from './lib/identity.js';

function SandboxWorkspace({ anonId, envConfig, sdkError, onResetVisitor }) {
  const loadingState = useFlagsmithLoading();
  const [variantState, setVariantState] = useState({
    variantLabel: 'control',
    inExperiment: false,
  });
  const [exposedAtMs, setExposedAtMs] = useState(() => Date.now());
  const [result, setResult] = useState(null);
  const [isResetting, setIsResetting] = useState(false);

  const handleVariantResolved = useCallback((nextState) => {
    setVariantState((prev) =>
      prev.variantLabel === nextState.variantLabel &&
      prev.inExperiment === nextState.inExperiment
        ? prev
        : nextState,
    );
  }, []);

  async function handleReset() {
    setIsResetting(true);
    setResult(null);
    setExposedAtMs(Date.now());
    try {
      await onResetVisitor();
    } finally {
      setIsResetting(false);
    }
  }

  // Flush any buffered exposures or conversion events if the user closes/hides the tab.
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

  const isWaitingForInitialFlags =
    envConfig.isConfigured &&
    !sdkError &&
    (Boolean(loadingState?.isLoading) || isResetting);

  return (
    <div className="app-shell">
      <HeaderBar
        anonId={anonId}
        variantLabel={variantState.variantLabel}
        inExperiment={variantState.inExperiment}
        isConfigured={envConfig.isConfigured}
        isResetting={isResetting}
        onResetVisitor={handleReset}
      />

      <main className="main-content">
        {!envConfig.isConfigured && (
          <div className="banner" role="alert">
            <strong>Flagsmith key not configured:</strong> Copy <code>.env.example</code> to{' '}
            <code>.env</code> and set <code>VITE_FLAGSMITH_ENV_KEY</code>. FirstRun never
            assigns A/B variants locally in app code.
          </div>
        )}

        {envConfig.isConfigured && sdkError && (
          <div className="banner" role="alert">
            <strong>Flagsmith connection warning:</strong> {sdkError}. Verify your Flagsmith
            API URL (<code>{envConfig.api || 'Flagsmith Cloud'}</code>) and environment key.
          </div>
        )}

        <TaskPrompt />

        {isWaitingForInitialFlags ? (
          <div className="skeleton-block" role="status" aria-busy="true" aria-label="Loading Flagsmith experiment" />
        ) : (
          <div className="workbench-grid">
            <RequestBuilder
              anonId={anonId}
              apiBaseUrl={envConfig.apiBaseUrl}
              isConfigured={envConfig.isConfigured}
              exposedAtMs={exposedAtMs}
              onVariantResolved={handleVariantResolved}
              onResult={setResult}
            />
            <ResponsePanel result={result} anonId={anonId} />
          </div>
        )}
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
      <SandboxWorkspace
        anonId={anonId}
        envConfig={envConfig}
        sdkError={sdkError}
        onResetVisitor={handleResetVisitor}
      />
    </FlagsmithProvider>
  );
}
