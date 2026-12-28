// Riding together. While Lofi is on a ride that takes company (Yeti Kart, up
// to six karts; Walrus Fishing, up to four boats; the Coding Cave, up to six desks) a WebSocket puts you in a
// room with whoever else is on it (the Party object in workers/presence).
// Each game keeps playing its own run on its own rules, seed and buttons, and
// only tells the others where its Lofi is; the ride draws them from `mates`.
// They are company, never part of the rules: nobody can bump you, and the
// score server replays your run exactly as if you had been alone.
//
// A race leaves together: SPACE says you're ready, and the room starts
// everyone at the same moment. With no server for it (or no connection) all
// of this stays away and the ride is played alone, as before.
import { decode, buildGear, dressMaterial, lookUniforms, setUniforms, animateGear } from '../fun/look.js';
import { labelSprite } from '../fun/util.js';

export const SOCKET_URL = /^https?:/.test(process.env.NEXT_PUBLIC_PRESENCE_URL || '') ? process.env.NEXT_PUBLIC_PRESENCE_URL.replace(/^http/, 'ws') : null;
const TOGETHER = {
  'yeti-kart': { race: true, title: 'RACE TOGETHER', busy: 'racing', text: 'Race me at Yeti Kart in Lofiland 🏎️', alone: 'Send a friend the link: you start on the same light.' },
  'walrus-fishing': { race: false, title: 'FISH TOGETHER', busy: 'fishing', text: 'Come fishing with me and the Walrus in Lofiland 🎣', alone: 'Send a friend the link: they row up in a boat of their own, with a Walrus of their own.' },
  'coding-cave': { race: true, title: 'CODE TOGETHER', busy: 'coding', text: 'Beat me at Move in the Coding Cave in Lofiland 🧑‍💻', alone: 'Send a friend the link: they take the next desk and you start together.' },
};

