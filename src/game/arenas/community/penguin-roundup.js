// PENGUIN ROUND-UP: penguins waddle about the plot and scatter when Lofi
// comes close, though a scared penguin heads for home: walk round behind
// them and herd them into the igloo pen at the far side: +1 a penguin, +3
// for a golden one. A free-moving arena
// (lockMove: false): Lofi walks, the runner keeps him inside the plot.
import { defineArena } from '../sdk.js';

const N = 6; // penguins on the ice at once
const FLEE = 3.2; // how close Lofi can get before they run

export default defineArena({
  id: 'penguin-roundup',
  name: 'PENGUIN ROUND-UP',
  author: 'Lofiglow team',
  description: 'Herd the runaway penguins into their igloo pen.',
  hint: 'Walk round behind the penguins to herd them into the pen',
  size: 6.5,
  duration: 45,
  lockMove: false,
  maxScore: 200, // a great round herds about 12 (golden ones and combos on top)
  color: '#2aa860',
  ground: '#e3f1f7',
  reward: (score) => Math.max(1, score * 2),

  setup({ THREE, stage, radius, center, player, sfx }) {
    const R = radius;
    const pen = { x: 0, z: -(R - 1.9), r: 1.8 };
    const flat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true });
    const black = flat(0x1f2433), white = flat(0xf6f8fc), orange = flat(0xf08a24), gold = flat(0xffc83a);

    // the pen: an igloo at the back and a ring of fence posts open to the front
    const igloo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), flat(0xeef4fb));
    igloo.position.set(pen.x, 0, pen.z - 1.1);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.5), flat(0x9fb3cc));
    door.position.set(pen.x, 0.3, pen.z - 0.2);
    stage.add(igloo, door);
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * 0.15 + (k / 8) * Math.PI * 1.7 + Math.PI / 2; // leaves the front (+z) open
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.16), flat(0x8a5a36));
      post.position.set(pen.x + Math.cos(a) * pen.r, 0.3, pen.z + Math.sin(a) * pen.r);
      stage.add(post);
    }
    const mark = new THREE.Mesh(new THREE.RingGeometry(pen.r - 0.12, pen.r, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5fc0f0, transparent: true, opacity: 0.6, toneMapped: false }));
    mark.position.set(pen.x, 0.04, pen.z);
    stage.add(mark);

    // a penguin: body, belly, head, beak, eyes and feet in little blocks
    const penguin = (golden) => {
      const g = new THREE.Group(), body = golden ? gold : black;
      const part = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
      part(0.38, 0.46, 0.32, body, 0, 0.33, 0);
      part(0.26, 0.34, 0.04, white, 0, 0.3, 0.17);
      part(0.3, 0.24, 0.28, body, 0, 0.66, 0.01);
      part(0.1, 0.06, 0.12, orange, 0, 0.64, 0.2);
      for (const s of [-1, 1]) {
        part(0.05, 0.05, 0.02, white, s * 0.08, 0.7, 0.155);
        part(0.12, 0.04, 0.16, orange, s * 0.1, 0.02, 0.05);
        part(0.05, 0.3, 0.2, body, s * 0.21, 0.34, 0).rotation.z = s * 0.25;
      }
      return g;
    };

    const birds = [];
    const spawn = (b) => {
      const golden = Math.random() < 0.12;
      if (b?.mesh) stage.remove(b.mesh);
      const mesh = penguin(golden);
      let x, z;
      do { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (R - 1); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (Math.hypot(x - pen.x, z - pen.z) < pen.r + 2);
      mesh.position.set(x, 0, z);
      stage.add(mesh);
      return Object.assign(b || {}, { mesh, golden, x, z, vx: 0, vz: 0, tx: x, tz: z, retarget: 0, phase: Math.random() * 6, gone: 0 });
    };
    for (let i = 0; i < N; i++) birds.push(spawn());

    return {
      begin() {
        for (const b of birds) spawn(b);
      },
      tick(t, dt, api) {
        const px = player.pos.x - center[0], pz = player.pos.z - center[1];
        for (const b of birds) {
          if (b.gone) {
            // into the igloo: shrink away, then a new one waddles in
            b.gone -= dt;
            b.mesh.scale.setScalar(Math.max(0.01, b.gone / 0.6));
            if (b.gone <= 0) spawn(b);
            continue;
          }
          const dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz);
          let ax = 0, az = 0;
          if (d < FLEE && api.playing) {
            // scatter away from Lofi, harder the closer he is, but drawn towards home
            const push = (FLEE - d) * 4.5;
            ax += (dx / (d || 1)) * push;
            az += (dz / (d || 1)) * push;
            const hx = pen.x - b.x, hz = pen.z - b.z, h = Math.hypot(hx, hz) || 1;
            ax += (hx / h) * 1.6;
            az += (hz / h) * 1.6;
          } else {
            b.retarget -= dt;
            if (b.retarget <= 0) {
              const a = Math.random() * Math.PI * 2, r = Math.random() * (R - 1.2);
              b.tx = Math.cos(a) * r;
              b.tz = Math.sin(a) * r;
              b.retarget = 1.5 + Math.random() * 2;
            }
            ax += (b.tx - b.x) * 0.8;
            az += (b.tz - b.z) * 0.8;
          }
          b.vx += ax * dt;
          b.vz += az * dt;
          const sp = Math.hypot(b.vx, b.vz), max = d < FLEE ? 2.1 : 0.8;
          if (sp > max) { b.vx *= max / sp; b.vz *= max / sp; }
          b.vx *= 1 - dt * 2;
          b.vz *= 1 - dt * 2;
          b.x += b.vx * dt;
          b.z += b.vz * dt;
          // the plot's edge pushes back
          const e = Math.hypot(b.x, b.z);
          if (e > R - 0.5) { b.x *= (R - 0.5) / e; b.z *= (R - 0.5) / e; b.vx *= -0.4; b.vz *= -0.4; }
          // in the pen: scored
          if (api.playing && Math.hypot(b.x - pen.x, b.z - pen.z) < pen.r - 0.3) {
            api.add(b.golden ? 3 : 1, [center[0] + b.x, 1.2, center[1] + b.z]);
            b.golden ? sfx.goldChime() : sfx.chime();
            b.gone = 0.6;
          }
          // waddle
          b.phase += dt * (4 + Math.hypot(b.vx, b.vz) * 5);
          b.mesh.position.set(b.x, Math.abs(Math.sin(b.phase)) * 0.05, b.z);
          if (Math.hypot(b.vx, b.vz) > 0.05) b.mesh.rotation.y = Math.atan2(b.vx, b.vz);
          b.mesh.rotation.z = Math.sin(b.phase) * 0.12;
        }
        mark.material.opacity = 0.45 + Math.sin(t * 4) * 0.2;
      },
      finish() {
        for (const b of birds) spawn(b);
      },
    };
  },
});
