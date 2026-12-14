import { compactEvents } from '../../lib/data';
export const GET = () => new Response(JSON.stringify(compactEvents()), { headers: { 'Content-Type': 'application/json' } });
