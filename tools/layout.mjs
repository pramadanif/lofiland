// Static world layout for Lofi's Winter Den: one flat snowy valley, a round
// plaza in the middle, four straight paths, one zone at the end of each, and
// an ice cliff with Lofi's cave closing off the north side. Everything is in
// metres on the ground plane (x east, z south, y up); Lofi faces +z, towards
// the entrance and the default camera.
//
// Props are CC0 models (ZaddyFi winter pack, Makovice Cold Biome) the viewer
// instances; this file only decides where each one stands. See CREDITS.md.

export const WORLD_HALF = 30;
export const PLAZA = { center: [0, 0], radius: 6 };
export const LOFI = [0, 0.8];
export const TREE = [-4.5, -3]; // the community Christmas tree
export const CLIFF_Z = -22; // front face of the ice cliff
export const CAVE = { x: 0, width: 4.4, height: 3.4, depth: 7 };
export const PATH_HALF = 1;
export const WELL = [7, -18.4]; // Lofi Foundation's Well of Light
export const BILLBOARD = { pos: [-7, -19], w: 4.4, h: 2.4, y: 1.6 };

// ---------------------------------------------------------------- festival grounds
// South of the gate: a sleigh-race stadium and the Avalanche roller coaster.
// Stadium centreline: two straights of 2*half joined by half circles of radius r.
export const RACE = { center: [6, 47], half: 9, radius: 7, width: 3.2 };
export const GRANDSTAND = { x0: 1.5, x1: 14.5, z: 37.2, tiers: 3, step: [0.45, 0.8] }; // front edge z, tier rise/depth
export const SCOREBOARD = { pos: [17.4, 36.8], w: 2.6, h: 1.4, y: 2.2 };
export const STATION = { x0: -18.5, x1: -7.5, z: 31, deck: 0.48 }; // deck: height of the kit's platform tiles
export const KIT = 1.6; // Kenney Coaster Kit units -> metres
// Avalanche coaster: closed Catmull-Rom loop through these points (x, y, z)
export const COASTER = [
  [-7.5, 0.05, 31], [-18.5, 0.05, 31], [-23.5, 1.6, 33.2], [-25.6, 7.5, 38.5], [-25.6, 12, 44.5], [-24.8, 14.6, 50],
  [-21.5, 12.8, 55.5], [-15.5, 3.2, 59.5], [-8, 2.6, 61], [-1.5, 7.2, 61.5], [5, 3.4, 61.5], [12, 8.6, 60.8],
  [19, 4.4, 59.6], [25, 6.6, 55], [27.2, 10.2, 48], [26, 7.4, 40.5], [21, 4.2, 34.8], [13, 4.8, 32.4], [3, 3.6, 31.6],
];
export const RACERS = [
  { name: 'MINTY', fur: '#d6fff0', face: '#46c2b4', accent: '#2aa860' },
  { name: 'ROSIE', fur: '#ffd9e8', face: '#e486b0', accent: '#e0283a' },
  { name: 'HONEY', fur: '#ffe3a3', face: '#e0a050', accent: '#f2b632' },
  { name: 'LILAC', fur: '#e8dcff', face: '#9a7ae0', accent: '#9a4ae0' },
];
// a point on the stadium at distance s along a lane d metres out from the centreline
export function stadium(s, d = 0) {
  const { center: [cx, cz], half, radius } = RACE, r = radius + d;
  const st = 2 * half, arc = Math.PI * r, total = 2 * st + 2 * arc;
  s = ((s % total) + total) % total;
  if (s < st) return { x: cx - half + s, z: cz - r, tx: 1, tz: 0, total };
  s -= st;
  if (s < arc) { const a = -Math.PI / 2 + s / r; return { x: cx + half + Math.cos(a) * r, z: cz + Math.sin(a) * r, tx: -Math.sin(a), tz: Math.cos(a), total }; }
  s -= arc;
  if (s < st) return { x: cx + half - s, z: cz + r, tx: -1, tz: 0, total };
  s -= st;
  const a = Math.PI / 2 + s / r;
  return { x: cx - half + Math.cos(a) * r, z: cz + Math.sin(a) * r, tx: -Math.sin(a), tz: Math.cos(a), total };
}

// ---------------------------------------------------------------- cliff shape
// Shared with tools/habitat.mjs (which builds the voxels); x is in cliff
// voxels (0.2 m). The front face bulges a little away from the cave and both
// wings curve forward so the valley reads as enclosed from any angle.
export const CLIFF_VOXEL = 0.2;
export const cliffFrontOffset = (x) => {
  const bulge = (3 * Math.sin(x * 0.022) + 2 * Math.sin(x * 0.058 + 0.7)) * Math.min(1, Math.max(0, (Math.abs(x) - 30) / 30));
  const ax = Math.abs(x) - 145; // wings start 29 m out
  return Math.round(bulge + (ax > 0 ? (ax * ax) / 11 : 0));
};
export const cliffWave = (x) => 0.5 * Math.sin(x * 0.024) + 0.3 * Math.sin(x * 0.062 + 1.3);
// height (m) of the terrace d metres behind the front face
export const cliffTerrace = (x, d) => {
  const w = cliffWave(x);
  return d < 3.6 + w ? 4.6 : d < 7.6 + w * 1.4 ? 8 : 11.5 + w * 1.6;
};

