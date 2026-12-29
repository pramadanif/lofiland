// The Frost Colosseum, cut in ice: one bay of the wall (the arena repeats it all the way round, as Rome's does its
// eighty), the great gate, and the snow globe that catches Lofimon.
//   node tools/lofimon-arena.mjs -> public/models/lofimon/colosseum.glbz
// The bay follows the Colosseum: three storeys of arches between half columns, plain, scrolled and leafy as they go
// up, a walled attic with small windows, and the masts that carried the awning.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { VoxelGrid, meshGrid, noise3, rand3, writeGLB } from './voxel.mjs';
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255], mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const C = Object.fromEntries(Object.entries({ snow: 0xffffff, pale: 0xdcecfb, ice: 0xb4d3f2, mid: 0x8db6e4, deep: 0x5f8dcb, dark: 0x3a5fa4, night: 0x24407c, gold: 0xffc84a, goldD: 0xd9962a }).map(([k, v]) => [k, hex(v)]));
export const V = 0.2, BAY = 27; // metres to a voxel, voxels to a bay
const H = [0, 30, 58, 85, 108]; // where each storey begins

class Block { constructor() { this.g = new VoxelGrid(); this.lit = new VoxelGrid(); }
  put(x0, x1, y0, y1, z0, z1, f, g = this.g) { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) { const c = typeof f === 'function' ? f(x, y, z) : f; if (c) g.set(x, y, z, c); } }
  clear(x0, x1, y0, y1, z0, z1, f = () => true) { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) if (f(x, y, z)) this.g.delete(x, y, z); }
}
const stone = (x, y, z, s = 0) => { const row = Math.floor(y / 4), off = (row % 2) * 4, bx = Math.floor((x + off + 80) / 9), v = rand3(bx, row, s, 3); return y % 4 === 0 || (x + off + 80) % 9 === 0 ? C.mid : v > 0.8 ? C.pale : v > 0.3 ? mix(C.ice, C.pale, 0.55) : C.ice; };
const inArch = (x, y, cx, y0, r, h) => { const dx = x + 0.5 - cx; return Math.abs(dx) < r && y >= y0 && (y < y0 + h || Math.hypot(dx, y + 0.5 - y0 - h) < r); };
const icicles = (b, x0, x1, y, z, seed, step = 2) => { for (let x = x0; x < x1; x += step) { const L = Math.floor(rand3(x, y, seed, 8) * 6) - 1; for (let k = 0; k < L; k++) b.g.set(x, y - 1 - k, z, k > L - 2 ? C.snow : C.pale); } };
const flake = (x, y, r) => { // a six-pointed snowflake on a wall
  for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3 + Math.PI / 2, u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a); if (Math.abs(v) < 0.8 && Math.abs(u) < r) return true; const q = Math.abs(u) - r * 0.55; if (Math.abs(Math.abs(v) - Math.max(0, q)) < 0.75 && q > 0 && q < r * 0.32) return true; } return false; };

