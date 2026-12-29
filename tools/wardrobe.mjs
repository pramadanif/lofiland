// The Mystic Wardrobe's house on the festival boulevard: a wardrobe as big as a house. Violet wood and gold on golden
// yeti paws, twisted columns, a frieze for its name, a crowned yeti's face in the pediment and, inside, two rails of
// costumes either side of a door of light. The doors and the golden coat hanger on top are models of their own, so the
// game can swing and turn them (src/game/fun/wardrobehouse.js).
//   node tools/build.mjs wardrobe -> public/models/wardrobe.glb
import { VoxelGrid, noise3, rand3 } from './voxel.mjs';

export const WARD_VOXEL = 0.1;
export const DOOR = { w: 26, h: 50, t: 3, x: 26, y: 14 }; // voxels: each leaf, its hinge's distance from the middle, its foot
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, t))));
const C = Object.fromEntries(Object.entries({
  wood: 0x5b2a92, woodD: 0x43206f, woodL: 0x7a3fbd, gold: 0xffc53d, goldD: 0xd18f1f, goldL: 0xffe38a, snow: 0xffffff, snowD: 0xdfe9f7,
  marble: 0xe9e0f6, marbleD: 0xc7b6e2, ice: 0xbfe6ff, iceL: 0xf2fbff, velvet: 0xb14fd6, velvetD: 0x8f38b4, fur: 0xf7f9ff, pad: 0x8f6ae6, ink: 0x1a1030,
}).map(([k, v]) => [k, hex(v)]));

const grain = (x, y, z) => { const n = noise3(x * 0.12, y * 0.03, z * 0.12, 4) + rand3(x, 0, z, 9) * 0.35; return n > 0.45 ? C.woodL : n < -0.2 ? C.woodD : C.wood; };
const fill = (g, x0, x1, y0, y1, z0, z1, f) => { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) { const c = typeof f === 'function' ? f(x, y, z) : f; if (c) g.set(x, y, z, c); } };
const ball = (g, cx, cy, cz, rx, ry, rz, f) => fill(g, Math.floor(cx - rx), Math.ceil(cx + rx) + 1, Math.floor(cy - ry), Math.ceil(cy + ry) + 1, Math.floor(cz - rz), Math.ceil(cz + rz) + 1,
  (x, y, z) => (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1 ? (typeof f === 'function' ? f(x, y, z) : f) : null));
// everything is drawn on x >= 0 and x < 0 alike: mirror(x) of voxel x is -1 - x
const both = (fn) => { fn(1, (x) => x); fn(-1, (x) => -1 - x); };
const flake = (x, y, r) => { // a six-pointed snowflake
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3 + Math.PI / 2, u = Math.abs(x * Math.cos(a) + y * Math.sin(a)), v = Math.abs(-x * Math.sin(a) + y * Math.cos(a));
    if (u < r && (v < 0.75 || Math.abs(u - r * 0.62 - v) < 0.8 && v < r * 0.36)) return true;
  }
  return false;
};