// straight paths (polyline + half width)
export const PATHS = [
  { name: 'entrance', pts: [[0, PLAZA.radius - 0.5], [0, 27]], w: PATH_HALF },
  { name: 'cave', pts: [[0, -PLAZA.radius + 0.5], [0, CLIFF_Z - 1]], w: PATH_HALF },
  { name: 'snowball', pts: [[-PLAZA.radius + 0.5, 0], [-13, 0]], w: PATH_HALF },
  { name: 'rink', pts: [[PLAZA.radius - 0.5, 0], [12, 0]], w: PATH_HALF },
  { name: 'sled', pts: [[-3.8, 4.6], [-12, 13]], w: 0.8 },
  { name: 'market', pts: [[3.8, 4.6], [12, 13]], w: 0.8 },
  { name: 'candy', pts: [[-PATH_HALF, -13], [-12, -13]], w: 0.8 },
  { name: 'pen', pts: [[PATH_HALF, -13], [12, -13]], w: 0.8 },
  { name: 'south', pts: [[-21, 20.4], [21, 20.4]], w: 0.8 },
  // through the gate to the festival grounds: the grandstand and the coaster station
  { name: 'festival', pts: [[0, 26], [0, 37.6]], w: PATH_HALF },
  { name: 'station', pts: [[0, 29.2], [-18.5, 29.2]], w: 0.8 },
  { name: 'promenade', pts: [[0, 37.6], [17, 37.6]], w: 0.8 },
];

// zones at the end of each path: x0, z0, x1, z1
export const ZONES = {
  snowball: [-22, -5, -13, 5], // Snowball Toss
  rink: [12, -4, 22, 4], // Ice Glide
  sled: [-17, 11, -9, 19], // Sled Dash
  market: [9, 11, 17, 19], // gifts, cocoa, the reindeer
  candy: [-22, -18, -12, -8], // gingerbread house and cookie friends
  pen: [12, -18, 22, -8], // the fawns
  marketRow: [4, 21.4, 22, 24.6], // Christmas market stalls along the south
  parade: [-22, 21.4, -4, 24.6], // snowman parade
};

const props = [];
// rot: yaw; tilt: pitch about the model's own x axis (roof panels)
const place = (model, x, z, { rot = 0, scale = 1, y = 0, tilt = 0 } = {}) =>
  props.push({ model, pos: [+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)], rot: +rot.toFixed(3), scale: +scale.toFixed(3), ...(tilt ? { tilt: +tilt.toFixed(3) } : {}) });
// yaw that turns a +z-facing model towards (tx, tz)
const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// tiny deterministic jitter so rows don't look stamped
const jitter = (i, k = 1) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1) * 0.5;

// ---------------------------------------------------------------- plaza
const GIFTS = ['gift_red_gold', 'gift_green_stripes', 'gift_blue_dots', 'gift_purple_tall', 'gift_teal_flat', 'gift_pink_small', 'gift_round_red', 'presents_pile_small'];
GIFTS.forEach((m, i) => {
  const a = Math.PI * (0.15 + (i / (GIFTS.length - 1)) * 0.75); // front arc of the tree
  const r = 2.6 + (i % 2) * 0.5;
  place(m, TREE[0] + Math.cos(a) * r, TREE[1] + Math.sin(a) * r, { rot: i * 0.7, scale: 1.4 });
});
place('igloo', 5, -3.4, { rot: facing(5, -3.4, 0, 2), scale: 1 });
// the plaza rim: little decorated trees and giant baubles between the paths
// (paths leave at 0°, 45°, 90°, 135°, 180° and 270°)
[[22, 'xmas_tree_small'], [67, 'ornament_ball_red'], [112, 'ornament_ball_gold'], [158, 'xmas_tree_small'],
 [292, 'xmas_tree_small'], [315, 'ornament_ball_striped'], [338, 'xmas_tree_small'], [247, 'ornament_ball_blue']].forEach(([deg, m]) => {
  const a = (deg * Math.PI) / 180, r = PLAZA.radius + 0.7;
  const ball = m.startsWith('ornament');
  place(m, Math.cos(a) * r, Math.sin(a) * r, { rot: a, scale: ball ? 6 : 1.25 });
});

// ---------------------------------------------------------------- paths
for (const z of [9, 14, 19, 24]) for (const s of [-1, 1]) place('lantern_post', s * 2, z, { rot: -s * Math.PI / 2, scale: 0.6 });
for (const z of [-9, -14, -19]) for (const s of [-1, 1]) place('lantern_post', s * 2, z, { rot: -s * Math.PI / 2, scale: 0.6 });
// candy lane: giant lollipops between the entrance lanterns
for (const z of [11.5, 16.5, 21.5]) for (const s of [-1, 1]) place('lollipop_swirl', s * 2.1, z, { rot: s > 0 ? 0 : Math.PI, scale: 4 });
// entrance gate: a pair of big candy canes
place('candy_cane_yard', -1.8, 26.5, { rot: 0, scale: 2.2 });
place('candy_cane_yard', 1.8, 26.5, { rot: Math.PI, scale: 2.2 });
// cave mouth and the hearth inside
place('lantern_candle', -CAVE.width / 2 - 0.7, CLIFF_Z + 0.6, { scale: 1.4 });
place('lantern_candle', CAVE.width / 2 + 0.7, CLIFF_Z + 0.6, { scale: 1.4 });
place('fireplace_stone', 0, CLIFF_Z - CAVE.depth + 1.2, { scale: 1.1 });
place('wreath_classic', 0, CLIFF_Z + 0.12, { y: CAVE.height + 0.25, scale: 1.2 });

