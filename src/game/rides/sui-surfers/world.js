// SUI Surfers' world: everything the run goes through. The line bends away
// over the horizon and sways left and right (a small vertex-shader bend that
// every material in the ride shares), and passes through four places, each
// with its own sky, light and buildings, with a mountain tunnel between one
// and the next: Frost Town in the morning, the Candy Yard at golden hour,
// Pine Pass at dusk, and the Aurora Line at night. The scenery is six 40 m
// chunks of instanced boxes that leapfrog ahead, two draw calls each.
import { LANE, D_END } from './rules.js';

const CH_N = 6, CH_L = 40, CH_CAP = 1000, LIT_CAP = 170;
export const PLACES = ['FROST TOWN', 'CANDY YARD', 'PINE PASS', 'AURORA LINE'];
const EDGE = [0.24, 0.5, 0.76].map((k) => Math.round(D_END * k)); // where one place ends and the next begins
const TUN = 34; // half a tunnel's length
export const placeAt = (d) => (d < EDGE[0] ? 0 : d < EDGE[1] ? 1 : d < EDGE[2] ? 2 : 3);

// sky top, middle, horizon and its glow · light from the sky, from the snow, how strong · the sun: colour, strength, place · stars, aurora · clouds · hills
const MOODS = [
  { top: 0x1668e0, mid: 0x3f9cf5, hor: 0x9fdcff, glow: 0x5ab4e8, hs: 0xdff0ff, hg: 0xa8b8e0, hk: 1.25, sun: 0xfff0d0, sk: 2.15, at: [-9, 13, 9], night: 0, cloud: 0xffffff, hill: 0x8fc4ee },
  { top: 0x5a48c8, mid: 0xf07aa8, hor: 0xffc07a, glow: 0xff9a4a, hs: 0xffe0d8, hg: 0xb88ac0, hk: 1.15, sun: 0xffc890, sk: 2.2, at: [-12, 8, 8], night: 0.05, cloud: 0xffd8c8, hill: 0xd888a8 },
  { top: 0x1c1a68, mid: 0x6a3ab0, hor: 0xe070a8, glow: 0xc04a90, hs: 0xd8c8ff, hg: 0x6a5aa8, hk: 1.3, sun: 0xffb0c8, sk: 1.7, at: [-9, 9, 8], night: 0.55, cloud: 0xb088d8, hill: 0x6a48a0 },
  { top: 0x060b30, mid: 0x1f3aa0, hor: 0x2f7ac8, glow: 0x36b8f0, hs: 0xc8e4ff, hg: 0x4a5aa8, hk: 1.35, sun: 0xd0e8ff, sk: 1.6, at: [-7, 14, 8], night: 1, cloud: 0x5a78c8, hill: 0x24489a },
];

/** the bend every material shares: how fast the line drops away and curves, per metre squared */
export function makeBend(THREE) {
  const u = { value: new THREE.Vector2(0, 0.00085) };
  const chunk = THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',
    'mvPosition = modelMatrix * mvPosition; { float bd = max(0.0, -mvPosition.z); bd *= bd; mvPosition.x += bd * uBend.x; mvPosition.y -= bd * uBend.y; } mvPosition = viewMatrix * mvPosition;');
  const patch = (sh) => { sh.uniforms.uBend = u; sh.vertexShader = 'uniform vec2 uBend;\n' + sh.vertexShader.replace('#include <project_vertex>', chunk); };
  return { u, apply: (mat) => { mat.onBeforeCompile = patch; mat.customProgramCacheKey = () => 'surfers-bend'; return mat; } };
}

