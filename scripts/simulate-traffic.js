import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const { createFlagsmithInstance, FlagSource } = require(
  path.join(rootDir, 'client/node_modules/@flagsmith/flagsmith/isomorphic.js'),
);

function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatNetworkError(step, err) {
  const cause = err?.cause;
  if (cause?.errors && Array.isArray(cause.errors)) {
    const details = cause.errors
      .map((inner) => `${inner.code || 'ERR'} ${inner.address || ''}:${inner.port || ''}`.trim())
      .join(', ');
    return `${step} failed (${err.message}: ${details})`;
  }
  return `${step} failed (${err?.message || err})`;
}

async function withRetry(step, fn, retries = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await sleep(300 * attempt);
      }
    }
  }
  throw new Error(formatNetworkError(step, lastErr), { cause: lastErr });
}

function parseArgs(argv) {
  const opts = {
    users: 100,
    offset: 0,
    seed: 20261126,
    controlRate: 0.45,
    variantRate: 0.78,
    apiBase: 'http://localhost:3001',
    delayMs: 25,
    dryRun: false,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg.startsWith('--users=')) {
      opts.users = Math.max(1, Number.parseInt(arg.split('=')[1], 10) || 100);
    } else if (arg.startsWith('--offset=')) {
      opts.offset = Math.max(0, Number.parseInt(arg.split('=')[1], 10) || 0);
    } else if (arg.startsWith('--seed=')) {
      opts.seed = Number.parseInt(arg.split('=')[1], 10) || 20261126;
    } else if (arg.startsWith('--control-rate=')) {
      opts.controlRate = Math.min(1, Math.max(0, Number.parseFloat(arg.split('=')[1])));
    } else if (arg.startsWith('--variant-rate=')) {
      opts.variantRate = Math.min(1, Math.max(0, Number.parseFloat(arg.split('=')[1])));
    } else if (arg.startsWith('--api-base=')) {
      opts.apiBase = arg.split('=')[1].replace(/\/$/, '');
    } else if (arg.startsWith('--delay-ms=')) {
      opts.delayMs = Math.max(0, Number.parseInt(arg.split('=')[1], 10) || 0);
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/simulate-traffic.js [--users=100] [--offset=0] [--seed=20261126] [--control-rate=0.45] [--variant-rate=0.78] [--api-base=http://localhost:3001] [--delay-ms=25] [--dry-run]',
      );
      process.exit(0);
    }
  }

  return opts;
}

