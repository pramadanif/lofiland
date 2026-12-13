// SNOWBALL SMASH (Snowball Yard): bullseye boards pop up round the yard and
// you click them to throw. Red boards +1, small golden ones +5 (and quick);
// hits in a row build the combo. The camera holds a shot over Lofi's
// shoulder for the whole round.
import { whoosh, pop } from '../audio.js';

const SLOTS = 8, BALLS = 6;

function boardTexture(THREE, gold) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const rings = gold ? ['#b8860b', '#ffd25a', '#fff3c4', '#ffd25a'] : ['#e0283a', '#ffffff', '#e0283a', '#ffffff'];
  rings.forEach((col, k) => { g.fillStyle = col; g.beginPath(); g.arc(32, 32, 31 - k * 8, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = gold ? '#b8860b' : '#e0283a';
  g.beginPath(); g.arc(32, 32, 4, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmash(ctx) {
  const { THREE, scene, world, player, camera, renderer } = ctx;
  const { stand: [sx, sz], area: [x0, z0, x1, z1] } = world.games.smash;
  const red = new THREE.MeshBasicMaterial({ map: boardTexture(THREE, false) });
  const gold = new THREE.MeshBasicMaterial({ map: boardTexture(THREE, true), toneMapped: false });
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4f2e, roughness: 0.9 });
  const disc = new THREE.CircleGeometry(0.45, 24).rotateY(Math.PI / 2); // faces +x, towards Lofi
  const slots = Array.from({ length: SLOTS }, (_, i) => {
    const g = new THREE.Group();
    const face = new THREE.Mesh(disc, red);
    face.position.y = 1;
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 24).rotateZ(Math.PI / 2), wood);
    back.position.set(-0.04, 1, 0);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), wood);
    post.position.y = 0.4;
    g.add(face, back, post);
    g.visible = false;
    scene.add(g);
    // spread over the yard, staggered in depth
    const col = i % 4, row = Math.floor(i / 4);
    const x = x0 + 1.3 + row * 2.2 + (col % 2) * 0.9, z = z0 + 1.2 + col * ((z1 - z0 - 2.4) / 3);
    g.position.set(x, 0, z);
    return { g, face, up: 0, until: 0, gold: false, hit: false, x, z };
  });
  const balls = Array.from({ length: BALLS }, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, flatShading: true }));
    m.visible = false;
    scene.add(m);
    return { m, t0: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), target: null };
  });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let api = null, elapsed = 0, nextPop = 0, now = 0;

  const onDown = (e) => {
    if (!api?.playing || e.button !== 0) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(slots.filter((s) => s.up > 0.5 && !s.hit).map((s) => s.face))[0];
    const b = balls.find((x) => !x.m.visible);
    if (!b) return;
    b.m.visible = true;
    b.t0 = now;
    b.from.set(player.pos.x - 0.3, 1.5, player.pos.z + 0.35);
    b.target = hit ? slots.find((s) => s.face === hit.object) : null;
    if (hit) b.to.copy(hit.point);
    else b.to.copy(ray.ray.origin).addScaledVector(ray.ray.direction, Math.max(4, (ray.ray.origin.x - (x0 + 1)) / Math.max(0.1, -ray.ray.direction.x)));
    whoosh();
  };
  renderer.domElement.addEventListener('pointerdown', onDown);

  return {
    id: 'smash', name: 'SNOWBALL SMASH', duration: 35, lockMove: true,
    hint: 'Click the targets to throw! Golden ones are worth 5',
    reward: (score) => Math.max(1, score),
    begin(a) {
      api = a;
      player.pos.set(sx, 0, sz);
      player.yaw = -Math.PI / 2;
      elapsed = 0;
      nextPop = 0.6;
      document.body.style.cursor = 'crosshair';
      a.camera((cam) => {
        cam.position.set(sx + 3.4, 3.1, sz + 0.9);
        cam.lookAt(sx - 5.5, 0.9, sz);
      });
    },
    tick(t, dt, a) {
      now = t;
      elapsed += dt;
      const up = slots.filter((s) => s.until > elapsed && !s.hit).length;
      if (a.playing && elapsed > nextPop && up < 4) {
        nextPop = elapsed + 0.5 - Math.min(0.25, elapsed / 140);
        const free = slots.filter((s) => s.until <= elapsed && s.up < 0.05);
        if (free.length) {
          const s = free[Math.floor(Math.random() * free.length)];
          s.gold = Math.random() < 0.15;
          s.face.material = s.gold ? gold : red;
          s.face.scale.setScalar(s.gold ? 0.7 : 1);
          s.hit = false;
          s.until = elapsed + (s.gold ? 1.1 : 1.6 + Math.random() * 0.9) - Math.min(0.5, elapsed / 70);
          pop();
        }
      }
      for (const s of slots) {
        const want = s.until > elapsed && !s.hit ? 1 : 0;
        s.up += (want - s.up) * Math.min(1, dt * (want ? 14 : 9));
        s.g.visible = s.up > 0.02;
        s.g.position.y = (s.up - 1) * 1.4;
        s.g.rotation.z = s.hit ? (1 - s.up) * 1.4 : 0; // knocked back
      }
      for (const b of balls) {
        if (!b.m.visible) continue;
        const f = (t - b.t0) / 0.3;
        if (f >= 1) {
          b.m.visible = false;
          const s = b.target;
          if (s && s.up > 0.5 && !s.hit && s.until > elapsed) {
            s.hit = true;
            a.add(s.gold ? 5 : 1, [s.x, 1.6, s.z]);
            ctx.fun.fireworks.confetti(b.to.x, b.to.y, b.to.z, s.gold ? 18 : 8);
          } else a.drop([b.to.x, b.to.y, b.to.z]);
          continue;
        }
        b.m.position.lerpVectors(b.from, b.to, f);
        b.m.position.y += Math.sin(f * Math.PI) * 0.5;
      }
    },
    finish() {
      api = null;
      document.body.style.cursor = '';
      for (const s of slots) { s.until = 0; s.up = 0; s.g.visible = false; }
      for (const b of balls) b.m.visible = false;
    },
  };
}
