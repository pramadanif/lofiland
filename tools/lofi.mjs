// Lofi the Yeti as a voxel model, matched to the 4-view reference sheet.
// Units are voxels; +y is up, +z is the direction Lofi faces. The figure is
// ~76 voxels tall and mirror-symmetric about x = 0 (except the smirk).
import { VoxelGrid, noise3, rand3 } from './voxel.mjs';

export const PALETTE = {
  fur: [238, 240, 244],
  furShade: [230, 234, 240],
  blue: [134, 192, 230],
  blueDark: [62, 118, 182],
  blueLight: [138, 196, 234],
  eyeWhite: [246, 246, 246],
  pupil: [20, 20, 24],
  nostril: [58, 104, 164],
};

const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

// Approximate signed distance (in voxels) to an axis-aligned ellipsoid.
function ellipsoid(p, c, r) {
  const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
  const k = len3(dx / r[0], dy / r[1], dz / r[2]);
  if (k === 0) return -Math.min(...r);
  return len3(dx, dy, dz) * (1 - 1 / k);
}

// Same, for a superellipsoid (exponent e > 2 gives fuller, boxier shapes).
function superEllipsoid(p, c, r, e) {
  const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
  const k = (Math.abs(dx / r[0]) ** e + Math.abs(dy / r[1]) ** e + Math.abs(dz / r[2]) ** e) ** (1 / e);
  if (k === 0) return -Math.min(...r);
  return len3(dx, dy, dz) * (1 - 1 / k);
}

// Distance to a tapered capsule from a (radius ra) to b (radius rb).
function capsule(p, a, b, ra, rb) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
  const q = [a[0] + ab[0] * t - p[0], a[1] + ab[1] * t - p[1], a[2] + ab[2] * t - p[2]];
  return len3(...q) - (ra + (rb - ra) * t);
}

// Fur in big hanging layers, like the reference: each ~5-unit band flares out
// at its lower edge (overlapping shingles of hair) with only broad, gentle
// clumping, so the surface reads as a few large tufts rather than noise.
function fur(p, amp = 1.2) {
  const [x, y, z] = p;
  const clumps = noise3(x * 0.22, y * 0.16, z * 0.22, 11);
  const band = (y + 2 * noise3(x * 0.12, 0.5, z * 0.12, 13)) / 5;
  const shingle = 1 - (band - Math.floor(band));
  return amp * (0.45 * clumps + 0.75 * shingle - 0.3);
}

const lerpTable = (table, v) => {
  if (v <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    if (v <= table[i][0]) {
      const [a, va] = table[i - 1], [b, vb] = table[i];
      return va + ((v - a) / (b - a)) * (vb - va);
    }
  }
  return table[table.length - 1][1];
};

// ------------------------------------------------------------------ face

// Half-width of the blue face mask at height y. Feature heights below were
// measured off the reference sheet: face 45.2..64.8, brow 61.1, eyes 56.8,
// nose bulb 54.1, mouth 50.3.
const FACE_HALF_W = [
  [44, 0], [44.6, 7], [46, 10], [48, 11], [49.4, 11.2], [53, 11.2], [56, 11.2],
  [59, 10.6], [61.5, 9.9], [63.5, 8.6], [65, 6.4], [65.8, 3], [66.1, 0],
];

function inFaceMask(x, y) {
  const top = 65.5 + 0.6 * noise3(x * 0.55, 3.3, 0, 21);
  if (y > top) return false;
  return Math.abs(x) < lerpTable(FACE_HALF_W, y);
}

// Base surface of the face (z): curves back towards the sides and edges, with
// the muzzle (nose-to-chin) pushed forward.
function facePlane(x, y) {
  const muzzle = 1.3 * Math.max(0, 1 - ((y - 50.5) / 5.5) ** 2) * Math.max(0, 1 - (x / 9.5) ** 2);
  const vy = y > 57 ? ((y - 57) / 8) ** 2 * 4 : ((57 - y) / 11) ** 2 * 3;
  return 15.8 - 3.2 * (x / 11) ** 2 - vy + muzzle;
}

const SMIRK = (x) => 50.3 + (x > 3 ? (x - 3) * 0.32 : 0) - (x < -6 ? (-6 - x) * 0.12 : 0);