async function main() {
  loadDotEnv(path.join(rootDir, '.env'));
  const opts = parseArgs(process.argv.slice(2));
  const rand = mulberry32(opts.seed);

  const envKey = (process.env.VITE_FLAGSMITH_ENV_KEY || '').trim();
  const flagsmithApi = (process.env.VITE_FLAGSMITH_API_URL || '').trim();
  const eventsApiUrl = (process.env.VITE_FLAGSMITH_EVENTS_API_URL || '').trim();

  if (!opts.dryRun && (!envKey || envKey === 'your_client_side_environment_key_here')) {
    console.error('Error: VITE_FLAGSMITH_ENV_KEY is missing in .env or environment.');
    process.exit(1);
  }

  if (!opts.dryRun) {
    await withRetry(`Demo API health check (${opts.apiBase}/api/health)`, async () => {
      const res = await fetch(`${opts.apiBase}/api/health`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
    });
  }

  const stats = {
    control: { exposures: 0, successes: 0, errors: 0 },
    prefilled: { exposures: 0, successes: 0, errors: 0 },
  };
  const misconfiguredVariants = new Set();

  const flagsmith = opts.dryRun ? null : createFlagsmithInstance();

  // Advance PRNG deterministically when continuing from an offset so IDs and draws stay unique.
  for (let skip = 0; skip < opts.offset * 3; skip += 1) {
    rand();
  }

  console.log('=== FirstRun Stage 3 Synthetic Pipeline Validation ===');
  console.log(
    JSON.stringify({
      users: opts.users,
      offset: opts.offset,
      seed: opts.seed,
      assumedControlRate: opts.controlRate,
      assumedVariantRate: opts.variantRate,
      dryRun: opts.dryRun,
      flagsmithApi: flagsmithApi || 'Flagsmith Cloud default',
    }),
  );

  for (let i = 1; i <= opts.users; i += 1) {
    const seq = opts.offset + i;
    const identity = `syn_${opts.seed}_${String(seq).padStart(3, '0')}`;
    let variant = 'control';

    if (opts.dryRun) {
      variant = rand() < 0.5 ? 'control' : 'prefilled';
    } else {
      if (i === 1) {
        const initConfig = {
          environmentID: envKey,
          identity,
          cacheFlags: false,
          enableAnalytics: true,
          enableEvents: true,
        };
        if (flagsmithApi) initConfig.api = flagsmithApi;
        if (eventsApiUrl) initConfig.eventProcessorConfig = { eventsApiUrl };
        await withRetry(`flagsmith.init (${flagsmithApi || 'cloud'})`, () =>
          flagsmith.init(initConfig),
        );
      } else {
        await withRetry(`flagsmith.identify (${identity})`, () =>
          flagsmith.identify(identity),
        );
      }

      if (flagsmith.loadingState?.source !== FlagSource.SERVER) {
        throw new Error(
          `Expected SERVER flags for ${identity}, got ${flagsmith.loadingState?.source}`,
        );
      }

      const flag = flagsmith.getExperimentFlag('first_run_experience');
      if (flag?.value === 'prefilled' || flag?.variant === 'prefilled') {
        variant = 'prefilled';
      } else {
        if (flag?.variant && flag.variant !== 'control' && !flag.value) {
          misconfiguredVariants.add(flag.variant);
        }
        variant = 'control';
      }
    }

    stats[variant].exposures += 1;
    const conversionProb = variant === 'prefilled' ? opts.variantRate : opts.controlRate;
    const converts = rand() < conversionProb;
    const simulatedElapsedMs =
      variant === 'prefilled'
        ? Math.round(2500 + rand() * 8000)
        : Math.round(18000 + rand() * 55000);

    if (converts) {
      if (!opts.dryRun) {
        await withRetry(`POST ${opts.apiBase}/api/demo-request (${identity})`, async () => {
          const apiRes = await fetch(`${opts.apiBase}/api/demo-request`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-firstrun-anon-id': identity,
              'x-firstrun-variant': variant,
              'x-firstrun-elapsed-ms': String(simulatedElapsedMs),
            },
            body: JSON.stringify({ project: 'firstrun', action: 'ping' }),
          });
          if (!apiRes.ok) {
            throw new Error(`HTTP ${apiRes.status}`);
          }
        });

        flagsmith.trackEvent('first_request_success', {
          metadata: {
            synthetic: true,
            seed: opts.seed,
            variant,
            elapsed_ms: simulatedElapsedMs,
          },
        });
      }
      stats[variant].successes += 1;
    } else if (rand() < 0.5) {
      if (!opts.dryRun) {
        await withRetry(`POST ${opts.apiBase}/api/demo-request error sim (${identity})`, () =>
          fetch(`${opts.apiBase}/api/demo-request`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-firstrun-anon-id': identity,
              'x-firstrun-variant': variant,
              'x-firstrun-elapsed-ms': String(simulatedElapsedMs),
            },
            body: JSON.stringify({ project: 'firstrun' }),
          }),
        );
      }
      stats[variant].errors += 1;
    }

    if (!opts.dryRun && i % 10 === 0) {
      await flagsmith.flushEvents();
    }
    if (!opts.dryRun && opts.delayMs > 0) {
      await sleep(opts.delayMs);
    }
  }

  if (!opts.dryRun && flagsmith) {
    await flagsmith.flushEvents();
    await flagsmith.close(5000);
  }

  const ctrlRate = stats.control.exposures
    ? (stats.control.successes / stats.control.exposures) * 100
    : 0;
  const varRate = stats.prefilled.exposures
    ? (stats.prefilled.successes / stats.prefilled.exposures) * 100
    : 0;
  const diffPp = varRate - ctrlRate;

  if (misconfiguredVariants.size > 0) {
    console.log(
      `\nWARNING: Flagsmith returned non-control variant(s) [${[...misconfiguredVariants].join(', ')}] with an empty value instead of "prefilled".`,
    );
    console.log(
      'In Flagsmith, edit flag "first_run_experience" so the treatment variation value (or name) is set to "prefilled" at 50/50 split.',
    );
  }

  console.log('\n--- Synthetic Simulation Summary ---');
  console.table({
    control_A: {
      exposures: stats.control.exposures,
      successes: stats.control.successes,
      rate_pct: Number(ctrlRate.toFixed(2)),
      simulated_errors: stats.control.errors,
    },
    variant_B_prefilled: {
      exposures: stats.prefilled.exposures,
      successes: stats.prefilled.successes,
      rate_pct: Number(varRate.toFixed(2)),
      simulated_errors: stats.prefilled.errors,
    },
  });
  console.log(`Absolute difference (Variant B - Control A): ${diffPp.toFixed(2)} pp`);
  console.log(
    'NOTE: Synthetic traffic validates the Flagsmith instrumentation & analytics pipeline only; real-world user lift remains unmeasured.',
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