// ---------------------------------------------------------------- snowball yard
{
  const [x0, z0, x1, z1] = ZONES.snowball;
  place('snowman_top_hat', x0 + 2, 0, { rot: Math.PI / 2, scale: 0.85 });
  place('snowman_small_beanie', x0 + 2.5, z0 + 1.6, { rot: Math.PI / 2, scale: 0.8 });
  place('snowman_small_beanie', x0 + 2.5, z1 - 1.6, { rot: Math.PI / 2, scale: 0.8 });
  place('snow_fort_wall', x1 - 2, -2.6, { rot: Math.PI / 2 });
  place('snow_fort_wall', x1 - 2, 2.6, { rot: Math.PI / 2 });
  place('snowball_pile', x1 - 1, -1.4, { scale: 1.5 });
  place('snowball_pile', x1 - 1, 1.4, { scale: 1.5 });
  // picket fence on three sides, open towards the plaza
  for (let x = x0 + 1.1; x < x1; x += 2.2) {
    place('fence_picket_snow', x, z0 - 0.3);
    place('fence_picket_snow', x, z1 + 0.3);
  }
  for (let z = z0 + 1.1; z < z1; z += 2.2) place('fence_picket_snow', x0 - 0.3, z, { rot: Math.PI / 2 });
}

// ---------------------------------------------------------------- ice rink
{
  const [x0, z0, x1, z1] = ZONES.rink;
  for (let x = x0 + 1; x < x1; x += 2) {
    for (let z = z0 + 1; z < z1; z += 2) place('rink_ice_tile', x, z);
    place('rink_border_straight', x, z0 - 0.15);
    place('rink_border_straight', x, z1 + 0.15, { rot: Math.PI });
  }
  for (let z = z0 + 1; z < z1; z += 2) {
    place('rink_border_straight', x1 + 0.15, z, { rot: -Math.PI / 2 });
    if (Math.abs(z) > 1.5) place('rink_border_straight', x0 - 0.15, z, { rot: Math.PI / 2 }); // gap = entrance
  }
  place('rink_bench', (x0 + x1) / 2 - 2, z1 + 1.6, { rot: Math.PI });
  place('rink_bench', (x0 + x1) / 2 + 2, z1 + 1.6, { rot: Math.PI });
  place('ice_skates', (x0 + x1) / 2, z1 + 1.4, { rot: 0.4, scale: 1.3 });
  // coloured string lights along the long borders
  for (let x = x0 + 1; x < x1; x += 2) {
    place('lights_string_multi', x, z0 - 0.15, { y: 0.8 });
    place('lights_string_multi', x, z1 + 0.15, { y: 0.8, rot: Math.PI });
  }
}

// ---------------------------------------------------------------- sled station
{
  const [x0, z0, x1, z1] = ZONES.sled;
  place('sleigh', x0 + 2.5, z0 + 3, { rot: facing(x0 + 2.5, z0 + 3, 0, 0), scale: 1.3 });
  place('toboggan_red', x0 + 5.5, z0 + 5.5, { rot: 0.9, scale: 1.2 });
  place('sled_wood', x0 + 6, z0 + 2, { rot: 0.5, scale: 1.2 });
  place('presents_pile_small', x0 + 1.6, z0 + 5.8, { rot: 0.3, scale: 1.3 });
}

// ---------------------------------------------------------------- market
{
  const [x0, z0, x1, z1] = ZONES.market;
  place('market_cart', x0 + 2.5, z0 + 2.5, { rot: facing(x0 + 2.5, z0 + 2.5, 0, 0), scale: 1.3 });
  place('festive_table', x0 + 5.5, z0 + 4.5, { rot: facing(x0 + 5.5, z0 + 4.5, 0, 0) });
  place('reindeer_fawn', x0 + 2, z0 + 5.8, { rot: facing(x0 + 2, z0 + 5.8, 0, 0), scale: 1.5 });
  place('hot_cocoa_mug', x0 + 5.1, z0 + 4.4, { y: 1.02, scale: 2 });
  place('hot_cocoa_mug', x0 + 5.9, z0 + 4.7, { y: 1.02, scale: 2, rot: 2 });
}

// ---------------------------------------------------------------- candy corner
// A gingerbread cottage assembled from the ZaddyFi kit pieces (real cookie
// size, scaled up K times), ringed by candy fence, lollipop trees and gumdrops.
{
  const [x0, z0, x1, z1] = ZONES.candy;
  const hx = (x0 + x1) / 2, hz = (z0 + z1) / 2 - 0.5, K = 9;
  const at = (m, lx, ly, lz, o = {}) => place(m, hx + lx * K, hz + lz * K, { ...o, y: ly * K, scale: K });
  at('gb_base_board', 0, 0, 0);
  const B = 0.03; // board thickness
  at('gb_wall_front', 0, B, 0.12);
  at('gb_wall_front', 0, B, -0.12, { rot: Math.PI });
  at('gb_wall_side', 0.14, B, 0, { rot: Math.PI / 2 });
  at('gb_wall_side', -0.14, B, 0, { rot: -Math.PI / 2 });
  at('gb_roof_panel', 0, B + 0.235, 0.062, { tilt: Math.PI / 4 });
  at('gb_roof_panel', 0, B + 0.235, -0.062, { tilt: -Math.PI / 4, rot: Math.PI });
  at('gb_chimney', 0.08, B + 0.29, -0.07);
  at('gb_gumdrops', -0.12, B, 0.19);
  at('gb_gumdrops', 0.12, B, 0.19, { rot: Math.PI });
  // candy fence along the front, open in the middle for the path
  for (const lx of [-3.8, -2.3, 2.3, 3.8]) place('gb_candy_fence', hx + lx, z1 - 0.4, { scale: 6 });
  for (const [lx, lz] of [[-4.2, -3.2], [4.2, -3.2], [-4.2, 1], [4.2, 1]]) place('gb_lollipop_tree', hx + lx, hz + lz, { scale: 6, rot: lx });
  // cookie friends standing guard
  place('gingerbread_man', hx - 2.6, z1 - 1.6, { scale: 6, rot: 0.3 });
  place('gingerbread_woman', hx + 2.6, z1 - 1.6, { scale: 6, rot: -0.3 });
  place('gingerbread_kid', hx + 3.6, z1 - 2.6, { scale: 6, rot: -0.6 });
}

