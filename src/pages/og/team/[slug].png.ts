import type { APIRoute } from 'astro';
import { teams, signed, SEASON, IS_SAMPLE, type TeamStats } from '../../../lib/data';
import { renderOg } from '../../../lib/og';
import { teamColor, teamInitials } from '../../../../lib/model.mjs';
export function getStaticPaths() { return teams.map((t) => ({ params: { slug: t.slug }, props: { t } })); }
export const GET: APIRoute = ({ props }) => {
  const t = (props as { t: TeamStats }).t;
  return renderOg({ kicker: `${SEASON} transfer portal · ${t.confName}`, title: `${t.name} portal class`, badge: { text: teamInitials(t.name), bg: teamColor(t.name).bg },
    big: [{ text: `+${t.inCount}`, color: '#519ced' }, { text: `−${t.outCount}`, color: '#eb6263' }], sub: `Net talent ${signed(t.talent)}${t.needs[0] ? ` · Need: ${t.needs[0].pos}` : ''}${t.coach ? ' · New head coach' : ''}`, sample: IS_SAMPLE });
};
