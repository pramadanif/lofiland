// Lofi University (src/game/university/): a campus in Lofiland's voxels, after
// Oxford's own buildings. The gatehouse is Tom Tower (a square Gothic gate, an
// octagonal lantern, a ribbed ogee dome); the round library in the middle is
// the Radcliffe Camera (a rusticated ground floor with open arches, a drum of
// paired columns, a lead dome and lantern); the graduation hall is the
// Sheldonian Theatre with its cupola; the two corner towers are the Tower of
// the Five Orders and Magdalen's bell tower. The ten departments share one
// hall, drawn ten times, each with a crown and furniture of its own.
// Metres everywhere below; every building is modelled round its own origin
// with its front facing +z, and placed by src/game/university/campus.js.
import { VoxelGrid, noise3, rand3 } from './voxel.mjs';

export const UNI_VOXEL = 0.25;
export const UNI_FINE = 0.1; // furniture
export const GATE_VOXEL = 0.2;

const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const HONEY = [0xe6c990, 0xdfbf84, 0xecd29e, 0xd8b678].map(rgb), PALE = [0xf4e4be, 0xefdcb2].map(rgb), DEEP = [0xb8925a, 0xad8850].map(rgb);
const SLATE = [0x5f7088, 0x566680, 0x68798f].map(rgb), SNOW = rgb(0xf4f8ff), LEAD = [0x8fa6b8, 0x879eb2].map(rgb), LEAD2 = rgb(0x6f8799);
const GOLD = rgb(0xf6c34a), DARK = rgb(0x232c44), WOOD = [0x7a4e2c, 0x704626].map(rgb), WOOD2 = rgb(0x5a371e), WOOD3 = rgb(0xb07a48);
const LIT = [0xffd890, 0xffcf7e, 0xffe2a8].map(rgb);

// one grid at one voxel size, filled in metres; the colour is [r,g,b] or a function of the voxel
class Build {
  constructor(v) { this.v = v; this.g = new VoxelGrid(); this.lit = new VoxelGrid(); }
  each(x0, x1, y0, y1, z0, z1, fn) {
    const v = this.v, r = (a) => Math.round(a / v);
    for (let i = r(x0); i < r(x1); i++) for (let j = r(y0); j < r(y1); j++) for (let k = r(z0); k < r(z1); k++) fn(i, j, k, (i + 0.5) * v, (j + 0.5) * v, (k + 0.5) * v);
  }
  // fill where fn returns a colour (null leaves what's there)
  put(x0, x1, y0, y1, z0, z1, c, to = this.g) {
    this.each(x0, x1, y0, y1, z0, z1, (i, j, k, x, y, z) => { const col = typeof c === 'function' ? c(i, j, k, x, y, z) : c; if (col) to.set(i, j, k, col); });
  }
  cut(x0, x1, y0, y1, z0, z1, fn = () => true) { this.each(x0, x1, y0, y1, z0, z1, (i, j, k, x, y, z) => { if (fn(x, y, z)) this.g.delete(i, j, k); }); }
  glow(...a) { this.put(...a, this.lit); }
}
// dressed stone: blocks a course high, so the mesher can merge each block's faces
const ashlar = (pal, w = 4, h = 2) => (i, j, k) => { const c = Math.floor(j / h); return pal[Math.floor(rand3(Math.floor((i + k + (c & 1) * (w / 2)) / w), c, 0, 7) * pal.length)]; };
const honey = ashlar(HONEY), pale = ashlar(PALE, 6, 2), deep = ashlar(DEEP, 5, 2);
const slate = (i, j, k) => SLATE[Math.floor(rand3(Math.floor((i + (j & 1) * 2) / 4), j, 0, 3) * 3)];
const snowy = (i, k, much = 0) => noise3(i * 0.09, 0, k * 0.09, 5) > 0.12 - much;
const lit = (i, j) => LIT[Math.floor(rand3(Math.floor(i / 2), Math.floor(j / 3), 0, 9) * 3)];
// a pointed (Gothic) arch: half width w, springing at s
const arch = (x, y, w, s) => Math.abs(x) < w && y < s + Math.sqrt(Math.max(0, 2.25 * w * w - (Math.abs(x) + 0.5 * w) ** 2));
const round = (x, y, w, s) => Math.abs(x) < w && y < s + Math.sqrt(Math.max(0, w * w - x * x));

// a window in a wall whose face is at z = f: stone reveal, warm glass, mullions
function windowAt(b, cx, y0, w, s, f, { shape = arch, mull = 2, deepBy = 0.5, trim = pale } = {}) {
  const top = s + w * 1.5 + 0.5, V = b.v;
  if (trim) b.put(cx - w - 0.5, cx + w + 0.5, y0 - 0.25, top + 0.5, f, f + V, (i, j, k, x, y) => ((shape(x - cx, y - 0.25, w + 0.3, s) && y > y0 - 0.25) || y < y0 ? trim(i, j, k) : null));
  b.each(cx - w, cx + w, y0, top, f - deepBy, f + V, (i, j, k, x, y, z) => {
    if (!shape(x - cx, y, w, s)) return;
    const back = z < f - deepBy + V, n = Math.round((x - cx + w) / V - 0.5);
    b.g.delete(i, j, k);
    if (!back) return;
    if ((mull && n % (mull + 1) === mull && w > 0.45) || Math.abs(y - s) < V * 0.6) b.g.set(i, j, k, PALE[0]);
    else b.lit.set(i, j, k, lit(i, j));
  });
}
// a square pinnacle on (x, z): a shaft, then a crocketed spike with a gold tip
function pinnacle(b, x, z, y0, shaft, h, r = 0.375, tip = true) {
  b.put(x - r, x + r, y0, y0 + shaft, z - r, z + r, pale);
  const V = b.v;
  b.put(x - r - V, x + r + V, y0 + shaft, y0 + shaft + V, z - r - V, z + r + V, pale);
  b.put(x - r, x + r, y0 + shaft + V, y0 + shaft + V + h, z - r, z + r, (i, j, k, px, py, pz) => { const t = 1 - (py - y0 - shaft - V) / h; return Math.max(Math.abs(px - x), Math.abs(pz - z)) < r * t + V * 0.55 ? PALE[(j >> 1) & 1] : null; });
  if (tip) b.put(x - V, x + V, y0 + shaft + h, y0 + shaft + h + V * 2, z - V, z + V, GOLD);
}
const battlement = (b, x0, x1, y, z0, z1, axis = 'x') => b.put(x0, x1, y, y + 1.25, z0, z1, (i, j, k, x, py) => (py < y + 0.5 || Math.floor((axis === 'x' ? i : k) / 3) % 2 === 0 ? (py > y + 1.25 - b.v ? SNOW : pale(i, j, k)) : null));