// ---------------------------------------------------------------- fawn pen
{
  const [x0, z0, x1, z1] = ZONES.pen;
  for (let x = x0 + 1.1; x < x1; x += 2.2) {
    place('fence_rail_snow', x, z0);
    place('fence_rail_snow', x, z1);
  }
  for (let z = z0 + 1.1; z < z1; z += 2.2) {
    place('fence_rail_snow', x1, z, { rot: Math.PI / 2 });
    if (Math.abs(z + 13) > 1.4) place('fence_rail_snow', x0, z, { rot: Math.PI / 2 }); // gate on the path
  }
  place('reindeer_fawn', x0 + 4, z0 + 3, { rot: 0.8, scale: 1.5 });
  place('reindeer_fawn', x0 + 7, z0 + 6.5, { rot: -2.2, scale: 1.5 });
  place('reindeer_fawn', x0 + 8, z0 + 2.4, { rot: 3.6, scale: 1.4 });
  place('snowball_pile', x0 + 2, z1 - 1.5, { scale: 1.3 });
  place('xmas_tree_small', x1 - 1.4, z1 - 1.4, { scale: 1.2 });
}

// ---------------------------------------------------------------- borders
// pines in tidy rows along the west, east and south edges
const pine = (i, x, z) => {
  const m = i % 3 === 0 ? 'snow_pine_large' : 'snow_pine_medium';
  place(m, x + jitter(i, 1), z + jitter(i, 2), { rot: i * 1.3, scale: m === 'snow_pine_large' ? 0.8 : 1 });
};
let n = 0;
for (let z = CLIFF_Z + 3; z <= 26; z += 4) {
  pine(n++, -27, z);
  pine(n++, 27, z);
}
for (let z = 30; z <= 64; z += 4) {
  pine(n++, -30.5, z);
  pine(n++, 30.5, z);
}
for (let x = -27; x <= 27; x += 4) pine(n++, x, 66);
// low hedge separating the den from the festival grounds, open at the gate
for (let x = -25; x <= 25; x += 2.2) if (Math.abs(x) > 3) place('snow_bush', x, 27.6, { rot: x, scale: 0.6 });
// small pines framing the cliff foot and the corners of each zone
for (const x of [-25, -20, -15, -9, 9, 15, 20, 25]) place('snow_pine_small', x + jitter(x), CLIFF_Z + 1.6, { rot: x, scale: 1.1 });
for (const [x, z] of [[-24, -8], [-24, 8], [24, -7], [24, 7]]) place('snow_pine_small', x, z, { rot: x + z });
// ice spikes and boulders at the cliff foot, mirrored left and right
for (const s of [-1, 1]) {
  place('cb:Icycle', s * 6.5, CLIFF_Z + 0.8, { rot: s, scale: 0.35 });
  place('cb:Icycle', s * 17.5, CLIFF_Z + 0.8, { rot: s * 2, scale: 0.45 });
  place('snow_rock_large', s * 12, CLIFF_Z + 1.4, { rot: s * 0.7 });
  place('snow_rock_small', s * 23, 22, { rot: s });
}

// ---------------------------------------------------------------- market row
{
  const z = 23.4;
  [[6, 'market_cart'], [9.5, 'festive_table'], [13, 'market_cart'], [16.5, 'festive_table'], [20, 'market_cart']].forEach(([x, m], i) =>
    place(m, x, z, { rot: Math.PI, scale: m === 'market_cart' ? 1.4 : 1 }));
  for (const [x, m, y] of [[9.1, 'cookies_and_milk', 1.02], [9.9, 'hot_cocoa_whipped', 1.02], [16.1, 'xmas_tree_tabletop', 1.02], [16.9, 'candle_trio', 1.02]])
    place(m, x, z, { y, scale: 1.8, rot: Math.PI });
  for (const x of [7.8, 11.3, 14.8, 18.3]) place('presents_pile_small', x, z + 0.4, { rot: x, scale: 1.1 });
  // a garland of lights strung over the stalls
  for (let x = 5; x <= 21; x += 2.55) place('garland_lit', x, z + 1, { y: 2.3, rot: Math.PI });
}

// ---------------------------------------------------------------- snowman parade
{
  const z = 23.2;
  const MEN = ['snowman_classic', 'snowman_earmuffs', 'snowman_top_hat', 'snowman_small_beanie'];
  [-20, -16, -12, -8].forEach((x, i) => place(MEN[i], x, z, { rot: Math.PI + (i - 1.5) * 0.12, scale: 0.75 + (i % 2) * 0.1 }));
  for (const x of [-18, -14, -10, -6]) place('snowball_giant', x, z + 0.6, { scale: 0.45 + (x % 4 === 0 ? 0.1 : 0) });
  for (const x of [-21.5, -5]) place('snowball_pile', x, z - 1, { scale: 1.4 });
}

// ---------------------------------------------------------------- well of light
// the well itself is voxels (tools/habitat.mjs); round it, the lanterns that
// light up as donations arrive
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + 0.3;
  place('lantern_candle', WELL[0] + Math.cos(a) * 2.6, WELL[1] + Math.sin(a) * 2.6, { scale: 1.2, rot: -a });
}
place('holly_sprig', WELL[0] - 1.1, WELL[1] + 1.1, { scale: 6 });
// the notice board: a wreath on top and garland along the snowy frame
place('wreath_classic', BILLBOARD.pos[0], BILLBOARD.pos[1] + 0.22, { y: BILLBOARD.y + BILLBOARD.h + 0.22, scale: 0.9 });
for (const dx of [-1.28, 1.28]) place('garland_lit', BILLBOARD.pos[0] + dx, BILLBOARD.pos[1] + 0.2, { y: BILLBOARD.y + BILLBOARD.h + 0.18, scale: 1 });

