// Other players in the Den. About once a second the game tells the server
// where Lofi is and hears where everyone else is (src/app/api/presence on
// one long-running server, or the Durable Object in workers/presence when
// NEXT_PUBLIC_PRESENCE_URL points at it);
// each of them walks the Den as a yeti in their own colour, with their name
// (their wallet's short address once connected) floating above. A player
// wearing a Mystic Yeti sends its look too, and walks here dressed in it.
// Quick-chat lines (src/game/fun/quickchat.js) ride along as a number and
// pop up over the yeti who said them. ?join=<id> (an invite link) puts you
// next to that player as soon as they are seen.
import { labelSprite } from './util.js';
import { buildGear, decode, dressMaterial, lookUniforms, setUniforms } from './look.js';
import { chatBubble, LINES } from './quickchat.js';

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
  const joinId = new URLSearchParams(location.search).get('join');
  let joinState = joinId && joinId !== id ? 'looking' : 'done', joinSince = 0;
  const others = new Map();

  // the far-LOD Lofi, light enough for a crowd, tinted per player
  ctx.loadGLB('lofi_far.glb').then((g) => { proto = g.scene; }).catch(() => {});
  const spawn = (o) => {
    const group = new THREE.Group();
    const body = proto.clone(true);
    const tint = new THREE.Color().setHSL(o.hue, 0.55, 0.78);
    const U = lookUniforms(THREE), mats = [];
    body.traverse((m) => { if (m.isMesh) mats.push(m.material = dressMaterial(new THREE.MeshStandardMaterial({ vertexColors: !!m.geometry.attributes.color, color: tint, roughness: 0.85 }), U, 'other')); });
    group.add(body);
    const tag = labelSprite(THREE, o.name, { w: 2.2, color: '#ffffff' });
    tag.position.y = 2.45;
    group.add(tag);
    group.position.set(o.x, o.y, o.z);
    scene.add(group);
    const p = { group, body, at: new THREE.Vector3(o.x, o.y, o.z), yaw: o.yaw, phase: 0, name: o.name, tag, U, mats, tint, look: '', gear: null, sayAt: Date.now() - 6000 < o.sayAt ? 0 : o.sayAt, bubble: null, bubbleUntil: 0 };
    wearLook(p, o.look);
    return p;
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
    if (!ctx.isStarted() || fun.rideRuntime?.active || fun.games.active) return; // try again on the next report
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

  return {
    get online() { return online; },
    get id() { return id; },
    update(t, dt) {
      const now = performance.now();
      if (ctx.isStarted() && !busy && now - last > SEND_MS && document.visibilityState === 'visible') {
        last = now;
        busy = true;
        fetch(PRESENCE_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, name: name(), x: player.pos.x, y: player.y, z: player.pos.z, yaw: player.yaw, hue, look: fun.look?.code() || '', ...(fun.chat?.outgoing || {}) }) })
          .then((r) => r.json())
          .then((j) => {
            online = j.online || 1;
            if (countEl) countEl.textContent = online;
            const seen = new Set();
            for (const o of j.others || []) {
              seen.add(o.id);
              if (!proto) continue;
              let p = others.get(o.id);
              if (!p) { p = spawn(o); others.set(o.id, p); }
              p.at.set(o.x, o.y, o.z);
              p.yaw = o.yaw;
              wearLook(p, o.look);
              hear(p, o);
              if (joinState === 'looking' && o.id === joinId) join(o);
              if (p.name !== o.name) { p.group.remove(p.tag); p.tag = labelSprite(THREE, o.name, { w: 2.2, color: '#ffffff' }); p.tag.position.y = 2.45; p.group.add(p.tag); p.name = o.name; }
            }
            for (const [k, p] of others) if (!seen.has(k)) { scene.remove(p.group); others.delete(k); }
            ctx.othersAt?.((j.others || []).map((o) => [o.x, o.z, o.hue]));
          })
          .catch(() => {})
          .finally(() => { busy = false; });
      }
      // an invite link whose sender hasn't turned up after a while
      if (joinState === 'looking' && ctx.isStarted()) {
        joinSince ||= now;
        if (now - joinSince > 20_000) { joinState = 'done'; ctx.toast('INVITE', 'Your friend isn’t in the Den right now. Explore a little: they may be back soon.', 6); }
      }
      // glide towards the last reported spot, waddling while they move
      for (const p of others.values()) {
        p.U.uLookT.value = t;
        if (p.bubble && now > p.bubbleUntil) { p.bubble.removeFromParent(); p.bubble = null; }
        const g = p.group, gap = g.position.distanceTo(p.at);
        if (gap > 12) g.position.copy(p.at); // a jump across the map: just appear
        else g.position.lerp(p.at, 1 - Math.exp(-dt * 6));
        const moving = gap > 0.05;
        p.phase += dt * (moving ? 10 : 0);
        p.body.position.y = moving ? Math.abs(Math.sin(p.phase)) * 0.05 : 0;
        p.body.rotation.z = moving ? Math.sin(p.phase) * 0.05 : 0;
        const dy = Math.atan2(Math.sin(p.yaw - p.body.rotation.y), Math.cos(p.yaw - p.body.rotation.y));
        p.body.rotation.y += dy * Math.min(1, dt * 8);
      }
    },
  };
}