// Returns { h, color } — relief height above the face surface and the colour
// of the outermost voxel at (x, y).
function faceRelief(x, y) {
  const ax = Math.abs(x);
  const { blue, blueDark, blueLight, eyeWhite, pupil, nostril } = PALETTE;

  // nostrils at the lower corners of the bulb
  for (const sx of [-1, 1]) {
    if (len3(x - sx * 2.2, (y - 52.8) * 1.5, 0) < 1.05) return { h: 2.2, color: nostril };
  }
  // broad nose bulb
  const nb = len3(x / 5.0, (y - 54.0) / 2.2, 0);
  if (nb < 1) return { h: 3.4 + (1 - nb) * 1.8, color: blue };
  // bridge widening from the brow down to the bulb
  if (y >= 55.5 && y < 60.4 && ax < 1.4 + (60.4 - y) * 0.55) return { h: 1.6 + (60.4 - y) * 0.45, color: blue };

  // eyes: a sleepy slit under a heavy lid; the pupil hangs from the lid
  const xe = 6.0, ehw = 3.6;
  const ex = ax - xe;
  if (Math.abs(ex) <= ehw) {
    const yb = 55.0 + 1.1 * (Math.abs(ex) / ehw) ** 2; // almond: lower contour curves up at the corners
    const yt = 58.0;
    if (y >= yb && y < yt) {
      // pupil: a half-disc hanging from the lid, nudged toward the nose
      const isPupil = Math.hypot((ax - 5.6) / 1.6, (y - 58) / 1.9) < 1;
      return { h: -0.8, color: isPupil ? pupil : eyeWhite };
    }
    if (y >= yt && y < 59.8) return { h: 1.5, color: blue }; // upper lid
    if (y >= yb - 0.9 && y < yb) return { h: 0.6, color: blue }; // lower lid
  }

  // thick brow ridge, dipping slightly toward the centre
  const by = 61.1 + 0.1 * Math.max(0, ax - 2);
  if (ax < 10.4 && Math.abs(y - by) <= 1.25) return { h: 2.5, color: blue };
  if (ax < 1.6 && y > 59.5 && y < 62.2) return { h: 1.7, color: blue };

  // two lip lines: under the nose and the smirking mouth
  const ym = SMIRK(x);
  if (x > -10.2 && x < 10.8) {
    if (Math.abs(y - ym) < 0.55) return { h: -0.3, color: blueDark };
    if (y > ym && y < ym + 1.6) return { h: 1.6, color: blue }; // upper lip
    if (y >= ym + 1.6 && y < ym + 2.3) return { h: 0.9, color: blue }; // groove under the nose
    if (y < ym && y >= ym - 1.6) return { h: 1.9, color: blue }; // lower lip
  }
  if (y < ym && y >= 44) {
    const chin = 1.2 + 0.8 * Math.max(0, 1 - ax / 8);
    return { h: chin, color: blue };
  }
  // cheeks
  if (ax > 7.2 && y > 48 && y < 56) return { h: 0.9, color: blueLight };
  return { h: 0.2, color: blue };
}

// ------------------------------------------------------------------ body

// Concentric fur rings around a point on a surface (u across, v up, depth w
// into the free side); returns how much to grow the surface there.
function swirl(u, v, w, radius) {
  if (w < 0) return 0;
  const r = Math.hypot(u * 0.9, v) + 0.5 * Math.min(Math.abs(u), Math.abs(v));
  const fade = Math.max(0, 1 - r / radius) * Math.min(1, w / 4);
  return fade * (r < 2 ? 0.7 : (r / 3.6) % 1 < 0.4 ? 0.4 : 0);
}

function bodyField(p) {
  const [x, y, z] = p;
  const ax = Math.abs(x);
  const side = x < 0 ? -1 : 1;
  const ps = [ax, y, z]; // mirrored point for symmetric limbs

  let d = Infinity;
  // torso (crotch ~16, shoulders ~46) + forward belly + shoulder yoke
  d = Math.min(d, ellipsoid(p, [0, 29.5, -1], [18.5, 15, 14]));
  d = Math.min(d, ellipsoid(p, [0, 24.5, 1.5], [17, 10.5, 13.5]));
  d = Math.min(d, ellipsoid(p, [0, 23.5, -4], [15.5, 9, 11.5])); // seat
  d = Math.min(d, ellipsoid(p, [0, 43, -1.5], [14, 5, 11]));
  // belly swirl: concentric diamond terraces on the front of the belly
  if (z > 4 && y > 16 && y < 40 && ax < 13) {
    const r = Math.hypot(ax * 0.85, y - 29) + 0.6 * Math.min(ax, Math.abs(y - 29));
    const fade = Math.max(0, 1 - r / 13) * Math.min(1, (z - 4) / 4);
    d -= fade * (r < 2 ? 0.8 : (r / 3.6) % 1 < 0.4 ? 0.45 : 0);
  }
  d -= swirl(ax, y - 31, -z - 8, 12);
  // arms (shoulder -> elbow -> wrist), hanging wide of the belly
  d = Math.min(d, capsule(ps, [15.5, 41.5, -1], [25, 30.5, 0], 7.0, 6.3));
  d = Math.min(d, capsule(ps, [25, 30.5, 0], [30, 21.5, 1.2], 6.3, 5.0));
  // legs
  d = Math.min(d, capsule(ps, [7.8, 17, -0.5], [8.4, 5.5, 0.5], 6.6, 6.3));
  // ankle fringe
  d = Math.min(d, capsule(ps, [8.5, 6.5, 0.5], [8.7, 4, 1], 6.8, 6.6));
  return { d, side };
}

