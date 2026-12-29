// What an attack looks like: every clan has its own weather. All of it is one pool of little glowing blocks, a few
// ice crystals that grow out of the ground, rings and lightning; nothing is loaded.
import * as THREE from 'three';
import * as sfx from '../fun/audio.js';

const N = 900, G = 9, LIGHTS = [0x3df5a8, 0x48e0ff, 0x7a8cff, 0xc66bff, 0xff7ad0].map((h) => new THREE.Color(h));
export const TINT = { frost: [0x8fdcff, 0xe8fbff, 0x4fb4ff], tide: [0x2f8fe0, 0x7fe4ff, 0xffffff], stone: [0x7f92ba, 0x55688f, 0xdfe9f7], storm: [0xffd23c, 0xfff6c0, 0xb8a6ff], aurora: [0x3df5a8, 0xc66bff, 0xff7ad0] };
const col = (h, k = 1) => new THREE.Color(h).multiplyScalar(k), rnd = (a, b) => a + Math.random() * (b - a);

export function createFx(scene, wait) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N); mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, new THREE.Color()); scene.add(mesh);
  const live = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), W = new THREE.Vector3();
  // one block: p, v, g (gravity), life, size, long (stretched along its way), grow
  const add = (o) => { if (live.length < N) live.push({ g: 0, life: 1, size: 0.12, long: 1, drag: 0, spin: Math.random() * 6, ...o, age: 0, p: o.p.clone(), v: o.v ? o.v.clone() : new THREE.Vector3() }); };
  const crystals = [...Array(14)].map(() => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 6).translate(0, 1.2, 0), new THREE.MeshStandardMaterial({ color: 0x9fdcff, emissive: 0x3f9fe8, emissiveIntensity: 0.6, roughness: 0.25, flatShading: true })); m.visible = false; m.castShadow = true; scene.add(m); return { m, t: 9, dur: 1 }; });
  const rings = [...Array(8)].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return { m, t: 9, dur: 1, to: 4 }; });
  const bolts = [...Array(6)].map(() => { const g = new THREE.Group(); for (let i = 0; i < 9; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.35, 0.8) }))); g.visible = false; scene.add(g); return { g, t: 9 }; });
  const glare = new THREE.PointLight(0xffffff, 0, 30, 1.4); scene.add(glare); let glow = 0, shake = 0, hold = null;
  const ring = (p, to, h, dur = 0.55, y = 0.08) => { const r = rings.find((q) => q.t >= q.dur) || rings[0]; Object.assign(r, { t: 0, dur, to }); r.m.position.set(p.x, y, p.z); r.m.material.color.copy(col(h, 1.4)); r.m.visible = true; };
  const crystal = (x, z, s, dur = 1.5) => { const c = crystals.find((q) => q.t >= q.dur) || crystals[0]; Object.assign(c, { t: 0, dur, s }); c.m.position.set(x, 0, z); c.m.rotation.set(rnd(-0.35, 0.35), Math.random() * 6, rnd(-0.35, 0.35)); c.m.visible = true; };
  const bolt = (p, h = 13) => { const b = bolts.find((q) => q.t > 0.26) || bolts[0]; b.t = 0; b.g.visible = true; let x = p.x + rnd(-2.5, 2.5), z = p.z + rnd(-1, 1), y = h; b.g.children.forEach((m, i) => { const u = (i + 1) / 9, nx = p.x + (x - p.x) * 0.55 + (u < 1 ? rnd(-0.9, 0.9) : 0), nz = p.z + (z - p.z) * 0.5, ny = h * (1 - u); const e = i === 8 ? [p.x, 0, p.z] : [nx, ny, nz]; W.set(e[0] - x, e[1] - y, e[2] - z); const L = W.length(); m.position.set((x + e[0]) / 2, (y + e[1]) / 2, (z + e[2]) / 2); m.quaternion.setFromUnitVectors(U, W.normalize()); const w = 0.26 - u * 0.1; m.scale.set(w, L * 1.06, w); [x, y, z] = e; }); flash(p, 0xfff0b0, 60); };
  const flash = (p, h, k = 30) => { glare.position.set(p.x, Math.max(1.5, p.y), p.z); glare.color.set(h); glow = Math.max(glow, k * 0.4); };
  const burst = (p, hues, n = 30, { v = 5, g = G, size = 0.16, life = 0.9, up = 0.5, k = 1.2 } = {}) => { for (let i = 0; i < n; i++) { W.set(rnd(-1, 1), rnd(-1, 1) + up, rnd(-1, 1)).normalize().multiplyScalar(rnd(0.35, 1) * v); add({ p, v: W, g, size: size * rnd(0.5, 1.3), life: life * rnd(0.6, 1.2), c: col(hues[i % hues.length], k), drag: 1 }); } };
  const chunk = (n, f) => { for (let i = 0; i < n; i++) f(i, i / Math.max(1, n - 1)); };
  // little sounds for each
  const S_ = { frost: () => { for (const [i, f] of [1568, 2093, 2637].entries()) sfx.tone(f, { dur: 0.16, type: 'triangle', vol: 0.06, delay: i * 0.05 }); }, tide: () => { sfx.whoosh(); sfx.tone(300, { dur: 0.4, vol: 0.12, slide: 2 }); }, stone: () => { sfx.boom(); }, storm: () => { sfx.tone(1900, { dur: 0.09, type: 'sawtooth', vol: 0.07, slide: 0.2 }); sfx.boom(0.04); }, aurora: () => { for (const [i, f] of [659, 988, 1319, 1760].entries()) sfx.tone(f, { dur: 0.3, vol: 0.06, delay: i * 0.06 }); } };

  const A = new THREE.Vector3(), B = new THREE.Vector3();
  // resolves when it lands
  const attack = {
    async frost(a, b, big) {
      const n = big ? 14 : 5; sfx.whoosh();
      for (let i = 0; i < n; i++) { A.copy(a).add(W.set(rnd(-0.8, 0.8), rnd(-0.3, 1.1), rnd(-0.6, 0.6))); B.copy(b).add(W.set(rnd(-0.6, 0.6), rnd(-0.4, 0.6), rnd(-0.6, 0.6))); add({ p: A, v: B.sub(A).multiplyScalar(1 / 0.34), life: 0.36, size: 0.2, long: 5, c: col(TINT.frost[i % 3], 1.5) }); if (i % 3 === 2) await wait(0.05); }
      await wait(0.3); S_.frost(); if (big) { chunk(11, (i) => { const an = i * 0.571 + 0.2, r = i < 3 ? 0.4 : rnd(1, 1.9); crystal(b.x + Math.cos(an) * r, b.z + Math.sin(an) * r, i < 3 ? 1.15 : rnd(0.6, 0.95)); }); ring(b, 5, 0x9fe8ff); shake = 0.5; }
      burst(b, TINT.frost, big ? 70 : 26, { v: big ? 7 : 4.5 });
    },
    async tide(a, b, big) {
      sfx.whoosh(); const n = big ? 26 : 14, D = 0.5;
      for (let i = 0; i < n; i++) { const w = i / n * 9; chunk(big ? 4 : 2, (k) => { const an = w + (k * Math.PI * 2) / (big ? 4 : 2), r = big ? 0.9 : 0.4; A.copy(a).add(W.set(Math.cos(an) * r, Math.sin(an) * r, 0)); B.copy(b).add(W.set(Math.cos(an + 2) * r * 0.6, Math.sin(an + 2) * r * 0.6, 0)); add({ p: A, v: B.sub(A).multiplyScalar(1 / D).add(W.set(0, 1.4, 0)), g: 5.6, life: D, size: rnd(0.16, 0.3), c: col(TINT.tide[(i + k) % 3], 1.15) }); }); await wait(0.022); }
      await wait(0.28); S_.tide(); chunk(big ? 60 : 26, (i, u) => { const an = u * 6.28; add({ p: B.set(b.x + Math.cos(an) * 0.6, 0.2, b.z + Math.sin(an) * 0.6), v: W.set(Math.cos(an) * rnd(1, 3), rnd(3, big ? 10 : 6), Math.sin(an) * rnd(1, 3)), g: 13, life: 1.1, size: rnd(0.14, 0.32), c: col(TINT.tide[i % 3], 1.15) }); }); ring(b, big ? 5.5 : 3, 0x7fe4ff); if (big) shake = 0.35;
    },
    async stone(a, b, big) {
      const n = big ? 7 : 3; sfx.tone(90, { dur: 0.4, vol: 0.16, slide: 1.6 });
      chunk(n, (i) => { A.set(b.x + rnd(-1.2, 1.2), 9 + i * 0.7, b.z + rnd(-1.2, 1.2)); add({ p: A, v: W.set(0, -14, 0), g: 12, life: 0.5 + i * 0.035, size: big ? rnd(0.7, 1.25) : rnd(0.4, 0.65), c: col(TINT.stone[i % 3], 0.8), rock: true }); });
      await wait(0.46); S_.stone(); ring(b, big ? 6 : 3, 0xdfe9f7); shake = big ? 0.8 : 0.35; burst(b.clone().setY(0.3), TINT.stone, big ? 60 : 24, { v: big ? 8 : 5, size: 0.24, k: 0.85, up: 0.9 }); if (big) { await wait(0.12); ring(b, 8, 0xa9bce4, 0.7); }
    },
    async storm(a, b, big) {
      chunk(12, () => add({ p: A.copy(a).add(W.set(rnd(-1.2, 1.2), rnd(-1, 1.2), rnd(-1, 1))), v: W.set(0, rnd(1, 4), 0), life: 0.35, size: 0.1, long: 3, c: col(0xfff6c0, 1.8) })); await wait(0.2);
      for (let i = 0; i < (big ? 4 : 1); i++) { bolt(i && i < 3 ? B.copy(b).add(W.set(rnd(-1.5, 1.5), 0, rnd(-1.2, 1.2))) : b); S_.storm(); burst(b, TINT.storm, big ? 22 : 24, { v: 7, g: 4, size: 0.12, life: 0.5, k: 1.7 }); ring(b, big ? 5 : 3, 0xffe07a, 0.35); shake = big ? 0.55 : 0.25; if (big && i < 3) await wait(0.13); }
    },
    async aurora(a, b, big) {
      const L = big ? 5 : 2, n = 22, D = 0.42; sfx.tone(520, { dur: 0.7, vol: 0.09, slide: 2.4 });
      for (let i = 0; i < n; i++) { chunk(L, (k) => { const off = (k - (L - 1) / 2) * 0.42; A.copy(a).add(W.set(Math.sin(i * 0.5 + k) * 0.5, off + Math.cos(i * 0.5) * 0.35, 0)); B.copy(b).add(W.set(Math.sin(i * 0.5 + k) * 0.7, off * 0.8, 0)); add({ p: A, v: B.sub(A).multiplyScalar(1 / D), life: D, size: 0.2, long: 3.4, c: LIGHTS[(k + (L === 2 ? i >> 3 : 0)) % 5].clone().multiplyScalar(1.35) }); }); if (i % 2) await wait(0.018); }
      await wait(0.24); S_.aurora(); burst(b, [0x3df5a8, 0x48e0ff, 0xc66bff, 0xff7ad0], big ? 80 : 30, { v: big ? 7 : 4.5, g: 1.5, life: 1.2, k: 1.35 }); ring(b, big ? 5.5 : 3, 0xc66bff); if (big) { ring(b, 4, 0x3df5a8, 0.8, 1.6); shake = 0.3; } flash(b, 0xd8a0ff, 26);
    },
  };
  const help = {
    mend: (p) => { chunk(26, () => add({ p: A.copy(p).add(W.set(rnd(-1.2, 1.2), rnd(-0.9, 0.4), rnd(-1.2, 1.2))), v: W.set(0, rnd(1, 2.6), 0), life: rnd(0.7, 1.3), size: 0.15, c: col([0xffb0c8, 0x8affc0, 0xffffff][(Math.random() * 3) | 0], 1.3) })); [523, 659, 784, 1047].forEach((f, i) => sfx.tone(f, { dur: 0.2, vol: 0.08, delay: i * 0.07 })); },
    guard: (p) => { for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; add({ p: A.set(p.x + Math.cos(a) * 1.7, 0.2 + (i % 4) * 0.75, p.z + Math.sin(a) * 1.7), v: W.set(-Math.sin(a) * 1.6, 0.25, Math.cos(a) * 1.6), life: 0.95, size: 0.27, c: col(TINT.frost[i % 3], 1.15) }); } ring(p, 2.6, 0x9fe8ff, 0.8); sfx.tone(392, { dur: 0.35, type: 'triangle', vol: 0.12 }); sfx.tone(587, { dur: 0.35, type: 'triangle', vol: 0.08, delay: 0.06 }); },
    howl: (p) => { ring(p, 4, 0xff8a5a, 0.7, 0.9); ring(p, 5.5, 0xffc83a, 0.9, 1.5); burst(p, [0xff8a5a, 0xffc83a], 24, { g: -2, v: 3 }); sfx.tone(220, { dur: 0.7, type: 'sawtooth', vol: 0.08, slide: 1.9 }); },
    chill: (p) => { chunk(30, () => add({ p: A.copy(p).add(W.set(rnd(-1.3, 1.3), rnd(0.8, 2), rnd(-1.3, 1.3))), v: W.set(0, -rnd(1, 2.4), 0), life: rnd(0.6, 1.1), size: 0.14, c: col(0x8fb8ff, 1.1) })); sfx.tone(700, { dur: 0.6, vol: 0.09, slide: 0.35 }); },
    rush: (p) => { for (let i = 0; i < 36; i++) { const a = (i / 36) * 12.6; add({ p: A.set(p.x + Math.cos(a) * 1.4, i * 0.075, p.z + Math.sin(a) * 1.4), v: W.set(-Math.sin(a) * 4, 1.4, Math.cos(a) * 4), life: 0.6, size: 0.11, long: 3, c: col(0xe8fbff, 1.3) }); } sfx.whoosh(); sfx.tone(600, { dur: 0.3, vol: 0.07, slide: 2 }); },
  };
  return {
    attack, help, burst, ring, flash, bolt, add, confetti(p, n = 120) { for (let i = 0; i < n; i++) add({ p: A.copy(p).add(W.set(rnd(-1, 1), 0, rnd(-1, 1))), v: W.set(rnd(-5, 5), rnd(5, 11), rnd(-5, 5)), g: 7, drag: 1.2, life: rnd(1.6, 3), size: 0.15, c: new THREE.Color().setHSL(Math.random(), 0.9, 0.62) }); },
    get hold() { return hold; }, set hold(v) { hold = v; }, get shake() { return shake; }, set shake(v) { shake = v; },
    update(dt, t) {
      let n = 0; for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.age += dt; if (o.age >= o.life) { live.splice(i, 1); continue; } o.v.y -= o.g * dt; if (o.drag) o.v.multiplyScalar(Math.max(0, 1 - o.drag * dt)); o.p.addScaledVector(o.v, dt); if (o.p.y < 0.06 && !o.rock) { o.p.y = 0.06; o.v.y *= -0.25; } const u = o.age / o.life, s = o.size * (u > 0.7 ? (1 - u) / 0.3 : Math.min(1, u * 12 + 0.3)); if (o.long > 1 && o.v.lengthSq() > 0.1) Q.setFromUnitVectors(U, P.copy(o.v).normalize()); else Q.setFromEuler(E.set(o.spin + t * 3, o.spin * 2 + t * 2, 0)); mesh.setMatrixAt(n, M.compose(o.p, Q, S.set(s, s * o.long, s))); mesh.setColorAt(n++, o.c); }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
      for (const c of crystals) if (c.t < c.dur) { c.t += dt; const u = c.t / c.dur, k = u < 0.12 ? u / 0.12 : u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1; c.m.scale.set(c.s, c.s * Math.max(0.01, k), c.s); if (c.t >= c.dur) c.m.visible = false; }
      for (const r of rings) if (r.t < r.dur) { r.t += dt; const u = Math.min(1, r.t / r.dur), k = 0.4 + (r.to - 0.4) * (1 - (1 - u) ** 2); r.m.scale.set(k, 1, k); r.m.material.opacity = 1 - u; if (r.t >= r.dur) r.m.visible = false; }
      for (const b of bolts) if (b.g.visible) { b.t += dt; b.g.visible = b.t < 0.24 && !(b.t > 0.08 && b.t < 0.12); if (b.t >= 0.24) b.t = 9; else if (!b.g.visible) b.g.visible = true; }
      glow = Math.max(0, glow - dt * glow * 7); if (hold) { hold.a.chest(glare.position); glare.position.y += 1.2; glare.position.x += 1.6; glare.position.z += 1.6; glare.color.set(hold.color); } glare.intensity = hold ? hold.k : glow; shake = Math.max(0, shake - dt * 2.4);
    },
  };
}