// ---------------------------------------------------------------- cliff terraces
// little snowy pines on every ledge break up the rock walls
{
  const ledge = [[1.6, 4.6], [5.4, 8]];
  for (let x = -26; x <= 26; x += 2.6) {
    const xv = x / CLIFF_VOXEL;
    const front = CLIFF_Z + cliffFrontOffset(xv) * CLIFF_VOXEL;
    ledge.forEach(([d, y], k) => {
      if (k === 0 && Math.abs(x) < 4.5) return; // above the cave mouth
      if ((Math.round(x / 2.6) + k) % 3 === 0) return; // gaps
      place(k ? 'snow_pine_medium' : 'snow_pine_small', x + jitter(x * 3, k) - 0.25, front - d, { y, rot: x + k, scale: k ? 0.7 : 0.9 });
    });
    if (Math.abs(x) > 8 && Math.round(x / 2.6) % 2 === 0) {
      const d = 11;
      place('snow_pine_medium', x + 0.6, front - d, { y: Math.round(cliffTerrace(xv, d) / CLIFF_VOXEL) * CLIFF_VOXEL, rot: x, scale: 0.9 });
    }
  }
}

// ---------------------------------------------------------------- path edging
// snowy hedges along the side paths, candy canes along the diagonals
for (const [ax, az, bx, bz] of [[-6.5, 0, -12.5, 0], [6.5, 0, 11.5, 0], [-1.5, -13, -11.5, -13], [1.5, -13, 11.5, -13]]) {
  const len = Math.hypot(bx - ax, bz - az);
  for (let t = 1; t < len; t += 2.2) {
    const x = ax + ((bx - ax) * t) / len, z = az + ((bz - az) * t) / len;
    for (const s of [-1, 1]) place('snow_bush', x, z + s * 1.7, { rot: t * 2 + s, scale: 0.55 });
  }
}
for (const [ax, az, bx, bz] of [[-4.6, 5.6, -11, 12], [4.6, 5.6, 11, 12]]) {
  for (let f = 0.15; f < 1; f += 0.22) {
    const x = ax + (bx - ax) * f, z = az + (bz - az) * f;
    for (const s of [-1, 1]) place('candy_cane', x + s * 1.1, z - s * 1.1, { rot: s * 0.5, scale: 3.2 });
  }
}

// ---------------------------------------------------------------- groves
// small clumps of pines with rocks filling the open corners of the valley
for (const [cx, cz, seed] of [[-22, 13, 1], [22, 13, 2], [-6.5, 15, 3], [6.5, 15, 4], [-8, -8.5, 5], [8, -8.5, 6]]) {
  const big = Math.abs(cx) > 15;
  for (let k = 0; k < (big ? 5 : 3); k++) {
    const a = seed * 2.3 + k * 2.1, r = k ? (big ? 1.9 : 1.4) : 0;
    place(k ? 'snow_pine_small' : big ? 'snow_pine_medium' : 'xmas_tree_small', cx + Math.cos(a) * r, cz + Math.sin(a) * r, { rot: a, scale: k ? 0.9 + (k % 2) * 0.2 : big ? 1 : 1.3 });
  }
  place('snow_rock_small', cx + 1.3, cz + 1.6, { rot: seed, scale: 0.8 });
}

// ---------------------------------------------------------------- ground cover
// Fill the open snow between zones with a scattered mix of bushes, rocks,
// stumps and treats, on a jittered grid that keeps clear of paths, zones and
// everything already standing.
{
  const RADIUS = {
    snow_pine_large: 1.4, snow_pine_medium: 1.1, igloo: 2, snowman_top_hat: 1, snowman_classic: 1, snowman_earmuffs: 1,
    market_cart: 1, festive_table: 1.3, sleigh: 1.3, xmas_tree_small: 0.6, lantern_post: 0.4, fireplace_stone: 1.2,
  };
  const standing = props.filter((p) => !p.pos[1]).map((p) => [p.pos[0], p.pos[2], RADIUS[p.model] ?? 0.7]);
  const segDist = (x, z, [ax, az], [bx, bz]) => {
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  const free = (x, z, r) => {
    if (z < CLIFF_Z + 2 || Math.abs(x) > 25.5 || z > 26) return false;
    if (Math.hypot(x, z) < PLAZA.radius + 1.6) return false;
    if (Object.values(ZONES).some(([x0, z0, x1, z1]) => x > x0 - 1 && x < x1 + 1 && z > z0 - 1 && z < z1 + 1)) return false;
    if (PATHS.some(({ pts, w }) => pts.some((p, i) => i && segDist(x, z, pts[i - 1], p) < w + 0.7 + r))) return false;
    if (Math.hypot(x - WELL[0], z - WELL[1]) < 3.6 || Math.abs(x - BILLBOARD.pos[0]) < 3 && Math.abs(z - BILLBOARD.pos[1]) < 2) return false;
    return !standing.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + r + 0.4);
  };
  const MIX = [
    ['snow_bush', 0.5, 0.8], ['snow_bush', 0.5, 0.65], ['snow_rock_small', 0.5, 0.9], ['snow_pine_small', 0.6, 1],
    ['snow_stump', 0.6, 0.7], ['snowball_pile', 0.3, 1.2], ['snow_rock_large', 0.7, 0.6],
    ['xmas_tree_small', 0.5, 0.9], ['snow_bush', 0.5, 0.7],
  ];
  const h = (x, z, k) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453) % 1;
  for (let gx = -25; gx <= 25; gx += 1.8)
    for (let gz = CLIFF_Z + 2; gz <= 26; gz += 1.8) {
      if (h(gx, gz, 1) < 0.15) continue;
      const x = gx + (h(gx, gz, 2) - 0.5) * 1.4, z = gz + (h(gx, gz, 3) - 0.5) * 1.4;
      const [model, r, scale] = MIX[Math.floor(h(gx, gz, 4) * MIX.length)];
      if (!free(x, z, r)) continue;
      place(model, x, z, { rot: h(gx, gz, 5) * 6.28, scale: scale * (0.85 + h(gx, gz, 6) * 0.3) });
      standing.push([x, z, r]);
    }
}

