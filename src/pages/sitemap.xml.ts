import type { APIRoute } from 'astro';
import { teams, players, conferences, meta } from '../lib/data';
export const GET: APIRoute = ({ site }) => {
  const lastmod = new Date(meta.lastUpdated).toISOString().slice(0, 10);
  const paths = ['/', '/feed', '/teams', '/conferences', '/leaderboards', '/flow', '/compare', '/stats', '/calendar', '/search', '/about',
    ...teams.map((t) => `/team/${t.slug}`), ...conferences.map((c) => `/conference/${c.slug}`), ...players.map((p) => `/player/${p.slug}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${new URL(p, site).href}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