export function buildBay() {
  const b = new Block(), W = BAY, cx = W / 2;
  b.put(0, W, 0, H[4], 0, 9, (x, y, z) => stone(x, y, z));
  for (let s = 0; s < 3; s++) {
    const y0 = H[s], y1 = H[s + 1], r = 8, h = [15, 12, 11][s];
    b.clear(0, W, y0 + (s ? 3 : 0), y1, 0, 9, (x, y) => inArch(x, y, cx, y0 + (s ? 3 : 0), r, h));
    // the arch's rim and keystone
    b.put(0, W, y0, y1, 9, 10, (x, y) => { const d = Math.hypot(x + 0.5 - cx, Math.max(0, y + 0.5 - (y0 + (s ? 3 : 0)) - h)); return y >= y0 + (s ? 3 : 0) && d >= r && d < r + 2 ? (Math.floor(Math.atan2(y - y0 - h, x - cx) * 5) & 1 ? C.snow : C.pale) : null; });
    b.put(12, 15, y0 + (s ? 3 : 0) + h + r - 1, y0 + (s ? 3 : 0) + h + r + 3, 9, 11, C.gold);
    // a balustrade in the upper arches
    if (s) { b.put(5, 22, y0 + 3, y0 + 7, 6, 8, (x, y) => (y === y0 + 6 || x % 2 ? C.pale : null)); b.put(5, 22, y0 + 7, y0 + 8, 6, 8, C.snow); }
    // half columns at the bay's edges (each bay carries half of the pair it shares)
    for (const [a, e] of [[0, 3], [W - 3, W]]) {
      b.put(a, e, y0 + 2, y1 - 4, 9, 12, (x, y, z) => { const o = a ? W - 1 - x : x; return o + (z - 9) < 4 ? (z === 11 || o === 2 ? C.pale : C.snow) : null; });
      b.put(a, a ? e : e + 1, y0, y0 + 2, 9, 13, C.mid); b.put(a, a ? e : e + 1, y1 - 5, y1 - 3, 9, 13, s === 0 ? C.pale : C.gold);
      if (s === 2) b.put(a, e, y1 - 8, y1 - 5, 9, 13, (x, y) => ((x + y) & 1 ? C.gold : C.goldD));
    }
    // the ledge over each storey, with snow on it and icicles under it
    b.put(0, W, y1 - 3, y1 - 1, 7, 13, (x, y) => (y === y1 - 3 ? C.mid : C.pale)); b.put(0, W, y1 - 1, y1 + 1, 7, 14, (x, y, z) => (y === y1 - 1 || noise3(x * 0.3, s, z * 0.3, 2) > -0.35 ? C.snow : null)); icicles(b, 1, W, y1 - 3, 12, s);
    // lantern light deep in the arch
    b.put(5, 22, y0 + (s ? 3 : 0), y0 + (s ? 3 : 0) + h + r, 1, 2, (x, y) => (inArch(x, y, cx, y0 + (s ? 3 : 0), r, h) ? mix(hex(0xffb45a), hex(0x3a5fd0), Math.min(1, Math.max(0, (y - y0 - 6) / 20) * 0.9)) : null), b.lit);
    b.put(5, 22, y0 + (s ? 3 : 0), y0 + (s ? 3 : 0) + h + r, 0, 1, (x, y) => (inArch(x, y, cx, y0 + (s ? 3 : 0), r, h) ? stone(x, y, 0, 4) : null)); // (its back, towards the seats)
  }
  // the attic: a window, a shield, corbels and a mast
  b.clear(10, 17, H[3] + 6, H[3] + 13, 0, 9); b.put(10, 17, H[3] + 6, H[3] + 13, 2, 3, hex(0xffb45a), b.lit); b.put(9, 18, H[3] + 13, H[3] + 15, 9, 10, C.snow); b.put(9, 18, H[3] + 4, H[3] + 6, 9, 11, C.snow);
  b.put(0, W, H[4] - 3, H[4], 0, 13, (x, y) => (y === H[4] - 3 ? C.mid : C.pale)); b.put(0, W, H[4], H[4] + 2, 0, 14, (x, y, z) => (y === H[4] || noise3(x * 0.25, 5, z * 0.3, 2) > -0.2 ? C.snow : null)); icicles(b, 0, W, H[4] - 3, 12, 9, 1);
  for (const x of [3, 21]) b.put(x, x + 3, H[4] - 9, H[4] - 3, 9, 12, C.gold);
  b.put(W / 2 - 1.5 | 0, (W / 2 - 1.5 | 0) + 3, H[4] - 8, H[4] + 26, 10, 13, (x, y) => (y % 9 < 2 ? C.gold : C.dark));
  b.put(6, 21, H[4] + 8, H[4] + 24, 13, 14, (x, y) => (y > H[4] + 9 + Math.abs(x - 13) * 0.8 ? (flake(x - 13, y - H[4] - 17, 5) ? C.snow : hex(0x2f6fe0)) : null)); b.put(12, 15, H[4] + 26, H[4] + 29, 10, 13, C.gold);
  return b;
}
export const GATE_W = 81;
export function buildPortal() {
  const b = new Block(), W = GATE_W, cx = W / 2, R = 17, h = 34, T = 98;
  b.put(0, W, 0, T, 0, 16, (x, y, z) => stone(x, y, z, 7));
  b.clear(0, W, 0, T, 0, 20, (x, y) => inArch(x, y, cx, 0, R, h));
  b.put(0, W, 0, T, 16, 19, (x, y) => { const d = Math.hypot(x + 0.5 - cx, Math.max(0, y + 0.5 - h)); return d >= R && d < R + 4 ? (d > R + 3 ? C.gold : Math.floor(y < h ? y / 5 : Math.atan2(y - h, x - cx) * 5) & 1 ? C.snow : C.ice) : null; });
  // the five clans' stones along the arch, and the snowflake at its top
  [[0.42, 0x5cc8ff], [0.95, 0x2f8fe0], [Math.PI / 2, 0xffffff], [Math.PI - 0.95, 0xf5b32a], [Math.PI - 0.42, 0xe069d8]].forEach(([a, c], i) => { const x = Math.round(cx + Math.cos(a) * (R + 2)), y = Math.round(h + Math.sin(a) * (R + 2)), r = i === 2 ? 5 : 3; b.put(x - r, x + r + 1, y - r, y + r + 1, 18, 22, (p, q, z) => { const d = Math.abs(p - x) + Math.abs(q - y); return d <= r ? (d === r ? C.gold : null) : null; }); b.put(x - r, x + r + 1, y - r, y + r + 1, 18, 23 - 1, (p, q) => (Math.abs(p - x) + Math.abs(q - y) < r ? hex(c) : null), b.lit); });
  // two pairs of great columns
  for (const x0 of [2, 14, W - 11, W - 23]) {
    b.put(x0 - 1, x0 + 10, 0, 6, 16, 27, C.mid); b.put(x0, x0 + 9, 6, 60, 17, 26, (x, y, z) => { const d = Math.hypot(x - x0 - 4, z - 21); return d < 4.4 ? ((Math.round(Math.atan2(z - 21, x - x0 - 4) * 4) & 1) ? C.pale : C.snow) : null; });
    b.put(x0 - 1, x0 + 10, 56, 60, 16, 27, (x, y) => ((x + y) & 1 ? C.gold : C.goldD)); b.put(x0 - 1, x0 + 10, 60, 63, 16, 27, C.pale);
  }
  b.put(0, W, 63, 67, 14, 28, (x, y) => (y === 63 ? C.mid : C.pale)); b.put(0, W, 67, 69, 14, 29, (x, y, z) => (y === 67 || noise3(x * 0.2, 1, z * 0.3, 2) > -0.3 ? C.snow : null)); icicles(b, 0, W, 63, 27, 3, 1);
  // the name's place (the game letters it), framed in gold
  b.put(8, W - 8, 71, 91, 16, 18, (x, y) => (x < 10 || x > W - 11 || y < 73 || y > 88 ? C.gold : C.night));
  b.put(0, W, 94, 97, 12, 24, (x, y) => (y === 94 ? C.mid : C.pale)); b.put(0, W, 97, 99, 0, 25, (x, y, z) => (y === 97 || noise3(x * 0.2, 9, z * 0.3, 2) > -0.3 ? C.snow : null)); icicles(b, 0, W, 94, 23, 4, 1);
  // steps up to the globe's stand, and crystals either side
  for (let k = 0; k < 4; k++) b.put(20 + k * 4, W - 20 - k * 4, 99 + k * 3, 102 + k * 3, 1, 22 - k * 2, (x, y) => (y === 101 + k * 3 ? C.snow : C.ice));
  for (const [x, z, y, r, t] of [[7, 10, 98, 5, 34], [15, 8, 98, 4, 22], [2, 6, 98, 3, 18]]) for (const s of [0, 1]) { const X = s ? W - 1 - x : x; b.put(X - r, X + r + 1, y, y + t, z - r, z + r + 1, (p, q, w) => { const u = (q - y) / t, rr = r * (u < 0.5 ? 1 : (1 - u) * 2); return Math.max(Math.abs(p - X), Math.abs(w - z)) + Math.min(Math.abs(p - X), Math.abs(w - z)) * 0.4 <= rr ? mix(hex(0x4fb4ff), [255, 255, 255], Math.round(rand3(p >> 1, q >> 2, w >> 1, 3) * 3) / 4) : null; }, b.lit); }
  return b;
}
// the snow globe: a gold-rimmed foot, a glass lid, and a little winter inside. 0.025 m to a voxel, closed 0.55 m across
export function buildGlobe() {
  const R = 11, base = new Block(), lid = new Block(), G = C.gold;
  const D = (x, y, z) => Math.hypot(x + 0.5, y + 0.5, z + 0.5);
  base.put(-13, 13, -14, 3, -13, 13, (x, y, z) => { const d = D(x, y, z), q = Math.hypot(x + 0.5, z + 0.5); if (y < -10) return q < 8 - (y + 14 < 1 ? 0 : 0.8) ? (y === -14 ? C.goldD : G) : null; if (y >= -2 && y < 1 && q < 12.4 && q > 8) return y === -2 ? C.goldD : G; if (y < -2 && d < R) { const a = Math.atan2(x + 0.5, z + 0.5); return Math.abs(((a / Math.PI) * 6 + 12) % 1 - 0.5) < 0.12 ? [255, 255, 255] : [214, 214, 214]; } if (y < 1 && q < 9) return C.snow; return null; });
  base.put(-3, 4, 1, 9, -3, 4, (x, y, z) => { const r = [3.4, 2.4, 3, 2, 2.4, 1.4, 1, 0.6][y - 1]; return Math.hypot(x, z) <= r ? (y % 2 ? hex(0x2f9a6c) : hex(0xeafff4)) : null; });
  base.put(-3, 4, -4, 3, 11, 14, (x, y, z) => { const d = Math.hypot(x, y + 0.5); return d < 3.3 ? (d > 2.2 ? G : null) : null; }); base.put(-2, 3, -3, 2, 11, 14, [255, 255, 255], base.lit);
  lid.put(-12, 12, 1, 12, -12, 12, (x, y, z) => { const d = D(x, y, z); if (d >= R || d < R - 1.2) return null; const hi = Math.hypot(x + 5, y - 7, z - 6) < 3.2 || Math.hypot(x + 7.4, y - 3, z - 7) < 1.6; return hi ? [255, 255, 255] : rand3(x, y, z, 6) > 0.95 ? [255, 255, 255] : hex(0xbfe6ff); });
  return { base, lid };
}
const out = [], shade = [0.92, 0.92, 1, 0.62, 1, 0.84], add = (name, b, scale, o = {}) => { if (b.g.size) out.push({ name, mesh: meshGrid(b.g, { scale, cavity: 3, cavityStrength: 0.5, greedy: true, faceShade: shade, occluders: b.lit.size ? b.lit : null, ...o }), material: { roughness: 0.7 } }); if (b.lit.size) out.push({ name: `${name}Lit`, mesh: meshGrid(b.lit, { scale, ao: false, greedy: true, occluders: b.g }), material: { unlit: true } }); };
add('Bay', buildBay(), V, { skipFace: (x, y, z, n) => n[1] < 0 && y === 0 }); add('Portal', buildPortal(), V, { skipFace: (x, y, z, n) => n[1] < 0 && y === 0 });
const globe = buildGlobe(); add('GlobeBase', globe.base, 0.025); add('GlobeLid', globe.lid, 0.025);
const z = gzipSync(writeGLB(out), { level: 9 }); fs.writeFileSync(new URL('../public/models/lofimon/colosseum.glbz', import.meta.url), z);
console.log(out.map((o) => `${o.name} ${o.mesh.indices.length / 3}`).join(', '), `tris, ${(z.length / 1024) | 0} KB`);