// ---------------------------------------------------------------- sleigh race
{
  const { center: [cx, cz], width } = RACE;
  // rails on both sides of the track, following the stadium shape
  for (const d of [width / 2 + 0.35, -width / 2 - 0.35]) {
    const { total } = stadium(0, d);
    const n = Math.round(total / 2.2);
    for (let i = 0; i < n; i++) {
      const p = stadium((i + 0.5) * (total / n), d);
      place('fence_rail_snow', p.x, p.z, { rot: Math.atan2(-p.tz, p.tx), scale: (total / n) / 2.2 });
    }
  }
  // the infield: a big tree, presents, snowmen and lanterns
  place('xmas_tree_medium', cx, cz, { scale: 1.7 });
  for (const [dx, dz, m] of [[-1.6, 1.4, 'presents_pile_small'], [1.7, 1.2, 'gift_red_gold'], [1.2, -1.6, 'gift_blue_dots'], [-1.4, -1.5, 'gift_green_stripes']])
    place(m, cx + dx, cz + dz, { rot: dx, scale: 1.4 });
  for (const dx of [-6.5, 6.5]) place('snowman_classic', cx + dx, cz, { rot: dx > 0 ? -Math.PI / 2 : Math.PI / 2, scale: 0.7 });
  for (const dx of [-3.5, 3.5]) for (const dz of [-2.6, 2.6]) place('lantern_post', cx + dx, cz + dz, { scale: 0.5 });
}

// ---------------------------------------------------------------- coaster plaza
// Station, gate, queue and festival stalls from the Kenney Coaster Kit (CC0).
{
  const { x0, x1, z } = STATION;
  const tileW = 1.5 * KIT, tileD = 1 * KIT;
  const n = Math.floor((x1 - x0) / tileW);
  for (let i = 0; i < n; i++) {
    const x = x0 + tileW * (i + 0.5) + ((x1 - x0) - n * tileW) / 2;
    place(i === Math.floor(n / 2) ? 'kn:station-gate' : 'kn:station', x, z + 0.6 + tileD / 2, { scale: KIT });
    place('kn:station-fence', x, z + 0.6 + tileD * 1.5, { scale: KIT, rot: Math.PI });
  }
  // the ride entrance at the east end, with a short queue leading to the gate
  place('kn:ride-entrance', x1 + 1.2, z + 2.4, { scale: KIT, rot: -Math.PI / 2 });
  for (let k = 0; k < 3; k++) place('kn:queue-straight', x1 + 2.8 + k * KIT, z + 2.4, { scale: KIT, rot: Math.PI / 2 });
  place('candy_cane_yard', x1 + 0.4, z - 1.4, { scale: 1.6 });
  for (const x of [x0 + 1, (x0 + x1) / 2]) place('lantern_post', x, z - 1.6, { scale: 0.55 });
}
// festival gate across the path, food and drink stalls, benches and bins
place('kn:park-entrance', 0, 28.6, { scale: KIT });
place('kn:stall-food', 4.6, 30.4, { scale: KIT, rot: -Math.PI / 2 });
place('kn:stall-drinks', 4.6, 33.4, { scale: KIT, rot: -Math.PI / 2 });
for (const [x, zz, r] of [[-2.2, 33, Math.PI / 2], [-2.2, 35.4, Math.PI / 2], [16.4, 33.6, Math.PI]]) place('kn:bench', x, zz, { scale: KIT, rot: r });
for (const [x, zz] of [[-2.2, 31.6], [3.4, 36.6]]) place('kn:trash', x, zz, { scale: KIT });

export const PROPS = props;

// ---------------------------------------------------------------- signs
// wooden boards with painted names; pos is the foot of the post
const sign = (text, x, z, o = {}) => ({ text, pos: [x, z], rot: o.rot ?? facing(x, z, 0, 2), w: o.w ?? 1.9, y: o.y ?? 1.25, post: o.post ?? true });
export const SIGNS = [
  sign('Snowball Yard', -12.4, 2.2),
  sign('Ice Rink', 11.6, 2.2),
  sign('Sled Hill', -9.6, 9.2),
  sign('Market', 9.6, 9.2),
  sign('Candy Corner', -11.4, -10.6),
  sign('Fawn Pen', 11.4, -10.6),
  sign("Lofi's Cave", 2.9, CLIFF_Z + 1.4, { rot: 0 }),
  sign('Well of Light', WELL[0] - 2.8, WELL[1] + 3.4),
  sign('Christmas Market', 3.6, 21.2, { rot: Math.PI }),
  sign('Snowman Parade', -3.6, 21.2, { rot: Math.PI }),
  sign('Festival Grounds', 1.9, 27.8, { rot: 0 }),
  sign('Sleigh Race', 1.9, 36.2, { rot: 0 }),
  sign('Avalanche Coaster', -6.2, 28.2, { rot: 0, w: 2.2 }),
  sign("Lofi's Winter Den", 0, 26.5, { rot: Math.PI, w: 3.4, y: 2.35, post: false }),
];

