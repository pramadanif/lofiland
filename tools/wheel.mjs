// The Glow Wheel: a Christmas Ferris wheel in 0.1 m voxels, the same grain
// as the ZaddyFi props. Built in three parts so the viewer can turn the wheel
// while the cabins stay upright:
//   frame    two A-frame towers and the boarding platform (origin: ground,
//            under the axle)
//   wheel    candy-cane rims, gold inner rings, spokes and the hub, centred
//            on the axle; the wheel turns in the x-y plane
//   gondola  one cabin, origin at the pivot it hangs from (instanced x16)
//   lights   bulbs along the rims and spokes (unlit, for bloom), also
//            centred on the axle so they turn with the wheel
import { VoxelGrid, rand3 } from './voxel.mjs';

export const WHEEL_VOXEL = 0.1;
export const WHEEL_R = 68; // rim radius, voxels
export const WHEEL_AXLE = 100; // axle height, voxels: the lowest cabin clears the deck
export const WHEEL_CABINS = 16;
const RIM_Z = 6; // the two rims sit at z = +/-6..7

const C = {
  red: [214, 40, 54], white: [244, 246, 250], gold: [236, 182, 60], gold2: [204, 150, 44],
  steel: [120, 132, 152], steel2: [96, 108, 128], deck: [196, 204, 216], deck2: [176, 184, 198],
  wood: [150, 104, 64], frost: [222, 236, 248], glass: [150, 210, 240], trim: [70, 78, 96],
};
const BULBS = [[255, 80, 80], [255, 222, 90], [110, 255, 140], [110, 170, 255], [255, 140, 220], [255, 255, 235]];

// a thick line of voxels from a to b (in the x-y plane at depth z)
function bar(grid, [ax, ay], [bx, by], z0, z1, w, color) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay));
  for (let i = 0; i <= n; i++) {
    const x = Math.round(ax + ((bx - ax) * i) / n), y = Math.round(ay + ((by - ay) * i) / n);
    for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < w; dy++) for (let z = z0; z <= z1; z++) grid.set(x + dx - (w >> 1), y + dy - (w >> 1), z, typeof color === 'function' ? color(i, z) : color);
  }
}

