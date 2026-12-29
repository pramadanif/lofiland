// Static world layout for Lofiland, laid out like a theme park:
// a hub (Santa Plaza) with the statue and the community tree, a wide ring
// promenade round it (the Flurry Loop), and six lands outside the ring, each
// gathered round one landmark you can see from the loop. Main Street runs
// south from the hub to the gate, the Well of Light sits on the north spoke
// in front of the Coding Cave, and dense pine forest fills every gap between the
// lands, the way the old snow-town maps did it. Everything is in metres on
// the ground plane (x east, z south, y up); Lofi faces +z, towards the gate.
//
// Rolling pine-covered snow hills ring the whole park; only the ice mountain
// with the Coding Cave breaks through them in the north.
//
// Props are CC0 models (ZaddyFi winter pack and Town & Village kit, Makovice
// Cold Biome, Kenney Coaster Kit) the viewer instances; this file only
// decides where each one stands. See CREDITS.md.

import { noise3 } from './voxel.mjs';

export const WORLD_HALF = 30;
export const PLAZA = { center: [0, 0], radius: 8 }; // the hub: Santa statue and the community tree
export const RING = { radius: 15, w: 1.3 }; // the Flurry Loop: centreline radius, half width
export const LOFI = [0, 18]; // where the player starts: Main Street, facing the plaza
export const SANTA = { pos: [0.6, 0.2], scale: 3, rot: Math.PI / 4 }; // Santa Lofi statue, faces south-east
export const TREE = [-4.5, -3]; // the community Christmas tree
export const CLIFF_Z = -22; // front face of the ice cliff
export const TUNNEL = { half: 2.2, depth: 9.4, height: 4.2 }; // every ride cave's: round-topped, 1 m of curve
export const CAVE = { x: 0, width: TUNNEL.half * 2, height: TUNNEL.height, depth: TUNNEL.depth }; // the one in the cliff: the Coding Cave
export const PATH_HALF = 1.3; // spokes and Main Street
const SPUR_HALF = 1; // ring -> land paths
// Lofi Foundation's Well of Light: the point of the festival, so it sits on
// the main axis (gate -> Santa statue -> well -> the Coding Cave, LOFI above),
// where the north spoke meets the loop
export const WELL = [0, 61]; // the Well of Light: the round plaza where the boulevard meets the Arena District
export const WELL_PLAZA = 5.4; // the paved disc the monument stands on
export const WELL_RING = 8.6; // the walk that goes round it, past the snow and the cheering crowd
export const BILLBOARD = { pos: [-7.5, -19], w: 4.4, h: 2.4, y: 1.6 };

// ---------------------------------------------------------------- festival grounds
// South of the gate, laid out like a fairground midway: a straight boulevard
// from the gate to the Festival Stage, the Devil's Drop coaster in its own land
// to the west, the sleigh-race stadium to the east with its grandstand
// facing the track, so nothing crosses over anything else.
// Stadium centreline: two straights of 2*half joined by half circles of radius r.
export const RACE = { center: [18, 47], half: 5, radius: 6, width: 3.2 };
export const GRANDSTAND = { x0: 12, x1: 24, z: 38.6, tiers: 3, step: [0.45, 0.8] }; // front edge z, tier rise/depth
export const SCOREBOARD = { pos: [4.3, 47], rot: -Math.PI / 2, w: 2.6, h: 1.4, y: 2.2 }; // faces the boulevard
export const STATION = { x0: -18.5, x1: -7.5, z: 31, deck: 0.48 }; // deck: height of the kit's platform tiles
// the Water Express (src/game/fun/waterexpress.js), in the bay: the line runs west along it from a buffer stop to a
// tunnel in the bay's west wall. The platform is on its south side, the side you walk up from, so the waiting train
// never hides it; the walk carries on over a level crossing to the engine's water tower on the north side. The line,
// the platform, the walk and the tower stay clear of props.
export const RAIL = { z: CLIFF_Z - 6, x0: 4.6, x1: 25.4, tunnelX: 7.7, platform: { x0: 11.2, x1: 24.2, z0: CLIFF_Z - 4.3, z1: CLIFF_Z - 2.2 }, crossingX: 9.6, tower: [21, CLIFF_Z - 9.6] };
const onRail = (x, z) => (Math.abs(z - RAIL.z) < 2.6 && x > RAIL.x0 - 1.2 && x < RAIL.x1)
  || (x > RAIL.platform.x0 - 0.8 && x < RAIL.platform.x1 + 0.6 && z > RAIL.platform.z0 - 0.6 && z < RAIL.platform.z1 + 0.8)
  || (Math.abs(x - RAIL.crossingX) < 1.6 && z < -11 && z > RAIL.tower[1] - 1)
  || Math.hypot(x - RAIL.tower[0], z - RAIL.tower[1]) < 2.4;