// ------------------------------------------------------------ the department hall
// 18 m of Oxford quad: three great arches into the hall, a floor of tall windows,
// battlements, pinnacles, a gable with a rose window, a steep slate roof with snow.
export const HALL = { half: 9, depth: 13, ceil: 6.75, wall: 1 };
const inVoid = (x, y, z) => Math.abs(x) < 8.3 && y > 7 && z < -0.9 && z > -12.4 && y < 13.8 + (6 - Math.abs(z + 6.75)) * 0.95 - 0.3;
export function buildHall() {
  const b = new Build(UNI_VOXEL), D = HALL.depth, V = b.v;
  // floor: pale and dark flags; the walls; the ceiling
  b.put(-9, 9, -V, 0, -D, 0, (i, j, k) => ((Math.floor(i / 4) + Math.floor(k / 4)) & 1 ? rgb(0xd9c7a2) : rgb(0xb59c74)));
  b.put(-9, 9, 0, 14.75, -1, 0, (i, j, k, x, y) => (y < 0.75 ? deep(i, j, k) : honey(i, j, k)));
  const inner = (i, j, k, x, y) => { // the inside: oak panels, cream plaster, a frieze
    if (y > 7) return honey(i, j, k);
    const u = i + k;
    if (y < 2) return y > 1.75 ? WOOD2 : ((u % 6) + 6) % 6 === 0 || y < 0.25 ? WOOD2 : WOOD[0];
    return y > 6.25 ? WOOD2 : rgb(0xf3e6c8);
  };
  b.put(-9, 9, 0, 14.75, -D, -D + 0.75, inner);
  for (const s of [-1, 1]) { const [a, c] = s < 0 ? [-9, -8.25] : [8.25, 9]; b.put(a, c, 0, 14.75, -D, -1, (i, j, k, x, y, z) => (Math.abs(x) > 8.8 ? honey(i, j, k) : inner(i, j, k, x, y))); }
  b.put(-8.25, 8.25, HALL.ceil, 7, -D + 0.75, -1, (i, j, k) => WOOD[(k >> 1) & 1]);
  for (const x of [-6, -2, 2, 6]) b.put(x - 0.25, x + 0.25, 6.25, 6.75, -D + 0.75, -1, WOOD2); // beams
  for (const z of [-9, -4.5]) b.put(-8.25, 8.25, 6.5, 6.75, z - 0.25, z + 0.25, WOOD2);
  // the arches
  const ARCH = [[0, 2.25, 3, 0], [-5.75, 1.5, 3, 0.9], [5.75, 1.5, 3, 0.9]];
  for (const [cx, w, s, sill] of ARCH) {
    b.put(cx - w - 0.5, cx + w + 0.5, sill, 7, 0, V, (i, j, k, x, y) => (arch(x - cx, y - 0.3, w + 0.45, s) ? pale(i, j, k) : null));
    b.cut(cx - w, cx + w, sill, 7, -1, V, (x, y) => arch(x - cx, y, w, s));
    if (sill) { // a balustrade across the side arches
      b.cut(cx - w, cx + w, 0.25, 0.65, -1, 0, (x) => Math.floor((x + 50) / 0.25) % 2 === 0);
      b.put(cx - w, cx + w, 0.65, 0.9, -1, V, pale);
    }
  }
  // buttresses with set-offs, string courses, the name band
  for (const x of [-8.5, -3.5, 3.5, 8.5]) {
    const r = Math.abs(x) > 8 ? 0.5 : 0.5;
    b.put(x - r, x + r, 0, 6.5, 0, 1, (i, j, k, px, y) => (y < 0.75 ? deep(i, j, k) : honey(i, j, k)));
    b.put(x - r, x + r, 6.5, 6.75, 0, 1, SNOW);
    b.put(x - r, x + r, 6.5, 14.25, 0, 0.5, honey);
  }
  b.put(-9, 9, 0, 0.5, 0, V, (i, j, k, x) => (Math.abs(x) > 2.6 ? deep(i, j, k) : null));
  for (const y of [7, 8.75]) b.put(-9, 9, y, y + V, 0, V * 2, pale);
  b.put(-3, 3, 7.25, 8.75, 0, V, (i, j) => (i % 24 === 0 ? GOLD : DARK));
  b.put(-9, 9, 14.25, 14.75, 0, V * 2, (i, j, k, x, y) => (y > 14.5 && snowy(i, k, 0.1) ? SNOW : pale(i, j, k)));
  // the first-floor windows
  for (const [x, w] of [[0, 0.875], [-1.9, 0.625], [1.9, 0.625], [-5.0, 0.75], [5.0, 0.75], [-7.1, 0.75], [7.1, 0.75]]) windowAt(b, x, 9.5, w, 12.25, 0);
  // the parapet, the gable and its rose window, pinnacles
  battlement(b, -9, 9, 14.75, -0.5, V);
  b.put(-3.25, 3.25, 14.75, 19.5, -1, 0, (i, j, k, x, y) => { const e = 14.75 + (3.4 - Math.abs(x)) * 1.35; return y < e ? (y > e - 0.6 ? (y > e - 0.3 ? SNOW : PALE[0]) : honey(i, j, k)) : null; });
  b.each(-1.25, 1.25, 15.25, 17.75, -0.5, V, (i, j, k, x, y, z) => { const r = Math.hypot(x, y - 16.4); if (r < 1.2 && z > 0) b.g.set(i, j, k, PALE[0]); if (r < 0.95) { b.g.delete(i, j, k); if (z < -0.25) { if (Math.abs(x) < 0.13 || Math.abs(y - 16.4) < 0.13) b.g.set(i, j, k, PALE[0]); else b.lit.set(i, j, k, lit(i, j)); } } });
  for (const x of [-3.5, 3.5]) pinnacle(b, x, -0.1, 14.75, 2.5, 2.25);
  for (const x of [-8.5, 8.5]) pinnacle(b, x, -0.1, 14.75, 2.75, 2.75, 0.5);
  // the roof: slate courses under drifts of snow, a ridge crest, two dormers
  const ridge = -D / 2 - 0.25, half = D / 2 - 0.5, top = (z) => 14.75 + (half - Math.abs(z - ridge)) * 0.95;
  b.put(-9, 9, 14.5, 21, -D, -0.5, (i, j, k, x, y, z) => { const t = top(z); return y < t && y > t - 1 ? (y > t - 0.45 && snowy(i, k) ? SNOW : slate(i, j, k)) : null; });
  b.put(-9, 9, top(ridge) - 0.25, top(ridge) + 0.25, ridge - V, ridge + V, (i) => (i % 4 ? DEEP[0] : PALE[0]));
  for (const x of [-6, 6]) {
    b.put(x - 0.75, x + 0.75, 15, 18.25, -3.6, -2.1, (i, j, k, px, y) => (y < 17.4 + (0.75 - Math.abs(px - x)) ? (y > 17.2 + (0.75 - Math.abs(px - x)) ? SNOW : honey(i, j, k)) : null));
    windowAt(b, x, 16, 0.375, 16.8, -2.1, { mull: 0, trim: null, deepBy: 0.25 });
  }
  return { ...b, skip: (x, y, z, n) => { const X = (x + 0.5 + n[0]) * V, Y = (y + 0.5 + n[1]) * V, Z = (z + 0.5 + n[2]) * V; return (n[1] === -1 && y < 0) || (n[2] === -1 && (z + 0.5) * V < -D + 0.3) || inVoid(X, Y, Z); } };
}

// ------------------------------------------------------------ a crown for each hall
// stands over the ridge behind the gable: a tower or lantern (square or eight-sided), its roof, a sign of the subject on top
function crown(b, { sides = 4, r = 2, h = 5, body = honey, roof = 'spire', rc = SLATE, rh = 5, sign, sc = GOLD, open = false, clock = false }) {
  const y0 = 16, z0 = -6.75, V = b.v;
  const dist = (x, z) => (sides === 4 ? Math.max(Math.abs(x), Math.abs(z)) : sides === 8 ? Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * 0.7071) : Math.hypot(x, z));
  const y1 = y0 + 3 + h;
  b.put(-r - 1, r + 1, y0, y1, z0 - r - 1, z0 + r + 1, (i, j, k, x, y, z) => {
    const d = dist(x, z - z0), band = Math.abs(y - (y0 + 3)) < 0.3 || y > y1 - 0.5;
    if (d >= r + (band ? 0.45 : 0) || d < r - 0.75) return null;
    if (y > y1 - V) return SNOW;
    return band ? pale(i, j, k) : body(i, j, k);
  });
  for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) b.each(-r - 0.3, r + 0.3, y0 + 3.75, y1 - 0.75, z0 - r - 0.3, z0 + r + 0.3, (i, j, k, x, y, z) => {
    const u = dx ? (z - z0) : x, f = dx ? x * dx : (z - z0) * dz;
    if (f < r - 0.8 || !arch(u, y, r * 0.42, y1 - 0.9 - r * 0.8)) return;
    b.g.delete(i, j, k);
    if (!open && f < r - 0.5) b.lit.set(i, j, k, clock && Math.hypot(u, y - (y1 - 2.2)) < r * 0.4 ? rgb(0xffffff) : lit(i, j));
  });
  if (sides === 4) for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(b, sx * (r - 0.1), z0 + sz * (r - 0.1), y1, 0.75, 1.75);
  const t0 = y1;
  b.put(-r - 1, r + 1, t0, t0 + rh + 1, z0 - r - 1, z0 + r + 1, (i, j, k, x, y, z) => {
    const t = (y - t0) / rh, d = dist(x, z - z0);
    let e = 0;
    if (roof === 'spire') e = r * (1 - t);
    else if (roof === 'dome') e = t < 1 ? r * Math.sqrt(1 - t * t) : 0;
    else if (roof === 'onion') e = r * (t < 0.35 ? 1 + 0.22 * Math.sin((t / 0.35) * Math.PI) : Math.max(0, (1 - t) / 0.65) ** 1.7);
    else if (roof === 'step') e = r * (1 - Math.floor(t * 5) / 5);
    if (d >= e || e <= 0) return null;
    if (roof === 'dome' && sign === 'slit' && Math.abs(x) < 0.5 && z > z0 - 0.5) return DARK;
    return snowy(i + j, k, -0.28) && d > e - 0.5 ? SNOW : rc[(j >> 1) % rc.length];
  });
  const T = t0 + rh; // the sign, 2 m of gold pixels facing the quad and the back alike
  const S = {
    flask: ['.###.', '..#..', '..#..', '.###.', '#ooo#', '#ooo#', '.###.'], drop: ['..#..', '..#..', '.###.', '.###.', '#ooo#', '#####', '.###.'],
    pi: ['#####', '.#.#.', '.#.#.', '.#.#.', '##.##'], heart: ['.#.#.', '#####', '#####', '.###.', '..#..'], gear: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
    coin: ['.###.', '#.o.#', '#ooo#', '#.o.#', '.###.'], scales: ['..#..', '#####', '#.#.#', 'o.#.o', '..#..', '.###.'], note: ['..##.', '..#.#', '..#..', '.##..', '###..', '.#...'],
    column: ['#####', '.#.#.', '.#.#.', '.#.#.', '#####'], star: ['..#..', '..#..', '#####', '..#..', '..#..'],
  }[sign === 'slit' ? 'star' : sign];
  if (S) S.forEach((row, r0) => [...row].forEach((c, q) => { if (c === '.') return; const x = (q - 2.5) * 0.5, y = T + (S.length - 1 - r0) * 0.5; (c === 'o' ? b.lit : b.g) && b.put(x, x + 0.5, y, y + 0.5, z0 - 0.25, z0 + 0.25, c === 'o' ? rgb(0xffffff) : sc); }));
}
const COPPER = [0x6fb39a, 0x63a78e].map(rgb);
export const CROWNS = [
  { sides: 8, r: 2.25, h: 3.5, roof: 'dome', rc: COPPER, rh: 2.5, sign: 'flask', sc: rgb(0x7ff0c8) },
  { sides: 4, r: 2, h: 5, roof: 'spire', rc: [0x3f7fc8, 0x3a75ba].map(rgb), rh: 5, sign: 'drop', sc: rgb(0x6fc0ff) },
  { sides: 4, r: 2.5, h: 2.5, roof: 'step', rc: PALE, rh: 4, sign: 'pi' },
  { sides: 0, r: 3, h: 1.5, roof: 'dome', rc: [0xe8eef6, 0xdfe6f0].map(rgb), rh: 3, sign: 'slit', body: pale },
  { sides: 8, r: 2, h: 4.5, roof: 'onion', rc: LEAD, rh: 3.5, sign: 'heart', sc: rgb(0xff5a72), open: true },
  { sides: 4, r: 2.25, h: 6, roof: 'spire', rc: [0x9a5a3c, 0x8e5236].map(rgb), rh: 3.5, sign: 'gear', clock: true },
  { sides: 8, r: 2.5, h: 3, roof: 'dome', rc: [0xe0b040, 0xd4a436].map(rgb), rh: 2.75, sign: 'coin' },
  { sides: 0, r: 2, h: 4, roof: 'dome', rc: LEAD, rh: 2.25, sign: 'scales', open: true },
  { sides: 8, r: 2, h: 3, roof: 'onion', rc: [0x8a5ac8, 0x7f50ba].map(rgb), rh: 4.5, sign: 'note' },
  { sides: 0, r: 2.25, h: 4.5, roof: 'spire', rc: [0xb0563e, 0xa44e38].map(rgb), rh: 4.5, sign: 'column', body: deep },
];
export const buildCrown = (i) => { const b = new Build(UNI_VOXEL); crown(b, CROWNS[i]); return b; };

