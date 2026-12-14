import transfersFile from '../../data/transfers.json';
import changelogFile from '../../data/changelog.json';
import metaFile from '../../data/meta.json';
import { CONFERENCES, POSITION_GROUPS, PORTAL, SEASON } from '../../config/portal.config.mjs';
import { ALL_TEAMS, teamInfo, positionGroup, playerValue, effectiveStatus, coachingChange, slugify } from '../../lib/model.mjs';

export type Tier = 'P4' | 'G6' | 'Other';
export interface Player {
  id: string; slug: string; name: string; firstName: string; lastName: string; position: string;
  posGroup: string; eligibilityYears: number | null; hometown: string | null; origin: string;
  destination: string | null; status: string; stars: number | null; rating: number | null;
  transferEligibility: string | null; dateEntered: string | null; dateAnnounced: string | null;
  dateCommitted: string | null; stats: Record<string, number> | null; sample: boolean;
  value: number; originTier: Tier; destTier: Tier | null; originConf: string | null; destConf: string | null;
}
export interface LogEvent { id: string; date: string; type: string; from?: string; to: string; note: string }

export const meta = metaFile as any;
export const IS_SAMPLE = meta.source !== 'cfbd';
export { SEASON, PORTAL, CONFERENCES, POSITION_GROUPS };
const NOW = new Date();

export const players: Player[] = (transfersFile as any).players.map((p: any) => {
  const o = teamInfo(p.origin); const d = p.destination ? teamInfo(p.destination) : null;
  return {
    ...p, status: effectiveStatus(p, NOW), posGroup: positionGroup(p.position), value: playerValue(p),
    originTier: o?.tier ?? 'Other', destTier: p.destination ? d?.tier ?? 'Other' : null,
    originConf: o?.conf ?? null, destConf: d?.conf ?? null,
  } as Player;
});
export const playerById = new Map(players.map((p) => [p.id, p]));

export const events: LogEvent[] = (changelogFile as LogEvent[]).filter((e) => playerById.has(e.id));
export const eventsByPlayer = new Map<string, LogEvent[]>();
for (const e of events) (eventsByPlayer.get(e.id) ?? eventsByPlayer.set(e.id, []).get(e.id)!).push(e);
export const recentEvents = [...events].sort((a, b) => b.date.localeCompare(a.date) || (a.to === 'Committed' ? -1 : 1));

