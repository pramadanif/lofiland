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
export const DESERT_PEOPLE_VOXEL = 0.08; // the people and the clay pots, finer: an adult (26 voxels) stands 2.1 m, easy to read from the train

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
          col = y < h - 1 ? jit(SAND[ripple], 0.9) : SAND[ripple]; // ripples, not speckle: the mesher merges them, a third of the bytes
        }
        g.set(i, y, k, col);
      }
      // the tunnels' dark insides
      if (mesa && Math.abs(z) < 2.3 && Math.abs(Math.abs(x) - 75) < V) for (let y = 0; y < 13; y++) g.set(i, y, k, [8, 8, 12]);
    }
  return g;
}

// ------------------------------------------------ Indonesia: the next well, built with Komodo Water
// A second stop beyond the desert, INDO_Z metres along z in the same group: an island kampung near Komodo National
// Park (where Lofi Foundation and Komodo Water built the well, by the founder's own posts), as such villages look: a
// dry, level yard round the line, a beach of pale and pink sand, the sea (a plane added in the game), and savanna
// islands across the strait, golden-green in the first rains, with rock on their tops. Coordinates are relative to
// (0, 0, INDO_Z); ground below 0 north of the beach is sea.
export const INDO_Z = 200;
const SHORE = -16.5; // where the beach meets the sea
const ISLES = [[-26, -46, 17, 6], [12, -56, 24, 7.5], [38, -44, 13, 4.5]]; // [x, z, r, h]: long, low, rugged islands across the strait
const indoHeight = (x, z) => {
  const ends = Math.round(smooth((Math.abs(x) - 38) / 5) * 6) * (z > SHORE && z < 6 ? 1 : 0); // savanna hills at both ends, in terraces
  if (z > SHORE) return Math.max(0, ends); // (south of the line is behind the camera: kept level and cheap)
  let h = -1;
  for (const [cx, cz, r, hh] of ISLES) { const d = Math.hypot(x - cx, (z - cz) * 2.2); if (d < r) h = Math.max(h, hh * smooth(1 - d / r) * (0.4 + 0.9 * (noise3(x * 0.13, 0, z * 0.13, 33) * 0.5 + 0.5)) + Math.max(0, noise3(x * 0.3, 0, z * 0.3, 34)) * 1.2 * smooth(1 - d / r)); } // ridged, several summits, rocky knuckles
  return h;
};
function buildIndoGround() {
  const g = new VoxelGrid(), V = DESERT_SAND_VOXEL, Z0 = Math.round(INDO_Z / V);
  const H = (i, k) => Math.round(indoHeight(i * V, k * V) / V);
  for (let i = Math.round(-44 / V); i <= Math.round(44 / V); i++)
    for (let k = Math.round(-64 / V); k <= Math.round(8 / V); k++) {
      const h = H(i, k), x = i * V, z = k * V;
      if (h <= 0 && z < SHORE) continue; // sea
      const low = Math.min(h, H(i + 1, k), H(i - 1, k), H(i, k + 1), H(i, k - 1)) - 1;
      for (let y = Math.min(low, h - 1); y < h || y === -1; y++) {
        // colours in bands and patches, not per-voxel speckle, so the mesher merges them (light to download)
        let col;
        const top = y === h - 1, patch = noise3(i * 0.07, 0, k * 0.07, 36);
        if (z < SHORE || Math.abs(x) > 37 || z > 5) col = !top ? rgb(0x7a6a4a) : y * V > 6.5 ? rgb(0x8a7a68) : y * V > 3 ? rgb(0x8a9a44) : rgb(0xa8a050); // savanna by height: gold low, green in the first rains, rock on top
        else if (z < SHORE + 3.2) col = rgb(patch > 0.3 ? 0xf2d0c8 : 0xf2e6c8); // the beach: pale sand with pink in it
        else if (Math.abs(z) < 3.4) col = rgb(mod(i, 5) ? 0x9a7a52 : 0x8a6c48); // the line's bed
        else if (Math.abs(x - 2) < 1.1 || (Math.abs(z + 6.4) < 0.8 && Math.abs(x) < 34)) col = rgb(0xc4a678); // lanes
        else col = top ? (patch > 0.3 ? rgb(0x8aa84a) : rgb(0xc4a876)) : rgb(0x8a7452); // the dry yard, a little grass
        g.set(i, y, k + Z0, col);
      }
    }
  return g;
}