export function buildWardrobe() {
  const g = new VoxelGrid(), lit = new VoxelGrid();
  // two marble steps, a violet runner up the middle
  fill(g, -44, 44, 0, 2, -38, 14, (x, y, z) => (Math.abs(x + 0.5) < 12 && z > 0 ? C.velvet : (x + 88) % 11 === 0 || z % 9 === 0 ? C.marbleD : C.marble));
  fill(g, -36, 36, 2, 4, -37, 8, (x, y, z) => (Math.abs(x + 0.5) < 12 && z > 0 ? C.velvet : (x + 83) % 11 === 0 ? C.marbleD : C.marble));
  // the yeti paws it stands on: round, gold, with claws
  both((s, m) => { for (const z of [-1, -31]) {
    ball(g, m(26), 7, z, 7, 5, 6, (x, y) => (y > 9 ? C.goldL : C.gold));
    for (const dx of [-4, 0, 4]) { ball(g, m(26 + dx), 5.5, z + 6, 2, 2.2, 2, C.goldL); fill(g, m(26 + dx), m(26 + dx) + 1, 4, 6, z + 8, z + 10, C.snow); }
  } });
  // the carcass
  fill(g, -31, 31, 10, 14, -36, 0, (x, y, z) => (y === 13 ? C.goldD : grain(x, y, z)));
  fill(g, -31, 31, 64, 70, -36, 0, grain);
  fill(g, -31, 31, 14, 64, -36, -33, grain);
  both((s, m) => fill(g, 0, 5, 14, 64, -36, 0, (i, y, z) => { g.set(m(26 + i), y, z, i === 0 ? C.velvetD : grain(26 + i, y, z)); return null; }));
  // its sides: two framed panels each, a glowing round window over a gold snowflake
  both((s, m) => {
    const X = m(31);
    fill(g, 0, 1, 14, 68, -34, -2, (_, y, z) => { const e = y < 17 || y > 64 || z < -31 || z > -6 || (y > 37 && y < 41); g.set(X, y, z, e ? (y === 14 || y === 67 || z === -34 || z === -3 ? C.goldD : C.gold) : C.woodD); return null; });
    fill(g, 0, 1, 14, 68, -34, -2, (_, y, z) => { const d = Math.hypot(y - 52.5, z + 18.5); if (d < 8) lit.set(X, y, z, mix(hex(0xffe9b0), hex(0xff9ad8), d / 9)); if (d < 9.5 && (d >= 7 || Math.abs(y - 52.5) < 1 || Math.abs(z + 18.5) < 1)) { lit.delete(X, y, z); g.set(m(32), y, z, C.gold); g.set(X, y, z, C.gold); } else if (d < 8) g.delete(X, y, z); if (flake(z + 18.5, y - 27, 8)) g.set(m(32), y, z, C.goldL); return null; });
  });
  // twisted columns at the front corners, on their bases and under their capitals
  both((s, m) => {
    const cx = 28.5;
    for (let y = 16; y < 62; y++) for (let x = 25; x < 33; x++) for (let z = 0; z < 7; z++) {
      const dx = x - cx, dz = z - 2.5, d = Math.hypot(dx, dz); if (d > 3.3) continue;
      const tw = Math.sin(Math.atan2(dz, dx * s) * 2 + y * 0.42); if (d > 2.7 && tw < -0.25) continue;
      g.set(m(x), y, z, tw > 0.2 ? C.gold : tw > -0.25 ? C.goldD : C.wood);
    }
    fill(g, 0, 9, 10, 16, 0, 7, (i, y, z) => { g.set(m(24 + i), y, z, y === 15 || y === 10 ? C.gold : C.marble); return null; });
    fill(g, 0, 9, 62, 66, 0, 7, (i, y, z) => { g.set(m(24 + i), y, z, y > 63 ? C.goldL : C.gold); return null; });
  });
  // a gold lip round the opening
  fill(g, -26, 26, 62, 64, -2, 1, C.gold); fill(g, -26, 26, 12, 14, -1, 2, C.gold);

  // the frieze: a deep violet field in a gold frame (its name hangs here), then the cornice with its teeth
  fill(g, -34, 34, 66, 84, -36, 6, (x, y, z) => (y < 68 || y > 81 ? C.gold : z === 5 ? (x < -32 || x > 31 ? C.gold : C.ink) : grain(x, y, z)));
  for (let x = -35; x < 35; x++) if ((x + 70) % 4 < 2) fill(g, x, x + 1, 84, 86, -36, 8, C.goldD);
  fill(g, -37, 37, 86, 89, -37, 10, (x, y) => (y === 87 ? C.gold : C.goldL));

  // the pediment: a great curve of wood edged in gold, and scrolls at either end
  const top = (x) => 89 + 20 * Math.sqrt(Math.max(0, 1 - ((x + 0.5) / 31) ** 2)) ** 1.15 + (Math.abs(x + 0.5) < 9 ? 3 : 0);
  for (let x = -31; x < 31; x++) { const T = Math.round(top(x)); fill(g, x, x + 1, 89, T, -30, 4, grain); fill(g, x, x + 1, Math.max(89, T - 3), T, -31, 6, (_, y) => (y === T - 1 ? C.goldL : C.gold)); }
  both((s, m) => {
    for (let y = 86; y < 102; y++) for (let i = 0; i < 16; i++) for (let z = 2; z < 9; z++) { // a curl
      const dx = i - 8, dy = y - 95, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2); if (r > 7.4) continue;
      const k = ((r / 3.4 + a) % 1 + 1) % 1; if (r > 5.6 || k < 0.55) g.set(m(25 + i - 2), y, z, k < 0.2 ? C.goldL : C.gold);
    }
  });
  // the yeti in the pediment, crowned: fur, violet face, sleepy eyes, a smile
  for (let x = -10; x < 10; x++) for (let y = 88; y < 107; y++) {
    const dx = x + 0.5, dy = y - 97; if ((dx / 10) ** 2 + (dy / 9.5) ** 2 > 1) continue;
    fill(g, x, x + 1, y, y + 1, 4, 10 - Math.floor((dx * dx + dy * dy) / 40), rand3(x, y, 1) > 0.75 ? C.snowD : C.fur);
    if ((dx / 7) ** 2 + ((dy + 0.5) / 6) ** 2 < 1) fill(g, x, x + 1, y, y + 1, 9, 11, C.pad);
  }
  both((s, m) => { fill(g, 0, 4, 98, 101, 11, 12, (i, y) => { g.set(m(2 + i), y, 11, y === 100 ? C.ink : i < 3 ? C.ink : C.snow); return null; }); g.set(m(3), 98, 11, C.snow); fill(g, 0, 3, 93, 94, 11, 12, (i, y) => { g.set(m(i), y, 11, C.ink); return null; }); g.set(m(3), 94, 11, C.ink); ball(g, m(10), 98, 5, 2.4, 3.4, 2, C.fur); });
  fill(g, -9, 9, 106, 109, 3, 11, (x, y) => (y === 106 ? C.goldD : C.gold));
  for (const [cx, h] of [[-8, 3], [-4, 5], [0, 8], [3, 5], [7, 3]]) for (let k = 0; k < h; k++) fill(g, cx - (k < h - 2 ? 1 : 0), cx + 1 + (k < h - 2 ? 1 : 0), 109 + k, 110 + k, 5, 9, k > h - 2 ? C.goldL : C.gold);
  fill(lit, -2, 2, 106, 110, 11, 12, (x, y) => ((x === -2 || x === 1) && (y === 106 || y === 109) ? null : hex(0x8fe8ff)));

  // crystals on the corners of the cornice
  both((s, m) => { for (let y = 0; y < 14; y++) { const r = y < 3 ? 1.5 + y : (14 - y) * 0.34; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.abs(x) + Math.abs(z) <= r) lit.set(m(33) + x, 91 + y, -14 + z, mix(hex(0xb06aff), hex(0xf4d8ff), (x + z + 4) / 9 + y * 0.02)); } ball(g, m(33), 90, -14, 4, 2, 4, C.gold); });

  // snow: thick on the pediment's back, the cornice and the steps, with icicles along the cornice
  for (let x = -37; x < 37; x++) for (let z = -37; z < 10; z++) {
    const inPed = x >= -31 && x < 31 && z >= -31 && z < 6, y = inPed ? Math.round(top(x)) : 89, n = noise3(x * 0.13, 1, z * 0.13, 6), front = inPed ? z > -4 : z > 5;
    if (front && n < 0.25) continue;
    const h = 1 + (n > -0.15 ? 1 : 0) + (n > 0.3 ? 1 : 0);
    for (let k = 0; k < h; k++) if (!g.has(x, y + k, z)) g.set(x, y + k, z, k === 0 && h > 1 ? C.snowD : C.snow);
  }
  for (let x = -36; x < 37; x += 2) { const L = Math.floor(rand3(x, 3, 1, 8) * 7) - 2; for (let k = 0; k < L; k++) g.set(x, 85 - k, 9, k > L - 2 ? C.iceL : C.ice); }
  for (let x = -44; x < 44; x++) for (let z = -38; z < 14; z++) if ((Math.abs(x + 0.5) > 36 || z > 8) && Math.abs(x + 0.5) > 13 && noise3(x * 0.12, 0, z * 0.12, 11) > 0.12) g.set(x, 2, z, C.snow);

  // ---------------------------------------------------- inside
  // the back wall is light: violet at the edges, pink and gold round the door in the middle, with stars in it
  fill(lit, -26, 26, 14, 64, -33, -32, (x, y) => {
    const dx = (x + 0.5) / 26, dy = (y - 36) / 28, d = Math.hypot(dx * 1.1, dy), sw = Math.sin(Math.atan2(dy, dx) * 3 + d * 9) * 0.09;
    if (rand3(x, y, 5, 2) > 0.985) return hex(0xffffff);
    const t = d + sw; return t < 0.28 ? mix(hex(0xfffbe0), hex(0xffd0f0), t / 0.28) : t < 0.6 ? mix(hex(0xffb0ec), hex(0xa85cf0), (t - 0.28) / 0.32) : mix(hex(0x9048e0), hex(0x3a1c86), (t - 0.6) / 0.6);
  });
  both((s, m) => { // the door's own arch in gold
    for (let y = 14; y < 56; y++) for (let x = 0; x < 13; x++) { const d = y < 44 ? x : Math.hypot(x, y - 44); if (d >= 8.5 && d < 11) fill(g, m(x), m(x) + 1, y, y + 1, -32, -29, d < 9.6 ? C.goldL : C.gold); }
  });
  fill(g, -26, 26, 14, 15, -33, 0, (x, y, z) => (Math.abs(x + 0.5) < 8 ? C.velvet : (Math.floor((x + 40) / 5) + Math.floor((z + 40) / 5)) & 1 ? C.woodL : C.woodD));
  // a rail each side, eight costumes on it: shoulders, sleeves, a hem, and what makes each one a Mystic Yeti's
  const COATS = [ // [body, trim, pattern]
    [0x3a78e0, 0x8fc4ff, 'hood'], [0xff5aa8, 0x2ad0c0, 'stripe'], [0xf4f4f8, 0xf2b632, 'gold'], [0xff7a1a, 0xffc08a, 'zip'],
    [0x15151c, 0xe02a3c, 'cloud'], [0x2a8a5a, 0x15151a, 'check'], [0xf0b90b, 0xfff0a0, 'zip'], [0x4da2ff, 0xffffff, 'stripe'],
  ].map(([a, b, p]) => [hex(a), hex(b), p]);
  both((s, m) => fill(g, 9, 26, 57, 58, -17, -16, (x, y, z) => { g.set(m(x), y, z, C.goldL); return null; }));
  COATS.forEach(([a, b, p], i) => {
    const left = i < 4, k = i % 4, cx = (left ? -1 : 1) * (12 + k * 3.6), len = 24 + (i % 3) * 3, z0 = -16 + (k % 2 ? 1 : -1);
    fill(g, Math.round(cx), Math.round(cx) + 1, 54, 58, z0, z0 + 1, C.goldL); // the hook
    for (let y = 0; y < len; y++) { // seen three quarters on: broad in z, a little in x
      const w = y < 3 ? 4 + y * 1.6 : 8 + (y > len - 9 ? (y - len + 9) * 0.25 : 0), Y = 53 - y;
      for (let z = -Math.floor(w); z <= Math.floor(w); z++) for (let x = 0; x < 3; x++) {
        const sl = Math.abs(z) > 6 && y > 17 ? null : 1; if (!sl) continue;
        const pat = p === 'stripe' ? y % 8 < 3 : p === 'check' ? ((y >> 1) + (z >> 1)) & 1 : p === 'cloud' ? rand3(z >> 1, y >> 1, i, 3) > 0.86 : p === 'zip' ? Math.abs(z) < 1 || y === 10 : p === 'gold' ? y < 2 || Math.abs(z) === 2 || y > len - 3 : y < 4 || y === 14;
        g.set(Math.round(cx) + x - 1, Y, z0 + z, pat ? b : a);
      }
    }
  });
  // a shelf over the rail with hats on it, and boots and hat boxes on the floor
  both((s, m) => fill(g, 9, 26, 59, 60, -27, -6, (x, y, z) => { g.set(m(x), y, z, z === -7 ? C.gold : C.woodL); return null; }));
  const box = (x0, w, y0, h, z0, d, a, b) => fill(g, x0, x0 + w, y0, y0 + h, z0, z0 + d, (x, y, z) => (y === y0 + h - 1 || x === x0 + (w >> 1) ? b : a));
  box(-24, 7, 15, 6, -9, 7, hex(0xff8fc8), hex(0xffffff)); box(-23, 5, 21, 4, -8, 5, hex(0x5fd0ff), C.goldL); box(17, 8, 15, 7, -10, 8, hex(0x46c2b4), C.goldL); box(-15, 3, 15, 5, -6, 5, hex(0x2a2e38), hex(0xffffff)); box(12, 3, 15, 5, -6, 5, hex(0xe0283a), hex(0xffffff));
  return { body: g, lit };
}