const LEAVING = new Set(['Intends to enter', 'Entered', 'Committed', 'Enrolled']);
const SIGNED = new Set(['Committed', 'Enrolled']);
export const isLeaving = (p: Player) => LEAVING.has(p.status);
export const isSigned = (p: Player) => SIGNED.has(p.status);
export const isAvailable = (p: Player) => p.status === 'Entered' || p.status === 'Intends to enter';

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : w.endsWith('S') ? 'es' : 's'}`;
const posWord = (g: string, n: number) => (['OL', 'DL', 'ST', 'ATH', 'S'].includes(g) ? `${n} ${g}` : plural(n, g));
export const starStr = (s: number | null) => (s ? '★'.repeat(s) : 'NR');
export const fmtDate = (d: string | null) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '—');
export const fmtRating = (r: number | null) => (r ? (r > 1 ? r / 100 : r).toFixed(4) : '—');
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

export interface TeamStats {
  name: string; slug: string; conf: string; confName: string; tier: Tier;
  incoming: Player[]; outgoing: Player[]; inCount: number; outCount: number; net: number;
  talentIn: number; talentOut: number; talent: number;
  byPos: Record<string, { in: number; out: number }>;
  needs: { pos: string; in: number; out: number; text: string }[];
  coach: { out: string; newCoach: string | null } | null; summary: string; avgInRating: number | null;
}

function buildTeam(t: (typeof ALL_TEAMS)[number]): TeamStats {
  const incoming = players.filter((p) => p.destination === t.name && isSigned(p)).sort((a, b) => b.value - a.value);
  const outgoing = players.filter((p) => p.origin === t.name && isLeaving(p)).sort((a, b) => b.value - a.value);
  const byPos: TeamStats['byPos'] = Object.fromEntries(POSITION_GROUPS.map((g: string) => [g, { in: 0, out: 0 }]));
  incoming.forEach((p) => byPos[p.posGroup].in++);
  outgoing.forEach((p) => byPos[p.posGroup].out++);
  const needs = Object.entries(byPos)
    .filter(([g, v]) => v.out > v.in && (v.out - v.in >= 2 || (v.in === 0 && (g === 'QB' || v.out >= 1))))
    .map(([g, v]) => ({ pos: g, ...v, text: `Lost ${posWord(g, v.out)}, added ${v.in}` }))
    .sort((a, b) => (b.out - b.in) - (a.out - a.in) || (a.pos === 'QB' ? -1 : 1));
  const talentIn = incoming.reduce((a, p) => a + p.value, 0);
  const talentOut = outgoing.reduce((a, p) => a + p.value, 0);
  const ratings = incoming.map((p) => p.rating).filter(Boolean) as number[];
  const ts: TeamStats = {
    ...t, tier: t.tier as Tier, incoming, outgoing, inCount: incoming.length, outCount: outgoing.length,
    net: incoming.length - outgoing.length, talentIn, talentOut, talent: talentIn - talentOut, byPos, needs,
    coach: coachingChange(t.name), summary: '', avgInRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
  };
  ts.summary = teamSummary(ts);
  return ts;
}

function topPositions(list: Player[]) {
  const c: Record<string, number> = {};
  list.forEach((p) => (c[p.posGroup] = (c[p.posGroup] || 0) + 1));
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([g, n]) => posWord(g, n));
}
function teamSummary(t: TeamStats): string {
  const parts: string[] = [];
  if (!t.outCount && !t.inCount) return `${t.name} has no portal activity yet for the ${SEASON} cycle. Check back once the window opens on ${fmtDate(PORTAL.windowOpen)}.`;
  const lost = t.outCount ? `${t.name} has lost ${plural(t.outCount, 'player')} to the portal${t.outCount > 1 ? `, including ${topPositions(t.outgoing).join(' and ')}` : ''}` : `${t.name} hasn't lost anyone to the portal yet`;
  const added = t.inCount ? `added ${plural(t.inCount, 'commitment')}, led by ${t.incoming[0].stars ? t.incoming[0].stars + '★ ' : ''}${t.incoming[0].position} ${t.incoming[0].name} (from ${t.incoming[0].origin})` : 'has yet to land a transfer commitment';
  parts.push(`${lost}, and ${added}.`);
  if (t.outgoing[0] && t.outCount) parts.push(`The biggest departure is ${t.outgoing[0].position} ${t.outgoing[0].name}${t.outgoing[0].destination && isSigned(t.outgoing[0]) ? `, now headed to ${t.outgoing[0].destination}` : ', who is still uncommitted'}.`);
  parts.push(`That's a net of ${signed(t.net)} players and a net talent score of ${signed(t.talent)}.`);
  if (t.needs.length) parts.push(`Biggest need: ${t.needs[0].pos} (${t.needs[0].text.replace("Lost", "lost")}).`);
  if (t.coach) parts.push(t.coach.newCoach ? `It's the first portal cycle under new head coach ${t.coach.newCoach}, who replaced ${t.coach.out}.` : `The program is still searching for a replacement for ${t.coach.out}.`);
  return parts.join(' ');
}

export const teams: TeamStats[] = ALL_TEAMS.map(buildTeam);
export const teamBySlug = new Map(teams.map((t) => [t.slug, t]));
export const teamByName = new Map(teams.map((t) => [t.name, t]));
export const teamUrl = (name: string | null) => (name && teamByName.has(name) ? `/team/${teamByName.get(name)!.slug}` : null);

export interface ConfStats { slug: string; name: string; tier: string; teams: TeamStats[]; inCount: number; outCount: number; net: number; talent: number }
export const conferences: ConfStats[] = CONFERENCES.map((c: any) => {
  const ts = teams.filter((t) => t.conf === c.slug);
  return { slug: c.slug, name: c.name, tier: c.tier, teams: ts, inCount: ts.reduce((a, t) => a + t.inCount, 0), outCount: ts.reduce((a, t) => a + t.outCount, 0), net: ts.reduce((a, t) => a + t.net, 0), talent: ts.reduce((a, t) => a + t.talent, 0) };
});
export const confBySlug = new Map(conferences.map((c) => [c.slug, c]));
export const confName = (slug: string | null) => (slug ? confBySlug.get(slug)?.name ?? slug : 'FCS/Other');

// Totals for stats + home page.
export const totals = (() => {
  const active = players.filter((p) => p.status !== 'Withdrawn');
  const signedN = active.filter(isSigned).length;
  return { all: players.length, active: active.length, committed: signedN, available: active.filter(isAvailable).length, withdrawn: players.length - active.length, pctCommitted: active.length ? Math.round((signedN / active.length) * 100) : 0 };
})();

/** Compact JSON for client-side search / filters / watchlist. Field order is the contract. */
export function compactPlayers() {
  return players.map((p) => [p.slug, p.name, p.position, p.posGroup, p.origin, p.destination, p.status, p.stars, p.value, p.dateEntered ?? p.dateAnnounced, p.dateCommitted, p.originTier, p.destTier, p.originConf, p.destConf]);
}
export function compactEvents() {
  return recentEvents.map((e) => [e.date, e.id, e.to, e.note]);
}
export const teamSlug = (name: string) => slugify(name);
