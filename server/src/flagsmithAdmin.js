function normalizeAdminApiBase(rawAdminUrl, rawSdkUrl) {
  const explicitAdmin = String(rawAdminUrl || '').trim().replace(/\/$/, '');
  if (explicitAdmin) return explicitAdmin;

  const sdkUrl = String(rawSdkUrl || '').trim().replace(/\/$/, '');
  if (!sdkUrl) return 'https://api.flagsmith.com/api/v1';

  // Flagsmith Cloud uses edge.api.flagsmith.com for SDK flags, while Management API lives on api.flagsmith.com
  if (/^https?:\/\/edge\.api\./i.test(sdkUrl)) {
    return sdkUrl.replace(/^https?:\/\/edge\.api\./i, (m) => m.replace('edge.api.', 'api.'));
  }
  return sdkUrl;
}

function getFlagsmithAdminConfig(env = process.env) {
  const token = (env.FLAGSMITH_ADMIN_TOKEN || '').trim();
  const sdkApiBase = (
    env.VITE_FLAGSMITH_API_URL || 'https://edge.api.flagsmith.com/api/v1/'
  )
    .trim()
    .replace(/\/$/, '');
  const apiBase = normalizeAdminApiBase(env.FLAGSMITH_ADMIN_API_URL, env.VITE_FLAGSMITH_API_URL);
  const projectId = (env.FLAGSMITH_PROJECT_ID || '').trim();
  const envKey = (
    env.FLAGSMITH_ENV_API_KEY ||
    env.VITE_FLAGSMITH_ENV_KEY ||
    ''
  ).trim();

  return {
    token,
    apiBase,
    sdkApiBase,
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

  const desiredOptions = [
    {
      key: 'variant_b',
      string_value: JSON.stringify({
        key: 'prefilled',
        label: variantPayloads.prefilled?.label || 'Variant B',
      }),
      default_percentage_allocation: 33,
    },
    {
      key: 'variant_c',
      string_value: JSON.stringify({
        key: 'variant_c',
        label: variantPayloads.variant_c?.label || 'Variant C',
      }),
      default_percentage_allocation: 33,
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
        description: 'Auto-created AI CRO variants synced from FirstRun Studio',
        default_enabled: true,
        initial_value: 'control',
        multivariate_options: desiredOptions.map((opt) => ({
          type: 'unicode',
          string_value: opt.string_value,
          default_percentage_allocation: opt.default_percentage_allocation,
        })),
      },
    });
  }

  // Flagsmith ignores `key` on nested feature creation because `NestedMultivariateFeatureOptionSerializer`
  // marks `key` read-only. Patch each option via `/mv-options/:id/` so `$flag_exposure` receives real variant keys.
  const currentFeature = await adminFetch({
    apiBase,
    token,
    path: `/projects/${projectId}/features/${feature.id}/`,
  });
  const opts = Array.isArray(currentFeature.multivariate_options)
    ? currentFeature.multivariate_options
    : [];

  for (let i = 0; i < opts.length && i < desiredOptions.length; i += 1) {
    const opt = opts[i];
    const desired = desiredOptions[i];
    if (opt.key !== desired.key || opt.string_value !== desired.string_value) {
      await adminFetch({
        apiBase,
        token,
        path: `/projects/${projectId}/features/${feature.id}/mv-options/${opt.id}/`,
        method: 'PATCH',
        body: {
          feature: feature.id,
          type: 'unicode',
          string_value: desired.string_value,
          default_percentage_allocation: opt.default_percentage_allocation ?? desired.default_percentage_allocation,
          key: desired.key,
        },
      }).catch(() => null);
    }
  }

  return adminFetch({
    apiBase,
    token,
    path: `/projects/${projectId}/features/${feature.id}/`,
  });
}