// ------------------------------------------------------------ the round library (after the Radcliffe Camera)
export const CAMERA = { r: 11, ceil: 6.25, doors: [0, 2, 4, 6].map((k) => (k * Math.PI) / 4) };
export function buildCamera() {
  const b = new Build(UNI_VOXEL), V = b.v, TAU = Math.PI * 2;
  const polar = (x, z) => [Math.hypot(x, z), (Math.atan2(x, z) + TAU) % TAU];
  // the angle from the nearest of n directions, times r: metres along the wall
  const off = (a, n, ph = 0) => { const s = TAU / n; let d = ((a - ph + s / 2) % s + s) % s - s / 2; return d; };
  b.put(-11, 11, -V, 0, -11, 11, (i, j, k, x, y, z) => { const [r, a] = polar(x, z); return r < 11 ? (Math.floor(r / 1.5) + Math.floor((a / TAU) * 16)) & 1 ? rgb(0xe8dcc0) : rgb(0x8a94a8) : null; });
  // ground floor: rusticated blocks, eight arches (four are the ways in), pediments over the ways in
  b.put(-12.5, 12.5, 0, 6.5, -12.5, 12.5, (i, j, k, x, y, z) => {
    const [r, a] = polar(x, z), u8 = off(a, 8) * 11, door = Math.abs(off(a, 4)) < 0.3, groove = j % 3 === 0 || Math.floor((a / TAU) * 72 + (Math.floor(j / 3) & 1) * 0.5) !== Math.floor(((a + 0.012) / TAU) * 72 + (Math.floor(j / 3) & 1) * 0.5);
    if (r > 11.9 || r < 9.9) return null;
    const porch = Math.abs(u8) < 2.4 && door;
    if (r > 11 && !(porch && r < 11.75)) return y < 0.5 && r < 11.5 ? deep(i, j, k) : y > 6 && r < 11.6 ? pale(i, j, k) : null;
    if (round(u8, y, 1.6, 3)) return null;
    if (r > 11 && round(u8, y, 2.0, 3)) return pale(i, j, k);
    if (r < 10.2) return y < 2 ? WOOD[0] : rgb(0xf3e6c8);
    return groove && r > 10.7 ? DEEP[0] : honey(i, j, k);
  });
  b.each(-11, 11, 0, 6, -11, 11, (i, j, k, x, y, z) => { const [r, a] = polar(x, z), q = Math.round(a / (TAU / 8)) & 1; if (q && r > 10.2 && r < 10.6 && round(off(a, 8) * 11, y, 1.6, 3)) (y > 1 ? b.lit : b.g).set(i, j, k, y > 1 ? lit(i, j) : WOOD[0]); }); // the four between are windows
  b.put(-10, 10, CAMERA.ceil, 6.5, -10, 10, (i, j, k, x, y, z) => { const [r, a] = polar(x, z); return r < 10 ? (Math.abs(off(a, 16) * r) < 0.2 || r < 1.2 ? WOOD2 : rgb(0xf3e6c8)) : null; });
  b.put(-12, 12, 6.5, 7.75, -12, 12, (i, j, k, x, y, z) => { const [r, a] = polar(x, z); return r < 11.6 && r > 8 && y < 6.75 ? (r > 9.5 && snowy(i, k, 0.2) ? SNOW : pale(i, j, k)) : r < 11.4 && r > 10.9 ? (y > 7.45 || Math.floor((a / TAU) * 128) % 2 ? pale(i, j, k) : null) : null; });
  // the great drum: paired columns, two tiers of windows, the entablature and its balustrade
  b.put(-11, 11, 6.5, 18.75, -11, 11, (i, j, k, x, y, z) => {
    const [r, a] = polar(x, z), u = off(a, 16, TAU / 32) * 9.4; // between two bays stand the pairs
    if (y > 16.75) { const e = y > 18 ? 10.6 : y > 17.25 ? 10 : 9.9; return r < e && r > 7.5 ? (y > 18.5 && r > 8.5 && snowy(i, k, 0.2) ? SNOW : y > 17.25 && y < 18 ? honey(i, j, k) : pale(i, j, k)) : null; }
    if (r < 8.75 && r > 7.75) return honey(i, j, k);
    if (y < 7.5) return r < 10 && r > 8 ? pale(i, j, k) : null;
    for (const s of [-1, 1]) { const du = u - s * 0.55, dr = r - 9.35; const cap = y > 15.75 || y < 8; if (Math.hypot(du, dr) < (cap ? 0.62 : 0.42)) return cap ? PALE[0] : PALE[1]; }
    return null;
  });
  b.each(-9, 9, 8, 16, -9, 9, (i, j, k, x, y, z) => {
    const [r, a] = polar(x, z), u = off(a, 16) * 8.75;
    if (r < 8 || r > 9) return;
    const big = round(u, y, 0.8, 12) && y > 8.5 && y < 13, small = Math.abs(u) < 0.6 && y > 13.75 && y < 15.25;
    if (big || small) { b.g.delete(i, j, k); if (r < 8.4) b.lit.set(i, j, k, lit(i, j)); } else if (r > 8.75 && round(u, y - 0.3, 1.1, 12) && y > 8.25 && y < 13.5) b.g.set(i, j, k, PALE[0]);
  });
  b.put(-11, 11, 18.75, 20, -11, 11, (i, j, k, x, y, z) => { const [r, a] = polar(x, z); return r < 10.2 && r > 9.7 && (y > 19.7 || Math.floor((a / TAU) * 112) % 2) ? pale(i, j, k) : null; });
  for (let n = 0; n < 16; n++) { const a = ((n + 0.5) / 16) * TAU, x = Math.sin(a) * 9.95, z = Math.cos(a) * 9.95; b.put(x - 0.4, x + 0.4, 20, 21.4, z - 0.4, z + 0.4, (i, j, k, px, y, pz) => (Math.hypot(px - x, pz - z) < (y < 20.4 ? 0.25 : y < 21 ? 0.45 : 0.2) ? PALE[0] : null)); } // urns
  // the upper drum, with its buttresses; the lead dome and its ribs; the lantern
  b.put(-9, 9, 18.75, 23.75, -9, 9, (i, j, k, x, y, z) => { const [r, a] = polar(x, z), but = Math.abs(off(a, 8, TAU / 16) * 7) < 0.6; const e = y > 23.1 ? 7.6 : but ? 8.4 - Math.max(0, y - 20.5) * 0.35 : 7; return r < e && r > 6 ? (y > 23.5 ? SNOW : y > 23.1 ? pale(i, j, k) : honey(i, j, k)) : null; });
  b.each(-8, 8, 19.5, 23, -8, 8, (i, j, k, x, y, z) => { const [r, a] = polar(x, z); if (r > 6 && r < 7.1 && round(off(a, 8) * 7, y, 0.9, 21.4) && y > 19.9) { b.g.delete(i, j, k); if (r < 6.6) b.lit.set(i, j, k, lit(i, j)); } });
  b.put(-8, 8, 23.75, 32, -8, 8, (i, j, k, x, y, z) => {
    const [r, a] = polar(x, z), t = (y - 23.75) / 7.75;
    if (t >= 1) return null;
    const e = 7 * Math.sqrt(1 - t ** 2.1), rib = Math.abs(off(a, 16) * r) < 0.22;
    return r < e + (rib ? 0.25 : 0) && r > e - 1.2 ? (rib ? LEAD2 : snowy(i, k, -0.3) && t > 0.25 ? SNOW : LEAD[(j >> 1) & 1]) : null;
  });
  b.put(-3, 3, 31, 38, -3, 3, (i, j, k, x, y, z) => {
    const [r, a] = polar(x, z);
    if (y < 31.75) return r < 2.2 ? pale(i, j, k) : null;
    if (y < 34.5) return r < 1.75 && r > 1 && Math.abs(off(a, 8) * 1.5) < 0.36 ? PALE[0] : null;
    if (y < 35) return r < 2 ? pale(i, j, k) : null;
    const t = (y - 35) / 1.75;
    return t < 1 && r < 1.6 * Math.sqrt(1 - t * t) ? LEAD[1] : r < 0.25 && y < 37.75 ? GOLD : null;
  });
  b.glow(-0.75, 0.75, 31.75, 34.25, -0.75, 0.75, (i, j, k, x, y, z) => (Math.hypot(x, z) < 0.8 ? LIT[0] : null));
  return { ...b, skip: (x, y, z, n) => { const X = (x + 0.5 + n[0]) * V, Y = (y + 0.5 + n[1]) * V, Z = (z + 0.5 + n[2]) * V, r = Math.hypot(X, Z); return (n[1] === -1 && y < 0) || (Y > 6.6 && (Y < 23.75 ? r < (Y < 18.75 ? 7.6 : 5.9) : Y < 31.5 && r < 7 * Math.sqrt(Math.max(0, 1 - ((Y - 23.75) / 7.75) ** 2.1)) - 1.15)); } };
}

