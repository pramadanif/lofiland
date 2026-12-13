// AVALANCHE RIDE: board the coaster at the station and ride a full lap in
// first person: the camera sits in the second car, the field of view
// widens with speed and the view shakes a little on the fast bits.
const KMH = 3.6;

export function createRide(ctx) {
  const { THREE, festival, lofi, player, world } = ctx;
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  const seat = new THREE.Vector3(0, 1.3, -0.1);
  let phase = 'board', left = false, fov0 = 42, top = 0;

  return {
    id: 'coaster', name: 'AVALANCHE RIDE', duration: null, lockMove: true, countdown: false,
    hint: 'Hold on tight!',
    reward: () => 15,
    resultText: () => `Top speed ${Math.round(top * KMH)} km/h`,
    begin(api) {
      phase = 'board';
      left = false;
      top = 0;
      fov0 = ctx.camera.fov;
      api.camera((cam) => {
        const c = festival.coaster();
        if (phase === 'board') {
          // waiting by the platform (from the path side) for the train to pull in
          const mid = (world.station.x0 + world.station.x1) / 2;
          cam.position.set(mid + 3, 3.4, world.station.z - 5.2);
          cam.lookAt(mid - 1, 0.8, world.station.z + 0.6);
          return;
        }
        c.cars[1].decompose(P, Q, S);
        cam.position.copy(seat).applyQuaternion(Q).add(P);
        cam.quaternion.copy(Q).multiply(turn);
        const shake = Math.max(0, c.v - 8) * 0.004;
        cam.position.x += (Math.random() - 0.5) * shake;
        cam.position.y += (Math.random() - 0.5) * shake;
        cam.fov = Math.min(78, fov0 + 8 + c.v * 1.7);
        cam.updateProjectionMatrix();
      });
    },
    tick(t, dt, api) {
      const c = festival.coaster();
      if (phase === 'board') {
        api.status('Waiting for the train…');
        if (c.inStation && c.cars[1]) { phase = 'ride'; lofi.visible = false; }
        return;
      }
      top = Math.max(top, c.v);
      api.status(`${Math.round(c.v * KMH)} km/h`);
      if (!c.inStation) left = true;
      else if (left) return 'done';
    },
    finish() {
      lofi.visible = true;
      ctx.camera.fov = fov0;
      ctx.camera.updateProjectionMatrix();
      const [x, z] = world.games.coaster.pos;
      player.pos.set(x, 0, z - 0.8);
      player.yaw = 0;
    },
  };
}
