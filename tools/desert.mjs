// The Water Express's desert (src/game/fun/waterexpress.js), in Lofiland's
// voxels: Umerkot on the edge of the Thar, then a village with a borehole.
// Two grids, as the park has: the sand at the hills' 0.4 m (dunes rising away
// from the line, sandstone mesas at both ends with the line's tunnels cut
// through them), and everything standing on it at 12.5 cm: mud-brick houses
// with roof beams and rope beds, the Lofi x Tayaba solar water facility with
// its taps, clay pots, panels and tank, green H2O Wheels, khejri trees,
// shrubs and rocks, round huts under layered thatch, and the hand pump.
// Coordinates are the desert's own (the line runs along x at z 0, the ground
// at y 0); the photo boards, signs, rails and train are added in the game.
import { VoxelGrid, noise3, rand3 } from './voxel.mjs';

export const DESERT_SAND_VOXEL = 0.4;
export const DESERT_VOXEL = 0.125;

const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const jit = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const mod = (a, b) => ((a % b) + b) % b;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// the places kept level: the line, Umerkot's lanes, the gallery, the village
const LEVEL = [[-80, 80, -3.6, 3.6], [-66, -14, -17, -2], [-66, -14, 2, 15], [-14, 34, -9.5, -3.6], [36, 68, -15, 15]];
const MESA_X = 70.5; // the sandstone faces at both ends
const levelK = (x, z) => {
  let k = 1;
  for (const [x0, x1, z0, z1] of LEVEL) {
    const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
    k = Math.min(k, smooth(Math.hypot(dx, dz) / 3));
  }
  return k;
};
const sandHeight = (x, z) => {
  if (Math.abs(x) > MESA_X) return 9.5 + noise3(x * 0.2, 0, z * 0.2, 4) * 1.2 + (Math.abs(z) > 10 ? 1.5 : 0);
  const az = Math.abs(z), far = smooth((az - 5) / 16);
  const n = noise3(x * 0.04, 0, z * 0.055, 11) * 0.5 + 0.5, n2 = noise3(x * 0.12, 0, z * 0.12, 12) * 0.5 + 0.5;
  return Math.max(0, (far * (1.0 + n * 6.5) + n2 * 0.6 * smooth((az - 3.6) / 3)) * levelK(x, z));
};
const inTunnel = (x, y, z) => Math.abs(x) > MESA_X - 0.4 && Math.abs(z) < 2.2 && y < 4.4 + Math.sqrt(Math.max(0, 1 - (z / 2.2) ** 2)) * 0.8;

const SAND = [0xe6c48a, 0xdcb57a, 0xecd09c, 0xd6ad70].map(rgb);
const STONE = [0xc8845a, 0xb87048, 0xd89a68, 0xa8603c].map(rgb);

function buildSand() {
  const g = new VoxelGrid(), V = DESERT_SAND_VOXEL;
  const X = Math.round(77 / V), Z = Math.round(24 / V); // only as far out as the train's windows show
  const H = (i, k) => Math.round(sandHeight(i * V, k * V) / V);
  for (let i = -X; i <= X; i++)
    for (let k = -Z; k <= Z; k++) {
      const h = H(i, k);
      const low = Math.min(h, H(i + 1, k), H(i - 1, k), H(i, k + 1), H(i, k - 1)) - 1;
      const x = i * V, z = k * V, mesa = Math.abs(x) > MESA_X;
      for (let y = Math.min(low, h - 1); y < h || y === -1; y++) {
        if (mesa && inTunnel(x, y * V, z)) continue;
        let col;
        if (mesa) {
          // sandstone in bands, a sandy cap
          col = y >= h - 1 ? SAND[(i + k) & 1 ? 0 : 2] : STONE[Math.floor((y + noise3(i * 0.1, 0, k * 0.1, 5) * 2) / 3) & 3];
          col = jit(col, 0.94 + rand3(i, y, k, 2) * 0.1);
        } else {
          // ripples across the dunes, a little speckle
          const ripple = Math.floor((i * 0.9 + k * 0.35 + noise3(i * 0.08, 0, k * 0.08, 6) * 3) / 2) & 3;
          col = jit(SAND[ripple], 0.95 + rand3(i, y, k, 3) * 0.08 - (y < h - 1 ? 0.06 : 0));
        }
        g.set(i, y, k, col);
      }
      // the tunnels' dark insides
      if (mesa && Math.abs(z) < 2.3 && Math.abs(Math.abs(x) - 75) < V) for (let y = 0; y < 13; y++) g.set(i, y, k, [8, 8, 12]);
    }
  return g;
}

