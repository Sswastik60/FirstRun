import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function loadFlagsmithModule() {
  const isoPath = path.join(
    rootDir,
    'client/node_modules/@flagsmith/flagsmith/isomorphic.js',
  );
  if (!fs.existsSync(isoPath)) {
    return null;
  }
  return require(isoPath);
}

function getConfig() {
  const envKey = (process.env.VITE_FLAGSMITH_ENV_KEY || '').trim();
  const api = (process.env.VITE_FLAGSMITH_API_URL || '').trim();
  const eventsApiUrl = (process.env.VITE_FLAGSMITH_EVENTS_API_URL || '').trim();
  const isConfigured =
    Boolean(envKey) && envKey !== 'your_client_side_environment_key_here';

  return { envKey, api, eventsApiUrl, isConfigured };
}

function mapFlagToVariantKey(flag) {
  const value = String(flag?.value || '').trim();
  const variant = String(flag?.variant || '').trim();

  if (value.startsWith('{')) {
    try {
      const parsed = JSON.parse(value);
      if (parsed?.key === 'variant_c') return 'variant_c';
      if (parsed?.key === 'prefilled' || parsed?.key === 'variant_b') return 'prefilled';
    } catch {
      // Ignore malformed JSON string values.
    }
  }

  if (value === 'variant_c' || variant === 'variant_c') return 'variant_c';
  if (
    value === 'prefilled' ||
    variant === 'prefilled' ||
    value === 'variant_b' ||
    variant === 'variant_b'
  ) {
    return 'prefilled';
  }
  return 'control';
}

/**
 * Evaluates a Flagsmith experiment flag on the server for standalone /live/:id visitors.
 */
export async function evaluateFlagForVisitor({ visitorId, flagKey = 'first_run_experience' }) {
  const cfg = getConfig();
  const mod = loadFlagsmithModule();

  if (!cfg.isConfigured || !mod) {
    return {
      variantKey: 'control',
      inExperiment: false,
      configured: false,
    };
  }

  const client = mod.createFlagsmithInstance();
  try {
    const initConfig = {
      environmentID: cfg.envKey,
      identity: visitorId,
      cacheFlags: false,
      enableAnalytics: true,
      enableEvents: true,
    };
    if (cfg.api) initConfig.api = cfg.api;
    if (cfg.eventsApiUrl) initConfig.eventProcessorConfig = { eventsApiUrl: cfg.eventsApiUrl };

    await client.init(initConfig);
    const flag = client.getExperimentFlag(flagKey);
    await client.flushEvents();

    return {
      variantKey: mapFlagToVariantKey(flag),
      inExperiment: Boolean(flag?.experiment?.inExperiment),
      configured: true,
    };
  } catch (err) {
    return {
      variantKey: 'control',
      inExperiment: false,
      configured: false,
      error: err?.message || 'Flagsmith evaluation failed',
    };
  } finally {
    await client.close(2000).catch(() => {});
  }
}

/**
 * Records a conversion event in Flagsmith for standalone /live/:id visitors.
 */
export async function trackConversionForVisitor({
  visitorId,
  metricName = 'first_request_success',
  variantKey,
  elapsedMs,
  targetUrl,
}) {
  const cfg = getConfig();
  const mod = loadFlagsmithModule();

  if (!cfg.isConfigured || !mod) {
    return { tracked: false, reason: 'flagsmith_not_configured' };
  }

  const client = mod.createFlagsmithInstance();
  try {
    const initConfig = {
      environmentID: cfg.envKey,
      identity: visitorId,
      cacheFlags: false,
      enableAnalytics: true,
      enableEvents: true,
    };
    if (cfg.api) initConfig.api = cfg.api;
    if (cfg.eventsApiUrl) initConfig.eventProcessorConfig = { eventsApiUrl: cfg.eventsApiUrl };

    await client.init(initConfig);
    client.trackEvent(metricName, {
      value: Number.isFinite(elapsedMs) ? elapsedMs : undefined,
      metadata: {
        variant: variantKey,
        target_url: targetUrl,
        source: 'live_proxy',
      },
    });
    await client.flushEvents();
    return { tracked: true };
  } finally {
    await client.close(2000).catch(() => {});
  }
}
