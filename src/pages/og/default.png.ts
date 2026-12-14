import type { APIRoute } from 'astro';
import { totals, SEASON, IS_SAMPLE } from '../../lib/data';
import { renderOg } from '../../lib/og';
export const GET: APIRoute = () => renderOg({ kicker: `${SEASON} college football transfer portal`, title: 'Every move. Every team. Power 4 + Group of 6.', big: [{ text: String(totals.active), color: '#fff' }], sub: `players tracked · ${totals.committed} committed`, sample: IS_SAMPLE });