function headField(p) {
  const [x, y, z] = p;
  let d = superEllipsoid(p, [0, 59.5, -1], [16.5, 14.8, 15.5], 2.5);
  d -= swirl(Math.abs(x), y - 62, -z - 8, 10);
  d = Math.min(d, ellipsoid([Math.abs(x), y, z], [12.5, 51, 3], [6, 6.5, 7])); // cheek fur
  // spiky tufts on the crown
  if (y > 67) {
    const k = Math.min(1, (y - 67) / 6) * Math.max(0, 1 - Math.abs(x) / 13);
    d -= 2.8 * k * Math.max(0, noise3(x * 0.45, 0.5, z * 0.45, 31));
  }
  return d;
}

function hand(p) {
  // blue hand hanging at the wrist; palm faces the body
  const [ax, y, z] = [Math.abs(p[0]), p[1], p[2]];
  const lx = ax - 30.4;
  if (Math.abs(lx) <= 3.1 && y >= 11 && y < 19.5 && z >= -2.5 && z < 5) {
    const corner = (y < 12 || y >= 18.5) && (z < -1.5 || z >= 4);
    return !corner && !(Math.abs(lx) > 2.2 && (z < -1.5 || z >= 4));
  }
  // fingers: three stubby digits pointing down
  if (Math.abs(lx) <= 2.2 && y >= 8 && y < 11) {
    for (const fz of [-0.5, 2, 4.5]) if (z >= fz - 1.6 && z < fz) return true;
  }
  // thumb towards the front, on the inner side
  if (lx >= -3.1 && lx < -0.5 && y >= 10.5 && y < 15 && z >= 5 && z < 6.8) return true;
  return false;
}

function foot(p) {
  const [ax, y, z] = [Math.abs(p[0]), p[1], p[2]];
  const cx = 8.8;
  const lx = ax - cx;
  if (y < 0 || Math.abs(lx) > 6) return false;
  const top = z < 3 ? 4.6 : 4.6 - (z - 3) * 0.22;
  if (y >= top) return false;
  if (z < -5.5 || z > 9.5) return false;
  // round the heel and toe corners
  if (z < -4 && Math.abs(lx) > 4.2) return false;
  if (z > 8 && Math.abs(lx) > 4.6) return false;
  // toe gaps
  if (z > 6.5 && y > 0.8) {
    for (const g of [-3, 0, 3]) if (Math.abs(lx - g) < 0.45) return false;
  }
  return true;
}

// Cupped ear, rotated ~35 degrees to face forward-outward.
const EAR_C = Math.cos(0.6), EAR_S = Math.sin(0.6);
function ear(p) {
  const [ax, y, z] = [Math.abs(p[0]), p[1], p[2]];
  const dx = ax - 16.6, dz = z - 0.8;
  const u = dx * EAR_C + dz * EAR_S; // along the ear normal
  const v = -dx * EAR_S + dz * EAR_C; // across the ear
  if (u < -2 || u > 2.6) return null;
  const r = Math.hypot((y - 60.3) / 4.5, v / 3.7);
  if (r > 1) return null;
  if (r < 0.6 && u > 1.6) return null; // bowl
  return r < 0.6 && u > 0.6 ? PALETTE.blueDark : PALETTE.blueLight;
}

// clean white fur; the baked AO does the shading, as in the reference
function furColor() {
  return PALETTE.fur;
}

// S voxels per design unit: the design above is ~76 units tall. The
// reference's blocks are ~5.7 px on a ~520 px tall figure, i.e. ~90 voxels
// tall, so S = 1.2.
export const LOFI_RES = 1.2;

export function buildLofi(S = LOFI_RES) {
  const g = new VoxelGrid();
  const fill = (x, y, z, c) => g.set(x, y, z, c);
  const rng = (a, b) => [Math.floor(a * S), Math.ceil(b * S)];
  const [x0, x1] = rng(-37, 37), [y0, y1] = rng(0, 82), [z0, z1] = rng(-18, 24);
  for (let x = x0; x < x1; x++)
    for (let y = y0; y < y1; y++)
      for (let z = z0; z < z1; z++) {
        const p = [(x + 0.5) / S, (y + 0.5) / S, (z + 0.5) / S];
        const [px, py, pz] = p;

        if (foot(p) || hand(p)) {
          fill(x, y, z, PALETTE.blue);
          continue;
        }
        const earColor = ear(p);
        if (earColor) {
          fill(x, y, z, earColor);
          continue;
        }

        // face: geometry in front of the head is owned entirely by the relief
        if (inFaceMask(px, py)) {
          const zf = facePlane(px, py);
          if (pz > zf - 3) {
            const { h, color } = faceRelief(px, py);
            const front = zf + h;
            if (pz < front) fill(x, y, z, pz >= front - 1 / S ? color : PALETTE.blue);
            continue;
          }
        }

        const head = headField(p);
        const { d: body } = bodyField(p);
        const amp = py < 9 ? 0.6 : 0.95;
        if (Math.min(head, body) < fur(p, amp)) fill(x, y, z, furColor(x, y, z));
      }

  // Hanging tufts: fur voxels with nothing beneath sometimes droop 1-3 voxels,
  // giving the jagged lower edges seen on the arms, belly and jaw line.
  const drips = [];
  for (const [x, y, z, c] of g.entries()) {
    if (c !== PALETTE.fur && c !== PALETTE.furShade) continue;
    if (g.has(x, y - 1, z) || y < 10 * S) continue;
    const n = noise3(x * 0.3 / S, y * 0.12 / S, z * 0.3 / S, 41);
    if (n < 0.3) continue;
    const len = n > 0.55 && rand3(x, y, z, 42) > 0.4 ? 2 : 1; // chunky 1-2 block points
    for (let k = 1; k <= len; k++) drips.push([x, y - k, z, c]);
  }
  for (const [x, y, z, c] of drips) if (!g.has(x, y, z)) fill(x, y, z, c);
  return g;
}

