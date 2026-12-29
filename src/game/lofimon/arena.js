// The Frost Colosseum: one bay of wall (tools/lofimon-arena.mjs) stood forty times round a ring, two great gates,
// tiers of yetis, blue fires, and the northern lights over all of it. `ringOf` also builds the small one in the park.
import * as THREE from 'three';
import { CLANS } from './dex.js';
import { cheer } from './sound.js';

export const BAYS = 40, STEP = (Math.PI * 2) / BAYS, R0 = 32.4, FIELD = 17;
const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// parts: { Bay, BayLit, Portal, PortalLit }. gates: the bays (of `bays`) in the middle of each great gate
export function ringOf(scene, parts, { bays = BAYS, gates = [0, BAYS / 2], shadow = false } = {}) {
  const step = (Math.PI * 2) / bays, R = 5.4 / 2 / Math.tan(step / 2) - 1.8, at = [];
  for (let i = 0; i < bays; i++) if (!gates.some((g) => Math.min((i - g + bays) % bays, (g - i + bays) % bays) < 2)) at.push(i * step);
  const mats = { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), lit: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.1, 1.05, 1.0) }) };
  const own = { solid: mats.solid.clone(), lit: mats.lit.clone() }; // the gates' own: never one material for instanced and plain meshes (../tidy.js)
  const rings = [], each = (src, f) => { src.updateMatrixWorld(true); src.traverse((o) => { if (o.isMesh) f(o); }); };
  for (const n of ['Bay', 'BayLit']) each(parts[n], (o) => { const im = new THREE.InstancedMesh(o.geometry, n === 'Bay' ? mats.solid : mats.lit, at.length); const own = at.map((a) => new THREE.Matrix4().makeRotationY(a).multiply(_m.makeTranslation(-2.7, 0, R)).multiply(o.matrixWorld)); own.forEach((m, i) => im.setMatrixAt(i, m)); rings.push({ im, own }); im.castShadow = shadow && n === 'Bay'; im.receiveShadow = n === 'Bay'; im.computeBoundingSphere(); scene.add(im); });
  const Rp = (R + 1.8) / Math.cos(step / 2) * Math.cos(step * 1.5) - 1.8;
  for (const g of gates) { const G = new THREE.Group(); G.rotation.y = g * step; for (const n of ['Portal', 'PortalLit']) { const m = parts[n].clone(true); m.position.set(-8.1, 0, Rp); m.traverse((o) => { if (o.isMesh) { o.material = n === 'Portal' ? own.solid : own.lit; o.castShadow = shadow; o.receiveShadow = n === 'Portal'; } }); G.add(m); } scene.add(G); }
  // the wall is the heaviest thing in the park: draw only the bays in the picture, and from outside, from below its
  // rim, not the far half that the near half hides
  let drawn = -1; const frustum = new THREE.Frustum(), ball = new THREE.Sphere(), eye = new THREE.Vector3(), inv = new THREE.Matrix4();
  const cull = (cam, host = scene) => {
    frustum.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); inv.copy(host.matrixWorld).invert(); eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv);
    const far = Math.hypot(eye.x, eye.z) > R * 2 && eye.y < 14, on = []; let key = 0;
    at.forEach((a, i) => { const s = Math.sin(a), c = Math.cos(a); if (far && eye.x * s + eye.z * c < R * 0.5) return; ball.center.set(s * R, 9, c * R); ball.radius = 14; if (!frustum.intersectsSphere(ball.applyMatrix4(host.matrixWorld))) return; on.push(i); key += 2 ** i; });
    if (key === drawn) return; drawn = key; for (const { im, own } of rings) { on.forEach((i, n) => im.setMatrixAt(n, own[i])); im.count = on.length; im.visible = on.length > 0; im.instanceMatrix.needsUpdate = true; }
  };
  return { R, Rp, mats, cull };
}
export const nameplate = (title, sub, w = 1024, h = 256) => { // letters for the plate over a gate (12.6 x 3 m on the big one)
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { const g = c.getContext('2d'); g.fillStyle = '#24407c'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; const y = sub ? h * 0.42 : h * 0.54; g.font = `400 ${h * (sub ? 0.62 : 0.74)}px "Lilita One", "Arial Black", sans-serif`; g.lineJoin = 'round'; g.lineWidth = h * 0.09; g.strokeStyle = '#122250'; g.strokeText(title, w / 2, y + h * 0.03); const k = g.createLinearGradient(0, h * 0.15, 0, h * 0.7); k.addColorStop(0, '#ffffff'); k.addColorStop(0.55, '#bfe9ff'); k.addColorStop(0.56, '#7fd0ff'); k.addColorStop(1, '#e8fbff'); g.fillStyle = k; g.fillText(title, w / 2, y); if (sub) { g.fillStyle = '#ffd25a'; g.font = `800 ${h * 0.15}px Nunito, sans-serif`; g.fillText(sub, w / 2, h * 0.86); } t.needsUpdate = true; };
  draw(); document.fonts?.load('40px "Lilita One"').then(draw).catch(() => {}); return t;
};
// the Lofimon logo (tools/lofimon-logo.mjs) on a card of its own, w wide
export function logoCard(w) {
  const m = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, color: 0xf4f8ff }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 500 / 1600), m); m.map = new THREE.TextureLoader().load('/lofimon/logo.webp', (t) => { t.anisotropy = 8; }); m.map.colorSpace = THREE.SRGBColorSpace; return mesh;
}
const logoImg = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: '/lofimon/logo.webp' });
// a snow globe of any clan's or prize's colour: { group, lid }
export function globeOf(parts, color = '#4da2ff', scale = 1) {
  const g = new THREE.Group(), lid = new THREE.Group(), foot = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.42, depthWrite: false, emissive: 0x6fc0ff, emissiveIntensity: 0.35 });
  // the white of the foot takes the globe's colour; gold, snow and the little tree stay
  foot.onBeforeCompile = (sh) => { sh.uniforms.uTint = { value: new THREE.Color(color) }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint; varying float vLow;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vLow > 0.5) { float k = max(vColor.r, max(vColor.g, vColor.b)) - min(vColor.r, min(vColor.g, vColor.b)); if (k < 0.06) diffuseColor.rgb *= vColor.r > 0.8 ? vec3(1.0) : uTint * 1.5; }'); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLow = position.y < -1.5 && position.y > -10.5 ? 1.0 : 0.0;'); };
  foot.customProgramCacheKey = () => 'lm-globe';
  for (const [n, m, to] of [['GlobeBase', foot, g], ['GlobeBaseLit', new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.7) }), g], ['GlobeLid', glass, lid]]) { const o = parts[n].clone(true); o.traverse((q) => { if (q.isMesh) { q.material = m; q.castShadow = n === 'GlobeBase'; if (n === 'GlobeLid') q.renderOrder = 3; } }); to.add(o); }
  // the lid opens backwards on a hinge at the rim
  const hinge = new THREE.Group(); hinge.position.set(0, 0.03, -0.28); lid.position.set(0, -0.03, 0.28); hinge.add(lid); g.add(hinge); g.scale.setScalar(scale);
  return { group: g, open: (k) => { hinge.rotation.x = -k * 1.9; }, latch: g.children[1] };
}