// ------------------------------------------------------------ the graduation hall (after the Sheldonian Theatre)
export const SHELD = { half: 13, front: 0 };
export function buildSheldonian() {
  const b = new Build(UNI_VOXEL), V = b.v, H = 13;
  const inside = (x, z, r) => (z > -7 ? Math.abs(x) < r && z < r - 13 : Math.hypot(x, z + 7) < r);
  b.put(-13.5, 13.5, 0, H, -21, 0, (i, j, k, x, y, z) => (inside(x, z, 13) && !inside(x, z, 12) ? (y < 1 ? deep(i, j, k) : y > 6 && y < 6.5 ? pale(i, j, k) : honey(i, j, k)) : null));
  // the front: seven bays between pilasters, a middle door, a pediment with the crest
  for (let n = 0; n < 7; n++) {
    const x = (n - 3) * 3.5;
    if (n !== 3) windowAt(b, x, 1.5, 0.9, 3.75, 0, { shape: round });
    windowAt(b, x, 7.75, 0.8, 10.25, 0, { shape: round });
  }
  for (let n = 0; n < 8; n++) { const x = (n - 3.5) * 3.5; b.put(x - 0.4, x + 0.4, 0.75, 12, 0, 0.5, (i, j, k, px, y) => (y < 1.25 || (y > 5.5 && y < 7.25) || y > 11.5 ? pale(i, j, k) : PALE[1])); }
  b.put(-13, 13, 6, 6.75, 0, 0.75, pale);
  b.put(-13.5, 13.5, 12, 13, -1, 1, (i, j, k, x, y) => (y > 12.75 ? SNOW : pale(i, j, k)));
  b.put(-7.5, 7.5, 13, 16.75, -1, 0.75, (i, j, k, x, y, z) => { const e = 13 + (7.5 - Math.abs(x)) * 0.48; return y < e ? (y > e - 0.5 ? (y > e - 0.25 ? SNOW : PALE[0]) : z > 0.4 && Math.hypot(x, y - 14.3) < 1.1 ? (Math.hypot(x, y - 14.3) < 0.8 ? rgb(0x4da2ff) : GOLD) : z > 0.5 ? null : honey(i, j, k)) : null; });
  b.put(-1.9, 1.9, 0, 6, 0, 1, (i, j, k, x, y) => (round(x, y - 0.4, 1.9, 3.75) ? pale(i, j, k) : null));
  b.each(-1.4, 1.4, 0, 6, -1, 1, (i, j, k, x, y, z) => { if (!round(x, y, 1.4, 3.75)) return; b.g.delete(i, j, k); if (z < -0.4) b.g.set(i, j, k, Math.abs(x) < 0.14 ? GOLD : j % 6 === 0 || Math.abs(Math.abs(x) - 0.75) < 0.13 ? WOOD2 : WOOD[0]); });
  // the roof and the eight-sided cupola
  b.put(-13, 13, H, 17.5, -20, -0.5, (i, j, k, x, y, z) => { const t = (y - H) / 4.5, r = 12.75 - t * t * 8 - t * 1.5; return inside(x, z, r) && !(inside(x, z, r - 2) && y < 16.9) ? (snowy(i, k, 0.05) ? SNOW : slate(i, j, k)) : null; });
  const oct = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * 0.7071);
  b.put(-4, 4, 16.5, 28, -11, -3, (i, j, k, x, y, z) => {
    const d = oct(x, z + 7), a = Math.atan2(x, z + 7), n = Math.abs(((a / (Math.PI / 4) + 0.5) % 1 + 1) % 1 - 0.5);
    if (y < 18) return d < 3.4 ? pale(i, j, k) : null;
    if (y < 21.5) { const win = n < 0.28 && y > 18.5 && y < 21; if (d >= 2.9 || d < 2.1) return null; if (win) { if (d < 2.5) b.lit.set(i, j, k, lit(i, j)); return null; } return PALE[1]; }
    if (y < 22) return d < 3.4 ? (y > 21.75 ? SNOW : pale(i, j, k)) : null;
    const t = (y - 22) / 3.25;
    if (t < 1) return d < 3 * Math.sqrt(1 - t * t) ? (n > 0.42 ? LEAD2 : LEAD[(j >> 1) & 1]) : null;
    return Math.hypot(x, z + 7) < (y < 26 ? 0.6 : 0.3) && y < 27.25 ? GOLD : null;
  });
  // five broad steps up to the doors
  for (let s = 0; s < 3; s++) b.put(-6 + s, 6 - s, 0, 0.25 * (s + 1), 1, 3.25 - s * 0.75, pale);
  return { ...b, skip: (x, y, z, n) => { const X = (x + 0.5 + n[0]) * V, Y = (y + 0.5 + n[1]) * V, Z = (z + 0.5 + n[2]) * V; return (n[1] === -1 && y === 0) || (Y < 16.9 && inside(X, Z, 12) && Z < -0.9) || (n[2] === -1 && (z + 0.5) * V < -9); } };
}

// ------------------------------------------------------------ the two towers
// the Tower of the Five Orders: five storeys of paired columns, each in the next order up (Tuscan, Doric, Ionic, Corinthian, Composite)
export function buildFiveOrders() {
  const b = new Build(UNI_VOXEL), H = 5.75, V = b.v;
  b.put(-4.5, 4.5, 0, H * 5 + 1, -9, 0, (i, j, k, x, y, z) => (Math.max(Math.abs(x), Math.abs(z + 4.5)) > 3.6 ? (y < 1 ? deep(i, j, k) : honey(i, j, k)) : null));
  for (let s = 0; s < 5; s++) {
    const y0 = s * H, sides = [[0, 1], [1, 0], [-1, 0]];
    b.put(-5.25, 5.25, y0 + H - 0.75, y0 + H, -9.75, 0.75, (i, j, k, x, y, z) => (Math.max(Math.abs(x), Math.abs(z + 4.5)) > 4.4 ? (y > y0 + H - V ? SNOW : pale(i, j, k)) : null));
    for (const [dx, dz] of sides) for (const c of [-3.9, -2.6, 2.6, 3.9]) {
      const X = dx ? dx * 4.85 : c, Z = dz ? 0.35 : c - 4.5;
      b.put(X - 0.6, X + 0.6, y0, y0 + H - 0.75, Z - 0.6, Z + 0.6, (i, j, k, x, y, z) => {
        const r = Math.hypot(x - X, z - Z), yy = y - y0, cap = yy > H - 1.25 - s * 0.12, base = yy < 0.75;
        if (base) return Math.max(Math.abs(x - X), Math.abs(z - Z)) < 0.5 ? pale(i, j, k) : null;
        if (cap) return r < 0.42 + s * 0.05 ? (s >= 3 ? GOLD : PALE[0]) : null; // the capitals grow richer as the orders climb
        return r < 0.4 - s * 0.015 ? PALE[(s < 1 || (i + k) & 1) ? 0 : 1] : null;
      });
    }
    if (s === 0) { b.put(-2.25, 2.25, 0, 4.75, 0, V, (i, j, k, x, y) => (arch(x, y - 0.3, 2.1, 2.2) ? pale(i, j, k) : null)); b.each(-1.7, 1.7, 0, 5, -0.75, V, (i, j, k, x, y, z) => { if (!arch(x, y, 1.6, 2.2)) return; b.g.delete(i, j, k); if (z < -0.5) b.g.set(i, j, k, j % 5 === 0 || i % 5 === 0 ? WOOD2 : WOOD[1]); }); } else windowAt(b, 0, y0 + 1, 1.5, y0 + 2.9, 0, { mull: 2 });
    for (const [sx] of [[-1], [1]]) b.each(-4.6, 4.6, y0 + 1, y0 + 4.5, -6, -3, (i, j, k, x, y, z) => { if (x * sx > 3.9 && s && arch(z + 4.5, y, 1.1, y0 + 2.9)) { b.g.delete(i, j, k); if (x * sx < 4.2) b.lit.set(i, j, k, lit(k, j)); } });
  }
  const T = H * 5;
  b.put(-4.75, 4.75, T, T + 1.75, -9.25, 0.25, (i, j, k, x, y, z) => { const d = Math.max(Math.abs(x), Math.abs(z + 4.5)); return d > 4.2 && (y < T + 0.5 || y > T + 1.4 || (i + k) % 3 === 0) ? pale(i, j, k) : d <= 4.2 && y < T + 0.25 ? SNOW : null; });
  for (const x of [-4.4, 4.4]) for (const z of [-8.9, -0.1]) pinnacle(b, x, z, T + 1.5, 1.5, 3.5, 0.5);
  return b;
}
// Magdalen's bell tower: four plain storeys, tall paired belfry windows, eight pinnacles
export function buildBellTower() {
  const b = new Build(UNI_VOXEL), T = 34;
  b.put(-4, 4, 0, T, -8, 0, (i, j, k, x, y, z) => (Math.max(Math.abs(x), Math.abs(z + 4)) > 3.1 ? (y < 1 ? deep(i, j, k) : honey(i, j, k)) : null));
  for (const x of [-4, 4]) for (const z of [-8, 0]) b.put(x - 0.9, x + 0.9, 0, T, z - 0.9, z + 0.9, (i, j, k, px, y, pz) => (Math.max(Math.abs(px - x), Math.abs(pz - z), (Math.abs(px - x) + Math.abs(pz - z)) * 0.7071) < 0.9 ? honey(i, j, k) : null));
  for (const y of [7, 13, 19, 24, 33.5]) b.put(-5, 5, y, y + 0.5, -9, 1, (i, j, k, x, py, z) => { const d = Math.max(Math.abs(x), Math.abs(z + 4)); return d > 3.8 && d < 4.3 ? (py > y + 0.25 ? SNOW : pale(i, j, k)) : null; });
  windowAt(b, 0, 2, 1.1, 4.2, 0);
  for (const y of [9, 15, 20.5]) windowAt(b, 0, y, 0.6, y + 1.6, 0, { mull: 0 });
  for (const x of [-1.6, 1.6]) windowAt(b, x, 25.25, 0.9, 30.5, 0);
  for (const sx of [-1, 1]) b.each(-4.1, 4.1, 25.25, 32.5, -8, 0, (i, j, k, x, y, z) => { if (x * sx > 3.5 && [-5.6, -2.4].some((c) => arch(z - c, y, 0.8, 30.5))) { b.g.delete(i, j, k); if (x * sx < 3.75) b.lit.set(i, j, k, lit(k, j)); } });
  battlement(b, -4, 4, T, -0.5, 0.25); battlement(b, -4, 4, T, -8.25, -7.5); battlement(b, -4.25, -3.5, T, -8, 0, 'z'); battlement(b, 3.5, 4.25, T, -8, 0, 'z');
  b.put(-3.5, 3.5, T - 0.25, T, -7.5, -0.5, SNOW);
  for (const [x, z, h] of [[-4, 0, 4], [4, 0, 4], [-4, -8, 4], [4, -8, 4], [0, 0.1, 2.5], [0, -8.1, 2.5], [-4.1, -4, 2.5], [4.1, -4, 2.5]]) pinnacle(b, x, z, T, 2.5, h, h > 3 ? 0.6 : 0.375);
  return b;
}
// a stretch of college wall between the buildings, 12 m: windows, battlements, a little roof behind
export function buildRange() {
  const b = new Build(UNI_VOXEL);
  b.put(-6, 6, 0, 8, -1, 0, (i, j, k, x, y) => (y < 0.75 ? deep(i, j, k) : honey(i, j, k)));
  for (const x of [-4.5, -1.5, 1.5, 4.5]) { windowAt(b, x, 1.5, 0.6, 2.7, 0, { mull: 0 }); windowAt(b, x, 5, 0.6, 6.2, 0, { mull: 0 }); }
  b.put(-6, 6, 4.25, 4.5, 0, 0.25, pale); b.put(-6, 6, 7.75, 8, 0, 0.5, pale);
  battlement(b, -6, 6, 8, -0.5, 0.25);
  b.put(-6, 6, 8, 11, -4, -0.5, (i, j, k, x, y, z) => { const t = 8 + (-0.5 - z) * 0.85; return y < t && y > t - 0.7 ? (snowy(i, k, 0.1) ? SNOW : slate(i, j, k)) : null; });
  for (const x of [-3, 3]) b.put(x - 0.5, x + 0.5, 8, 12.5, -3.5, -2.5, (i, j, k, px, y) => (y > 12.25 ? SNOW : y > 11.5 ? pale(i, j, k) : deep(i, j, k))); // chimneys
  return b;
}

