// Fireworks and confetti: one point cloud of short-lived particles, drawn
// additively so the bloom pass makes them glow. launch() sends a shell up
// with a sparkling trail that bursts at the top; show() fires a whole
// display for a few seconds; confetti() sprinkles coloured bits.
import { boom } from './audio.js';

const MAX = 6000;
const PALETTE = [0xff4d5e, 0xffd25a, 0x5fd0ff, 0x7dff9a, 0xc78cff, 0xffffff, 0xff9a3c];

export function createFireworks(ctx) {
  const { THREE, scene } = ctx;
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), size = new Float32Array(MAX), alpha = new Float32Array(MAX);
  const vel = new Float32Array(MAX * 3), life = new Float32Array(MAX), maxLife = new Float32Array(MAX), grav = new Float32Array(MAX), drag = new Float32Array(MAX);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
      void main() { vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * (420.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; gl_FragColor = vec4(vC * 1.6, vA * (1.0 - r * 3.2)); }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let next = 0;
  const c = new THREE.Color();
  const spawn = (x, y, z, vx, vy, vz, color, s, l, g = 4, dr = 1.2) => {
    const i = next;
    next = (next + 1) % MAX;
    pos.set([x, y, z], i * 3);
    vel.set([vx, vy, vz], i * 3);
    c.set(color);
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = s;
    life[i] = maxLife[i] = l;
    grav[i] = g;
    drag[i] = dr;
    alpha[i] = 1;
  };

  const burst = (x, y, z, color = PALETTE[Math.floor(Math.random() * PALETTE.length)], n = 110, speed = 9) => {
    const ring = Math.random() < 0.3, second = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    for (let k = 0; k < n; k++) {
      let dx, dy, dz;
      if (ring) { const a = (k / n) * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a) * 0.35; dz = Math.sin(a); }
      else { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u); dx = r * Math.cos(a); dy = u; dz = r * Math.sin(a); }
      const sp = speed * (0.75 + Math.random() * 0.35);
      spawn(x, y, z, dx * sp, dy * sp, dz * sp, k % 4 ? color : second, 0.5 + Math.random() * 0.35, 1.4 + Math.random() * 0.7, 3.5, 1.6);
    }
  };

  const shells = [];
  const launch = (x, z, height = 26, color) => {
    shells.push({ x, y: 0.5, z, vy: Math.sqrt(2 * 22 * height), color });
  };

  let show = null;
  return {
    burst,
    launch,
    // a display over (x, z) for `secs` seconds
    show([x, z], secs = 8) { show = { x, z, until: performance.now() / 1000 + secs, next: 0 }; },
    confetti(x, y, z, n = 14) {
      for (let k = 0; k < n; k++)
        spawn(x, y, z, (Math.random() - 0.5) * 3, 2 + Math.random() * 3, (Math.random() - 0.5) * 3, PALETTE[k % PALETTE.length], 0.22, 1.6 + Math.random(), 3, 2.2);
    },
    update(dt) {
      const now = performance.now() / 1000;
      if (show && now < show.until && now > show.next) {
        show.next = now + 0.35 + Math.random() * 0.5;
        launch(show.x + (Math.random() - 0.5) * 22, show.z + (Math.random() - 0.5) * 8, 20 + Math.random() * 14);
      }
      for (let s = shells.length - 1; s >= 0; s--) {
        const sh = shells[s];
        sh.vy -= 22 * dt;
        sh.y += sh.vy * dt;
        spawn(sh.x, sh.y, sh.z, (Math.random() - 0.5) * 0.6, -1, (Math.random() - 0.5) * 0.6, 0xffe2a0, 0.28, 0.5, 2, 2);
        if (sh.vy <= 0) {
          burst(sh.x, sh.y, sh.z, sh.color);
          boom();
          shells.splice(s, 1);
        }
      }
      for (let i = 0; i < MAX; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        const k = Math.exp(-drag[i] * dt);
        vel[i * 3] *= k;
        vel[i * 3 + 1] = vel[i * 3 + 1] * k - grav[i] * dt;
        vel[i * 3 + 2] *= k;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        const f = Math.max(0, life[i] / maxLife[i]);
        alpha[i] = f < 0.3 ? f / 0.3 * (0.6 + 0.4 * Math.sin(i + now * 30)) : 1;
      }
      for (const a of ['position', 'color', 'size', 'alpha']) geo.attributes[a].needsUpdate = true;
    },
  };
}
