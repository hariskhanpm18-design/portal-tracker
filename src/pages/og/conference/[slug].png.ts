import type { APIRoute } from 'astro';
import { conferences, signed, SEASON, IS_SAMPLE, type ConfStats } from '../../../lib/data';
import { renderOg } from '../../../lib/og';
export function getStaticPaths() { return conferences.map((c) => ({ params: { slug: c.slug }, props: { c } })); }
export const GET: APIRoute = ({ props }) => {
  const c = (props as { c: ConfStats }).c;
  const top = [...c.teams].sort((a, b) => b.talent - a.talent)[0];
  return renderOg({ kicker: `${SEASON} transfer portal rankings`, title: `${c.name}`, big: [{ text: `+${c.inCount}`, color: '#519ced' }, { text: `−${c.outCount}`, color: '#eb6263' }], sub: `Net talent ${signed(c.talent)}${top ? ` · #1: ${top.name}` : ''}`, sample: IS_SAMPLE });
};