// ------------------------------------------------ the things on the sand, at 12.5 cm
function buildProps() {
  const g = new VoxelGrid(), P = 1 / DESERT_VOXEL;
  const pg = new VoxelGrid(), PP = 1 / DESERT_PEOPLE_VOXEL, MP = (m) => Math.round(m * PP);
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

  // ---- the Lofi x Tayaba H2O solar facility, as in the Foundation's photos: a teal frame round a big white panel
  // (where the Lofi x Tayaba signs hang), a teal wall below with a row of taps, a teal platform in front, clay pots
  const TEAL = rgb(0x1f9e8c), TEAL2 = rgb(0x178a7a);
  const tealN = (x, y, z) => jit(n(x, y, z, 1, 6) > 0.85 ? TEAL2 : TEAL, 0.95 + n(x, y, z, 1, 7) * 0.08);
  const pot = (x, z, r = 0.34) => { // a matka (in the fine grid): a round belly, a narrow neck, a dark lip
    const R = MP(r), cx = MP(x), cz = MP(z);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) if (a * a + b * b + c * c <= R * R) pg.set(cx + a, R + b, cz + c, jit(rgb(0xb0704a), b === 1 ? 0.84 : b < -R / 2 ? 0.88 : 1)); // one painted band round the belly
    for (let y = 2 * R - 1; y < 2 * R + 3; y++) for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (a * a + c * c <= 5) pg.set(cx + a, y, cz + c, rgb(y === 2 * R + 2 ? 0x7a4428 : 0xa0603a));
  };
  {
    const fx = -38, fz = -7.5, W = 8;
    box(fx - W / 2, 0, fz - 0.4, fx + W / 2, 4.6, fz + 0.4, tealN); // the frame
    box(fx - W / 2 + 0.5, 2.1, fz + 0.4, fx + W / 2 - 0.5, 4.2, fz + 0.45, (x, y, z) => jit(rgb(0xeef2f4), 0.97 + n(x, y, z, 1, 8) * 0.04)); // the white panel
    box(fx - W / 2, 0, fz + 0.4, fx + W / 2, 0.55, fz + 1.7, tealN); // the platform
    box(fx - W / 2 + 0.2, 0.55, fz + 0.45, fx + W / 2 - 0.2, 0.6, fz + 0.9, rgb(0x5ac0d8)); // wet where the water falls
    for (let k = 0; k < 6; k++) {
      const tx = fx - 3 + k * 1.2;
      box(tx - 0.06, 1.25, fz + 0.4, tx + 0.06, 1.35, fz + 0.72, rgb(0xc8ccd4)); // a tap
      box(tx - 0.06, 1.15, fz + 0.62, tx + 0.06, 1.25, fz + 0.72, rgb(0xc8ccd4));
    }
    for (const [dx, r] of [[-3.4, 0.36], [-1.5, 0.34], [-0.8, 0.3], [1.6, 0.36], [3.3, 0.33]]) pot(fx + dx, fz + 2.3, r); // pots waiting on the ground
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
  // ---- H2O Wheels, as in the photos: a big green drum on its side, a white cap on one end, and a green U-frame
  // from its axle up to a handlebar at the hands. at: the drum's middle; face: which way its handle points
  const GREEN = [0x2eaa58, 0x28984e].map(rgb), FRAME = rgb(0x2a8a50);
  const wheel = (x, z, face = 0, handle = 1) => {
    const [ux, uz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][face]; // towards the handle
    const along = ux !== 0 ? 'z' : 'x'; // the drum lies across the way it rolls
    cyl(x, 0, z, 0.36, 0.62, (a, b, t, R) => {
      const end = t === 0 && a * a + b * b < (R * 0.42) ** 2;
      return end ? rgb(0xf4f6fa) : jit(GREEN[mod(t, 4) === 0 ? 1 : 0], 0.95 + n(a, b, t, 1, 13) * 0.08);
    }, along);
    if (!handle) return;
    // the U-frame: two rods from the axle ends rising to a bar 1.15 m up, 0.9 m out
    for (const side of [-1, 1]) for (let k = 0; k <= 12; k++) {
      const f = k / 12, px = x + ux * f * 0.9 + (along === 'x' ? side * 0.36 : 0), pz = z + uz * f * 0.9 + (along === 'z' ? side * 0.36 : 0);
      g.set(M(px), M(0.36 + f * 0.8), M(pz), FRAME);
    }
    for (let k = -3; k <= 3; k++) g.set(M(x + ux * 0.9 + (along === 'x' ? k * 0.12 : 0)), M(1.16), M(z + uz * 0.9 + (along === 'z' ? k * 0.12 : 0)), FRAME);
  };
  for (const [x, z, f] of [[-44, -3.4, 2], [-58, -6, 0], [-50, 5.8, 1], [-26, 6.3, 3], [-64, -6.5, 2]]) wheel(x, z, f);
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
  for (const [x, z, s] of [[42, 9, 1], [48, 11, 0.9], [55, 9.5, 1.05], [62, 10.5, 0.9], [44, -10, 1], [52, -11.5, 0.95], [65, -10.5, 1]]) hut(x, z, s);
  // ---- the borehole: a concrete apron, the blue hand pump, a basin, jerrycans waiting
  {
    const bx = 52, bz = -5;
    box(bx - 1.6, 0, bz - 1.6, bx + 1.6, 0.25, bz + 1.6, (x, y, z) => jit(rgb(0xb9c2cf), 0.95 + n(x, y, z, 1, 12) * 0.06));
    box(bx - 0.15, 0.25, bz - 0.15, bx + 0.15, 1.85, bz + 0.15, rgb(0x2a6ab0));
    box(bx - 1.15, 1.4, bz - 0.07, bx - 0.1, 1.55, bz + 0.07, rgb(0x2a6ab0)); // the handle, out at the hands (2 voxels thick: thinner rounds away)
    box(bx - 0.25, 1.5, bz - 0.12, bx + 0.25, 1.75, bz + 0.12, rgb(0x1f5a9a)); // its pivot
    box(bx - 0.07, 1.3, bz + 0.1, bx + 0.07, 1.45, bz + 0.6, rgb(0x2a6ab0)); // the spout
    box(bx - 0.5, 0.25, bz + 0.5, bx + 0.5, 0.55, bz + 1.2, rgb(0x8a8f98));
    box(bx - 0.4, 0.5, bz + 0.6, bx + 0.4, 0.55, bz + 1.1, rgb(0x6fc8e8));
    [0xffd25a, 0x2aa860, 0xe0283a, 0x3a78e0].forEach((c, k) => box(bx + 2 + k * 0.55, 0, bz + 0.4, bx + 2.4 + k * 0.55, 0.5, bz + 0.7, rgb(c)));
  }
  // ---- people, as in the Foundation's photos, in the fine grid (6.25 cm: an adult is 26 voxels tall).
  // facing 0 +z, 1 -z, 2 +x, 3 -x. Women: a long dupatta over the head, round the face and down the back, a printed
  // dress, white bangles banded up the forearms. Men: white shalwar kameez to the knee, an orange cloth cap, a white
  // moustache. Boys in plain kameez, girls in printed dresses; the Tayaba volunteer in a navy shirt and yellow vest.
  const SKIN = [0x8a5a3a, 0x6e4428, 0x9a6a46, 0x5a3820, 0x4a2e1a].map(rgb);
  const DARK = rgb(0x1a1210);
  // person() draws into the shared grid at (x, z), or, for a resident who moves, into its own grid at the origin
  // facing +z (the ride places and turns it). Poses for the flipbook: step (+1/-1: which leg is forward), pumpDown,
  // poundUp, kick.
  const person = (x, z, face, o, grid = pg) => {
    const s = o.kid ? 0.72 : 1, cx = MP(x), cz = MP(z);
    const put = (lx, y, lz, c) => {
      const X = Math.round(lx * s), Y = Math.round(y * s), Z = Math.round(lz * s);
      const [dx, dz] = face === 0 ? [X, Z] : face === 1 ? [-X, -Z] : face === 2 ? [Z, -X] : [-Z, X];
      grid.set(cx + dx, Y, cz + dz, c);
    };
    const fill = (x0, x1, y0, y1, z0, z1, f) => { for (let lx = x0; lx <= x1; lx++) for (let y = y0; y <= y1; y++) for (let lz = z0; lz <= z1; lz++) put(lx, y, lz, typeof f === 'function' ? f(lx, y, lz) : f); };
    const skin = SKIN[o.skin ?? 0], cloth = rgb(o.cloth), low = rgb(o.legs ?? o.cloth);
    const print = o.print ? rgb(o.print) : null;
    const dress = (lx, y, lz) => (wax ? waxAt(lx, y, lz) ?? jit(cloth, 0.96 + rand3(lx, y, lz, 15) * 0.06) : print && mod(lx * 2 + y * 3 + lz * 5, 7) === 0 ? print : print && mod(lx * 2 + y * 3 + lz * 5, 7) === 1 ? jit(print, 0.75) : jit(cloth, 0.95 + rand3(lx, y, lz, 15) * 0.08));
    const wax = o.wax ? rgb(o.wax) : null; // West African wax print: bold diamonds of a second colour, dots inside
    const waxAt = (lx, y, lz) => { const d = Math.abs(mod(lx + y, 6) - 3) + Math.abs(mod(lz + y, 6) - 3); return d < 2 ? wax : d === 2 ? jit(wax, 0.7) : null; };
    const sq = o.squat || o.sit ? 4 : 0; // squatting or sitting, the body sits lower
    const shin = (y) => (o.shorts && y <= 5 ? skin : low);
    // feet and legs (or the long kameez / the skirt over them): standing, sitting with the knees forward, or kicking
    if (o.sit) {
      for (const [a, b] of [[-3, -1], [0, 2]]) { fill(a, b, 5, 6, -1, 5, low); fill(a, b, 1, 4, 4, 5, (lx, y) => shin(y)); fill(a, b, 0, 0, 4, 7, DARK); }
    } else {
      // a leg swung by sh (-1..1): the foot furthest out, the hip in place
      const leg = (a, b, sh) => { const top = 9 - sq; for (let y = 0; y <= top; y++) { const d = Math.round(sh * 2 * (top - y) / top); if (y === 0) fill(a, b, 0, 0, -1 + d, 2 + d, DARK); else fill(a, b, y, y, -1 + d, d, shin(y)); } };
      leg(-3, -1, o.step || 0);
      if (o.kick) for (let t = 0; t <= 8; t++) { const lz = Math.round(t * 0.75); fill(0, 2, 9 - t, 9 - t, lz - 1, lz, t >= 7 ? DARK : shin(9 - t)); }
      else leg(0, 2, -(o.step || 0));
    }
    if (o.dress && !o.sit) { const sw = o.step ? 1 : 0; fill(-5, 4, 1, 3, -3 - sw, 2 + sw, dress); fill(-4, 3, 4, 9 - sq, -2, 1, dress); } // a stride flares the hem
    else if (o.dress) fill(-4, 3, 5, 7, -2, 6, dress); // a wrapper over the knees
    else if (o.kameez) fill(-4, 3, 5 - sq, 9 - sq, -2, 1, dress);
    // the body
    const vest = (lx, y, lz) => (y === 13 || y === 16 ? rgb(0xd8dce0) : lx === -1 || lx === 0 ? rgb(o.cloth) : rgb(o.vestColor ?? 0xe8f02a));
    fill(-4, 3, 10 - sq, 19 - sq, -2, 1, o.vest ? vest : dress);
    if (o.trim) fill(-2, 1, 16 - sq, 19 - sq, 2, 2, (lx, y) => (mod(lx + y, 2) ? rgb(o.trim) : jit(rgb(o.trim), 0.7))); // a dashiki's embroidered neck
    // arms: at the sides, forward to a handle, or cupped under a tap
    const sleeve = (y, k) => (o.bangles && (k ?? y) % 2 === 0 && (k ?? y) < 15 ? rgb(0xf4f2ea) : o.bangles && (k ?? y) < 15 ? rgb(0xc8c2b4) : o.vest ? rgb(0x1f2a4a) : dress(0, y, 0));
    if (o.arms === 'forward') for (const lx of [-6, -5, 4, 5]) { fill(lx, lx, 17 - sq, 19 - sq, -1, 0, sleeve(18)); for (let k = 1; k <= 6; k++) put(lx, 16 - sq, k, k >= 5 ? skin : sleeve(16, 10 + k)); }
    else if (o.arms === 'cup') for (const lx of [-6, -5, 4, 5]) { fill(lx, lx, 17 - sq, 19 - sq, -1, 0, sleeve(18)); for (let k = 1; k <= 4; k++) put(lx + (lx < 0 ? 2 : -2) * (k > 2 ? 1 : 0), 15 - sq - (k > 2 ? 1 : 0), k, k >= 3 ? skin : sleeve(15, 10 + k)); }
    else if (o.arms === 'high') for (const lx of [-6, -5, 4, 5]) { fill(lx, lx, 17 - sq, 19 - sq, -1, 0, sleeve(18)); for (let k = 1; k <= 6; k++) put(lx, 18 - sq - (o.pumpDown ? Math.round(k * 0.6) : 0), k, k >= 5 ? skin : sleeve(18)); } // working a pump handle (pumpDown: the stroke)
    else if (o.arms === 'head') for (const lx of [-6, -5, 4, 5]) { fill(lx, lx, 17 - sq, 25 - sq, -1, 0, (a, y) => (y >= 24 - sq ? skin : sleeve(y))); } // both hands up, steadying a load on the head
    else if (o.arms === 'pound') { // both hands on a pestle in front, raised
      const up = o.poundUp ? 5 : 0; // the pestle lifted out of the mortar, or driven down into it
      for (const lx of [-6, -5, 4, 5]) { fill(lx, lx, 17 - sq, 19 - sq, -1, 0, sleeve(18)); for (let k = 1; k <= 2; k++) put(lx + (lx < 0 ? k : -k), 19 - sq + k + Math.round((up * k) / 3), k, sleeve(19)); }
      fill(-2, 1, 20 - sq + up, 22 - sq + up, 3, 3, skin);
      fill(-1, 0, 4 + up, 31 - sq + up, 4, 4, (lx, y) => jit(rgb(0x8a6a44), y % 5 ? 1 : 0.85));
    }
    else for (const lx of [-6, -5, 4, 5]) { // at the sides, swinging against the legs on a stride
      const sw = o.step ? (lx < 0 ? -o.step : o.step) : 0;
      fill(lx, lx, 16 - sq, 19 - sq, -1, 0, (a, y) => sleeve(y));
      for (let y = 10 - sq; y <= 15 - sq; y++) { const d = Math.round((sw * (16 - sq - y)) / 3); fill(lx, lx, y, y, -1 + d, d, y <= 11 - sq ? skin : sleeve(y)); }
    }
    // the head: a face with two eyes, a mouth, and the elder's white moustache
    const H0 = 20 - sq;
    fill(-3, 2, H0, H0 + 5, -3, 2, skin);
    put(-2, H0 + 3, 2, DARK); put(1, H0 + 3, 2, DARK);
    put(-2, H0 + 4, 2, jit(skin, 0.7)); put(1, H0 + 4, 2, jit(skin, 0.7)); // brows
    put(-1, H0 + 1, 2, jit(skin, 0.75)); put(0, H0 + 1, 2, jit(skin, 0.75));
    if (o.moustache) { // a white moustache over a short white beard, round the jaw to the ears
      const w = rgb(0xf2eee6), w2 = rgb(0xdedad2);
      fill(-2, 1, H0 + 2, H0 + 2, 2, 2, w); // the moustache
      fill(-3, 2, H0, H0 + 1, 2, 2, (lx, y) => (y === H0 + 1 && (lx === -1 || lx === 0) ? jit(skin, 0.55) : y === H0 ? w2 : w)); // the beard, a mouth in it
      fill(-3, -3, H0, H0 + 2, 0, 2, w2); fill(2, 2, H0, H0 + 2, 0, 2, w2); fill(-2, 1, H0 - 1, H0 - 1, 1, 2, w2);
    }
    if (o.dupatta) {
      const d = rgb(o.dupatta), d2 = o.dupattaDot ? rgb(o.dupattaDot) : jit(d, 0.8);
      const dc = (lx, y, lz) => (mod(lx * 3 + y * 2 + lz, 6) === 0 ? d2 : jit(d, 0.94 + rand3(lx, y, lz, 16) * 0.08));
      fill(-4, 3, H0 + 6, H0 + 6, -4, 2, dc); // over the head
      fill(-4, 3, 4, H0 + 6, -4, -4, dc); // down the back to the knees
      fill(-4, -4, 12 - sq, H0 + 6, -3, 2, dc); fill(3, 3, 12 - sq, H0 + 6, -3, 2, dc); // the sides, framing the face
      fill(-4, 3, H0 + 5, H0 + 5, 2, 3, dc); // its edge over the brow
    } else if (o.hijab) { // a hijab: snug over the head, round the face, over the shoulders and the chest
      const c = rgb(o.hijab), c2 = jit(c, 0.82);
      const hc = (lx, y, lz) => (mod(lx + y + lz, 4) === 0 ? c2 : jit(c, 0.95 + rand3(lx, y, lz, 18) * 0.07));
      fill(-4, 3, H0 + 5, H0 + 6, -4, 2, hc); fill(-4, 3, H0 + 5, H0 + 5, 3, 3, hc);
      fill(-4, -4, 15 - sq, H0 + 6, -4, 2, hc); fill(3, 3, 15 - sq, H0 + 6, -4, 2, hc); fill(-4, 3, 13 - sq, H0 + 6, -4, -4, hc);
      fill(-4, 3, 15 - sq, 19 - sq, 2, 2, hc);
    } else if (o.caping) { // a caping: the wide woven cone of a rice farmer
      for (let t = 0; t <= 4; t++) { const r = 8 - t * 2; for (let lx = -r - 1; lx <= r; lx++) for (let lz = -r - 1; lz <= r; lz++) { const d = Math.hypot(lx + 0.5, lz + 0.5); if (d <= r + 0.5 && d > r - 1.6) put(lx, H0 + 5 + t, lz, jit(rgb(t % 2 ? 0xc8a868 : 0xd8bc80), 0.95 + rand3(lx, t, lz, 19) * 0.08)); } }
    } else if (o.hardhat) { // a site hard hat with a brim
      const c = rgb(o.hardhat);
      fill(-4, 3, H0 + 5, H0 + 7, -4, 3, (lx, y) => (y === H0 + 7 && (lx === -4 || lx === 3) ? jit(c, 0.85) : c)); fill(-4, 3, H0 + 5, H0 + 5, 4, 4, jit(c, 0.85));
    } else if (o.wrap) { // a gele: the head tie, wound high and fanned at the top, knotted
      const w = rgb(o.wrap), w2 = o.wrapDot ? rgb(o.wrapDot) : jit(w, 0.75);
      const wc = (lx, y, lz) => (mod(lx * 2 + y + lz * 3, 5) === 0 ? w2 : jit(w, 0.94 + rand3(lx, y, lz, 17) * 0.08));
      fill(-4, 3, H0 + 4, H0 + 6, -4, 2, wc); fill(-3, 2, H0 + 4, H0 + 4, 3, 3, wc);
      fill(-5, 4, H0 + 7, H0 + 8, -4, 3, wc); fill(-4, 3, H0 + 9, H0 + 9, -3, 2, wc);
      fill(-1, 0, H0 + 10, H0 + 10, -1, 0, w2); fill(-4, 3, H0 + 2, H0 + 3, -4, -4, wc);
    } else if (o.cap) {
      const c = rgb(o.cap);
      fill(-3, 2, H0 + 5, H0 + 7, -3, 2, (lx, y, lz) => (y === H0 + 6 && mod(lx + lz, 3) === 0 ? rgb(0xf4d050) : y === H0 + 5 ? jit(c, 0.8) : c));
    } else fill(-3, 2, H0 + 5, H0 + 6, -3, 2, (lx, y, lz) => (lz === 2 && y === H0 + 5 ? skin : DARK)), fill(-3, 2, H0 + 2, H0 + 5, -3, -3, DARK); // hair
    if (o.wheel) { // her H2O Wheel rolling ahead of her: the green drum across the way, its U-frame up to her hands
      const C = 16, Rw = 4.5;
      for (let lx = -4; lx <= 3; lx++) for (let y = 0; y <= 9; y++) for (let lz = C - 5; lz <= C + 5; lz++) {
        const r2 = (y - Rw) ** 2 + (lz - C) ** 2;
        if (r2 > Rw * Rw) continue;
        put(lx, y, lz, lx === 3 && r2 < 4 ? rgb(0xf4f6fa) : jit(GREEN[mod(lx, 3) === 0 ? 1 : 0], 0.95 + rand3(lx, y, lz, 21) * 0.08));
      }
      for (const lx of [-5, 4]) for (let k = 0; k <= 14; k++) { const f = k / 14; put(lx, Math.round(4.5 + f * 10.5), Math.round(C - f * 9.5), FRAME); }
      fill(-5, 4, 15, 15, 6, 7, FRAME);
    }
    if (o.carry) { // a load on the head: a yellow jerrycan, or a basin of water
      const top = H0 + (o.wrap ? 10 : 7) + 1;
      if (o.carry === 'panel') { fill(-8, 7, top - 2, top - 1, -4, 6, (lx, y, lz) => (lx === -8 || lx === 7 || lz === -4 || lz === 6 ? rgb(0xc8ccd4) : mod(lx, 4) === 0 || mod(lz, 4) === 0 ? rgb(0x3a5a9a) : rgb(0x1a2a5a))); } // a solar panel overhead
      else if (o.carry === 'can') { fill(-2, 2, top, top + 5, -2, 1, (lx, y) => jit(rgb(0xf2c230), y === top + 5 ? 0.85 : 1)); fill(1, 1, top + 6, top + 6, -1, -1, rgb(0xe0402a)); fill(-2, -1, top + 6, top + 6, -1, 0, rgb(0xd8a820)); }
      else { fill(-5, 4, top, top + 1, -4, 3, rgb(0xc8ccd4)); fill(-6, 5, top + 2, top + 2, -5, 4, rgb(0xb4b8c2)); fill(-5, 4, top + 2, top + 2, -4, 3, rgb(0x6fc8e8)); }
    }
    if (o.baby) { fill(2, 5, 13, 17, 2, 4, rgb(0xe8dcc4)); fill(2, 5, 18, 21, 2, 4, SKIN[2]); fill(2, 5, 22, 22, 2, 4, DARK); }
  };
  // ---- the residents who move: each is built at the origin in its own grid, one grid per pose, and the ride places it,
  // walks it along its path (turning at the ends) or flips its poses: path [[x0, z0], [x1, z1]] with speed (m/s);
  // rate (pose flips a second) and phase; sync 'a'/'b' kicks with the football at either end; fixedFace keeps its facing
  const figs = [];
  const fig = (x, z, face, o, alt, move = {}) => {
    const poses = [o, alt && { ...o, ...alt }].filter(Boolean).map((p) => { const gr = new VoxelGrid(); person(0, 0, 0, p, gr); return gr; });
    figs.push({ x, z, face, poses: poses.length, move, grids: poses });
  };
  const WALK = [{ step: 1 }, { step: -1 }];
  const walker = (path, o, move = {}) => fig(path[0][0], path[0][1], 0, { ...o, ...WALK[0] }, WALK[1], { path, speed: 0.6, ...move });
  // Umerkot: women rolling H2O Wheels along the track, children at the taps, an elder with his wheel, the volunteer
  const WOMEN = [
    { cloth: 0xe0306a, print: 0x2aa860, dupatta: 0xf0a020, dupattaDot: 0xe0306a, skin: 1 },
    { cloth: 0x1f6a7a, print: 0xe8d070, dupatta: 0x1a2350, dupattaDot: 0xd0d8f0, skin: 0 },
    { cloth: 0x2a2a5a, print: 0xc0283a, dupatta: 0x22285a, dupattaDot: 0xf4f4f4, skin: 2, baby: 1 },
  ];
  [[[-54, -3.2], [-47.6, -3.2]], [[-36, 4.4], [-27.6, 4.4]], [[-62.5, 4.2], [-52.6, 4.2]]].forEach((path, i) =>
    walker(path, { ...WOMEN[i], dress: 1, bangles: 1, arms: 'forward', wheel: 1 }, { speed: 0.55, phase: i * 0.31 }));
  walker([[-56, -6.6], [-50.6, -6.6]], { cloth: 0xf2f0e8, legs: 0xf2f0e8, kameez: 1, cap: 0xe06a2a, moustache: 1, skin: 1, arms: 'forward', wheel: 1 }, { speed: 0.4, phase: 0.6 }); // the elder
  fig(-40.2, -6.2, 2, { kid: 1, squat: 1, cloth: 0x8a7a50, legs: 0x8a7a50, kameez: 1, arms: 'cup', skin: 1 }, { arms: 'forward' }, { rate: 0.7 }); // boys at the taps
  fig(-37.8, -6.2, 0, { kid: 1, cloth: 0xe6d4a8, legs: 0x8a6a5a, kameez: 1, arms: 'cup', skin: 2 }, { arms: 'forward' }, { rate: 0.6, phase: 0.4 });
  fig(-35.6, -6.2, 3, { kid: 1, squat: 1, cloth: 0x6a7a3a, legs: 0x6a7a3a, kameez: 1, arms: 'cup', skin: 0 }, { arms: 'forward' }, { rate: 0.8, phase: 0.9 });
  fig(-42.6, -5.0, 0, { kid: 1, cloth: 0x3a58c0, print: 0xf0c040, dress: 1, bangles: 1, skin: 1 }, { arms: 'forward' }, { rate: 0.4 }); // girls waiting with pots, chatting
  fig(-41.8, -4.7, 0, { kid: 1, cloth: 0xe05a8a, print: 0x2a8a5a, dress: 1, skin: 3 }, { arms: 'forward' }, { rate: 0.4, phase: 1.2 });
  fig(-33.4, -5.0, 3, { kid: 1, cloth: 0x2a9a8a, print: 0xf06a40, dress: 1, bangles: 1, skin: 2 }, { arms: 'forward' }, { rate: 0.5, phase: 0.3 });
  fig(-33.0, -9.6, 0, { cloth: 0x1f2a4a, legs: 0x1f2a4a, vest: 1, skin: 2 }, { arms: 'forward' }, { rate: 0.3 }); // the Tayaba volunteer, showing the way
  fig(-61, 7.3, 1, { cloth: 0xc0283a, print: 0xf0c040, dupatta: 0xf4f4f4, dupattaDot: 0xc0283a, dress: 1, bangles: 1, skin: 2 }, { arms: 'forward' }, { rate: 0.45 });
  fig(-52, 7.4, 0, { cloth: 0xe8e2d0, legs: 0xe8e2d0, kameez: 1, cap: 0x2a3a8a, skin: 3 }, { arms: 'forward' }, { rate: 0.35, phase: 0.8 });
  // ---- the village wells (Ghana, Nigeria, Niger) and the life round them. Women in wax prints and geles, men in
  // dashikis and kufi caps, children in shorts and T-shirts
  fig(50.45, -5.0, 2, { cloth: 0xf07a1a, wax: 0x1a3a9a, dress: 1, wrap: 0x1a3a9a, wrapDot: 0xf07a1a, arms: 'high', skin: 4 }, { pumpDown: 1 }, { rate: 1.3 }); // pumping
  fig(52.0, -3.25, 1, { kid: 1, squat: 1, cloth: 0xe0283a, legs: 0x1a2a5a, shorts: 1, arms: 'cup', skin: 3 }, { arms: 'forward' }, { rate: 0.6 }); // filling a can at the spout
  walker([[54.5, -2.6], [61, -2.6]], { cloth: 0x2aa860, wax: 0xffd25a, dress: 1, wrap: 0xffd25a, wrapDot: 0x2aa860, arms: 'head', carry: 'can', skin: 3 }, { speed: 0.65 }); // home with water
  walker([[49.5, -2.4], [41.8, -2.4]], { cloth: 0x8a2aa0, wax: 0xffd25a, dress: 1, wrap: 0x8a2aa0, wrapDot: 0xffd25a, arms: 'head', carry: 'basin', skin: 4 }, { speed: 0.55, phase: 0.2 });
  walker([[48.2, -2.9], [40.5, -2.9]], { kid: 1, cloth: 0x2ab0d8, legs: 0x2ab0d8, dress: 1, arms: 'head', carry: 'can', skin: 3 }, { speed: 0.55, phase: 0.2 });
  // pounding fufu: a wooden mortar between two women, a pestle each
  cyl(57.6, 0, -4.0, 0.36, 0.55, (a, b, t, R) => (t === M(0.55) - 1 && a * a + b * b < (R - 1) ** 2 ? rgb(0xf0e8d0) : jit(rgb(0x7a5432), t % 2 ? 1 : 0.9)));
  fig(56.92, -4.0, 2, { cloth: 0xe0283a, wax: 0x1a1a1a, dress: 1, wrap: 0xe0283a, wrapDot: 0x1a1a1a, arms: 'pound', skin: 1 }, { poundUp: 1 }, { rate: 0.9 });
  fig(58.28, -4.0, 3, { cloth: 0x1a6ae0, wax: 0xf4f4f4, dress: 1, wrap: 0xf4f4f4, wrapDot: 0x1a6ae0, arms: 'pound', skin: 4 }, { poundUp: 1 }, { rate: 0.9, phase: 0.555 }); // in turn
  // cooking on three stones, a black pot on the fire
  for (const [dx, dz] of [[-0.25, -0.15], [0.25, -0.15], [0, 0.25]]) ball(63.2 + dx, 0.1, -4.2 + dz, 0.14, rgb(0x6a6660));
  box(63.05, 0, -4.35, 63.35, 0.12, -4.05, rgb(0xe0602a));
  cyl(63.2, 0.2, -4.2, 0.3, 0.35, rgb(0x22201e));
  fig(62.35, -4.2, 2, { cloth: 0xffb02a, wax: 0x6a1a1a, dress: 1, wrap: 0x6a1a1a, wrapDot: 0xffb02a, squat: 1, arms: 'cup', skin: 3 }, { arms: 'forward' }, { rate: 0.8 }); // stirring
  // two men at oware on low stools, in the neem's shade
  tree(43.3, -7.8, 1.05);
  for (const sx of [42.4, 44.2]) box(sx - 0.25, 0, -5.45, sx + 0.25, 0.42, -4.95, rgb(0x6a4a2a));
  box(42.95, 0, -5.3, 43.65, 0.5, -5.1, rgb(0x5a3a22));
  box(42.9, 0.5, -5.45, 43.7, 0.62, -4.95, rgb(0xa0703a));
  for (let k = 0; k < 6; k++) for (const dz of [-0.13, 0.13]) box(42.98 + k * 0.12, 0.6, -5.2 + dz - 0.04, 43.06 + k * 0.12, 0.62, -5.2 + dz + 0.04, rgb(0x3a2414));
  fig(42.4, -5.2, 2, { cloth: 0x1a5a3a, trim: 0xf0c040, sit: 1, cap: 0xf0c040, skin: 4 }, { arms: 'forward' }, { rate: 0.3 }); // sowing seeds, in turn
  fig(44.2, -5.2, 3, { cloth: 0xf4f0e6, legs: 0xf4f0e6, trim: 0x1a3a9a, sit: 1, cap: 0x1a3a9a, moustache: 1, skin: 3 }, { arms: 'forward' }, { rate: 0.3, phase: 1.66 });
  // children at football by the line, a stick goal
  fig(44.6, 4.3, 2, { kid: 1, cloth: 0xffd25a, legs: 0x1a3a9a, shorts: 1, skin: 4 }, { kick: 1 }, { sync: 'a' }); // the ball goes back and forth between these two
  fig(48.6, 4.5, 3, { kid: 1, cloth: 0x2aa860, legs: 0xf4f4f4, shorts: 1, skin: 3 }, { kick: 1 }, { sync: 'b' });
  fig(50.4, 4.2, 3, { kid: 1, cloth: 0xe0283a, legs: 0x1a1a1a, shorts: 1, arms: 'forward', skin: 1, step: 1 }, { step: -1 }, { path: [[50.4, 3.6], [50.4, 4.9]], speed: 0.5, fixedFace: 1 }); // in goal, stepping across it
  for (const gz of [3.2, 5.2]) box(51.1, 0, gz - 0.06, 51.22, 1.1, gz + 0.06, rgb(0x8a6a44));
  box(51.1, 1.04, 3.14, 51.22, 1.16, 5.26, rgb(0x8a6a44));
  // the rest of the day: by the huts, a man with his goats, a girl and her baby brother
  walker([[44.5, 6.5], [52, 6.5]], { cloth: 0xe06a2a, wax: 0x2a1a6a, dress: 1, wrap: 0xe06a2a, wrapDot: 0x2a1a6a, baby: 1, skin: 1 }, { speed: 0.45, phase: 0.5 });
  walker([[43.2, 6.8], [50.7, 6.8]], { kid: 1, cloth: 0xffd25a, legs: 0x1a1a3a, shorts: 1, skin: 3 }, { speed: 0.45, phase: 0.5 });
  walker([[59.2, 1.9], [59.2, 5.4]], { cloth: 0x3a78e0, legs: 0x1a1a3a, trim: 0xf4f4f4, cap: 0xf4f4f4, skin: 4 }, { speed: 0.4 }); // minding the goats
  // goats and chickens
  const goat = (x, z, f, c) => {
    const [ux, uz] = f ? [1, 0] : [-1, 0], C = rgb(c);
    box(x - 0.35, 0.35, z - 0.16, x + 0.35, 0.7, z + 0.16, (a, y, b) => jit(C, 0.93 + n(a, y, b, 1, 18) * 0.1));
    for (const [dx, dz] of [[-0.28, -0.1], [0.24, -0.1], [-0.28, 0.06], [0.24, 0.06]]) box(x + dx, 0, z + dz, x + dx + 0.06, 0.35, z + dz + 0.06, rgb(0x3a2a1a));
    box(x + ux * 0.35 - 0.1, 0.62, z - 0.1, x + ux * 0.35 + 0.12 + ux * 0.1, 0.9, z + 0.1, C);
    box(x + ux * 0.4, 0.9, z - 0.08, x + ux * 0.46, 1.0, z - 0.02, rgb(0x2a2a2a)); box(x + ux * 0.4, 0.9, z + 0.02, x + ux * 0.46, 1.0, z + 0.08, rgb(0x2a2a2a));
  };
  goat(57.8, 3.4, 0, 0xf2eee6); goat(60.6, 4.6, 1, 0x6a4a2a); goat(61.4, 2.6, 0, 0xe8e0d0); goat(39.8, -3.2, 1, 0x3a2a1a);
  for (const [x, z, c] of [[53.4, 2.4, 0xf4f0e6], [54.1, 3.1, 0xa0602a], [50.4, -8.2, 0xf4f0e6], [41.2, 3.6, 0x8a4a22]]) {
    box(x - 0.13, 0.14, z - 0.09, x + 0.13, 0.36, z + 0.09, rgb(c)); box(x + 0.1, 0.32, z - 0.05, x + 0.2, 0.46, z + 0.05, rgb(c));
    box(x + 0.12, 0.46, z - 0.02, x + 0.17, 0.52, z + 0.02, rgb(0xd02a2a)); box(x - 0.04, 0, z - 0.02, x + 0.0, 0.14, z + 0.02, rgb(0xe0a020));
  }
  // granaries on stone feet, under their own little thatch
  const granary = (cx, cz) => {
    for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) box(cx + dx - 0.12, 0, cz + dz - 0.12, cx + dx + 0.12, 0.45, cz + dz + 0.12, rgb(0x8a8378));
    cyl(cx, 0.45, cz, 0.8, 1.3, (a, b, t) => jit(WALL[(t >> 2) & 1], 0.93 + n(a, t, b, 1, 19) * 0.08));
    for (let t = 0; t < M(1.0); t++) {
      const r = M(1.05) * (1 - t / M(1.0));
      for (let a = -M(1.1); a <= M(1.1); a++) for (let b = -M(1.1); b <= M(1.1); b++) { const d = Math.hypot(a, b); if (d <= r && d > r - 3) g.set(M(cx) + a, M(1.75) + t, M(cz) + b, jit(THATCH[(t >> 1) % 3], 0.9 + n(a, t, b, 1, 20) * 0.14)); }
    }
  };
  granary(56.6, -11.2); granary(48.2, -12.8); granary(58.6, 12.2);
  // a washing line of bright cloth
  for (const lx of [55.2, 59.0]) box(lx - 0.06, 0, 6.5, lx + 0.06, 1.9, 6.62, rgb(0x6a4a2a));
  box(55.2, 1.84, 6.54, 59.0, 1.87, 6.58, rgb(0xe8e8e8));
  [[55.5, 0xe0283a, 0xffd25a], [56.3, 0x1a3a9a, 0xf07a1a], [57.2, 0x2aa860, 0xf4f4f4], [58.1, 0x8a2aa0, 0xffd25a]].forEach(([lx, a, b2]) =>
    box(lx, 1.1, 6.54, lx + 0.7, 1.84, 6.6, (x, y) => (mod(x + y, 4) < 2 ? rgb(a) : rgb(b2))));
  // ---- Indonesia (z offset INDO_Z): an island fishing kampung near Komodo National Park. Pastel plank houses on stilts
  // under tin roofs, the well site (pump, tap stand, a solar frame half-panelled, an orange tank on legs), the public
  // bathrooms Komodo Water built beside it, a kiosk, the red and white, a small mosque, fish drying on racks, outrigger
  // boats on the beach and at a wooden jetty, lontar and coconut palms, bougainvillea, and a komodo at the gate
  {
    const IZ = INDO_Z;
    const coco = (x, z, h, lean) => { // a coconut palm: a curving ringed trunk, a drooping crown, coconuts
      const n = Math.round(h / 0.25);
      let px = x;
      for (let k = 0; k < n; k++) { const f = k / n; px = x + lean * f * f * 1.8; box(px - 0.15, k * 0.25, z - 0.15, px + 0.15, k * 0.25 + 0.25, z + 0.15, rgb(k % 3 ? 0x8a6a44 : 0x6e5236)); }
      const top = n * 0.25;
      for (let a = 0; a < 6; a++) { // six broad fronds, two voxels wide, drooping (lone diagonal voxels cost the most to mesh)
        const ang = (a / 6) * Math.PI * 2 + lean;
        for (let t = 1; t <= 15; t++) {
          const r = t * 0.18, y = top + 0.25 - t * t * 0.007, cx = px + Math.cos(ang) * r, cz = z + Math.sin(ang) * r, c = rgb(t > 11 ? 0x6a9a2a : 0x3e8a2a);
          box(cx - 0.12, y - 0.06, cz - 0.12, cx + 0.12, y + 0.06, cz + 0.12, c);
        }
      }
      for (const [dx, dz] of [[0.2, 0], [-0.16, 0.14], [0, -0.2]]) ball(px + dx, top - 0.12, z + dz, 0.14, rgb(0x6a5a24));
    };
    const lontar = (x, z, h) => { // a lontar (palmyra) palm: a straight grey trunk, a round head of fan leaves
      box(x - 0.17, 0, z - 0.17, x + 0.17, h, z + 0.17, (xx, y) => rgb(y % 4 ? 0x7a7268 : 0x6a6258));
      for (let a = -8; a <= 8; a++) for (let b = -3; b <= 3; b++) for (let c = -8; c <= 8; c++) { const d = (a * a + c * c) / 64 + (b * b) / 9; if (d <= 1 && (d < 0.7 || mod(Math.round(Math.atan2(c, a) * 4), 2))) g.set(M(x) + a, M(h) + b + 2, M(z) + c, rgb(b > 0 ? 0x6a9a44 : 0x5a8a3a)); } // a flat fan head, jagged at its edge
      for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) if (a * a + c * c <= 9 && a * a + c * c > 3) for (let b = -6; b <= -3; b++) g.set(M(x) + a, M(h) + b + 2, M(z) + c, rgb(0x8a6a3a)); // the skirt of dead leaves
    };
    const bougainvillea = (x, z) => { for (let a = -4; a <= 4; a++) for (let b = 0; b <= 6; b++) for (let c = -4; c <= 4; c++) { const d = a * a + c * c + (b - 3) * (b - 3) * 1.4; if (d < 17) g.set(M(x) + a, b, M(z) + c, b > 1 ? rgb(0xe0408a) : rgb(0x4a8a2e)); } };
    const house = (cx, cz, wall, trim) => { // a kampung house on stilts: plank walls, shutters, a porch with steps, a tin roof
      const w = 4.2, d = 3.2, x0 = cx - w / 2, z0 = cz - d / 2;
      for (const [px, pz] of [[x0, z0], [x0 + w - 0.2, z0], [x0, z0 + d + 0.6], [x0 + w - 0.2, z0 + d + 0.6], [cx - 0.1, z0], [cx - 0.1, z0 + d - 0.2]]) box(px, 0, pz, px + 0.2, 1.4, pz + 0.2, rgb(0x4a3020));
      box(x0 - 0.1, 1.3, z0 - 0.1, x0 + w + 0.1, 1.45, z0 + d + 0.9, rgb(0x7a5432));
      for (let k = 0; k <= 8; k++) box(x0 + k * (w / 8) - 0.04, 1.45, z0 + d + 0.78, x0 + k * (w / 8) + 0.04, 2.0, z0 + d + 0.86, rgb(trim));
      box(x0, 1.95, z0 + d + 0.78, x0 + w, 2.03, z0 + d + 0.86, rgb(trim));
      box(x0, 1.45, z0, x0 + w, 3.4, z0 + d, (x, y) => (mod(y, 3) ? rgb(wall) : jit(rgb(wall), 0.86)));
      box(cx - 0.45, 1.45, z0 + d - 0.05, cx + 0.45, 3.0, z0 + d + 0.02, rgb(trim));
      for (const wx of [x0 + 0.45, x0 + w - 1.25]) { box(wx, 2.2, z0 + d - 0.05, wx + 0.8, 2.9, z0 + d + 0.02, rgb(0x2a2220)); box(wx - 0.3, 2.2, z0 + d, wx, 2.9, z0 + d + 0.06, rgb(trim)); box(wx + 0.8, 2.2, z0 + d, wx + 1.1, 2.9, z0 + d + 0.06, rgb(trim)); }
      for (let k = 0; k < 7; k++) box(cx - 0.45, 0.15 + k * 0.18, z0 + d + 1.0 + (6 - k) * 0.12, cx + 0.45, 0.22 + k * 0.18, z0 + d + 1.15 + (6 - k) * 0.12, rgb(0x6a4a2a));
      for (let t = 0; t < 12; t++) { const y = 3.4 + t * 0.125, inset = t * 0.16; box(x0 - 0.5, y, z0 - 0.4 + inset, x0 + w + 0.5, y + 0.125, z0 + d + 1.0 - inset, rgb(t % 2 ? 0xb8bec6 : 0xa4aab2)); } // tin, sheet by sheet
    };
    const boat = (x, z, hull, stripe, afloat) => { // an outrigger fishing boat: a long hull with raised ends, a stripe, a cabin, outriggers
      const y0 = afloat ? -0.25 : 0;
      for (let k = -24; k <= 24; k++) { const f = Math.abs(k) / 24, half = Math.round((1 - f * f) * 5), lift = Math.round(f * f * f * 6); for (let a = -half; a <= half; a++) for (let b = 0; b <= 4 + lift; b++) { if (b > 0 && Math.abs(a) < half && b < 4 + lift) continue; g.set(M(x) + k, M(y0) + b, M(z) + a, b === 3 + lift ? rgb(stripe) : b > 1 ? rgb(hull) : rgb(0x3a3a3a)); } }
      box(x - 0.5, y0 + 0.55, z - 0.4, x + 0.6, y0 + 1.3, z + 0.4, rgb(0xf2f0e8)); box(x - 0.6, y0 + 1.3, z - 0.5, x + 0.7, y0 + 1.38, z + 0.5, rgb(stripe));
      for (const sx of [-1.2, 1.2]) box(x + sx - 0.05, y0 + 0.5, z - 2.2, x + sx + 0.05, y0 + 0.58, z + 2.2, rgb(0x8a6a44));
      for (const sz of [-2.2, 2.2]) box(x - 1.8, y0 + 0.1, z + sz - 0.06, x + 1.8, y0 + 0.22, z + sz + 0.06, rgb(0xd8d0c0));
    };
    const komodo = (x, z, ang, onPlinth) => { // a Komodo dragon, as the island villages greet you with
      const y0 = onPlinth ? 0.6 : 0, ca = Math.cos(ang), sa = Math.sin(ang);
      if (onPlinth) box(x - 1.6, 0, z - 0.7, x + 1.6, 0.6, z + 0.7, rgb(0xb8bec6));
      const at = (u, v, y, c) => g.set(M(x + u * ca - v * sa), M(y0 + y), M(z + u * sa + v * ca), c);
      for (let u = -1.6; u <= 1.6; u += 0.1) {
        const body = u > -0.7 && u < 0.9, r = body ? 0.32 - Math.abs(u - 0.1) * 0.08 : u >= 0.9 ? Math.max(0.1, 0.22 - (u - 0.9) * 0.2) : Math.max(0.05, 0.2 + (u + 0.7) * 0.18);
        const yc = body ? 0.36 : u >= 0.9 ? 0.36 : 0.2 + (u + 1.6) * 0.18;
        for (let v = -r; v <= r + 1e-6; v += 0.1) for (let y = yc - r * 0.8; y <= yc + r * 0.8 + 1e-6; y += 0.1) if ((v * v) / (r * r) + ((y - yc) * (y - yc)) / (r * r * 0.64) <= 1.05) at(u, v, y, y > yc ? rgb(0x6a6252) : rgb(0x5a5244));
      }
      for (const [u, v] of [[0.6, -0.36], [0.6, 0.36], [-0.4, -0.36], [-0.4, 0.36]]) for (let y = 0; y <= 0.3; y += 0.1) { at(u, v, y, rgb(0x5a5244)); at(u, v * 1.3, 0, rgb(0x4a4236)); }
      at(1.62, 0, 0.32, rgb(0xe8c040)); at(1.72, -0.05, 0.3, rgb(0xd03a2a)); at(1.72, 0.05, 0.3, rgb(0xd03a2a)); // the forked tongue
      at(1.3, -0.13, 0.45, rgb(0x1a1a1a)); at(1.3, 0.13, 0.45, rgb(0x1a1a1a));
    };
    // the well site: a swept apron, the pump head and its control box, a tap stand with jerrycans, the solar frame (the
    // left half panelled, the right half bare rails), panels waiting in their crate, a ladder, the tank on legs
    const wx = -4, wz = IZ - 8;
    box(wx - 2.2, 0, wz - 2.2, wx + 2.2, 0.2, wz + 2.2, rgb(0xc0c6ce));
    box(wx - 0.12, 0.2, wz - 0.12, wx + 0.12, 1.0, wz + 0.12, rgb(0x2a6ab0)); box(wx - 0.3, 0.85, wz - 0.06, wx + 0.3, 0.97, wz + 0.06, rgb(0xd02a2a));
    box(wx + 0.8, 0.2, wz - 0.5, wx + 1.3, 1.3, wz - 0.2, rgb(0x9aa0a8));
    box(wx - 1.6, 0.2, wz + 1.4, wx + 1.6, 0.9, wz + 1.7, rgb(0x8a9098)); for (let k = 0; k < 4; k++) box(wx - 1.3 + k * 0.85, 0.7, wz + 1.7, wx - 1.2 + k * 0.85, 0.82, wz + 2.0, rgb(0xd0d4dc));
    for (const [k, c] of [[0, 0xf2c230], [1, 0x2a7ab8], [2, 0xf2c230], [3, 0xe0283a]]) box(wx - 1.5 + k * 0.85, 0.2, wz + 2.15, wx - 1.15 + k * 0.85, 0.6, wz + 2.5, rgb(c));
    const fx = wx + 5.5, fz = wz - 1;
    for (const [dx, h] of [[-2.4, 1.6], [2.4, 1.6], [-2.4, 2.8], [2.4, 2.8]]) box(fx + dx - 0.07, 0, fz + (h > 2 ? -1.1 : 1.1) - 0.07, fx + dx + 0.07, h, fz + (h > 2 ? -1.1 : 1.1) + 0.07, rgb(0x9aa0a8));
    for (let a = 0; a < M(5); a++) for (let b = 0; b < M(2.4); b++) {
      const y = M(1.6) + Math.round(b * 0.5), z = M(fz + 1.2) - b, x = M(fx - 2.5) + a;
      if (a < M(2.6)) g.set(x, y, z, mod(a, 6) === 0 || mod(b, 5) === 0 ? rgb(0xb8c0cc) : rgb(0x1a2f66));
      else if (mod(b, 5) === 0 || mod(a, 10) === 0) g.set(x, y, z, rgb(0x9aa0a8));
    }
    box(fx + 2.8, 0, fz + 1.6, fx + 4.2, 0.6, fz + 2.6, rgb(0xa8845a));
    for (let k = 0; k < 3; k++) box(fx + 2.85, 0.6 + k * 0.08, fz + 1.65, fx + 4.15, 0.66 + k * 0.08, fz + 2.55, rgb(0x1a2f66));
    for (let k = 0; k < 10; k++) box(fx + 0.4, k * 0.3, fz + 1.9 + k * 0.05, fx + 0.9, k * 0.3 + 0.06, fz + 1.96 + k * 0.05, rgb(0xb8b0a0));
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(wx - 5 + dx - 0.07, 0, wz - 1 + dz - 0.07, wx - 5 + dx + 0.07, 3.2, wz - 1 + dz + 0.07, rgb(0x8a9098));
    box(wx - 5.8, 3.2, wz - 1.8, wx - 4.2, 3.35, wz - 0.2, rgb(0x8a9098));
    cyl(wx - 5, 3.35, wz - 1, 0.75, 1.3, (a, b, t) => rgb(t % 4 ? 0xe07a1a : 0xc86a14));
    // the public bathrooms (MCK) Komodo Water built beside the well
    const mx = 6.5, mz = IZ - 10;
    box(mx - 2.4, 0, mz - 1.4, mx + 2.4, 2.5, mz + 1.4, (x, y) => (y < M(1.1) ? (mod(y, 2) ? rgb(0xd8ecf4) : rgb(0xc8e0ec)) : rgb(0xf2f4f6)));
    for (let k = 0; k < 3; k++) box(mx - 1.9 + k * 1.45, 0.1, mz + 1.4, mx - 1.0 + k * 1.45, 2.0, mz + 1.46, rgb(0x2a7ab8));
    box(mx - 2.7, 2.5, mz - 1.8, mx + 2.7, 2.62, mz + 1.8, (x) => (mod(x, 3) ? rgb(0xb8bec8) : rgb(0x9aa0a8)));
    cyl(mx + 1.4, 2.62, mz - 0.6, 0.5, 0.8, rgb(0xe07a1a));
    // a kiosk under a striped awning
    {
      const x = -15, z = IZ - 7;
      box(x - 1.6, 0, z - 1.2, x + 1.6, 2.3, z + 1.0, (xx, y) => rgb(mod(y, 3) ? 0x8ad0c8 : 0x7ac0b8));
      box(x - 1.5, 0.9, z + 1.0, x + 1.5, 1.0, z + 1.5, rgb(0x7a5432));
      for (let k = 0; k < 6; k++) box(x - 1.35 + k * 0.48, 1.0, z + 1.1, x - 1.05 + k * 0.48, 1.25, z + 1.4, rgb([0xe0283a, 0xf2c230, 0x2aa860, 0x2a7ab8, 0xf07a1a, 0xe04a8a][k]));
      for (let t = 0; t < 6; t++) box(x - 1.9, 2.3 - t * 0.06, z + 0.9 + t * 0.2, x + 1.9, 2.36 - t * 0.06, z + 1.1 + t * 0.2, (xx) => (mod(xx, 4) < 2 ? rgb(0x2a7ab8) : rgb(0xf4f4f4)));
      for (const sx of [-1.8, 1.8]) box(x + sx - 0.05, 0, z + 2.0, x + sx + 0.05, 2.0, z + 2.1, rgb(0x6a4a2a));
    }
    // the red and white on its pole, and a small mosque with a green dome
    box(1.2, 0, IZ - 5.4, 1.32, 6.5, IZ - 5.28, rgb(0xd8dce0));
    box(1.32, 5.4, IZ - 5.4, 3.2, 5.95, IZ - 5.3, rgb(0xe0102a)); box(1.32, 4.85, IZ - 5.4, 3.2, 5.4, IZ - 5.3, rgb(0xf8f8f8));
    {
      const x = 30, z = IZ - 9.5;
      box(x - 2, 0, z - 2, x + 2, 2.6, z + 2, (xx, y) => (y < M(0.5) ? rgb(0x9aa0a8) : rgb(0xf2f4ec)));
      box(x - 2.3, 2.6, z - 2.3, x + 2.3, 2.85, z + 2.3, rgb(0x2a8a4a));
      ball(x, 3.6, z, 1.3, rgb(0x2a9a54));
      box(x - 0.05, 4.8, z - 0.05, x + 0.05, 5.4, z + 0.05, rgb(0xf2c230));
      box(x - 0.5, 0.1, z + 2.0, x + 0.5, 2.0, z + 2.06, rgb(0x5a3a22));
    }
    // fish drying on racks, and a wooden jetty out into the sea
    for (const rx of [-24, 14]) {
      for (const dx of [-1.2, 1.2]) for (const dz of [-0.5, 0.5]) box(rx + dx - 0.05, 0, IZ - 14 + dz - 0.05, rx + dx + 0.05, 0.9, IZ - 14 + dz + 0.05, rgb(0x6a4a2a));
      box(rx - 1.3, 0.9, IZ - 14.6, rx + 1.3, 0.95, IZ - 13.4, rgb(0xa8845a));
      for (let k = 0; k < 8; k++) box(rx - 1.1 + k * 0.3, 0.95, IZ - 14.3, rx - 0.95 + k * 0.3, 1.0, IZ - 13.7, rgb(k % 2 ? 0xc8c0b0 : 0xb0a898));
    }
    for (let z = -16; z > -30; z -= 0.6) box(19, 0.4, IZ + z - 0.25, 21, 0.5, IZ + z + 0.25, rgb(mod(Math.round(z * 2), 2) ? 0x8a6a44 : 0x7a5a38));
    for (let z = -17; z > -30; z -= 3) for (const x of [19, 20.9]) box(x, -1, IZ + z - 0.1, x + 0.12, 0.45, IZ + z + 0.1, rgb(0x5a3a22));
    // boats: two drawn up on the beach, two moored by the jetty, one out on the water
    boat(-30, IZ - 15.4, 0x2a7ab8, 0xf2c230, false); boat(-6, IZ - 15.2, 0xf4f4f4, 0xe0283a, false);
    boat(17.2, IZ - 22, 0xe0283a, 0xf4f4f4, true); boat(23, IZ - 26, 0x2aa860, 0xf2c230, true); boat(-16, IZ - 30, 0xf2c230, 0x2a7ab8, true);
    // the kampung's houses, palms and flowers, and the komodo at its gate
    for (const [x, z, wall, trim] of [[-32, -9.5, 0x8ac8e8, 0x2a5a8a], [-23.5, -10.5, 0xf0c8d0, 0x8a3a4a], [16, -9.5, 0x9ad8a8, 0x2a6a3a], [23.5, -10.5, 0xf2e08a, 0x8a6a2a]]) house(x, IZ + z, wall, trim);
    for (const [x, z, h, l] of [[-36, -13, 7.5, 0.7], [-27, -14.5, 8.5, -0.6], [-11, -14, 8, 0.5], [9, -14.5, 8.4, -0.5], [27, -14, 7.6, 0.6], [34, -15, 8.6, -0.4]]) coco(x, IZ + z, h, l);
    for (const [x, z, h] of [[-19, -13.5, 7], [-2, -14, 7.5], [4, -13, 6.6], [31, -14, 6.8], [-37, -12.5, 6.5]]) lontar(x, IZ + z, h); // along the beach, clear of the camera's line
    for (const [x, z] of [[-27.5, -5], [-12, -4.8], [20, -5.2], [4.5, -5.2]]) bougainvillea(x, IZ + z);
    komodo(-35, IZ - 4.6, 0.4, true); // the gate
    komodo(33.5, IZ - 13, -2.2, false); // and a real one, ambling past the beach
    // its people: workers putting up the panels, Komodo Water's engineer at the pump, women in hijab at the taps with
    // jerrycans, children in school red and white, a fisherman up from the jetty with his catch, an elder in a peci
    fig(fx - 1.2, fz + 2.2, 1, { cloth: 0x2a4a8a, legs: 0x2a2a3a, vest: 1, vestColor: 0xf07a1a, hardhat: 0xf2c230, arms: 'high', skin: 4 }, { pumpDown: 1 }, { rate: 1.1 });
    walker([[fx + 3.6, fz + 3.4], [fx - 0.8, fz + 3.4]], { cloth: 0x2a4a8a, legs: 0x2a2a3a, vest: 1, vestColor: 0xf07a1a, hardhat: 0xf4f4f4, arms: 'head', carry: 'panel', skin: 3 }, { speed: 0.4 });
    fig(wx + 1.9, wz + 0.6, 3, { cloth: 0x1a6ab0, legs: 0x2a2a3a, cap: 0x1a6ab0, arms: 'forward', skin: 3 }, { arms: 'high' }, { rate: 0.4 });
    fig(wx - 0.8, wz + 2.9, 1, { cloth: 0x3a8a6a, print: 0xf0e0a0, dress: 1, hijab: 0xf4f0e6, arms: 'cup', skin: 4 }, { arms: 'forward' }, { rate: 0.6 });
    fig(wx + 0.9, wz + 3.0, 1, { cloth: 0x8a3a5a, print: 0xe8c070, dress: 1, hijab: 0x2a3a6a, arms: 'cup', skin: 3 }, { arms: 'forward' }, { rate: 0.5, phase: 0.7 });
    walker([[-16, IZ - 6.4], [-5, IZ - 6.4]], { kid: 1, cloth: 0xf4f4f4, legs: 0xd02a2a, shorts: 1, skin: 4 }, { speed: 1.1 });
    walker([[-17.2, IZ - 7.0], [-6.2, IZ - 7.0]], { kid: 1, cloth: 0xf4f4f4, legs: 0xd02a2a, dress: 1, hijab: 0xf4f4f4, skin: 3 }, { speed: 1.1 });
    walker([[18, IZ - 15.4], [9, IZ - 7.2]], { cloth: 0x3a5a8a, legs: 0x5a3a2a, cap: 0xe0e0d8, arms: 'head', carry: 'basin', skin: 4 }, { speed: 0.5 });
    fig(-12.6, IZ - 5.2, 0, { cloth: 0x8a4a2a, print: 0x3a2a1a, legs: 0x3a2a2a, kameez: 1, cap: 0x1a1a1a, moustache: 1, skin: 3 }, { arms: 'forward' }, { rate: 0.35 });
  }
  return { props: g, people: pg, figs };
}

export function buildDesert() {
  return { sand: buildSand(), indoGround: buildIndoGround(), ...buildProps() };
}
