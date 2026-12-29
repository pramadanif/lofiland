// The Lofimon workshop: creatures are drawn as signed-distance shapes, cut
// into voxels, and kept in parts (body, head, wings, tail, legs) that the game
// turns about their own joints. Units are voxels; +y up, +z the way it looks,
// +x its left. Shapes made with `mx` are mirrored across x = 0.
import { VoxelGrid, noise3, rand3, meshGrid } from '../voxel.mjs';

const hyp = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// ---------------------------------------------------------------- shapes: { d(p), lo, hi }
const bb = (pts, r) => ({ lo: [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - r - 1), hi: [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + r + 1) });
const rotated = (d, c, rot) => { // rot = [x, y, z] in radians about c
  if (!rot) return d;
  const [ax, ay, az] = rot, cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
  return (p) => { let x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; [x, y] = [x * cz + y * sz, -x * sz + y * cz]; [x, z] = [x * cy - z * sy, x * sy + z * cy]; [y, z] = [y * cx + z * sx, -y * sx + z * cx]; return d([x + c[0], y + c[1], z + c[2]]); };
};
export function ell(c, r, rot, e = 2) {
  if (typeof r === 'number') r = [r, r, r];
  const m = Math.min(...r), d = (p) => { const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], k = e === 2 ? hyp(dx / r[0], dy / r[1], dz / r[2]) : (Math.abs(dx / r[0]) ** e + Math.abs(dy / r[1]) ** e + Math.abs(dz / r[2]) ** e) ** (1 / e); return k < 1e-6 ? -m : hyp(dx, dy, dz) * (1 - 1 / k); };
  return { d: rotated(d, c, rot), ...(rot ? bb([c], Math.max(...r) * 1.2) : { lo: c.map((v, i) => v - r[i] - 1), hi: c.map((v, i) => v + r[i] + 1) }) };
}
export const sup = (c, r, rot) => ell(c, r, rot, 4);
export function cap(a, b, ra, rb = ra) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  return { d: (p) => { const t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / L, 0, 1); return hyp(a[0] + ab[0] * t - p[0], a[1] + ab[1] * t - p[1], a[2] + ab[2] * t - p[2]) - (ra + (rb - ra) * t); }, ...bb([a, b], Math.max(ra, rb)) };
}
export const spike = (a, b, r) => cap(a, b, r, 0.35);
// a smooth tube through points; r may be a number, [from, to] or a function of t
export function tube(pts, r, k = 1) {
  const R = typeof r === 'function' ? r : Array.isArray(r) ? (t) => r[0] + (r[1] - r[0]) * t : () => r, at = (i) => pts[clamp(i, 0, pts.length - 1)], out = [], N = (pts.length - 1) * 6;
  const pos = (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)); };
  for (let n = 0; n < N; n++) out.push(cap(pos(n / N), pos((n + 1) / N), R(n / N), R((n + 1) / N)));
  return Object.assign(any(...out), { pos, R, k });
}
export function any(...s) { return { d: (p) => { let m = 1e9; for (const q of s) { const v = q.d(p); if (v < m) m = v; } return m; }, lo: [0, 1, 2].map((i) => Math.min(...s.map((q) => q.lo[i]))), hi: [0, 1, 2].map((i) => Math.max(...s.map((q) => q.hi[i]))) }; }
export const cut = (a, ...bs) => ({ ...a, d: (p) => Math.max(a.d(p), ...bs.map((b) => -b.d(p))) });
export const both = (a, b) => ({ ...a, d: (p) => Math.max(a.d(p), b.d(p)) });
// a thin sheet between three points: wing skin, fins, ears
export function sheet(a, b, c, th = 0.8) {
  const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ba = s(b, a), cb = s(c, b), ac = s(a, c), n = cr(ba, ac), nn = dot(n, n) || 1;
  return { d: (p) => {
    const pa = s(p, a), pb = s(p, b), pc = s(p, c), e = (v, q) => { const t = clamp(dot(v, q) / dot(v, v), 0, 1), w = [v[0] * t - q[0], v[1] * t - q[1], v[2] * t - q[2]]; return dot(w, w); };
    const inside = Math.sign(dot(cr(ba, n), pa)) + Math.sign(dot(cr(cb, n), pb)) + Math.sign(dot(cr(ac, n), pc));
    return Math.sqrt(Math.abs(inside) < 2 ? Math.min(e(ba, pa), e(cb, pb), e(ac, pc)) : dot(n, pa) ** 2 / nn) - th;
  }, ...bb([a, b, c], th) };
}
// an ice crystal: a six-sided needle with a pointed end
export function gem(a, b, r) {
  const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = hyp(...v), w = v.map((q) => q / L), u0 = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [u0[1] * w[2] - u0[2] * w[1], u0[2] * w[0] - u0[0] * w[2], u0[0] * w[1] - u0[1] * w[0]]; const l = hyp(...u); u = u.map((q) => q / l); const q = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  return { d: (p) => { const o = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], h = o[0] * w[0] + o[1] * w[1] + o[2] * w[2], x = Math.abs(o[0] * u[0] + o[1] * u[1] + o[2] * u[2]), y = Math.abs(o[0] * q[0] + o[1] * q[1] + o[2] * q[2]), t = h / L, R = r * (t < 0.55 ? 0.8 + t * 0.36 : Math.max(0, (1 - t) / 0.45)); return Math.max(Math.max(x, x * 0.5 + y * 0.866) - R, -h, h - L) * 0.9; }, ...bb([a, b], r) };
}
const mirror = (s) => ({ d: (p) => s.d([Math.abs(p[0]), p[1], p[2]]), lo: [Math.min(s.lo[0], -s.hi[0]), s.lo[1], s.lo[2]], hi: [Math.max(s.hi[0], -s.lo[0]), s.hi[1], s.hi[2]] });
const flip = (s) => ({ d: (p) => s.d([-p[0], p[1], p[2]]), lo: [-s.hi[0], s.lo[1], s.lo[2]], hi: [-s.lo[0], s.hi[1], s.hi[2]] });

