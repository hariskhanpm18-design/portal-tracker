// Pure transforms from CFBD API rows → site data, plus change-log diffing.
import { canonicalTeam, teamInfo, playerId, positionGroup } from './model.mjs';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
export const personKey = (first, last, team) => `${norm(first)}${norm(last)}|${norm(canonicalTeam(team))}`;

/** Compact roster cache: key → { hometown, classYear } */
export function compactRoster(rows) {
  const out = {};
  for (const r of rows || []) {
    if (!r.firstName || !r.lastName || !r.team) continue;
    const town = [r.homeCity, r.homeState].filter(Boolean).join(', ') || (r.homeCountry && r.homeCountry !== 'USA' ? r.homeCountry : null);
    out[personKey(r.firstName, r.lastName, r.team)] = { hometown: town || null, classYear: r.year || null };
  }
  return out;
}

const STAT_KEYS = {
  'passing.YDS': 'passYds', 'passing.TD': 'passTD', 'passing.INT': 'int', 'passing.PCT': 'compPct',
  'rushing.YDS': 'rushYds', 'rushing.TD': 'rushTD', 'rushing.CAR': 'carries',
  'receiving.REC': 'rec', 'receiving.YDS': 'recYds', 'receiving.TD': 'recTD',
  'defensive.TOT': 'tackles', 'defensive.TFL': 'tfl', 'defensive.SACKS': 'sacks', 'defensive.PD': 'pbu',
  'interceptions.INT': 'defInt', 'kicking.FGM': 'fgm', 'kicking.FGA': 'fga', 'punting.YPP': 'puntAvg',
};
/** Compact prior-season stats cache: key → { stat: value } */
export function compactStats(rows) {
  const out = {};
  for (const r of rows || []) {
    const k = STAT_KEYS[`${r.category}.${r.statType}`];
    if (!k || !r.player || !r.team) continue;
    const parts = String(r.player).trim().split(/\s+/);
    const key = personKey(parts[0], parts.slice(1).join(' '), r.team);
    const v = Number(r.stat);
    if (!Number.isFinite(v)) continue;
    (out[key] ||= {})[k] = v;
  }
  for (const s of Object.values(out)) if ('defInt' in s) { if (!('int' in s)) s.int = s.defInt; delete s.defInt; }
  return out;
}

/** Keep only rows that touch a tracked P4/G6 program and look valid. */
export function relevantRows(rows) {
  return (rows || []).filter((r) => r && r.firstName && r.lastName && r.origin && (teamInfo(r.origin) || teamInfo(r.destination)));
}

/**
 * Build the new player list from API rows and the previous data, and append
 * change-log events for anything that changed. `today` is YYYY-MM-DD.
 */
export function buildPlayers(rows, prev, { roster = {}, stats = {}, today, season }) {
  const prevById = new Map((prev?.source === 'cfbd' ? prev.players : []).map((p) => [p.id, p]));
  const firstImport = prevById.size === 0;
  const events = [];
  const seen = new Set();
  const players = [];

  for (const r of relevantRows(rows)) {
    let id = playerId(r.firstName, r.lastName, r.origin);
    if (seen.has(id)) id = `${id}-${positionGroup(r.position).toLowerCase()}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const old = prevById.get(id);
    const origin = canonicalTeam(r.origin);
    const destination = r.destination ? canonicalTeam(r.destination) : null;
    const withdrawn = r.eligibility === 'Withdrawn';
    const status = withdrawn ? 'Withdrawn' : destination ? 'Committed' : 'Entered';
    const key = personKey(r.firstName, r.lastName, r.origin);
    const ros = roster[key];
    const dateEntered = r.transferDate ? String(r.transferDate).slice(0, 10) : old?.dateEntered || today;
    let dateCommitted = old?.dateCommitted || null;
    if (destination && (!old || old.destination !== destination)) dateCommitted = firstImport ? null : today;
    if (!destination) dateCommitted = null;

    const p = {
      id, slug: id, name: `${r.firstName} ${r.lastName}`.trim(), firstName: r.firstName, lastName: r.lastName,
      position: r.position || 'ATH',
      // Estimate from prior-season class year (FR→3, SO→2, JR+→1); redshirts/waivers can add a year.
      eligibilityYears: ros?.classYear ? Math.max(1, Math.min(3, 4 - ros.classYear)) : old?.eligibilityYears ?? null,
      eligibilityEstimated: Boolean(ros?.classYear),
      hometown: ros?.hometown || old?.hometown || null,
      origin, destination, status,
      stars: r.stars || null, rating: r.rating || null,
      transferEligibility: r.eligibility || null,
      dateEntered, dateAnnounced: dateEntered, dateCommitted,
      stats: stats[key] || old?.stats || null, season, sample: false,
    };
    players.push(p);

    if (!old) {
      events.push({ id, date: dateEntered, type: 'status', to: 'Entered', note: `Entered the portal from ${origin}` });
      if (destination) events.push({ id, date: firstImport ? dateEntered : today, type: 'status', from: 'Entered', to: status === 'Withdrawn' ? 'Withdrawn' : 'Committed', note: `Committed to ${destination}` });
      else if (withdrawn) events.push({ id, date: today, type: 'status', from: 'Entered', to: 'Withdrawn', note: `Withdrew and returned to ${origin}` });
    } else {
      if (old.status !== status) {
        const note = status === 'Committed' ? `Committed to ${destination}` : status === 'Withdrawn' ? `Withdrew and returned to ${origin}` : status === 'Entered' && old.destination ? `Decommitted from ${old.destination}` : `Status changed to ${status}`;
        events.push({ id, date: today, type: 'status', from: old.status, to: status, note });
      } else if (old.destination && destination && old.destination !== destination) {
        events.push({ id, date: today, type: 'status', from: 'Committed', to: 'Committed', note: `Flipped from ${old.destination} to ${destination}` });
      }
    }
  }

  // Players that vanished from the API feed: keep them, marked Withdrawn.
  for (const [id, old] of prevById) {
    if (seen.has(id)) continue;
    if (old.status !== 'Withdrawn') events.push({ id, date: today, type: 'status', from: old.status, to: 'Withdrawn', note: `Removed from the portal (withdrew)` });
    players.push({ ...old, status: 'Withdrawn' });
  }
  return { players, events };
}