const clansFloor = () => {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), q = 8, mid = N / 2, cols = Object.values(CLANS).map((k) => k.color);
  const flake = (u, v, r) => { for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3 + Math.PI / 2, x = Math.abs(u * Math.cos(a) + v * Math.sin(a)), y = Math.abs(-u * Math.sin(a) + v * Math.cos(a)); if (y < r * 0.055 && x < r) return true; for (const b of [0.45, 0.72]) if (x > r * b && x < r * (b + 0.24) && Math.abs(y - (x - r * b)) < r * 0.05) return true; } return false; };
  for (let j = 0; j < N / q; j++) for (let i = 0; i < N / q; i++) {
    const u = i * q + q / 2 - mid, v = j * q + q / 2 - mid, r = Math.hypot(u, v) / mid, n = rnd(i * 3.1 + j * 71.7), n2 = Math.sin(i * 0.21 + Math.sin(j * 0.17) * 2) * Math.cos(j * 0.19 + i * 0.05); let col;
    if (r < 0.41) { const cr = Math.abs(((i * 0.9 + Math.sin(j * 0.3) * 3) % 17) - 8) < 0.45 && n > 0.25; col = flake(u, v, mid * 0.33) ? '#eafaff' : r > 0.39 ? '#eafaff' : cr ? '#a8dcf6' : n > 0.8 ? '#84c2ec' : '#76b5e6'; } // clear ice, a snowflake cut in it
    else if (r < 0.455) { const k = Math.floor(((Math.atan2(v, u) / (Math.PI * 2) + 1.05) % 1) * 5); col = cols[k]; }
    else if (r < 0.475) col = '#eafaff';
    else col = n2 > 0.55 ? '#b9d0ee' : n > 0.9 ? '#c6daf3' : n2 < -0.6 ? '#e2edfb' : '#d2e2f6';
    g.fillStyle = col; g.fillRect(i * q, j * q, q, q);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.magFilter = THREE.NearestFilter; return t;
};