// ------------------------------------------------------------ the gatehouse (after Tom Tower, Christ Church)
// Stands in the park, in the hill by Campfire Hill, and closes the campus's south side: a square gate between two
// turrets, a great window over the arch, an eight-sided lantern with a clock, and the ribbed ogee dome.
export const GATEHOUSE = { half: 6.4, depth: 4.8, arch: 2.2, spring: 2.8 };
export function buildGatehouse() {
  const b = new Build(GATE_VOXEL), V = b.v, D = GATEHOUSE.depth, W = GATEHOUSE.arch, S = GATEHOUSE.spring;
  const stone = (i, j, k, x, y) => (y < 0.8 ? deep(i, j, k) : honey(i, j, k));
  b.put(-6.4, 6.4, 0, 8, -D, 0, stone); // the wings
  b.put(-3.8, 3.8, 0, 14, -D - 0.6, 0.6, stone); // the tower
  b.cut(-W, W, 0, 7, -D - 1, 1, (x, y) => arch(x, y, W, S));
  // vault ribs in the passage, and mouldings round the arch, front and back
  for (const z of [-D + 0.6, -D / 2, -0.8]) b.put(-W, W, 0, 7, z, z + 0.2, (i, j, k, x, y) => (arch(x, y, W, S) && !arch(x, y, W - 0.25, S) ? PALE[0] : null));
  for (const [z0, z1] of [[0.6, 1], [-D - 1, -D - 0.6]]) b.put(-W - 0.6, W + 0.6, 0, 7.2, z0, z1, (i, j, k, x, y) => (arch(x, y - 0.3, W + 0.5, S) && !arch(x, y, W, S) ? pale(i, j, k) : null));
  // a footing below ground: the park stands the gate 5 cm up, so its floor never shares a height with the snow and the path
  b.put(-6.4, 6.4, -V, 0, -D, 0, stone); b.put(-3.8, 3.8, -V, 0, -D - 0.6, 0.6, stone);
  for (const sx of [-1, 1]) for (const sz of [0.4, -D - 0.4]) b.put(sx * 3.8 - 1.2, sx * 3.8 + 1.2, -V, 0, sz - 1.2, sz + 1.2, (i, j, k, x, y, z) => (Math.max(Math.abs(x - sx * 3.8), Math.abs(z - sz), (Math.abs(x - sx * 3.8) + Math.abs(z - sz)) * 0.7071) < 1.15 ? deep(i, j, k) : null));
  b.put(-W, W, -V, 0, -D - 1, 1, (i, j, k) => ((Math.floor(i / 3) + Math.floor(k / 3)) & 1 ? rgb(0xcdbb98) : rgb(0xb8a680)));
  // two eight-sided turrets beside the arch, with little ogee caps
  const oct = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * 0.7071);
  for (const sx of [-1, 1]) for (const sz of [0.4, -D - 0.4]) b.put(sx * 3.8 - 1.4, sx * 3.8 + 1.4, 0, 20, sz - 1.4, sz + 1.4, (i, j, k, x, y, z) => {
    const d = oct(x - sx * 3.8, z - sz);
    if (y < 15.6) { const band = [4.4, 8, 11.4, 15.2].some((q) => y > q && y < q + 0.4); const panel = Math.abs(x - sx * 3.8) < 0.3 && !band && y > 1.2 && ((y * 0.9) % 3.2) > 0.7; return d < (band ? 1.35 : 1.15) && !(panel && d > 0.95 && Math.abs(z - sz) > 0.6) ? (band ? pale(i, j, k) : stone(i, j, k, x, y)) : null; }
    const t = (y - 15.6) / 3;
    return t < 1 && d < 1.25 * (t < 0.3 ? 1 + t * 0.4 : ((1 - t) / 0.7) ** 1.5 * 1.12) ? (snowy(i, k, -0.2) ? SNOW : LEAD[(j >> 1) & 1]) : d < 0.16 && y < 19.4 ? GOLD : null;
  });
  // over the arch: the name band (lettered in the game), the crest, the great window
  for (const f of [1]) {
    b.put(-2.8, 2.8, 6.8, 8.2, 0.6, 0.8, (i, j) => (j === 34 || j === 40 || i === -14 || i === 13 ? GOLD : DARK));
    windowAt(b, 0, 8.8, 1.3, 11.2, 0.6, { mull: 2, deepBy: 0.6 });
    for (const x of [-2.3, 2.3]) { b.put(x - 0.4, x + 0.4, 9, 9.3, 0.6, 1.1, pale); b.put(x - 0.3, x + 0.3, 9.3, 11, 0.6, 1, (i, j, k, px, y) => (y > 10.5 ? (Math.abs(px - x) < 0.25 ? (y < 10.9 ? rgb(0x86c0e6) : rgb(0xf4f6fa)) : null) : rgb(0xf4f6fa))); b.put(x - 0.4, x + 0.4, 11.2, 11.6, 0.6, 1.1, pale); } // stone Lofis in niches
    windowAt(b, 0, 8.8, 1.3, 11.2, 0.6, { mull: 2, deepBy: 0.6, trim: null });
  }
  for (const x of [-5.3, 5.3]) { windowAt(b, x, 1.6, 0.5, 2.8, 0, { mull: 0 }); windowAt(b, x, 5.2, 0.5, 6.2, 0, { mull: 0 }); }
  for (const y of [4.4, 7.8]) b.put(-6.4, 6.4, y, y + 0.2, 0, 0.2, (i, j, k, x) => (Math.abs(x) > 3.8 ? pale(i, j, k) : null));
  battlement(b, -6.4, -3.8, 8, -0.4, 0.2); battlement(b, 3.8, 6.4, 8, -0.4, 0.2);
  for (const x of [-6.1, 6.1]) pinnacle(b, x, -0.1, 8, 1.4, 2, 0.3);
  b.put(-6.4, 6.4, 7.8, 8, -D, -0.4, SNOW);
  b.put(-3.8, 3.8, 14, 14.4, -D - 0.8, 0.8, pale);
  battlement(b, -2.8, 2.8, 14.4, 0.4, 0.8); battlement(b, -2.8, 2.8, 14.4, -D - 0.8, -D - 0.4); battlement(b, -4, -3.6, 14.4, -D + 0.6, -0.6, 'z'); battlement(b, 3.6, 4, 14.4, -D + 0.6, -0.6, 'z');
  // the lantern: square to eight-sided, a clock on each main face, tall windows, then gables and the ogee dome
  const zc = -D / 2;
  b.put(-3.6, 3.6, 14, 21.6, zc - 3.6, zc + 3.6, (i, j, k, x, y, z) => { const d = oct(x, z - zc); const band = (y > 17.6 && y < 18) || y > 21.2; return d < (band ? 3.2 : 2.9) && d > 2 ? (y > 21.4 ? SNOW : band ? pale(i, j, k) : honey(i, j, k)) : null; });
  for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) b.each(-3.2, 3.2, 14.4, 21.2, zc - 3.2, zc + 3.2, (i, j, k, x, y, z) => {
    const u = dx ? z - zc : x, f = dx ? x * dx : (z - zc) * dz;
    if (f < 2.2) return;
    const c = Math.hypot(u, y - 16.2);
    if (c < 1.15 && f > 2.6) { if (c > 0.95) b.g.set(i, j, k, GOLD); else { b.g.delete(i, j, k); if (f < 2.8) b.lit.set(i, j, k, Math.abs(u) < 0.12 && y > 16.1 && y < 17 ? DARK : Math.abs(y - 16.2) < 0.12 && u > 0 && u < 0.7 ? DARK : rgb(0xfff6dc)); } }
    if (arch(u, y, 0.75, 19.6) && y > 18.2) { b.g.delete(i, j, k); if (f < 2.6) b.lit.set(i, j, k, lit(i + k, j)); }
  });
  for (let n = 0; n < 8; n++) { const a = ((n + 0.5) / 8) * Math.PI * 2; pinnacle(b, Math.round(Math.sin(a) * 14.5) * 0.2, zc + Math.round(Math.cos(a) * 14.5) * 0.2, 21.4, 0.8, 1.4, 0.2, false); }
  b.put(-4, 4, 21.6, 29.6, zc - 4, zc + 4, (i, j, k, x, y, z) => {
    const t = (y - 21.6) / 6.4, d = oct(x, z - zc);
    if (t >= 1) return Math.hypot(x, z - zc) < (y < 28.8 ? 0.4 : 0.2) ? GOLD : null;
    const e = 2.8 * (t < 0.3 ? 1 + 0.12 * Math.sin((t / 0.3) * Math.PI) : 0.03 + 0.97 * (0.5 + 0.5 * Math.cos(((t - 0.3) / 0.7) * Math.PI)) ** 1.15);
    const a = Math.atan2(x, z - zc), rib = Math.abs(((a / (Math.PI / 4) + 0.5) % 1 + 1) % 1 - 0.5) > 0.43;
    return d < e ? (rib ? LEAD2 : snowy(i, k, -0.25) && t < 0.8 ? SNOW : LEAD[(j >> 1) & 1]) : null;
  });
  // the gates: iron, folded back against the passage walls
  for (const s of [-1, 1]) b.put(s * 2.1 - 0.1, s * 2.1 + 0.1, 0, 4.2, -2.6, -0.4, (i, j, k) => (j % 9 === 1 || j === 20 ? GOLD : k % 2 ? rgb(0x2b2f3a) : null));
  return { ...b, skip: (x, y, z, n) => n[1] === -1 && y < 0 };
}

