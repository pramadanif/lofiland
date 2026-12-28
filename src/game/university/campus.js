// The campus itself: the voxel buildings (tools/university.mjs) in their
// places round a great quad, lawns and paths, lamps, trees, bicycles and
// banners, a winter-afternoon sky, and what stops the player and the camera.
// North is -z. You come in by the gatehouse in the south; the round library
// stands in the middle, five departments down each side, the graduation hall
// at the far end between the two towers.
import { bakeStatic } from '../fun/util.js';
import { DEPTS } from './lessons.js';

export const HALL_Z = [36, 18, 0, -18, -36], HALL_X = 26;
export const GATE_Z = 55, SHELD_Z = -58, LIB = [0, 4], DAIS_Z = -51;
// hall k: 0-4 down the west side, 5-9 down the east, from the gate
export const hallAt = (k) => ({ x: k < 5 ? -HALL_X : HALL_X, z: HALL_Z[k % 5], yaw: k < 5 ? Math.PI / 2 : -Math.PI / 2 });
/** a point in hall k's own axes (x across, z out of the door) on the campus */
export const hallPoint = (k, x, z) => { const h = hallAt(k), s = k < 5 ? 1 : -1; return [h.x + z * s, h.z - x * s]; };
export const hallLocal = (k, X, Z) => { const h = hallAt(k), s = k < 5 ? 1 : -1; return [-(Z - h.z) * s, (X - h.x) * s]; };