function variantSortRank(name) {
  const key = String(name || '').toLowerCase();
  if (key === 'control' || key === 'variant_a') return 0;
  if (key === 'prefilled' || key === 'variant_b' || key === 'variant_1') return 1;
  if (key === 'variant_c' || key === 'variant_2') return 2;
  return 3;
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

    const variants = Object.entries(variantsMap)
      .map(([variantName, counts]) => {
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
          isBaseline: variantName === 'control',
          exposures,
          sum,
          rateOrMean: Number(rateOrMean.toFixed(2)),
          liftPct: liftPct !== null ? Number(liftPct.toFixed(1)) : null,
          ciLowPct: ciLowPct !== null ? Number(ciLowPct.toFixed(1)) : null,
          ciHighPct: ciHighPct !== null ? Number(ciHighPct.toFixed(1)) : null,
          crossesZero,
          chanceToWinPct: chanceToWinPct !== null ? Number(chanceToWinPct.toFixed(1)) : null,
        };
      })
      .sort((a, b) => variantSortRank(a.variant) - variantSortRank(b.variant) || a.variant.localeCompare(b.variant));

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

  const existingExps = asArray(
    await adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodeURIComponent(cfg.envKey)}/experiments/`,
    }).catch(() => []),
  );
  const runningExp = existingExps.find(
    (e) => e.feature?.id === feature.id && e.status === 'running',
  );
  if (runningExp) {
    return {
      synced: true,
      projectId,
      featureId: feature.id,
      flagKey: feature.name,
      primaryMetricId: primaryMetric.id,
      guardrailMetricId: guardrailMetric.id,
      flagsmithExperimentId: runningExp.id,
      status: runningExp.status || 'running',
    };
  }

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
 * Fetches live Flagsmith Bayesian results & exposures (optionally triggering a refresh)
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
      reason: 'Experiment is syncing to Flagsmith or waiting for configuration.',
    };
  }

  const encodedEnv = encodeURIComponent(cfg.envKey);
  let refreshWarning = null;
  if (refresh) {
    try {
      await Promise.all([
        adminFetch({
          apiBase: cfg.apiBase,
          token: cfg.token,
          path: `/environments/${encodedEnv}/experiments/${flagsmithExperimentId}/exposures/refresh/`,
          method: 'POST',
        }).catch(() => null),
        adminFetch({
          apiBase: cfg.apiBase,
          token: cfg.token,
          path: `/environments/${encodedEnv}/experiments/${flagsmithExperimentId}/results/refresh/`,
          method: 'POST',
        }),
      ]);
    } catch (err) {
      const msg = String(err?.message || '');
      refreshWarning =
        err?.status === 429 || err?.status === 400 || /cooldown|wait|5|rate/i.test(msg)
          ? 'Flagsmith refreshes are queued on a 5-minute cooldown; showing the latest available snapshot.'
          : msg || 'Flagsmith refresh queued (5-minute cooldown active).';
    }
  }

  const [experimentDetails, rawResults, rawExposures, rawWarehouses] = await Promise.all([
    adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodedEnv}/experiments/${flagsmithExperimentId}/`,
    }).catch(() => null),
    adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodedEnv}/experiments/${flagsmithExperimentId}/results/`,
    }),
    adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodedEnv}/experiments/${flagsmithExperimentId}/exposures/`,
    }).catch(() => null),
    adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodedEnv}/warehouse-connections/`,
    }).catch(() => null),
  ]);

  const parsed = parseFlagsmithResultsPayload({ rawResults, experimentDetails });

  // Aggregate live identity exposures by variant from timeseries points
  const exposureCounts = {};
  const points = rawExposures?.exposures?.payload?.timeseries?.points || [];
  for (const pt of points) {
    const newIds = pt?.new_identities || {};
    for (const [k, v] of Object.entries(newIds)) {
      const armName = k || '(unkeyed)';
      exposureCounts[armName] = (exposureCounts[armName] || 0) + Number(v || 0);
    }
  }

  const primaryWh = asArray(rawWarehouses)[0] || null;
  let warehouseEvents = null;
  if (primaryWh?.id) {
    const evtRes = await adminFetch({
      apiBase: cfg.apiBase,
      token: cfg.token,
      path: `/environments/${encodedEnv}/warehouse-connections/${primaryWh.id}/events/`,
    }).catch(() => null);
    if (Array.isArray(evtRes?.events)) warehouseEvents = evtRes.events;
    else if (Array.isArray(evtRes)) warehouseEvents = evtRes;
  }

  const warehouseSummary = primaryWh
    ? {
        id: primaryWh.id,
        name: primaryWh.name || 'Flagsmith Warehouse',
        status: primaryWh.status || 'connected',
        totalEventsReceived: Number(primaryWh.total_events_received || 0),
        uniqueEventsCount: Number(primaryWh.unique_events_count || 0),
        lastEventReceivedAt: primaryWh.last_event_received_at || null,
        eventNames: warehouseEvents,
      }
    : null;

  return {
    available: true,
    refreshWarning,
    experimentStatus: experimentDetails?.status || 'running',
    experimentName: experimentDetails?.name || null,
    featureName: experimentDetails?.feature?.name || null,
    exposures: exposureCounts,
    warehouseSummary,
    parsed,
    results: rawResults,
  };
}

let cachedProbe = { ts: 0, value: null };

export async function checkFlagsmithConnectivity(env = process.env, { force = false } = {}) {
  const cfg = getFlagsmithAdminConfig(env);
  const envKey = (env.VITE_FLAGSMITH_ENV_KEY || '').trim();
  const sdkConfigured = Boolean(envKey) && !envKey.includes('your_client_side');
  const now = Date.now();
  if (!force && cachedProbe.value && now - cachedProbe.ts < 5000) {
    return cachedProbe.value;
  }

  let adminReachable = false;
  let sdkReachable = false;
  let reachableError = null;

  if (cfg.isConfigured) {
    try {
      const r = await fetch(`${cfg.apiBase}/projects/`, {
        method: 'GET',
        signal: AbortSignal.timeout(5500),
        headers: {
          Authorization: `Api-Key ${cfg.token}`,
          Accept: 'application/json',
        },
      });
      adminReachable = r.ok;
      if (!r.ok) {
        reachableError = `Flagsmith Admin returned HTTP ${r.status}`;
      }
    } catch (err) {
      reachableError = `Flagsmith unreachable at ${cfg.apiBase} (${err?.message || 'connection failed'})`;
    }
  }

  if (sdkConfigured) {
    try {
      const r = await fetch(`${cfg.sdkApiBase}/flags/`, {
        method: 'GET',
        signal: AbortSignal.timeout(5500),
        headers: {
          'X-Environment-Key': envKey,
          Accept: 'application/json',
        },
      });
      sdkReachable = r.ok;
    } catch (err) {
      if (!reachableError) {
        reachableError = `Flagsmith SDK unreachable at ${cfg.sdkApiBase} (${err?.message || 'connection failed'})`;
      }
    }
  }

  const value = {
    adminConfigured: cfg.isConfigured,
    adminReachable,
    sdkConfigured,
    sdkReachable,
    reachableError,
    apiBase: cfg.apiBase,
  };
  if (adminReachable || !cfg.isConfigured) {
    cachedProbe = { ts: now, value };
  }
  return value;
}

export function getAdminSyncStatus(env = process.env) {
  const cfg = getFlagsmithAdminConfig(env);
  return {
    adminConfigured: cfg.isConfigured,
    apiBase: cfg.apiBase,
  };
}
