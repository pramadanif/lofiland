// DEVIL'S DROP: board the coaster at the station and ride a full lap in
// first person: the camera sits in the front car (its rider steps off for
// you), the field of view widens with speed and the view shakes a little on
// the fast bits. While the train comes round, a wide shot shows the whole
// ride; over the crest the ride photo flashes, like a real park.
import { whoosh, tick as click } from '../audio.js';

const KMH = 3.6;
const CAR = 0;

export function createRide(ctx) {
  const { THREE, festival, lofi, player, world } = ctx;
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  const seat = new THREE.Vector3(0, 1.55, -0.1); // a head above the front car's nose, so the track ahead fills the view
  let phase = 'board', left = false, fov0 = 42, top = 0, wait = 0, crest = false, snapped = false, flash = null;
  const snap = () => {
    // the ride photo: a white flash, a click, and the moment saved for sharing
    snapped = true;
    click(true);
    whoosh();
    flash ??= Object.assign(document.body.appendChild(document.createElement('div')), {}).style;
    Object.assign(flash, { position: 'fixed', inset: '0', background: '#fff', pointerEvents: 'none', zIndex: '40', opacity: '0.85', transition: 'none' });
    requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(flash, { transition: 'opacity .9s ease-out', opacity: '0' })));
    ctx.toast?.('📸 RIDE PHOTO', 'Snapped on the big drop! Press <b>K</b> to share it.', 3);
  };

  return {
    id: 'coaster', name: 'DEVIL\'S DROP', duration: null, lockMove: true, countdown: false,
    hint: 'Hold on tight!',
    reward: () => 15,
    resultText: () => `Top speed ${Math.round(top * KMH)} km/h${snapped ? ' · 📸 ride photo saved' : ''}`,
    begin(api) {
      phase = 'board';
      left = false;
      top = 0;
      wait = 0;
      crest = snapped = false;
      fov0 = ctx.camera.fov;
      api.camera((cam) => {
        const c = festival.coaster();
        if (phase === 'board') {
          // while the train comes round: a slow crane over the whole ride, lift hill, crest banner and drop
          const k = Math.min(1, wait / 14);
          cam.position.set(3 - k * 5, 9 + k * 4, 24 - k * 2);
          cam.lookAt(-16, 6 - k * 1.5, 47);
          return;
        }
        c.cars[CAR].decompose(P, Q, S);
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
        wait += dt;
        if (c.inStation && c.cars[CAR]) { phase = 'ride'; lofi.visible = false; c.ride(CAR); }
        return;
      }
      const y = c.cars[CAR].elements[13];
      if (y > c.peak - 0.8) crest = true;
      else if (crest && !snapped && y < c.peak - 5) snap();
      top = Math.max(top, c.v);
      api.status(`${Math.round(c.v * KMH)} km/h`);
      if (!c.inStation) left = true;
      else if (left) return 'done';
    },
    finish() {
      lofi.visible = true;
      festival.coaster().ride(-1);
      if (snapped) ctx.fun?.share?.remember(`I hit ${Math.round(top * KMH)} km/h on the Devil's Drop!`, `Screaming down the Devil's Drop coaster in Lofiland at ${Math.round(top * KMH)} km/h`);
      ctx.camera.fov = fov0;
      ctx.camera.updateProjectionMatrix();
      const [x, z] = world.games.coaster.pos;
      player.pos.set(x, 0, z - 0.8);
      player.yaw = 0;
    },
  };
}
