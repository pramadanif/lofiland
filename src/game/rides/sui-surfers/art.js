// SUI Surfers' art: the bits of the ride that are drawn rather than stacked
// from boxes. The groomed-snow texture, a soft dot for snow and sparkles,
// the ramp wedge, the Sui drop, the dusk sky with its aurora, the voxel
// village at the bottom of the run, and the HUD's little SVG icons.

/** a small tiling texture of groomed snow: pale blue with speckles and corduroy lines */
export function snowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#e4eefb';
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 4) { g.fillStyle = y % 8 ? '#dbe7f7' : '#eef4fd'; g.fillRect(0, y, 64, 2); }
  for (let i = 0; i < 140; i++) {
    g.fillStyle = ['#cddcf1', '#f6faff', '#c4d6ee', '#ffffff'][i % 4];
    g.fillRect(Math.floor(Math.random() * 64), Math.floor(Math.random() * 64), 1 + (i % 2), 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** a soft round dot for point sprites */
export function dotTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,0.8)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** a wedge 1 wide, rising from height 0 at z = 0 to height 1 at z = -1 (scale it per ramp) */
export function wedgeGeometry(THREE) {
  const p = [
    // the slope
    -0.5, 0, 0, 0.5, 0, 0, 0.5, 1, -1, -0.5, 0, 0, 0.5, 1, -1, -0.5, 1, -1,
    // the back face (the lip)
    -0.5, 1, -1, 0.5, 1, -1, 0.5, 0, -1, -0.5, 1, -1, 0.5, 0, -1, -0.5, 0, -1,
    // the sides
    0.5, 0, 0, 0.5, 0, -1, 0.5, 1, -1,
    -0.5, 0, 0, -0.5, 1, -1, -0.5, 0, -1,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.computeVertexNormals();
  return geo;
}

/** the Sui drop: a plump water drop with a pointed top, about 0.62 m tall */
export function dropGeometry(THREE) {
  const prof = [[0, -0.28], [0.13, -0.25], [0.21, -0.16], [0.24, -0.04], [0.21, 0.08], [0.14, 0.18], [0.06, 0.27], [0, 0.34]];
  return new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 10);
}

/** the dusk sky: a gradient dome, an aurora, a moon and stars; follows the camera */
export function makeSky(THREE, track) {
  const g = new THREE.Group();
  const cTop = new THREE.Color(0x060b26), cMid = new THREE.Color(0x29318a), cHor = new THREE.Color(0x3d64b0), cGlow = new THREE.Color(0x46d0ff);
  const domeMat = track(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cTop: { value: cTop }, cMid: { value: cMid }, cHor: { value: cHor }, cGlow: { value: cGlow } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 cTop, cMid, cHor, cGlow;
      void main() {
        float h = normalize(vP).y;
        vec3 c = mix(cHor, cMid, smoothstep(0.0, 0.22, h));
        c = mix(c, cTop, smoothstep(0.22, 0.75, h));
        c += cGlow * exp(-abs(h) * 14.0) * 0.6;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  const dome = new THREE.Mesh(track(new THREE.SphereGeometry(230, 32, 16)), domeMat);
  dome.renderOrder = -10;
  g.add(dome);
  // the colour the far snow fades into: the sky right at the horizon
  const fog = cHor.clone().add(cGlow.clone().multiplyScalar(0.6));

  const aurora = new THREE.Mesh(track(new THREE.PlaneGeometry(420, 80)), track(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uK: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT, uK;
      void main() {
        float w = sin(vUv.x * 11.0 + uT * 0.35) * 0.07 + sin(vUv.x * 4.0 - uT * 0.22) * 0.12;
        float d = (vUv.y - 0.45 - w) * 5.0;
        float band = exp(-d * d) * (0.6 + 0.4 * sin(vUv.x * 40.0 + uT));
        float edge = 1.0 - smoothstep(0.25, 0.5, abs(vUv.x - 0.5));
        vec3 c = mix(vec3(0.2, 1.0, 0.75), vec3(0.65, 0.35, 1.0), smoothstep(0.3, 0.8, vUv.x + w));
        gl_FragColor = vec4(c * band * edge * 0.55 * uK, 1.0);
      }`,
  })));
  aurora.position.set(0, 62, -195);
  aurora.renderOrder = -9;
  g.add(aurora);

  const moon = new THREE.Mesh(track(new THREE.CircleGeometry(8, 28)), track(new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.97, 0.88).multiplyScalar(2.2), fog: false })));
  moon.position.set(70, 80, -190);
  moon.lookAt(0, 0, 0);
  moon.renderOrder = -8;
  const halo = new THREE.Mesh(track(new THREE.CircleGeometry(18, 28)), track(new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.12, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })));
  halo.position.copy(moon.position).multiplyScalar(1.01);
  halo.lookAt(0, 0, 0);
  halo.renderOrder = -9;
  g.add(moon, halo);

  const N = 320, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, h = 0.12 + Math.random() * 0.85, r = Math.sqrt(1 - h * h) * 220;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = h * 220;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const stars = new THREE.Points(track(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3))),
    track(new THREE.PointsMaterial({ color: 0xdfeaff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false })));
  stars.renderOrder = -9;
  g.add(stars);
  return { group: g, fog, aurora, stars, moon, halo, uniforms: domeMat.uniforms };
}

/**
 * The village at the bottom of the run: a glowing finish arch over the
 * track, cabins with warm windows either side, and a big Christmas tree in
 * the square. Built around its own origin: the finish line is at z = 0 and
 * the village stretches on toward -z.
 */
export function makeVillage(THREE, track, box, flat, glow) {
  const g = new THREE.Group();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const inst = (mat, list) => {
    const m = new THREE.InstancedMesh(box, mat, list.length);
    list.forEach(([x, y, z, sx, sy, sz, ry = 0, rz = 0, col], i) => {
      m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, rz)), S.set(sx, sy, sz)));
      if (col !== undefined) m.setColorAt(i, C.set(col));
    });
    g.add(m);
    return m;
  };
  // the finish arch: two striped ice pillars and a Sui-blue banner
  const pillars = [], bulbs = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 7; k++) pillars.push([side * 4.6, 0.45 + k * 0.9, 0, 0.9, 0.9, 0.9, 0, 0, k % 2 ? 0xffffff : 0xe0283a]);
  }
  pillars.push([0, 6.9, 0, 10.4, 1.4, 1.0, 0, 0, 0x2f8fe8], [0, 6.9, 0.06, 9.6, 0.9, 1.0, 0, 0, 0x1f5fc0]);
  inst(flat(0xffffff), pillars);
  const hues = [0xff4a6a, 0xffd25a, 0x7fe8ff, 0x7dffb0, 0xb06ae0];
  for (let k = 0; k < 15; k++) {
    const x = -4.2 + k * 0.6;
    bulbs.push([x, 6.0 - Math.sin((k / 14) * Math.PI) * 0.5, 0.55, 0.22, 0.22, 0.22, 0, 0, hues[k % hues.length]]);
  }
  // a string of coloured bulbs under the banner
  inst(glow(0xffffff, 2.4), bulbs);
  // cabins either side of the square
  const bodies = [], roofs = [], windows = [];
  const cabins = [[-9, -58, 0.4], [9, -62, 0]]; // (the houses round the square are world.js's)
  for (const [x, z, ry] of cabins) {
    const w = 4 + Math.abs(x % 3), d = 3.6, h = 2.8;
    bodies.push([x, h / 2, z, w, h, d, ry, 0, 0xa8703a]);
    bodies.push([x + 1.1, h + 1.6, z, 0.6, 1.4, 0.6, ry, 0, 0x6a4422]);
    roofs.push([x, h + 0.75, z, w + 0.6, 0.35, d * 0.62, ry, 0.0, 0xffffff]);
    roofs.push([x, h + 0.45, z + 0.95, w + 0.6, 0.3, d * 0.5, ry, 0, 0xeef4ff]);
    roofs.push([x, h + 0.45, z - 0.95, w + 0.6, 0.3, d * 0.5, ry, 0, 0xeef4ff]);
    roofs.push([x, h + 1.05, z, w + 0.4, 0.3, d * 0.3, ry, 0, 0xffffff]);
    const face = x < 0 ? 1 : -1; // windows look onto the square
    windows.push([x + face * (w / 2 + 0.02), 1.5, z - 0.8, 0.06, 0.8, 0.7, ry, 0, 0xffc46a], [x + face * (w / 2 + 0.02), 1.5, z + 0.8, 0.06, 0.8, 0.7, ry, 0, 0xffb050]);
  }
  inst(flat(0xffffff), bodies);
  inst(flat(0xffffff, { roughness: 0.6 }), roofs);
  inst(glow(0xffffff, 2.2), windows);
  // the Christmas tree in the square, with a star and lights
  const tree = [], lights = [];
  tree.push([0, 0.9, -34, 0.9, 1.8, 0.9, 0, 0, 0x6a4422]);
  for (let k = 0; k < 6; k++) {
    const s = 6 - k * 0.95;
    tree.push([0, 2.1 + k * 1.35, -34, s, 1.3, s, k * 0.4, 0, k % 2 ? 0x1f6b4a : 0x2a8a5a]);
    tree.push([0, 2.8 + k * 1.35, -34, s * 0.9, 0.18, s * 0.9, k * 0.4, 0, 0xffffff]);
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + k;
      lights.push([Math.cos(a) * s * 0.5, 2.0 + k * 1.35, -34 + Math.sin(a) * s * 0.5, 0.26, 0.26, 0.26, 0, 0, hues[(j + k) % hues.length]]);
    }
  }
  inst(flat(0xffffff), tree);
  lights.push([0, 10.6, -34, 0.9, 0.9, 0.9, 0.78, 0.78, 0xffd25a]);
  inst(glow(0xffffff, 2.6), lights);
  return g;
}

// ------------------------------------------------ HUD icons
export const ICON = {
  drop: '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 2C12 2 3 14 3 21a9 9 0 0 0 18 0C21 14 12 2 12 2Z" fill="#3d8bff" stroke="#0b1022" stroke-width="2.6" stroke-linejoin="round"/><path d="M7.5 21.5a4.6 4.6 0 0 0 3.6 4.4" stroke="#cfe4ff" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>',
  heart: '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20.5 3.2 12A5.3 5.3 0 0 1 12 4.6 5.3 5.3 0 0 1 20.8 12Z" stroke="#0b1022" stroke-width="2.6" stroke-linejoin="round"/><path d="M6.5 8.6a2.6 2.6 0 0 1 2.4-1.6" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  magnet: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v9a2 2 0 0 0 4 0V3h5v9A7 7 0 0 1 5 12Z" fill="#e0283a" stroke="#0b1022" stroke-width="2.2" stroke-linejoin="round"/><path d="M5 3h5v4H5zM14 3h5v4h-5z" fill="#eef4ff" stroke="#0b1022" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  board: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="8.5" width="20" height="7" rx="3.5" fill="#ffc52e" stroke="#0b1022" stroke-width="2.2"/><path d="M8 12h8" stroke="#fff6d0" stroke-width="2.2" stroke-linecap="round"/></svg>',
  sneak: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="3" width="21" height="5.500" rx="2.700" fill="#4aa8ff" stroke="#0b1022" stroke-width="2"/><path d="M4 11h6M4 14.500h6M4 18h6M14 11h6M14 14.500h6M14 18h6" stroke="#0b1022" stroke-width="5" stroke-linecap="round"/><path d="M4 11h6M4 14.500h6M4 18h6M14 11h6M14 14.500h6M14 18h6" stroke="#3af09a" stroke-width="2.200" stroke-linecap="round"/></svg>',
  jet: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8q0-5 3-5t3 5v8H5ZM13 8q0-5 3-5t3 5v8h-6Z" fill="#7fe8ff" stroke="#0b1022" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 17h4l-2 5ZM14 17h4l-2 5Z" fill="#ffb02e" stroke="#0b1022" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  x2: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1 3 3.6 4.7-.5.2 4.7L23.500 12l-3.600 3.200-.2 4.700-4.700-.5L12 23l-3-3.600-4.700.5-.2-4.700L.500 12l3.600-3.200.2-4.700L9 4.600Z" fill="#ffd25a" stroke="#0b1022" stroke-width="1.800"/><text x="12" y="16" text-anchor="middle" font-family="Lilita One, sans-serif" font-size="10.500" fill="#0b1022">2×</text></svg>',
  house: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8v10H3Z" fill="#a8703a" stroke="#0b1022" stroke-width="2.2" stroke-linejoin="round"/><path d="M2 11.5 12 3l10 8.5" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="7" fill="#ffd25a"/></svg>',
};

// ------------------------------------------------ lettering
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const toTexture = (THREE, c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/** a fat sticker letter or two on a coloured tile, for the pick-ups that are words */
export function tileTexture(THREE, text, bg, fg = '#ffffff') {
  const [c, g] = canvas(128, 128);
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.strokeRect(5, 5, 118, 118);
  g.font = `${text.length > 1 ? 74 : 100}px "Lilita One", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#0b1022'; g.strokeText(text, 64, 70);
  g.fillStyle = fg; g.fillText(text, 64, 70);
  return toTexture(THREE, c);
}

/** four pieces of graffiti for the sides of the carriages, one above the other on a clear sheet */
export function graffitiTexture(THREE) {
  const [c, g] = canvas(512, 512);
  const TAGS = [['LOFI', '#7fe8ff', '#2f6fe8', '#ff4ab0'], ['SUI', '#ffffff', '#3d8bff', '#0b1022'], ['YETI', '#ffe45a', '#ff7a2e', '#7a2ae0'], ['BRRR!', '#c8ffb0', '#2ac890', '#0b3a5a']];
  TAGS.forEach(([word, a, b, edge], i) => {
    const y = i * 128;
    g.save(); g.beginPath(); g.rect(0, y, 512, 128); g.clip();
    g.fillStyle = edge; g.globalAlpha = 0.9; // a cloud of paint behind it
    for (let k = 0; k < 11; k++) { g.beginPath(); g.ellipse(50 + k * 41, y + 64 + (k % 2 ? 9 : -9), 42, 40, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    g.translate(256, y + 68); g.rotate(-0.04); g.transform(1, 0, -0.14, 1, 0, 0);
    g.font = '104px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 22; g.strokeStyle = '#0b1022'; g.strokeText(word, 4, 4);
    g.lineWidth = 11; g.strokeStyle = '#ffffff'; g.strokeText(word, 0, 0);
    const f = g.createLinearGradient(0, -44, 0, 44); f.addColorStop(0, a); f.addColorStop(1, b);
    g.fillStyle = f; g.fillText(word, 0, 0);
    g.restore();
  });
  return toTexture(THREE, c);
}
