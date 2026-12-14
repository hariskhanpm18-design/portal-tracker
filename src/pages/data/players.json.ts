import { compactPlayers } from '../../lib/data';
export const GET = () => new Response(JSON.stringify(compactPlayers()), { headers: { 'Content-Type': 'application/json' } });
