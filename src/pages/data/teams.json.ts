import { teams } from '../../lib/data';
// Team summaries for the compare page and watchlist.
export const GET = () => new Response(JSON.stringify(teams.map((t) => ({
  slug: t.slug, name: t.name, conf: t.confName, tier: t.tier, in: t.inCount, out: t.outCount, net: t.net,
  talent: t.talent, talentIn: t.talentIn, talentOut: t.talentOut, avgIn: t.avgInRating, byPos: t.byPos,
  needs: t.needs.map((n) => `${n.pos}: ${n.text}`), coach: t.coach,
  topIn: t.incoming.slice(0, 3).map((p) => [p.slug, p.name, p.position]), topOut: t.outgoing.slice(0, 3).map((p) => [p.slug, p.name, p.position]),
}))), { headers: { 'Content-Type': 'application/json' } });
