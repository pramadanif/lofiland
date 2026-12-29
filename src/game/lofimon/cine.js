// The battle's film crew: every attack is a short scene, the way the arcade animal fighters do it. A big move
// opens on a close-up with its name slammed across the screen, then a charge, a dive or a blast, one drawn frame of
// impact, and slow motion round the one who took it. Space (or a tap) runs it three times as fast.
import * as THREE from 'three';
import * as sfx from './sound.js';
import { BY, CLANS } from './dex.js';
import { TINT } from './fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), UP = V(0, 1, 0);
const inOut = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, inn = (u) => u * u * u, hump = (u) => Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
const hex = (c) => parseInt(c.slice(1), 16);
// how each clan's big move comes in; the ones with wings dive
const STYLE = { frost: 'dash', tide: 'blast', stone: 'dive', storm: 'dash', aurora: 'blast' };

export function createCine({ el, camera, fx, arena, wait, icon }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div'); box.className = 'lc'; box.innerHTML = '<canvas width="480" height="270"></canvas><i class="t"></i><i class="b"></i><div class="lc-name"></div><div class="lc-flash"></div><div class="lc-vs"></div><em><kbd>SPACE</kbd> faster</em>'; el.prepend(box);
  const $ = (s) => box.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), tweens = [];
  if (matchMedia('(pointer: coarse)').matches) $('em').textContent = 'tap: faster';
  const S = { shot: null, lines: null, hold: 0, rate: 1, dim: 0, dimNow: 0, trail: null };
  // move something for D seconds of the scene's own time
  const tw = (D, f, e = inOut) => new Promise((res) => tweens.push({ t: 0, D, f, e, res }));
  // one shot: from and to are [where, looking at], or functions of nothing when they follow someone
  const cut = (from, to, D, { fov = 42, roll = 0, e = inOut } = {}) => { S.shot = { t: 0, D, from, to, fov, roll, e }; };
  const lines = (kind, color) => { S.lines = kind && !calm ? { kind, color, t: 0 } : null; if (!S.lines) g.clearRect(0, 0, 480, 270); };
  const bars = (on) => el.classList.toggle('cine', on);
  const banner = (big, small, color, side = 0, cls = '') => { const n = $('.lc-name'); n.className = 'lc-name'; void n.offsetWidth; n.style.setProperty('--c', color); n.innerHTML = `<small>${small}</small><b>${big}</b>`; n.className = `lc-name on ${side ? 'r' : ''} ${cls}`; };
  const hush = () => { $('.lc-name').className = 'lc-name'; };
  // one frame drawn like ink, then the picture stands still for a breath and runs on slowly
  const impact = (p, color, k) => { if (!calm) { const f = $('.lc-flash'); f.className = 'lc-flash'; void f.offsetWidth; f.style.setProperty('--c', color); f.className = `lc-flash on ${k > 1 ? 'ink' : ''}`; } S.hold = k > 1 ? 0.13 : k ? 0.07 : 0.045; fx.shake = calm ? 0 : [0.25, 0.5, 1.1][k]; sfx.thud(); if (k > 1) sfx.boom(); const n = [10, 24, 46][k]; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), b = rnd(-0.6, 1.2), v = V(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); fx.add({ p, v: v.multiplyScalar(rnd(6, 15)), life: rnd(0.18, 0.4), size: 0.09, long: 7, c: new THREE.Color(i % 2 ? '#ffffff' : color).multiplyScalar(1.35) }); } };
  // where things are, seen from the one who acts: ahead towards the other, side towards the audience's camera
  const frame = (A, O) => { const d = V(O.x - A.x, 0, O.z - A.z), L = d.length() || 1; d.divideScalar(L); const n = V(-d.z, 0, d.x); if (n.x < 0) n.negate(); return { d, n, L, at: (q, f, s, h) => V(q.x + d.x * f + n.x * s, h, q.z + d.z * f + n.z * s) }; };
  const dims = (a) => ({ h: a.size.h * a.scale, r: a.size.r * a.scale, f: (a.size.front || a.size.r) * a.scale });
  const face = (a, k = 0.68) => { const s = dims(a); return V(a.x + a.off.x + Math.sin(a.yaw) * s.f * 0.35, a.off.y + s.h * k + (a.float ? 0.35 : 0), a.z + a.off.z + Math.cos(a.yaw) * s.f * 0.35); };
  const chest = (a) => a.chest(V());
  const gather = (a, color, n = 5) => { const c = chest(a), s = dims(a); for (let i = 0; i < n; i++) { const p = V(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize().multiplyScalar(s.r * 1.5 + rnd(1.4, 2.6)).add(c); p.y = Math.max(0.1, p.y); fx.add({ p, v: c.clone().sub(p).multiplyScalar(2.6), life: 0.36, size: 0.055, long: 4, c: new THREE.Color(TINT[a.d.clan][i % 3]).multiplyScalar(1.5) }); } };
  const home = (a, D = 0.34) => { if (a.off.lengthSq() < 0.01) return wait(0); const x = a.off.x, y = a.off.y, z = a.off.z; return tw(D, (u) => { a.off.set(x * (1 - u), y * (1 - u) + hump(u) * 0.9, z * (1 - u)); a.tumble = 0; }); };

  // ------------------------------------------------ how they get there
  const go = {
    // runs in, the camera running beside it
    async dash(A, O, m, F, big) {
      const s = dims(A), o = dims(O), way = Math.max(1, F.L - s.f * 0.8 - o.r * 0.7), D = big ? 0.62 : 0.42; A.speed = 2; S.trail = { a: A, hues: TINT[m.clan] }; lines('side', big ? CLANS[m.clan].color : '#ffffff'); sfx.whoosh();
      const side = 3.6 + s.r * 1.5 + s.h * 0.5, pos = (f, w, h) => () => F.at(V(A.x + A.off.x, 0, A.z + A.off.z), f, w, h), see = (f) => () => F.at(V(A.x + A.off.x, 0, A.z + A.off.z), f, 0, s.h * 0.5);
      cut([pos(-0.8, side, s.h * 0.32 + 0.3), see(0.4)], [pos(1.8, side * 0.86, s.h * 0.4 + 0.4), see(1.8)], D, { fov: big ? 48 : 44, roll: big ? 0.07 : 0 });
      const run = tw(D, (u) => { A.off.copy(F.d).multiplyScalar(way * u); A.off.y = hump(u) * (big ? 1.1 : 0.6); A.lean = 0.25; }, big ? inn : (u) => u * u);
      if (big) { await wait(D * 0.35); await Promise.all([run, fx.attack[m.clan](chest(A), chest(O), true)]); } else await run;
      A.speed = 0; A.lean = 0; S.trail = null; lines(null);
    },
    // up and out of the picture, then down out of the sky
    async dive(A, O, m, F) {
      const s = dims(A), o = dims(O), ground = V(A.x, 0, A.z); S.trail = { a: A, hues: TINT[m.clan] }; sfx.whoosh(); sfx.tone(180, { dur: 0.5, vol: 0.12, slide: 3.4 }); fx.ring(ground, 4.5, hex(CLANS[m.clan].color), 0.5); fx.burst(ground, [0xffffff, 0xdfeeff], 26, { v: 5 });
      cut([F.at(A, 2.6 + s.r, 2.8 + s.r, 0.5), () => V(A.x + A.off.x, A.off.y + s.h * 0.5, A.z + A.off.z)], [F.at(A, 2.2 + s.r, 2.5 + s.r, 0.4), () => V(A.x + A.off.x, A.off.y + s.h * 0.4, A.z + A.off.z)], 0.5, { fov: 56, roll: -0.12 });
      await tw(0.5, (u) => { A.off.copy(F.d).multiplyScalar(F.L * 0.3 * u); A.off.y = u * 11; }, (u) => 1 - (1 - u) ** 2);
      lines('radial', CLANS[m.clan].color); const top = F.L - o.r * 0.3; cut([F.at(O, -3 - o.r * 1.6, 2.4 + o.r, 0.55), () => V(A.x + A.off.x, A.off.y * 0.55 + o.h * 0.4, A.z + A.off.z)], [F.at(O, -2.8 - o.r * 1.6, 2.6 + o.r, 0.6), () => V(O.x, o.h * 0.5, O.z)], 0.62, { fov: 58, roll: 0.1, e: inn });
      const fall = tw(0.62, (u) => { A.off.copy(F.d).multiplyScalar(F.L * 0.3 + (top - F.L * 0.3) * u); A.off.y = 11 + (o.h * 0.75 - 11) * u; A.tumble = u * Math.PI * 2; }, inn);
      await wait(0.12); await Promise.all([fall, fx.attack[m.clan](chest(A).setY(9), chest(O), true)]); A.tumble = 0; S.trail = null; lines(null);
    },
    // stands and lets go, seen over its shoulder
    async blast(A, O, m, F, big) {
      const s = dims(A), o = dims(O); if (big) lines('radial', CLANS[m.clan].color); A.do('cast');
      const mid = chest(O).lerp(chest(A), 0.36); cut([F.at(A, -3 - s.r * 1.9, 2.6 + s.r * 1.5, s.h * 0.75 + 0.8), mid], [F.at(A, -2 - s.r * 1.7, 2.7 + s.r * 1.4, s.h * 0.62 + 0.6), chest(O).lerp(chest(A), 0.22)], big ? 0.8 : 0.7, { fov: big ? 46 : 42, roll: big ? -0.06 : 0 });
      await wait(big ? 0.3 : 0.24); if (!calm) fx.shake = big ? 0.5 : 0.15; await fx.attack[m.clan](A.mouth(V()), chest(O), big); if (big) lines(null);
    },
  };

  const api = {
    S, tw, cut, get rate() { return S.hold > 0 ? 0.02 : S.rate; }, get busy() { return !!S.shot; }, chest,
    // the whole attack, up to the moment it lands
    async attack(A, O, m, side) {
      const F = frame(A, O), c = CLANS[m.clan].color, s = dims(A); if (!m.sig) { await (m.cost ? go.blast : go.dash)(A, O, m, F, false); return; }
      bars(true); S.dim = 1; arena.cheer(0.9); fx.hold = { a: A, color: c, k: 8 }; lines('radial', c); sfx.cry(A.id); sfx.tone(110, { dur: 1.1, type: 'sawtooth', vol: 0.05, slide: 4, attack: 0.5 }); sfx.air(300, 3200, { dur: 1.1, vol: 0.12, attack: 0.9, q: 2 });
      const far = 2.4 + s.f * 0.75 + s.h * 0.62, h = s.h * 0.3 + 0.25; A.do('charge'); cut([F.at(A, far + 1.6, far * 0.5, h), () => face(A, 0.62)], [F.at(A, far * 0.82, far * 0.36, h * 0.9), () => face(A, 0.68)], 1.25, { fov: 38, roll: side ? 0.08 : -0.08, e: out });
      (async () => { for (let i = 0; i < 14 && fx.hold; i++) { gather(A, c, 5); await wait(0.07); } })(); await wait(0.3); banner(m.name, BY[A.id].name, c, side); sfx.boom(0.1); await wait(0.85); hush();
      const how = A.d.gait === 'fly' && m.clan !== 'aurora' ? 'dive' : STYLE[m.clan]; A.flash = 0.6; await go[how](A, O, m, F, true); fx.hold = null; S.dim = 0.35;
    },
    // and what it does to the other one
    async hurt(A, O, e, last, land) { // A was hit by O
      const F = frame(O, A), s = dims(A), k = e.sig || last ? 2 : e.crit || e.eff > 1 ? 1 : 0, c = CLANS[O.d.clan].color, mid = chest(A); impact(mid, c, k); A.flash = 1; A.do('hit'); if (!last) sfx.cry(A.id, 'hurt'); land();
      if (k < 2) { cut([F.at(A, -3.4 - s.r * 1.7, 2.2 + s.r, s.h * 0.4 + 0.5), mid], [F.at(A, -3 - s.r * 1.6, 2.9 + s.r, s.h * 0.45 + 0.5), mid], 0.8, { fov: 44 }); home(O, 0.4); await tw(0.45, (u) => { A.off.copy(F.d).multiplyScalar(hump(u) * (k ? 1 : 0.55)); A.off.y = hump(u) * (k ? 0.5 : 0.15); }); return; }
      // slow motion, half way round
      const R = 3.6 + s.r * 1.9 + s.h * 0.35, eye = (a, q, h) => V(A.x + (F.n.x * Math.cos(a) + F.d.x * Math.sin(a)) * R * q, h, A.z + (F.n.z * Math.cos(a) + F.d.z * Math.sin(a)) * R * q), look = () => V(A.x + A.off.x * 0.7, s.h * 0.5 + A.off.y * 0.7, A.z + A.off.z * 0.7);
      bars(true); S.dim = 0.35; S.shot = { t: 0, D: 1.15, fov: 46, roll: 0.06, e: out, f: (u) => [eye(-0.12 + u * 0.95, 0.9 + u * 0.18, 0.5 + u * 0.9), look()] };
      const fly = tw(0.62, (u) => { A.off.copy(F.d).multiplyScalar(1.5 * hump(u * 0.5)); A.off.y = hump(u) * (1.5 + s.h * 0.18); A.tumble = -u * Math.PI * 2 * (A.d.rarity === 'legend' ? 0 : 1); }, (u) => u);
      S.rate = 0.3; await wait(0.62); S.rate = 1; await fly; A.tumble = 0; const f = V(A.x + A.off.x, 0, A.z + A.off.z); sfx.thud(); if (!calm) fx.shake = 0.45; fx.ring(f, 4, 0xe8f4ff, 0.5); fx.burst(f, [0xffffff, 0xcfe4ff], 30, { v: 5, up: 0.8 });
      home(O, 0.3); await wait(0.22); await home(A, 0.3); bars(false); S.dim = 0;
    },
    // a helping move: once round, low
    async help(A, O, m) { const F = frame(A, O), s = dims(A), R = 3.2 + s.r * 1.6, a0 = Math.atan2(F.n.x + F.d.x, F.n.z + F.d.z); S.shot = { t: 0, D: 1.1, fov: 42, roll: 0, e: inOut, f: (u) => [V(A.x + Math.sin(a0 - u * 0.9) * R, 0.6 + s.h * 0.35, A.z + Math.cos(a0 - u * 0.9) * R), V(A.x, s.h * 0.5, A.z)] }; const D = A.do('help'); await wait(0.15); fx.help[m.help](chest(A)); await wait(D); },
    async nap(A, O) { const F = frame(A, O), s = dims(A); cut([F.at(A, 2.6 + s.r, 2.4 + s.r, 0.5), V(A.x, s.h * 0.45, A.z)], [F.at(A, 3.2 + s.r, 2.9 + s.r, 0.9), V(A.x, s.h * 0.3, A.z)], 1.3, { fov: 44, roll: 0.05 }); S.rate = 0.55; A.do('faint'); sfx.cry(A.id, 'nap'); await wait(1.5); S.rate = 1; },
    // somebody's moment: coming out of a globe, or winning
    hero(A, O, D = 1.2, wide = 1) { const F = frame(A, O), s = dims(A), q = (2.7 + s.f * 0.7 + s.h * 0.6) * wide; cut([F.at(A, q + 1, q * 0.75, 0.55), V(A.x, s.h * 0.5, A.z)], [F.at(A, q, q * 0.45, 0.45 + s.h * 0.12), V(A.x, s.h * 0.56, A.z)], D, { fov: 42, roll: 0.04, e: out }); },
    async win(A, O, title, sub) { bars(true); lines('radial', '#ffd25a'); api.hero(A, O, 1.6, 1.12); A.do('cheer'); banner(title, sub, '#f5a623', 0, 'mid'); sfx.fanfare(); arena.cheer(1.3); fx.confetti(chest(A), 90); await wait(0.9); A.do('cheer'); await wait(0.9); lines(null); hush(); bars(false); },
    async vs(a, b) { // [id, name line] each: two halves slam together
      const half = ([id, line], cls) => { const d = BY[id]; return `<div class="${cls}" style="--c:${CLANS[d.clan].color}">${icon(id, 'big')}<p><small>${line}</small><b>${d.name}</b></p></div>`; };
      const v = $('.lc-vs'); v.innerHTML = `${half(a, 'l')}${half(b, 'r')}<img src="/lofimon/logo.webp" alt="Lofimon"><strong>VS</strong>`; v.className = 'lc-vs on'; sfx.whoosh(); await wait(0.28); sfx.boom(0.08); if (!calm) fx.shake = 0.4; await wait(1.35); v.className = 'lc-vs on off'; sfx.whoosh(); setTimeout(() => { if (v.classList.contains('off')) { v.className = 'lc-vs'; v.innerHTML = ''; } }, 320);
    },
    release() { S.shot = null; S.rate = 1; S.dim = 0; S.trail = null; fx.hold = null; lines(null); bars(false); hush(); },
    reset() { tweens.length = 0; S.hold = 0; S.dimNow = 0; arena.dim(0); $('.lc-vs').className = 'lc-vs'; $('.lc-vs').innerHTML = ''; api.release(); },
    // true while it has the camera. dt: real time; the scene's own time is dt * rate
    update(dt, t) {
      if (S.hold > 0) S.hold -= dt; const q = dt * api.rate; for (const w of [...tweens]) { w.t += q; const u = Math.min(1, w.t / w.D); w.f(w.e(u)); if (u >= 1) { tweens.splice(tweens.indexOf(w), 1); w.res(); } }
      if (Math.abs(S.dimNow - S.dim) > 0.002) { S.dimNow += (S.dim - S.dimNow) * Math.min(1, dt * 9); arena.dim(S.dimNow); }
      if (S.trail) { const { a, hues } = S.trail, c = chest(a), s = dims(a); for (let i = 0; i < 3; i++) fx.add({ p: V(c.x + rnd(-0.5, 0.5) * s.r, c.y + rnd(-0.4, 0.5) * s.h, c.z + rnd(-0.5, 0.5) * s.r), life: rnd(0.25, 0.5), size: rnd(0.12, 0.26), c: new THREE.Color(hues[i % hues.length]).multiplyScalar(1.3) }); }
      if (S.lines) { const L = S.lines; L.t -= dt; if (L.t <= 0) { L.t = 0.045; g.clearRect(0, 0, 480, 270); for (let i = 0; i < (L.kind === 'side' ? 26 : 54); i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,0.78)' : L.color; g.beginPath(); if (L.kind === 'side') { const y = rnd(0, 1) < 0.5 ? rnd(0, 80) : rnd(190, 270), x = rnd(-100, 400), w = rnd(80, 260), h = rnd(0.6, 2.4); g.moveTo(x, y); g.lineTo(x + w, y - h); g.lineTo(x + w, y + h); } else { const a = rnd(0, 6.283), w = rnd(0.006, 0.022), r = rnd(0.74, 1.05); g.moveTo(240 + Math.cos(a) * 240 * r, 135 + Math.sin(a) * 135 * r); g.lineTo(240 + Math.cos(a - w) * 420, 135 + Math.sin(a - w) * 300); g.lineTo(240 + Math.cos(a + w) * 420, 135 + Math.sin(a + w) * 300); } g.fill(); } } }
      const h = S.shot; if (!h) return false; h.t += dt; const u = h.e(Math.min(1, h.t / h.D)), get = (x) => (typeof x === 'function' ? x() : x); let p, l; if (h.f) [p, l] = h.f(u); else { p = get(h.from[0]).clone().lerp(get(h.to[0]), u); l = get(h.from[1]).clone().lerp(get(h.to[1]), u); }
      const k = fx.shake * 0.17; p.x += Math.sin(t * 61) * k; p.y = Math.max(0.25, p.y + Math.cos(t * 53) * k); camera.position.copy(p); camera.up.copy(UP); camera.lookAt(l); if (h.roll) camera.rotateZ(h.roll); camera.fov = h.fov; return true;
    },
  };
  return api;
}