// ------------------------------------------------------------------ NPCs
// The Flurry: Lofi's friends share one low-res mesh. Each voxel's vertex
// alpha tags which part it belongs to, so the viewer can recolour fur, face
// and accessories per instance in the shader (one draw call for a crowd).
export const NPC_TAG = { fur: 255, skin: 200, accent: 140, fixed: 60 };

const SKIN = new Set([PALETTE.blue, PALETTE.blueDark, PALETTE.blueLight, PALETTE.nostril]);
const FUR = new Set([PALETTE.fur, PALETTE.furShade]);
const TRIM = [246, 246, 246];
const ACCENT = [220, 220, 220]; // neutral base, tinted per instance

// Santa hat (brim, cone leaning to one side, pompom) and a scarf with a tail.
function accessory(p) {
  const [x, y, z] = p;
  const hx = x, hz = z + 1; // head axis
  // hat brim: a thick white ring sitting on the crown
  const rr = Math.hypot(hx / 16.2, hz / 15.2);
  if (y >= 68 && y < 71.5 && rr > 0.82 && rr < 1.08) return [...TRIM, NPC_TAG.fixed];
  // hat cone, leaning towards +x as it rises
  if (y >= 71.5 && y < 88) {
    const t = (y - 71.5) / 16.5;
    const cx = t * t * 9, r = 14.5 * (1 - t) + 1.5;
    if (Math.hypot(hx - cx, hz) < r) return [...ACCENT, NPC_TAG.accent];
  }
  if (Math.hypot(hx - 9.5, y - 88.5, hz) < 3.2) return [...TRIM, NPC_TAG.fixed]; // pompom
  // scarf ring round the neck and a tail hanging down the chest
  const sr = Math.hypot(x / 15.2, (z + 1.5) / 13.4);
  if (y >= 40 && y < 45 && sr > 0.86 && sr < 1.1) return [...ACCENT, NPC_TAG.accent];
  if (x > 4 && x < 9 && y >= 30 && y < 41 && z > 9 && z < 13.5) return [...ACCENT, NPC_TAG.accent];
  return null;
}

export function buildNpc(S = 0.75, { hat = false } = {}) {
  const base = buildLofi(S);
  const g = new VoxelGrid();
  for (const [x, y, z, c] of base.entries()) {
    const tag = FUR.has(c) ? NPC_TAG.fur : SKIN.has(c) ? NPC_TAG.skin : NPC_TAG.fixed;
    g.set(x, y, z, [...c, tag]);
  }
  if (hat) {
    const [x0, x1] = [Math.floor(-20 * S), Math.ceil(20 * S)];
    for (let x = x0; x < x1; x++)
      for (let y = Math.floor(28 * S); y < Math.ceil(93 * S); y++)
        for (let z = Math.floor(-18 * S); z < Math.ceil(16 * S); z++) {
          const a = accessory([(x + 0.5) / S, (y + 0.5) / S, (z + 0.5) / S]);
          if (a) g.set(x, y, z, a);
        }
  }
  return g;
}

// The player's Lofi, tagged the same way so the game can dress him as the
// player's Mystic Yeti (src/game/fun/look.js): fur on the head, the body
// (torso and arms, where a shirt goes) and the legs carry their own tags, so
// an outfit can recolour the body and legs while the fur colour does the rest.
export const LOFI_TAG = { fur: 255, skin: 200, legs: 120, body: 100, fixed: 60 };

export function buildLofiTagged(S = LOFI_RES) {
  const base = buildLofi(S);
  const g = new VoxelGrid();
  for (const [x, y, z, c] of base.entries()) {
    const py = (y + 0.5) / S;
    const tag = FUR.has(c) ? (py < 16 ? LOFI_TAG.legs : py < 45 ? LOFI_TAG.body : LOFI_TAG.fur) : SKIN.has(c) ? LOFI_TAG.skin : LOFI_TAG.fixed;
    g.set(x, y, z, [...c, tag]);
  }
  return g;
}