// a door leaf, hinged at x = 0 and reaching to x = w; outside (+z): an arched mirror in gold; inside: quilted velvet
// (a yeti's portrait hangs on it in the game). flip: the right-hand leaf, reaching to -w
export function buildDoor(flip) {
  const g = new VoxelGrid(), { w, h, t } = DOOR, set = (x, y, z, c) => g.set(flip ? -1 - x : x, y, z, c);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const ex = Math.min(x, w - 1 - x), ey = Math.min(y, h - 1 - y), e = Math.min(ex, ey);
    set(x, y, 1, grain(x, y, 0));
    // outside
    const cx = x - w / 2 + 0.5, d = y < 32 ? Math.abs(cx) : Math.hypot(cx, y - 32), arch = y > 7 && d < 9.5;
    set(x, y, 2, e < 2 ? (e ? C.goldL : C.gold) : arch ? (d > 7.8 || y < 10 ? C.gold : ((x + y) % 19 < 3 || (x + y) % 19 === 5 ? C.iceL : mix(hex(0x8fc8f4), hex(0xc8b0ff), y / 42))) : grain(x, y, 2));
    if (arch && d > 8.4) set(x, y, 3, C.goldL);
    // inside
    const q = ((x + y) % 8 === 0 || (x - y + 80) % 8 === 0);
    set(x, y, 0, e < 2 ? C.gold : q ? ((x + y) % 8 === 0 && (x - y + 80) % 8 === 0 ? C.goldL : C.velvetD) : C.velvet);
  }
  for (let y = 20; y < 27; y++) for (let z = 3; z < 5; z++) set(w - 3, y, z, C.goldL); // the handle
  return g;
}

// the golden coat hanger over it all, turning: a hook, two arms, a bar, and a star in the middle; its foot is y = 0
export function buildHanger() {
  const g = new VoxelGrid();
  const dot = (x, y, c, r = 1.5) => { for (let i = Math.floor(x - r); i <= x + r; i++) for (let j = Math.floor(y - r); j <= y + r; j++) for (let z = -1; z < 1; z++) if (Math.hypot(i - x, j - y) <= r) g.set(i, j, z, c); };
  for (let x = -20; x <= 20; x += 0.5) { dot(x, 4, C.gold, 1.2); dot(x, 4 + 9 * (1 - Math.abs(x) / 20) ** 0.9, C.goldL); }
  for (const s of [-1, 1]) dot(s * 20, 4, C.goldL, 2);
  for (let y = 12; y < 17; y += 0.5) dot(0, y, C.gold);
  for (let a = -90; a < 170; a += 5) dot(Math.cos((a * Math.PI) / 180) * 4, 20.5 + Math.sin((a * Math.PI) / 180) * 4, C.goldL);
  return g;
}
