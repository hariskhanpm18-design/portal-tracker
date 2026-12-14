import type { APIRoute } from 'astro';
import { players, SEASON, IS_SAMPLE, type Player } from '../../../lib/data';
import { renderOg } from '../../../lib/og';
export function getStaticPaths() { return players.map((p) => ({ params: { slug: p.slug }, props: { p } })); }
export const GET: APIRoute = ({ props }) => {
  const p = (props as { p: Player }).p;
  const to = p.status === 'Withdrawn' ? 'Withdrawn' : p.destination ?? 'Uncommitted';
  return renderOg({ kicker: `${SEASON} transfer · ${p.position} · ${p.stars ? p.stars + '-star' : 'unrated'}`, title: p.name, sub: `${p.origin}  ›  ${to}`, big: [{ text: p.status.toUpperCase(), color: p.status === 'Committed' || p.status === 'Enrolled' ? '#519ced' : p.status === 'Withdrawn' ? '#a3a3a3' : '#f2a600' }], sample: IS_SAMPLE });
};