// The Guardian Lofi, the statue in the Lofi Big Top: Lofi as a golden
// guardian (after the Lofi art the community loves): a gold crown-mask over
// the brow and round the glowing eyes, with flame-like spikes, white horns
// and a water-drop jewel; a cream face, a white mane; gold pauldrons with
// spiral medallions, a gold chest plate and a long white cape. Built on
// Lofi's own shape like buildSanta: his voxels recoloured, armour and cape
// added round him.
export function buildGuardian(S = 1) {
  const GOLD = [255, 192, 46], GOLD2 = [228, 146, 24], GOLDL = [255, 230, 128];
  const CREAM = [255, 236, 196], CREAM2 = [226, 190, 138], FURW = [255, 254, 250], FURW2 = [240, 238, 232];
  const GLOW = [255, 253, 228], WHITE = [252, 252, 248], DROP = [150, 214, 248], CAPE = [250, 249, 244], CAPE2 = [222, 224, 234];
  const base = buildLofi(S);
  const g = new VoxelGrid();
  const U = (v) => (v + 0.5) / S;
  const front = new Map(); // frontmost voxel (z) of each (x, y) column
  for (const [x, y, z] of base.entries()) { const k = x * 8192 + y; if (!(front.get(k) >= z)) front.set(k, z); }
  const nose = (px, py) => len3(px / 5.2, (py - 54) / 2.4, 0) < 1;
  for (const [x, y, z, c] of base.entries()) {
    const px = U(x), py = U(y), ax = Math.abs(px);
    let col = c;
    if (c === PALETTE.eyeWhite || c === PALETTE.pupil) col = GLOW; // the eyes glow
    else if (SKIN.has(c)) {
      const mask = py > 55.6 && py < 62.6 && !nose(px, py) && (ax > 1.4 || py > 59.5) && ax < 11; // brow and eye band, coming to a point over the nose
      if (py < 30 && ax > 20) col = CREAM; // hands
      else if (py < 12) col = GOLD2; // feet: gold sabatons
      else if (mask) col = rand3(x, y, z, 71) > 0.85 ? GOLD2 : GOLD;
      else col = c === PALETTE.blueDark || c === PALETTE.nostril ? CREAM2 : CREAM;
    } else if (FUR.has(c)) {
      const arm = (py < 20 && ax > 20) || (py >= 20 && py < 44 && ax > 17.5);
      const chest = !arm && py >= 27 && py < 44 && ax < 11 - (44 - py) * 0.12 && z >= front.get(x * 8192 + y) - 2;
      if (chest) {
        // the chest plate: gold with raised scroll lines and a diamond in the middle
        const r = Math.hypot(ax * 0.9, py - 37);
        col = Math.abs(ax) + Math.abs(py - 39) < 2.2 ? GOLDL : (r % 3.2) < 0.9 ? GOLD2 : GOLD;
      } else col = rand3(x, y, z, 72) > 0.8 ? FURW2 : FURW; // the white mane and fur
    }
    g.set(x, y, z, col);
  }
  const put = (fn, [xa, xb], [ya, yb], [za, zb], { over = true } = {}) => {
    for (let x = Math.floor(xa * S); x < Math.ceil(xb * S); x++)
      for (let y = Math.floor(ya * S); y < Math.ceil(yb * S); y++)
        for (let z = Math.floor(za * S); z < Math.ceil(zb * S); z++) {
          if (!over && g.has(x, y, z)) continue;
          const col = fn(U(x), U(y), U(z), x, y, z);
          if (col) g.set(x, y, z, col);
        }
  };
  // pauldrons: gold shells over the shoulders, ridged, with a spiral medallion on the front
  for (const sd of [-1, 1]) {
    put((px, py, pz, x, y, z) => {
      const d = ellipsoid([px, py, pz], [sd * 18.5, 42.5, -0.5], [9, 6.8, 9.5]);
      if (d < -0.8 || d > 1.2 || py < 37) return null;
      const mx = px - sd * 20.5, my = py - 41;
      if (pz > 4 && Math.hypot(mx, my) < 3.6) { const a = Math.atan2(my, mx) + Math.hypot(mx, my) * 1.7; return Math.sin(a * 2) > 0.3 ? GOLDL : GOLD2; }
      return (py * 0.8) % 2.4 < 0.7 ? GOLD2 : GOLD;
    }, sd < 0 ? [-30, -8] : [8, 30], [36, 52], [-12, 11]);
    // two flared points rising off each pauldron
    for (const [bx, tx, ty] of [[14, 17, 56], [20, 26, 53]])
      put((px, py, pz) => (capsule([px, py, pz], [sd * bx, 46, -1], [sd * tx, ty, -2], 2.2, 0.5) < 0 ? GOLD : null), sd < 0 ? [-30, -10] : [10, 30], [44, 58], [-6, 3]);
  }
  // the crown: a band round the head's front, a centre spike with the water-drop jewel, flame spikes and horns
  const head = (p) => superEllipsoid(p, [0, 59.5, -1], [16.5, 14.8, 15.5], 2.5);
  put((px, py, pz) => { const d = head([px, py, pz]); return d > -0.3 && d < 0.9 && py > 63.5 && py < 67 && pz > -2 ? ((px + 40) % 3 < 0.8 ? GOLD2 : GOLD) : null; }, [-19, 19], [62, 70], [-6, 17]);
  put((px, py, pz) => {
    if (pz < 9.5 || pz > 12.5 || py < 64 || py > 84) return null;
    const w = 4.6 * (1 - (py - 64) / 20) ** 0.8;
    if (Math.abs(px) > w) return null;
    const drop = len3(px / 2.1, (py - 69.5) / 2.1, 0) < 1 || (py > 69.5 && py < 74 && Math.abs(px) < 2 * (1 - (py - 69.5) / 4.5));
    if (drop && pz > 11.5) return Math.abs(px) < 1 && py > 70 && py < 72 ? WHITE : DROP;
    return Math.abs(px) > w - 1 ? GOLD2 : GOLD;
  }, [-7, 7], [63, 86], [8, 13]);
  for (const sd of [-1, 1]) {
    for (const [bx, by, bz, tx, ty, tz, r] of [[5, 66, 11, 9, 80, 9, 1.9], [10, 66, 7, 16, 78, 5, 1.7], [14, 64, 1, 21, 73, 0, 1.5]])
      put((px, py, pz) => (capsule([px, py, pz], [sd * bx, by, bz], [sd * tx, ty, tz], r, 0.35) < 0 ? GOLD : null), sd < 0 ? [-24, -2] : [2, 24], [62, 82], [-3, 14]);
    put((px, py, pz) => (capsule([px, py, pz], [sd * 11, 70, 3], [sd * 15, 86, 1], 1.7, 0.3) < 0 ? WHITE : null), sd < 0 ? [-18, -8] : [8, 18], [68, 88], [-2, 6]);
  }
  // the cape, hanging behind from the shoulders and flaring a little, in soft folds
  put((px, py, pz) => {
    const zc = -16.2 - (46 - py) * 0.04, half = 13.5 + (46 - py) * 0.16;
    if (py < 2 || py > 46 || Math.abs(px) > half || pz < zc - 1.6 || pz > zc) return null;
    return Math.floor((px + 40) / 3) % 2 ? CAPE2 : CAPE;
  }, [-22, 22], [2, 47], [-20, -14], { over: false });
  return g;
}

