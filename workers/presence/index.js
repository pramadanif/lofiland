// Who else is in the Den, for hosts without one long-running server (Vercel
// and the like): a Cloudflare Worker in front of a single Durable Object that
// holds every player seen in the last few seconds. It speaks exactly what
// src/app/api/presence does; point the game at it with
// NEXT_PUBLIC_PRESENCE_URL. Deploy: `npx wrangler deploy` in this folder.

const STALE_MS = 6000;
const MAX = 60; // players sent back, nearest first
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);

const cors = (origin, allowed) => ({
  'access-control-allow-origin': allowed.includes('*') || allowed.includes(origin) ? origin || '*' : allowed[0],
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
  vary: 'origin',
});

export default {
  async fetch(req, env) {
    const allowed = (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim());
    const headers = cors(req.headers.get('origin') || '', allowed);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method !== 'POST') return new Response('POST only', { status: 405, headers });
    const den = env.DEN.get(env.DEN.idFromName('den'));
    const res = await den.fetch(req);
    return new Response(res.body, { status: res.status, headers: { ...headers, 'content-type': 'application/json' } });
  },
};

export class Den {
  constructor() {
    this.players = new Map();
  }

  async fetch(req) {
    let b;
    try { b = await req.json(); } catch { return Response.json({ error: 'bad JSON' }, { status: 400 }); }
    const id = String(b.id || '').slice(0, 24);
    if (!/^[a-z0-9]{6,24}$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
    const now = Date.now();
    const me = {
      id, t: now,
      name: String(b.name || 'yeti').replace(/[^\w .…-]/g, '').slice(0, 16) || 'yeti',
      x: num(b.x, -60, 60), y: num(b.y, 0, 10), z: num(b.z, -40, 140), yaw: num(b.yaw, -10, 10), hue: num(b.hue, 0, 1),
      say: Number.isInteger(b.say) && b.say >= 0 && b.say < 32 ? b.say : -1, sayAt: num(b.sayAt, 0, 9e15), // a quick-chat line (src/game/fun/quickchat.js)
      look: typeof b.look === 'string' && /^\d{1,2}(\.\d{1,2}){5}$/.test(b.look) ? b.look : '', // a Mystic Yeti's look (src/game/fun/look.js)
    };
    this.players.set(id, me);
    for (const [k, p] of this.players) if (now - p.t > STALE_MS) this.players.delete(k);
    const others = [...this.players.values()].filter((p) => p.id !== id)
      .sort((a, c) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(c.x - me.x, c.z - me.z))
      .slice(0, MAX)
      .map(({ id: pid, name, x, y, z, yaw, hue, look, say, sayAt }) => ({ id: pid, name, x, y, z, yaw, hue, look, say, sayAt }));
    return Response.json({ online: this.players.size, others });
  }
}