export const KIT = 1.6; // Kenney Coaster Kit units -> metres
export const STAGE = [0, 61]; // the plaza at the end of the boulevard
// the Glow Wheel (tools/wheel.mjs), east of the stage, its boarding steps
// facing north up the boulevard; rot turns the model (built facing +z)
export const WHEEL = { pos: [19, 61.5], rot: Math.PI };
// Devil's Drop coaster: closed Catmull-Rom loop through these points (x, y, z):
// out of the station, up the lift hill along the west edge, a big drop along
// the south, a camel hump, an S-bend through the middle and home
export const COASTER = [
  [-7.5, 0.05, 31], [-18.5, 0.05, 31], [-23.5, 1.6, 33.2], [-26.6, 7, 38.5], [-27.2, 12, 45], [-26.2, 14.6, 51.5],
  [-22.5, 12.5, 58], [-17, 3.5, 62], [-12, 2.6, 63], [-7.8, 6.8, 60], [-7, 4.2, 54], [-12, 6.5, 50],
  [-16, 3, 44.5], [-11, 4.5, 39.5], [-6.6, 2.4, 36.5], [-5.8, 0.6, 33],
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
// the Water Express bay: east of the Coding Cave the cliff face steps back 12 m, a snowy yard for its station and line
export const BAY = { x0: 6, x1: 26, depth: 12 };
const bayK = (xm) => { const a = Math.min(1, Math.max(0, (xm - BAY.x0) / 1.6)), b = Math.min(1, Math.max(0, (BAY.x1 - xm) / 1.6)); return a * a * (3 - 2 * a) * b * b * (3 - 2 * b); };
export const bayDepth = (xm) => BAY.depth * bayK(xm); // how far back the face stands at x (metres)
export const cliffFrontOffset = (x) => {
  const bay = -bayDepth(x * 0.2) / 0.2; // (x in cliff voxels, 0.2 m)
  const bulge = (3 * Math.sin(x * 0.022) + 2 * Math.sin(x * 0.058 + 0.7)) * Math.min(1, Math.max(0, (Math.abs(x) - 30) / 30));
  const ax = Math.abs(x) - 145; // wings start 29 m out
  return Math.round(bay + bulge + (ax > 0 ? (ax * ax) / 11 : 0));
};
export const cliffWave = (x) => 0.5 * Math.sin(x * 0.024) + 0.3 * Math.sin(x * 0.062 + 1.3);
// height (m) of the terrace d metres behind the front face
export const cliffTerrace = (x, d) => {
  const w = cliffWave(x);
  return d < 3.6 + w ? 4.6 : d < 7.6 + w * 1.4 ? 8 : 11.5 + w * 1.6;
};

// the ice mountain is only as wide as it needs to be for the cave and the
// LOFI letters: full height within 10 m of the axis, sinking into the hills by 16 m
export const MOUNTAIN_HALF = 16;
export const mountainEnvelope = (xm) => {
  const t = Math.min(1, Math.max(0, (Math.abs(xm) - 10) / (MOUNTAIN_HALF - 10)));
  return 1 - t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- hills
// Height (m) of the snow hills: zero inside the valley, rising to about
// 10 m over the first 15 m outside it, with a slow roll so the skyline
// isn't a ruler. The valley is a rounded box, a little wider round the
// festival grounds and wider again past the stage, where the hills step
// back to hold the Arena District. HILL_VOXEL: the hills' (chunky) voxel size.
export const HILL_VOXEL = 0.4;
// the Arena District: south of the stage, inside the hills
export const DISTRICT_Z0 = 66, DISTRICT_HALF = 44.5, VALLEY_END = 131.5;
const BIG_TOP_RING = 12.5, BIG_TOP_RING_Z0 = 100 - BIG_TOP_RING; // the promenade round the Lofi Big Top
export const VALLEY = [[-27.5, CLIFF_Z - 0.5], [BAY.x0, CLIFF_Z - 0.5], [BAY.x0 + 1.6, CLIFF_Z - 0.5 - BAY.depth], [BAY.x1 - 1.6, CLIFF_Z - 0.5 - BAY.depth], [BAY.x1, CLIFF_Z - 0.5], [27.5, CLIFF_Z - 0.5], [27.5, 22], [31.5, 32], [31.5, DISTRICT_Z0], [DISTRICT_HALF, DISTRICT_Z0 + 8], [DISTRICT_HALF, VALLEY_END],
  [-DISTRICT_HALF, VALLEY_END], [-DISTRICT_HALF, DISTRICT_Z0 + 8], [-31.5, DISTRICT_Z0], [-31.5, 32], [-27.5, 22]];
const smooth01 = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const valleyHalf = (z) => 27.5 + 4 * smooth01((z - 22) / 10) + (DISTRICT_HALF - 31.5) * smooth01((z - DISTRICT_Z0) / 8);
export const hillOut = (x, z) => {
  const dx = Math.abs(x) - valleyHalf(z), dz = Math.max(z - VALLEY_END, CLIFF_Z - 0.5 - bayDepth(x) - z); // (the bay is valley floor)
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
};
export const hillHeight = (x, z) => {
  const d = hillOut(x, z);
  if (d <= 0) return 0;
  const roll = noise3(x * 0.07, 0, z * 0.07, 31) * 2.6 + noise3(x * 0.19, 0, z * 0.19, 32) * 0.8;
  return Math.max(0, 10.5 * (1 - Math.exp(-d / 6)) + roll * Math.min(1, d / 6));
};
// the ride caves: seven mouths cut into the hill walls, each the way into one
// of the Mystic Games rides (src/game/rides/). A mouth stands on the valley's
// edge and faces in; its tunnel runs 9 m back into the hill to the ride's
// portal. caveLocal gives a point's place across (xl) and out of (zl) a
// mouth: zl > 0 in front of it, zl < 0 inside the hill.
const sideCave = (id, side, z) => ({ id, pos: [side * (27.5 + 4 * smooth01((z - 22) / 10)), z], yaw: -side * Math.PI / 2 });
export const CAVES = [
  sideCave('walrus-fishing', 1, 15.5),
  sideCave('sui-surfers', 1, 34.5),
  sideCave('yeti-kart', -1, 25.5), // by Campfire Hill, just off Main Street (it used to hide behind the Big Top)
  sideCave('mystic-dungeon', -1, -15),
  sideCave('cave-tycoon', -1, 11.5),
  { id: 'coding-cave', pos: [CAVE.x, CLIFF_Z], yaw: 0, cliff: true }, // in the ice mountain at the head of the park, under LOFI
  sideCave('jeet-escape', -1, 63),
].map((c) => ({ ...c, tunnel: TUNNEL }));
// Lofi University's gatehouse (tools/university.mjs, src/game/university/): in the east hill between the Ice Rink and the
// Reindeer Stable, with no cave beside it and Santa Plaza in front of it: a passage
// through it rather than a cave. The hill is cut away for the passage and for the building itself.
export const UNIVERSITY = { pos: [28.2, -8.3], yaw: -Math.PI / 2, half: 6.6, tunnel: { half: 2.2, depth: 4.4 } };
// the same axes as a three.js group at pos turned by yaw
export const caveLocal = (c, x, z) => {
  const dx = x - c.pos[0], dz = z - c.pos[1], cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return [dx * cs - dz * sn, dx * sn + dz * cs];
};
export const caveWorld = (c, xl, zl) => {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return [c.pos[0] + xl * cs + zl * sn, c.pos[1] - xl * sn + zl * cs];
};
// is (x, z) within a cave's footprint, padded by pad metres
export const inCave = (x, z, pad = 0) => CAVES.some((c) => { const [xl, zl] = caveLocal(c, x, z); return Math.abs(xl) < 4.8 + pad && zl < 0.8 + pad && zl > -10.4 - pad; });
// the top of the hill voxel column under (x, z), for standing things on it
export const hillTop = (x, z) => {
  const cx = (Math.floor(x / HILL_VOXEL) + 0.5) * HILL_VOXEL, cz = (Math.floor(z / HILL_VOXEL) + 0.5) * HILL_VOXEL;
  return Math.round(hillHeight(cx, cz) / HILL_VOXEL) * HILL_VOXEL;
};

// ---------------------------------------------------------------- lands
// zones: x0, z0, x1, z1 (fenced or tiled areas)
export const ZONES = {
  snowball: [-25.5, -4.5, -18, 4.5], // Snowball Yard
  rink: [17.5, -4, 25.5, 4], // Ice Rink
  pen: [11.5, -20, 19.5, -12.5], // Reindeer Stable paddock
  candy: [-22, -20, -12, -11], // Candy Corner: gingerbread cottage
};
// every named area, for the minimap and the "you are here" banner; the
// viewer picks the smallest circle the player stands in
export const LANDS = [
  { id: 'plaza', name: 'Santa Plaza', center: [0, 0], r: PLAZA.radius, color: '#e0283a' },
  { id: 'well', name: 'Well of Light', center: WELL, r: WELL_RING + 1.4, color: '#5fc0f0' },
  { id: 'cave', name: 'Coding Cave', center: [0, CLIFF_Z - 3], r: 4, color: '#9fd0f0' },
  { id: 'snowball', name: 'Snowball Yard', center: [-21.5, 0], r: 5.6, color: '#ffffff' },
  { id: 'rink', name: 'Ice Rink', center: [21.5, 2], r: 6.5, color: '#8fe0ff' },
  { id: 'stable', name: 'Reindeer Stable', center: [18.5, -16.2], r: 6.5, color: '#c8874a' },
  { id: 'candy', name: 'Candy Corner', center: [-17, -15.5], r: 5.8, color: '#ff8fc8' },
  { id: 'university', name: 'Lofi University', center: [UNIVERSITY.pos[0] - 3, UNIVERSITY.pos[1]], r: 5, color: '#e6c990' },
  { id: 'market', name: 'Christmas Market', center: [18.5, 19.5], r: 5.8, color: '#f2b632' },
  { id: 'campfire', name: 'Campfire Hill', center: [-18.5, 19.5], r: 5.8, color: '#ff8a2a' },
  { id: 'main', name: 'Main Street', center: [0, 21.5], r: 5.6, color: '#2aa860' },
  { id: 'wardrobe', name: 'Mystic Wardrobe', center: [6, 33.9], r: 5.6, color: '#b48aff' },
  { id: 'festival', name: 'Festival Grounds', center: [0, 46], r: 22, color: '#9a4ae0' },
  { id: 'coaster', name: 'Devil\'s Drop', center: [-15, 44], r: 10, color: '#e0a050' },
  { id: 'race', name: 'Sleigh Race', center: RACE.center, r: 11, color: '#9a4ae0' },
  { id: 'wheel', name: 'Glow Wheel', center: WHEEL.pos, r: 6, color: '#ff8fc8' },
];
const land = (id) => LANDS.find((l) => l.id === id).center;

// ---------------------------------------------------------------- paths
// polyline + half width; a zero-length segment is drawn as a round plaza
const R = RING.radius;
const ringPts = Array.from({ length: 73 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2;
  return [+(Math.cos(a) * R).toFixed(3), +(Math.sin(a) * R).toFixed(3)];
});
// from the loop straight out to a land, stopping `stop` metres short of (lx, lz)
const spur = (name, [lx, lz], stop = 0) => {
  const d = Math.hypot(lx, lz), ux = lx / d, uz = lz / d;
  return { name, pts: [[+(ux * R).toFixed(3), +(uz * R).toFixed(3)], [+(lx - ux * stop).toFixed(3), +(lz - uz * stop).toFixed(3)]], w: SPUR_HALF };
};
const PEN_GATE = [15.5, -12.5];
const CANDY_GATE = [-17, -11.4];
export const PATHS = [
  { name: 'loop', pts: ringPts, w: RING.w },
  { name: 'main', pts: [[0, PLAZA.radius - 0.5], [0, 27]], w: PATH_HALF },
  { name: 'cave', pts: [[0, -PLAZA.radius + 0.5], [0, CLIFF_Z - 1]], w: PATH_HALF },
  { name: 'express', pts: [[RAIL.crossingX, -11.9], [RAIL.crossingX, RAIL.tower[1]], [RAIL.tower[0] - 1.4, RAIL.tower[1]]], w: PATH_HALF }, // up to the Water Express, over the crossing to the tower
  { name: 'expressDeck', pts: [[RAIL.crossingX, CLIFF_Z - 3.25], [RAIL.platform.x0 + 0.4, CLIFF_Z - 3.25]], w: PATH_HALF }, // onto the platform
  { name: 'west', pts: [[-PLAZA.radius + 0.5, 0], [ZONES.snowball[2], 0]], w: PATH_HALF },
  { name: 'east', pts: [[PLAZA.radius - 0.5, 0], [ZONES.rink[0], 0]], w: PATH_HALF },
  { name: 'wellPlaza', pts: [WELL, WELL], w: WELL_PLAZA },
  { name: 'wellRing', pts: Array.from({ length: 41 }, (_, k) => [+(WELL[0] + Math.sin((k / 40) * Math.PI * 2) * WELL_RING).toFixed(3), +(WELL[1] + Math.cos((k / 40) * Math.PI * 2) * WELL_RING).toFixed(3)]), w: 1.1 },
  spur('stable', PEN_GATE),
  spur('candy', CANDY_GATE),
  spur('market', land('market'), 2.4),
  spur('campfire', land('campfire'), 3.6),
  // through the gate: the festival boulevard, the stage plaza, the coaster station
  { name: 'festival', pts: [[0, 26], STAGE], w: PATH_HALF },
  { name: 'station', pts: [[0, 29.2], [-18.5, 29.2]], w: 0.8 },
  { name: 'grandstand', pts: [[0, 40.2], [GRANDSTAND.x1, 40.2]], w: 0.7 },
  { name: 'wheel', pts: [[+(WELL[0] + Math.sqrt(WELL_RING ** 2 - (WELL[1] - 58.7) ** 2)).toFixed(3), 58.7], [WHEEL.pos[0], 58.7]], w: 0.9 }, // off the well's ring walk
  // out of the well's plaza straight through the Arena District gate, then its avenue and cross streets
  { name: 'avenue', pts: [[0, WELL[1] + WELL_PLAZA - 0.5], [0, BIG_TOP_RING_Z0]], w: PATH_HALF + 0.4 }, // ends on the ring round the Lofi Big Top, at its door
  // the cross streets stop where they meet that ring
  // (the first one east runs to the Frost Colosseum's gate, and is wider)
  ...[[91.5, 9.2], [110.5, 6.8]].flatMap(([z, x0], i) => [-1, 1].map((sd) => ({ name: `street${i + 1}${sd < 0 ? 'W' : 'E'}`, pts: [[!i && sd > 0 ? 23 : sd * (DISTRICT_HALF - 3.5), z], [sd * x0, z]], w: !i && sd > 0 ? 1.5 : 0.9 }))),
  { name: 'bigTopRing', pts: Array.from({ length: 33 }, (_, k) => [Math.sin((k / 32) * Math.PI * 2) * BIG_TOP_RING, 100 + Math.cos((k / 32) * Math.PI * 2) * BIG_TOP_RING]), w: 1.1 },
  { name: 'clawPlaza', pts: [[14.5, 81.5], [14.5, 81.5]], w: 5.5 },
  { name: 'arcadeWalk', pts: [[0, 74.2], [-14.5, 74.2]], w: 0.9 },
  { name: 'clawWalk', pts: [[0, 81.5], [9, 81.5]], w: 0.9 },
];

// a trail from each ride cave's mouth to the nearest path
for (const c of [...CAVES, UNIVERSITY]) {
  const from = caveWorld(c, 0, 0.4);
  let best = null, bd = Infinity;
  for (const p of PATHS) for (let i = 0; i + 1 < p.pts.length; i++) {
    const [a, b] = [p.pts[i], p.pts[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((from[0] - a[0]) * dx + (from[1] - a[1]) * dz) / L)), q = [a[0] + dx * t, a[1] + dz * t];
    const d = Math.hypot(q[0] - from[0], q[1] - from[1]);
    if (d < bd) { bd = d; best = q; }
  }
  PATHS.push({ name: `cave-${c.id || 'university'}`, pts: [caveWorld(c, 0, -6), from, best], w: 1.1 });
}

// the Arena District: through the gate, the Lofi Arcade on the right and the
// Giant Claw on the left; the avenue runs on to the Lofi Big Top, the
// circus tent in the middle of it all (src/game/fun/bigtop.js), with a ring
// promenade round it. The plots for community arenas (16 m squares, filled
// in registry order, nearest the gate first; src/game/arenas/district.js)
// frame it: two down the west side and four along the back; the east side is
// the Frost Colosseum's (LOFIMON below).
export const DISTRICT = {
  gate: [0, 71.5], plotHalf: 8,
  bigTop: { center: [0, 100], r: 10, ring: BIG_TOP_RING },
  arcade: { center: [-14.5, 81.5] },
  claw: { center: [14.5, 81.5], r: 5.5 },
  plots: [[-33, 82], [-33, 101], [15, 120], [-15, 120], [33, 120], [-33, 120]].map(([x, z]) => ({ center: [x, z], side: Math.sign(x) })),
};

// the Frost Colosseum, where Lofimon live (src/game/lofimon/, tools/lofimon-arena.mjs): it has the district's east
// side to itself, at the end of the first cross street, its gate looking down it to the Big Top. scale: of the great arena's own walls;
// r: its outer edge; posts: where its street begins; board: the logo by the avenue
export const LOFIMON = { pos: [32.6, 91.5], yaw: -Math.PI / 2, scale: 0.58, r: 10.55, posts: [14.2, 91.5], board: [5.15, 86] };

// the Mystic Wardrobe (tools/wardrobe.mjs, src/game/fun/wardrobehouse.js): a wardrobe as big as a house on the east side of
// the boulevard, the first thing through the gate on the way to the Well. pos: the middle of its front, which faces the walk
export const WARDROBE = { pos: [7.4, 33.9], yaw: -Math.PI / 2, half: 4.4, depth: 3.8 };

const props = [];
// rot: yaw; tilt: pitch about the model's own x axis (roof panels)
// the square in front of each ride cave (its queue, lanterns and board) stays clear of trees and clutter
// and trees stay out of the way further out too, so the marquee and board can be seen as you walk up
const caveApron = (model, x, z) => [...CAVES, UNIVERSITY].some((c) => {
  const [xl, zl] = caveLocal(c, x, z);
  if (Math.abs(xl) < 6.5 && zl > -1 && zl < 7.5) return true;
  return /pine|tree|bush/.test(model) && Math.abs(xl) < 8.5 && zl > -1 && zl < 15;
});
const place = (model, x, z, { rot = 0, scale = 1, y = 0, tilt = 0 } = {}) => {
  if (caveApron(model, x, z) || onRail(x, z)) return;
  props.push({ model, pos: [+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)], rot: +rot.toFixed(3), scale: +scale.toFixed(3), ...(tilt ? { tilt: +tilt.toFixed(3) } : {}) });
};
// yaw that turns a +z-facing model towards (tx, tz)
const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// tiny deterministic jitter so rows don't look stamped
const jitter = (i, k = 1) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1) * 0.5;
// a point (lx, lz) in the frame of something at (x, z) turned by rot
const local = (x, z, rot, lx, lz) => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];

