export const EXPERIMENT_FLAG_KEY = 'first_run_experience';
export const PREFILLED_VARIANT_KEY = 'prefilled';
export const CONVERSION_EVENT_NAME = 'first_request_success';

export const DEMO_SPEC = {
  method: 'POST',
  url: '/api/demo-request',
  headersText: JSON.stringify({ 'Content-Type': 'application/json' }, null, 2),
  bodyText: JSON.stringify({ project: 'firstrun', action: 'ping' }, null, 2),
};

export function getFlagsmithEnvConfig() {
  const envKey = (import.meta.env.VITE_FLAGSMITH_ENV_KEY || '').trim();
  const api = (import.meta.env.VITE_FLAGSMITH_API_URL || '').trim();
  const eventsApiUrl = (import.meta.env.VITE_FLAGSMITH_EVENTS_API_URL || '').trim();
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

  const isConfigured =
    Boolean(envKey) && envKey !== 'your_client_side_environment_key_here';

  return {
    envKey,
    api,
    eventsApiUrl,
    apiBaseUrl,
    isConfigured,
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