/** a unit box a little darker toward its foot: cheap ambient shade for everything built of boxes */
export function shadedBox(THREE, seg = 1) {
  const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, seg), p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(n.getY(i) > 0.5 ? 1.06 : p.getY(i) > 0 ? 1 : 0.7, i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

export function makeWorld({ THREE, scene, sky, hemi, sun, box, flat, glow, track, put }) {
  const C = new THREE.Color(), A = new THREE.Color(), B = new THREE.Color();
  const voxMat = flat(0xffffff, { roughness: 0.75, vertexColors: true }), litMat = glow(0xffffff, 1.55);
  const instanced = (mat, cap) => {
    const m = new THREE.InstancedMesh(box, mat, cap);
    for (let i = 0; i < cap; i++) m.setColorAt(i, C.set(0xffffff));
    m.count = 0;
    m.frustumCulled = false; // the bend moves it from where the culling thinks it is
    return m;
  };
  const rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], span = (a, b) => a + rnd() * (b - a);
  const openAt = (d) => Math.min(1, Math.max(0, (d - (D_END - 50)) / 45)); // it opens out round the village
  const inTunnel = (d, m = 6) => EDGE.some((e) => Math.abs(d - e) < TUN + m);

  const WALLS = [[0xf2654a, 0xffb02e, 0x3fa7f0, 0x58c08a, 0xf58ab0, 0xf4e2b8, 0x8a7af0], [0xff8ac0, 0x7fd8e8, 0xffd25a, 0xc79af5, 0xff9a6a, 0xf8f0e4], [0xa8653a, 0x8a4a34, 0x5a7a9a], [0x4a6ac0, 0x7a5ac8, 0x3a8ab0]];
  function fill(c) {
    let n = 0, m = 0;
    const { vox, lit } = c;
    const V = (x, y, z, sx, sy, sz, col, ry = 0, rz = 0) => { if (n < CH_CAP) { put(vox, n, x, y, z, sx, sy, sz, 0, ry, rz); vox.setColorAt(n++, C.set(col)); } };
    const L = (x, y, z, sx, sy, sz, col) => { if (m < LIT_CAP) { put(lit, m, x, y, z, sx, sy, sz); lit.setColorAt(m++, C.set(col)); } };
    const SNOW = 0xe6eefa;

    const house = (side, x, z, w, h, d, col, place) => { // w along the line, d away from it; the front faces the track
      const f = x - side * d / 2, dark = place > 0, rows = Math.max(1, Math.floor((h - 1.2) / 1.7));
      V(x, h / 2, z, d, h, w, col);
      V(x, 0.3, z, d + 0.14, 0.6, w + 0.14, 0x6a7088);
      V(x, h + 0.05, z, d + 0.3, 0.22, w + 0.3, 0xffffff);
      for (let k = 0; k < 3; k++) V(x, h + 0.42 + k * 0.6, z, (d + 0.5) * (1 - k * 0.3), 0.62, w + 0.5, k === 2 ? SNOW : k ? 0xe8f0fc : 0xeaf1fc); // a stepped, snowed-in gable
      V(x + side * d * 0.2, h + 2.2, z + w * 0.25, 0.6, 1.4, 0.6, 0x9a5a44); V(x + side * d * 0.2, h + 2.95, z + w * 0.25, 0.75, 0.2, 0.75, SNOW);
      for (let r = 0; r < rows; r++) {
        const y = 2.1 + r * 1.7;
        if (r === 0 && w > 5) { // a shop front: a striped awning over a wide window
          (dark ? L : V)(f - side * 0.03, 1.35, z, 0.08, 1.3, w - 2, dark ? 0xffc46a : 0xbfe8ff);
          const a = pick([0xe8384a, 0x2f8fe8, 0x2aa860]);
          for (let k = 0; k < 6; k++) V(f - side * 0.4, 2.25, z - w / 2 + 1 + (k + 0.5) * ((w - 2) / 6), 0.85, 0.16, (w - 2) / 6, k % 2 ? 0xffffff : a, 0, side * 0.3);
          continue;
        }
        for (let k = 0; k < Math.floor(w / 2); k++) {
          const wz = z - w / 2 + 1 + k * ((w - 2) / Math.max(1, Math.floor(w / 2) - 1)), on = dark && rnd() < 0.75;
          V(f - side * 0.02, y, wz, 0.1, 1.05, 0.95, 0xffffff);
          (on ? L : V)(f - side * 0.06, y, wz, 0.1, 0.85, 0.75, on ? pick([0xffc46a, 0xffb050, 0xffd890]) : 0x86c8f0);
          V(f - side * 0.12, y - 0.58, wz, 0.26, 0.14, 1.1, SNOW);
        }
        for (const k of [-0.25, 0.25]) { // and the end you see coming
          const on = dark && rnd() < 0.7;
          V(x + k * d, y, z + w / 2 + 0.02, 0.95, 1.05, 0.1, 0xffffff);
          (on ? L : V)(x + k * d, y, z + w / 2 + 0.06, 0.75, 0.85, 0.1, on ? 0xffc46a : 0x86c8f0);
        }
      }
    };
    const pine = (x, z, s, lights) => {
      V(x, 0.5 * s, z, 0.4 * s, s, 0.4 * s, 0x7a4c28);
      for (let j = 0; j < 4; j++) {
        const w = (2.5 - j * 0.58) * s, y = (1.25 + j * 0.78) * s;
        V(x, y, z, w, 0.8 * s, w, j % 2 ? 0x2fa06a : 0x238a58, j * 0.4);
        V(x, y + 0.42 * s, z, w * 0.8, 0.16 * s, w * 0.8, SNOW, j * 0.4);
        if (lights) for (let q = 0; q < 2; q++) L(x + (q ? -1 : 1) * w * 0.46, y, z + w * 0.5, 0.18, 0.18, 0.18, pick([0xff4a6a, 0xffd25a, 0x7fe8ff, 0x7dffb0]));
      }
    };
    const cane = (x, z, h, side) => { // a candy cane, hooked over the line
      const k = Math.round(h / 0.45);
      for (let j = 0; j < k; j++) V(x, 0.22 + j * 0.45, z, 0.42, 0.45, 0.42, j % 2 ? 0xffffff : 0xee3048);
      for (let j = 1; j < 4; j++) V(x - side * j * 0.42, h + (j < 3 ? 0.25 : -0.05), z, 0.42, 0.45, 0.42, j % 2 ? 0xffffff : 0xee3048);
    };
    const lolly = (x, z, h, a, b) => {
      V(x, h / 2, z, 0.24, h, 0.24, 0xffffff);
      for (const [r, col, d] of [[2.6, a, 0.42], [1.9, b, 0.5], [1.2, a, 0.58], [0.5, b, 0.66]]) { V(x, h + 1, z, r, r * 0.72, d, col); V(x, h + 1, z, r * 0.72, r, d, col); }
    };
    const gum = (x, z, s, col) => { for (const [w, y] of [[1, 0.2], [0.86, 0.55], [0.6, 0.85], [0.3, 1.05]]) V(x, y * s, z, w * s * 1.3, 0.4 * s, w * s * 1.3, col); V(x, 1.22 * s, z, 0.4 * s, 0.1 * s, 0.4 * s, 0xffffff); };
    const container = (x, y, z, col) => { V(x, y + 1.2, z, 2.4, 2.4, 6, col); for (let k = 0; k < 6; k++) V(x, y + 1.2, z - 2.5 + k, 2.5, 2.1, 0.16, col); V(x, y + 2.44, z, 2.3, 0.1, 5.8, SNOW); };

    const base = placeAt(c.start + CH_L / 2);
    for (const side of [-1, 1]) {
      // the edge of the line: a kerb of snow, and a wall, fence or railing that suits the place
      for (let k = 0; k < 20; k++) {
        const d = c.start + k * 2 + 1, zl = -(k * 2 + 1), pl = placeAt(d);
        if (inTunnel(d, 2)) continue;
        V(side * 3.75, 0.16, zl, 0.7, 0.34, 2.05, k % 2 ? SNOW : 0xe4eefb);
        if (openAt(d) > 0.5) continue;
        if (pl === 0) { V(side * 4.35, 0.5, zl, 0.4, 1.0, 2.0, k % 2 ? 0x5aa8e8 : 0xf4f8ff); V(side * 4.35, 1.06, zl, 0.52, 0.16, 2.0, SNOW); } else if (pl === 1) { V(side * 4.35, 0.42, zl, 0.42, 0.84, 2.0, k % 2 ? 0xff7ab0 : 0xffe9c8); if (k % 2) V(side * 4.35, 1.0, zl, 0.5, 0.42, 0.5, pick([0x7fd8e8, 0xffd25a, 0xc79af5])); } else {
          V(side * 4.5, 0.6, zl - 1, 0.18, 1.2, 0.18, 0x8a5a34); V(side * 4.5, 0.85, zl, 0.1, 0.15, 2.0, 0xb07a48); V(side * 4.5, 0.42, zl, 0.1, 0.15, 2.0, 0xb07a48); V(side * 4.5, 1.24, zl - 1, 0.26, 0.1, 0.26, SNOW);
        }
        if (k % 5 === 2) { // a lamp
          if (pl === 1) { cane(side * 5.1, zl, 3.6, side); L(side * 3.85, 3.2, zl, 0.42, 0.42, 0.42, 0xffd890); } else {
            V(side * 5.1, 1.8, zl, 0.2, 3.6, 0.2, 0x2c3a5a); V(side * 4.7, 3.6, zl, 1.0, 0.14, 0.16, 0x2c3a5a); V(side * 4.35, 3.7, zl, 0.56, 0.12, 0.56, SNOW);
            (pl === 0 ? V : L)(side * 4.35, 3.4, zl, 0.42, 0.4, 0.42, pl === 0 ? 0xfff2c8 : 0xffc46a);
          }
        }
      }
      // what stands behind it
      let z = -span(0.5, 3);
      while (z > -CH_L + 3) {
        const d = c.start - z, pl = placeAt(d);
        if (inTunnel(d, 14)) { z -= 5; continue; }
        if (openAt(d + 8) > 0.2) { // the village: painted houses set back round the square, and trees full of lights
          const w = span(6, 8);
          house(side, side * span(14, 16), z - w / 2, w, pick([4.6, 6.3]), 5.4, pick(WALLS[0]), 3);
          pine(side * span(7.4, 9), z - 2, span(1, 1.5), true);
          gum(side * 6, z - 5, 1.2, 0xffffff);
          z -= w + 1.4;
          continue;
        }
        if (pl === 0) { // a street of tall painted houses, another behind it
          const w = span(5.2, 8), h = pick([4.6, 6.3, 6.3, 8.0]);
          house(side, side * span(8.6, 9.2), z - w / 2, w, h, 5.2, pick(WALLS[0]), 0);
          if (rnd() < 0.6) V(side * 17, 5.5, z - w / 2, 6, 11, w * 0.9, pick([0xb8d4f0, 0xd8c8e8, 0xf0d8c0])), V(side * 17, 11.3, z - w / 2, 6.4, 0.7, w * 0.95, SNOW);
          z -= w + 0.5;
          if (rnd() < 0.3) { pine(side * 7.4, z - 1.4, 1, false); z -= 3.2; }
        } else if (pl === 1) {
          const r = rnd();
          if (r < 0.34) { const w = span(5, 7); house(side, side * 9, z - w / 2, w, pick([4.6, 6.3]), 5, pick(WALLS[1]), 1); z -= w + 0.8; } else if (r < 0.6) { // wagons' worth of sweets, stacked
            container(side * 8, 0, z - 3, pick(WALLS[1])); if (rnd() < 0.7) container(side * 8.2, 2.5, z - 3.4, pick(WALLS[1])); container(side * 11.2, 0, z - 3, pick(WALLS[1])); if (rnd() < 0.5) container(side * 11, 2.5, z - 3, pick(WALLS[1])); z -= 7;
          } else if (r < 0.84) { lolly(side * span(6.8, 8), z - 1.6, span(3, 5), pick([0xff5a8a, 0x8a5af0, 0x2fb8d8]), 0xffffff); gum(side * 6.4, z - 3.4, 1.1, pick([0x58d090, 0xffb02e, 0xff6a9a])); z -= 4.4; } else { cane(side * 7.4, z - 1, 5.8, side); gum(side * 9.5, z - 2, 2, pick([0x7fd8e8, 0xffd25a, 0xc79af5])); z -= 4; }
        } else if (pl === 2) {
          if (rnd() < 0.14) { const w = 5.5; house(side, side * 9.5, z - w / 2, w, 3.6, 4.6, pick(WALLS[2]), 2); z -= w + 1; } else {
            pine(side * span(6.6, 8.6), z - 1.2, span(1, 1.7), false); pine(side * span(10.5, 15), z - 2, span(1.3, 2.3), false);
            if (rnd() < 0.3) { V(side * 6.6, 0.5, z - 3, 1.5, 1.1, 1.3, 0x7a80a0, rnd()); V(side * 6.6, 1.1, z - 3, 1.2, 0.2, 1.05, SNOW, rnd()); }
            z -= span(2.6, 4);
          }
        } else if (rnd() < 0.3) { // ice that glows
          const x = side * span(6.6, 9);
          for (let k = 0; k < 4; k++) { const h = span(1.2, 4); L(x + span(-1, 1), h / 2, z - 1.5 + span(-1, 1), 0.5, h, 0.5, pick([0x3fc8ff, 0x8a7aff, 0x5affd0])); }
          V(x, 0.3, z - 1.5, 3.4, 0.7, 3.4, SNOW, 0.4); z -= 4;
        } else if (rnd() < 0.3) { const w = span(5, 7); house(side, side * 9.2, z - w / 2, w, 4.6, 5, pick(WALLS[3]), 3); z -= w + 1; } else { pine(side * span(6.8, 8.6), z - 1.2, span(1.1, 1.7), true); if (rnd() < 0.6) pine(side * span(11, 15), z - 2, span(1.4, 2.2), false); z -= span(3, 4.4); }
      }
      for (let k = 0; k < 3; k++) if (openAt(c.start + k * 13) < 0.1 && !inTunnel(c.start + k * 13 + 6, 0)) V(side * span(25, 34), span(2, 5), -(k * 13 + 6), span(10, 16), span(5, 12), 14, base === 0 ? 0xdceafa : 0xe4e8fa); // hills
    }
    // over the line: a signal gantry in every chunk, and now and then a footbridge
    const gd = c.start + 12;
    if (!inTunnel(gd, 8) && openAt(gd + 10) < 0.2 && c.start > 40) {
      const z = -12, bridge = rnd() < 0.4;
      if (bridge) {
        const col = pick([0xe8384a, 0x2f8fe8, 0xffb02e]);
        for (const s of [-1, 1]) { V(s * 4.9, 3.6, z, 0.9, 7.2, 1.8, 0xd8c8b8); V(s * 4.9, 0.5, z, 1.2, 1.0, 2.1, 0x8a90a8); }
        V(0, 7.45, z, 11.5, 0.5, 2.6, col);
        for (const dz of [-1.2, 1.2]) { V(0, 8.5, z + dz, 11.5, 0.14, 0.14, col); for (let k = 0; k < 9; k++) V(-5.2 + k * 1.3, 8.1, z + dz, 0.12, 0.9, 0.12, 0xffffff); }
        V(0, 7.74, z, 11.4, 0.1, 2.3, SNOW);
        for (let k = 0; k < 12; k++) (base ? L : V)(-4.7 + k * 0.85, 7.0 - Math.sin((k % 4) / 4 * Math.PI) * 0.3, z + 1.35, 0.2, 0.26, 0.2, [0xff4a6a, 0xffd25a, 0x7fe8ff, 0x7dffb0][k % 4]);
      } else {
        for (const s of [-1, 1]) { V(s * 4.9, 3.8, z, 0.26, 7.6, 0.26, 0x3a4a6a); V(s * 4.1, 7.0, z, 1.6, 0.14, 0.14, 0x3a4a6a, 0, -s * 0.6); }
        V(0, 7.5, z, 10, 0.24, 0.3, 0x3a4a6a); V(0, 7.68, z, 10, 0.12, 0.4, SNOW);
        for (let l = 0; l < 3; l++) { const x = (l - 1) * LANE; V(x, 7.0, z, 0.5, 0.9, 0.3, 0x1c2438); L(x, 7.2, z + 0.17, 0.26, 0.26, 0.06, l === 1 ? 0x5aff9a : 0xff4a4a); }
      }
    }
    vox.count = n;
    lit.count = m;
    for (const q of [vox, lit]) { q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; }
  }
  const chunks = [];
  for (let i = 0; i < CH_N; i++) {
    const g = new THREE.Group(), vox = instanced(voxMat, CH_CAP), lit = instanced(litMat, LIT_CAP);
    g.add(vox, lit);
    scene.add(g);
    chunks.push({ g, vox, lit, start: 0 });
  }

  // ------------------------------------------------ the tunnel through the mountain, moved to whichever is next
  const tun = new THREE.Group(), tv = instanced(voxMat, 330), tl = instanced(litMat, 60);
  {
    let n = 0, m = 0;
    const V = (x, y, z, sx, sy, sz, col) => { put(tv, n, x, y, z, sx, sy, sz); tv.setColorAt(n++, C.set(col)); };
    const HUES = [0x5fe8ff, 0x8a7aff, 0xff7ad0, 0xffc46a];
    for (let k = 0; k < 17; k++) {
      const z = TUN - 2 - k * 4;
      for (const s of [-1, 1]) { V(s * 5.1, 7.5, z, 1.4, 15, 4, k % 2 ? 0x4a4e78 : 0x545a88); V(s * 4.3, 0.4, z, 0.5, 0.8, 4, 0x7a80a8); }
      V(0, 15.2, z, 11, 1, 4, 0x3a3e64);
      if (k % 2 === 0) { // a ring of light to run through
        const h = HUES[(k / 2) % 4];
        for (const s of [-1, 1]) { put(tl, m, s * 4.36, 7, z, 0.12, 13.4, 0.3); tl.setColorAt(m++, C.set(h)); }
        put(tl, m, 0, 14.6, z, 8.8, 0.12, 0.3); tl.setColorAt(m++, C.set(h));
      }
    }
    for (const e of [1, -1]) { // the mountain's two faces, stepped back, and the arch
      const z = e * (TUN + 0.4);
      for (const s of [-1, 1]) { V(s * 5.3, 7.7, z, 2, 15.4, 1.6, 0x9aa2c4); for (let k = 0; k < 7; k++) V(s * 5.3, 1.1 + k * 2.2, z + e * 0.12, 2.3, 1, 1.6, 0xb8c0dc); }
      V(0, 15.9, z, 12.8, 2, 1.7, 0x9aa2c4); V(0, 16.2, z + e * 0.2, 2, 2.4, 1.8, 0xffc23a); V(0, 17.05, z, 13, 0.4, 2, 0xffffff);
      for (let k = 0; k < 9; k++) for (const s of [-1, 1]) {
        const w = 6, h = 20 - k * 1.7 + ((k * 7) % 3) * 1.4, zz = e * (TUN - 3 - (k % 3) * 1.6);
        V(s * (8.6 + k * 4.6), h / 2, zz, w, h, 8, k % 2 ? 0x7c88b4 : 0x8a96c0); V(s * (8.6 + k * 4.6), h + 0.3, zz, w + 0.2, 0.9, 8.2, 0xffffff);
      }
      V(0, 19.4, e * (TUN - 4), 14, 5, 8, 0x8a96c0); V(0, 22.2, e * (TUN - 4), 14.4, 0.9, 8.4, 0xffffff);
    }
    tv.count = n; tl.count = m;
  }
  tun.add(tv, tl);
  scene.add(tun);

  // ------------------------------------------------ far away: snowy peaks and slow clouds, carried along with the sky
  const hillMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })), capMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })), cloudMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.9 }));
  const cone = track(new THREE.ConeGeometry(1, 1, 5));
  const peaks = new THREE.InstancedMesh(cone, hillMat, 15), caps = new THREE.InstancedMesh(cone, capMat, 15), clouds = new THREE.InstancedMesh(track(new THREE.BoxGeometry(1, 1, 1)), cloudMat, 36);
  for (let k = 0; k < 15; k++) {
    const x = -196 + k * 28, h = 34 + ((k * 37) % 23) + Math.abs(k - 7) * 3, r = 26 + ((k * 13) % 9);
    put(peaks, k, x, h / 2 - 24, -205, r, h, 10, 0, k, 0);
    put(caps, k, x, h / 2 - 24 + h * 0.335, -204.5, r * 0.335, h * 0.335, 5, 0, k, 0);
  }
  for (let k = 0; k < 12; k++) {
    const x = -170 + ((k * 61) % 340), y = 42 + ((k * 29) % 46), w = 14 + ((k * 7) % 12);
    put(clouds, k * 3, x, y, -200, w, 3.4, 2); put(clouds, k * 3 + 1, x + 2, y + 2.6, -200.5, w * 0.6, 3.2, 2); put(clouds, k * 3 + 2, x - w * 0.2, y + 4.4, -201, w * 0.3, 2.4, 2);
  }
  for (const q of [peaks, caps, clouds]) q.frustumCulled = false;
  peaks.renderOrder = -7; caps.renderOrder = -6; clouds.renderOrder = -5;
  sky.group.add(peaks, caps, clouds);

  // ------------------------------------------------ the light of the place he's in
  const mix = (into, a, b, k) => into.copy(A.set(a)).lerp(B.set(b), k);
  let mood = -1, sunZ = 9;
  function light(d) {
    let i = 0, k = 0;
    while (i < 3 && d > EDGE[i] + 22) i++;
    if (i < 3) k = Math.max(0, Math.min(1, (d - EDGE[i] + 22) / 44)); // it changes while he's inside the mountain
    const key = i + k;
    if (key === mood) return;
    mood = key;
    const a = MOODS[i], b = MOODS[Math.min(3, i + 1)], u = sky.uniforms, n = (f) => a[f] + (b[f] - a[f]) * k;
    mix(u.cTop.value, a.top, b.top, k); mix(u.cMid.value, a.mid, b.mid, k); mix(u.cHor.value, a.hor, b.hor, k); mix(u.cGlow.value, a.glow, b.glow, k);
    scene.fog.color.copy(u.cHor.value).lerp(C.copy(u.cGlow.value), 0.35);
    scene.background.copy(scene.fog.color);
    mix(hemi.color, a.hs, b.hs, k); mix(hemi.groundColor, a.hg, b.hg, k); hemi.intensity = n('hk');
    mix(sun.color, a.sun, b.sun, k); sun.intensity = n('sk');
    sun.position.set(...[0, 1, 2].map((q) => a.at[q] + (b.at[q] - a.at[q]) * k));
    sunZ = sun.position.z;
    const night = n('night');
    sky.stars.material.opacity = night * 0.85; sky.stars.visible = night > 0.02;
    sky.aurora.material.uniforms.uK.value = Math.max(0, night - 0.4) / 0.6; sky.aurora.visible = night > 0.4;
    sky.moon.visible = sky.halo.visible = night > 0.3;
    mix(cloudMat.color, a.cloud, b.cloud, k); mix(hillMat.color, a.hill, b.hill, k);
    capMat.color.copy(hillMat.color).lerp(C.set(0xffffff), 0.55);
  }

  return {
    get sunZ() { return sunZ; },
    reset() { mood = -1; chunks.forEach((c, i) => { c.start = -20 + i * CH_L; fill(c); }); },
    update(vz, t) {
      for (const c of chunks) {
        if (vz - c.start - CH_L > 14) { c.start += CH_N * CH_L; fill(c); }
        c.g.position.z = vz - c.start;
      }
      const next = EDGE.find((e) => vz < e + TUN + 12);
      tun.visible = next !== undefined && next - vz < 230;
      if (tun.visible) tun.position.z = vz - next;
      clouds.position.x = Math.sin(t * 0.02) * 30;
      light(vz);
    },
  };
}