// ---------------------------------------------------------------- cabins
// Log cabins from the Town & Village kit (4.4 x 5.5 m, door on the +z porch),
// each dressed for Christmas. chimney: world position of the chimney top,
// for the viewer's smoke.
const CABIN = { model: 'tv:house_log_cabin', half: [2.2, 2.75], chimney: [1.4, 6.05, -1.25] };
export const CABINS = [
  { id: 'gift', name: 'Gift Shop', pos: [-5.7, 21], rot: Math.PI / 2 },
  { id: 'cocoa', name: 'Cocoa Lodge', pos: [5.7, 21], rot: -Math.PI / 2 },
  { id: 'skate', name: 'Skate Shack', pos: [21.5, 9.6], rot: Math.PI },
  { id: 'stable', name: 'Reindeer Stable', pos: [22.9, -17.8], rot: -Math.PI / 2 },
].map((c) => {
  const [x, z] = c.pos, [cx, cz] = local(x, z, c.rot, CABIN.chimney[0], CABIN.chimney[2]);
  return { ...c, half: CABIN.half, chimney: [+cx.toFixed(2), CABIN.chimney[1], +cz.toFixed(2)] };
});
for (const { pos: [x, z], rot } of CABINS) {
  place(CABIN.model, x, z, { rot });
  const at = (m, lx, lz, o = {}) => { const [px, pz] = local(x, z, rot, lx, lz); place(m, px, pz, { rot, ...o }); };
  for (const lx of [-1, 1]) at('lights_string_multi', lx, 2.85, { y: 2.15 }); // along the porch roof
  at('lantern_candle', 2, 3.2, { scale: 1.1 });
  at('wreath_classic', 0, 2.8, { y: 4.1, scale: 1.1 });
}

