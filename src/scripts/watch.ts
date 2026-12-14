// Watchlist stored in the browser only (localStorage).
export interface Watch { teams: string[]; players: string[] }
const KEY = 'pt-watch';
export function getWatch(): Watch {
  try { const w = JSON.parse(localStorage.getItem(KEY) || '{}'); return { teams: w.teams || [], players: w.players || [] }; } catch { return { teams: [], players: [] }; }
}
export function toggleWatch(kind: 'team' | 'player', id: string) {
  const w = getWatch();
  const list = kind === 'team' ? w.teams : w.players;
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1); else list.push(id);
  try { localStorage.setItem(KEY, JSON.stringify(w)); } catch {}
  return w;
}
