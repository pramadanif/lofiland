// Other players in the Den. About once a second the game tells the server
// where Lofi is and hears where everyone else is: over a WebSocket to the
// Durable Object in workers/presence when NEXT_PUBLIC_PRESENCE_URL points at
// it (as plain POSTs while the socket is down), or by POST to
// src/app/api/presence on one long-running server;
// each of them walks the Den as a yeti in their own colour, with their name
// (their wallet's short address once connected) floating above. A player
// wearing a Mystic Yeti sends its look too, and walks here dressed in it.
// Quick-chat lines (src/game/fun/quickchat.js) ride along as a number and
// pop up over the yeti who said them. ?join=<id> (an invite link) puts you
// next to that player as soon as they are seen.
import { labelSprite } from './util.js';
import { buildGear, decode, dressMaterial, lookUniforms, setUniforms } from './look.js';
import { chatBubble, LINES } from './quickchat.js';
import { SOCKET_URL } from '../rides/party.js';

const SEND_MS = 900;
const PRESENCE_URL = process.env.NEXT_PUBLIC_PRESENCE_URL || '/api/presence';

export function createPresence(ctx, fun) {
  const { THREE, scene, player } = ctx;
  const id = (() => {
    try {
      const k = 'lofiglow.presence.id';
      return sessionStorage.getItem(k) || (sessionStorage.setItem(k, Math.random().toString(36).slice(2, 12)), sessionStorage.getItem(k));
    } catch { return Math.random().toString(36).slice(2, 12); }
  })();
  const hue = parseInt(id.slice(0, 6), 36) % 1000 / 1000;
  const countEl = document.getElementById('suiOnline');
  let proto = null, last = 0, busy = false, online = 1;
  const query = new URLSearchParams(location.search), joinId = query.has('ride') ? null : query.get('join'); // (an invite to a ride is the ride's: src/game/rides/runtime.js)
  let joinState = joinId && joinId !== id ? 'looking' : 'done', joinSince = 0;
  const others = new Map();
  const prev = new THREE.Vector3(), run = new THREE.Vector3(), arms = new THREE.Vector3();

  // the far-LOD Lofi, light enough for a crowd, tinted per player
  ctx.loadGLB('lofi_far.glb').then((g) => { proto = g.scene; }).catch(() => {});
  const spawn = (o) => {
    const group = new THREE.Group();
    const body = proto.clone(true);
    const tint = new THREE.Color().setHSL(o.hue, 0.55, 0.78);
    const U = lookUniforms(THREE), mats = [], swing = { value: new THREE.Vector3() }, side = { value: new THREE.Vector2(0.12, 0.12) };
    body.traverse((m) => {
      if (!m.isMesh) return;
      m.material = new THREE.MeshStandardMaterial({ vertexColors: !!m.geometry.attributes.color, color: tint, roughness: 0.85 });
      ctx.rigLofi(m, swing, side); // before the look, which keeps it
      mats.push(dressMaterial(m.material, U, 'other'));
    });
    body.rotation.order = 'YXZ';
    group.add(body);
    const tag = labelSprite(THREE, o.name, { w: 1.6, color: '#ffffff' });
    tag.position.y = 2.45;
    group.add(tag);
    group.position.set(o.x, o.y, o.z);
    scene.add(group);
    const at = new THREE.Vector3(o.x, o.y, o.z);
    body.rotation.y = o.yaw;
    const p = { group, body, swing, side, at, from: at.clone(), vel: new THREE.Vector3(), out: new THREE.Vector3(), k: 1, span: 1, seen: performance.now(), yaw: o.yaw, phase: 0, hello: o.hue * 6.28, amp: 0, name: o.name, tag, U, mats, tint, look: '', gear: null, sayAt: Date.now() - 6000 < o.sayAt ? 0 : o.sayAt, bubble: null, bubbleUntil: 0 };
    wearLook(p, o.look);
    return p;
  };
  // Where they are comes about once a second. Each report starts a curve from where they stand now, at the speed they are
  // going now, to the new spot, drawn over the time reports take: a steady walk round the bends, not a dash and a stop.
  const report = (p, o, now) => {
    const d = Math.hypot(o.x - p.at.x, o.y - p.at.y, o.z - p.at.z);
    if (d < 0.01) { p.seen = now; return; } // still there
    p.span = Math.min(2, Math.max(0.4, ((now - p.seen) / 1000) * 1.12));
    p.seen = now;
    p.at.set(o.x, o.y, o.z);
    p.from.copy(p.group.position);
    p.out.copy(p.vel).multiplyScalar(p.span);
    const far = p.from.distanceTo(p.at);
    if (p.out.length() > far * 1.5) p.out.setLength(far * 1.5); // stopping short: no overshoot
    p.k = 0;
    if (far > 12) { p.group.position.copy(p.at); p.k = 1; p.vel.set(0, 0, 0); } // a jump across the map: just appear
  };
  // a quick-chat line from them, once per line
  const hear = (p, o) => {
    if (!(o.sayAt > p.sayAt) || !(o.say >= 0) || !LINES[o.say]) return;
    p.sayAt = o.sayAt;
    p.bubble?.removeFromParent();
    p.bubble = chatBubble(THREE, LINES[o.say]);
    p.group.add(p.bubble);
    p.bubbleUntil = performance.now() + 5000;
  };
  // their Mystic Yeti (a short code, src/game/fun/look.js), or their own colour
  const wearLook = (p, code = '') => {
    if (p.look === code) return;
    p.look = code;
    const look = decode(code);
    setUniforms(p.U, look);
    for (const m of p.mats) m.color.copy(look ? WHITE : p.tint);
    p.gear?.removeFromParent();
    p.gear = look ? buildGear(THREE, look) : null;
    if (p.gear) p.body.add(p.gear);
  };
  const WHITE = new THREE.Color(1, 1, 1);

  // the friend from an invite link is here: land next to them
  const join = (o) => {
    if (!ctx.isStarted() || fun.rideRuntime?.active || fun.university?.active || fun.lofimon?.active || fun.games.active) return; // try again on the next report
    joinState = 'done';
    player.pos.x = o.x + Math.sin(o.yaw + 1.2) * 1.6;
    player.pos.z = o.z + Math.cos(o.yaw + 1.2) * 1.6;
    player.yaw = Math.atan2(o.x - player.pos.x, o.z - player.pos.z);
    ctx.cameraBehind?.();
    ctx.toast('INVITE', `You’re with ${o.name}! Say hi with T.`, 5);
  };

  const name = () => {
    const a = fun.onchain?.address();
    return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : `yeti-${id.slice(0, 4)}`;
  };

  const me = () => ({ id, name: name(), hue, look: fun.look?.code() || '' });

  // everyone else, as the server last saw them
  const heard = (j) => {
    const now = performance.now();
    online = j.online || 1;
    if (countEl) countEl.textContent = online;
    const seen = new Set();
    for (const o of j.others || []) {
      seen.add(o.id);
      if (!proto) continue;
      let p = others.get(o.id);
      if (!p) { p = spawn(o); others.set(o.id, p); }
      report(p, o, now);
      p.yaw = o.yaw;
      wearLook(p, o.look);
      hear(p, o);
      if (joinState === 'looking' && o.id === joinId) join(o);
      if (p.name !== o.name) { p.group.remove(p.tag); p.tag = labelSprite(THREE, o.name, { w: 1.6, color: '#ffffff' }); p.tag.position.y = 2.45; p.group.add(p.tag); p.name = o.name; }
    }
    for (const [k, p] of others) if (!seen.has(k)) { scene.remove(p.group); others.delete(k); }
    ctx.othersAt?.((j.others || []).map((o) => [o.x, o.z, o.hue]));
  };

  // the socket, opened with the game and again (a little later each time) whenever it drops
  let ws = null, wsTry = 0, wsNext = 0;
  const socket = (now) => {
    if (!SOCKET_URL || ws || now < wsNext) return;
    wsNext = now + Math.min(60_000, 2000 * 2 ** wsTry++);
    try {
      const s = ws = new WebSocket(SOCKET_URL);
      s.onopen = () => { wsTry = 0; };
      s.onmessage = (e) => { busy = false; try { heard(JSON.parse(e.data)); } catch (err) { console.warn('presence', err); } };
      s.onclose = () => { if (ws === s) { ws = null; busy = false; } };
    } catch { ws = null; }
  };

  return {
    get online() { return online; },
    get id() { return id; },
    me,
    update(t, dt) {
      const now = performance.now();
      if (ctx.isStarted() && document.visibilityState === 'visible') {
        socket(now);
        if ((!busy && now - last > SEND_MS) || now - last > 5000) { // (an answer that never came doesn't hold up the next)
          last = now;
          busy = true;
          const body = JSON.stringify({ ...me(), x: player.pos.x, y: player.y, z: player.pos.z, yaw: player.yaw, ...(fun.chat?.outgoing || {}) });
          if (ws?.readyState === 1) ws.send(body);
          else fetch(PRESENCE_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body }).then((r) => r.json()).then(heard).catch(() => {}).finally(() => { busy = false; });
        }
      }
      // an invite link whose sender hasn't turned up after a while
      if (joinState === 'looking' && ctx.isStarted()) {
        joinSince ||= now;
        if (now - joinSince > 20_000) { joinState = 'done'; ctx.toast('INVITE', 'Your friend isn’t in the Den right now. Explore a little: they may be back soon.', 6); }
      }
      // along the curve, walking as Lofi does (src/game/engine.js): legs and arms from the ground they cover
      for (const p of others.values()) {
        p.U.uLookT.value = t;
        if (p.bubble && now > p.bubbleUntil) { p.bubble.removeFromParent(); p.bubble = null; }
        const g = p.group;
        if (p.k < 1 && dt > 0) {
          p.k = Math.min(1, p.k + dt / p.span);
          const k = p.k, k2 = k * k, k3 = k2 * k;
          prev.copy(g.position);
          run.copy(p.at).sub(p.from); // they arrive at the pace of the whole stretch
          g.position.copy(p.from).multiplyScalar(2 * k3 - 3 * k2 + 1).addScaledVector(p.out, k3 - 2 * k2 + k)
            .addScaledVector(p.at, 3 * k2 - 2 * k3).addScaledVector(run, k3 - k2);
          p.vel.copy(g.position).sub(prev).divideScalar(dt);
        } else p.vel.multiplyScalar(Math.exp(-dt * 8));
        const sp = Math.hypot(p.vel.x, p.vel.z), air = g.position.y > 0.05, ease = 1 - Math.exp(-dt * 10);
        p.amp += (Math.min(1, sp / 1.8) - p.amp) * ease;
        p.phase += sp * dt * ctx.STRIDE;
        const amp = p.amp, sw = Math.sin(p.phase), hi = p.bubble && amp < 0.2; // a wave with a quick-chat line, if they're standing
        arms.set(air ? 0.25 : sw * 0.6 * amp, air ? 0 : sw * 0.55 * amp, air ? 0.2 : 0.06 * amp);
        p.swing.value.lerp(arms, 1 - Math.exp(-dt * 20));
        const out = air ? 0.4 : 0.12 + amp * 0.08 + (1 - amp) * Math.sin(t * 1.3 + p.hello) * 0.05;
        p.side.value.x += (out - p.side.value.x) * ease;
        p.side.value.y += ((hi ? 0.62 + Math.sin(t * 9) * 0.16 : out) - p.side.value.y) * ease;
        p.body.position.y = air ? 0 : Math.abs(sw) * 0.06 * amp;
        p.body.rotation.x = 0.06 * amp + (sp > 5 ? 0.08 : 0);
        p.body.rotation.z = sw * 0.035 * amp;
        // they face the way they walk, and the way they reported once they stop
        const face = sp > 0.5 ? Math.atan2(p.vel.x, p.vel.z) : p.yaw;
        const dy = Math.atan2(Math.sin(face - p.body.rotation.y), Math.cos(face - p.body.rotation.y));
        p.body.rotation.y += dy * (1 - Math.exp(-dt * 7));
        const breath = (1 - amp) * Math.sin(t * 1.6 + p.hello);
        p.body.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1);
      }
    },
  };
}
