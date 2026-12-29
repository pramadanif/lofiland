// Who else is in Lofiland, live: a Cloudflare Worker in front of two kinds of
// Durable Object. Deploy: `npx wrangler deploy` in this folder; the game
// finds it through NEXT_PUBLIC_PRESENCE_URL.
//
//   Den    the park. Every game reports where its Lofi is about once a
//          second and hears where the others are, over one WebSocket (or as
//          plain POSTs, exactly what src/app/api/presence speaks).
//   Party  one room of a ride: up to six yetis racing, fishing or coding together
//          (src/game/rides/party.js), or two playing Lofimon against each other
//          (src/game/lofimon/duel.js). It passes each one's position on to
//          the others and starts a race for everyone at the same moment.
//          Nothing here touches a score: every run is replayed from its own
//          seed and buttons by src/app/api/attest before it's signed.
//
// Sockets use the Hibernation API, so a quiet room costs nothing.

const STALE_MS = 6000;
const MAX = 60; // players sent back, nearest first
const ROOMS = { 'yeti-kart': { max: 6, race: true }, 'walrus-fishing': { max: 4, race: false }, 'coding-cave': { max: 6, race: true }, lofimon: { max: 2, race: false } };
const WAIT_MS = 10_000; // from the first yeti ready to the race leaving without the others
const LEAD_MS = 1500; // from "everyone's ready" to the countdown
const PER_SECOND = 30; // messages one socket may send

const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);
const idOf = (v) => (/^[a-z0-9]{6,24}$/.test(String(v || '')) ? String(v) : null);
const nameOf = (v) => String(v || 'yeti').replace(/[^\w .…-]/g, '').slice(0, 16) || 'yeti';
const lookOf = (v) => (typeof v === 'string' && /^\d{1,2}(\.\d{1,2}){5}$/.test(v) ? v : ''); // a Mystic Yeti's look (src/game/fun/look.js)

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
    const origin = req.headers.get('origin') || '';
    const headers = cors(origin, allowed);
    if (req.headers.get('upgrade') === 'websocket') {
      if (!allowed.includes('*') && !allowed.includes(origin)) return new Response('not from here', { status: 403 });
      const room = new URL(req.url).searchParams.get('room') || 'den';
      if (room === 'den') return env.DEN.get(env.DEN.idFromName('den')).fetch(req);
      if (!Object.hasOwn(ROOMS, room)) return new Response('no such room', { status: 404 });
      // a friend's own room (an invite link), or
      const mate = room === 'lofimon' && idOf(new URL(req.url).searchParams.get('with'));
      if (mate) return env.PARTY.get(env.PARTY.idFromName(`${room}@${mate}`)).fetch(req);
      // the first room with a place in it, so friends (and strangers) meet
      for (let n = 1; n <= 20; n++) {
        const res = await env.PARTY.get(env.PARTY.idFromName(`${room}-${n}`)).fetch(req);
        if (res.status !== 409) return res;
      }
      return new Response('every room is full', { status: 503 });
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method !== 'POST') return new Response('POST only', { status: 405, headers });
    const res = await env.DEN.get(env.DEN.idFromName('den')).fetch(req);
    return new Response(res.body, { status: res.status, headers: { ...headers, 'content-type': 'application/json' } });
  },
};

// one socket's messages, counted by the second: past the limit they are dropped
const flood = () => {
  const seen = new WeakMap();
  return (ws) => {
    const s = Math.floor(Date.now() / 1000), c = seen.get(ws);
    if (!c || c.s !== s) { seen.set(ws, { s, n: 1 }); return false; }
    return ++c.n > PER_SECOND;
  };
};
const parse = (raw) => {
  if (typeof raw !== 'string' || raw.length > 1024) return null;
  try { const b = JSON.parse(raw); return b && typeof b === 'object' ? b : null; } catch { return null; }
};

export class Den {
  constructor(state) {
    this.state = state;
    this.players = new Map(); // refilled within a second of waking: everyone reports again
    this.flood = flood();
  }

  report(b) {
    const id = idOf(b.id);
    if (!id) return null;
    const now = Date.now();
    const me = {
      id, t: now, name: nameOf(b.name),
      x: num(b.x, -60, 60), y: num(b.y, 0, 10), z: num(b.z, -40, 140), yaw: num(b.yaw, -10, 10), hue: num(b.hue, 0, 1),
      say: Number.isInteger(b.say) && b.say >= 0 && b.say < 32 ? b.say : -1, sayAt: num(b.sayAt, 0, 9e15), // a quick-chat line (src/game/fun/quickchat.js)
      look: lookOf(b.look),
    };
    this.players.set(id, me);
    for (const [k, p] of this.players) if (now - p.t > STALE_MS) this.players.delete(k);
    const others = [...this.players.values()].filter((p) => p.id !== id)
      .sort((a, c) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(c.x - me.x, c.z - me.z))
      .slice(0, MAX)
      .map(({ t, ...p }) => p);
    return { online: this.players.size, others };
  }

