// Site-wide client behavior: theme toggle, sortable tables, watchlist buttons, share buttons.
import { getWatch, toggleWatch } from './watch';

document.getElementById('theme-toggle')?.addEventListener('click', () => {
  const dark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem('pt-theme', dark ? 'dark' : 'light'); } catch {}
});

// Sortable tables: <table data-sortable> with <th data-sort="num|text">; cells may carry data-v.
export function initSortable(root: ParentNode = document) {
  root.querySelectorAll<HTMLTableElement>('table[data-sortable]').forEach((table) => {
    if (table.dataset.sortInit) return;
    table.dataset.sortInit = '1';
    const ths = [...table.querySelectorAll<HTMLTableCellElement>('thead th')];
    ths.forEach((th, idx) => {
      if (!th.dataset.sort) return;
      th.tabIndex = 0;
      const run = () => {
        // First click sorts descending (numbers) / ascending (text); next click flips.
        const cur = th.getAttribute('aria-sort');
        const dir = cur ? (cur === 'descending' ? 1 : -1) : th.dataset.sort === 'num' ? -1 : 1;
        ths.forEach((h) => h.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
        const tbody = table.tBodies[0];
        const rows = [...tbody.rows];
        const val = (r: HTMLTableRowElement) => { const c = r.cells[idx]; const v = c?.dataset.v ?? c?.textContent?.trim() ?? ''; return th.dataset.sort === 'num' ? parseFloat(v.replace('−', '-').replace(/[^\d.-]/g, '')) || 0 : v.toLowerCase(); };
        rows.sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
        tbody.append(...rows);
      };
      th.addEventListener('click', run);
      th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } });
    });
  });
}
initSortable();

// Watchlist star buttons: <button data-watch="team|player" data-id="slug">
function paintWatch() {
  const w = getWatch();
  document.querySelectorAll<HTMLButtonElement>('button[data-watch]').forEach((b) => {
    const on = (b.dataset.watch === 'team' ? w.teams : w.players).includes(b.dataset.id!);
    b.setAttribute('aria-pressed', String(on));
    const label = b.querySelector('[data-label]');
    if (label) label.textContent = on ? 'Watching' : 'Watch';
  });
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-watch]');
  if (b) { toggleWatch(b.dataset.watch as 'team' | 'player', b.dataset.id!); paintWatch(); }
  const s = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-share]');
  if (s) {
    const url = location.href; const title = document.title;
    if (navigator.share) navigator.share({ title, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => { s.querySelector('[data-label]')!.textContent = 'Link copied'; });
  }
});
paintWatch();

// Chart tooltip for any element with data-tip (SVG marks, bars).
const tip = document.createElement('div');
tip.className = 'pointer-events-none fixed z-50 hidden max-w-xs rounded-md bg-zinc-900 px-2 py-1 text-xs font-semibold text-white shadow-lg dark:bg-white dark:text-zinc-900';
tip.setAttribute('role', 'tooltip');
document.body.append(tip);
document.addEventListener('pointermove', (e) => {
  const el = (e.target as Element).closest?.('[data-tip]') as HTMLElement | null;
  if (!el) { tip.classList.add('hidden'); return; }
  tip.textContent = el.dataset.tip!;
  tip.classList.remove('hidden');
  const x = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8);
  tip.style.left = `${x}px`; tip.style.top = `${e.clientY + 14}px`;
});
