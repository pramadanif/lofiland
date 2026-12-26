// The hand-built voxel pieces of Lofiland: the terraced ice
// mountain in the north (with the Coding Cave in the middle), the rolling snow
// hills that ring the park, and the community Christmas tree. The flat ground, the paths and every other
// prop come from tools/layout.mjs and are drawn by the viewer.
//
// The tree uses HABITAT_VOXEL (0.1 m, matching the ZaddyFi pack); the cliff
// is a big backdrop, so it uses coarser CLIFF_VOXEL blocks. Voxel y = 0 sits
// on the ground plane.
import { VoxelGrid, noise3, rand3 } from './voxel.mjs';
import { CAVE, CAVES, UNIVERSITY, CLIFF_Z, HILL_VOXEL, MOUNTAIN_HALF, TREE, WELL, caveLocal, cliffFrontOffset, cliffTerrace, hillHeight, mountainEnvelope, VALLEY_END } from './layout.mjs';

export const HABITAT_VOXEL = 0.1;
export const CLIFF_VOXEL = 0.2;
const M = (m) => Math.round(m / HABITAT_VOXEL); // metres -> tree voxels
const MC = (m) => Math.round(m / CLIFF_VOXEL); // metres -> cliff voxels

const C = {
  snow: [244, 248, 254],
  snow2: [230, 238, 250],
  rock: [112, 124, 146],
  rock2: [98, 110, 134],
  rockLight: [128, 140, 162],
  rockDark: [84, 96, 120],
  rockDeep: [66, 77, 101],
  lofi: [58, 128, 214],
  lofiEdge: [36, 92, 172],
  iceFall: [196, 232, 250],
  iceFall2: [158, 210, 240],
  stone: [150, 156, 168],
  stone2: [128, 134, 148],
  wood: [122, 84, 54],
  roof: [176, 52, 48],
  ice: [176, 220, 244],
  trunk: [94, 62, 42],
  xmas: [28, 98, 60],
  xmas2: [38, 116, 70],
  red: [206, 38, 50],
  gold: [234, 188, 68],
  blue: [66, 126, 226],
  silver: [214, 220, 232],
};
// emissive colours (unlit mesh, bloom picks them up)
const L = { warm: [255, 210, 130], red: [255, 80, 80], green: [110, 255, 140], blue: [110, 170, 255], gold: [255, 222, 90] };
const FAIRY = [L.red, L.gold, L.green, L.blue, L.warm];

// ---------------------------------------------------------------- cliff
const X_HALF = MC(MOUNTAIN_HALF);
const FRONT = MC(CLIFF_Z);
const BACK = MC(CLIFF_Z - 16);

// shape shared with tools/layout.mjs, which puts pines on the ledges
const frontAt = (x) => FRONT + cliffFrontOffset(x);
const backAt = (x) => Math.min(BACK, frontAt(x) - MC(16)); // (the bay's wall keeps its full depth behind it)

// Three clean terraces stepping back from the front face; their edges wave
// gently so the lines read as rock, not as a wall. Towards both ends the
// whole mountain sinks into the hills.
function cliffHeight(x, z) {
  const f = frontAt(x);
  if (z > f) return 0;
  return MC(cliffTerrace(x, (f - z) * CLIFF_VOXEL) * mountainEnvelope(x * CLIFF_VOXEL)); // d: metres behind the front face
}

const CAVE_BACK = MC(CLIFF_Z - CAVE.depth);
// cave hollow: the ride caves' tunnel, cut straight into the cliff
function inCave(x, y, z) {
  if (z > FRONT || z < CAVE_BACK || y < 0) return false;
  const u = ((x + 0.5) * CLIFF_VOXEL - CAVE.x) / (CAVE.width / 2);
  return Math.abs(u) < 1 && (y + 0.5) * CLIFF_VOXEL < CAVE.height - 1 + Math.sqrt(1 - u * u);
}
const nearCave = (x, z) => Math.abs(x - MC(CAVE.x)) <= MC(CAVE.width / 2) + 6 && z >= CAVE_BACK - 6 && z <= FRONT;