// ------------------------------------------------------------ furniture
// ten rooms in 10 cm voxels, in the hall's own axes: the back wall's face at z -12.25, the side walls' at x +-8.25,
// the arches at z -1. What moves (flasks, gears, planets, screens) is added in src/game/university/halls.js.
const C = { oak: rgb(0x9a6638), oak2: rgb(0x7d5029), pale: rgb(0xd9b27c), white: rgb(0xf2f5fa), grey: rgb(0xaab4c4), steel: rgb(0x7c879a), dark: rgb(0x262e42), black: rgb(0x16181f), red: rgb(0xc8323c), blue: rgb(0x3f86d8), green: rgb(0x3f9a5c), gold: rgb(0xeab23a), cream: rgb(0xf6ead0), slate: rgb(0x2f4a44), purple: rgb(0x8a5ac8), teal: rgb(0x2fb0a0), pink: rgb(0xf08ab8), orange: rgb(0xf0803a), bone: rgb(0xf0e6cc), sand: rgb(0xd8b27a), brick: rgb(0xb05a40) };
const BOOKS = [0xb8323c, 0x2f6ab8, 0x3f8a52, 0xd8a13a, 0x7a4fb0, 0x2b3350, 0xe8dcc0, 0xc8643a].map(rgb);
class Room extends Build {
  constructor() { super(UNI_FINE); }
  box(x, y, z, w, h, d, c) { this.put(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, c); return this; }
  rug(x, z, w, d, c, c2) { this.put(x - w / 2, x + w / 2, 0, 0.1, z - d / 2, z + d / 2, (i, j, k, px, y, pz) => (Math.min(w / 2 - Math.abs(px - x), d / 2 - Math.abs(pz - z)) < 0.3 && Math.min(w / 2 - Math.abs(px - x), d / 2 - Math.abs(pz - z)) > 0.1 ? c2 : c)); }
  table(x, z, w, d, h = 1, c = C.oak) { this.box(x, h - 0.1, z, w, 0.1, d, c); for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(x + sx * (w / 2 - 0.1), 0, z + sz * (d / 2 - 0.1), 0.2, h - 0.1, 0.2, C.oak2); }
  stool(x, z, c = C.oak2) { this.box(x, 0.3, z, 0.7, 0.1, 0.7, c); for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(x + sx * 0.25, 0, z + sz * 0.25, 0.1, 0.3, 0.1, C.oak2); }
  shelf(x, z, w, h = 4, along = 'x', seed = 0) { // books, spines out; along x or z against a wall
    const d = 0.5, bx = along === 'x' ? w : d, bz = along === 'x' ? d : w;
    this.put(x - bx / 2, x + bx / 2, 0, h, z - bz / 2, z + bz / 2, (i, j, k, px, y, pz) => {
      const u = along === 'x' ? px - x : pz - z, n = along === 'x' ? i : k, q = (y - 0.2) % 0.7, row = Math.floor((y - 0.2) / 0.7);
      const deepIn = along === 'x' ? Math.abs(pz - z) : Math.abs(px - x);
      if (y < 0.2 || y > h - 0.15 || Math.abs(u) > w / 2 - 0.12 || q < 0.1 || Math.abs(Math.abs(u) % 2 - 1) > 0.95) return C.oak2;
      if (q > 0.45 + rand3(n, row, seed, 5) * 0.2) return deepIn < 0.12 ? C.oak2 : null;
      return deepIn > 0.17 && rand3(n, row, seed, 8) < 0.08 ? null : BOOKS[Math.floor(rand3(Math.floor(n / 1), row, seed, 6) * BOOKS.length)];
    });
  }
  bottles(x, z, w, h, along = 'z', seed = 1) { const bx = along === 'x' ? w : 0.5, bz = along === 'x' ? 0.5 : w; const P = [C.teal, C.red, C.blue, C.gold, C.green, C.purple, C.white, C.orange]; this.put(x - bx / 2, x + bx / 2, 0, h, z - bz / 2, z + bz / 2, (i, j, k, px, y, pz) => { const n = along === 'x' ? i : k, u = along === 'x' ? px - x : pz - z, q = (y - 0.1) % 0.8, row = Math.floor(y / 0.8), dd = along === 'x' ? Math.abs(pz - z) : Math.abs(px - x); if (q < 0.1 || y < 0.1 || y > h - 0.1 || Math.abs(u) > w / 2 - 0.1) return C.white; if (Math.floor((n + 900) / 3) % 2 && dd < 0.17) { const c = P[Math.floor(rand3(Math.floor((n + 900) / 3), row, seed, 4) * 8)]; return q < 0.4 ? c : q < 0.5 && (n + 900) % 3 === 1 ? C.white : null; } return null; }); }
  lamp(x, z, h = 2.4, c = C.gold) { this.box(x, 0, z, 0.5, 0.1, 0.5, C.oak2); this.box(x, 0.1, z, 0.1, h - 0.4, 0.1, c); this.put(x - 0.3, x + 0.3, h - 0.4, h, z - 0.3, z + 0.3, LIT[2], this.lit); }
  pot(x, z, h = 1.4) { this.box(x, 0, z, 0.6, 0.5, 0.6, C.brick); this.put(x - 0.6, x + 0.6, 0.5, 0.5 + h, z - 0.6, z + 0.6, (i, j, k, px, y, pz) => (Math.hypot(px - x, (y - 0.5 - h / 2) * (1.1 / h), pz - z) < 0.55 && rand3(i, j, k, 2) > 0.3 ? (rand3(i, j, k, 3) > 0.5 ? C.green : rgb(0x57b070)) : null)); }
  board(w = 6.4, y0 = 2.1, h = 3.7, c = C.oak2) { this.put(-w / 2 - 0.2, w / 2 + 0.2, y0 - 0.2, y0 + h + 0.2, -12.25, -12.05, c); this.box(0, y0 - 0.3, -11.95, w, 0.1, 0.3, c); }
}
const ROOMS = [
  function science(r) {
    r.board(); r.rug(0, -5.5, 5, 3, rgb(0xcfd8e6), C.teal);
    for (const s of [-1, 1]) { // two long benches, taps and gas
      r.box(s * 4.9, 0, -5.8, 4.6, 0.9, 1.4, C.white); r.box(s * 4.9, 0.9, -5.8, 4.8, 0.1, 1.6, C.dark);
      for (let k = 0; k < 4; k++) { r.box(s * 4.9 - 1.7 + k * 1.13, 0.2, -5.05, 0.9, 0.5, 0.1, C.grey); r.box(s * 4.9 - 1.7 + k * 1.13, 0.6, -4.95, 0.3, 0.1, 0.1, C.steel); }
      r.box(s * 6.9, 1, -5.8, 0.1, 0.6, 0.1, C.steel); r.box(s * 6.9, 1.5, -5.6, 0.1, 0.1, 0.4, C.steel);
      r.box(s * 3.4, 1, -6.2, 0.9, 0.1, 0.3, C.oak); for (let k = 0; k < 4; k++) r.box(s * 3.4 - 0.3 + k * 0.2, 1.1, -6.2, 0.1, 0.4, 0.1, [C.teal, C.red, C.gold, C.purple][k]); // test tubes
    }
    r.bottles(-8, -9.2, 4.4, 4.1, 'z', 1); r.bottles(8, -9.2, 4.4, 4.1, 'z', 2);
    r.box(6.2, 0, -11.8, 3, 1, 0.9, C.white); r.box(6.2, 1, -12.1, 3, 2.2, 0.2, C.grey); r.box(6.2, 3.1, -11.8, 3, 0.5, 0.9, C.white); for (const x of [4.75, 7.65]) r.box(x, 1, -11.8, 0.1, 2.2, 0.9, C.grey); // the fume cupboard
    r.box(-6.2, 0, -11.8, 3, 1, 0.9, C.white); r.box(-6.2, 1, -11.8, 3, 0.1, 1, C.dark);
    r.box(-6.6, 1.1, -11.7, 0.5, 0.1, 0.6, C.dark); r.box(-6.6, 1.2, -11.9, 0.1, 0.6, 0.1, C.dark); r.box(-6.6, 1.6, -11.7, 0.2, 0.2, 0.5, C.steel); r.box(-6.6, 1.4, -11.5, 0.1, 0.3, 0.1, C.steel); // a microscope
    r.pot(7.6, -2); r.pot(-7.6, -2);
  },
  function computing(r) {
    r.board(6.4, 2.1, 3.7, C.black); r.rug(0, -6, 11, 6, rgb(0x24325e), C.blue);
    for (const x of [-5.4, 0, 5.4]) for (const z of [-4.6]) { r.table(x, z, 3.6, 1.2, 1, C.pale); }
    for (const x of [-5.4, 5.4]) r.table(x, -8.4, 3.6, 1.2, 1, C.pale);
    for (const [x, z] of [[-6.3, -4.6], [-4.5, -4.6], [-0.9, -4.6], [0.9, -4.6], [4.5, -4.6], [6.3, -4.6], [-6.3, -8.4], [-4.5, -8.4], [4.5, -8.4], [6.3, -8.4]]) {
      r.box(x, 1, z + 0.25, 0.5, 0.1, 0.3, C.dark); r.box(x, 1.1, z + 0.35, 0.1, 0.3, 0.1, C.dark); r.box(x, 1.3, z + 0.35, 1.3, 0.9, 0.1, C.dark); // the monitors face -z: coders sit on that side, seen face on from the door
      r.box(x, 1, z - 0.3, 0.8, 0.1, 0.3, C.grey); r.box(x + 0.6, 1, z - 0.2, 0.2, 0.2, 0.2, BOOKS[Math.abs(Math.round(x * 3 + z)) % 8]);
    }
    for (const s of [-1, 1]) for (const z of [-11.2, -10]) r.put(s * 7.9 - 0.4, s * 7.9 + 0.4, 0, 3.6, z - 0.5, z + 0.5, (i, j, k) => (j % 4 === 0 ? C.steel : C.black)); // servers
    r.lamp(-7.6, -2); r.pot(7.6, -2);
  },
  function maths(r) {
    r.board(6.4, 2.1, 3.7); r.rug(0, -10.4, 6, 2, C.green, C.gold);
    for (const z of [-4, -6.8]) for (const x of [-5.4, -2.3, 2.3, 5.4]) { r.table(x, z, 2.2, 0.9, 1); r.box(x, 0.3, z + 1.1, 1.9, 0.1, 0.6, C.oak2); for (const s of [-1, 1]) r.box(x + s * 0.8, 0, z + 1.1, 0.1, 0.3, 0.5, C.oak2); r.box(x - 0.4, 1, z, 0.5, 0.1, 0.4, C.white); r.box(x + 0.5, 1, z, 0.4, 0.2, 0.3, BOOKS[Math.abs(Math.round(x + z)) % 8]); }
    r.shelf(-8, -9, 4.5, 4.2, 'z', 3);
    r.box(7.2, 0, -9.5, 0.9, 0.9, 2.6, C.oak); // an abacus taller than a yeti
    r.box(7.2, 0.9, -10.7, 0.1, 2.6, 0.1, C.oak2); r.box(7.2, 0.9, -8.3, 0.1, 2.6, 0.1, C.oak2); r.box(7.2, 3.4, -9.5, 0.2, 0.2, 2.6, C.oak2);
    for (let w = 0; w < 5; w++) for (let k = 0; k < 9; k++) { const gap = [3, 6, 2, 7, 4][w]; r.box(7.2, 1.2 + w * 0.45, -10.5 + (k + (k >= gap ? 1.4 : 0)) * 0.2, 0.3, 0.3, 0.1, [C.red, C.gold, C.blue, C.green, C.purple][w]); }
    r.lamp(-4.4, -11.2); r.lamp(4.4, -11.2);
  },
  function astronomy(r) {
    r.board(6.4, 2.1, 3.7, C.black);
    r.put(-4, 4, 0, 0.1, -9.3, -1.6, (i, j, k, x, y, z) => { const d = Math.hypot(x, z + 5.4); return d < 3.8 ? (d > 3.6 || Math.abs(d - 2.7) < 0.06 || Math.abs(d - 1.8) < 0.06 ? C.gold : rgb(0x1c2450)) : null; });
    r.box(0, 0, -5.4, 0.8, 0.8, 0.8, C.oak2); r.box(0, 0.8, -5.4, 0.2, 0.8, 0.2, C.gold); // the orrery's foot
    for (const s of [-1, 1]) { // a telescope pointed out over the quad
      const X = s * 6.4, Z = -4.2; for (const [dx, dz] of [[-0.5, -0.4], [0.5, -0.4], [0, 0.6]]) for (let k = 0; k < 12; k++) r.box(X + dx * (1 - k / 12), k * 0.1, Z + dz * (1 - k / 12), 0.1, 0.1, 0.1, C.oak2);
      for (let k = -9; k < 15; k++) { const w = k > 11 ? 0.6 : k > 2 ? 0.5 : 0.3; r.box(X, 1.35 + k * 0.05, Z + k * 0.1, w, w, 0.1, k > 11 || k === 2 ? C.gold : C.white); }
    }
    r.shelf(-8, -9.4, 4, 4.2, 'z', 5); r.shelf(8, -9.4, 4, 4.2, 'z', 6);
    r.table(-5.6, -10.8, 2.4, 1.2); r.table(5.6, -10.8, 2.4, 1.2);
    r.put(4.9, 6.3, 1, 2.6, -11.5, -10.1, (i, j, k, x, y, z) => { const d = Math.hypot(x - 5.6, y - 1.8, z + 10.8); return d < 0.65 ? (noise3(x * 2, y * 2, z * 2, 3) > 0 ? rgb(0x3f9a5c) : rgb(0x2f6ac0)) : null; });
    r.box(-5.9, 1, -10.8, 1, 0.1, 0.8, C.cream);
  },
  function medicine(r) {
    r.board(); r.rug(0, -5.6, 4.4, 4.4, rgb(0xe6f2f2), C.red);
    for (const s of [-1, 1]) { r.box(s * 5.8, 0.3, -5.2, 1.6, 0.3, 3, C.grey); r.box(s * 5.8, 0.6, -5.2, 1.5, 0.2, 2.9, C.white); r.box(s * 5.8, 0.8, -4.7, 1.5, 0.1, 1.9, s < 0 ? C.blue : C.teal); r.box(s * 5.8, 0.8, -6.3, 1, 0.2, 0.6, C.white); r.box(s * 5.8, 0, -6.7, 1.6, 1.4, 0.1, C.steel); for (const z of [-3.8, -6.5]) for (const x of [-0.7, 0.7]) r.box(s * 5.8 + x, 0, z, 0.1, 0.3, 0.1, C.steel); }
    r.box(0, 0, -5.6, 1.4, 0.9, 1.4, C.white); r.box(0, 0.9, -5.6, 1.2, 0.1, 1.2, C.steel); // the heart's plinth
    const bone = (x, y, z, w, h, d) => r.box(-7.4 + x, y, -10.4 + z, w, h, d, C.bone); // the skeleton
    bone(0, 2.1, 0, 0.5, 0.5, 0.5); r.box(-7.5, 2.3, -10.1, 0.1, 0.1, 0.1, C.black); r.box(-7.2, 2.3, -10.1, 0.1, 0.1, 0.1, C.black); bone(0, 1.1, 0, 0.1, 1, 0.1); for (let k = 0; k < 4; k++) bone(0, 1.35 + k * 0.18, 0, 0.7 - k * 0.05, 0.1, 0.4); bone(0, 1, 0, 0.6, 0.2, 0.3); for (const s of [-1, 1]) { bone(s * 0.2, 0.1, 0, 0.1, 0.9, 0.1); bone(s * 0.45, 1.05, 0, 0.1, 0.9, 0.1); bone(s * 0.2, 0.1, 0.1, 0.1, 0.1, 0.3); }
    r.box(-7.4, 0, -10.4, 0.8, 0.1, 0.8, C.dark);
    r.bottles(8, -10.2, 3.4, 3.7, 'z', 4); r.box(7.4, 0, -2, 0.9, 1, 0.9, C.white); r.pot(-7.5, -2);
  },
  function engineering(r) {
    r.board(6.4, 2.1, 3.7, C.steel); r.rug(0, -5.8, 6, 3.6, rgb(0x4a5264), C.orange);
    for (const s of [-1, 1]) { r.box(s * 6.6, 0.8, -6, 2.4, 0.2, 5, C.oak); for (const z of [-3.8, -8.2]) for (const x of [-0.9, 0.9]) r.box(s * 6.6 + x, 0, z, 0.3, 0.8, 0.3, C.steel); }
    for (let k = 0; k < 30; k++) { // a truss bridge model across the left bench
      const z = -8.1 + k * 0.14, p = Math.abs(((k / 5) % 2) - 1); r.box(-6.2, 1.1, z, 0.1, 0.1, 0.2, C.red); r.box(-7, 1.1, z, 0.1, 0.1, 0.2, C.red); r.box(-6.6, 1.1, z, 0.8, 0.1, 0.2, C.grey);
      for (const x of [-6.2, -7]) { if (k > 4 && k < 26) r.box(x, 1.9, z, 0.1, 0.1, 0.2, C.red); r.box(x, 1.2 + p * 0.7, z, 0.1, 0.1, 0.2, C.red); }
    }
    r.box(6.2, 1, -8, 0.8, 0.5, 0.5, C.red); r.box(6.6, 1, -4.4, 0.5, 0.3, 0.8, C.green); // a vice and an engine
    r.put(-8.25, -8.05, 2.2, 4.6, -11.4, -8.4, (i, j, k) => ((j + k) % 6 === 0 ? C.dark : C.pale)); for (let k = 0; k < 6; k++) r.box(-8, 2.6 + (k % 2) * 0.9, -11 + k * 0.45, 0.1, 0.7, 0.1, k % 3 ? C.steel : C.red);
    r.box(0, 0, -5.8, 1.6, 0.4, 1.6, C.dark); for (const s of [-1, 1]) r.box(s * 4.4, 0, -11.4, 1, 1.2, 1, C.oak);
    r.lamp(7.7, -11.6);
  },
  function economics(r) {
    r.board(6.4, 2.1, 3.7, C.black); r.rug(0, -5.6, 7, 4.4, rgb(0x1d4a3a), C.gold);
    r.put(-2.2, 2.2, 0, 1, -7.4, -3.8, (i, j, k, x, y, z) => { const d = Math.hypot(x / 2.1, (z + 5.6) / 1.7); return y > 0.9 ? (d < 1 ? (d > 0.92 ? C.gold : C.oak) : null) : d < 0.35 ? C.oak2 : null; });
    for (const s of [-1, 1]) { r.table(s * 6.4, -6.4, 1.3, 5, 1, C.dark); for (const z of [-4.8, -6.4, -8]) { r.box(s * 6.7, 1.3, z, 0.1, 0.9, 1.3, C.black); r.box(s * 6.7, 1, z, 0.2, 0.3, 0.2, C.black); } }
    for (const [x, z, n] of [[-0.5, -5.4, 5], [-0.1, -5.9, 8], [0.4, -5.3, 3], [0.6, -5.9, 6]]) for (let k = 0; k < n; k++) r.box(x, 1 + k * 0.1, z, 0.3, 0.1, 0.3, k % 2 ? C.gold : rgb(0xffd766));
    for (const s of [-1, 1]) { r.put(s * 5.6 - 1.4, s * 5.6 + 1.4, 0, 3.6, -12.25, -11.7, (i, j, k, x, y) => (Math.abs(x - s * 5.6) < 0.9 && Math.hypot(x - s * 5.6, y - 1.9) < 0.9 ? (Math.hypot(x - s * 5.6, y - 1.9) > 0.7 ? C.gold : C.steel) : C.grey)); }
    r.pot(-7.6, -2); r.pot(7.6, -2);
  },
  function law(r) {
    r.board(6.4, 2.6, 3.3); r.rug(0, -4.6, 2.4, 6, C.red, C.gold);
    r.put(-3.2, 3.2, 0, 0.6, -11.9, -9.2, C.oak2); r.put(-3.2, 3.2, 0.6, 1.9, -9.6, -9.2, (i, j, k, x, y) => (y > 1.7 ? C.oak : ((i + 100) % 8) < 1 ? C.oak2 : C.oak)); // the judge's bench
    r.box(0, 1.9, -9.4, 0.5, 0.1, 0.3, C.gold);
    r.box(4.8, 0, -8.8, 1.6, 0.3, 1.6, C.oak2); r.put(4, 5.6, 0.3, 1.2, -8.2, -8, C.oak); r.put(4, 4.2, 0.3, 1.2, -9.6, -8, C.oak); // the witness stand
    for (const [y, x] of [[0.1, -5.9], [0.5, -7.3]]) { r.box(x, 0, -5.6, 1.4, y + 0.1, 5.4, C.oak2); r.box(x + 0.6, y, -5.6, 0.1, 0.9, 5.4, C.oak); } // the jury
    for (const s of [-1, 1]) r.table(s * 2.6 + 1, -4.6, 2.2, 1, 1);
    r.shelf(8, -5.4, 5.4, 4.4, 'z', 11); r.shelf(-5.6, -12, 3.4, 4.4, 'x', 12); r.shelf(5.6, -12, 3.4, 4.4, 'x', 13);
  },
  function arts(r) {
    r.board(6.4, 2.1, 3.7, C.gold); r.rug(3.9, -6, 5, 5, C.purple, C.pink);
    // the grand piano
    r.put(2.6, 5.4, 0.8, 1.1, -7.6, -5, (i, j, k, x, y, z) => (z > -5.7 || (x - 2.6) < 2.8 - (-5.7 - z) * 0.75 ? C.black : null)); r.box(4, 0.8, -4.8, 2.8, 0.2, 0.5, C.black); r.put(2.7, 5.3, 1, 1.1, -5, -4.6, (i) => (((i % 7) + 7) % 7 === 0 ? C.black : C.white));
    for (const [x, z] of [[2.9, -5], [5.1, -5], [3, -7.2]]) r.box(x, 0, z, 0.2, 0.8, 0.2, C.black); for (let k = 0; k < 14; k++) r.box(3.8 - k * 0.03, 1.2 + k * 0.09, -6.4 + 0, 0.1, 0.1, 2, C.black);
    r.box(4, 0.3, -3.6, 1.2, 0.1, 0.6, C.red); for (const s of [-1, 1]) r.box(4 + s * 0.5, 0, -3.6, 0.1, 0.3, 0.5, C.black);
    for (const [x, z] of [[-6.4, -4.2], [-3.8, -4.2], [-6.4, -7.8], [-3.8, -7.8]]) { for (const s of [-0.5, 0.5]) for (let k = 0; k < 24; k++) r.box(x + s * (1 - k / 40), k * 0.1, z + 0.1, 0.1, 0.1, 0.1, C.oak2); r.box(x, 0.9, z, 1.5, 0.1, 0.2, C.oak); r.box(x, 1, z, 1.5, 1.3, 0.1, C.white); } // easels, painted in the game
    r.box(-7.6, 0, -11.4, 0.9, 1.1, 0.9, C.white); r.box(-7.6, 1.1, -11.4, 0.6, 0.3, 0.4, C.cream); r.box(-7.6, 1.4, -11.4, 0.6, 0.7, 0.6, C.cream); r.box(-7.6, 1.6, -11.1, 0.4, 0.3, 0.1, rgb(0xd8cba8)); // a bust
    for (let k = 0; k < 6; k++) { r.box(-5.1 + (k % 2) * 0.3, 0, -5.6 - Math.floor(k / 2) * 0.4, 0.2, 0.3, 0.2, C.grey); r.box(-5.1 + (k % 2) * 0.3, 0.3, -5.6 - Math.floor(k / 2) * 0.4, 0.2, 0.1, 0.2, [C.red, C.blue, C.gold, C.green, C.purple, C.orange][k]); }
    r.box(7.6, 0.2, -9.6, 0.5, 1.2, 0.9, C.oak); r.box(7.6, 1.4, -9.6, 0.2, 1.3, 0.2, C.oak2); r.box(7.6, 0.2, -10.9, 0.5, 1, 0.8, rgb(0xb0642e)); r.box(7.6, 1.2, -10.9, 0.2, 1, 0.2, C.oak2);
  },
  function history(r) {
    r.board(); // a dig in the floor: a raised bed of earth, a grid of string, bones and pots coming out of it
    r.put(-4.2, 4.2, 0, 0.5, -8.2, -3, (i, j, k, x, y, z) => (Math.max(Math.abs(x) - 4, Math.abs(z + 5.6) - 2.4) > 0 ? C.oak2 : y < 0.3 + noise3(x * 0.6, 0, z * 0.6, 3) * 0.12 ? (noise3(x, y, z, 5) > 0.1 ? C.sand : rgb(0xc49a62)) : null));
    for (const x of [-1.4, 1.4]) r.box(x, 0.5, -5.6, 0.1, 0.1, 5, C.white); r.box(0, 0.5, -5.6, 8, 0.1, 0.1, C.white);
    for (let k = 0; k < 26; k++) { const x = -3 + k * 0.2, y = 0.45 + Math.sin(k * 0.13) * 0.25; r.box(x, y, -6.6, 0.2, 0.2, 0.2, C.bone); if (k > 6 && k < 18 && k % 2) for (const s of [-1, 1]) for (let q = 1; q < 5; q++) r.box(x, y + 0.15 - q * 0.04, -6.6 + s * q * 0.12, 0.1, 0.1, 0.1, C.bone); } r.box(2.6, 0.5, -6.6, 0.9, 0.5, 0.6, C.bone); r.box(3.1, 0.5, -6.6, 0.5, 0.3, 0.4, C.bone); r.box(2.7, 0.7, -6.3, 0.2, 0.2, 0.1, C.black); // a long-necked skeleton
    const urn = (x, z, h, c, y = 0) => r.put(x - 0.5, x + 0.5, y, y + h, z - 0.5, z + 0.5, (i, j, k, px, py, pz) => { const t = (py - y) / h, e = 0.16 + 0.26 * Math.sin(Math.min(1, t * 1.15) * Math.PI) + (t > 0.9 ? 0.1 : 0); return Math.hypot(px - x, pz - z) < e ? (Math.abs(t - 0.5) < 0.1 ? C.black : c) : null; });
    urn(-2.6, -4.2, 0.9, C.orange, 0.2); urn(2.7, -4.3, 0.7, C.brick, 0.2);
    for (const s of [-1, 1]) { r.box(s * 7.4, 0, -6, 1.2, 0.9, 4.6, C.oak); r.box(s * 7.4, 0.9, -6, 1.2, 0.1, 4.6, C.cream); }
    urn(-7.4, -4.6, 1.3, C.orange, 1); urn(-7.4, -6, 1.6, C.brick, 1); urn(-7.4, -7.4, 1.1, C.orange, 1);
    for (const [z, h] of [[-4.6, 1.2], [-5.4, 1.5], [-6.6, 1.5], [-7.4, 1.2]]) r.box(7.4, 1, z, 0.4, h, 0.4, C.grey); r.box(7.4, 2.5, -6, 0.4, 0.3, 1.8, C.grey); // a stone circle, small
    for (const x of [-5.2, 5.2]) { r.box(x, 0, -11.4, 1, 0.3, 1, C.cream); r.put(x - 0.4, x + 0.4, 0.3, 3.6, -11.8, -11, (i, j, k, px, y, pz) => (Math.hypot(px - x, pz + 11.4) < 0.4 ? ((i + k) & 1 ? C.cream : rgb(0xe6d8b4)) : null)); r.box(x, 3.6, -11.4, 1, 0.3, 1, C.cream); }
  },
];
export const buildRoom = (i) => { const r = new Room(); ROOMS[i](r); return r; };