// ---------------------------------------------------------------- santa plaza
const GIFTS = ['gift_red_gold', 'gift_green_stripes', 'gift_blue_dots', 'gift_purple_tall', 'gift_teal_flat', 'gift_pink_small', 'gift_round_red', 'presents_pile_small'];
GIFTS.forEach((m, i) => {
  const a = Math.PI * (0.5 + (i / (GIFTS.length - 1)) * 0.9); // west arc of the tree, clear of the statue
  const r = 2.6 + (i % 2) * 0.5;
  place(m, TREE[0] + Math.cos(a) * r, TREE[1] + Math.sin(a) * r, { rot: i * 0.7, scale: 1.4 });
});
// the plaza rim: little decorated trees and giant baubles between the spokes
[[22, 'xmas_tree_small'], [67, 'ornament_ball_red'], [112, 'ornament_ball_gold'], [158, 'xmas_tree_small'],
 [202, 'xmas_tree_small'], [247, 'ornament_ball_blue'], [292, 'ornament_ball_striped'], [338, 'xmas_tree_small']].forEach(([deg, m]) => {
  const a = (deg * Math.PI) / 180, r = PLAZA.radius + 0.7;
  place(m, Math.cos(a) * r, Math.sin(a) * r, { rot: a, scale: m.startsWith('ornament') ? 6 : 1.25 });
});

// ---------------------------------------------------------------- the flurry loop
// street lamps along the inner edge, and between the plaza and the loop an
// open snow lawn with a decorated tree and presents in each quarter
for (let k = 0; k < 12; k++) {
  if (k === 8 || k === 9) continue; // the well plaza has its own lanterns
  if (k === 2) continue; // the map board stands behind this one (MAPS)
  const a = ((15 + k * 30) * Math.PI) / 180, r = R - RING.w - 0.5;
  place('tv:street_lamp', Math.cos(a) * r, Math.sin(a) * r, { rot: -a - Math.PI / 2, scale: 0.8 });
}
for (const deg of [45, 135, 225, 315]) {
  const a = (deg * Math.PI) / 180, x = Math.cos(a) * 11, z = Math.sin(a) * 11;
  place('xmas_tree_small', x, z, { rot: a, scale: 1.5 });
  place(deg % 180 === 45 ? 'gift_red_gold' : 'gift_blue_dots', x + Math.cos(a + 1.2) * 1.2, z + Math.sin(a + 1.2) * 1.2, { rot: a, scale: 1.3 });
  place('presents_pile_small', x + Math.cos(a - 1.3) * 1.2, z + Math.sin(a - 1.3) * 1.2, { rot: -a, scale: 1.2 });
  place('snow_bush', x - Math.cos(a) * 1.6, z - Math.sin(a) * 1.6, { rot: deg, scale: 0.6 });
}

// ---------------------------------------------------------------- main street
// gate -> plaza, lined with lanterns, giant lollipops and the two cabins
for (const z of [16, 25.5]) for (const s of [-1, 1]) place('lantern_post', s * 2, z, { rot: -s * Math.PI / 2, scale: 0.6 });
for (const z of [18, 23.8]) for (const s of [-1, 1]) place('lollipop_swirl', s * 2.1, z, { rot: s > 0 ? 0 : Math.PI, scale: 4 });
place('candy_cane_yard', -1.8, 26.5, { rot: 0, scale: 2.2 });
place('candy_cane_yard', 1.8, 26.5, { rot: Math.PI, scale: 2.2 });
// outside the Gift Shop and the Cocoa Lodge
place('presents_pile_small', -2.7, 17.6, { rot: 0.4, scale: 1.2 });
place('gift_bag_red', -3, 24.3, { rot: 0.6, scale: 1.3 });
place('festive_table', 3.1, 23.8, { rot: -Math.PI / 2 });
place('hot_cocoa_mug', 3.0, 23.5, { y: 1.02, scale: 2 });
place('hot_cocoa_whipped', 3.2, 24.1, { y: 1.02, scale: 2, rot: 2 });
place('snowman_earmuffs', 3, 17.4, { rot: -Math.PI / 2, scale: 0.7 });

// ---------------------------------------------------------------- the well
// the well itself is voxels (tools/habitat.mjs); round it, the lanterns that
// light up when you light the well
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + 0.3;
  place('lantern_candle', WELL[0] + Math.cos(a) * 2.6, WELL[1] + Math.sin(a) * 2.6, { scale: 1.2, rot: -a });
}
// the notice board: a wreath on top and garland along the snowy frame
place('wreath_classic', BILLBOARD.pos[0], BILLBOARD.pos[1] + 0.22, { y: BILLBOARD.y + BILLBOARD.h + 0.22, scale: 0.9 });
for (const dx of [-1.28, 1.28]) place('garland_lit', BILLBOARD.pos[0] + dx, BILLBOARD.pos[1] + 0.2, { y: BILLBOARD.y + BILLBOARD.h + 0.18, scale: 1 });

// ---------------------------------------------------------------- snowball yard (west)
{
  const [x0, z0, x1, z1] = ZONES.snowball;
  place('snowman_top_hat', x0 + 2, 0, { rot: Math.PI / 2, scale: 0.85 });
  place('snowman_small_beanie', x0 + 2.5, z0 + 1.6, { rot: Math.PI / 2, scale: 0.8 });
  place('snowman_small_beanie', x0 + 2.5, z1 - 1.6, { rot: Math.PI / 2, scale: 0.8 });
  place('snow_fort_wall', x1 - 2, -2.6, { rot: Math.PI / 2 });
  place('snow_fort_wall', x1 - 2, 2.6, { rot: Math.PI / 2 });
  place('snowball_pile', x1 - 1, -1.4, { scale: 1.5 });
  place('snowball_pile', x1 - 1, 1.4, { scale: 1.5 });
  // picket fence on three sides, open towards the loop
  for (let x = x0 + 1.1; x < x1; x += 2.2) {
    place('fence_picket_snow', x, z0 - 0.3);
    place('fence_picket_snow', x, z1 + 0.3);
  }
  for (let z = z0 + 1.1; z < z1; z += 2.2) place('fence_picket_snow', x0 - 0.3, z, { rot: Math.PI / 2 });
  // the landmark: an igloo just north of the yard
  place('igloo', -22.6, -7.8, { rot: facing(-22.6, -7.8, -15, -3), scale: 1.2 });
}

// ---------------------------------------------------------------- ice rink (east)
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
  place('rink_bench', (x0 + x1) / 2 - 2.6, z1 + 1.3, { rot: Math.PI });
  place('ice_skates', (x0 + x1) / 2 + 2.4, z1 + 1.3, { rot: 0.4, scale: 1.3 });
  for (let x = x0 + 1; x < x1; x += 2) {
    place('lights_string_multi', x, z0 - 0.15, { y: 0.8 });
    place('lights_string_multi', x, z1 + 0.15, { y: 0.8, rot: Math.PI });
  }
}

// ---------------------------------------------------------------- reindeer stable (north-east)
{
  const [x0, z0, x1, z1] = ZONES.pen;
  for (let x = x0 + 1.1; x < x1; x += 2.2) {
    place('fence_rail_snow', x, z0);
    if (Math.abs(x - PEN_GATE[0]) > 1.2) place('fence_rail_snow', x, z1); // gate on the path
  }
  for (let z = z0 + 1.1; z < z1; z += 2.2) {
    place('fence_rail_snow', x0, z, { rot: Math.PI / 2 });
    place('fence_rail_snow', x1, z, { rot: Math.PI / 2 });
  }
  place('reindeer_fawn', x0 + 2.4, z0 + 2.6, { rot: 0.8, scale: 1.5 });
  place('reindeer_fawn', x0 + 5.6, z0 + 5.4, { rot: -2.2, scale: 1.5 });
  place('reindeer_fawn', x0 + 6.2, z0 + 1.8, { rot: 3.6, scale: 1.4 });
  place('tv:hay_bales', x0 + 1.6, z1 - 1.4, { rot: 0.3 });
  place('tv:water_trough', x1 - 1.4, z0 + 4.2, { rot: Math.PI / 2 });
  place('tv:cart_hay', 24.2, -11.4, { rot: -0.4 });
  place('tv:woodpile', 25, -20.4, { rot: -Math.PI / 2 });
}

// ---------------------------------------------------------------- candy corner (north-west)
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
  for (const lx of [-3.8, -2.3, 2.3, 3.8]) place('gb_candy_fence', hx + lx, z1 - 0.4, { scale: 6 });
  for (const [lx, lz] of [[-4.2, -3.2], [4.2, -3.2], [-4.2, 1], [4.2, 1]]) place('gb_lollipop_tree', hx + lx, hz + lz, { scale: 6, rot: lx });
  place('gingerbread_man', hx - 2.6, z1 - 1.6, { scale: 6, rot: 0.3 });
  place('gingerbread_woman', hx + 2.6, z1 - 1.6, { scale: 6, rot: -0.3 });
  place('gingerbread_kid', hx + 3.6, z1 - 2.6, { scale: 6, rot: -0.6 });
}