// Santa Lofi for the plaza statue: red coat with a white hem, placket and
// cuffs, black belt with a gold buckle, Santa hat and a white fur collar.
export function buildSanta(S = 1) {
  const RED = [204, 36, 46], RED2 = [176, 28, 38], WHITE = [250, 250, 250], BELT = [32, 30, 36], GOLD = [244, 186, 52];
  const base = buildLofi(S);
  const g = new VoxelGrid();
  for (const [x, y, z, c] of base.entries()) {
    let col = c;
    if (FUR.has(c)) {
      const px = (x + 0.5) / S, py = (y + 0.5) / S, pz = (z + 0.5) / S, ax = Math.abs(px);
      const arm = (py < 20 && ax > 20) || (py >= 20 && py < 44 && ax > 17.5);
      const shade = rand3(x, y, z, 51) > 0.8 ? RED2 : RED;
      if (arm) col = py < 24.5 ? WHITE : shade; // sleeve, fur cuff at the wrist
      else if (py >= 16 && py < 44) {
        if (py < 18.5) col = WHITE; // hem
        else if (py >= 26.5 && py < 29) col = ax < 2.6 && pz > 6 ? GOLD : BELT;
        else if (ax < 1.5 && pz > 6) col = WHITE; // front placket
        else col = shade;
      }
    }
    g.set(x, y, z, col);
  }
  const [x0, x1] = [Math.floor(-20 * S), Math.ceil(20 * S)];
  for (let x = x0; x < x1; x++)
    for (let y = Math.floor(28 * S); y < Math.ceil(93 * S); y++)
      for (let z = Math.floor(-18 * S); z < Math.ceil(16 * S); z++) {
        const a = accessory([(x + 0.5) / S, (y + 0.5) / S, (z + 0.5) / S]);
        if (!a) continue;
        const hatCone = a[3] === NPC_TAG.accent && (y + 0.5) / S > 46;
        g.set(x, y, z, hatCone ? RED : WHITE);
      }
  return g;
}