export function buildArena(scene, parts) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const ring = ringOf(scene, parts);
  scene.fog = new THREE.Fog(0x3f58ac, 80, 300);
  const hemi = new THREE.HemisphereLight(0xc4d6ff, 0x7f96e0, 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.95); sun.position.set(-12, 30, 16); sun.castShadow = true; sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 4, far: 70 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
  const rim = new THREE.DirectionalLight(0xa884ff, 0.8); rim.position.set(14, 16, -24); scene.add(sun, sun.target, rim);

  // ------------------------------------------------ the floor, the way in, the snowfield outside
  const floor = new THREE.Mesh(new THREE.CircleGeometry(18.4, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: clansFloor(), roughness: 0.6 })); floor.receiveShadow = true; scene.add(floor);
  const land = new THREE.Mesh(new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9dcf4, roughness: 1 })); land.position.y = -0.03; land.receiveShadow = true; scene.add(land);
  const blocks = (L, opts = {}) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), opts.mat || new THREE.MeshStandardMaterial({ roughness: 0.85 }), L.length); L.forEach(([x, y, z, w, h, d, c, ry = 0], i) => { im.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(w, h, d))); im.setColorAt(i, _c.set(c)); }); im.castShadow = !!opts.shadow; im.receiveShadow = !opts.mat; im.computeBoundingSphere(); scene.add(im); return im; };

  // ------------------------------------------------ the podium, the tiers (open at the two gates), the yetis on them
  const stands = [], gold = [], cloth = [], seats = [], hues = Object.values(CLANS).map((k) => k.color), ROWS = 11, open = (i) => Math.min(i % 20, 20 - (i % 20)) < 2;
  for (let i = 0; i < BAYS; i++) {
    if (open(i)) continue; const a = i * STEP, s = Math.sin(a), c = Math.cos(a), put = (L, r, y, w, h, d, col) => L.push([s * r, y, c * r, w, h, d, col, a]);
    put(stands, 18.35, 1.4, 2.98, 2.8, 0.9, i % 2 ? 0xb4d3f2 : 0xc4def6); put(stands, 18.3, 2.95, 3.02, 0.3, 1.2, 0xffffff); put(gold, 17.86, 2.55, 2.96, 0.14, 0.1, 0xffc84a);
    if (i % 2) { const col = hues[(i >> 1) % 5]; put(cloth, 17.84, 1.5, 1.5, 1.8, 0.08, col); put(cloth, 17.84, 0.5, 0.9, 0.4, 0.08, col); put(gold, 17.8, 1.6, 0.5, 0.5, 0.08, 0xffffff); }
    for (let r = 0; r < ROWS; r++) { const R = 19.4 + r * 1.18, y = 2.7 + r * 1.02; put(stands, R, y / 2, 2 * R * Math.tan(STEP / 2) + 0.12, y, 1.22, r % 2 ? 0xcfe4f8 : 0xbdd8f4); if (i % 5 === 0) { put(stands, R - 0.3, y + 0.02, 0.9, 0.36, 0.7, 0xffffff); continue; } const n = Math.round(R / 9); for (let q = 0; q < n; q++) if (rnd(i * 31 + r * 7 + q * 3.3) > 0.16) { const x = ((q + 0.5) / n - 0.5) * 2 * R * Math.tan(STEP / 2) * 0.94; seats.push([s * R + c * x, y, c * R - s * x, a + Math.PI, rnd(i + r * 3.7 + q)]); } }
  }
  // pillars either side of the ways in, and the fires on them
  const fires = []; for (const g of [0, Math.PI]) for (const s of [-1, 1]) { const a = g + s * STEP * 1.42, x = Math.sin(a) * 17.7, z = Math.cos(a) * 17.7; const h = g ? 4 : 1.5; stands.push([x, h / 2, z, 1.2, h, 1.2, 0x7ba4dc, a], [x, h + 0.1, z, 1.6, 0.35, 1.6, 0xdfeaf8, a]); fires.push([x, h + 0.35, z, g ? 1.2 : 0.85]); }
  for (let i = 5; i < 40; i += 5) if (!open(i)) { const a = i * STEP; stands.push([Math.sin(a) * 18, 3.3, Math.cos(a) * 18, 1.1, 0.9, 1.1, 0x5f8dcb, a]); fires.push([Math.sin(a) * 18, 3.8, Math.cos(a) * 18, 1]); }
  blocks(stands, { shadow: false }); blocks(gold, { mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.1, 1.1) }) }); blocks(cloth);
  // hills, pines and peaks beyond, half lost in the blue
  { const L = []; for (let n = 0; n < 110; n++) { const a = rnd(n) * 6.283, r = 150 + rnd(n * 1.7) * 130, w = 30 + rnd(n * 3) * 44; L.push([Math.sin(a) * r, 0, Math.cos(a) * r, w, 14 + (r - 150) * 0.5 * (0.4 + rnd(n * 9)), w, n % 3 ? 0xcfe0f8 : 0xbad0f2, a]); }
    for (let n = 0; n < 190; n++) { const a = rnd(n * 7.7) * 6.283, r = 52 + rnd(n * 2.3) * 90, s = 1.2 + rnd(n * 4.1) * 1.3, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 8) continue; for (let q = 0; q < 4; q++) L.push([x, (2 + q * 1.5) * s, z, (4.2 - q) * s, 1.1 * s, (4.2 - q) * s, q & 1 ? 0xeaf4ff : 0x2f6a7c]); } blocks(L); }

  const fire = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), fires.length * 9); fire.frustumCulled = false; scene.add(fire); const F = [0x2f8fff, 0x5cc8ff, 0xc8f4ff].map((h, i) => new THREE.Color(h).multiplyScalar(1.3 + i * 0.25)); for (let i = 0; i < fires.length * 9; i++) fire.setColorAt(i, F[i % 3]);
  for (const s of [1, -1]) { const L = new THREE.PointLight(0x6fc0ff, 9, 22, 1.5); L.position.set(0, 5, s * 15); scene.add(L); }

  // the crowd: one little yeti of nine boxes, seven hundred times, bobbing in the vertex shader
  const yeti = (() => { const B = [], put = (w, h, d, x, y, z, c, up = 0) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), n = g.attributes.position.count, a = new Float32Array(n * 3), u = new Float32Array(n).fill(up); _c.set(c); for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aUp', new THREE.BufferAttribute(u, 1)); B.push(g); };
    put(0.78, 0.72, 0.62, 0, 0.36, 0, 0xffffff); put(0.86, 0.66, 0.7, 0, 1.0, 0, 0xffffff); put(0.62, 0.42, 0.06, 0, 0.98, 0.36, 0x4a8fe0); for (const s of [-1, 1]) { put(0.17, 0.2, 0.05, s * 0.16, 1.03, 0.4, 0xffffff); put(0.09, 0.12, 0.05, s * 0.15, 1.02, 0.43, 0x141a30); put(0.2, 0.56, 0.24, s * 0.5, 0.55, 0.06, 0xf0f4ff, s); }
    const n = B.reduce((k, g) => k + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['color', 3], ['aUp', 1]]) { const a = new Float32Array(n * w); let o = 0; for (const g of B) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, w)); } const idx = []; let o = 0; for (const g of B) { for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; } out.setIndex(idx); return out; })();
  const cm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), cu = { uT: { value: 0 }, uJoy: { value: 0.15 } };
  cm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cu); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uJoy; attribute float aUp;').replace('#include <begin_vertex>', `#include <begin_vertex>
    float sd = fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.23))) * 43758.5), wv = sin(atan(instanceMatrix[3].x, instanceMatrix[3].z) * 2.0 - uT * 2.2);
    float jy = clamp(uJoy * (0.6 + 0.8 * sd) + max(0.0, wv - 0.86) * 4.0 * step(0.5, uJoy), 0.0, 1.2); transformed.y += abs(sin(uT * (5.0 + sd * 3.0) + sd * 6.28)) * jy * 0.42;
    if (abs(aUp) > 0.5) { transformed.y += jy * 0.62; transformed.x += aUp * jy * 0.06; } transformed.x += sin(uT * 1.4 + sd * 6.28) * 0.04 * position.y;`); };
  const furs = [0xffffff, 0xffffff, 0xffffff, 0xffd3e6, 0xddd0ff, 0xcfe4ff, 0xffe6bf, 0xc9f6e4, 0xffd0b0], crowd = new THREE.InstancedMesh(yeti, cm, seats.length); seats.forEach(([x, y, z, a, k], i) => { crowd.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, a, 0)), _s.setScalar(0.86 + k * 0.26))); crowd.setColorAt(i, _c.set(furs[Math.floor(k * 9 * 7.3) % 9])); }); crowd.computeBoundingSphere(); scene.add(crowd);

  // ------------------------------------------------ over the gates: the name outside, the big screen inside
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.9), new THREE.MeshBasicMaterial({ map: nameplate('', '') })); plate.position.set(0, 16.1, R0 + 2.95); scene.add(plate); const sign = logoCard(15); sign.position.set(0, 16.4, R0 + 3.2); scene.add(sign);
  const sc = document.createElement('canvas'); sc.width = 768; sc.height = 320; const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; const screen = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 5.5), new THREE.MeshBasicMaterial({ map: st, color: 0xe8e8e8 })); screen.position.set(0, 14.4, -29.6); scene.add(screen); blocks([[0, 14.4, -30, 14.2, 6.4, 0.6, 0x24407c], [0, 11, -30, 14.8, 0.5, 0.9, 0xffc84a], [0, 17.8, -30, 14.8, 0.5, 0.9, 0xffc84a]]);
  const show = (title, sub, color = '#5cc8ff') => { const g = sc.getContext('2d'); g.fillStyle = '#0e1a40'; g.fillRect(0, 0, 768, 320); g.fillStyle = color; g.fillRect(0, 0, 768, 14); g.fillRect(0, 306, 768, 14); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(200,230,255,${0.1 + rnd(i) * 0.25})`; g.fillRect(Math.floor(rnd(i * 3) * 96) * 8, Math.floor(rnd(i * 5) * 40) * 8, 8, 8); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; let s = 104; const pic = title === 'LOFIMON' && logoImg?.complete && logoImg.naturalWidth; if (pic) g.drawImage(logoImg, 64, 18, 640, 200); do { g.font = `400 ${s}px "Lilita One", sans-serif`; s -= 6; } while (g.measureText(title).width > 700); if (!pic) g.fillText(title, 384, 136); g.fillStyle = color; s = 46; do { g.font = `800 ${s}px Nunito, sans-serif`; s -= 3; } while (g.measureText(sub).width > 710); g.fillText(sub, 384, pic ? 258 : 238); st.needsUpdate = true; };
  show('LOFIMON', 'Thirty to find. One Frost Cup.'); document.fonts?.load('40px "Lilita One"').then(() => show('LOFIMON', 'Thirty to find. One Frost Cup.')).catch(() => {}); logoImg?.decode?.().then(() => show('LOFIMON', 'Thirty to find. One Frost Cup.')).catch(() => {});

  // ------------------------------------------------ night, stars, the northern lights in curtains of blocks; snow
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uT; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float y = max(vP.y, 0.0); vec3 c = mix(vec3(0.42, 0.56, 0.92), vec3(0.16, 0.24, 0.62), smoothstep(0.0, 0.35, y)); c = mix(c, vec3(0.06, 0.08, 0.3), smoothstep(0.25, 0.9, y));
        vec2 s = floor(vP.xz / (vP.y + 0.35) * 90.0); float st = step(0.988, h(s)) * smoothstep(0.1, 0.3, y); c += st * (0.5 + 0.5 * sin(uT * 2.0 + h(s + 3.0) * 6.28));
        float a = atan(vP.x, vP.z), q = floor(a * 60.0) / 60.0, g = 0.0; vec3 L = vec3(0.0);
        for (int k = 0; k < 3; k++) { float f = float(k), b = 0.2 + f * 0.15 + 0.11 * sin(q * (2.0 + f) + uT * 0.12 + f * 2.0) + 0.05 * sin(q * 7.0 - uT * 0.2 + f), d = floor((vP.y - b) * 70.0) / 70.0; float w = d > 0.0 ? exp(-d * (7.0 - f)) : exp(d * 70.0); w *= 0.35 + 0.65 * n(vec2(q * 9.0 + f * 7.0, uT * 0.25)); L += w * mix(k == 1 ? vec3(0.25, 0.75, 1.0) : vec3(0.2, 0.95, 0.62), vec3(0.8, 0.35, 1.0), clamp(d * 4.0, 0.0, 1.0)); }
        gl_FragColor = vec4(pow(c + L * 0.62, vec3(1.7)) * 0.72, 1.0); }` })); scene.add(sky);
  const N = coarse ? 260 : 520, sp = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) sp[i] = rnd(i * 1.37); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'uniform float uT; void main() { vec3 b = vec3(40.0, 22.0, 40.0), p = position * b; p.y = mod(p.y - uT * (0.7 + position.x * 0.6), b.y); p.x = mod(p.x + sin(uT * 0.5 + position.z * 30.0) * 0.8, b.x); p.xz -= 20.0; vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = (28.0 + 26.0 * position.y) / -m.z; }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0, 1.0, 1.0, 0.8); }' })); snow.frustumCulled = false; scene.add(snow);

  let joy = 0.15, base = 0.15;
  return { sun, show, dim(v) { sun.intensity = 1.95 * (1 - 0.62 * v); hemi.intensity = 1.25 * (1 - 0.5 * v); }, cheer(v = 1) { cheer(v); joy = Math.max(joy, v); }, set mood(v) { base = v; }, seats: seats.length,
    update(t, dt, cam) { ring.cull(cam); cu.uT.value = t; cu.uJoy.value = joy; joy += (base - joy) * Math.min(1, dt * 0.55); sky.material.uniforms.uT.value = t; sky.position.copy(cam.position); snow.material.uniforms.uT.value = t;
      let i = 0; fires.forEach(([x, y, z, s], k) => { for (let q = 0; q < 9; q++) { const u = (t * (0.6 + rnd(q + k) * 0.3) + rnd(q * 3 + k)) % 1, w = (0.5 - u * 0.42) * Math.min(1, u * 5) * Math.min(1, (1 - u) * 6) * s; fire.setMatrixAt(i++, _m.compose(_p.set(x + Math.sin(q * 2.1 + t * 3) * 0.24 * s * (1 - u), y + u * 1.5 * s, z + Math.cos(q * 1.7 + t * 2.6) * 0.24 * s * (1 - u)), _q.identity(), _s.set(w, w, w))); } }); fire.instanceMatrix.needsUpdate = true; } };
}