// ---------------------------------------------------------------- christmas market (south-east)
// five stalls in a horseshoe round a big tree, open towards the loop
{
  const [cx, cz] = land('market');
  const open = Math.atan2(-cz, -cx);
  ['market_cart', 'festive_table', 'tv:market_stall_pottery', 'festive_table', 'market_cart'].forEach((m, i) => {
    const a = open + ((70 + i * 55) * Math.PI) / 180, x = cx + Math.cos(a) * 4, z = cz + Math.sin(a) * 4;
    place(m, x, z, { rot: facing(x, z, cx, cz), scale: m === 'market_cart' ? 1.4 : 1 });
    if (m === 'festive_table') {
      place(i === 1 ? 'cookies_and_milk' : 'hot_cocoa_whipped', x, z, { y: 1.02, scale: 1.8, rot: facing(x, z, cx, cz) });
      place('candle_trio', x + Math.cos(a + 1.6) * 0.5, z + Math.sin(a + 1.6) * 0.5, { y: 1.02, scale: 1.6 });
    }
  });
  place('xmas_tree_medium', cx, cz, { scale: 1.6 });
  for (const [dx, dz, m] of [[-1.5, 1.2, 'presents_pile_small'], [1.4, 1.3, 'gift_round_red'], [1.3, -1.4, 'gift_purple_tall']]) place(m, cx + dx, cz + dz, { rot: dx, scale: 1.4 });
  for (const k of [-1, 1]) {
    const a = open + k * 0.55, x = cx + Math.cos(a) * 4.6, z = cz + Math.sin(a) * 4.6;
    place('lantern_post', x, z, { rot: a, scale: 0.6 });
  }
}

// ---------------------------------------------------------------- campfire hill (south-west)
// a bonfire ringed by benches, the sleds parked behind, and the snowman parade
{
  const [cx, cz] = land('campfire');
  const open = Math.atan2(-cz, -cx);
  place('tv:bonfire', cx, cz, { scale: 1.1 });
  for (let i = 0; i < 4; i++) {
    const a = open + ((72 + i * 72) * Math.PI) / 180, x = cx + Math.cos(a) * 2.7, z = cz + Math.sin(a) * 2.7;
    place('rink_bench', x, z, { rot: facing(x, z, cx, cz) });
  }
  const back = open + Math.PI;
  [['sleigh', 1.3, -0.9], ['toboggan_red', 1.2, -0.35], ['sled_wood', 1.2, 0.35]].forEach(([m, s, da]) => {
    const a = back + da, x = cx + Math.cos(a) * 4.6, z = cz + Math.sin(a) * 4.6;
    place(m, x, z, { rot: facing(x, z, cx, cz) + 0.3, scale: s });
  });
  place('tv:woodpile', cx + Math.cos(back + 0.95) * 4.4, cz + Math.sin(back + 0.95) * 4.4, { rot: facing(cx, cz, 0, 0) });
  // two snowmen greeting you at the way in, lanterns just inside
  for (const [k, m] of [[-1, 'snowman_classic'], [1, 'snowman_top_hat']]) {
    const a = open + k * 0.8, x = cx + Math.cos(a) * 5, z = cz + Math.sin(a) * 5;
    place(m, x, z, { rot: facing(x, z, 0, 0), scale: 0.75 });
    const b = open + k * 0.36;
    place('lantern_post', cx + Math.cos(b) * 3.9, cz + Math.sin(b) * 3.9, { rot: b, scale: 0.6 });
  }
}

// ---------------------------------------------------------------- cliff
// little snowy pines on every ledge break up the rock walls
{
  const ledge = [[1.6, 4.6], [5.4, 8]];
  for (let x = -10.4; x <= 10.4; x += 2.6) {
    const xv = x / CLIFF_VOXEL;
    const front = CLIFF_Z + cliffFrontOffset(xv) * CLIFF_VOXEL;
    ledge.forEach(([d, y], k) => {
      if (Math.abs(x) < (k ? 5 : 6)) return; // above the Coding Cave: its marquee, and Lofi at his desk on the ledge
      if ((Math.round(x / 2.6) + k) % 3 === 0) return; // gaps
      place(k ? 'snow_pine_medium' : 'snow_pine_small', x + jitter(x * 3, k) - 0.25, front - d, { y, rot: x + k, scale: k ? 0.7 : 0.9 });
    });
    if (Math.abs(x) > 8 && Math.abs(x) < 10) {
      const d = 11;
      place('snow_pine_medium', x + 0.6, front - d, { y: Math.round(cliffTerrace(xv, d) / CLIFF_VOXEL) * CLIFF_VOXEL, rot: x, scale: 0.9 });
    }
  }
}
// ice spikes and boulders at the cliff foot, mirrored left and right
for (const s of [-1, 1]) {
  place('cb:Icycle', s * 6.5, CLIFF_Z + 0.8, { rot: s, scale: 0.35 });
  place('snow_rock_large', s * 9.6, CLIFF_Z + 1.3, { rot: s * 0.7 });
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
  // (the Devil's Drop's own ticket booth and gate, by the boulevard, are built in src/game/engine.js)
  place('candy_cane_yard', x0 - 0.4, z - 1.4, { scale: 1.6 });
  for (const x of [x0 + 1, (x0 + x1) / 2]) place('lantern_post', x, z - 1.6, { scale: 0.55 });
  // under the track: a few decorated trees and snowmen so the coaster land isn't bare
  for (const [x, zz, m, sc] of [[-17, 40.5, 'xmas_tree_small', 1.5], [-20.5, 48, 'xmas_tree_small', 1.3], [-13, 56, 'xmas_tree_small', 1.4],
    [-9.5, 45, 'snowman_classic', 0.7], [-19.5, 55, 'snowman_top_hat', 0.7], [-22.5, 42, 'presents_pile_small', 1.3], [-11, 58.5, 'gift_red_gold', 1.4]])
    place(m, x, zz, { scale: sc, rot: x + zz });
}
// the midway: food and drink stalls, benches, lamps and bins along the boulevard
place('kn:stall-food', 3.7, 42.7, { scale: KIT, rot: -Math.PI / 2 }); // (further up is the Mystic Wardrobe's front)
place('kn:stall-drinks', -3.8, 41.2, { scale: KIT, rot: Math.PI / 2 });
place('tv:market_stall_pottery', 3.9, 50.6, { rot: -Math.PI / 2 });
place('market_cart', 3.6, 48.2, { rot: -Math.PI / 2, scale: 1.3 });
for (const zz of [34, 43, 51]) place('kn:bench', -2.3, zz, { scale: KIT, rot: Math.PI / 2 });
for (const [x, zz] of [[-2.3, 39.6], [2.4, 40.9], [-2.3, 48.6]]) place('kn:trash', x, zz, { scale: KIT }); // (the corner at the station path is the ticket booth's)
for (const zz of [38, 46, 54]) for (const sd of [-1, 1]) place('tv:street_lamp', sd * 2.05, zz, { scale: 0.8, rot: sd * Math.PI / 2 });

// ---------------------------------------------------------------- the promenade
// the boulevard's end is left open: nothing stands between it and the Arena
// District gate, so the Big Top shows the whole way up

// ---------------------------------------------------------------- Arena District
// lamps down the avenue and round the Big Top's promenade, lanterns at the
// crossings, trees either side of the gate, benches and lanterns round the
// Giant Claw's plaza, candy canes in the gaps between plots (the plots
// themselves stay clear for the arenas)
{
  for (const z of [76, 84]) for (const sd of [-1, 1]) place('tv:street_lamp', sd * 2.3, z, { scale: 0.8, rot: sd * Math.PI / 2 });
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * Math.PI * 2, r = BIG_TOP_RING + 1.9;
    if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) < 0) continue; // keep the door clear
    place('tv:street_lamp', Math.sin(a) * r, 100 + Math.cos(a) * r, { scale: 0.8, rot: a + Math.PI });
  }
  for (const sz of [91.5, 110.5]) for (const x of sz < 100 ? [19.6, 17, -24] : [-24, 24]) for (const dz of x < 20 && x > 0 ? [-2.3, 2.3] : [-1.6, 1.6]) place('lantern_post', x, sz + dz, { rot: dz > 0 ? Math.PI : 0, scale: 0.55 });
  for (const sd of [-1, 1]) {
    place('xmas_tree_medium', sd * 5.8, 72.6, { scale: 1.6 });
    place('presents_pile_small', sd * 5.2, 74.3, { rot: sd, scale: 1.2 });
  }
  const [px, pz] = DISTRICT.claw.center;
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    place('lantern_post', px + Math.cos(a) * 4.7, pz + Math.sin(a) * 4.7, { rot: -a, scale: 0.6 });
  }
  // benches east and west of the claw, facing it, clear of the avenue
  for (const side of [0, Math.PI]) for (const off of [-0.36, 0.36]) {
    const a = side + off;
    place('kn:bench', px + Math.cos(a) * 4.5, pz + Math.sin(a) * 4.5, { rot: -a + Math.PI / 2, scale: 1 });
  }
  for (const z of [82, 101, 120]) for (const sd of [-1, 1]) if (z === 120 || sd < 0) place('candy_cane_yard', sd * 24, z, { scale: 1.1, rot: sd });
}

