// A Lofimon in the flesh: its model comes in parts (tools/lofimon.mjs) that turn about their own joints, so it can
// breathe, walk, flap, roar and fall over without a skeleton. Each has a little weather of its own: snow that
// circles it and frost on the ground in its clan's colour.
import * as THREE from 'three';
import bodies from './bodies.json';
import { BY, CLANS } from './dex.js';

const loads = new Map();
export async function unpack(ctx, path) {
  const res = await fetch(`/models/${path}`); if (!res.ok) throw new Error(`${path}: ${res.status}`);
  let buf = await res.arrayBuffer();
  if (new Uint8Array(buf, 0, 2)[0] === 0x1f) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return ctx.parseGLB(buf);
}
export function load(ctx, id) { // each body once, however many are standing about
  if (!loads.has(id)) loads.set(id, unpack(ctx, `lofimon/${id}.glbz`).then((g) => { const m = {}; for (const o of g.scene.children) m[o.name] = o; return m; }).catch((e) => { loads.delete(id); throw e; }));
  return loads.get(id);
}
export const sizeOf = (id) => { const b = bodies[id]; return { h: b.hi[1], w: Math.max(b.hi[0], -b.lo[0]), len: b.hi[2] - b.lo[2], r: Math.min(2.4, Math.max(b.hi[0], b.hi[2], -b.lo[2]) * 0.62), front: b.hi[2] }; };

// ---------------------------------------------------------------- the weather about it: snow and frost
const FLAKES = 34, fg = new THREE.BufferGeometry(); { const a = new Float32Array(FLAKES * 3); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < a.length; i++) a[i] = r(); fg.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
const flakeMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uR: { value: 1 }, uH: { value: 2 }, uA: { value: 1 }, uPx: { value: 1 }, uC: { value: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.55) } },
  vertexShader: `uniform float uT, uR, uH, uPx; varying float vA; void main() { float a = position.x * 6.283 + uT * (0.35 + position.z * 0.5), y = fract(position.y - uT * 0.09 * (0.6 + position.z)); float r = uR * (0.75 + 0.5 * position.z);
    vec4 m = modelViewMatrix * vec4(cos(a) * r, y * uH, sin(a) * r, 1.0); vA = smoothstep(0.0, 0.15, y) * smoothstep(1.0, 0.8, y); gl_Position = projectionMatrix * m; gl_PointSize = (0.05 + 0.06 * position.x) * uPx / -m.z; }`,
  fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vA; void main() { vec2 p = abs(gl_PointCoord - 0.5); if (max(p.x, p.y) > 0.5 || (p.x > 0.18 && p.y > 0.18)) discard; gl_FragColor = vec4(uC * 1.25, vA * uA); }' });
let frostTex = null; const frost = () => { // rays of frost on the ground
  if (frostTex) return frostTex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const u = x - 15.5, v = y - 15.5, r = Math.hypot(u, v) / 16, a = Math.atan2(v, u), k = 0.62 + 0.3 * Math.abs(Math.cos(a * 3)) ** 3; if (r > k) continue; const n = (Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1; g.fillStyle = `rgba(255,255,255,${(0.85 * (1 - r / k) + (Math.abs(n) > 0.75 ? 0.22 : 0)).toFixed(2)})`; g.fillRect(x * 4, y * 4, 4, 4); }
  frostTex = new THREE.CanvasTexture(c); frostTex.magFilter = THREE.NearestFilter; return frostTex;
};
const ground = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

const ease = (t) => t * t * (3 - 2 * t), hump = (t) => Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
export const ACTS = { cast: 0.75, charge: 1.25, lunge: 0.62, hit: 0.45, faint: 1.1, cheer: 1.4, enter: 0.55, gulp: 0.5, help: 0.8, look: 1.2 };

