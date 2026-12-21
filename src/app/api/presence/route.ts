// Who else is in the Den: every open game posts where its Lofi is about
// once a second and gets back everyone else seen in the last few seconds.
// Kept in this server's memory, so it needs one long-running server (next
// start); on serverless hosts set NEXT_PUBLIC_PRESENCE_URL to the Durable
// Object in workers/presence instead, which speaks the same thing.
export const runtime = 'nodejs';

type Player = { id: string; name: string; x: number; y: number; z: number; yaw: number; hue: number; look: string; say: number; sayAt: number; t: number };
const players = new Map<string, Player>();
const STALE_MS = 6000;
const MAX = 60; // players sent back, nearest first

const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return Response.json({ error: 'bad JSON' }, { status: 400 }); }
  const id = String(b.id || '').slice(0, 24);
  if (!/^[a-z0-9]{6,24}$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  const now = Date.now();
  const me: Player = {
    id, t: now,
    name: String(b.name || 'yeti').replace(/[^\w .…-]/g, '').slice(0, 16) || 'yeti',
    x: num(b.x, -60, 60), y: num(b.y, 0, 10), z: num(b.z, -40, 140), yaw: num(b.yaw, -10, 10), hue: num(b.hue, 0, 1),
    say: Number.isInteger(b.say) && (b.say as number) >= 0 && (b.say as number) < 32 ? (b.say as number) : -1, sayAt: num(b.sayAt, 0, 9e15), // a quick-chat line (src/game/fun/quickchat.js)
    look: typeof b.look === 'string' && /^\d{1,2}(\.\d{1,2}){5}$/.test(b.look) ? b.look : '', // a Mystic Yeti's look (src/game/fun/look.js)
  };
  players.set(id, me);
  for (const [k, p] of players) if (now - p.t > STALE_MS) players.delete(k);
  const others = [...players.values()].filter((p) => p.id !== id)
    .sort((a, c) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(c.x - me.x, c.z - me.z))
    .slice(0, MAX)
    .map(({ id: pid, name, x, y, z, yaw, hue, look, say, sayAt }) => ({ id: pid, name, x, y, z, yaw, hue, look, say, sayAt }));
  return Response.json({ online: players.size, others });
}