// The LOFI NEWS 24 anchor: Lofi in a navy suit, made by recolouring his own
// fur voxels (like buildSanta) so the suit follows his shape exactly: jacket
// and sleeves, a white shirt in a V at the neck with a red tie, darker
// lapels along the V, gold buttons, a pocket square, white shirt cuffs.
export function buildAnchor(S = LOFI_RES) {
  const NAVY = [34, 48, 92], NAVY2 = [28, 40, 80], LAPEL = [22, 30, 62], SHIRT = [244, 246, 250], TIE = [200, 32, 46], TIE2 = [170, 24, 38], GOLD = [236, 186, 60];
  const base = buildLofi(S);
  const g = new VoxelGrid();
  for (const [x, y, z, c] of base.entries()) {
    let col = c;
    if (FUR.has(c)) {
      const px = (x + 0.5) / S, py = (y + 0.5) / S, pz = (z + 0.5) / S, ax = Math.abs(px);
      const arm = (py < 20 && ax > 20) || (py >= 20 && py < 44 && ax > 17.5);
      const cloth = rand3(x, y, z, 61) > 0.85 ? NAVY2 : NAVY;
      if (arm) col = py < 23 ? SHIRT : cloth; // sleeve, shirt cuff at the wrist
      else if (py < 16) col = NAVY2; // trousers
      else if (py < 47) {
        const front = pz > 5;
        const v = py > 31 ? (py - 31) * 0.42 : -1; // half-width of the shirt's V opening
        if (front && ax < v) {
          const knot = py > 42.5 && ax < 2.3;
          col = knot || (ax < 1.7 - (44 - py) * 0.01 && py < 44) ? (rand3(x, y, z, 62) > 0.7 ? TIE2 : TIE) : SHIRT;
        } else if (front && v > 0 && ax < v + 1.6) col = LAPEL;
        else if (front && ax < 1.1 && (Math.abs(py - 27) < 0.9 || Math.abs(py - 22.5) < 0.9)) col = GOLD; // buttons
        else if (front && px < -6 && px > -10 && py > 35 && py < 37.5) col = SHIRT; // pocket square
        else col = cloth;
      }
    }
    g.set(x, y, z, col);
  }
  return g;
}

