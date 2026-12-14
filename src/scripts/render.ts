// Client-side renderers that mirror the server components (keep in sync with TeamBadge/StatusPill).
import { teamColor, teamInitials, teamInfo } from '../../lib/model.mjs';

export type CP = [string, string, string, string, string, string | null, string, number | null, number, string | null, string | null, string, string | null, string | null, string | null];
export type CE = [string, string, string, string];
export const P = { slug: 0, name: 1, pos: 2, group: 3, origin: 4, dest: 5, status: 6, stars: 7, value: 8, entered: 9, committed: 10, oTier: 11, dTier: 12, oConf: 13, dConf: 14 } as const;

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function badge(name: string | null) {
  if (!name) return '<span class="inline-flex items-center gap-2"><span class="grid h-6 w-6 place-items-center rounded-md text-[9px] font-black" style="background:#9ca3af;color:#fff">?</span><span class="italic text-zinc-500 font-semibold">Uncommitted</span></span>';
  const c = teamColor(name);
  const inner = `<span class="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[9px] font-black tracking-tight" style="background:${c.bg};color:${c.fg}" aria-hidden="true">${esc(teamInitials(name))}</span><span class="font-semibold">${esc(name)}</span>`;
  const t = teamInfo(name);
  return t ? `<a class="inline-flex items-center gap-2 no-underline hover:underline" href="/team/${t.slug}">${inner}</a>` : `<span class="inline-flex items-center gap-2">${inner}</span>`;
}
const PILL: Record<string, string> = {
  'Intends to enter': 'bg-zinc-100 text-zinc-700 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-600',
  Entered: 'bg-amber-50 text-amber-900 ring-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-800',
  Committed: 'bg-blue-50 text-blue-900 ring-blue-300 dark:bg-blue-950 dark:text-blue-200 dark:ring-blue-800',
  Enrolled: 'bg-emerald-50 text-emerald-900 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-800',
  Withdrawn: 'bg-zinc-50 text-zinc-500 ring-zinc-200 line-through dark:bg-zinc-900 dark:text-zinc-400 dark:ring-zinc-700',
};
const ICON: Record<string, string> = { 'Intends to enter': '…', Entered: '→', Committed: '✓', Enrolled: '✓✓', Withdrawn: '↩' };
export const pill = (s: string) => `<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset whitespace-nowrap ${PILL[s] ?? ''}"><span aria-hidden="true">${ICON[s] ?? ''}</span>${esc(s)}</span>`;
export const stars = (n: number | null) => (n ? '★'.repeat(n) : 'NR');
export const fmtDate = (d: string | null) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '—');

export function eventItem(e: CE, p: CP) {
  return `<li class="card flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
    <div class="flex items-center gap-3 sm:w-44 sm:shrink-0"><time class="kicker w-14" datetime="${e[0]}">${fmtDate(e[0])}</time>${pill(e[2])}</div>
    <div class="min-w-0 flex-1"><a class="link" href="/player/${p[P.slug]}">${esc(p[P.name])}</a> <span class="text-sm text-zinc-500">${esc(p[P.pos])} · <span class="text-amber-500">${stars(p[P.stars])}</span></span>
      <div class="text-sm text-zinc-600 dark:text-zinc-400">${esc(e[3])}</div></div>
    <div class="flex flex-wrap items-center gap-2 text-sm">${badge(p[P.origin])}<span class="text-zinc-400" aria-hidden="true">→</span>${badge(e[2] === 'Withdrawn' ? p[P.origin] : p[P.dest])}</div>
  </li>`;
}
export function playerItem(p: CP) {
  return `<li class="card flex flex-wrap items-center justify-between gap-2 py-3">
    <div><a class="link" href="/player/${p[P.slug]}">${esc(p[P.name])}</a> <span class="text-sm text-zinc-500">${esc(p[P.pos])} · <span class="text-amber-500">${stars(p[P.stars])}</span></span></div>
    <div class="flex flex-wrap items-center gap-2 text-sm">${badge(p[P.origin])}<span class="text-zinc-400" aria-hidden="true">→</span>${badge(p[P.status] === 'Withdrawn' ? p[P.origin] : p[P.dest])} ${pill(p[P.status])}</div>
  </li>`;
}
let cache: Record<string, Promise<any>> = {};
export const load = <T,>(url: string): Promise<T> => (cache[url] ??= fetch(url).then((r) => r.json()));