export class Actor {
  constructor(ctx, scene, id, parts, { aura = true } = {}) {
    this.id = id; this.d = BY[id]; this.size = sizeOf(id); this.scene = scene; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.in = new THREE.Group(); this.root.add(this.in); this.p = {};
    this.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, emissive: 0xffffff, emissiveIntensity: 0 }); this.lit = new THREE.MeshBasicMaterial({ vertexColors: true });
    const B = bodies[id].parts;
    for (const [n, b] of Object.entries(B)) { const g = new THREE.Group(), up = b.in ? B[b.in].p : [0, 0, 0]; g.rotation.order = 'YXZ'; g.position.set(b.p[0] - up[0], b.p[1] - up[1], b.p[2] - up[2]); this.p[n] = g; (b.in ? this.p[b.in] : this.in).add(g); for (const k of [n, `${n}_lit`]) { const src = parts[k]; if (!src) continue; const m = src.clone(true); m.position.set(-b.p[0], -b.p[1], -b.p[2]); m.traverse((o) => { if (o.isMesh) { o.material = k === n ? this.solid : this.lit; o.castShadow = true; o.receiveShadow = k === n; } }); g.add(m); } }
    this.base = Object.fromEntries(Object.entries(this.p).map(([k, g]) => [k, g.position.clone()]));
    this.x = this.z = this.y = this.yaw = 0; this.off = new THREE.Vector3(); this.tumble = this.lean = 0; this.speed = 0; this.phase = id.length * 1.7; this.ph = (this.d.n * 2.3) % 6; this.act = null; this.at = 0; this.scale = 1; this.flash = 0; this.dir = 1; this.gone = false; this.frozen = false;
    const col = CLANS[this.d.clan].color;
    if (aura) { this.snow = new THREE.Points(fg, flakeMat(col)); this.snow.frustumCulled = false; this.snow.material.uniforms.uR.value = this.size.r * 1.15; this.snow.material.uniforms.uH.value = this.size.h * 1.15; this.root.add(this.snow);
      this.frost = new THREE.Mesh(ground, new THREE.MeshBasicMaterial({ map: frost(), color: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.3), transparent: true, depthWrite: false, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 })); this.frost.scale.setScalar(this.size.r * 3); this.frost.position.y = 0.03 + (this.d.n % 7) * 0.002; this.root.add(this.frost); }
    scene.add(this.root);
  }
  put(x, z, yaw = this.yaw) { this.x = x; this.z = z; this.yaw = yaw; return this; }
  do(act, dir) { this.act = act; this.at = 0; if (dir !== undefined) this.reach = dir; if (act === 'enter') this.gone = false; return ACTS[act]; }
  // where its chest and its mouth are, in the world
  chest(v = new THREE.Vector3()) { return v.set(this.x, (this.float ? 0.4 : 0) + this.size.h * 0.45 * this.scale, this.z).add(this.off); }
  mouth(v = new THREE.Vector3()) { const f = this.size.front * 0.8 * this.scale; return v.set(this.x + Math.sin(this.yaw) * f, this.size.h * 0.62 * this.scale, this.z + Math.cos(this.yaw) * f).add(this.off); }
  update(t, dt, px = 900) {
    const P = this.p, T = t + this.ph, g = this.d.gait, v = this.speed, fly = g === 'fly', swim = g === 'swim', hop = g === 'hop'; this.float = fly || swim;
    if (!this.frozen) this.phase += dt * (3 + v * (hop ? 5.5 : 7)) * (v > 0.02 ? 1 : 0);
    let ox = 0, oy = this.float ? 0.35 + Math.sin(T * 1.7) * 0.14 : 0, oz = 0, rx = 0, ry = 0, rz = 0, hx = Math.sin(T * 1.7) * 0.04, hy = Math.sin(T * 0.6) * 0.14 * (1 - Math.min(1, v)), wing = fly ? Math.sin(T * (6 + v * 3)) * 0.34 : Math.sin(T * 1.5) * 0.06 + 0.04, tail = Math.sin(T * 1.9) * 0.16, tailX = Math.sin(T * 1.3) * 0.04, arms = Math.sin(T * 1.5) * 0.05, s = 1, sy = 1 + Math.sin(T * 2.3) * 0.014, leg = Math.sin(this.phase) * 0.55 * Math.min(1, v);
    if (hop && v > 0.02) { const j = Math.abs(Math.sin(this.phase)); oy += j * 0.5; sy *= 0.93 + j * 0.1; leg = -j * 0.6; }
    if (v > 0.02 && !hop && !this.float) { oy += Math.abs(Math.sin(this.phase)) * 0.06; rz += Math.sin(this.phase) * 0.025; } if (swim) rx += Math.sin(T * 1.4) * 0.05;
    if (this.act) {
      const D = ACTS[this.act]; this.at += dt; const u = Math.min(1, this.at / D), h = hump(u);
      if (this.act === 'cast') { const a = u < 0.4 ? ease(u / 0.4) : 1 - ease((u - 0.4) / 0.6), k = u < 0.4 ? -a : ease(1 - Math.min(1, (u - 0.4) * 6)) * -1 + 0; rx += u < 0.4 ? -0.24 * a : 0.16 * hump((u - 0.4) / 0.6); hx += u < 0.4 ? -0.3 * a : 0.3 * hump((u - 0.4) / 0.6); wing += a * 0.5; arms -= a * 0.9; oz += k * 0.25; tailX -= a * 0.3; }
      else if (this.act === 'charge') { const a = ease(Math.min(1, u * 3)) * (u > 0.88 ? 1 - (u - 0.88) / 0.12 : 1); rx -= 0.13 * a; hx -= 0.22 * a; sy *= 1 - 0.07 * a; wing += a * 0.75; arms -= a * 1.0; tailX -= a * 0.35; ox += Math.sin(T * 55) * 0.022 * a; this.flash = Math.max(this.flash, u * 0.1); }
      else if (this.act === 'lunge') { const q = u < 0.25 ? -ease(u / 0.25) * 0.5 : u < 0.55 ? -0.5 + ease((u - 0.25) / 0.3) * (this.reach + 0.5) : this.reach * (1 - ease((u - 0.55) / 0.45)); oz += q; oy += hump((u - 0.2) / 0.5) * 0.7; rx += u < 0.25 ? -0.12 : 0.22 * h; wing += h * 0.4; arms -= h; }
      else if (this.act === 'hit') { oz -= h * 0.6; rx -= h * 0.22; ox += Math.sin(u * 40) * 0.09 * (1 - u); hx -= h * 0.2; }
      else if (this.act === 'faint') { const a = ease(Math.min(1, u * 1.6)); rz += a * 1.25; oy -= this.float ? a * 0.3 : 0; oy += a * this.size.w * 0.3; s *= u > 0.62 ? 1 - ease((u - 0.62) / 0.38) : 1; }
      else if (this.act === 'cheer') { oy += Math.abs(Math.sin(u * Math.PI * 3)) * 0.55; hx -= 0.2 * h; wing += h * 0.5; arms -= h * 1.3; ry += Math.sin(u * Math.PI * 2) * 0.25; }
      else if (this.act === 'enter') { s *= u < 0.7 ? ease(u / 0.7) * 1.12 : 1.12 - 0.12 * ease((u - 0.7) / 0.3); this.flash = Math.max(this.flash, 1 - u); }
      else if (this.act === 'gulp') { s *= 1 - ease(u); this.flash = Math.max(this.flash, u); }
      else if (this.act === 'help') { sy *= 1 + h * 0.07; ry += Math.sin(u * Math.PI * 4) * 0.08; hx -= h * 0.25; wing += h * 0.35; }
      else if (this.act === 'look') { hx -= h * 0.25; hy += Math.sin(u * 6.3) * 0.5; }
      if (u >= 1) { if (this.act === 'faint' || this.act === 'gulp') this.gone = true; this.act = null; }
    }
    if (this.frozen) { hx = hy = tail = leg = 0; wing = 0.1; sy = 1; }
    this.flash = Math.max(0, this.flash - dt * 3.2); this.solid.emissiveIntensity = this.flash * 0.9; const L = 1.06 + this.flash * 1.2; if (this.frozen) { this.solid.color.setRGB(0.55, 0.85, 1.25); this.lit.color.setRGB(0.6, 0.9, 1.3); } else { this.solid.color.setRGB(1, 1, 1); this.lit.color.setRGB(L, L, L); }
    this.root.visible = !this.gone; if (this.gone) return;
    if (this.lean) rx += this.lean; if (this.tumble) { const c = this.size.h * this.scale * 0.5; oy += c * (1 - Math.cos(this.tumble)); oz -= c * Math.sin(this.tumble); rx += this.tumble; }
    this.root.position.set(this.x + this.off.x, this.y + this.off.y, this.z + this.off.z); if (this.frost) this.frost.position.y = 0.03 + (this.d.n % 7) * 0.002 - this.off.y; this.root.rotation.y = this.yaw; this.in.position.set(ox, oy, oz); this.in.rotation.set(rx, ry, rz); this.in.scale.set(s * this.scale / Math.sqrt(sy), s * sy * this.scale, s * this.scale / Math.sqrt(sy));
    const R = (n, x, y, z) => { if (P[n]) P[n].rotation.set(x, y, z); };
    R('head', hx, hy, 0); R('tail', tailX, tail, 0); R('wingL', 0, -wing * 0.3, wing); R('wingR', 0, wing * 0.3, -wing);
    R('legFL', leg, 0, 0); R('legFR', -leg, 0, 0); R('legBL', -leg, 0, 0); R('legBR', leg, 0, 0); R('legL', leg, 0, 0); R('legR', -leg, 0, 0);
    R('armL', arms - leg * 0.5, 0, 0); R('armR', arms + leg * 0.5, 0, 0); R('finL', 0, 0, Math.sin(T * 2.4) * 0.22); R('finR', 0, 0, -Math.sin(T * 2.4) * 0.22); R('earL', 0, Math.sin(T * 1.8) * 0.22, 0); R('earR', 0, -Math.sin(T * 1.8) * 0.22, 0);
    if (this.snow) { const u = this.snow.material.uniforms; u.uT.value = T; u.uPx.value = px; u.uA.value = s; this.frost.material.opacity = 0.8 * s; }
  }
  dispose() { this.scene.remove(this.root); this.solid.dispose(); this.lit.dispose(); this.snow?.material.dispose(); this.frost?.material.dispose(); }
}
export const spawn = async (ctx, scene, id, o) => new Actor(ctx, scene, id, await load(ctx, id), o);