// ---------------------------------------------------------------- hill forest
// pines all over the hills: thick along the foot, thinning towards the crests
// so the rolling snow still shows; none in front of the ice mountain
{
  const h = (x, z, k) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453) % 1;
  // mostly small pines scaled up: a quarter of the triangles of the big ones,
  // and from the valley floor they read the same
  const MIX = [['snow_pine_small', 1.6], ['snow_pine_small', 1.9], ['snow_pine_medium', 1.15], ['snow_pine_small', 1.4], ['snow_pine_small', 2.1]];
  for (let gx = -62; gx <= 62; gx += 2.7)
    for (let gz = CLIFF_Z - 22; gz <= VALLEY_END + 16; gz += 2.7) {
      const x = gx + (h(gx, gz, 2) - 0.5) * 1.6, z = gz + (h(gx, gz, 3) - 0.5) * 1.6;
      const d = hillOut(x, z);
      if (d < 0.9 || d > 15 || h(gx, gz, 7) < (d - 2) / 15) continue;
      if (z < CLIFF_Z + 1 && mountainEnvelope(x) > 0.05 && z > CLIFF_Z - 18) continue;
      { const [ul, uz] = caveLocal(UNIVERSITY, x, z); if (Math.abs(ul) < 8.5 && uz < 3 && uz > -9) continue; }
      if (inCave(x, z, 2.5)) continue; // the ride caves stand clear
      const [model, scale] = MIX[Math.floor(h(gx, gz, 4) * MIX.length)];
      place(model, x, z, { y: hillTop(x, z) - 0.12, rot: h(gx, gz, 5) * 6.28, scale: scale * (0.85 + h(gx, gz, 6) * 0.3) });
    }
}
// low hedge separating the den from the festival grounds, open at the gate
for (let x = -25; x <= 25; x += 2.2) if (Math.abs(x) > 3) place('snow_bush', x, 27.6, { rot: x, scale: 0.6 });

// ---------------------------------------------------------------- forest
// Every gap between the lands is pine forest: a jittered grid of mixed pines
// that keeps clear of the loop, the paths, the lands and the cabins, so each
// land reads as a clearing you walk into.
{
  const RADIUS = { igloo: 2, fireplace_stone: 1.2, sleigh: 1.3, market_cart: 1, festive_table: 1.3, 'tv:market_stall_pottery': 1.4, xmas_tree_medium: 1.4 };
  const standing = props.filter((p) => !p.pos[1]).map((p) => [p.pos[0], p.pos[2], RADIUS[p.model] ?? 0.6]);
  const segDist = (x, z, [ax, az], [bx, bz]) => {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  const free = (x, z, r) => {
    if (Math.abs(x) > 25.4 || z > 25.8) return false;
    if (z < CLIFF_Z + cliffFrontOffset(x / CLIFF_VOXEL) * CLIFF_VOXEL + 1.4 + r) return false;
    if (Math.hypot(x, z) < R + RING.w + 1.1 + r) return false;
    if (PATHS.some(({ pts, w }) => pts.some((p, i) => i && segDist(x, z, pts[i - 1], p) < w + 0.9 + r))) return false;
    if (Object.values(ZONES).some(([x0, z0, x1, z1]) => x > x0 - 1.2 - r && x < x1 + 1.2 + r && z > z0 - 1.2 - r && z < z1 + 1.2 + r)) return false;
    if (LANDS.some(({ id, center: [lx, lz], r: lr }) => id !== 'festival' && Math.hypot(x - lx, z - lz) < lr + r)) return false;
    if (CABINS.some(({ pos: [cx, cz] }) => Math.hypot(x - cx, z - cz) < 4.4 + r)) return false;
    if (Math.abs(x - BILLBOARD.pos[0]) < 3.2 + r && Math.abs(z - BILLBOARD.pos[1]) < 1.6 + r) return false;
    return !standing.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + r + 0.3);
  };
  const h = (x, z, k) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453) % 1;
  const MIX = [['snow_pine_large', 1.1, 0.8], ['snow_pine_medium', 0.85, 1], ['snow_pine_medium', 0.85, 1.15], ['snow_pine_small', 0.55, 1.2], ['snow_pine_large', 1.1, 0.95]];
  for (let gx = -25; gx <= 25; gx += 2)
    for (let gz = CLIFF_Z + 1; gz <= 26; gz += 2) {
      const x = gx + (h(gx, gz, 2) - 0.5) * 1.3, z = gz + (h(gx, gz, 3) - 0.5) * 1.3;
      const [model, r, scale] = MIX[Math.floor(h(gx, gz, 4) * MIX.length)];
      if (!free(x, z, r)) continue;
      place(model, x, z, { rot: h(gx, gz, 5) * 6.28, scale: scale * (0.9 + h(gx, gz, 6) * 0.25) });
      standing.push([x, z, r]);
    }
  // a fringe of bushes and rocks where the forest meets each clearing
  for (const { id, center: [lx, lz], r } of LANDS) {
    if (['plaza', 'festival', 'well', 'cave', 'main'].includes(id)) continue;
    for (let k = 0; k < 10; k++) {
      const a = k * 0.63 + lx, x = lx + Math.cos(a) * (r + 0.6), z = lz + Math.sin(a) * (r + 0.6);
      if (!free(x, z, 0.4)) continue;
      place(k % 3 ? 'snow_bush' : 'snow_rock_small', x, z, { rot: a, scale: k % 3 ? 0.65 : 0.9 });
      standing.push([x, z, 0.5]);
    }
  }
}

export const PROPS = props;

// ---------------------------------------------------------------- glow drops
// twelve collectibles, one in every land plus a few hidden corners [x, y, z]
export const DROPS = [
  [-20.6, 0.9, 0], [21.5, 0.9, 0], [16.2, 0.9, -17.6], [-20.6, 0.9, -13.4], [18.5, 0.9, 16.6], [-21.8, 0.9, 21.6],
  [-9.6, 0.9, 21], [9.6, 0.9, 21], [0, 0.9, CLIFF_Z - 5], [8, 0.9, -8.2], [-12.5, 0.9, 29.4], [3.4, 0.9, 61.4],
];

// ---------------------------------------------------------------- minigames
// where each minigame starts ([E] at pos), Club Penguin style: one per land
export const GAMES = {
  smash: { name: 'Snowball Smash', pos: [-17.4, -2.6], stand: [-17.6, 0], area: ZONES.snowball },
  catch: { name: 'Gift Catch', pos: [14.4, 14.2], center: [15.9, 16.3], r: 3.3 },
  coaster: { name: 'Devil\'s Drop', pos: [-11.6, 29.2] },
  wheel: { name: 'Glow Wheel', pos: [WHEEL.pos[0] - 1.6, 58.4] },
};

// ---------------------------------------------------------------- snowflakes
// The currency: trails of snowflakes along every path, like coins in a
// platformer, pulling you round the loop and into each land. Every ninth is
// golden (worth five). [x, z, golden]
export const FLAKES = (() => {
  const out = [];
  const add = (x, z) => out.push([+x.toFixed(2), +z.toFixed(2), out.length % 9 === 4 ? 1 : 0]);
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2 + 0.04; add(Math.cos(a) * R, Math.sin(a) * R); }
  for (const { name, pts } of PATHS) {
    if (['loop', 'wellPlaza', 'stagePlaza'].includes(name)) continue;
    pts.forEach((b, i) => {
      if (!i) return;
      const a = pts[i - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 1.2; d < len - 0.6; d += 2.2) {
        const x = a[0] + ((b[0] - a[0]) * d) / len, z = a[1] + ((b[1] - a[1]) * d) / len;
        if (Math.hypot(x, z) < PLAZA.radius + 0.5 || Math.abs(Math.hypot(x, z) - R) < RING.w + 0.6) continue; // the plaza, the loop
        if (Math.hypot(x - WELL[0], z - WELL[1]) < WELL_PLAZA) continue;
        add(x, z);
      }
    });
  }
  // little golden rewards for poking about
  for (const [x, z] of [[-9.6, 18.4], [9.6, 23.4], [-24.4, -9.6], [24.6, -9.4], [1.1, CLIFF_Z - 6.4], [-24, 22.6], [24, 23.6], [6, 64.6], [-22, 64]])
    out.push([x, z, 1]);
  return out;
})();

