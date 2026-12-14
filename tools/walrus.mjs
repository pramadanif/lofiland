// The Walrus: Lofi's fishing buddy from the Mystic Games art, as a voxel
// model. A big round cyan walrus sitting down, in a black beanie and wide
// purple shades, two long white tusks over a puffy whiskered muzzle, and a
// white striped tee. Units are 2.5 cm (as Lofi's); +y is up, +z is the way
// he faces; seated he is about 1.7 m to the top of the beanie.
import { VoxelGrid, noise3, rand3 } from './voxel.mjs';

export const WALRUS = {
  skin: [78, 207, 230],
  skinShade: [58, 180, 214],
  muzzle: [150, 236, 244],
  whisker: [32, 120, 156],
  nose: [28, 52, 70],
  tusk: [250, 248, 238],
  tuskShade: [222, 216, 200],
  beanie: [34, 34, 44],
  beanieRib: [52, 52, 66],
  frame: [176, 92, 224],
  frameHi: [255, 120, 214],
  lens: [24, 24, 40],
  glint: [236, 240, 255],
  shirt: [244, 246, 250],
  stripe: [196, 204, 218],
};

const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function ellipsoid(p, c, r) {
  const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
  const k = len3(dx / r[0], dy / r[1], dz / r[2]);
  if (k === 0) return -Math.min(...r);
  return len3(dx, dy, dz) * (1 - 1 / k);
}
function superEllipsoid(p, c, r, e) {
  const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
  const k = (Math.abs(dx / r[0]) ** e + Math.abs(dy / r[1]) ** e + Math.abs(dz / r[2]) ** e) ** (1 / e);
  if (k === 0) return -Math.min(...r);
  return len3(dx, dy, dz) * (1 - 1 / k);
}
function capsule(p, a, b, ra, rb) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
  return len3(a[0] + ab[0] * t - p[0], a[1] + ab[1] * t - p[1], a[2] + ab[2] * t - p[2]) - (ra + (rb - ra) * t);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const WHISKERS = [-12, -7.5, -3, 3, 7.5, 12].flatMap((dx) => [[dx, 42.5], [dx * 0.95, 38.5]]);

// the parts, as signed distances
const body = (p) => superEllipsoid(p, [0, 21, 0], [23, 22, 19], 2.4);
const head = (p) => ellipsoid(p, [0, 49, 3], [17.5, 15, 15]);
const muzzle = (p) => Math.min(ellipsoid(p, [-7.5, 41, 13.5], [9.5, 8, 7.5]), ellipsoid(p, [7.5, 41, 13.5], [9.5, 8, 7.5]));
const tusks = (p) => Math.min(capsule(p, [-5, 38, 18], [-7.5, 15, 21], 2.3, 1.2), capsule(p, [5, 38, 18], [7.5, 15, 21], 2.3, 1.2));
const nose = (p) => ellipsoid(p, [0, 47.5, 16.8], [3.8, 2.2, 2.4]);
const shades = (p) => superEllipsoid(p, [0, 52.5, 14.2], [16.5, 3.6, 3.2], 6);
const arms = (p) => Math.min(capsule(p, [-19, 33, 2], [-13, 21, 16], 6.2, 5), capsule(p, [19, 33, 2], [13, 21, 16], 6.2, 5));
const hands = (p) => Math.min(ellipsoid(p, [-11.5, 20, 18.5], [6, 5, 5.5]), ellipsoid(p, [11.5, 20, 18.5], [6, 5, 5.5]));
const flippers = (p) => Math.min(ellipsoid(p, [-12, 2.5, 15], [8, 2.8, 7.5]), ellipsoid(p, [12, 2.5, 15], [8, 2.8, 7.5]));

export function buildWalrus(S = 1) {
  const g = new VoxelGrid();
  const C = WALRUS;
  for (let x = Math.floor(-30 * S); x < Math.ceil(30 * S); x++)
    for (let y = 0; y < Math.ceil(72 * S); y++)
      for (let z = Math.floor(-24 * S); z < Math.ceil(26 * S); z++) {
        const p = [(x + 0.5) / S, (y + 0.5) / S, (z + 0.5) / S];
        const [px, py, pz] = p;
        const r = rand3(x, y, z, 5);

        // the shades: dark lenses in a purple frame, a glint on each lens
        if (shades(p) < 0) {
          const edge = shades(p) > -1.1 / S || Math.abs(px) < 1.6 || Math.abs(py - 52.5) > 2.6;
          const glint = !edge && (Math.abs(px + 9) < 1.2 || Math.abs(px - 6) < 1.2) && py > 53;
          g.set(x, y, z, glint ? C.glint : edge ? (py > 54.5 ? C.frameHi : C.frame) : C.lens);
          continue;
        }
        if (tusks(p) < 0) { g.set(x, y, z, pz < 18.6 ? C.tuskShade : C.tusk); continue; }
        if (nose(p) < 0) { g.set(x, y, z, C.nose); continue; }

        // the beanie: everything of the head above the band, a little puffed out
        const hd = head(p);
        if (py > 56 && hd < 1.4) {
          const band = py < 59.5;
          const rib = Math.floor((Math.atan2(px, pz) + Math.PI) * 9) % 2;
          g.set(x, y, z, band ? (rib ? C.beanieRib : C.beanie) : (rib && r > 0.7 ? C.beanieRib : C.beanie));
          continue;
        }
        if (muzzle(p) < 0) {
          // two rows of whisker dots on the front of each cheek
          const dot = pz > 15 && WHISKERS.some(([dx, dy]) => Math.hypot(px - dx, py - dy) < 0.8);
          g.set(x, y, z, dot ? C.whisker : C.muzzle);
          continue;
        }
        if (hands(p) < 0) {
          // three grooves make the fingers
          const groove = pz > 20 && Math.abs(((py - 17) % 3.2 + 3.2) % 3.2 - 1.6) < 0.45;
          g.set(x, y, z, groove ? C.skinShade : C.skin);
          continue;
        }
        if (arms(p) < 0) { g.set(x, y, z, py > 27 ? C.shirt : C.skin); continue; } // short sleeves
        if (flippers(p) < 0) { g.set(x, y, z, C.skinShade); continue; }

        const d = smin(body(p), hd, 7);
        if (d < 0) {
          // a white tee over the chest and belly, two grey stripes across it
          const tee = py > 8 && py < 37 && !(py > 33 && Math.abs(px) < 7 && pz > 8); // a round neckline
          if (tee) {
            const stripe = (py > 22 && py < 24.5) || (py > 28 && py < 30.5);
            g.set(x, y, z, stripe ? C.stripe : C.shirt);
          } else {
            const shade = noise3(px * 0.12, py * 0.12, pz * 0.12, 6) > 0.35;
            g.set(x, y, z, shade ? C.skinShade : C.skin);
          }
        }
      }
  return g;
}