// ------------------------------------------------ the things on the sand, at 12.5 cm
function buildProps() {
  const g = new VoxelGrid(), P = 1 / DESERT_VOXEL;
  const M = (m) => Math.round(m * P);
  // fill a box (metres), colour by voxel
  const box = (x0, y0, z0, x1, y1, z1, col) => {
    for (let x = M(x0); x < M(x1); x++) for (let y = M(y0); y < M(y1); y++) for (let z = M(z0); z < M(z1); z++) g.set(x, y, z, typeof col === 'function' ? col(x, y, z) : col);
  };
  const cyl = (cx, y0, cz, r, h, col, axis = 'y') => { // a cylinder, upright or lying along x or z
    const R = M(r), Hh = M(h);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
      if (a * a + b * b > R * R + R * 0.6) continue;
      for (let t = 0; t < Hh; t++) {
        const c = typeof col === 'function' ? col(a, b, t, R) : col;
        if (axis === 'y') g.set(M(cx) + a, M(y0) + t, M(cz) + b, c);
        else if (axis === 'x') g.set(M(cx) - (Hh >> 1) + t, M(y0) + R + a, M(cz) + b, c);
        else g.set(M(cx) + b, M(y0) + R + a, M(cz) - (Hh >> 1) + t, c);
      }
    }
  };
  const ball = (cx, cy, cz, r, col) => { const R = M(r); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) if (a * a + b * b * 1.3 + c * c <= R * R) g.set(M(cx) + a, M(cy) + b, M(cz) + c, col); };
  const n = (x, y, z, s, seed) => rand3(x, y, z, seed);

  // ---- a mud-brick house: bricks in courses, roof beams, a plank door, a window, a parapet
  const MUD = [0xc9a26b, 0xbf955c, 0xd2ad78].map(rgb), MORTAR = rgb(0xdcbf8c), BEAM = rgb(0x6a4a2a), DOOR = rgb(0x5a3a22);
  const brick = (x, y, z) => {
    if (y % 2 === 1) return jit(MORTAR, 0.96 + n(x, y, z, 1, 3) * 0.06);
    const course = y >> 1, along = Math.floor((x + z + (course & 1) * 2) / 4);
    return mod(x + z + (course & 1) * 2, 4) === 0 ? MORTAR : jit(MUD[mod(along + course, 3)], 0.92 + n(along, course, 0, 1, 4) * 0.12);
  };
  const house = (cx, cz, flip) => {
    const w = 4.2, d = 3.4, h = 2.6, x0 = cx - w / 2, z0 = cz - d / 2, front = flip ? z0 : z0 + d;
    box(x0, 0, z0, x0 + w, h, z0 + d, brick);
    box(x0 - 0.15, h, z0 - 0.15, x0 + w + 0.15, h + 0.25, z0 + d + 0.15, (x, y, z) => jit(rgb(0xb08a58), 0.94 + n(x, y, z, 1, 5) * 0.08)); // roof slab
    for (const [a0, a1, b0, b1] of [[x0, x0 + w, z0, z0 + 0.25], [x0, x0 + w, z0 + d - 0.25, z0 + d], [x0, x0 + 0.25, z0, z0 + d], [x0 + w - 0.25, x0 + w, z0, z0 + d]]) box(a0, h + 0.25, b0, a1, h + 0.6, b1, brick); // parapet
    for (let k = 0; k < 5; k++) box(x0 + 0.4 + k * 0.85, h - 0.35, front - (flip ? 0.25 : 0), x0 + 0.55 + k * 0.85, h - 0.2, front + (flip ? 0 : 0.25), BEAM); // beam ends
    const fz = flip ? front - 0.06 : front;
    box(cx - 1.25, 0, fz, cx - 0.35, 1.8, fz + 0.06, (x) => (mod(x, 3) === 0 ? jit(DOOR, 0.8) : DOOR));
    box(cx + 0.5, 1.1, fz, cx + 1.3, 1.75, fz + 0.06, rgb(0x2a1e14));
    box(cx + 0.45, 1.05, fz - 0.01, cx + 1.35, 1.12, fz + 0.08, BEAM);
    // a rope bed by the door, a pot
    const bz = flip ? front - 1.6 : front + 0.9;
    box(cx + 0.2, 0.35, bz, cx + 2.1, 0.45, bz + 0.8, (x, y, z) => (mod(x + z, 2) ? rgb(0xd8c49a) : rgb(0xc0a878)));
    for (const [dx, dz] of [[0.2, 0], [2.0, 0], [0.2, 0.7], [2.0, 0.7]]) box(cx + dx, 0, bz + dz, cx + dx + 0.1, 0.45, bz + dz + 0.1, BEAM);
    ball(cx - 1.8, 0.35, bz + 0.4, 0.32, rgb(0xa0603a));
  };
  for (const [x, z, f] of [[-62, 9, 1], [-55, 10, 1], [-48, 9.5, 1], [-60, -10, 0], [-52, -11, 0], [-24, 10, 1], [-18, 11, 1]]) house(x, z, f);

  // ---- the Lofi x Tayaba H2O solar facility (as in the Foundation's photos)
  {
    const fx = -38, fz = -7.5, TEAL = rgb(0x1f9e8c);
    box(fx - 4, 0, fz - 0.7, fx + 4, 3.2, fz + 0.7, (x, y, z) => jit(TEAL, 0.95 + n(x, y, z, 1, 6) * 0.08));
    box(fx - 4.1, 3.2, fz - 0.8, fx + 4.1, 3.5, fz + 0.8, rgb(0xf4f8fe));
    box(fx - 4, 0, fz + 0.7, fx + 4, 0.5, fz + 1.8, (x, y, z) => jit(rgb(0x9fb6b0), 0.95 + n(x, y, z, 1, 7) * 0.06)); // the step and its basin
    box(fx - 3.8, 0.5, fz + 1.1, fx + 3.8, 0.55, fz + 1.7, rgb(0x6fc8e8)); // water in the basin
    for (let k = 0; k < 8; k++) {
      const tx = fx - 3.4 + k * 0.97;
      box(tx - 0.06, 1.1, fz + 0.7, tx + 0.06, 1.2, fz + 1.0, rgb(0xc8ccd4));
      ball(tx, 0.85, fz + 1.4, 0.3, rgb(k % 2 ? 0xa0603a : 0xb4704a)); // clay pots under the taps
    }
    // solar panels on frames behind it: dark blue cells in a lighter grid
    for (let k = 0; k < 4; k++) {
      const px = fx - 4.5 + k * 3;
      box(px - 0.06, 0, fz - 3.1, px + 0.06, 2.9, fz - 2.98, rgb(0x8a8f98));
      for (let a = 0; a < M(2.6); a++) for (let b = 0; b < M(1.6); b++) {
        const y = M(2.6) + Math.round(b * 0.55), z = M(fz - 3.9) + b;
        g.set(M(px - 1.3) + a, y, z, a % 5 === 0 || b % 4 === 0 ? rgb(0x9ab8e0) : rgb(0x1d3a6a));
      }
    }
    cyl(fx + 5.5, 3.5, fz - 1, 1.1, 1.8, (a, b, t) => (t % 6 === 0 ? rgb(0x1f5a9a) : rgb(0x2a6ab0)));
    for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) box(fx + 5.5 + dx - 0.07, 0, fz - 1 + dz - 0.07, fx + 5.5 + dx + 0.07, 3.5, fz - 1 + dz + 0.07, rgb(0x8a8f98));
  }
  // ---- green H2O Wheels: a drum on its side with a white cap and a handle
  const wheel = (x, z, alongX) => {
    cyl(x, 0, z, 0.45, 0.7, (a, b, t, R) => (a * a + b * b < (R * 0.35) ** 2 && (t === 0 || t === M(0.7) - 1) ? rgb(0xf4f6fa) : t % 3 === 0 ? rgb(0x248a40) : rgb(0x2e9e4e)), alongX ? 'x' : 'z');
    if (alongX) box(x - 0.05, 0.85, z, x + 0.05, 0.95, z + 1.2, rgb(0x3a3e48));
    else box(x, 0.85, z - 0.05, x + 1.2, 0.95, z + 0.05, rgb(0x3a3e48));
  };
  for (const [x, z, a] of [[-33, -4.6, 1], [-35, -4.8, 1], [-44, -4.4, 0], [-50, 6, 0], [-26, 6.5, 1], [-58, -6, 0]]) wheel(x, z, a);
  // ---- khejri trees: a crooked trunk, a flat spreading crown
  const LEAF = [0x6f8a3a, 0x5e7a30, 0x7f9a48].map(rgb);
  const tree = (cx, cz, s) => {
    for (let y = 0; y < M(2.6 * s); y++) { const lean = Math.round(Math.sin(y * 0.05) * 2); box(cx + lean / P - 0.15, y / P, cz - 0.15, cx + lean / P + 0.15, y / P + 1 / P, cz + 0.15, rgb(0x6a4a2a)); }
    for (const [dx, dz, r] of [[0, 0, 1.7], [0.9, 0.5, 1.1], [-0.8, -0.4, 1.2], [0.2, -0.9, 0.9]])
      for (let a = -M(r); a <= M(r); a++) for (let b = -M(r); b <= M(r); b++) {
        if (a * a + b * b > M(r) ** 2) continue;
        const th = 2 + Math.round(n(a, 0, b, 1, 8) * 2);
        for (let t = 0; t < th; t++) g.set(M(cx + dx * s) + a, M(2.6 * s) + t, M(cz + dz * s) + b, jit(LEAF[mod(a + b + t, 3)], 0.9 + n(a, t, b, 1, 9) * 0.15));
      }
  };
  for (const [x, z, s] of [[-66, -14, 1.1], [-44, 13, 1.1], [-30, -16, 1.1], [-12, 14, 1.1], [38, -15, 1.2], [58, 15, 1.2], [67, -14, 1.2], [-70, 14, 1]]) tree(x, z, s);
  // shrubs and rocks scattered on the dunes' feet
  for (let k = 0; k < 46; k++) {
    const x = -66 + ((k * 37) % 130), z = (k % 2 ? 1 : -1) * (5 + ((k * 13) % 11));
    if (k % 3 === 0) { const r = 0.25 + (k % 4) * 0.08; ball(x, 0.15, z, r, jit(rgb(0x9a8a74), 0.9 + (k % 5) * 0.04)); }
    else for (let t = 0; t < 6; t++) box(x + (t % 3) * 0.12 - 0.12, 0, z + Math.floor(t / 3) * 0.12, x + (t % 3) * 0.12, 0.25 + (t % 2) * 0.12, z + Math.floor(t / 3) * 0.12 + 0.12, rgb(t % 2 ? 0x7a8a4a : 0x8a9a58));
  }
  // ---- the village: round huts under layered thatch
  const WALL = [0xb5835a, 0xa87650, 0xc08e64].map(rgb), THATCH = [0xc9a24a, 0xb8913a, 0xd6b25a].map(rgb);
  const hut = (cx, cz, s) => {
    const R = 1.75 * s;
    cyl(cx, 0, cz, R, 2.2 * s, (a, b, t) => jit(WALL[(Math.floor(Math.atan2(b, a) * 4) + (t >> 2)) & 1 ? 0 : t % 3 === 0 ? 1 : 2], 0.94 + n(a, t, b, 1, 10) * 0.08));
    for (let t = 0; t < M(2.1 * s); t++) { // the thatch: rings narrowing to a point, in layers
      const r = M(R + 0.5) * (1 - t / M(2.1 * s));
      for (let a = -M(R + 0.6); a <= M(R + 0.6); a++) for (let b = -M(R + 0.6); b <= M(R + 0.6); b++) {
        const d = Math.hypot(a, b);
        if (d > r || d < r - 3) continue;
        g.set(M(cx) + a, M(2.1 * s) + t, M(cz) + b, jit(THATCH[(t >> 1) % 3], 0.9 + n(a, t, b, 1, 11) * 0.14));
      }
    }
    const dz = cz < 0 ? R : -R; // the door faces the line
    box(cx - 0.45, 0, cz + dz - 0.05, cx + 0.45, 1.5 * s, cz + dz + 0.05, rgb(0x4a2e1a));
  };
  for (const [x, z, s] of [[42, 9, 1], [48, 11, 0.9], [55, 9.5, 1.05], [62, 10.5, 0.9], [44, -10, 1], [52, -11.5, 0.95], [60, -9.5, 1]]) hut(x, z, s);
  // ---- the borehole: a concrete apron, the blue hand pump, a basin, jerrycans waiting
  {
    const bx = 52, bz = -5;
    box(bx - 1.6, 0, bz - 1.6, bx + 1.6, 0.25, bz + 1.6, (x, y, z) => jit(rgb(0xb9c2cf), 0.95 + n(x, y, z, 1, 12) * 0.06));
    box(bx - 0.15, 0.25, bz - 0.15, bx + 0.15, 1.85, bz + 0.15, rgb(0x2a6ab0));
    for (let k = 0; k < 10; k++) box(bx - 1.1 + k * 0.1, 1.75 + k * 0.03, bz - 0.05, bx - 1.0 + k * 0.1, 1.85 + k * 0.03, bz + 0.05, rgb(0x2a6ab0)); // the handle
    box(bx - 0.06, 1.35, bz + 0.1, bx + 0.06, 1.45, bz + 0.55, rgb(0x2a6ab0)); // the spout
    box(bx - 0.5, 0.25, bz + 0.5, bx + 0.5, 0.55, bz + 1.2, rgb(0x8a8f98));
    box(bx - 0.4, 0.5, bz + 0.6, bx + 0.4, 0.55, bz + 1.1, rgb(0x6fc8e8));
    [0xffd25a, 0x2aa860, 0xe0283a, 0x3a78e0].forEach((c, k) => box(bx + 2 + k * 0.55, 0, bz + 0.4, bx + 2.4 + k * 0.55, 0.5, bz + 0.7, rgb(c)));
  }
  // ---- people, going about their day: at the taps, rolling H2O Wheels home, at the pump with jerrycans
  // a figure 1.2-1.7 m tall in 12.5 cm voxels; face: 0 +z, 1 -z, 2 +x, 3 -x
  const SKIN = [0x8a5a3a, 0x6e4428, 0x9a6a46, 0x5a3820].map(rgb);
  const person = (x, z, face, o) => {
    const s = o.kid ? 0.72 : 1, H = Math.round(13 * s), legs = Math.round(5 * s);
    const put = (lx, y, lz, c) => {
      const [dx, dz] = face === 0 ? [lx, lz] : face === 1 ? [-lx, -lz] : face === 2 ? [lz, -lx] : [-lz, lx];
      g.set(M(x) + dx, y, M(z) + dz, c);
    };
    const skin = SKIN[o.skin ?? 0], cloth = rgb(o.cloth), trim = rgb(o.trim ?? o.cloth), low = rgb(o.legs ?? o.cloth);
    for (let y = 0; y < legs; y++) for (const lx of [-1, 0]) put(lx * 1 + (lx ? -0 : 1) - 1 + 1, y, 0, y === 0 ? rgb(0x3a2a1a) : low), put(lx, y, 0, y === 0 ? rgb(0x3a2a1a) : low);
    const top = H - 3; // the head sits on top
    for (let y = legs - (o.long ? 2 : 0); y < top; y++) for (let lx = -2; lx <= 1; lx++) for (const lz of [-1, 0]) put(lx, y, lz, (y === top - 1 || y === legs) ? trim : cloth);
    // arms: at the sides, or forward (pushing a wheel's handle, carrying)
    for (let y = top - 4; y < top; y++) for (const lx of [-3, 2]) { if (o.arms === 'forward' && y < top - 2) continue; put(lx, y, 0, cloth); }
    if (o.arms === 'forward') for (let k = 1; k <= 3; k++) for (const lx of [-3, 2]) put(lx, top - 2, k, k === 3 ? skin : cloth);
    else for (const lx of [-3, 2]) put(lx, top - 5, 0, skin);
    for (let y = top; y < H; y++) for (let lx = -2; lx <= 1; lx++) for (const lz of [-1, 0]) put(lx, y, lz, skin); // head
    put(-1, top + 1, 1, rgb(0x1a1210)); put(0, top + 1, 1, rgb(0x1a1210)); // eyes
    if (o.scarf) { const sc = rgb(o.scarf); for (let lx = -2; lx <= 1; lx++) { put(lx, H, -1, sc); put(lx, H, 0, sc); for (let y = top - 1; y <= H; y++) put(lx, y, -2, sc); } for (let y = top - 1; y <= H; y++) { put(-3, y, -1, sc); put(2, y, -1, sc); put(-3, y, 0, sc); put(2, y, 0, sc); } }
    else if (o.cap) { const cp = rgb(o.cap); for (let lx = -2; lx <= 1; lx++) for (const lz of [-1, 0]) put(lx, H, lz, mod(lx + lz, 2) ? cp : rgb(o.capTrim ?? o.cap)); }
    else for (let lx = -2; lx <= 1; lx++) for (const lz of [-1, 0]) put(lx, H, lz, rgb(0x1a1210)); // hair
    if (o.pot) for (let a = -1; a <= 0; a++) for (const lz of [-1, 0]) for (let y = H + 1; y <= H + 2; y++) put(a, y, lz, rgb(0xa0603a)); // a pot on the head
  };
  // Umerkot: at the facility's taps, rolling wheels home, chatting by the houses
  person(-39.5, -5.7, 0, { cloth: 0xd0284a, trim: 0xffd25a, legs: 0xd0284a, long: 1, scarf: 0xff8a2a, skin: 1 });
  person(-37.2, -5.6, 0, { cloth: 0x2a8a5a, trim: 0xf4f6fa, legs: 0x2a8a5a, long: 1, scarf: 0xf4d040, skin: 0, pot: 1 });
  person(-35.4, -5.8, 1, { kid: 1, cloth: 0x3a78e0, skin: 2 });
  person(-41, -5.8, 0, { kid: 1, cloth: 0xffd25a, skin: 3 });
  person(-33, -3.2, 3, { cloth: 0x8a2aa0, trim: 0xffd25a, legs: 0x8a2aa0, long: 1, scarf: 0xe0283a, arms: 'forward', skin: 1 });
  person(-44, -3.0, 2, { cloth: 0xe06a2a, trim: 0x2a8a5a, legs: 0xe06a2a, long: 1, scarf: 0x2a6ab0, arms: 'forward', skin: 0 });
  person(-50, 7.6, 1, { cloth: 0xf4f6fa, legs: 0xf4f6fa, long: 1, cap: 0xc0283a, capTrim: 0x1a1a3a, skin: 2 });
  person(-52, 7.5, 0, { cloth: 0xe8e2d0, legs: 0xe8e2d0, long: 1, cap: 0x2a3a8a, capTrim: 0xc0283a, skin: 3 });
  person(-26.5, 8.4, 1, { cloth: 0xd0284a, trim: 0xf4f6fa, legs: 0xd0284a, long: 1, scarf: 0x2aa860, arms: 'forward', skin: 0 });
  person(-58, -7.6, 2, { kid: 1, cloth: 0x2aa860, skin: 1 });
  person(-61, 7.2, 1, { cloth: 0x6a3aa0, trim: 0xffd25a, legs: 0x6a3aa0, long: 1, scarf: 0xff6aa0, pot: 1, skin: 2 });
  // the village: at the pump, carrying jerrycans, by the huts
  person(52.9, -4.0, 3, { cloth: 0xffb02a, trim: 0x2a6ab0, legs: 0x2a6ab0, long: 1, scarf: 0x2a6ab0, arms: 'forward', skin: 3 });
  person(50.6, -3.8, 0, { kid: 1, cloth: 0xe0283a, skin: 3 });
  person(55.6, -3.6, 1, { cloth: 0x2aa860, trim: 0xffd25a, legs: 0xffd25a, long: 1, scarf: 0xffd25a, pot: 1, skin: 1 });
  person(57.2, -3.8, 1, { cloth: 0x3a78e0, legs: 0x1a1a3a, skin: 3 });
  person(46, 7.2, 1, { cloth: 0xe06a2a, trim: 0x2a1a6a, legs: 0x2a1a6a, long: 1, scarf: 0xe06a2a, skin: 1 });
  person(44.5, 7.4, 1, { kid: 1, cloth: 0xffd25a, skin: 3 });
  person(60, -7.8, 0, { cloth: 0x8a2aa0, trim: 0xffd25a, legs: 0x8a2aa0, long: 1, scarf: 0xffd25a, skin: 1 });
  return g;
}

export function buildDesert() {
  return { sand: buildSand(), props: buildProps() };
}