// ---------------------------------------------------------------- signs
// wooden boards with painted names; pos is the foot of the post
const sign = (text, x, z, o = {}) => ({ text, pos: [x, z], rot: o.rot ?? facing(x, z, 0, 0), w: o.w ?? 1.9, y: o.y ?? 1.25, post: o.post ?? true });
// a sign beside a spur, `back` metres in from the land end, on the side `side`
const spurSign = (text, name, back, side = 1) => {
  const { pts: [[ax, az], [bx, bz]], w } = PATHS.find((p) => p.name === name);
  const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, t = len - back;
  return sign(text, ax + ux * t - uz * side * (w + 0.7), az + uz * t + ux * side * (w + 0.7), { rot: Math.atan2(-ux, -uz) });
};
export const SIGNS = [
  sign('Snowball Yard', -17.4, 2.4, { rot: Math.PI / 2 }),
  sign('Ice Rink', 17, 2.4, { rot: -Math.PI / 2 }),
  spurSign('Reindeer Stable', 'stable', 1.2),
  spurSign('Candy Corner', 'candy', 1.2, -1),
  spurSign('Christmas Market', 'market', 1.4, -1),
  spurSign('Campfire Hill', 'campfire', 1.4),
  sign('Gift Shop', -2.4, 18.6, { rot: Math.PI / 2 }),
  sign('Cocoa Lodge', 2.4, 18.6, { rot: -Math.PI / 2 }),
  // the name plaque sits right on the front of the well's stone ring
  sign('Well of Light', WELL[0], WELL[1] - 1.02, { rot: Math.PI, w: 1.7, y: 0.42, post: false }),
  sign('Merry Christmas, Flurry!', SANTA.pos[0], SANTA.pos[1] + 2.95, { rot: 0, w: 3.2, y: 0.5, post: false }),
  sign('Festival Grounds', 1.9, 27.8, { rot: 0 }),
  sign('Sleigh Race', 2.4, 39.3, { rot: Math.PI / 2 }),
  // (the Devil's Drop's name is on its own gate over the station path: src/game/engine.js)
  sign('Lofiland', 0, 26.5, { rot: Math.PI, w: 3.4, y: 2.35, post: false }),
];

// ---------------------------------------------------------------- map boards
// "you are here" boards with the whole park on them (src/game/fun/map.js): on the lawn right of where you start, and on
// the well's ring walk between the videotron and the way to the Glow Wheel. rot turns a +z-facing board.
export const MAPS = [
  { id: 'start', pos: [3.9, 11.4], rot: facing(3.9, 11.4, 0, 18) },
  { id: 'well', pos: [WELL[0] + 12.2, WELL[1] - 0.1], rot: facing(WELL[0] + 12.2, WELL[1] - 0.1, 3, 56) },
];

