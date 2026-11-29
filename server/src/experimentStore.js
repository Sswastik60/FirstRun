import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { STREAMFLIX_HTML } from './streamflixTemplate.js';
import {
  STREAMFLIX_DEMO_EXPERIMENT_ID,
  STREAMFLIX_DEMO_RECORD,
  STREAMFLIX_DEMO_TELEMETRY,
} from './streamflixDemoSeed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.resolve(__dirname, '../data');

function getPaths() {
  const dataDir = process.env.FIRSTRUN_DATA_DIR
    ? path.resolve(process.env.FIRSTRUN_DATA_DIR)
    : defaultDataDir;
  return {
    dataDir,
    snapshotsDir: path.join(dataDir, 'snapshots'),
    storePath: path.join(dataDir, 'experiments.json'),
    telemetryPath: path.join(dataDir, 'telemetry.json'),
  };
}

export const JUDGE_PRESETS = [
  {
    id: 'streamflix-demo',
    name: 'StreamFlix (Netflix-Style)',
    targetUrl: 'https://streamflix.example.test/',
    isTemplate: true,
    tagline: 'Netflix-style streaming hero + Trending + FAQ to test AI copy, CTA & section removal',
  },
  {
    id: 'flagsmith-docs',
    name: 'Flagsmith Docs',
    targetUrl: 'https://docs.flagsmith.com',
    tagline: 'Test onboarding clarity & CTA highlight on live Flagsmith docs',
  },
  {
    id: 'wikipedia-ab',
    name: 'Wikipedia (A/B Testing)',
    targetUrl: 'https://en.wikipedia.org/wiki/A/B_testing',
    tagline: 'Tests headline + CTA + sticky action bar on a live CSP-protected page',
  },
  {
    id: 'hacker-news',
    name: 'Hacker News',
    targetUrl: 'https://news.ycombinator.com',
    tagline: 'Strips X-Frame-Options: DENY + CSP live and injects a Flagsmith action bar',
  },
];

function ensureDirs() {
  const { dataDir, snapshotsDir } = getPaths();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(snapshotsDir)) {
    fs.mkdirSync(snapshotsDir, { recursive: true });
  }
}