export function buildHabitat() {
  const cliff = new VoxelGrid(); // CLIFF_VOXEL
  const hills = new VoxelGrid(); // HILL_VOXEL
  const ice = new VoxelGrid(); // CLIFF_VOXEL
  const solid = new VoxelGrid(); // HABITAT_VOXEL: the tree
  const lights = new VoxelGrid(); // HABITAT_VOXEL

  for (let x = -X_HALF; x < X_HALF; x++)
    for (let z = backAt(x); z <= frontAt(x) + 1; z++) {
      const h = cliffHeight(x, z);
      // solid shell: only what can be seen, except around the cave so it has walls
      const low = nearCave(x, z) ? 0 : Math.max(0, Math.min(cliffHeight(x + 1, z), cliffHeight(x - 1, z), cliffHeight(x, z + 1), cliffHeight(x, z - 1)) - 1);
      for (let y = Math.min(low, h - 1); y < h; y++) {
        if (inCave(x, y, z)) continue;
        let col;
        // snow cap that drips unevenly over each ledge
        const drip = 1 + Math.floor(((noise3(x * 0.5, h * 0.2, z * 0.5, 9) + 1) / 2) * 1.6 + rand3(x, 0, z, 9) * 1.2);
        if (y >= h - drip) col = noise3(x * 0.1, 0, z * 0.1, 7) > 0.45 ? C.snow2 : C.snow;
        else {
          // wavy 0.6 m rock bands with a pixel speckle
          const band = Math.floor((y + 1.5 * noise3(x * 0.06, 0, z * 0.06, 6)) / 3);
          const r = rand3(x, y, z, 3);
          col = r > 0.88 ? C.rockLight : r < 0.07 ? C.rockDark : band % 2 ? C.rock : C.rock2;
        }
        if (z < FRONT && y < h - drip && [[1, 0], [-1, 0], [0, 1], [0, -1], [0, -2]].some(([a, b]) => inCave(x + a, y + b, z))) col = rand3(x, y, z, 3) > 0.5 ? C.rockDark : C.rockDeep; // the tunnel's walls
        cliff.set(x, y, z, col);
      }
    }

  // ------------------------------------------------------------ hills
  // A heightfield of chunky snow voxels round the valley. Only the shell is
  // filled (down to the lowest neighbour); wherever the mountain stands
  // taller the hill gives way to it. Each step shows a thin band of packed
  // snow under the fresh top layer, with grey rock breaking through here
  // and there on the steeper slopes.
  {
    const HV = HILL_VOXEL, R = Math.round;
    const top = (i, k) => {
      const x = (i + 0.5) * HV, z = (k + 0.5) * HV;
      const h = hillHeight(x, z);
      if (!h) return 0;
      // the ride caves' tunnels are cut out of the hill (their rock is added below)
      for (const c of CAVES) { const [xl, zl] = caveLocal(c, x, z); if (Math.abs(xl) < 2.8 && zl < 1.2 && zl > -10.2) return 0; }
      { const [xl, zl] = caveLocal(UNIVERSITY, x, z); if (Math.abs(xl) < 6.8 && zl < 1.4 && zl > -6) return 0; }
      const cx = Math.floor(x / CLIFF_VOXEL), cz = Math.floor(z / CLIFF_VOXEL);
      if (cx >= -X_HALF && cx < X_HALF && z / CLIFF_VOXEL >= backAt(cx) && cliffHeight(cx, cz) * CLIFF_VOXEL >= h) return 0;
      return R(h / HV);
    };
    const I = R(62 / HV), K0 = R((CLIFF_Z - 24) / HV), K1 = R((VALLEY_END + 18) / HV);
    const tops = new Map();
    const T = (i, k) => {
      const key = i * 4096 + k;
      if (!tops.has(key)) tops.set(key, top(i, k));
      return tops.get(key);
    };
    const HSNOW = [[246, 250, 255], [236, 243, 252]], HPACK = [[214, 226, 242], [204, 218, 238]], HROCK = [[132, 144, 166], [112, 124, 146]];
    for (let i = -I; i < I; i++)
      for (let k = K0; k < K1; k++) {
        const h = T(i, k);
        if (!h) continue;
        const low = Math.max(0, Math.min(T(i + 1, k), T(i - 1, k), T(i, k + 1), T(i, k - 1)) - 1);
        const steep = h - low > 3;
        for (let y = Math.min(low, h - 1); y < h; y++) {
          const r = rand3(i, y, k, 41);
          let col;
          if (y === h - 1) col = HSNOW[noise3(i * 0.15, 0, k * 0.15, 42) > 0.3 ? 1 : 0];
          else if (steep && noise3(i * 0.12, y * 0.3, k * 0.12, 43) > 0.25) col = HROCK[r > 0.5 ? 1 : 0];
          else col = HPACK[r > 0.6 ? 1 : 0];
          hills.set(i, y, k, col);
        }
      }

    // the ride caves: a craggy outcrop at the valley's edge, snow on top,
    // icicles along the lip, and an arched tunnel into the hill
    const ROCK = [[138, 150, 172], [122, 134, 158], [150, 162, 184]], DARK = [[70, 80, 104], [58, 68, 92]], ICE = [[196, 232, 250], [170, 216, 244]];
    for (const c of CAVES) {
      if (c.cliff) continue; // cut into the ice mountain, above
      const { half, depth, height } = c.tunnel;
      const arch = (xl) => height - 1 + Math.sqrt(Math.max(0, 1 - (xl / half) ** 2)); // round-topped, 1 m of curve
      const [cx, cz] = c.pos;
      for (let i = Math.floor((cx - 12) / HV); i < Math.ceil((cx + 12) / HV); i++)
        for (let k = Math.floor((cz - 12) / HV); k < Math.ceil((cz + 12) / HV); k++) {
          const x = (i + 0.5) * HV, z = (k + 0.5) * HV, [xl, zl] = caveLocal(c, x, z);
          const ax = Math.abs(xl);
          if (ax > 5.2 || zl > 0.9 || zl < -10.6) continue;
          // taller in the middle and towards the back, ragged at the edges
          const ragged = noise3(i * 0.35, 0, k * 0.35, 77) * 0.9;
          let hgt = 6.2 + 1.6 * (1 - (ax / 5.2) ** 2) + Math.min(1.4, -zl * 0.14) + ragged;
          if (ax > 4.4) hgt -= (ax - 4.4) * 3;
          if (zl > 0.3) hgt -= (zl - 0.3) * 2.2; // the brow rounds over the mouth
          const H = Math.round(hgt / HV);
          for (let y = 0; y < H; y++) {
            const yc = (y + 0.5) * HV;
            const inTunnel = ax < half && yc < arch(xl) && zl > -depth;
            if (inTunnel) continue;
            const nearAir = ax < half + 0.45 && zl > -depth - 0.45 && yc < arch(Math.min(ax, half - 0.01)) + 0.45;
            const r = rand3(i, y, k, 78);
            let col = nearAir ? DARK[r > 0.5 ? 1 : 0] : ROCK[Math.floor(r * 3)];
            if (y === H - 1) col = HSNOW[r > 0.6 ? 1 : 0];
            else if (y === H - 2 && r > 0.55) col = HPACK[0];
            hills.set(i, y, k, col);
          }
          // icicles hanging inside the lip
          if (ax < half - 0.2 && zl > 0.1 && zl < 0.9) {
            const len = 1 + Math.floor(rand3(i, 0, k, 79) * 3), topY = Math.floor(arch(xl) / HV);
            for (let d = 1; d <= len; d++) hills.set(i, topY - d, k, ICE[d === len ? 1 : 0]);
          }
        }
    }
  }

  // ------------------------------------------------------------ LOFI
  // giant letters standing on the top terrace above the cave, Lofi blue with
  // snow on every upward face; 5x7 pixel font, each pixel 3x3 cliff voxels
  const FONT = {
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    I: ['111', '010', '010', '010', '010', '010', '111'],
  };
  {
    const PX = 3, word = 'LOFI';
    const widths = [...word].map((ch) => FONT[ch][0].length);
    const total = widths.reduce((a, w) => a + w, 0) + word.length - 1;
    let col = -Math.floor((total * PX) / 2);
    const zl = FRONT - MC(9.6), LIFT = MC(1.2);
    // a rock plinth lifts them clear of the ledge and of the professor's screen below
    for (let x = col - 3; x < col + total * PX + 3; x++) for (let z = zl - 2; z < zl + 4; z++) {
      const g0 = cliffHeight(x, z), g1 = cliffHeight(x, zl) + LIFT;
      for (let y = g0; y < g1; y++) if (!cliff.has(x, y, z)) cliff.set(x, y, z, y >= g1 - 2 ? C.snow : rand3(x, y, z, 3) > 0.7 ? C.rockLight : C.rock);
    }
    for (const ch of word) {
      const rows = FONT[ch];
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < rows[r].length; c++) {
          if (rows[r][c] !== '1') continue;
          for (let dx = 0; dx < PX; dx++) {
            const x = col + c * PX + dx;
            const base = cliffHeight(x, zl) + LIFT;
            for (let dy = 0; dy < PX; dy++) {
              const y = base + (6 - r) * PX + dy;
              for (let dz = 0; dz < 2; dz++) cliff.set(x, y, zl + dz, C.lofi);
            }
          }
        }
      col += (rows[0].length + 1) * PX;
    }
    for (const [x, y, z] of [...cliff.entries()]) {
      if (cliff.get(x, y, z) !== C.lofi) continue;
      if (!cliff.has(x, y + 1, z)) cliff.set(x, y, z, C.snow);
      else if (!cliff.has(x - 1, y, z) || !cliff.has(x + 1, y, z) || !cliff.has(x, y - 1, z)) cliff.set(x, y, z, C.lofiEdge);
    }
  }

  // frozen waterfalls cascading down every terrace face at a few spots
  for (const [cx, hw] of [[MC(-10.5), 4], [MC(11), 4]])
    for (let x = cx - hw - 2; x <= cx + hw + 2; x++) {
      const w = hw + Math.round(1.5 * Math.sin(x * 0.9));
      if (Math.abs(x - cx) > w) continue;
      for (let z = BACK; z < frontAt(x) + 1; z++) {
        const hi = cliffHeight(x, z), lo = cliffHeight(x, z + 1);
        if (hi <= lo) continue;
        for (let y = lo; y < hi + 1; y++) {
          if (cliff.has(x, y, z + 1)) continue;
          ice.set(x, y, z + 1, (y + x) % 5 === 0 || rand3(x, y, z, 23) > 0.8 ? C.iceFall2 : C.iceFall);
        }
        // a frozen pool where it lands
        for (let dz = 2; dz < 5 - Math.abs(x - cx) / 3; dz++) if (!cliff.has(x, lo, z + dz)) ice.set(x, lo, z + dz, C.iceFall2);
      }
    }

  // icicles hanging from the cave arch
  for (const [x, y, z] of [...cliff.entries()]) {
    if (z < FRONT - 2 || !inCave(x, y - 1, z) || cliff.has(x, y - 1, z)) continue;
    if (rand3(x, y, z, 10) < 0.45) continue;
    const len = 1 + Math.floor(rand3(x, y, z, 11) * 3);
    for (let k = 1; k <= len; k++) ice.set(x, y - k, z, C.ice);
  }

  // -------------------------------------------------------------- tree
  // stacked cone tiers with snow resting on them, ornaments, a spiral of
  // fairy lights and a star on top
  const [px, pz] = TREE.map(M);
  const h = 58;
  const trunkH = Math.round(h * 0.16);
  for (let x = px - 1; x <= px + 1; x++) for (let z = pz - 1; z <= pz + 1; z++) for (let y = 0; y < trunkH + 2; y++) solid.set(x, y, z, C.trunk);
  const tiers = 6, crown = h - trunkH;
  for (let t = 0; t < tiers; t++) {
    const ty = trunkH + Math.round((t * crown) / (tiers + 0.6));
    const th = Math.round((crown / tiers) * 1.5);
    const base = h * 0.36 * (1 - t / (tiers + 0.8));
    for (let y = ty; y < ty + th; y++) {
      const r = base * (1 - (y - ty) / th);
      for (let x = Math.floor(px - r); x <= px + r; x++)
        for (let z = Math.floor(pz - r); z <= pz + r; z++) {
          const d = Math.hypot(x - px, z - pz);
          if (d > r + 0.3 * noise3(x * 0.5, y * 0.5, z * 0.5, 12)) continue;
          solid.set(x, y, z, d > r - 1.2 && (y - ty) % 3 === 0 ? C.xmas2 : C.xmas);
        }
    }
  }
  const R0 = Math.ceil(h * 0.4);
  const isNeedle = (c) => c === C.xmas || c === C.xmas2;
  for (let x = px - R0; x <= px + R0; x++)
    for (let z = pz - R0; z <= pz + R0; z++)
      for (let y = trunkH; y < h + 2; y++) {
        const c = solid.get(x, y, z);
        if (!isNeedle(c)) continue;
        if (!solid.has(x, y + 1, z) && rand3(x, y, z, 14) > 0.55) {
          solid.set(x, y + 1, z, C.snow);
          continue;
        }
        const exposed = !solid.has(x + 1, y, z) || !solid.has(x - 1, y, z) || !solid.has(x, y, z + 1) || !solid.has(x, y, z - 1);
        if (!exposed || y < trunkH + 6) continue;
        const a = Math.atan2(z - pz, x - px);
        const spiral = ((a / (2 * Math.PI) + y / 12) % 1 + 1) % 1;
        if (spiral < 0.06) {
          lights.set(x, y, z, FAIRY[(x * 7 + y * 3 + z * 5 + 1000) % FAIRY.length]);
          solid.delete(x, y, z);
        } else if (rand3(x, y, z, 15) > 0.965) {
          solid.set(x, y, z, [C.red, C.gold, C.blue, C.silver][Math.floor(rand3(x, y, z, 16) * 4)]);
        }
      }
  // -------------------------------------------------------------- well
  // Lofi Foundation's Well of Light: stone ring, glowing water, a little
  // gabled roof with snow on it and a bucket on the rim
  {
    const [wx, wz] = WELL.map(M);
    for (let x = -10; x <= 10; x++)
      for (let z = -10; z <= 10; z++) {
        const r = Math.hypot(x, z);
        if (r <= 9.5 && r > 6.5) for (let y = 0; y < 8; y++) solid.set(wx + x, y, wz + z, rand3(x >> 1, y >> 1, z >> 1, 21) > 0.5 ? C.stone : C.stone2);
        if (r <= 6.5) {
          for (let y = 0; y < 5; y++) solid.set(wx + x, y, wz + z, C.stone2);
          lights.set(wx + x, 5, wz + z, [150, 225, 255]);
        }
        if (r <= 9.5 && r > 6.5 && !solid.has(wx + x, 8, wz + z)) solid.set(wx + x, 8, wz + z, C.snow);
      }
    for (const sx of [-8, 8]) for (let y = 8; y < 24; y++) for (const dz of [0, 1]) for (const dx of [0, 1]) solid.set(wx + sx + dx - (sx > 0 ? 1 : 0), y, wz + dz, C.wood);
    for (let y = 24; y < 33; y++) {
      const half = 33 - y; // gable: wider at the bottom
      for (let z = -half; z <= half; z++)
        for (let x = -11; x <= 11; x++) {
          const edge = Math.abs(z) >= half - 1;
          if (!edge && y < 32) continue;
          solid.set(wx + x, y, wz + z, rand3(x, y, z, 22) > 0.35 && y > 26 ? C.snow : C.roof);
        }
    }
    for (let x = -7; x <= 7; x++) solid.set(wx + x, 21, wz, C.wood); // windlass
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) solid.set(wx + 10 + x, 8 + y, wz - 1 + z, C.wood); // bucket
  }

  const starY = h + 4;
  for (let x = -6; x <= 6; x++)
    for (let y = -6; y <= 6; y++) {
      const a = Math.atan2(y, x) + Math.PI / 2;
      if (Math.hypot(x, y) <= 2.4 + 3.6 * Math.cos((5 * a) / 2) ** 2)
        for (let z = -1; z <= 1; z++) lights.set(px + x, starY + y, pz + z, L.gold);
    }

  // Faces nobody sees: the cliff's undersides (except the cave ceiling), its
  // back and outer ends, and the bottom of anything standing on the ground.
  const cliffHidden = (x, y, z, n) =>
    (n[1] === -1 && (y === 0 || !inCave(x, y - 1, z))) ||
    (n[2] === -1 && z === BACK) ||
    (n[0] === -1 && x === -X_HALF) ||
    (n[0] === 1 && x === X_HALF - 1);
  const treeHidden = (x, y, z, n) => n[1] === -1 && y === 0;

  const V = HABITAT_VOXEL;
  return {
    cliff, ice, solid, lights, hills, cliffHidden, treeHidden,
    anchors: {
      tree: [TREE[0], (starY + 0.5) * V, TREE[1]],
      cave: [CAVE.x, 0.7, CLIFF_Z - CAVE.depth + 2],
    },
  };
}