// ---------------------------------------------------------------- colour
// ramp: four tones dark -> light, picked by how much a face looks up, a little broken up
export const fur = (tones, { snow = 0, belly = null, bellyY = -0.35, grain = 0.12 } = {}) => {
  const T = tones.map(hex), B = belly && hex(belly), S = hex(0xffffff), S2 = hex(0xe3f1ff);
  return (p, n) => {
    const j = noise3(p[0] * 0.23, p[1] * 0.23, p[2] * 0.23, 4) * grain + (rand3(...p.map(Math.round), 9) - 0.5) * 0.03;
    if (snow && n[1] > 1 - snow + j) return n[1] > 1 - snow + j + 0.12 ? S : S2;
    if (B && n[1] + j < bellyY) return B;
    return T[clamp(Math.floor((n[1] * 0.42 + n[2] * 0.12 + 0.5 + j) * T.length), 0, T.length - 1)];
  };
};
export const flat = (h) => { const c = hex(h); return () => c; };
// from one colour to the next along a line, in steps
export const fade = (a, b, from, to, steps = 6) => { const A = hex(a), B = hex(b), v = to.map((q, i) => q - from[i]), L = v.reduce((s, q) => s + q * q, 0); return (p) => { const t = clamp(p.reduce((s, q, i) => s + (q - from[i]) * v[i], 0) / L, 0, 1) + (rand3(...p.map(Math.round), 3) - 0.5) / steps * 0.8; return mix(A, B, clamp(Math.round(t * steps) / steps, 0, 1)); }; };
export const aurora = (cols, from, to, steps = 4) => { const C = cols.map(hex), v = to.map((q, i) => q - from[i]), L = v.reduce((s, q) => s + q * q, 0); return (p) => { const t = clamp(p.reduce((s, q, i) => s + (q - from[i]) * v[i], 0) / L, 0, 0.999) * (C.length - 1), i = Math.floor(t); return mix(C[i], C[i + 1], Math.round((t - i) * steps) / steps); }; };
export const ice = (a = 0x8fdcff, b = 0xe8fbff) => { const A = hex(a), B = hex(b); return (p) => mix(A, B, [0, 0.35, 0.7, 1][Math.floor(rand3(Math.floor((p[0] + p[1]) / 2.6), Math.floor((p[2] - p[1]) / 3.4), 1, 5) * 4)]); };