// ---------------------------------------------------------------- bunting
// strings of little flags (from, to: [x, y, z]; sag in metres)
const LANTERN_TOP = 2.15;
export const BUNTING = [
  { from: [-1.8, 2.05, 26.5], to: [1.8, 2.05, 26.5], sag: 0.3 },
  ...[9, 14, 19, 24, -9, -14, -19].map((z) => ({ from: [-2, LANTERN_TOP, z], to: [2, LANTERN_TOP, z], sag: 0.35 })),
  // from the tree's crown out to the plaza rim, like a maypole
  // over the market stalls and along the parade
  { from: [4.6, 2.6, 22.2], to: [21.4, 2.6, 22.2], sag: 0.45 },
  { from: [-21.4, 2.2, 22], to: [-4.6, 2.2, 22], sag: 0.45 },
  ...[60, 100, 140, 20].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { from: [TREE[0], 4.6, TREE[1]], to: [TREE[0] + Math.cos(a) * 7.2, 1.2, TREE[1] + Math.sin(a) * 7.2], sag: 0.5 };
  }),
];

// ---------------------------------------------------------------- the Flurry
// Lofi's friends. mesh: 'npc' | 'npc_hat'; colours are fur, face and accent
// (hat + scarf); act drives what the viewer animates.
const FUR = { snow: '#ffffff', cream: '#fff1d6', pink: '#ffd9e8', mint: '#d6fff0', lilac: '#e8dcff', honey: '#ffe3a3', frost: '#d9ecff', ash: '#e3e6ea' };
const FACE = { blue: '#76b6e2', teal: '#46c2b4', violet: '#9a7ae0', rose: '#e486b0', navy: '#4a6fd0', amber: '#e0a050', sky: '#5fc0f0' };
const ACC = { red: '#e0283a', green: '#2aa860', gold: '#f2b632', blue: '#3a7ae0', purple: '#9a4ae0', orange: '#ff8a2a' };
const npc = (mesh, fur, face, accent, scale, act) => ({ mesh, fur: FUR[fur], face: FACE[face], accent: ACC[accent], scale, act });
const loop = (pts, speed = 1.1) => ({ type: 'walk', route: pts, speed });