export function buildWheel() {
  const wheel = new VoxelGrid(), lights = new VoxelGrid(), frame = new VoxelGrid(), gondola = new VoxelGrid();
  const R = WHEEL_R;

  // ------------------------------------------------ the wheel
  for (let x = -R - 2; x <= R + 2; x++)
    for (let y = -R - 2; y <= R + 2; y++) {
      const r = Math.hypot(x, y), a = Math.atan2(y, x);
      const stripe = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 48) % 2 ? C.red : C.white;
      for (const sz of [-1, 1]) {
        // outer rim: red and white like a candy cane
        if (r >= R - 2.5 && r <= R + 0.5) for (let k = 0; k < 2; k++) wheel.set(x, y, sz * (RIM_Z + k), stripe);
        // inner ring in gold
        if (r >= 43 && r <= 45) for (let k = 0; k < 2; k++) wheel.set(x, y, sz * (RIM_Z + k), C.gold);
        // bulbs on the outer edge of each rim
        if (r > R + 0.5 && r <= R + 1.6 && Math.round(((a + Math.PI) / (2 * Math.PI)) * 120) % 2 === 0)
          lights.set(x, y, sz * (RIM_Z + 1), BULBS[Math.round(((a + Math.PI) / (2 * Math.PI)) * 60) % BULBS.length]);
      }
      // the hub, a gold drum across both rims
      if (r <= 6) for (let z = -9; z <= 9; z++) wheel.set(x, y, z, r > 4.5 ? C.gold2 : C.gold);
    }
  // spokes: 16 a side, white with a light every few voxels
  for (let k = 0; k < WHEEL_CABINS; k++) {
    const a = (k / WHEEL_CABINS) * Math.PI * 2 + Math.PI / WHEEL_CABINS;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (const sz of [-1, 1]) {
      bar(wheel, [ca * 6, sa * 6], [ca * (R - 2), sa * (R - 2)], sz * RIM_Z, sz * RIM_Z, 2, C.white);
      for (let t = 12; t < R - 4; t += 7) lights.set(Math.round(ca * t), Math.round(sa * t), sz * (RIM_Z + 1), BULBS[(k + t) % BULBS.length]);
    }
  }
  // cross bars the cabins hang from, at the spoke-free angles
  for (let k = 0; k < WHEEL_CABINS; k++) {
    const a = (k / WHEEL_CABINS) * Math.PI * 2, x = Math.round(Math.cos(a) * (R - 1)), y = Math.round(Math.sin(a) * (R - 1));
    for (let z = -RIM_Z - 1; z <= RIM_Z + 1; z++) for (let d = 0; d < 2; d++) wheel.set(x + d, y, z, C.steel);
  }

  // ------------------------------------------------ the frame
  // two A-frame towers outside the rims, with braces, on a snowy platform
  const A = WHEEL_AXLE, SPREAD = 40;
  for (const sz of [-1, 1]) {
    const z0 = sz * 11, z1 = sz * 13;
    const zz = [Math.min(z0, z1), Math.max(z0, z1)];
    for (const sx of [-1, 1]) bar(frame, [sx * SPREAD, 3], [0, A], zz[0], zz[1], 3, (i) => (Math.floor(i / 6) % 2 ? C.steel : C.steel2));
    bar(frame, [-SPREAD * 0.62, 34], [SPREAD * 0.62, 34], zz[0], zz[1], 2, C.steel2);
    bar(frame, [-SPREAD * 0.62, 34], [0, A - 8], zz[0], zz[1], 2, C.steel2);
    bar(frame, [SPREAD * 0.62, 34], [0, A - 8], zz[0], zz[1], 2, C.steel2);
  }
  for (let z = -14; z <= 14; z++) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (dx * dx + dy * dy <= 5) frame.set(dx, A + dy, z, C.gold2); // axle
  // platform: a deck with a red skirt and snow along the edge, steps at the front
  for (let x = -46; x <= 46; x++)
    for (let z = -18; z <= 18; z++) {
      const edge = Math.abs(x) > 44 || Math.abs(z) > 16;
      for (let y = 0; y < 3; y++) frame.set(x, y, z, edge ? (y === 2 ? C.frost : C.red) : (x + z) % 4 ? C.deck : C.deck2);
    }
  for (let s = 0; s < 3; s++) for (let x = -10; x <= 10; x++) for (let y = 0; y < 3 - s; y++) frame.set(x, y, 19 + s * 2, C.wood), frame.set(x, y, 20 + s * 2, C.wood);
  // a ticket booth on the platform
  for (let x = 26; x <= 40; x++)
    for (let z = 4; z <= 16; z++)
      for (let y = 3; y < 30; y++) {
        const wall = x === 26 || x === 40 || z === 4 || z === 16;
        if (!wall && y < 29) continue;
        const window = z === 16 && y > 12 && y < 22 && x > 29 && x < 37;
        frame.set(x, y, z, y >= 27 ? (rand3(x, y, z, 5) > 0.4 ? C.frost : C.red) : window ? C.glass : y < 6 ? C.red : C.white);
      }

  // ------------------------------------------------ one cabin
  // hangs below its pivot: two rods, then a rounded cabin with windows
  for (const sx of [-5, 5]) for (let y = -10; y <= 0; y++) gondola.set(sx, y, 0, C.trim);
  for (let x = -5; x <= 5; x++) gondola.set(x, 0, 0, C.trim);
  for (let x = -8; x <= 8; x++)
    for (let y = -26; y <= -10; y++)
      for (let z = -5; z <= 5; z++) {
        const ex = Math.abs(x) === 8, ez = Math.abs(z) === 5, top = y === -10, floor = y === -26;
        if (!(ex || ez || top || floor)) continue;
        if ((ex && ez) && (y === -10 || y === -26)) continue; // rounded corners
        const window = y > -21 && y < -13 && ((ez && Math.abs(x) < 6) || (ex && Math.abs(z) < 3));
        gondola.set(x, y, z, window ? C.glass : top || y > -13 ? C.white : y < -22 ? C.trim : C.frost);
      }
  for (let x = -6; x <= 6; x++) for (let z = -3; z <= 3; z++) gondola.set(x, -9, z, C.white); // roof cap
  return { wheel, lights, frame, gondola };
}
