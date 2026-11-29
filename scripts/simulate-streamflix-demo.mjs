// Synthetic traffic for the isolated StreamFlix demo experiment only.
// This intentionally writes synthetic events to Flagsmith; never use its results as real user data.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { createFlagsmithInstance, FlagSource } = require('../client/node_modules/@flagsmith/flagsmith/isomorphic.js');
for (const raw of fs.readFileSync(path.resolve('.env'), 'utf8').split(/\r?\n/)) {
  const line = raw.trim(); const n = line.indexOf('=');
  if (n > 0 && !line.startsWith('#')) { const key = line.slice(0,n).trim(); if (!(key in process.env)) process.env[key] = line.slice(n+1).trim().replace(/^['"]|['"]$/g,''); }
}
const execute = process.argv.includes('--execute');
const count = Number(process.argv.find(a=>a.startsWith('--count='))?.split('=')[1] || 100);
const offset = Number(process.argv.find(a=>a.startsWith('--offset='))?.split('=')[1] || 0);
if (!Number.isInteger(count) || count < 1 || count > 200 || !Number.isInteger(offset) || offset < 0 || offset + count > 500) throw new Error('count/offset must select a valid, bounded range of demo identities');
const envKey = process.env.VITE_FLAGSMITH_ENV_KEY;
const adminEnv = process.env.FLAGSMITH_ENV_API_KEY || envKey;
const token = process.env.FLAGSMITH_ADMIN_TOKEN;
if (!envKey || !adminEnv || !token || envKey !== adminEnv) throw new Error('The SDK and admin environment keys must match');
const exp = await fetch(`https://api.flagsmith.com/api/v1/environments/${encodeURIComponent(adminEnv)}/experiments/2969/`, {headers:{Authorization:`Api-Key ${token}`,Accept:'application/json'},signal:AbortSignal.timeout(15000)});
if (!exp.ok) throw new Error(`Experiment lookup failed: HTTP ${exp.status}`);
const details = await exp.json();
const flagKey = 'firstrun_exp_0c4fbf46';
if (details.status !== 'running' || details.feature?.name !== flagKey || !details.name?.includes('StreamFlix')) throw new Error('StreamFlix demo experiment identity or status did not match');
console.log(`Synthetic StreamFlix demo, experiment 2969, identities ${offset+1}–${offset+count}, execute=${execute}`);
if (!execute) console.log('Dry run: no events sent.');
if (execute) {
const client = createFlagsmithInstance();
const stats = {control:{exposures:0,conversions:0},variant_b:{exposures:0,conversions:0},variant_c:{exposures:0,conversions:0}};
let completed = 0;
try {
  for (let i=offset; i<offset+count; i++) {
    const identity = `synthetic_streamflix_2969_${String(i+1).padStart(3,'0')}`;
    if (i === offset) {
      const config = {environmentID:envKey,identity,cacheFlags:false,enableAnalytics:false,enableEvents:true};
      if (process.env.VITE_FLAGSMITH_API_URL) config.api = process.env.VITE_FLAGSMITH_API_URL;
      if (process.env.VITE_FLAGSMITH_EVENTS_API_URL) config.eventProcessorConfig = {eventsApiUrl:process.env.VITE_FLAGSMITH_EVENTS_API_URL};
      await client.init(config);
    } else await client.identify(identity);
    if (client.loadingState?.source !== FlagSource.SERVER) throw new Error('Flags not loaded from server');
    const flag = client.getExperimentFlag(flagKey);
    if (!flag?.experiment?.inExperiment) throw new Error(`Identity ${i+1} was not enrolled; stopping`);
    let arm = flag.variant || 'control';
    if (!Object.hasOwn(stats, arm)) throw new Error(`Unexpected variant ${arm}; stopping`);
    stats[arm].exposures++;
    // Reproducible outcomes with explicit demo-only assumptions, not real visitor behaviour.
    const value = ((i * 37 + 19) % 100) / 100;
    const conversionRate = {control:0.35,variant_b:0.48,variant_c:0.42}[arm];
    if (value < conversionRate) { client.trackEvent('first_request_success',{metadata:{synthetic:true,source:'streamflix_demo_2969'}}); stats[arm].conversions++; }
    client.trackEvent('max_scroll_pct',{value:30 + (i*29 % 71),metadata:{synthetic:true,source:'streamflix_demo_2969'}});
    completed++;
    if (completed % 10 === 0) { await client.flushEvents(); console.log(`Processed ${completed}/${count}`); }
  }
  await client.flushEvents();
} finally { await client.close(5000); }
console.log(JSON.stringify({synthetic:true,experimentId:2969,completed,stats}));
}
