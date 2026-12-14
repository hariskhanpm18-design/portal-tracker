// Shared data model helpers — used by the fetch/seed scripts AND the Astro site.
import { CONFERENCES, TEAM_ALIASES, POSITION_MAP, POSITION_GROUPS, COACHING_CHANGES, PORTAL } from '../config/portal.config.mjs';

export const STATUSES = ['Intends to enter', 'Entered', 'Committed', 'Withdrawn', 'Enrolled'];

export function slugify(s) {
  return String(s)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const TEAM_INDEX = new Map();
for (const c of CONFERENCES) {
  for (const t of c.teams) {
    TEAM_INDEX.set(t, { name: t, slug: slugify(t), conf: c.slug, confName: c.name, tier: c.tier });
  }
}
export const ALL_TEAMS = [...TEAM_INDEX.values()].sort((a, b) => a.name.localeCompare(b.name));

export function canonicalTeam(name) {
  if (!name) return null;
  const n = String(name).trim();
  return TEAM_ALIASES[n] || n;
}
/** Team info for a tracked (P4/G6) program, or null for FCS / other schools. */
export function teamInfo(name) {
  return TEAM_INDEX.get(canonicalTeam(name)) || null;
}
export function tierOf(name) {
  return teamInfo(name)?.tier || 'Other';
}
export function coachingChange(name) {
  return COACHING_CHANGES[canonicalTeam(name)] || null;
}

export function positionGroup(pos) {
  const p = String(pos || '').toUpperCase().trim();
  return POSITION_MAP[p] || (POSITION_GROUPS.includes(p) ? p : 'ATH');
}

/** Talent points for one player: rating-based (0.70 → 0 pts, 1.00 → 30 pts), star fallback. */
export function playerValue(p) {
  if (p.rating && p.rating > 0) {
    const r = p.rating > 1 ? p.rating / 100 : p.rating;
    return Math.max(2, Math.round((r - 0.7) * 100));
  }
  return { 5: 26, 4: 18, 3: 11, 2: 6 }[p.stars] || 4;
}

/** Status as of "now": committed players become Enrolled after the configured date. */
export function effectiveStatus(p, now = new Date()) {
  if (p.status === 'Committed' && now >= new Date(PORTAL.enrolledAfter + 'T00:00:00Z')) return 'Enrolled';
  return p.status;
}

/** Deterministic generic color badge for a team (no official colors/logos). */
export function teamColor(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  return { bg: `hsl(${hue} 55% 30%)`, fg: "#fff" }; // 30% lightness keeps white text ≥4.5:1 for every hue
}
export function teamInitials(name) {
  const words = String(name).replace(/[()'.]/g, '').split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.slice(0, 3).map((w) => w[0]).join('').toUpperCase();
}

export function playerId(firstName, lastName, origin) {
  return slugify(`${firstName} ${lastName} ${canonicalTeam(origin) || 'unknown'}`);
}