// ---------------------------------------------------------------- bunting
// strings of little flags (from, to: [x, y, z]; sag in metres)
const LANTERN_TOP = 2.15;
export const BUNTING = [
  { from: [-1.8, 2.05, 26.5], to: [1.8, 2.05, 26.5], sag: 0.3 },
  ...[38, 46, 54].map((z) => ({ from: [-2.05, 2.6, z], to: [2.05, 2.6, z], sag: 0.35 })),
  // across the Arena District's avenue, lamp to lamp
  ...[76, 84].map((z) => ({ from: [-2.3, 2.6, z], to: [2.3, 2.6, z], sag: 0.35 })),
  ...[16, 25.5].map((z) => ({ from: [-2, LANTERN_TOP, z], to: [2, LANTERN_TOP, z], sag: 0.35 })),
  // from the tree's crown out to the plaza rim, like a maypole
  ...[100, 140].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { from: [TREE[0], 4.6, TREE[1]], to: [TREE[0] + Math.cos(a) * 7.2, 1.2, TREE[1] + Math.sin(a) * 7.2], sag: 0.5 };
  }),
  // from the market tree out to the stalls
  ...[0, 1, 2].map((k) => {
    const [cx, cz] = land('market'), a = Math.atan2(-cz, -cx) + ((125 + k * 55) * Math.PI) / 180;
    return { from: [cx, 3.2, cz], to: [cx + Math.cos(a) * 3.6, 2, cz + Math.sin(a) * 3.6], sag: 0.3 };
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
// a lap of the Flurry Loop, `off` metres out from the centreline, either way round
const lap = (off, dir, start) => Array.from({ length: 24 }, (_, i) => {
  const a = start + dir * (i / 24) * Math.PI * 2;
  return [+(Math.cos(a) * (R + off)).toFixed(2), +(Math.sin(a) * (R + off)).toFixed(2)];
});
const [mx, mz] = land('market'), [fx, fz] = land('campfire');

export const NPCS = [
  // strolling the loop and Main Street
  npc('npc', 'lilac', 'violet', 'gold', 0.8, loop(lap(0.55, 1, 0.3), 1.0)),
  npc('npc_hat', 'mint', 'navy', 'purple', 0.78, loop(lap(-0.55, -1, 2.4), 0.95)),
  npc('npc', 'honey', 'amber', 'green', 0.62, loop(lap(0.5, 1, 4.1), 1.15)),
  npc('npc_hat', 'frost', 'teal', 'gold', 0.8, loop([[0.6, 9], [0.6, 25], [-0.6, 25], [-0.6, 9]], 0.9)),
  // skaters on the rink
  ...[[0, 1.1, 'pink', 'rose', 'red', 0.62], [2.1, 0.9, 'mint', 'teal', 'gold', 0.8]].map(([phase, speed, f, c, a, s], i) =>
    npc(i ? 'npc' : 'npc_hat', f, c, a, s, { type: 'skate', center: [21.5, 0], radius: [3 - i * 0.4, 2.6 - i * 0.4], phase, speed })),
  // two kids pelting the snowman
  npc('npc_hat', 'honey', 'teal', 'blue', 0.55, { type: 'throw', pos: [-20.2, -1], target: [-23.5, 0.2, 1.6], period: 2.1, phase: 0 }),
  npc('npc', 'lilac', 'rose', 'orange', 0.52, { type: 'throw', pos: [-20.6, 3.2], target: [-23.5, 0.2, 1.6], period: 2.6, phase: 1.1 }),
  // standing about: the statue, the shops, the fawns, the cottage, the well, the campfire, the market
  npc('npc', 'mint', 'teal', 'red', 0.54, { type: 'idle', pos: [-2.6, 5.6], look: SANTA.pos, cheer: true }),
  npc('npc_hat', 'pink', 'violet', 'gold', 0.82, { type: 'idle', pos: [2.9, 5.3], look: SANTA.pos }),
  npc('npc_hat', 'cream', 'amber', 'red', 0.86, { type: 'idle', pos: [2.3, 22.6], look: [3.1, 23.8] }),
  npc('npc', 'honey', 'rose', 'purple', 0.8, { type: 'idle', pos: [16.4, -11.4], look: [15, -15] }),
  npc('npc_hat', 'lilac', 'blue', 'green', 0.6, { type: 'idle', pos: [-15.8, -10.2], look: [-17, -15] }),
  npc('npc_hat', 'pink', 'sky', 'gold', 0.8, { type: 'idle', pos: [WELL[0] - 2.2, WELL[1] - 5.6], look: WELL }),
  npc('npc', 'mint', 'amber', 'orange', 0.66, { type: 'idle', pos: [fx + 1.6, fz - 1.2], look: [fx, fz] }),
  npc('npc_hat', 'cream', 'navy', 'red', 0.8, { type: 'idle', pos: [fx - 1.7, fz + 1.1], look: [fx, fz], cheer: true }),
  npc('npc', 'pink', 'teal', 'gold', 0.76, { type: 'idle', pos: [mx - 1.2, mz - 2.2], look: [mx + 1, mz - 3.5] }),
  // racers: one Lofi friend driving each sleigh
  ...RACERS.map((r, i) => ({ mesh: i % 2 ? 'npc' : 'npc_hat', fur: r.fur, face: r.face, accent: r.accent, scale: 0.5, act: { type: 'racer', index: i } })),
  // coaster riders, one per car, arms up
  ...[0, 1, 2, 3].map((car) => npc(car % 2 ? 'npc' : 'npc_hat', ['pink', 'mint', 'honey', 'lilac'][car], ['rose', 'teal', 'amber', 'violet'][car],
    ['red', 'green', 'gold', 'purple'][car], 0.42, { type: 'coaster', car, seat: 0 })),
  // a few spectators cheering on the grandstand
  ...Array.from({ length: 5 }, (_, i) => {
    const tier = i % 3, x = GRANDSTAND.x0 + 1.6 + i * 2.2;
    return npc(i % 2 ? 'npc' : 'npc_hat', ['pink', 'mint', 'honey', 'lilac', 'cream'][i], ['rose', 'teal', 'amber', 'violet', 'navy'][i],
      ['red', 'green', 'gold', 'purple', 'blue'][i], 0.5,
      { type: 'idle', pos: [x, GRANDSTAND.z - 0.45 - tier * GRANDSTAND.step[1]], y: (tier + 1) * GRANDSTAND.step[0], look: [RACE.center[0], RACE.center[1]], cheer: true });
  }),
  // waiting for the coaster
  npc('npc_hat', 'mint', 'navy', 'gold', 0.5, { type: 'idle', pos: [STATION.x1 - 1.6, STATION.z + 1.6], y: STATION.deck, look: [STATION.x0, STATION.z], cheer: true }),
  // the queue for the Devil's Drop, along the station path
  ...[['pink', 'rose', 'red'], ['honey', 'teal', 'blue'], ['lilac', 'amber', 'green'], ['frost', 'violet', 'orange'], ['cream', 'sky', 'purple']].map(([f, c, a], i) =>
    npc(i % 2 ? 'npc' : 'npc_hat', f, c, a, 0.62 + (i % 3) * 0.1, { type: 'idle', pos: [-6.2 - i * 0.95, 29.55 + (i % 2) * 0.25], look: [-20, 29.4], cheer: i === 0 })),
  // strolling the festival boulevard and Main Street
  npc('npc', 'mint', 'rose', 'gold', 0.8, loop([[0.6, 28], [0.6, 57], [-0.6, 57], [-0.6, 28]], 1.0)),
  npc('npc_hat', 'honey', 'navy', 'red', 0.66, loop([[-0.55, 56], [-0.55, 29], [0.55, 29], [0.55, 56]], 0.85)),
  npc('npc', 'pink', 'sky', 'green', 0.55, loop([[0.5, 30.5], [0.5, 50], [-0.5, 50], [-0.5, 30.5]], 1.2)),
  npc('npc_hat', 'lilac', 'teal', 'orange', 0.78, loop([[-0.6, 25], [-0.6, 9], [0.6, 9], [0.6, 25]], 0.95)),
  // a breather on the benches
  ...[34, 43, 51].map((z, i) => npc(i % 2 ? 'npc_hat' : 'npc', ['cream', 'frost', 'honey'][i], ['amber', 'rose', 'teal'][i], ['red', 'gold', 'purple'][i], 0.72, { type: 'idle', pos: [-2.75, z], look: [3, z] })),
  // posing for photos at the statue, watching the stage
  npc('npc_hat', 'honey', 'violet', 'green', 0.58, { type: 'idle', pos: [4.6, 3.8], look: SANTA.pos, cheer: true }),
  npc('npc', 'frost', 'amber', 'red', 0.8, { type: 'idle', pos: [-1.2, 7], look: SANTA.pos }),
  ...[-2.2, -0.7, 0.8, 2.3].map((x, i) => npc(i % 2 ? 'npc' : 'npc_hat', ['pink', 'mint', 'lilac', 'honey'][i], ['teal', 'rose', 'navy', 'violet'][i], ['gold', 'red', 'green', 'blue'][i],
    0.55 + (i % 2) * 0.2, { type: 'idle', pos: [Math.sin(2.3 + i * 0.55) * 6.1, WELL[1] + Math.cos(2.3 + i * 0.55) * 6.1], look: WELL, cheer: true })), // round the Well, cheering at the drop
  // two more on the loop and skating
  npc('npc_hat', 'pink', 'teal', 'purple', 0.74, loop(lap(0.55, -1, 1.2), 1.05)),
  npc('npc', 'cream', 'navy', 'gold', 0.58, loop(lap(-0.5, 1, 5.3), 1.2)),
  npc('npc_hat', 'lilac', 'rose', 'green', 0.6, { type: 'skate', center: [21.5, 0], radius: [2.2, 1.5], phase: 4.2, speed: 1.3 }),
  // wandering the Arena District, looking in at the plots
  npc('npc', 'pink', 'teal', 'gold', 0.72, loop([[0.6, 72], [0.6, 86.5], [-0.6, 86.5], [-0.6, 72]], 0.95)),
  npc('npc_hat', 'frost', 'rose', 'green', 0.66, loop([[19, 91.1], [10, 91.1], [10, 91.9], [19, 91.9]], 1.0)),
  npc('npc', 'honey', 'violet', 'red', 0.6, loop([[38, 110.5], [8, 110.5], [8, 111.2], [38, 111.2]], 0.9)),
  npc('npc', 'snow', 'sky', 'red', 0.7, loop(Array.from({ length: 16 }, (_, k) => [Math.sin(k / 16 * Math.PI * 2 + 0.3) * BIG_TOP_RING, 100 + Math.cos(k / 16 * Math.PI * 2 + 0.3) * BIG_TOP_RING]), 1.0)),
  npc('npc_hat', 'mint', 'amber', 'purple', 0.78, { type: 'idle', pos: [11.6, 77.2], look: DISTRICT.claw.center, cheer: true }),
  npc('npc', 'cream', 'sky', 'blue', 0.64, { type: 'idle', pos: [17.6, 77.4], look: DISTRICT.claw.center }),
  // the Flurry Parade's marching band: hidden until the parade comes round
  ...Array.from({ length: 8 }, (_, i) => npc(i % 2 ? 'npc_hat' : 'npc', ['snow', 'pink', 'mint', 'honey', 'lilac', 'cream', 'frost', 'snow'][i], ['blue', 'rose', 'teal', 'amber', 'violet', 'navy', 'sky', 'blue'][i],
    ['red', 'gold', 'green', 'red', 'purple', 'gold', 'blue', 'green'][i], 0.78, { type: 'parade', slot: i })),
];

// ---------------------------------------------------------------- penguins
// ZaddyFi's rig-ready penguin, posed by the viewer. act: 'walk' follows a
// closed route (gap: metres behind the route's start, for single file),
// 'slide' belly-slides round an ellipse, 'idle' stands about and flaps.
const loopPts = (off, n = 48) => Array.from({ length: n }, (_, i) => {
  const a = -(i / n) * Math.PI * 2;
  return [+(Math.cos(a) * (R + off)).toFixed(2), +(Math.sin(a) * (R + off)).toFixed(2)];
});
const IGLOO = [-22.6, -7.8];
export const PENGUINS = [
  // a mother and her chicks waddling round the Flurry Loop in single file
  ...[0.42, 0.27, 0.25, 0.23].map((scale, i) => ({ act: 'walk', route: loopPts(-0.45), speed: 0.6, gap: i ? 0.9 + i * 0.75 : 0, scale })),
  // a second family going the other way round on the outer lane
  ...[0.4, 0.26].map((scale, i) => ({ act: 'walk', route: loopPts(0.5).reverse(), speed: 0.55, gap: 30 + i * 1.1, scale })),
  // belly-sliding laps of the ice rink
  { act: 'slide', center: [21.5, 0], radius: [2.6, 1.9], speed: 1.7, phase: 0, scale: 0.34 },
  { act: 'slide', center: [21.5, 0], radius: [2.6, 1.9], speed: 1.7, phase: 3.1, scale: 0.3 },
  // the colony at the igloo
  { act: 'walk', route: [[-19.6, -9.4], [-18.4, -7.4], [-19.6, -5.9], [-20.9, -7.2]], speed: 0.45, gap: 0, scale: 0.36 },
  { act: 'idle', pos: [IGLOO[0] + 2.2, IGLOO[1] + 1.4], look: [-15, -3], scale: 0.4 },
  { act: 'idle', pos: [IGLOO[0] + 1.3, IGLOO[1] + 2.2], look: [-15, -3], scale: 0.26 },
  // and two watching the well
  { act: 'idle', pos: [WELL[0] + 2.4, WELL[1] - 5.8], look: WELL, scale: 0.34 },
  { act: 'idle', pos: [WELL[0] + 3.1, WELL[1] - 5.2], look: WELL, scale: 0.24 },
  // the penguin troupe in the Flurry Parade
  ...Array.from({ length: 8 }, (_, i) => ({ act: 'parade', slot: i, scale: i % 3 ? 0.3 : 0.42 })),
];
