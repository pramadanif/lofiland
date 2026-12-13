// GIFT CATCH (Christmas Market): presents rain down inside a glowing ring
// and Lofi runs about catching them. A shadow under each one shows where it
// will land. Gifts +1, golden stars +5, lumps of coal -3; catching in a row
// builds a combo multiplier, letting one drop breaks it.
import { instancedFrom, groundRing } from '../util.js';

const GIFTS = ['gift_red_gold', 'gift_blue_dots', 'gift_green_stripes'];
const N = 18;

export function createCatch(ctx) {
  const { THREE, scene, world, player, sources } = ctx;
  const { center: [cx, cz], r: R } = world.games.catch;
  const gifts = GIFTS.filter((m) => sources[m]).map((m) => instancedFrom(THREE, scene, sources[m], N));
  const star = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false }), N);
  const coal = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.28, 0.3), new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.9, flatShading: true }), N);
  const shadow = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b2336, transparent: true, opacity: 0.35, depthWrite: false }), N);
  for (const m of [star, coal, shadow]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  const arena = groundRing(THREE, R, 0xffd25a, 0.22);
  arena.position.set(cx, 0.05, cz);
  arena.visible = false;
  scene.add(arena);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const items = Array.from({ length: N }, (_, i) => ({ i, on: false }));
  let nextSpawn = 0, elapsed = 0;

  const clear = () => {
    for (const it of items) it.on = false;
    for (let i = 0; i < N; i++) { gifts.forEach((g) => g.hide(i)); star.setMatrixAt(i, zero); coal.setMatrixAt(i, zero); shadow.setMatrixAt(i, zero); }
    gifts.forEach((g) => g.flush());
    for (const m of [star, coal, shadow]) m.instanceMatrix.needsUpdate = true;
  };
  clear();

  return {
    id: 'catch', name: 'GIFT CATCH', duration: 40, lockMove: false,
    hint: 'Run under the falling presents! ⭐ = 5, avoid the coal',
    reward: (score) => Math.max(1, score),
    begin(api) {
      player.pos.set(cx, 0, cz);
      api.clamp({ center: [cx, cz], r: R - 0.3 });
      arena.visible = true;
      elapsed = 0;
      nextSpawn = 0;
    },
    tick(t, dt, api) {
      elapsed += dt;
      const progress = Math.min(1, elapsed / 40);
      if (api.playing && elapsed > nextSpawn) {
        nextSpawn = elapsed + 0.62 - progress * 0.34;
        const it = items.find((x) => !x.on);
        if (it) {
          const r = Math.sqrt(Math.random()) * (R - 0.5), a = Math.random() * Math.PI * 2, roll = Math.random();
          Object.assign(it, { on: true, x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: 10, vy: -1.5 - progress * 2.5,
            kind: roll < 0.12 ? 'star' : roll < 0.28 ? 'coal' : 'gift', g: Math.floor(Math.random() * gifts.length), spin: Math.random() * 6 });
        }
      }
      for (const it of items) {
        if (!it.on) continue;
        it.vy -= 6 * dt;
        it.y += it.vy * dt;
        const d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z);
        if (it.y < 2 && it.y > 0.3 && d < 1.05) {
          it.on = false;
          if (it.kind === 'coal') api.bad(3, [it.x, 1.8, it.z]);
          else api.add(it.kind === 'star' ? 5 : 1, [it.x, 2, it.z]);
        } else if (it.y <= 0.05) {
          it.on = false;
          if (it.kind !== 'coal') api.drop([it.x, 0.6, it.z]);
        }
      }
      // draw
      for (const it of items) {
        gifts.forEach((g, k) => (it.on && it.kind === 'gift' && it.g === k ? g.set(it.i, M.compose(P.set(it.x, it.y, it.z), Q.setFromEuler(E.set(0, t * 2 + it.spin, 0)), S.set(1.5, 1.5, 1.5))) : g.hide(it.i)));
        star.setMatrixAt(it.i, it.on && it.kind === 'star' ? M.compose(P.set(it.x, it.y, it.z), Q.setFromEuler(E.set(0, t * 4, 0)), S.set(1, 1.3, 1)) : zero);
        coal.setMatrixAt(it.i, it.on && it.kind === 'coal' ? M.compose(P.set(it.x, it.y, it.z), Q.setFromEuler(E.set(t * 3, t * 2, 0)), S.set(1, 1, 1)) : zero);
        // the shadow grows darker and smaller as the present comes down
        const k = it.on ? 0.5 + 0.7 * Math.min(1, 1 - it.y / 10) : 0;
        shadow.setMatrixAt(it.i, it.on ? M.compose(P.set(it.x, 0.03, it.z), Q.identity(), S.set(k, 1, k)) : zero);
      }
      gifts.forEach((g) => g.flush());
      for (const m of [star, coal, shadow]) m.instanceMatrix.needsUpdate = true;
    },
    finish() {
      arena.visible = false;
      clear();
    },
  };
}