export const NPCS = [
  // strollers along the paths (out and back on either side)
  npc('npc_hat', 'cream', 'teal', 'red', 0.82, loop([[0.55, 25], [0.55, 6.5], [-0.55, 6.5], [-0.55, 25]])),
  npc('npc', 'lilac', 'violet', 'gold', 0.8, loop([[-0.55, -6.5], [-0.55, -20.5], [0.55, -20.5], [0.55, -6.5]], 0.9)),
  npc('npc_hat', 'mint', 'navy', 'purple', 0.78, loop([[6.5, 0.5], [11.5, 0.5], [11.5, -0.5], [6.5, -0.5]], 1.0)),
  npc('npc', 'honey', 'amber', 'green', 0.8, loop([[-6.5, -0.5], [-12.5, -0.5], [-12.5, 0.5], [-6.5, 0.5]], 1.0)),
  npc('npc_hat', 'pink', 'rose', 'green', 0.6, loop([[-4.4, 5.2], [-11.4, 12.4], [-11.4, 13.6], [-4.4, 6]], 1.3)),
  npc('npc', 'frost', 'sky', 'orange', 0.84, loop([[4.4, 5.2], [11.4, 12.4], [11.4, 13.6], [4.4, 6]], 0.9)),
  npc('npc_hat', 'ash', 'blue', 'blue', 0.8, loop([[-1, -13.4], [-11.5, -13.4], [-11.5, -12.6], [-1, -12.6]], 0.9)),
  // skaters on the rink
  ...[[0, 1.1, 'pink', 'rose', 'red', 0.62], [2.1, 0.9, 'mint', 'teal', 'gold', 0.8], [4.2, 1.25, 'snow', 'violet', 'purple', 0.58]].map(([phase, speed, f, c, a, s], i) =>
    npc(i === 1 ? 'npc' : 'npc_hat', f, c, a, s, { type: 'skate', center: [17, 0], radius: [3.3 - i * 0.4, 2.1 - i * 0.3], phase, speed })),
  // two kids pelting the snowman
  npc('npc_hat', 'honey', 'teal', 'blue', 0.55, { type: 'throw', pos: [-16.6, -0.9], target: [-20, 0.2, 1.6], period: 2.1, phase: 0 }),
  npc('npc', 'lilac', 'rose', 'orange', 0.52, { type: 'throw', pos: [-17.4, 3.4], target: [-20, 0.2, 1.6], period: 2.6, phase: 1.1 }),
  // standing about: admiring the tree, the market, the cave fire, the fawns, the cottage
  npc('npc_hat', 'pink', 'violet', 'gold', 0.82, { type: 'idle', pos: [-2.4, -0.2], look: [TREE[0], TREE[1]] }),
  npc('npc', 'mint', 'teal', 'red', 0.54, { type: 'idle', pos: [-6.6, 0.6], look: [TREE[0], TREE[1]] }),
  npc('npc_hat', 'cream', 'amber', 'red', 0.86, { type: 'idle', pos: [12.6, 14.6], look: [0, 0] }),
  npc('npc', 'frost', 'navy', 'green', 0.8, { type: 'idle', pos: [10.2, 12], look: [11.5, 13.5] }),
  npc('npc_hat', 'ash', 'sky', 'orange', 0.78, { type: 'idle', pos: [0.9, CLIFF_Z - 4], look: [0, CLIFF_Z - 6] }),
  npc('npc', 'honey', 'rose', 'purple', 0.8, { type: 'idle', pos: [14.6, -12.4], look: [16, -15] }),
  npc('npc_hat', 'lilac', 'blue', 'green', 0.6, { type: 'idle', pos: [-15.6, -9.6], look: [0, 0] }),
  npc('npc', 'snow', 'teal', 'gold', 0.56, { type: 'idle', pos: [-12.2, 15.6], look: [-14.5, 14] }),
  // dancing in a ring round the community tree
  ...['pink', 'mint', 'honey', 'lilac', 'cream', 'frost'].map((f, i) =>
    npc(i % 2 ? 'npc' : 'npc_hat', f, ['rose', 'teal', 'amber', 'violet', 'navy', 'sky'][i], ['red', 'green', 'gold', 'purple', 'blue', 'orange'][i], 0.56 + (i % 3) * 0.06,
      { type: 'circle', center: TREE, radius: 3.9, speed: 0.35, phase: (i / 6) * Math.PI * 2 })),
  // shoppers at the market stalls, admirers at the parade
  npc('npc_hat', 'snow', 'violet', 'red', 0.8, { type: 'idle', pos: [6.2, 21.6], look: [6, 23.4] }),
  npc('npc', 'pink', 'blue', 'green', 0.56, { type: 'idle', pos: [13.6, 21.4], look: [13, 23.4] }),
  npc('npc_hat', 'honey', 'navy', 'purple', 0.82, { type: 'idle', pos: [17, 21.5], look: [16.5, 23.4] }),
  npc('npc', 'lilac', 'amber', 'orange', 0.78, { type: 'idle', pos: [-15.4, 21.4], look: [-16, 23.2] }),
  npc('npc_hat', 'mint', 'rose', 'blue', 0.54, { type: 'idle', pos: [-9.2, 21.6], look: [-8, 23.2] }),
  // a stroll along the south lane and the pen path
  npc('npc_hat', 'frost', 'teal', 'gold', 0.8, loop([[-20, 20.8], [20, 20.8], [20, 20], [-20, 20]], 1.0)),
  npc('npc', 'cream', 'violet', 'green', 0.6, loop([[1.5, -12.6], [11.5, -12.6], [11.5, -13.4], [1.5, -13.4]], 1.2)),
  npc('npc_hat', 'ash', 'rose', 'purple', 0.78, loop([[-0.55, 25], [-0.55, 7], [0.55, 7], [0.55, 25]], 0.8)),
  // racers: one Lofi friend driving each sleigh
  ...RACERS.map((r, i) => ({ mesh: i % 2 ? 'npc' : 'npc_hat', fur: r.fur, face: r.face, accent: r.accent, scale: 0.5, act: { type: 'racer', index: i } })),
  // coaster riders: two per car, four cars
  ...[0, 1, 2, 3].flatMap((car) => [-1, 1].map((seat, k) => npc((car + k) % 2 ? 'npc' : 'npc_hat', ['pink', 'mint', 'honey', 'lilac', 'cream', 'frost', 'snow', 'ash'][car * 2 + k],
    ['rose', 'teal', 'amber', 'violet', 'navy', 'sky', 'blue', 'teal'][car * 2 + k], ['red', 'green', 'gold', 'purple', 'blue', 'orange', 'red', 'gold'][car * 2 + k], 0.42, { type: 'coaster', car, seat }))),
  // spectators on the grandstand, cheering
  ...Array.from({ length: 14 }, (_, i) => {
    const tier = i % 3, x = 2.3 + ((i * 7) % 13) * 0.9 + (tier % 2) * 0.4;
    return npc(i % 2 ? 'npc' : 'npc_hat', ['pink', 'mint', 'honey', 'lilac', 'cream', 'frost', 'snow'][i % 7], ['rose', 'teal', 'amber', 'violet', 'navy', 'sky', 'blue'][(i * 3) % 7],
      ['red', 'green', 'gold', 'purple', 'blue', 'orange'][(i * 5) % 6], 0.48 + (i % 4) * 0.04,
      { type: 'idle', pos: [x, GRANDSTAND.z - 0.45 - tier * GRANDSTAND.step[1]], y: (tier + 1) * GRANDSTAND.step[0], look: [RACE.center[0], RACE.center[1]], cheer: true });
  }),
  // queueing for the coaster, on the platform and in the queue lane
  ...[0, 1, 2].map((i) => npc(i % 2 ? 'npc' : 'npc_hat', ['mint', 'pink', 'honey'][i], ['navy', 'violet', 'teal'][i], ['gold', 'green', 'red'][i], 0.5,
    { type: 'idle', pos: [STATION.x1 - 1.6 - i * 1.4, STATION.z + 1.6], y: STATION.deck, look: [STATION.x0, STATION.z], cheer: true })),
  ...[0, 1].map((i) => npc(i ? 'npc' : 'npc_hat', ['lilac', 'frost'][i], ['rose', 'amber'][i], ['blue', 'purple'][i], 0.55,
    { type: 'idle', pos: [STATION.x1 + 3 + i * 1.5, STATION.z + 2.4], look: [STATION.x1, STATION.z + 2.4] })),
  // visitors at the Well of Light and the billboard
  npc('npc_hat', 'pink', 'sky', 'gold', 0.8, { type: 'idle', pos: [WELL[0] + 1.6, WELL[1] + 2.4], look: WELL }),
  npc('npc', 'honey', 'teal', 'red', 0.55, { type: 'idle', pos: [WELL[0] - 0.6, WELL[1] + 2.6], look: WELL }),
  npc('npc', 'mint', 'navy', 'orange', 0.8, { type: 'idle', pos: [-7.8, -15.6], look: [-7, -19] }),
  npc('npc_hat', 'lilac', 'teal', 'green', 0.58, { type: 'idle', pos: [-6, -15.9], look: [-7, -19] }),
];
