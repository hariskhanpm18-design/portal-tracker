// Social preview images (1200×630 PNG) rendered at build time with satori + resvg.
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const fontDir = join(process.cwd(), 'node_modules/@fontsource/inter/files');
const fonts = [
  { name: 'Inter', data: readFileSync(join(fontDir, 'inter-latin-400-normal.woff')), weight: 400 as const, style: 'normal' as const },
  { name: 'Inter', data: readFileSync(join(fontDir, 'inter-latin-800-normal.woff')), weight: 800 as const, style: 'normal' as const },
  { name: 'Inter', data: readFileSync(join(fontDir, 'inter-latin-900-normal.woff')), weight: 900 as const, style: 'normal' as const },
];
const h = (type: string, style: Record<string, any>, children?: any) => ({ type, props: { style, children: Array.isArray(children) ? children.filter(Boolean) : children } });

export interface OgSpec { kicker: string; title: string; big?: { text: string; color: string }[]; sub?: string; badge?: { text: string; bg: string }; sample?: boolean }

export async function renderOg(s: OgSpec): Promise<Response> {
  const tree = h('div', { width: 1200, height: 630, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: '#0b0d10', color: '#fff', fontFamily: 'Inter' }, [
    h('div', { display: 'flex', alignItems: 'center', gap: 20 }, [
      s.badge ? h('div', { width: 96, flexShrink: 0, height: 96, borderRadius: 16, background: s.badge.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 900 }, s.badge.text) : null,
      h('div', { display: 'flex', flexDirection: 'column' }, [
        h('div', { fontSize: 26, fontWeight: 800, color: '#84b9f3', letterSpacing: 2, textTransform: 'uppercase' }, s.kicker),
        h('div', { fontSize: s.title.length > 28 ? 52 : 64, fontWeight: 900, lineHeight: 1.05, maxWidth: 950 }, s.title),
      ]),
    ]),
    h('div', { display: 'flex', gap: 40, alignItems: 'baseline' }, (s.big ?? []).map((b) => h('div', { fontSize: 120, fontWeight: 900, color: b.color, letterSpacing: -4 }, b.text))),
    h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 26, color: '#a3a3a3' }, [
      h('div', { display: 'flex' }, s.sub ?? ''),
      h('div', { display: 'flex', alignItems: 'center', gap: 12 }, [
        s.sample ? h('div', { display: 'flex', background: '#b45309', color: '#fff', padding: '4px 12px', borderRadius: 8, fontWeight: 800 }, 'SAMPLE DATA') : h('div', { display: 'flex' }, ''),
        h('div', { display: 'flex', background: '#1b64be', color: '#fff', padding: '6px 14px', borderRadius: 8, fontWeight: 900 }, 'PORTAL TRACKER'),
      ]),
    ]),
  ]);
  const svg = await satori(tree as any, { width: 1200, height: 630, fonts });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 }, font: { loadSystemFonts: false } }).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}