  async fetch(req) {
    if (req.headers.get('upgrade') === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair());
      this.state.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    let b;
    try { b = await req.json(); } catch { return Response.json({ error: 'bad JSON' }, { status: 400 }); }
    const out = this.report(b || {});
    return out ? Response.json(out) : Response.json({ error: 'bad id' }, { status: 400 });
  }

  webSocketMessage(ws, raw) {
    if (this.flood(ws)) return;
    const b = parse(raw), out = b && this.report(b);
    if (!out) return;
    if (ws.deserializeAttachment() !== b.id) ws.serializeAttachment(b.id);
    ws.send(JSON.stringify(out));
  }

  // gone the moment they close the game, not six seconds later
  webSocketClose(ws) { this.players.delete(ws.deserializeAttachment()); }
  webSocketError(ws) { this.players.delete(ws.deserializeAttachment()); }
}

export class Party {
  constructor(state) {
    this.state = state;
    this.flood = flood();
  }

  // everyone who has said hi, oldest first: { id, name, hue, look, at, st } with st 'idle' | 'ready' | 'play'
  members(but) {
    return this.state.getWebSockets().filter((ws) => ws !== but && ws.readyState === 1)
      .map((ws) => ({ ws, p: ws.deserializeAttachment() })).filter((m) => m.p?.id).sort((a, b) => a.p.at - b.p.at);
  }

  send(msg, but) {
    const s = JSON.stringify(msg);
    for (const { ws } of this.members(but)) { try { ws.send(s); } catch { /* closing */ } }
  }

  async tell(but) {
    const due = await this.state.storage.getAlarm();
    this.send({ t: 'room', all: this.members(but).map(({ p: { at, race, ...p } }) => p), left: due ? Math.max(0, due - Date.now()) : null }, but);
  }

  async fetch(req) {
    if (req.headers.get('upgrade') !== 'websocket') return new Response('sockets only', { status: 426 });
    const room = new URL(req.url).searchParams.get('room');
    if (this.state.getWebSockets().filter((ws) => ws.readyState === 1).length >= ROOMS[room].max) return new Response('full', { status: 409 });
    const [client, server] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ race: ROOMS[room].race });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (this.flood(ws)) return;
    const b = parse(raw), me = ws.deserializeAttachment();
    if (!b) return;
    if (b.t === 'hi') {
      const id = idOf(b.id);
      if (!id) { ws.close(4002, 'bad id'); return; }
      for (const m of this.members(ws)) if (m.p.id === id) { m.ws.serializeAttachment({}); m.ws.close(4000, 'opened again'); }
      ws.serializeAttachment({ race: me.race, id, name: nameOf(b.name), hue: num(b.hue, 0, 1), look: lookOf(b.look), at: me.at || Date.now(), st: 'idle' });
      await this.tell();
      return;
    }
    if (!me?.id) return;
    if (b.t === 's') { // where I am: numbers only, passed straight on
      if (Array.isArray(b.d) && b.d.length <= 16 && b.d.every((n) => typeof n === 'number' && Number.isFinite(n))) this.send({ t: 's', id: me.id, d: b.d }, ws);
      return;
    }
    if (b.t === 'st' && ['idle', 'ready', 'play'].includes(b.st) && b.st !== me.st) {
      ws.serializeAttachment({ ...me, st: b.st });
      await this.settle();
    }
  }

  // a race leaves when everyone waiting is ready, or a little after the first who was
  async settle(but, late) {
    const all = this.members(but), ready = all.filter((m) => m.p.st === 'ready'), idle = all.filter((m) => m.p.st === 'idle');
    if (ready.length && ready[0].p.race && (late || !idle.length)) {
      await this.state.storage.deleteAlarm();
      const go = JSON.stringify({ t: 'start', in: LEAD_MS, with: ready.map((m) => m.p.id) });
      for (const m of ready) { m.ws.serializeAttachment({ ...m.p, st: 'play' }); try { m.ws.send(go); } catch { /* closing */ } }
    } else if (!ready.length) await this.state.storage.deleteAlarm();
    else if (!(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + WAIT_MS);
    await this.tell(but);
  }

  async alarm() { await this.settle(null, true); }
  async webSocketClose(ws) { if (ws.deserializeAttachment()?.id) await this.settle(ws); }
  async webSocketError(ws) { if (ws.deserializeAttachment()?.id) await this.settle(ws); }
}
