// ICE FISHING: Lofi sits by a hole in the lake ice. Wait for a bite (the
// float dips and a "!" pops up), hit SPACE in time to hook it, then reel:
// hold SPACE to lift the green bar, let go to drop it, and keep it over the
// fish until the catch meter fills. Bigger fish fight harder and score
// more; a golden one is worth the most. Too slow, or the meter runs dry,
// and it gets away.
import { defineArena } from '../sdk.js';

const FISH = [
  { name: 'minnow', points: 2, pull: 0.7, color: 0x9fb3cc, odds: 50 },
  { name: 'trout', points: 4, pull: 1.1, color: 0x6fa8d6, odds: 32 },
  { name: 'salmon', points: 7, pull: 1.5, color: 0xf08a6e, odds: 14 },
  { name: 'golden carp', points: 12, pull: 2.0, color: 0xffc83a, odds: 4 },
];
const BAR = 1.8; // the reel bar's height (m)
const ZONE = 0.5; // the green zone's height

export default defineArena({
  id: 'ice-fishing',
  name: 'ICE FISHING',
  author: 'Lofiglow team',
  description: 'Hook a bite, then keep the bar on the fish to reel it in.',
  hint: 'SPACE when it bites · then hold SPACE to lift the bar, let go to drop',
  size: 5,
  duration: 50,
  lockMove: true,
  maxScore: 300, // a great round lands six or seven fish (combos on top)
  color: '#1f7fc0',
  verify: true, // scores are replayed on the server before they're signed
  ground: '#d9ecf8',
  reward: (score) => Math.max(1, score),

  setup({ THREE, stage, center, player, input, sfx, random }) {
    const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...o });
    // the lake ice, the hole and the float
    const ice = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32).rotateX(-Math.PI / 2), flat(0xcde8f7, { roughness: 0.15 }));
    ice.position.y = 0.03;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0e3a5c }));
    hole.position.set(0, 0.04, 0);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 20).rotateX(-Math.PI / 2), flat(0xf6f9fd));
    rim.position.y = 0.05;
    const float = new THREE.Group();
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), flat(0xffffff));
    cap.position.y = 0.06;
    float.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), flat(0xe0283a)), cap);
    float.position.set(0.15, 0.08, 0.1);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    stage.add(ice, hole, rim, float, line);
    // a fishing stool and the rod tip the line hangs from
    const stool = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5), flat(0x8a5a36));
    stool.position.set(-1.7, 0.18, 0.6);
    stage.add(stool);
    const tip = new THREE.Vector3(0.15, 1.35, 0.1);

    // shadows of fish circling under the ice
    const shadows = Array.from({ length: 4 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0e3a5c, transparent: true, opacity: 0.25, depthWrite: false }));
      m.userData = { r: 1.2 + i * 0.7, s: 0.3 + i * 0.12, a: i * 1.7 };
      stage.add(m);
      return m;
    });

    // the bite marker and the reel bar, floating beside the hole
    const bang = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false, side: THREE.DoubleSide }));
    bang.position.set(0.15, 1.0, 0.1);
    const reel = new THREE.Group();
    reel.position.set(1.0, 0.75, -0.7);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.3, BAR + 0.1, 0.05), flat(0x1b2336));
    const zone = new THREE.Mesh(new THREE.BoxGeometry(0.24, ZONE, 0.06), new THREE.MeshBasicMaterial({ color: 0x5fd08a, toneMapped: false }));
    const fishIcon = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.08), flat(0x6fa8d6));
    const meterBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, BAR, 0.05), flat(0x3a4560));
    meterBack.position.x = 0.26;
    const meter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.06), new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false }));
    meter.position.x = 0.26;
    reel.add(frame, zone, fishIcon, meterBack, meter);
    stage.add(bang, reel);

    let state, timer, fish, fishY, fishV, zoneY, zoneV, catchP;
    const roll = () => {
      let r = random() * 100;
      for (const f of FISH) if ((r -= f.odds) < 0) return f;
      return FISH[0];
    };
    const wait = () => { state = 'wait'; timer = 1 + random() * 2.2; bang.visible = reel.visible = false; };

    return {
      begin() {
        wait();
        // Lofi on his stool, rod over the hole
        player.pos.set(center[0] - 1.7, 0, center[1] + 0.6);
        player.yaw = Math.atan2(1.7, -0.6); // facing the hole
      },
      tick(t, dt, api) {
        // the shadows circle
        for (const s of shadows) {
          const u = s.userData;
          u.a += dt * u.s;
          s.position.set(Math.cos(u.a) * u.r, 0.035, Math.sin(u.a) * u.r);
          s.rotation.y = -u.a;
        }
        let bob = Math.sin(t * 2) * 0.01;
        if (state === 'wait') {
          timer -= dt;
          if (api.playing && timer <= 0) { state = 'bite'; timer = 0.7; fish = roll(); sfx.tick(true); }
          if (api.playing && input.pressed()) { api.drop([center[0], 1, center[1]]); sfx.buzz(); timer = 1.2; } // too early scares them
        } else if (state === 'bite') {
          // the float dips: a short window to strike
          timer -= dt;
          bob = -0.06 + Math.sin(t * 30) * 0.03;
          bang.visible = true;
          if (input.pressed()) {
            state = 'reel'; bang.visible = false; reel.visible = true;
            fishY = BAR / 2; fishV = 0; zoneY = BAR / 2; zoneV = 0; catchP = 0.3;
            fishIcon.material.color.setHex(fish.color);
            sfx.pop();
          } else if (timer <= 0) { bang.visible = false; api.drop([center[0], 1, center[1]]); wait(); }
        } else if (state === 'reel') {
          // the fish darts about; hold to lift the zone, let go and it sinks
          fishV += (random() - 0.5) * fish.pull * 18 * dt;
          fishV *= 1 - dt * 1.5;
          fishY = Math.min(BAR - 0.06, Math.max(0.06, fishY + fishV * dt));
          if (fishY <= 0.06 || fishY >= BAR - 0.06) fishV *= -0.6;
          zoneV += (input.held('Space') || input.held('Enter') ? 5 : -5) * dt;
          zoneV *= 1 - dt * 2.5;
          zoneY = Math.min(BAR - ZONE / 2, Math.max(ZONE / 2, zoneY + zoneV * dt));
          if (zoneY <= ZONE / 2 || zoneY >= BAR - ZONE / 2) zoneV = 0;
          const on = Math.abs(fishY - zoneY) < ZONE / 2;
          catchP = Math.min(1, Math.max(0, catchP + (on ? 0.32 : -0.22 - fish.pull * 0.05) * dt));
          bob = Math.sin(t * 18) * 0.05;
          if (catchP >= 1) {
            api.add(fish.points, [center[0], 1.4, center[1]]);
            fish.points >= 7 ? sfx.goldChime() : sfx.chime();
            api.status(`caught a ${fish.name}!`);
            wait();
          } else if (catchP <= 0) {
            api.drop([center[0], 1, center[1]]);
            sfx.buzz();
            wait();
          }
          zone.position.y = zoneY - BAR / 2;
          fishIcon.position.y = fishY - BAR / 2;
          meter.scale.y = Math.max(0.001, catchP * BAR);
          meter.position.y = (catchP * BAR) / 2 - BAR / 2;
        }
        float.position.y = 0.08 + bob;
        // the line from the rod tip to the float
        const mid = tip.clone().add(float.position).multiplyScalar(0.5);
        line.position.copy(mid);
        line.scale.y = tip.distanceTo(float.position);
        line.lookAt(float.position.clone().add(stage.position));
        line.rotateX(Math.PI / 2);
        bang.rotation.y = t * 3;
        api.camera((cam) => {
          // from across the hole: Lofi on his stool to the left, the reel bar to the right
          cam.position.set(center[0] + 2.2, 2.5, center[1] + 3.4);
          cam.lookAt(center[0] - 0.3, 0.7, center[1] - 0.3);
        });
      },
      finish() { wait(); },
    };
  },
});
