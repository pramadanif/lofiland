// ❄ Snowflake pickups: trails along every path (world.flakes), spinning and
// bobbing, pulled towards Lofi when he gets close. Picking them up in quick
// succession climbs the scale; a taken flake grows back after a while, so
// the paths are never bare.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chime, goldChime } from './audio.js';

const RESPAWN = 35; // seconds
const REACH = 0.95, MAGNET = 2.6;

// a flat voxel snowflake about 1 m across: six arms with little twigs
function flakeGeometry(THREE) {
  const parts = [];
  const cube = (x, y, s = 0.13) => parts.push(new THREE.BoxGeometry(s, s, 0.09).translate(x, y, 0));
  cube(0, 0, 0.2);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (const r of [0.15, 0.27, 0.39]) cube(c * r, s * r);
    for (const sd of [-1, 1]) {
      const b = a + sd * 0.75;
      cube(c * 0.3 + Math.cos(b) * 0.1, s * 0.3 + Math.sin(b) * 0.1, 0.09);
    }
  }
  return mergeGeometries(parts);
}

export function createPickups(ctx, economy) {
  const { THREE, scene, world, player } = ctx;
  const flakes = world.flakes.map(([x, z, gold], i) => ({ x, z, gold: !!gold, taken: -1e9, i }));
  const geo = flakeGeometry(THREE);
  const kinds = [false, true].map((gold) => {
    const list = flakes.filter((f) => f.gold === gold);
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: gold ? 0xffd25a : 0xc8f1ff, toneMapped: false }), Math.max(1, list.length));
    mesh.frustumCulled = false;
    scene.add(mesh);
    list.forEach((f, k) => (f.slot = k));
    return { mesh, list };
  });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  let chain = 0, lastPick = -9, total = 0;

  return {
    get collected() { return total; },
    update(t, active) {
      const px = player.pos.x, pz = player.pos.z;
      for (const { mesh, list } of kinds) {
        for (const f of list) {
          const since = t - f.taken;
          let x = f.x, z = f.z, k = 1, lift = 0;
          if (since < RESPAWN) {
            // just taken: shoot up and shrink away; then gone until it grows back
            k = since < 0.35 ? 1 - since / 0.35 : 0;
            lift = since * 3;
          } else if (since < RESPAWN + 0.6) k = (since - RESPAWN) / 0.6;
          else if (active) {
            const d = Math.hypot(px - x, pz - z);
            if (d < MAGNET) {
              const pull = ((MAGNET - d) / MAGNET) ** 2 * 0.85;
              x += (px - x) * pull;
              z += (pz - z) * pull;
            }
            if (Math.hypot(px - x, pz - z) < REACH && player.y < 1.6) {
              f.taken = t;
              chain = t - lastPick < 1.4 ? chain + 1 : 0;
              lastPick = t;
              total++;
              if (f.gold) goldChime();
              else chime(chain);
              economy.earn(f.gold ? 5 : 1, [f.x, 1.5, f.z]);
            }
          }
          const s = (f.gold ? 0.52 : 0.4) * k;
          P.set(x, 0.85 + Math.sin(t * 2.2 + f.i) * 0.12 + lift, z);
          mesh.setMatrixAt(f.slot, M.compose(P, Q.setFromEuler(E.set(0, t * 2.4 + f.i, 0)), S.set(s, s, s)));
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
