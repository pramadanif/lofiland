// The Glow Wheel: the voxel Ferris wheel from tools/wheel.mjs. The wheel and
// its lights turn slowly about the axle; sixteen pastel cabins (one shared
// mesh, instanced) ride on the rim and stay upright, swaying a little.
// cabin(k) tells the Glow Wheel ride where cabin k is in the world.
const R = 6.75, AXLE = 10.05, CABINS = 16; // match tools/wheel.mjs (voxel centres)
export const WHEEL_SPEED = (Math.PI * 2) / 46; // one turn every 46 s

const PASTEL = ['#ffb3c7', '#ffe08a', '#b6f0c8', '#a8d8ff', '#d9c2ff', '#ffc9a3', '#ffffff', '#ff9aa8'];

export function createWheel(ctx) {
  const { THREE, scene, world } = ctx;
  const { pos: [x, z], rot } = world.wheel;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rot;
  scene.add(group);
  const hub = new THREE.Group(); // turns
  hub.position.y = AXLE;
  group.add(hub);
  let cabins = null, cabinLocal = null, angle = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);

  ctx.loadGLB('wheel.glb').then((gltf) => {
    gltf.scene.updateMatrixWorld(true);
    // each top-level node carries the voxel scale; keep it with the node
    for (const node of [...gltf.scene.children]) {
      node.traverse((o) => { if (o.isMesh) { o.castShadow = !node.name.startsWith('WheelLights'); o.receiveShadow = true; } });
      if (node.name.startsWith('Gondola')) {
        // one cabin mesh shared by all sixteen; its node scale goes into every
        // instance matrix (the positions are quantised ints, so it can't be baked in)
        const src = node.isMesh ? node : node.getObjectByProperty('isMesh', true);
        cabinLocal = src.matrixWorld.clone();
        cabins = new THREE.InstancedMesh(src.geometry, src.material, CABINS);
        cabins.castShadow = true;
        cabins.frustumCulled = false;
        const c = new THREE.Color();
        for (let k = 0; k < CABINS; k++) cabins.setColorAt(k, c.set(PASTEL[k % PASTEL.length]));
        hub.add(cabins);
      } else if (node.name.startsWith('Frame')) group.add(node); // stands on the ground
      else hub.add(node); // the wheel and its lights are built round the axle
    }
  });

  return {
    // world position of cabin k's pivot (the cabin hangs below it)
    cabin(k, out = new THREE.Vector3()) {
      const a = (k / CABINS) * Math.PI * 2 + angle;
      return group.localToWorld(out.set(Math.cos(a) * R, AXLE + Math.sin(a) * R, 0));
    },
    get angle() { return angle; },
    update(t, dt) {
      angle -= WHEEL_SPEED * dt;
      hub.rotation.z = angle;
      if (!cabins) return;
      for (let k = 0; k < CABINS; k++) {
        const a = (k / CABINS) * Math.PI * 2;
        // place in the hub's frame, then cancel the hub's turn so the cabin hangs straight down
        P.set(Math.cos(a) * R, Math.sin(a) * R, 0);
        Q.setFromEuler(E.set(0, 0, -angle + Math.sin(t * 1.3 + k) * 0.05));
        cabins.setMatrixAt(k, M.compose(P, Q, S).multiply(cabinLocal));
      }
      cabins.instanceMatrix.needsUpdate = true;
    },
  };
}