// ---------------------------------------------------------------- the maker
export class Mon {
  constructor(scale = 1) { this.scale = scale; this.parts = new Map(); }
  part(name, pivot = [0, 0, 0], parent = name === 'body' ? null : 'body') { if (!this.parts.has(name)) this.parts.set(name, { pivot, parent, ops: [] }); this.cur = this.parts.get(name); this.curName = name; return this; }
  // add(shape, colour, { k: how softly it melts into what is there, mx: mirror, lit: glows })
  add(s, col, o = {}) { this.cur.ops.push({ s: o.mx ? mirror(s) : s, col, k: o.k ?? 0, lit: o.lit }); return this; }
  // recolour what is already there
  paint(s, col, o = {}) { this.cur.ops.push({ s: o.mx ? mirror(s) : s, col, paint: true, lit: o.lit }); return this; }
  carve(s, o = {}) { this.cur.ops.push({ s: o.mx ? mirror(s) : s, carve: true }); return this; }
  // a pair of parts, `nameL` as drawn (x > 0) and `nameR` its mirror image
  pair(name, pivot, draw, parent = 'body') {
    this.part(`${name}L`, pivot, parent); draw(this); const L = this.cur;
    this.part(`${name}R`, [-pivot[0], pivot[1], pivot[2]], parent); this.cur.ops = L.ops.map((o) => ({ ...o, s: flip(o.s), col: o.col && ((p, n) => o.col([-p[0], p[1], p[2]], [-n[0], n[1], n[2]])) }));
    return this;
  }
  // big glossy eyes: dark, a coloured lower rim, two glints; (x, y, z) is the centre of the left one
  eyes(c, r, iris, { ry = r * 1.25, tilt = 0, out = 1.6, lid = null, dark = 0x141a30 } = {}) {
    const D = hex(dark), I = hex(iris), I2 = mix(I, [255, 255, 255], 0.45), W = [255, 255, 255];
    const col = (sx) => (p) => { const u = (p[0] - sx * c[0]) / r, v = (p[1] - c[1]) / ry; if (Math.hypot(u - 0.26, v - 0.42) < 0.36) return W; if (Math.hypot(u + 0.4, v + 0.42) < 0.19) return W; const e = Math.hypot(u, v + 0.05); return e > 0.62 && v < 0.15 ? (v < -0.45 ? I2 : I) : D; };
    for (const sx of [1, -1]) this.add(ell([sx * c[0], c[1], c[2]], [r, ry, out], [0, 0, -sx * tilt]), col(sx), { lit: 'eye' });
    if (lid !== null) this.add(cap([c[0] - r * 0.9, c[1] + ry * 0.75 - tilt * r * 1.6, c[2] + out * 0.6], [c[0] + r * 1.05, c[1] + ry * 0.95 + tilt * r * 1.6, c[2] - 0.4], 1.1, 0.9), lid, { mx: true });
    return this;
  }
  build() {
    const taken = new VoxelGrid(), out = [];
    for (const [name, P] of this.parts) {
      const solids = P.ops.filter((o) => !o.paint && !o.carve); if (!solids.length) continue;
      const lo = [0, 1, 2].map((i) => Math.floor(Math.min(...solids.map((o) => o.s.lo[i])))), hi = [0, 1, 2].map((i) => Math.ceil(Math.max(...solids.map((o) => o.s.hi[i]))));
      lo[1] = Math.max(lo[1], 0);
      const field = (p) => { let d = 1e9; for (const o of P.ops) { if (o.paint) continue; if (o.carve) { d = Math.max(d, -o.s.d(p)); continue; } const s = o.s; if (p[0] < s.lo[0] - 4 || p[0] > s.hi[0] + 4 || p[1] < s.lo[1] - 4 || p[1] > s.hi[1] + 4 || p[2] < s.lo[2] - 4 || p[2] > s.hi[2] + 4) continue; d = smin(d, s.d(p), o.k); } return d; };
      const solid = new VoxelGrid(), grids = { '': new VoxelGrid(), lit: new VoxelGrid() }, cells = [];
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const p = [x + 0.5, y + 0.5, z + 0.5]; if (field(p) < 0 && !taken.has(x, y, z)) { cells.push([x, y, z, p]); solid.set(x, y, z, 1); } }
      for (const [x, y, z, p] of cells) {
        const open = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => !solid.has(x + a, y + b, z + c));
        let col = [255, 255, 255], lit = false;
        if (open) {
          let best = 1e9, who = null; for (const o of P.ops) { if (o.carve) continue; const v = o.s.d(p); if (o.paint) { if (v < 0) { who = o; best = -1e9; } } else if (v <= Math.max(best, -0.2) && (v < best || v < 0)) { best = v; who = o; } }
          const e = 1.2, n = [field([p[0] + e, p[1], p[2]]) - field([p[0] - e, p[1], p[2]]), field([p[0], p[1] + e, p[2]]) - field([p[0], p[1] - e, p[2]]), field([p[0], p[1], p[2] + e]) - field([p[0], p[1], p[2] - e])], l = hyp(...n) || 1;
          col = who.col(p, n.map((q) => q / l)); lit = !!who.lit;
        }
        grids[lit ? 'lit' : ''].set(x, y, z, col); taken.set(x, y, z, 1);
      }
      out.push({ name, pivot: P.pivot, parent: P.parent, solid, grids });
    }
    const all = new VoxelGrid(); for (const o of out) for (const [x, y, z] of o.solid.entries()) all.set(x, y, z, 1);
    const meshes = [];
    for (const o of out) for (const [k, g] of Object.entries(o.grids)) {
      if (!g.size) continue;
      // faces against the part's own other half never show; other parts only cast shade
      const mesh = meshGrid(g, { scale: 0.04 * this.scale, cavity: k ? 0 : 3, cavityStrength: 0.42, ao: !k, greedy: true, occluders: o.solid, faceShade: k ? null : [0.9, 0.9, 1, 0.66, 0.96, 0.86] });
      meshes.push({ name: k ? `${o.name}_lit` : o.name, mesh, material: { roughness: 0.75, unlit: !!k } });
    }
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const [x, y, z] of all.entries()) { mn = [Math.min(mn[0], x), Math.min(mn[1], y), Math.min(mn[2], z)]; mx = [Math.max(mx[0], x + 1), Math.max(mx[1], y + 1), Math.max(mx[2], z + 1)]; }
    const s = 0.04 * this.scale, r = (v) => Math.round(v * 1000) / 1000;
    return { meshes, info: { parts: Object.fromEntries(out.map((o) => [o.name, { p: o.pivot.map((v) => r(v * s)), in: o.parent }])), lo: mn.map((v) => r(v * s)), hi: mx.map((v) => r(v * s)) }, voxels: all.size };
  }
}
