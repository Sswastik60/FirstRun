export const EXPERIMENT_FLAG_KEY = 'first_run_experience';
export const CONVERSION_EVENT_NAME = 'first_request_success';

export function mapFlagToVariantKey(experimentFlag) {
  const value = String(experimentFlag?.value || '').trim();
  const variant = String(experimentFlag?.variant || '').trim();

  if (value.startsWith('{')) {
    try {
      const parsed = JSON.parse(value);
      if (parsed?.key === 'variant_c') return 'variant_c';
      if (parsed?.key === 'prefilled' || parsed?.key === 'variant_b') return 'prefilled';
    } catch {
      // Ignore malformed JSON strings.
    }
  }

  if (value === 'variant_c' || variant === 'variant_c') {
    return 'variant_c';
  }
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

function isLoopbackUrl(urlString) {
  if (!urlString) return false;
  try {
    const parsed = new URL(urlString);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function isBrowserOnLoopback() {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function getFlagsmithEnvConfig() {
  const runtime =
    typeof window !== 'undefined' && window.__FIRSTRUN_CONFIG__
      ? window.__FIRSTRUN_CONFIG__
      : {};
  const envKey = (
    runtime.VITE_FLAGSMITH_ENV_KEY ||
    import.meta.env.VITE_FLAGSMITH_ENV_KEY ||
    ''
  ).trim();
  const api = (
    runtime.VITE_FLAGSMITH_API_URL ||
    import.meta.env.VITE_FLAGSMITH_API_URL ||
    ''
  ).trim();
  const eventsApiUrl = (
    runtime.VITE_FLAGSMITH_EVENTS_API_URL ||
    import.meta.env.VITE_FLAGSMITH_EVENTS_API_URL ||
    ''
  ).trim();
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

  const hasValidKey =
    Boolean(envKey) && envKey !== 'your_client_side_environment_key_here';
  const isLocalUrlOnRemoteHost =
    hasValidKey && isLoopbackUrl(api) && !isBrowserOnLoopback();

  return {
    envKey,
    api,
    eventsApiUrl,
    apiBaseUrl,
    isLocalUrlOnRemoteHost,
    isConfigured: hasValidKey && !isLocalUrlOnRemoteHost,
  };
}

export function buildFlagsmithOptions({ anonId, onError }) {
  const { envKey, api, eventsApiUrl } = getFlagsmithEnvConfig();

  const options = {
    environmentID: envKey,
    identity: anonId,
    cacheFlags: false,
    enableAnalytics: true,
    enableEvents: true,
    onError,
  };

  if (api) {
    options.api = api;
  }

  if (eventsApiUrl) {
    options.eventProcessorConfig = {
      eventsApiUrl,
    };
  }

  return options;
}