// the library's inside: bookcases between the arches, reading tables, the librarian's round desk
export function buildLibrary() {
  const r = new Room();
  for (let n = 0; n < 4; n++) { // against the four windows' bays
    const a = ((n + 0.5) / 4) * Math.PI * 2;
    for (const da of [-0.36, 0, 0.36]) {
      const R = 9.4, cx = Math.sin(a + da) * R, cz = Math.cos(a + da) * R, h = da ? 4.4 : 1;
      r.each(cx - 2, cx + 2, 0, h, cz - 2, cz + 2, (i, j, k, x, y, z) => {
        const u = (x - cx) * Math.cos(a + da) - (z - cz) * Math.sin(a + da), w = (x - cx) * Math.sin(a + da) + (z - cz) * Math.cos(a + da);
        if (Math.abs(u) > 1.45 || Math.abs(w) > 0.3) return;
        const q = (y - 0.2) % 0.7, row = Math.floor((y - 0.2) / 0.7), n0 = Math.floor((u + 9) / 0.12);
        const wood = y < 0.2 || y > h - 0.15 || Math.abs(u) > 1.33 || q < 0.1 || w > 0;
        if (wood) r.g.set(i, j, k, C.oak2); else if (q < 0.45 + rand3(n0, row, n, 5) * 0.2) r.g.set(i, j, k, BOOKS[Math.floor(rand3(n0, row, n, 6) * 8)]);
      });
    }
  }
  r.put(-2.2, 2.2, 0, 1.1, -2.2, 2.2, (i, j, k, x, y, z) => { const d = Math.hypot(x, z); return d < 2.1 && d > 1.4 && !(Math.abs(x) < 0.5 && z < 0) ? (y > 1 ? C.oak : (Math.floor(Math.atan2(x, z) * 8) & 1 ? C.oak2 : C.oak)) : null; });
  r.put(-1.4, 1.4, 1.1, 1.3, 1.4, 2, (i, j, k, x) => (Math.abs(x) > 0.7 && Math.abs(x) < 1.2 ? BOOKS[Math.abs(i) % 8] : null));
  for (const [x, z] of [[-5, 0], [5, 0], [0, -5.4]]) { const w = z ? 3 : 1.4, d = z ? 1.4 : 3; r.table(x, z, w, d); r.box(x, 1, z, 0.2, 0.4, 0.2, C.gold); r.put(x - 0.3, x + 0.3, 1.4, 1.6, z - 0.3, z + 0.3, rgb(0x8affc0), r.lit); r.box(x + (z ? 0.9 : 0), 1, z + (z ? 0 : 0.9), 0.5, 0.1, 0.4, C.white); r.box(x - (z ? 0.9 : 0), 1, z - (z ? 0 : 0.9), 0.4, 0.2, 0.3, BOOKS[1]); }
  return r;
}