// The students of Lofi University (tools/university.mjs): Lofi's own shape in
// three outfits, tagged like the Flurry so one mesh dresses a whole crowd:
// fur and face take each student's colours, `cloth` is the gown, jacket or
// coat, `accent` the hood of their subject, the bag or the goggles.
//   grad    a black gown to the ankles with bell sleeves, white bands at the
//           neck, a hood lined in the subject's colour, a mortarboard
//   casual  a zipped jacket and a backpack
//   lab     a white coat, open at the front, and goggles pushed up
export const STUDENT_TAG = { fur: 255, skin: 200, cloth: 140, accent: 100, fixed: 60 };
export function buildStudent(kind, S = 0.8) {
  const T = STUDENT_TAG, base = buildLofi(S), g = new VoxelGrid(), U = (v) => (v + 0.5) / S;
  const CLOTH = [226, 226, 230, T.cloth], FOLD = [196, 196, 204, T.cloth], TRIM = [240, 240, 240, T.accent], TRIM2 = [205, 205, 205, T.accent];
  const WHITE = [246, 247, 250, T.fixed], GOLD = [246, 195, 74, T.fixed], DARK = [38, 44, 62, T.fixed], LENS = [150, 220, 250, T.fixed];
  const isArm = (x, y) => { const ax = Math.abs(x); return (y < 20 && ax > 20) || (y >= 20 && y < 44 && ax > 17.5); };
  for (const [x, y, z, c] of base.entries()) {
    const px = U(x), py = U(y), pz = U(z), ax = Math.abs(px);
    let col = [...c, SKIN.has(c) ? T.skin : FUR.has(c) ? T.fur : T.fixed];
    if (FUR.has(c) && py < 45.5) {
      const arm = isArm(px, py), fold = Math.floor((px + 60) / 3.4) % 2;
      if (kind === 'grad') col = arm ? CLOTH : py > 33 && pz > 5 && ax < (py - 33) * 0.4 ? WHITE : fold ? FOLD : CLOTH;
      else if (kind === 'lab') col = arm ? (py < 23 ? [...PALETTE.fur, T.fur] : CLOTH) : pz > 4 && ax < 3.4 + (py > 30 ? (py - 30) * 0.3 : 0) ? (py < 16 ? col : TRIM) : CLOTH;
      else if (py >= 16) col = arm && py < 23 ? TRIM : pz > 5 && ax < 0.9 ? WHITE : py < 18.5 ? TRIM : Math.abs(ax - 9) < 1.3 && py > 25 ? TRIM : CLOTH; // hem, cuffs, zip, straps
    }
    g.set(x, y, z, col);
  }
  const add = (fn, [xa, xb], [ya, yb], [za, zb], over = false) => {
    for (let x = Math.floor(xa * S); x < Math.ceil(xb * S); x++) for (let y = Math.floor(ya * S); y < Math.ceil(yb * S); y++) for (let z = Math.floor(za * S); z < Math.ceil(zb * S); z++) {
      if (!over && g.has(x, y, z)) continue;
      const c = fn(U(x), U(y), U(z)); if (c) g.set(x, y, z, c);
    }
  };
  const skirt = (from, to, r0, r1, open) => add((x, y, z) => { // cloth falling from the chest, wider at the hem, in folds
    const t = (from - y) / (from - to), a = Math.atan2(x, z + 1), f = Math.sin(a * 13) * 0.7 * t, r = r0 + (r1 - r0) * t + f, d = Math.hypot(x, (z + 1) * 1.16);
    if (d > r || d < r - 2.2) return null;
    if (open && z > 0 && Math.abs(x) < open * (0.35 + t)) return null;
    return f > 0 ? CLOTH : FOLD;
  }, [-24, 24], [to, from], [-24, 24]);
  if (kind === 'grad') {
    skirt(38, 5.5, 15.5, 20.5, 2.2);
    // bell sleeves
    for (const s of [-1, 1]) add((x, y, z) => { const t = (34 - y) / 15, cx = s * (23.6 + t * 5.4), d = Math.hypot(x - cx, (z - 0.6) * 0.85); return d < 6.4 + t * 2.4 && d > 4.6 ? (Math.sin(z * 1.4) > 0.3 ? FOLD : CLOTH) : null; }, s < 0 ? [-40, -16] : [16, 40], [19, 34], [-11, 12]);
    // the hood: a band of the subject's colour round the shoulders to a point in front, and its lined cowl down the back
    add((x, y, z) => { const ax = Math.abs(x), d = Math.hypot(x / 17.6, (z + 1.2) / 15), v = z > 0 ? 41 - Math.max(0, 9 - ax) * 0.95 : 40.5; return d < 1.03 && d > 0.62 && y > v - 2.4 && y < v + 2.2 ? (y < v - 1 ? TRIM2 : TRIM) : null; }, [-20, 20], [28, 46], [-18, 18], true);
    add((x, y, z) => { const w = 8.5 - Math.abs(y - 31) * 0.42; return Math.abs(x) < w && z > -18.4 && z < -13 ? (Math.abs(x) < w - 2.4 ? TRIM : CLOTH) : null; }, [-10, 10], [19, 41], [-19, -12]);
    // the mortarboard: a skull cap, a square board, a gold tassel over one corner
    add((x, y, z) => (Math.hypot(x / 15.6, (z + 1) / 14.8) < 1 ? CLOTH : null), [-16, 16], [70, 75.5], [-17, 15]);
    add((x, y, z) => (Math.abs(x) + Math.abs(z + 1) < 27 && Math.abs(x) < 19.5 && Math.abs(z + 1) < 19.5 ? CLOTH : null), [-20, 20], [75.5, 77.5], [-21, 20]);
    add((x, y, z) => (y > 77 ? (Math.hypot(x, z + 1) < 1.8 || (Math.abs(x - (z + 1)) < 1.2 && x > 0 && x < 14) ? GOLD : null) : Math.abs(x - 14.5) < 1.3 && Math.abs(z - 13.5) < 1.3 ? GOLD : null), [-3, 17], [67, 79], [-3, 16]);
  } else if (kind === 'lab') {
    skirt(24, 9, 16.8, 18.6, 4.5);
    add((x, y, z) => { const d = Math.hypot(x / 17.4, (z + 1) / 16.4); if (d > 1.06 || d < 0.9) return null; return z > 6 && Math.hypot(Math.abs(x) - 6, (y - 68.4) * 1.1) < 4.4 ? (Math.hypot(Math.abs(x) - 6, (y - 68.4) * 1.1) < 3 ? LENS : DARK) : Math.abs(y - 68.4) < 1.5 ? DARK : null; }, [-19, 19], [63, 74], [-18, 18], true);
    add((x, y, z) => (x > 6 && x < 11 && y > 31 && y < 36.5 && z > 9 && z < 14.4 ? (y > 35.4 ? (x < 8 ? [...PALETTE.blueDark, T.fixed] : WHITE) : FOLD) : null), [5, 12], [30, 38], [8, 15]);
  } else {
    // the jacket's hood round the neck, and the backpack: a body, a pocket, a lid, a bottle in the side
    add((x, y, z) => { const d = Math.hypot(x / 16.6, (z + 2.4) / 15); return d < 1.06 && d > 0.8 && z < 5 ? FOLD : null; }, [-19, 19], [40.5, 46], [-20, 6]);
    add((x, y, z) => { const ax = Math.abs(x), top = 43 - Math.max(0, ax - 7) * 0.8; if (ax > 11 || y > top) return null; if (z < -23.4) return ax < 7.4 && y < 30 && y > 19.5 ? (Math.abs(y - 28) < 0.8 ? GOLD : TRIM2) : null; return Math.abs(y - 36) < 0.8 ? DARK : TRIM; }, [-12, 12], [17, 44], [-26, -12]);
    add((x, y, z) => (Math.hypot(x - 12.4, z + 18) < 2 ? (y > 30 ? WHITE : LENS) : null), [10, 15], [19, 32.5], [-21, -15]);
  }
  return g;
}