export function buildCampus(THREE, scene, parts, gate) {
  const boxes = []; // [x0, x1, y0, y1, z0, z1]: what the player and the camera can't pass
  const wall = (x0, x1, z0, z1, y0 = 0, y1 = 15) => boxes.push([Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1)]);
  const put = (name, places, { cast = true } = {}) => {
    for (const n of [name, `${name}Lit`]) {
      const src = parts[n]; if (!src) continue;
      src.updateMatrixWorld(true);
      src.traverse((o) => {
        if (!o.isMesh) return;
        const lit = n.endsWith('Lit'), mat = lit ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1.12, 1.0, 0.82) }) : o.material;
        const im = new THREE.InstancedMesh(o.geometry, mat, places.length), M = new THREE.Matrix4(), T = new THREE.Matrix4();
        places.forEach(([x, z, yaw = 0, y = 0, s = 1], i) => { T.makeRotationY(yaw).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z); im.setMatrixAt(i, M.multiplyMatrices(T, o.matrixWorld)); });
        im.castShadow = cast && !lit; im.receiveShadow = !lit; im.computeBoundingSphere(); im.matrixAutoUpdate = false; scene.add(im);
      });
    }
  };

  const halls = DEPTS.map((_, k) => { const h = hallAt(k); return [h.x, h.z, h.yaw]; });
  put('Hall', halls);
  halls.forEach((h, k) => { put(`Crown${k}`, [h]); put(`Room${k}`, [h], { cast: false }); });
  put('Camera', [[...LIB]]); put('Library', [[...LIB]], { cast: false });
  put('Sheldonian', [[0, SHELD_Z]]);
  put('FiveOrders', [[-22, -53]]); put('BellTower', [[22, -53]]);
  const E = Math.PI / 2;
  put('Range', [[-12.4, GATE_Z - 1, Math.PI], [-24.4, GATE_Z - 1, Math.PI], [-36.4, GATE_Z - 1, Math.PI], [12.4, GATE_Z - 1, Math.PI], [24.4, GATE_Z - 1, Math.PI], [36.4, GATE_Z - 1, Math.PI],
    [-32, -56, 0], [32, -56, 0], [-37.5, -51, E], [37.5, -51, -E], [-37.5, 51, E], [37.5, 51, -E], [-15.5, -59, 0], [15.5, -59, 0]]);
  gate.updateMatrixWorld(true);
  parts.Gate = gate.children.find((o) => o.name === 'Gate') || gate; parts.GateLit = gate.children.find((o) => o.name === 'GateLit');
  put('Gate', [[0, GATE_Z, Math.PI]]);

  // what's solid. The halls: back and sides, the piers between the arches, the balustrades, everything above
  DEPTS.forEach((_, k) => {
    const lw = (x0, x1, z0, z1, y0 = 0, y1 = 15) => { const a = hallPoint(k, x0, z0), b = hallPoint(k, x1, z1); wall(a[0], b[0], a[1], b[1], y0, y1); };
    lw(-9, 9, -13, -12.2); lw(-9, -8.2, -13, 0); lw(8.2, 9, -13, 0);
    for (const s of [-1, 1]) { lw(s * 2.25, s * 4.25, -1, 0.9); lw(s * 7.25, s * 9, -1, 0.9); lw(s * 4.25, s * 7.25, -0.8, 0, 0, 0.95); }
    lw(-9, 9, -13, 0, 6.2, 15);
  });
  // the library: its ring of wall with four ways in, the ceiling, the drum above
  for (let n = 0; n < 48; n++) { const a = (n / 48) * Math.PI * 2, door = Math.min(...[0, 1, 2, 3, 4].map((q) => Math.abs(a - (q * Math.PI) / 2))) * 10.5; if (door < 1.75) continue; const x = LIB[0] + Math.sin(a) * 10.5, z = LIB[1] + Math.cos(a) * 10.5; wall(x - 0.7, x + 0.7, z - 0.7, z + 0.7, 0, 7); }
  for (const [w, d] of [[11, 4.5], [8, 8], [4.5, 11]]) wall(LIB[0] - w, LIB[0] + w, LIB[1] - d, LIB[1] + d, 6.1, 19);
  for (const a of [0.785, 2.356, 3.927, 5.498]) for (const da of [-0.36, 0, 0.36]) { const x = LIB[0] + Math.sin(a + da) * 9.4, z = LIB[1] + Math.cos(a + da) * 9.4; wall(x - 0.9, x + 0.9, z - 0.9, z + 0.9, 0, da ? 4.4 : 1); }
  wall(LIB[0] - 2.1, LIB[0] + 2.1, LIB[1] - 2, LIB[1] + 2.1, 0, 1.1);
  for (const [x, z, w, d] of [[-5, 0, 0.7, 1.5], [5, 0, 0.7, 1.5], [0, -5.4, 1.5, 0.7]]) wall(LIB[0] + x - w, LIB[0] + x + w, LIB[1] + z - d, LIB[1] + z + d, 0, 1);
  // the north side, the south side and the corners
  wall(-40, 40, SHELD_Z - 8, SHELD_Z + 0.6, 0, 18); wall(-27, -17, -62, -52.2, 0, 32); wall(17, 27, -62, -52.2, 0, 38);
  wall(-40, -26, -60, -55.6, 0, 9); wall(26, 40, -60, -55.6, 0, 9); wall(-42, -37.2, -57, -45, 0, 9); wall(37.2, 42, -57, -45, 0, 9);
  for (const s of [-1, 1]) { wall(s * 2.2, s * 42, GATE_Z - 1.1, GATE_Z + 6, 0, 9); wall(s * 37.2, s * 42, 45, 57, 0, 9); }
  wall(-4.4, 4.4, GATE_Z - 1, GATE_Z + 6, 6, 24); wall(-3, 3, GATE_Z + 4.2, GATE_Z + 6, 0, 8);

  // ------------------------------------------------ the ground: striped lawns under a little snow, pale stone paths
  const G = 2048, SZ = 124, c = document.createElement('canvas'); c.width = c.height = G;
  const g = c.getContext('2d'), px = (v) => ((v + SZ / 2) / SZ) * G, R = (x0, z0, x1, z1) => g.rect(px(x0), px(z0), px(x1) - px(x0), px(z1) - px(z0));
  g.fillStyle = '#eef4fb'; g.fillRect(0, 0, G, G);
  const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const paved = (draw, tone) => { // flags of stone inside a shape
    g.save(); g.beginPath(); draw(); g.clip(); g.fillStyle = tone[0]; g.fillRect(0, 0, G, G);
    const s = 20; for (let i = 0; i < G / s; i++) for (let k = 0; k < G / s; k++) { const r = rnd(i * 131 + k * 17); g.fillStyle = tone[1 + Math.floor(r * (tone.length - 1))]; g.fillRect(i * s + (k & 1) * 10, k * s, s - 1.5, s - 1.5); }
    g.restore();
  };
  const FLAG = ['#b9a986', '#d6c6a2', '#cfbe98', '#dccfae', '#d2c29e'], GRAVEL = ['#d8c290', '#ecdab0', '#e6d2a4', '#f0e0ba'];
  paved(() => R(-26.5, -56, 26.5, 55), FLAG); paved(() => { R(-38, 45, 38, 55); R(-38, -56, 38, -45); }, FLAG);
  const lawn = (x0, z0, x1, z1) => {
    g.save(); g.beginPath(); R(x0, z0, x1, z1); g.clip();
    for (let x = x0; x < x1; x += 1.5) { g.fillStyle = Math.round((x - x0) / 1.5) & 1 ? '#5fae52' : '#52a048'; g.beginPath(); R(x, z0, x + 1.5, z1); g.fill(); }
    for (let n = 0; n < 900; n++) { const x = x0 + rnd(n + x0) * (x1 - x0), z = z0 + rnd(n * 3 + z0) * (z1 - z0); g.fillStyle = n % 3 ? '#6fbe5e' : '#468f3e'; g.fillRect(px(x), px(z), 3, 3); }
    // drifts of snow along the edges, blocky like everything here
    for (let n = 0; n < 420; n++) { const e = n % 4, u = rnd(n * 7 + x1), d = rnd(n * 11 + z1) ** 3 * 2.6, w = 0.3 + rnd(n * 5) * 0.9; const x = e < 2 ? x0 + u * (x1 - x0) : e === 2 ? x0 + d : x1 - d, z = e < 2 ? (e ? z0 + d : z1 - d) : z0 + u * (z1 - z0); g.fillStyle = n % 5 ? '#f6faff' : '#e2ecf8'; g.beginPath(); R(x - w / 2, z - w / 3, x + w / 2, z + w / 3); g.fill(); }
    g.restore();
  };
  const circle = (r, t) => paved(() => g.arc(px(LIB[0]), px(LIB[1]), (r / SZ) * G, 0, 7), t);
  // four lawns round the library, cut by the main walk and the cross walk
  for (const [x0, x1] of [[-20, -3.2], [3.2, 20]]) for (const [z0, z1] of [[6.5, 43], [-40, 1.5]]) lawn(x0, z0, x1, z1);
  circle(15, FLAG); circle(12.6, GRAVEL);
  paved(() => R(-3.2, 14, 3.2, 55), GRAVEL); paved(() => R(-3.2, -47, 3.2, -8), GRAVEL); paved(() => { R(-26, 1.8, -13, 6.2); R(13, 1.8, 26, 6.2); }, GRAVEL);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); ground.position.y = -0.03; ground.receiveShadow = true;
  const field = new THREE.Mesh(new THREE.CircleGeometry(300, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xeaf1fb, roughness: 1 })); field.position.y = -0.3;
  scene.add(ground, field);

  // ------------------------------------------------ sky and light: a low golden sun, long shadows (drawn once: nothing big moves)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uT;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float y = max(vP.y, 0.0); vec3 c = mix(vec3(1.0, 0.82, 0.62), vec3(0.62, 0.78, 0.95), smoothstep(0.0, 0.3, y)); c = mix(c, vec3(0.24, 0.48, 0.84), smoothstep(0.2, 0.85, y));
        vec2 q = floor(vP.xz / (vP.y + 0.18) * 22.0 + vec2(uT * 0.25, 0.0)) / 22.0; // clouds in blocks
        float k = n(q * 1.6) * 0.65 + n(q * 4.0) * 0.35; c = mix(c, vec3(1.0, 0.95, 0.9), smoothstep(0.52, 0.66, k) * smoothstep(0.03, 0.2, vP.y) * 0.85);
        gl_FragColor = vec4(pow(c, vec3(1.7)), 1.0); }` }));
  scene.add(sky);
  scene.fog = new THREE.Fog(0xf3d9bc, 80, 290);
  scene.add(new THREE.HemisphereLight(0xdcebff, 0xf2dcb8, 1.75));
  const sun = new THREE.DirectionalLight(0xffdfae, 3.0); sun.position.set(-52, 74, 66); sun.castShadow = true;
  const coarse = matchMedia('(pointer: coarse)').matches; sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 66, bottom: -66, near: 10, far: 230 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08;
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; scene.add(sun, sun.target);

  // ------------------------------------------------ out on the quad
  const props = new THREE.Group(); scene.add(props);
  const mats = {}, flat = (h, o) => (mats[h] ||= new THREE.MeshStandardMaterial({ color: h, roughness: 0.85, ...o })), geos = {};
  const box = (w, h, d, x, y, z, m, ry = 0, to = props) => { const b = new THREE.Mesh((geos[`${w},${h},${d}`] ||= new THREE.BoxGeometry(w, h, d)), typeof m === 'number' ? flat(m) : m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; to.add(b); return b; };
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.15, 0.66), toneMapped: false });
  const lamp = (x, z) => { box(0.5, 0.3, 0.5, x, 0.15, z, 0x232c44); box(0.16, 3, 0.16, x, 1.7, z, 0x232c44); box(0.62, 0.1, 0.62, x, 3.2, z, 0x232c44); box(0.42, 0.55, 0.42, x, 3.5, z, bulb).castShadow = false; box(0.6, 0.12, 0.6, x, 3.85, z, 0x232c44); box(0.5, 0.08, 0.5, x, 3.95, z, 0xf6faff); wall(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 3); };
  for (const z of [48, 39, 30, 21]) for (const s of [-1, 1]) lamp(s * 4.1, z);
  for (const z of [-14, -23, -32, -41]) for (const s of [-1, 1]) lamp(s * 4.1, z);
  for (const s of [-1, 1]) for (const z of [27, 9, -9, -27]) lamp(s * 21, z);
  const bench = (x, z, ry) => { const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = ry; props.add(m); box(2.4, 0.1, 0.7, 0, 0.42, 0, 0x9a6638, 0, m); box(2.4, 0.5, 0.1, 0, 0.8, -0.36, 0x9a6638, 0, m); for (const s of [-1, 1]) { box(0.1, 0.42, 0.7, s * 1.05, 0.21, 0, 0x3a4260, 0, m); box(0.1, 0.12, 0.7, s * 1.15, 0.7, 0, 0x3a4260, 0, m); } const h = Math.abs(Math.sin(ry)) > 0.5; wall(x - (h ? 0.5 : 1.3), x + (h ? 0.5 : 1.3), z - (h ? 1.3 : 0.5), z + (h ? 1.3 : 0.5), 0, 0.6); };
  for (const [x, z, r] of [[-4.6, 34.5, E], [4.6, 34.5, -E], [-4.6, 25.5, E], [4.6, 25.5, -E], [-4.6, -18.5, E], [4.6, -27.5, -E]]) bench(x, z, r);
  // round trees with snow on them: a ball of leaf blocks each, all in one draw
  const LEAF = [0x4f9a58, 0x5fae62, 0x43884c, 0x6fbe5e], leaf = LEAF.map((h) => flat(h)), leaves = [];
  const tree = (x, z, s, n) => {
    box(0.45 * s, 2.4 * s, 0.45 * s, x, 1.2 * s, z, 0x7a4e2c);
    for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) for (let k = -5; k <= 5; k++) { const d = Math.hypot(i / 4.9, j / 3.9, k / 4.9) + rnd(i * 31 + j * 57 + k * 91 + n) * 0.22; if (d > 1.04 || d < 0.62) continue; const v = 0.4 * s; leaves.push([x + i * v, 3.6 * s + j * v, z + k * v, v, j > 1 && rnd(i * 7 + k * 13 + n) > 0.35 ? 0xf6faff : LEAF[Math.floor(rnd(i + j * 9 + k * 5 + n) * 4)]]); }
    wall(x - 0.4 * s, x + 0.4 * s, z - 0.4 * s, z + 0.4 * s, 0, 2 * s);
  };
  // many blocks in one draw: [x, y, z, w, h, d, colour]
  const blocks = (L, shadow) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95 }), L.length), M = new THREE.Matrix4(), C = new THREE.Color(); L.forEach(([x, y, z, w, h, d, c], i) => { M.makeScale(w, h, d).setPosition(x, y, z); im.setMatrixAt(i, M); im.setColorAt(i, C.setHex(c)); }); im.castShadow = im.receiveShadow = shadow; im.frustumCulled = false; scene.add(im); };
  [[-15.5, 38, 1.5], [15.5, 38, 1.5], [-15.5, 22, 1.25], [15.5, 22, 1.25], [-15.5, -16, 1.35], [15.5, -16, 1.35], [-15.5, -34, 1.5], [15.5, -34, 1.5]].forEach(([x, z, s], i) => tree(x, z, s, i));
  blocks(leaves.map(([x, y, z, v, c]) => [x, y, z, v, v, v, c]), true);
  // beyond the walls: snowy hills, pines and the roofs and spires of the old town, half lost in the haze
  {
    const L = [], add = (...b) => L.push(b), ring = (n, a, r0, r1) => { const q = rnd(n * a) * Math.PI * 2, r = r0 + rnd(n * a * 1.7 + 3) * (r1 - r0); return [Math.sin(q) * r, Math.cos(q) * r, r]; };
    for (let n = 0; n < 150; n++) { const [x, z, r] = ring(n, 3.1, 150, 245), w = 26 + rnd(n) * 34; add(x, -2, z, w, 10 + (r - 140) * 0.32 * (0.5 + rnd(n * 9)), w, n % 3 ? 0xeaf1fb : 0xdfe9f7); }
    for (let n = 0; n < 230; n++) { const [x, z] = ring(n, 7.7, 60, 140), s = 1 + rnd(n * 4.1); if (Math.abs(x) < 47 && Math.abs(z) < 72) continue; for (let q = 0; q < 4; q++) { add(x, (2 + q * 1.5) * s, z, (4.2 - q) * s, 1.3 * s, (4.2 - q) * s, q & 1 ? 0x3a7a50 : 0x2f6a46); add(x, (2.75 + q * 1.5) * s, z, (3.7 - q) * s, 0.25 * s, (3.7 - q) * s, 0xf6faff); } }
    for (let n = 0; n < 90; n++) { const [x, z] = ring(n, 11.3, 70, 135), w = 7 + rnd(n * 2) * 8, h = 7 + rnd(n * 8) * 6; if (Math.abs(x) < 54 && Math.abs(z) < 78) continue; add(x, h / 2, z, w, h, w * 0.8, n & 1 ? 0xe0c48c : 0xd2b479); add(x, h + 0.9, z, w * 0.8, 1.8, w * 0.6, 0x68798f); add(x, h + 2, z, w * 0.6, 0.9, w * 0.4, 0xf4f8ff); if (n % 4 === 0) for (let q = 0; q < 6; q++) add(x, h + 3 + q * 3.2, z, 4 - q * 0.65, 3.3, 4 - q * 0.65, q > 2 ? 0x8fa6b8 : 0xe6cc96); }
    blocks(L, false);
  }
  // bicycles, as Oxford has them, along the gate's walls
  const wheel = new THREE.TorusGeometry(0.42, 0.045, 6, 18);
  const bike = (x, z, ry, col) => { const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = ry; m.rotation.z = 0.1; props.add(m); for (const s of [-0.62, 0.62]) { const w = new THREE.Mesh(wheel, flat(0x232c44)); w.position.set(s, 0.44, 0); w.castShadow = true; m.add(w); } const bar = (l, X, Y, r) => { const b = box(l, 0.07, 0.07, X, Y, 0, col, 0, m); b.rotation.z = r; }; bar(0.85, 0.05, 0.86, 0); bar(0.75, 0.2, 0.62, 0.75); bar(0.6, -0.3, 0.62, -1.2); bar(0.62, -0.32, 0.45, 0.05); bar(0.55, 0.56, 0.72, -1.2); box(0.3, 0.07, 0.18, -0.42, 0.98, 0, 0x232c44, 0, m); box(0.06, 0.06, 0.6, 0.45, 1.05, 0, 0x232c44, 0, m); box(0.36, 0.26, 0.4, 0.78, 0.95, 0, 0xb07a48, 0, m); };
  for (let k = 0; k < 7; k++) { bike(-9 - k * 1.1, 52.6, E + 0.15, [0xe0525a, 0x4da2ff, 0x3f9a5c, 0xffd25a, 0x8a5ac8][k % 5]); bike(9 + k * 1.1, 52.6, E - 0.15, [0xf0803a, 0x2fb0a0, 0xe0525a, 0x3a4260, 0x4da2ff][k % 5]); }
  wall(-16.5, -8, 52, 54); wall(8, 16.5, 52, 54);
  // a banner in each department's colour, hung between its arches
  const cloth = []; DEPTS.forEach((d, k) => { for (const s of [-1, 1]) { const [x, z] = hallPoint(k, s * 3.5, 1.12), h = hallAt(k); const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = h.yaw; props.add(m); const col = parseInt(d.color.slice(1), 16); box(0.86, 3, 0.06, 0, 4.7, 0, col, 0, m); box(0.86, 0.14, 0.08, 0, 6.2, 0, 0xffd25a, 0, m); box(0.5, 0.5, 0.08, 0, 5.2, 0.01, 0xfff4d8, Math.PI, m).rotation.z = E / 2; box(0.4, 0.3, 0.06, -0.23, 3.05, 0, col, 0, m); box(0.4, 0.3, 0.06, 0.23, 3.05, 0, col, 0, m); } });
  // the dais in front of the graduation hall: steps, a red carpet, a lectern, potted trees
  box(12, 0.3, 5, 0, 0.15, DAIS_Z, 0xf0dfb4); box(10.6, 0.3, 4, 0, 0.45, DAIS_Z - 0.2, 0xf4e6c0); box(2.4, 0.04, 9, 0, 0.62, DAIS_Z - 0.4, 0xb8323c); box(2.4, 0.04, 5, 0, 0.0, DAIS_Z + 4.9, 0xb8323c).castShadow = false; box(1.1, 1.1, 0.6, -2.6, 1.15, DAIS_Z + 0.4, 0x7a4e2c); box(1.3, 0.1, 0.8, -2.6, 1.75, DAIS_Z + 0.4, 0x9a6638);
  for (const s of [-1, 1]) { box(0.9, 0.8, 0.9, s * 4.6, 1, DAIS_Z + 0.9, 0xb05a40); for (let k = 0; k < 4; k++) box(1.1 - k * 0.22, 0.5, 1.1 - k * 0.22, s * 4.6, 1.6 + k * 0.5, DAIS_Z + 0.9, leaf[k % 3]); }
  wall(-6, -1.3, DAIS_Z - 2.5, DAIS_Z + 2.5, 0, 1); wall(1.3, 6, DAIS_Z - 2.5, DAIS_Z + 2.5, 0, 1); wall(-6, 6, DAIS_Z - 2.5, DAIS_Z + 0.6, 0, 1);
  bakeStatic(THREE, props, scene);

  // light snow, falling round the camera
  const N = 500, sp = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) sp[i] = Math.random();
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: sky.material.uniforms.uT, uC: { value: new THREE.Vector3() }, uIn: { value: 0 } },
    vertexShader: 'uniform float uT, uIn; uniform vec3 uC; void main() { vec3 b = vec3(44.0, 20.0, 44.0); vec3 p = position * b; p.y -= uT * (0.7 + position.x * 0.5); p.x += sin(uT * 0.6 + position.z * 30.0) * 0.6; p = mod(p - uC, b) - b * 0.5 + uC; vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = uIn > 0.5 || p.y < 0.0 ? 0.0 : clamp(46.0 / -m.z, 1.5, 7.0); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0, 1.0, 1.0, 0.75); }' }));
  snow.frustumCulled = false; scene.add(snow);

  return { boxes, wall, box, sun, update(t, cam, indoors) { sky.material.uniforms.uT.value = t; sky.position.copy(cam.position); snow.material.uniforms.uC.value.copy(cam.position); snow.material.uniforms.uIn.value = indoors ? 1 : 0; } };
}
