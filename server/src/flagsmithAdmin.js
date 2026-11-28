function getFlagsmithAdminConfig(env = process.env) {
  const token = (env.FLAGSMITH_ADMIN_TOKEN || '').trim();
  const apiBase = (
    env.VITE_FLAGSMITH_API_URL || 'https://api.flagsmith.com/api/v1/'
  )
    .trim()
    .replace(/\/$/, '');
  const projectId = (env.FLAGSMITH_PROJECT_ID || '').trim();
  const envKey = (
    env.FLAGSMITH_ENV_API_KEY ||
    env.VITE_FLAGSMITH_ENV_KEY ||
    ''
  ).trim();

  return {
    token,
    apiBase,
    projectId,
    envKey,
    isConfigured: Boolean(token) && Boolean(envKey) && !envKey.includes('your_client_side'),
  };
}

async function adminFetch({ apiBase, token, path, method = 'GET', body = null }) {
  const url = `${apiBase}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = {
    Authorization: `Api-Key ${token}`,
    Accept: 'application/json',
  };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    method,
    signal: AbortSignal.timeout(12000),
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const err = new Error(
      `Flagsmith Admin API ${method} ${path} failed (${res.status}): ${text.slice(0, 240)}`,
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

function asArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

async function resolveProjectId({ apiBase, token, configuredProjectId }) {
  if (configuredProjectId) return Number(configuredProjectId);
  const projects = asArray(await adminFetch({ apiBase, token, path: '/projects/' }));
  if (!projects.length) {
    throw new Error('No Flagsmith projects found for FLAGSMITH_ADMIN_TOKEN.');
  }
  return projects[0].id;
}

async function ensureMetric({
  apiBase,
  token,
  envKey,
  name,
  description,
  eventName,
  aggregation = 'occurrence',
  direction = 'up',
}) {
  const existing = asArray(
    await adminFetch({
      apiBase,
      token,
      path: `/environments/${encodeURIComponent(envKey)}/experiment-metrics/`,
    }).catch(() => []),
  );

  const match = existing.find(
    (m) =>
      (m.definition?.event === eventName && m.aggregation === aggregation) ||
      m.event_name === eventName,
  );
  if (match) return match;

  return adminFetch({
    apiBase,
    token,
    path: `/environments/${encodeURIComponent(envKey)}/experiment-metrics/`,
    method: 'POST',
    body: {
      name,
      description,
      aggregation,
      direction,
      definition: {
        version: 1,
        event: eventName,
      },
    },
  });
}

async function ensureMultivariateFeature({
  apiBase,
  token,
  projectId,
  featureName,
  variantPayloads,
}) {
  const features = asArray(
    await adminFetch({
      apiBase,
      token,
      path: `/projects/${projectId}/features/?search=${encodeURIComponent(featureName)}`,
    }),
  );
  let feature = features.find((f) => f.name === featureName);

  const mvOptions = [
    {
      type: 'unicode',
      string_value: JSON.stringify({ key: 'prefilled', label: variantPayloads.prefilled?.label || 'Variant B' }),
      default_percentage_allocation: 33,
      key: 'variant_b',
    },
    {
      type: 'unicode',
      string_value: JSON.stringify({ key: 'variant_c', label: variantPayloads.variant_c?.label || 'Variant C' }),
      default_percentage_allocation: 33,
      key: 'variant_c',
    },
  ];

  if (!feature) {
    feature = await adminFetch({
      apiBase,
      token,
      path: `/projects/${projectId}/features/`,
      method: 'POST',
      body: {
        name: featureName,
        type: 'MULTIVARIATE',
        description: 'Human-approved AI CRO variants synced from FirstRun Studio',
        default_enabled: true,
        initial_value: 'control',
        multivariate_options: mvOptions,
      },
    });
  }

  return adminFetch({
    apiBase,
    token,
    path: `/projects/${projectId}/features/${feature.id}/`,
  });
}

/**
 * Normalizes Flagsmith's native Bayesian /results/ payload into per-metric variant tables
 * including 95% credible intervals, crossesZero check, and win probabilities.
 */
export function parseFlagsmithResultsPayload({ rawResults, experimentDetails = null }) {
  const resultsObj = rawResults?.results || rawResults || {};
  const payload = resultsObj.payload || {};
  const rawMetrics = Array.isArray(payload.metrics) ? payload.metrics : [];

  const metricMetaById = new Map();
  if (Array.isArray(experimentDetails?.metrics)) {
    for (const m of experimentDetails.metrics) {
      metricMetaById.set(m.metric, m);
    }
  }

  const metrics = rawMetrics.map((metricBlock, idx) => {
    const meta = metricMetaById.get(metricBlock.metric_id) || {};
    const variantsMap = metricBlock.variants || {};
    const inferenceMap = metricBlock.inference || {};
    const aggregation = meta.aggregation || 'occurrence';

    const variants = Object.entries(variantsMap).map(([variantName, counts]) => {
      const exposures = Number(counts?.n || 0);
      const sum = Number(counts?.sum || 0);
      const rateOrMean =
        exposures > 0
          ? aggregation === 'mean'
            ? sum / exposures
            : (sum / exposures) * 100
          : 0;

      const inf = inferenceMap[variantName] || null;
      const liftPct = inf && Number.isFinite(inf.lift) ? inf.lift * 100 : null;
      const ciLowPct = inf && Number.isFinite(inf.ci_low) ? inf.ci_low * 100 : null;
      const ciHighPct = inf && Number.isFinite(inf.ci_high) ? inf.ci_high * 100 : null;
      const chanceToWinPct =
        inf && Number.isFinite(inf.chance_to_win) ? inf.chance_to_win * 100 : null;
      const crossesZero =
        ciLowPct !== null && ciHighPct !== null ? ciLowPct <= 0 && ciHighPct >= 0 : null;

      return {
        variant: variantName,
        isBaseline: !inf,
        exposures,
        sum,
        rateOrMean: Number(rateOrMean.toFixed(2)),
        liftPct: liftPct !== null ? Number(liftPct.toFixed(1)) : null,
        ciLowPct: ciLowPct !== null ? Number(ciLowPct.toFixed(1)) : null,
        ciHighPct: ciHighPct !== null ? Number(ciHighPct.toFixed(1)) : null,
        crossesZero,
        chanceToWinPct: chanceToWinPct !== null ? Number(chanceToWinPct.toFixed(1)) : null,
      };
    });

    return {
      metricId: metricBlock.metric_id,
      metricName: meta.metric_name || `metric_${metricBlock.metric_id}`,
      aggregation,
      role: idx === 0 ? 'primary' : 'guardrail',
      variants,
    };
  });

  return {
    asOf: resultsObj.as_of || null,
    srmPValue: payload.srm_p_value ?? null,
    metrics,
  };
}

/**
 * Automatically creates a Flagsmith multivariate flag, attaches primary + guardrail metrics,
 * registers the experiment, and starts it so Flagsmith detects AI variants natively.
 */
export async function syncExperimentToFlagsmith({ experiment, env = process.env }) {
  const cfg = getFlagsmithAdminConfig(env);
  if (!cfg.isConfigured) {
    return {
      synced: false,
      reason: 'FLAGSMITH_ADMIN_TOKEN not configured in .env',
    };
  }

  const projectId = await resolveProjectId({
    apiBase: cfg.apiBase,
    token: cfg.token,
    configuredProjectId: cfg.projectId,
  });

  const featureName = `firstrun_${experiment.id}`.toLowerCase();
  const feature = await ensureMultivariateFeature({
    apiBase: cfg.apiBase,
    token: cfg.token,
    projectId,
    featureName,
    variantPayloads: experiment.variants,
  });

  const primaryMetric = await ensureMetric({
    apiBase: cfg.apiBase,
    token: cfg.token,
    envKey: cfg.envKey,
    name: experiment.metricName || 'first_request_success',
    description: 'Primary goal CTA / form conversion',
    eventName: experiment.metricName || 'first_request_success',
    aggregation: 'occurrence',
    direction: 'up',
  });

  const guardrailMetric = await ensureMetric({
    apiBase: cfg.apiBase,
    token: cfg.token,
    envKey: cfg.envKey,
    name: 'max_scroll_pct',
    description: 'Guardrail metric: max page scroll depth %',
    eventName: 'max_scroll_pct',
    aggregation: 'mean',
    direction: 'up',
  });

  const mvOptions = feature.multivariate_options || [];
  const allocPerOption = mvOptions.length >= 2 ? 33.0 : 50.0;
  const mvStates = mvOptions.slice(0, 2).map((opt) => ({
    multivariate_feature_option: opt.id,
    percentage_allocation: allocPerOption,
  }));

  const createdExp = await adminFetch({
    apiBase: cfg.apiBase,
    token: cfg.token,
    path: `/environments/${encodeURIComponent(cfg.envKey)}/experiments/`,
    method: 'POST',
    body: {
      feature: feature.id,
      name: `AI CRO: ${experiment.summary?.title || experiment.hostname} (${experiment.id})`.slice(0, 120),
      hypothesis:
        experiment.variants?.prefilled?.hypothesis ||
        'AI-generated UI variants lift primary CTA conversion without hurting scroll depth.',
      metrics: [
        { metric: primaryMetric.id, expected_direction: 'increase' },
        { metric: guardrailMetric.id, expected_direction: 'increase' },
      ],
      experiment_rollout: {
        enabled: true,
        rollout_percentage: 100.0,
        feature_state_value: { type: 'string', value: 'control' },
        multivariate_feature_state_values: mvStates,
      },
    },
  });

  const startedExp = await adminFetch({
    apiBase: cfg.apiBase,
    token: cfg.token,
    path: `/environments/${encodeURIComponent(cfg.envKey)}/experiments/${createdExp.id}/start/`,
    method: 'POST',
  });

  return {
    synced: true,
    projectId,
    featureId: feature.id,
    flagKey: feature.name,
    primaryMetricId: primaryMetric.id,
    guardrailMetricId: guardrailMetric.id,
    flagsmithExperimentId: startedExp?.id || createdExp.id,
    status: startedExp?.status || 'running',
  };
}

/**
 * Fetches live Flagsmith Bayesian results (optionally triggering a refresh)
 * and normalizes credible intervals, crossesZero checks, and guardrail metrics.
 */
export async function fetchFlagsmithBayesianResults({
  flagsmithExperimentId,
  refresh = false,
  env = process.env,
}) {
  const cfg = getFlagsmithAdminConfig(env);
  if (!cfg.isConfigured) {
    return {
      available: false,
      reason: 'Set FLAGSMITH_ADMIN_TOKEN in .env to fetch live Flagsmith Bayesian stats.',
    };
  }
  if (!flagsmithExperimentId) {
    return {
      available: false,
      reason: 'Approve variants & click "Approve & Sync to Flagsmith" first.',
    };
  }

  let refreshWarning = null;
  if (refresh) {
    try {
      await adminFetch({
        apiBase: cfg.apiBase,
        token: cfg.token,
        path: `/environments/${encodeURIComponent(cfg.envKey)}/experiments/${flagsmithExperimentId}/results/refresh/`,
        method: 'POST',
      });
    } catch (err) {
      refreshWarning = err?.message || 'Refresh skipped (5-minute cooldown active).';
    }
  }

  const [experimentDetails, rawResults] = await Promise.all([
    adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodeURIComponent(cfg.envKey)}/experiments/${flagsmithExperimentId}/`,
    }).catch(() => null),
    adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodeURIComponent(cfg.envKey)}/experiments/${flagsmithExperimentId}/results/`,
    }),
  ]);

  const parsed = parseFlagsmithResultsPayload({ rawResults, experimentDetails });

  return {
    available: true,
    refreshWarning,
    parsed,
    results: rawResults,
  };
}

export function getAdminSyncStatus(env = process.env) {
  const cfg = getFlagsmithAdminConfig(env);
  return {
    adminConfigured: cfg.isConfigured,
    apiBase: cfg.apiBase,
  };
}
