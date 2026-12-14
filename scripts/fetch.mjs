// Fetches transfer data from CollegeFootballData.com and writes data/*.json.
// Safe by design: never exceeds the monthly call cap, never overwrites good
// data with a failed/suspicious response, and always exits 0 so the live site
// keeps serving the last good data.
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { SEASON, PRIOR_SEASON, PORTAL, API } from '../config/portal.config.mjs';
import { buildPlayers, compactRoster, compactStats, relevantRows } from '../lib/ingest.mjs';

const KEY = process.env.CFBD_API_KEY;
const FORCE = process.env.FORCE === '1';
const now = new Date();
const today = now.toISOString().slice(0, 10);
const month = today.slice(0, 7);

const readJSON = (f, d) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, v, pretty = false) => { const tmp = f + '.tmp'; writeFileSync(tmp, JSON.stringify(v, null, pretty ? 2 : 0)); renameSync(tmp, f); };
const log = (...a) => console.log('[fetch]', ...a);

mkdirSync('data/cache', { recursive: true });
const meta = readJSON('data/meta.json', { source: 'sample' });
const usage = readJSON('data/usage.json', {});
if (usage.month !== month) Object.assign(usage, { month, calls: 0 });

function saveMeta(extra) { Object.assign(meta, extra); writeJSON('data/meta.json', meta, true); writeJSON('data/usage.json', usage, true); }

const daysSince = (iso) => (iso ? (now - new Date(iso)) / 86400000 : Infinity);
const inActive = now >= new Date(PORTAL.activeStart + 'T00:00:00Z') && now <= new Date(PORTAL.activeEnd + 'T23:59:59Z');

async function call(path, { retries = 3 } = {}) {
  if (usage.calls >= API.monthlyCap) throw new Error(`Monthly call cap reached (${usage.calls}/${API.monthlyCap})`);
  let lastErr;
  for (let i = 0; i < retries; i++) {
    if (usage.calls >= API.monthlyCap) break;
    usage.calls++;
    try {
      const res = await fetch(API.base + path, { headers: { Authorization: `Bearer ${KEY}`, Accept: 'application/json' }, signal: AbortSignal.timeout(90_000) });
      const rem = res.headers.get('x-calllimit-remaining');
      if (rem !== null && Number.isFinite(+rem)) usage.remainingCalls = +rem;
      if (res.status === 401 || res.status === 403) throw Object.assign(new Error(`Auth failed (${res.status}) — check CFBD_API_KEY`), { fatal: true });
      if (res.status === 429) throw Object.assign(new Error('Rate/usage limit hit (429)'), { fatal: true });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      log(`attempt ${i + 1} failed: ${e.message}`);
      if (e.fatal) break;
      await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
    }
  }
  throw lastErr;
}

async function main() {
  if (!KEY) { log('No CFBD_API_KEY set — keeping existing data (sample until a key is added).'); return; }
  if (!FORCE && !inActive && daysSince(meta.lastChecked) < 0.9) { log('Outside the portal window and checked within the last day — skipping (saves API calls).'); return; }
  // Leave headroom: one portal call + up to 2 cache refreshes + retries.
  // remainingCalls comes from the API's own response headers (account-wide).
  if (usage.calls + 3 > API.monthlyCap || (usage.remainingCalls ?? Infinity) < 25) {
    log(`Call guard: ${usage.calls} calls used this month (cap ${API.monthlyCap}). Skipping.`); saveMeta({ lastError: 'Monthly API call cap reached; will resume next month.' }); return;
  }

  let rows;
  try {
    rows = await call(`/player/portal?year=${SEASON}`);
    if (!Array.isArray(rows)) throw new Error('Unexpected response shape');
  } catch (e) {
    log('Portal fetch failed, keeping last good data:', e.message);
    saveMeta({ lastError: `${today}: ${e.message}`, lastChecked: now.toISOString() });
    return;
  }
  log(`API returned ${rows.length} portal rows (${relevantRows(rows).length} involve P4/G6 programs).`);
  const relevant = relevantRows(rows).length;
  const prev = { ...readJSON('data/transfers.json', { players: [] }), source: meta.source };

  if (relevant === 0) {
    log(`No ${SEASON} transfer data published yet — keeping current data.`);
    saveMeta({ apiConnected: true, lastChecked: now.toISOString(), lastError: null });
    return;
  }
  // Sanity guard: a sudden >50% drop in real data looks like a bad response.
  if (meta.source === 'cfbd' && relevant < prev.players.length * 0.5) {
    log(`Suspicious drop (${relevant} vs ${prev.players.length}) — keeping last good data.`);
    saveMeta({ lastError: `${today}: suspicious data drop ignored`, lastChecked: now.toISOString() });
    return;
  }

  // Weekly caches for hometowns + prior-season stats (non-fatal).
  let roster = readJSON('data/cache/roster.json', {});
  let stats = readJSON('data/cache/stats.json', {});
  if (daysSince(usage.lastRoster) > API.rosterRefreshDays && usage.calls + 2 <= API.monthlyCap) {
    try { roster = compactRoster(await call(`/roster?year=${PRIOR_SEASON}`, { retries: 1 })); writeJSON('data/cache/roster.json', roster); usage.lastRoster = now.toISOString(); log(`roster cache: ${Object.keys(roster).length}`); } catch (e) { log('roster refresh failed (non-fatal):', e.message); }
  }
  if (daysSince(usage.lastStats) > API.statsRefreshDays && usage.calls + 2 <= API.monthlyCap) {
    try { stats = compactStats(await call(`/stats/player/season?year=${PRIOR_SEASON}`, { retries: 1 })); writeJSON('data/cache/stats.json', stats); usage.lastStats = now.toISOString(); log(`stats cache: ${Object.keys(stats).length}`); } catch (e) { log('stats refresh failed (non-fatal):', e.message); }
  }

  const { players, events } = buildPlayers(rows, prev, { roster, stats, today, season: SEASON });
  const changelog = meta.source === 'cfbd' ? readJSON('data/changelog.json', []) : []; // drop sample history on switch
  changelog.push(...events);
  changelog.sort((a, b) => a.date.localeCompare(b.date));

  writeJSON('data/transfers.json', { season: SEASON, players });
  writeJSON('data/changelog.json', changelog);
  const changed = events.length > 0 || meta.source !== 'cfbd';
  saveMeta({ source: 'cfbd', season: SEASON, apiConnected: true, lastChecked: now.toISOString(), lastError: null, count: players.length, ...(changed ? { lastUpdated: now.toISOString() } : {}) });
  log(`Wrote ${players.length} players, ${events.length} new events. Calls this month: ${usage.calls}.`);
}

main().catch((e) => { log('Unexpected error (data left untouched):', e.stack || e.message); try { saveMeta({ lastError: `${today}: ${e.message}` }); } catch {} }).finally(() => process.exit(0));
