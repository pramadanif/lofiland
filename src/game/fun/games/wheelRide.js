// GLOW WHEEL RIDE: hop into the cabin nearest the ground and ride one full
// turn, looking out over the whole Den: the loop, the lands, the ice
// mountain. A calm counterpoint to the coaster, and the best view of the
// parade if it's on.
const BOTTOM = -Math.PI / 2;

export function createWheelRide(ctx, wheel) {
  const { THREE, player, lofi, world } = ctx;
  const P = new THREE.Vector3(), L = new THREE.Vector3();
  let cabin = 0, turned = 0, last = 0;

  return {
    id: 'wheel', name: 'GLOW WHEEL', duration: null, lockMove: true, countdown: false,
    hint: 'Sit back and enjoy the view ✦',
    reward: () => 8,
    resultText: () => 'What a view of Lofiland!',
    begin(api) {
      // the cabin closest to the bottom right now
      let best = Infinity;
      for (let k = 0; k < 16; k++) {
        const a = ((((k / 16) * Math.PI * 2 + wheel.angle - BOTTOM) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
        if (Math.abs(a) < best) { best = Math.abs(a); cabin = k; }
      }
      turned = 0;
      last = wheel.angle;
      lofi.visible = false;
      api.camera((cam) => {
        wheel.cabin(cabin, P);
        // just outside the cabin's front (it hangs 0–2.6 m below the pivot and is ±0.6 m deep), so its walls don't fill the view
        cam.position.set(P.x, P.y - 1.3, P.z - 0.95);
        // look out north over the Den, a little down
        L.set(P.x - 4, P.y - 4.5, P.z - 14);
        cam.lookAt(L);
      });
    },
    tick(t, dt, api) {
      turned += Math.abs(wheel.angle - last);
      last = wheel.angle;
      const pct = Math.min(100, Math.round((turned / (Math.PI * 2)) * 100));
      api.status(`${pct}% of the way round`);
      if (turned >= Math.PI * 2) return 'done';
    },
    finish() {
      lofi.visible = true;
      const [x, z] = world.games.wheel.pos;
      player.pos.set(x, 0, z - 0.6);
      player.yaw = Math.PI;
    },
  };
}