function readJson(filePath, fallback) {
  ensureDirs();
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  ensureDirs();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function ensureDemoExperimentSeeded() {
  const { storePath, telemetryPath, snapshotsDir } = getPaths();
  const records = readJson(storePath, {});
  if (!records[STREAMFLIX_DEMO_EXPERIMENT_ID]) {
    records[STREAMFLIX_DEMO_EXPERIMENT_ID] = structuredClone(STREAMFLIX_DEMO_RECORD);
    writeJson(storePath, records);
  }
  const snapFile = path.join(snapshotsDir, `${STREAMFLIX_DEMO_EXPERIMENT_ID}.html`);
  if (!fs.existsSync(snapFile)) {
    ensureDirs();
    fs.writeFileSync(snapFile, STREAMFLIX_HTML, 'utf8');
  }
  const telemetry = readJson(telemetryPath, {});
  if (!telemetry[STREAMFLIX_DEMO_EXPERIMENT_ID]) {
    telemetry[STREAMFLIX_DEMO_EXPERIMENT_ID] = structuredClone(STREAMFLIX_DEMO_TELEMETRY);
    writeJson(telemetryPath, telemetry);
  }
}

export function createExperiment({
  targetUrl,
  analysis,
  variants,
  snapshotHtml,
  generatedBy = 'heuristic',
  aiNote = '',
  flagKey = 'first_run_experience',
  metricName = 'first_request_success',
  presetId = null,
}) {
  const { storePath, snapshotsDir } = getPaths();
  const records = readJson(storePath, {});
  const id = `exp_${crypto.randomBytes(4).toString('hex')}`;

  if (snapshotHtml) {
    ensureDirs();
    fs.writeFileSync(path.join(snapshotsDir, `${id}.html`), snapshotHtml, 'utf8');
  }

  const record = {
    id,
    presetId,
    targetUrl,
    hostname: analysis.hostname,
    flagKey,
    metricName,
    generatedBy,
    aiNote,
    hasSnapshot: Boolean(snapshotHtml),
    summary: analysis.summary,
    variants: variants || analysis.variants,
    flagsmithSync: null,
    createdAt: new Date().toISOString(),
  };

  records[id] = record;
  writeJson(storePath, records);
  return record;
}

export function getExperiment(id) {
  if (!id) return null;
  if (id === STREAMFLIX_DEMO_EXPERIMENT_ID) {
    ensureDemoExperimentSeeded();
  }
  const { storePath } = getPaths();
  const records = readJson(storePath, {});
  return records[id] || null;
}

export function getExperimentSnapshot(id) {
  if (!id) return null;
  if (id === STREAMFLIX_DEMO_EXPERIMENT_ID) {
    ensureDemoExperimentSeeded();
  }
  const { snapshotsDir } = getPaths();
  const snapFile = path.join(snapshotsDir, `${id}.html`);
  if (!fs.existsSync(snapFile)) return null;
  return fs.readFileSync(snapFile, 'utf8');
}

export function updateExperimentVariants(id, variants, extra = {}) {
  const { storePath } = getPaths();
  const records = readJson(storePath, {});
  const existing = records[id];
  if (!existing) return null;
  existing.variants = variants;
  if (extra.generatedBy) existing.generatedBy = extra.generatedBy;
  if (extra.aiNote !== undefined) existing.aiNote = extra.aiNote;
  existing.updatedAt = new Date().toISOString();
  writeJson(storePath, records);
  return existing;
}

export function updateExperimentFlagsmithSync(id, syncInfo) {
  const { storePath } = getPaths();
  const records = readJson(storePath, {});
  const existing = records[id];
  if (!existing) return null;
  existing.flagsmithSync = syncInfo;
  if (syncInfo?.flagKey) {
    existing.flagKey = syncInfo.flagKey;
  }
  existing.updatedAt = new Date().toISOString();
  writeJson(storePath, records);
  return existing;
}

function appendBoundedId(list, id, maxLen = 500) {
  const next = Array.isArray(list) ? list : [];
  if (next.includes(id)) return false;
  next.push(id);
  if (next.length > maxLen) {
    next.splice(0, next.length - maxLen);
  }
  return true;
}

export function recordAttentionEvent({
  experimentId,
  variantKey = 'control',
  eventType,
  selector = '',
  label = '',
  scrollPct = null,
  elapsedMs = null,
  viewId = '',
}) {
  if (!experimentId || !eventType) return null;
  if (experimentId === STREAMFLIX_DEMO_EXPERIMENT_ID) {
    ensureDemoExperimentSeeded();
  }
  const { telemetryPath } = getPaths();
  const all = readJson(telemetryPath, {});
  const expStats = all[experimentId] || { variants: {}, elements: {}, sections: {} };
  const vStat = expStats.variants[variantKey] || {
    views: 0,
    clicks: 0,
    conversions: 0,
    formSubmits: 0,
    scrollSum: 0,
    scrollSamples: 0,
    elapsedSum: 0,
    elapsedSamples: 0,
  };
  if (!Number.isFinite(vStat.conversions)) {
    vStat.conversions = vStat.views > 0 ? Math.min(vStat.views, Number(vStat.clicks || 0)) : 0;
  }

  const normalizedViewId = typeof viewId === 'string' ? viewId.trim() : '';

  if (eventType === 'page_view') {
    if (normalizedViewId) {
      if (!Array.isArray(vStat.seenViewIds)) vStat.seenViewIds = [];
      if (appendBoundedId(vStat.seenViewIds, normalizedViewId)) {
        vStat.views += 1;
      }
    } else {
      vStat.views += 1;
    }
  } else if (eventType === 'cta_click' || eventType === 'element_click') {
    const elKey = selector || label || 'unknown';
    const current = expStats.elements[elKey] || {
      selector: selector || '',
      label: label || elKey,
      clicks: 0,
      byVariant: {},
    };
    current.clicks += 1;
    current.byVariant[variantKey] = (current.byVariant[variantKey] || 0) + 1;
    expStats.elements[elKey] = current;

    // Only goal conversions (`cta_click`, at most once per page view) count toward CTR.
    if (eventType === 'cta_click') {
      let isUniqueConversion = true;
      if (normalizedViewId) {
        if (!Array.isArray(vStat.convertedViewIds)) vStat.convertedViewIds = [];
        isUniqueConversion = appendBoundedId(vStat.convertedViewIds, normalizedViewId);
      }
      if (isUniqueConversion) {
        vStat.clicks += 1;
        if (vStat.views > 0) {
          vStat.conversions = Math.min(vStat.views, vStat.conversions + 1);
        }
        if (Number.isFinite(elapsedMs) && elapsedMs > 0) {
          vStat.elapsedSum += elapsedMs;
          vStat.elapsedSamples += 1;
        }
      }
    }
  } else if (eventType === 'form_submitted') {
    vStat.formSubmits += 1;
  } else if (eventType === 'section_viewed' && selector) {
    const sec = expStats.sections[selector] || { selector, label: label || selector, views: 0 };
    sec.views += 1;
    expStats.sections[selector] = sec;
  } else if (eventType === 'scroll_depth' && Number.isFinite(scrollPct)) {
    vStat.scrollSum += Math.min(100, Math.max(0, scrollPct));
    vStat.scrollSamples += 1;
  }

  expStats.variants[variantKey] = vStat;
  all[experimentId] = expStats;
  writeJson(telemetryPath, all);
  return expStats;
}

export function getAttentionSummary(experimentId) {
  if (experimentId === STREAMFLIX_DEMO_EXPERIMENT_ID) {
    ensureDemoExperimentSeeded();
  }
  const { telemetryPath } = getPaths();
  const all = readJson(telemetryPath, {});
  const expStats = all[experimentId] || { variants: {}, elements: {}, sections: {} };

  const variantSummary = Object.fromEntries(
    Object.entries(expStats.variants).map(([k, v]) => {
      const views = Number(v.views || 0);
      const rawClicks = Number(v.clicks || 0);
      const conversions =
        views > 0
          ? Math.min(views, Number.isFinite(v.conversions) ? Number(v.conversions) : rawClicks)
          : 0;
      const ctrPct = views > 0 ? Math.min(100, Number(((conversions / views) * 100).toFixed(1))) : 0;

      return [
        k,
        {
          views,
          clicks: rawClicks,
          conversions,
          ctrPct,
          formSubmits: v.formSubmits,
          avgScrollPct: v.scrollSamples ? Math.round(v.scrollSum / v.scrollSamples) : 0,
          avgTimeToClickMs: v.elapsedSamples ? Math.round(v.elapsedSum / v.elapsedSamples) : null,
        },
      ];
    }),
  );

  const topElements = Object.values(expStats.elements).sort((a, b) => b.clicks - a.clicks);
  const sectionReach = Object.values(expStats.sections).sort((a, b) => b.views - a.views);

  return {
    variants: variantSummary,
    topElements,
    sectionReach,
  };
}