export function createParty(ctx, fun, { onStart, onDrop }) {
  const cfg = {};
  const mates = new Map(); // id -> { id, name, hue, look, st, d, at, n }
  let ride = null, ws = null, tries = 0, retry = 0, here = false, mine = 'idle', due = 0, sentAt = 0, sentKey = null, goTimer = 0, standings = null, shown = '';

  const box = document.createElement('div');
  box.id = 'rideParty';
  box.className = 'hidden';
  document.getElementById('ride')?.append(box);
  box.addEventListener('click', (e) => { if (e.target.closest('.invite')) invite(); });

  const post = (msg) => { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); };
  const setMine = (st) => { mine = st; post({ t: 'st', st }); };

  function connect() {
    const sock = new WebSocket(`${SOCKET_URL.replace(/\/$/, '')}/?room=${ride}`);
    ws = sock;
    sock.onopen = () => { tries = 0; post({ t: 'hi', ...fun.presence.me() }); if (mine === 'play') post({ t: 'st', st: 'play' }); };
    sock.onmessage = (e) => {
      if (ws !== sock) return;
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 's') { const p = mates.get(m.id); if (p) { p.d = m.d; p.at = performance.now(); p.n++; } }
      if (m.t === 'room') {
        here = true;
        due = m.left === null ? 0 : performance.now() + m.left;
        const ids = new Set();
        for (const o of m.all) {
          if (o.id === fun.presence.id) continue;
          ids.add(o.id);
          const p = mates.get(o.id);
          if (p) { if (p.st !== 'play' && o.st === 'play') p.d = null; Object.assign(p, o); } else { // (a new run: the last one's place is old news)
            mates.set(o.id, { ...o, d: null, at: 0, n: 0 }); sentKey = null; } // someone new: tell them where I am
        }
        for (const id of [...mates.keys()]) if (!ids.has(id)) mates.delete(id);
      }
      if (m.t === 'start') { mine = 'play'; clearTimeout(goTimer); goTimer = setTimeout(() => onStart(m.with.length), m.in); }
    };
    sock.onclose = (e) => {
      if (ws !== sock) return;
      ws = null; here = false; due = 0;
      mates.clear();
      if (mine === 'ready') { mine = 'idle'; onDrop(); } // don't leave them waiting for a room that's gone
      if (ride && e.code !== 4000 && tries++ < 6) retry = setTimeout(() => ride && connect(), Math.min(20_000, 1000 * 2 ** tries));
    };
  }

  const invite = async () => {
    const url = `${location.origin}${location.pathname}?join=${fun.presence.id}&ride=${ride}`;
    const text = cfg.text;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Lofiland', text, url });
      else { await navigator.clipboard.writeText(url); ctx.toast('INVITE', 'Link copied. Whoever opens it joins you on this ride.', 5); }
    } catch (e) { if (e?.name !== 'AbortError') ctx.toast('INVITE', `Send this link: ${url}`, 8); }
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const dot = (hue) => `<i style="background:hsl(${Math.round(hue * 360)} 70% 60%)"></i>`;
  function draw(phase) {
    const on = !!ride && here && (phase !== 'play' || mates.size > 0);
    let html = '';
    if (on) {
      const left = due ? Math.max(0, Math.ceil((due - performance.now()) / 1000)) : null;
      const waiting = [...mates.values()].filter((m) => m.st === 'idle');
      const list = standings?.() || null; // [{ id, text }], best first; the ride knows who leads
      const row = (id, text) => { const m = mates.get(id); return `<li class="${m ? '' : 'me'}">${dot(m ? m.hue : fun.presence.me().hue)}<b>${m ? esc(m.name) : 'You'}</b><span>${esc(text)}</span></li>`; };
      const word = (st) => (st === 'play' ? cfg.busy : st === 'ready' ? 'ready!' : cfg.race ? 'getting ready' : 'just arrived');
      const rows = list?.length ? list.map((r) => row(r.id, r.text)).join('') : [row(null, mates.size ? word(mine) : 'here'), ...[...mates.values()].map((m) => row(m.id, word(m.st)))].join('');
      const say = !mates.size ? cfg.alone
        : !cfg.race ? 'Everyone fishes on their own line. Biggest bucket wins.'
        : mine === 'play' ? 'Get set…'
        : mine === 'ready' ? (waiting.length ? `Waiting for ${esc(waiting.map((m) => m.name).join(', '))}${left === null ? '' : ` · ${left}`}` : 'Here we go!')
        : [...mates.values()].some((m) => m.st === 'ready') ? `They’re ready! Press SPACE${left === null ? '' : ` · leaves in ${left}`}`
        : waiting.length ? 'SPACE when you’re ready. You all start on the same light.' : 'A race is on. SPACE starts yours.';
      html = `<h5>${phase === 'play' ? (cfg.race ? 'THE RACE' : 'THE BUCKETS') : cfg.title}</h5><ul>${rows}</ul>${phase === 'play' ? '' : `<p>${say}</p><button type="button" class="invite">🔗 Invite a friend</button>`}`;
    }
    if (html === shown) return;
    shown = html;
    box.innerHTML = html;
    box.classList.toggle('hidden', !on);
    box.classList.toggle('play', phase === 'play');
  }

  return {
    mates,
    get size() { return mates.size; },
    get mine() { return mine; },
    takes: (id) => !!TOGETHER[id] && !!SOCKET_URL,
    open(id) {
      if (!TOGETHER[id] || !SOCKET_URL) return;
      ride = id; mine = 'idle'; tries = 0; sentKey = null;
      for (const k of Object.keys(cfg)) delete cfg[k];
      Object.assign(cfg, TOGETHER[id]);
      try { connect(); } catch { ws = null; }
    },
    close() {
      ride = null; here = false; standings = null; due = 0;
      clearTimeout(retry); clearTimeout(goTimer);
      const s = ws; ws = null;
      s?.close(1000);
      mates.clear();
      draw('intro');
    },
    // SPACE on a race with someone else about to race: true if the room will start it
    ready() {
      if (!cfg.race || !here || ws?.readyState !== 1) return false;
      if (mine !== 'idle') return true; // already waiting for the light
      if (![...mates.values()].some((m) => m.st !== 'play')) return false;
      setMine('ready');
      return true;
    },
    playing() { if (ride && mine !== 'play') setMine('play'); else if (ride) mine = 'play'; sentKey = null; },
    idle() { if (ride) setMine('idle'); },
    standings(fn) { standings = fn; },
    // what the ride says about its Lofi: { d: numbers, key, every }, sent when the key changes or `every` ms have gone by
    tell(p) {
      if (!p || !here || !mates.size) return;
      const now = performance.now();
      if (p.key === sentKey && now - sentAt < p.every) return;
      sentAt = now; sentKey = p.key;
      post({ t: 's', d: p.d.map((n) => Math.round(n * 1000) / 1000) });
    },
    draw,
  };
}

// a mate's yeti for a ride: the light Lofi in their colour, or in their Mystic Yeti's look
let far = null;
export function mateYeti(ctx, m, pose = null) { // pose: { swing, side, sit }, to move their arms and legs
  const { THREE } = ctx, g = new THREE.Group();
  g.userData.tick = () => {};
  far ||= ctx.loadGLB('lofi_far.glb').catch((e) => { far = null; throw e; });
  far.then((src) => {
    const body = src.scene.clone(true), U = lookUniforms(THREE), look = decode(m.look);
    const tint = look ? new THREE.Color(1, 1, 1) : new THREE.Color().setHSL(m.hue, 0.55, 0.78);
    body.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry = o.geometry.clone(); // a ride throws its geometry away when it closes; this one is kept for the next
      o.material = dressMaterial(new THREE.MeshStandardMaterial({ vertexColors: !!o.geometry.attributes.color, color: tint, roughness: 0.85 }), U, 'mate');
      if (pose) ctx.rigLofi(o, pose.swing, pose.side, pose.sit, 'mate-seated');
    });
    setUniforms(U, look);
    g.add(body);
    if (look) { const gear = buildGear(THREE, look); g.add(gear); g.userData.tick = (t) => { U.uLookT.value = t; animateGear(gear, t); }; }
  }).catch(() => {});
  return g;
}
export const mateColor = (THREE, m) => new THREE.Color().setHSL(m.hue, 0.7, 0.52);
export function mateTag(ctx, m, w = 2.6) { return labelSprite(ctx.THREE, m.name, { w, color: '#ffffff' }); }
