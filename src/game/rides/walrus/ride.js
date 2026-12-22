// Walrus Fishing, the ride: a frozen grotto under the hill. A dark lake lit
// by glowing crystals and a shaft of daylight from a crack in the roof,
// ice floes drifting, snow falling through the light. Lofi and the Walrus
// sit in a little wooden boat; Lofi casts, the Walrus comments. The rules
// are in fishing.js; this draws them and runs the HUD.
// Friends fishing at the same time (../party.js) are out on the lake too:
// a boat each, with a Walrus of their own, casting and landing live.
import game, { FISH, RARITY, SESSION } from './fishing.js';
import { fishCanvas, fishMesh, drawWalrusFace } from './art.js';
import { mateYeti, mateColor, mateTag } from '../party.js';

export { game };

const DEX = 'lofiglow.fishdex.v1';
const SAY = {
  intro: ['Hold SPACE to charge, let go to cast. I\'ll be judging.', 'Big ones live far out. Cast hard!'],
  cast: ['Nice throw!', 'Into the deep!', 'Ooh, that\'s a long one.', 'Smooth.'],
  far: ['Way out there! Legend waters.', 'That\'s where the big boys swim.'],
  bite: ['BITE! NOW!', 'Strike, strike, STRIKE!', 'It\'s on!'],
  early: ['Patience, yeti.', 'Too early, buddy.', 'Wait for the dunk!'],
  missed: ['Ooh, it got away.', 'Snooze, you lose.', 'Faster next time!'],
  thrash: ['It\'s fighting!', 'Easy... easy...', 'Watch the line!'],
  snap: ['Line\'s gone! Gentler next time.', 'Too tight, too tight!', 'RIP that lure.'],
  escaped: ['It swam off. Keep the line tight.', 'Slack line, free fish.'],
  junk: ['A boot. Classic.', 'Recycling counts too!', 'Treasure... sort of.'],
  common: ['Dinner!', 'Cute one.', 'Into the bucket.', 'Nice!'],
  rare: ['WHOA. Look at that!', 'The Fishdex is gonna love this.', 'Now we\'re fishing!'],
  epic: ['NO WAY. That\'s a monster!', 'I need a bigger boat.'],
  legendary: ['...is that... THE legend?!', 'I\'ve waited my whole life for this!'],
  end: ['Time\'s up! Good haul.', 'Let\'s weigh the bucket.'],
};
const say = (k) => { const a = SAY[k]; return a[Math.floor(Math.random() * a.length)]; };
const kg = (g) => (g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${g} g`);

export function mount(ctx, { el, sfx, party }) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071c2a);
  scene.fog = new THREE.FogExp2(0x0b2a3c, 0.03);
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.3, 220);
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...o });
  const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const disposables = [];

  // ------------------------------------------------ light
  scene.add(new THREE.HemisphereLight(0x9fe8ff, 0x0a1a2a, 1.25));
  const key = new THREE.DirectionalLight(0xdff4ff, 1.4);
  key.position.set(-6, 18, 10);
  scene.add(key);
  const lantern = new THREE.PointLight(0xffb860, 6, 9, 1.6);
  scene.add(lantern);

  // ------------------------------------------------ the grotto: voxel walls round the lake, a dark roof
  const rand = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
  {
    const rocks = [];
    for (let k = 0; k < 150; k++) {
      const a = (k / 150) * Math.PI * 2, r = 30 + rand() * 6, h = 8 + rand() * 16;
      for (let y = 0; y < h; y += 2.2) rocks.push([Math.sin(a) * (r + y * 0.12), y + 1, Math.cos(a) * (r + y * 0.12), 2.4 + rand() * 1.4]);
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(geo, flat(0xffffff, { roughness: 0.9 }), rocks.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color(), E = new THREE.Euler();
    rocks.forEach(([x, y, z, s], i) => {
      M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(0, rand() * 3, 0)), new THREE.Vector3(s, s * 0.9, s));
      mesh.setMatrixAt(i, M);
      mesh.setColorAt(i, col.setHSL(0.58 + rand() * 0.04, 0.25, 0.22 + (y / 40) * 0.25 + rand() * 0.06));
    });
    scene.add(mesh);
    const roof = new THREE.Mesh(new THREE.SphereGeometry(48, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), flat(0x0d2232, { side: THREE.BackSide }));
    roof.scale.y = 0.55;
    scene.add(roof);
    // icicles hanging from the roof
    const ice = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 5), flat(0xbfe8ff, { roughness: 0.25, emissive: 0x1a4a66 }), 90);
    for (let k = 0; k < 90; k++) {
      const a = rand() * Math.PI * 2, r = 8 + rand() * 30, len = 1.5 + rand() * 5;
      const y = Math.sqrt(Math.max(0, 1 - (r / 48) ** 2)) * 48 * 0.55;
      M.compose(new THREE.Vector3(Math.sin(a) * r, y - len / 2, Math.cos(a) * r), Q.setFromEuler(E.set(Math.PI, 0, 0)), new THREE.Vector3(1, len, 1));
      ice.setMatrixAt(k, M);
    }
    scene.add(ice);
    // glowing crystals on the walls: they light the grotto (and bloom)
    const cryst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), glow(0xffffff), 70);
    const hues = [0x5fe8ff, 0xb06ae0, 0xff7ab8, 0x7fffd0];
    for (let k = 0; k < 70; k++) {
      const a = (k / 70) * Math.PI * 2 + rand() * 0.08, r = 28 + rand() * 3, y = 1 + rand() * 9, s = 0.5 + rand() * 1.3;
      M.compose(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), Q.setFromEuler(E.set(rand(), rand() * 3, rand() * 0.6)), new THREE.Vector3(s * 0.55, s * 1.6, s * 0.55));
      cryst.setMatrixAt(k, M);
      cryst.setColorAt(k, col.set(hues[k % 4]));
    }
    scene.add(cryst);
    // a shaft of daylight through a crack in the roof, out over the lake
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 7, 26, 24, 1, true), glow(0xdff6ff, { transparent: true, opacity: 0.075, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    shaft.position.set(3, 13, 20);
    shaft.rotation.z = -0.08;
    scene.add(shaft);
  }

  // ------------------------------------------------ the lake
  const water = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uSun: { value: new THREE.Vector3(3, 0, 20) } },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform float uT; uniform vec3 uSun;
      float n(vec2 p) { return sin(p.x) * sin(p.y); }
      void main() {
        vec2 p = vW.xz;
        float w = n(p * 0.7 + uT * 0.6) * 0.5 + n(p * 1.7 - uT * 0.9) * 0.3 + n(p * 3.1 + vec2(uT, -uT)) * 0.2;
        float d = length(vW.xz - uSun.xz);
        vec3 deep = vec3(0.02, 0.12, 0.2), shallow = vec3(0.06, 0.36, 0.48);
        vec3 col = mix(deep, shallow, smoothstep(30.0, 0.0, length(vW.xz)) * 0.6 + w * 0.12);
        col += vec3(0.75, 0.95, 1.0) * smoothstep(7.0, 0.0, d) * (0.25 + 0.2 * w);
        col += vec3(0.4, 0.95, 1.0) * pow(max(w, 0.0), 6.0) * 0.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(36, 48).rotateX(-Math.PI / 2), water);
  scene.add(lake);
  const floes = [];
  for (let k = 0; k < 14; k++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(1 + rand() * 2.5, 0.25, 1 + rand() * 2), flat(0xeaf6ff, { roughness: 0.4 }));
    const a = rand() * Math.PI * 2, r = 9 + rand() * 18;
    f.position.set(Math.sin(a) * r, 0.05, Math.cos(a) * r + 6);
    f.rotation.y = rand() * 3;
    scene.add(f);
    floes.push({ f, ph: rand() * 6 });
  }

  // ------------------------------------------------ the boat, Lofi, the Walrus, the rod
  const boat = new THREE.Group();
  scene.add(boat);
  const wood = flat(0xa8703a), dark = flat(0x6a4422), trim = flat(0xd89a50);
  // a hollow rowboat: a keel of stacked planks, a floor sunk inside, plank
  // walls round it with a trim on top, two thwarts and the oars shipped.
  // No two faces share a plane, so nothing flickers as the boat rocks.
  const part = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); boat.add(b); return b; };
  for (let k = 0; k < 3; k++) part(1.9 - (2 - k) * 0.22, 0.2, 4.0 - (2 - k) * 0.3, k % 2 ? dark : wood, 0, 0.1 + k * 0.19, 0);
  part(1.82, 0.08, 3.86, flat(0x5a3418), 0, 0.6, 0); // the floor
  for (const sx of [-1, 1]) {
    part(0.16, 0.24, 4.3, wood, sx * 1.04, 0.66, 0); // two strakes per side, the upper one proud
    part(0.16, 0.26, 4.36, dark, sx * 1.1, 0.9, 0);
    part(0.3, 0.07, 4.44, trim, sx * 1.1, 1.065, 0);
  }
  part(2.3, 0.5, 0.16, wood, 0, 0.8, -2.1); // the transom
  part(2.5, 0.07, 0.3, trim, 0, 1.065, -2.1);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.5, 4, 1), wood);
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  bow.scale.set(1, 1, 0.5);
  bow.position.set(0, 0.62, 2.85);
  boat.add(bow);
  part(0.12, 0.6, 0.12, trim, 0, 1.0, 3.45); // the stem post
  for (const z of [-1.1, 0.8]) part(1.9, 0.1, 0.42, trim, 0, 0.86, z);
  for (const sx of [-1, 1]) { // the oars, shipped along the gunwales
    const oar = new THREE.Group();
    oar.position.set(sx * 1.16, 1.13, 0.4);
    oar.rotation.set(0, sx * 0.06, 0);
    const loom = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 3.2), trim);
    loom.position.z = -0.9;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.8), wood);
    blade.position.z = -2.7;
    oar.add(loom, blade);
    boat.add(oar);
    part(0.08, 0.16, 0.08, flat(0x8a93a8, { metalness: 0.4, roughness: 0.4 }), sx * 1.24, 1.15, -0.2);
  }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), dark);
  post.position.set(0.85, 1.6, -1.9);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.3), glow(0xffd27a));
  lamp.position.set(0.85, 2.45, -1.9);
  boat.add(post, lamp);
  // the catch bucket, wooden with iron bands, by the Walrus
  const bucket = new THREE.Group();
  bucket.position.set(0.55, 0.64, 1.65);
  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.46, 8), trim);
  pail.position.y = 0.23;
  bucket.add(pail);
  for (const y of [0.08, 0.38]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(y > 0.2 ? 0.296 : 0.262, y > 0.2 ? 0.296 : 0.262, 0.05, 8), flat(0x4a5060, { metalness: 0.4 })); band.position.y = y; bucket.add(band); }
  const water2 = new THREE.Mesh(new THREE.CircleGeometry(0.26, 8).rotateX(-Math.PI / 2), flat(0x2a7a9a, { roughness: 0.3 }));
  water2.position.y = 0.42;
  bucket.add(water2);
  boat.add(bucket);
  // the camera looks at the boat from the front quarter, so you see both faces and the lake beyond
  const lofiAt = new THREE.Vector3(-0.5, 0.62, 0.7), walrusAt = new THREE.Vector3(0.55, 0.68, -0.75), WALRUS_YAW = -1.15;
  let lofi = null, walrus = null, walrusFor = null; // (walrusFor: a Walrus for each friend's boat)
  ctx.loadGLB('lofi.glb').then((g) => { lofi = g.scene.clone(true); lofi.scale.setScalar(0.82); lofi.position.copy(lofiAt); boat.add(lofi); ctx.dressLofi?.(lofi); }).catch(() => {});
  walrusFor = ctx.loadGLB('walrus.glb').then((g) => g.scene);
  walrusFor.then((w) => { walrus = w.clone(true); walrus.position.copy(walrusAt); walrus.rotation.y = WALRUS_YAW; boat.add(walrus); }).catch(() => {});
  // the rod, from Lofi's paws up and out over the bow
  const rod = new THREE.Group();
  rod.position.set(-0.35, 1.55, 1.05);
  boat.add(rod);
  const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 3.2, 6), flat(0x3a2414));
  rodMesh.position.y = 1.6;
  rod.add(rodMesh);
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), flat(0xd8283a));
  reel.rotation.z = Math.PI / 2;
  reel.position.set(0.08, 0.35, 0);
  rod.add(reel);
  const tipLocal = new THREE.Vector3(0, 3.2, 0);
  rod.rotation.x = 0.55;
  rod.name = 'rod';
  const bareBoat = boat.clone(true); // the boat before anyone is aboard: friends row up in copies of it
  // the line and the bobber
  const LINE_N = 24;
  const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE_N * 3), 3));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.85 }));
  line.frustumCulled = false;
  scene.add(line);
  const bobber = new THREE.Group();
  const bTop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow(0xff3a4a));
  const bBot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), flat(0xffffff));
  bobber.add(bTop, bBot);
  scene.add(bobber);
  // the bait: a hook with a wriggly worm, hanging off the rod until the cast
  const bait = new THREE.Group();
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 4, 10, Math.PI * 1.3), flat(0xc8d0dc, { metalness: 0.6, roughness: 0.3 }));
  hook.rotation.z = Math.PI * 0.85;
  hook.position.y = -0.06;
  bait.add(hook);
  const worm = [];
  for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.075), flat(k % 2 ? 0xff8aa8 : 0xff6a90)); bait.add(w); worm.push(w); }
  scene.add(bait);
  const mid = new THREE.Vector3();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 24).rotateX(-Math.PI / 2), glow(0xdff6ff, { transparent: true, opacity: 0 }));
  scene.add(ring);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x020a12, transparent: true, opacity: 0 }));
  shadow.scale.set(1.6, 1, 0.7);
  scene.add(shadow);

  // ------------------------------------------------ friends on the lake, a boat and a Walrus each
  // each tells the others [phase, charge, distance, reeled in, tension, where the line went in, score, catches, last fish, grams]
  const PHASES = ['aim', 'charge', 'fly', 'wait', 'bite', 'reel', 'catch', 'snap'];
  const SPOTS = [[8.6, 3.4, 0.2], [-5.2, 15, -0.2], [12.5, 15.5, 0.12]]; // x, z, heading: in view, clear of your own line
  const friends = new Map();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  const rowUp = (m, spot) => {
    const at = new THREE.Group(), b = bareBoat.clone(true), paint = flat(mateColor(THREE, m).getHex());
    at.rotation.y = SPOTS[spot][2];
    b.traverse((o) => { if (o.isMesh && o.material === trim) o.material = paint; }); // the trim in their colour
    const yeti = mateYeti(ctx, m), tag = mateTag(ctx, m, 2.4);
    yeti.scale.setScalar(0.82);
    yeti.position.copy(lofiAt);
    tag.position.set(0, 3.7, 0);
    b.add(yeti);
    const f = { at, b, yeti, spot, rod: b.getObjectByName('rod'), n: 0, d: null, ph: 'aim', since: 0, in: 0, tight: 0, row: 0, walrus: null, fish: null, wob: spot * 2.1 };
    walrusFor.then((w) => { f.walrus = w.clone(true); f.walrus.position.copy(walrusAt); f.walrus.rotation.y = WALRUS_YAW; b.add(f.walrus); }).catch(() => {});
    f.geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
    f.line = new THREE.Line(f.geo, line.material);
    f.line.frustumCulled = false;
    f.bob = bobber.clone(true);
    at.add(b, tag, f.line, f.bob);
    scene.add(at);
    return f;
  };
  const updateFriends = (dt, t) => {
    for (const [id, f] of friends) if (!party.mates.has(id)) { scene.remove(f.at); friends.delete(id); }
    for (const [id, m] of party.mates) {
      let f = friends.get(id);
      if (!f) {
        const taken = new Set([...friends.values()].map((x) => x.spot)), spot = SPOTS.findIndex((_, k) => !taken.has(k));
        if (spot < 0) continue;
        f = rowUp(m, spot);
        friends.set(id, f);
      }
      if (m.d && m.n !== f.n) {
        const ph = PHASES[m.d[0]] || 'aim';
        if (ph !== f.ph) { f.ph = ph; f.since = 0; if (ph === 'reel') f.in = m.d[3]; }
        f.n = m.n; f.d = m.d;
        if (ph === 'catch' && !f.fish && FISH[m.d[8]]) { f.fish = fishMesh(THREE, FISH[m.d[8]], Math.min(2.2, 0.55 + Math.sqrt(m.d[9] / 1000) * 0.35)); f.at.add(f.fish); }
      }
      f.since += dt;
      const ph = m.st === 'play' && f.d ? f.ph : 'aim', d = f.d || [0, 0, 10, 0, 0, 0], ease = 1 - Math.exp(-dt * 8);
      if (ph !== 'catch' && f.fish) { f.at.remove(f.fish); f.fish.geometry.dispose(); f.fish = null; }
      // they row in from the dark the first time
      f.row = Math.min(1, f.row + dt / 2.6);
      const out = (1 - f.row) ** 3 * 14, [sx, sz] = SPOTS[f.spot];
      f.at.position.set(sx + Math.sign(sx) * out, 0, sz + out * 0.4);
      f.b.position.y = Math.sin(t * 1.1 + f.wob) * 0.06;
      f.b.rotation.z = Math.sin(t * 0.9 + f.wob) * 0.03;
      f.in += (d[3] - f.in) * ease;
      f.tight += ((ph === 'reel' ? d[4] : 0) - f.tight) * ease;
      const lean = ph === 'charge' ? 0.15 - d[1] * 0.5 : ph === 'reel' ? 0.75 + f.tight * 0.25 : ph === 'fly' ? 1 : 0.55;
      f.rod.rotation.x += (lean - f.rod.rotation.x) * Math.min(1, dt * 10);
      const joy = ph === 'catch' ? 1 : 0;
      f.yeti.position.y = lofiAt.y + joy * Math.abs(Math.sin(t * 9)) * 0.1;
      f.yeti.userData.tick(t);
      if (f.walrus) { f.walrus.rotation.y = WALRUS_YAW + Math.sin(t * 0.6 + f.wob) * 0.08 + joy * Math.sin(t * 12) * 0.12; f.walrus.position.y = walrusAt.y + joy * Math.abs(Math.sin(t * 10)) * 0.08; }
      // the line, in the frame of their spot on the lake
      f.rod.updateWorldMatrix(true, false);
      const from = f.at.worldToLocal(vA.copy(tipLocal).applyMatrix4(f.rod.matrixWorld)), to = vB;
      if (ph === 'aim' || ph === 'charge' || ph === 'snap') to.set(from.x, from.y - 1.15, from.z);
      else if (ph === 'fly') { const k = Math.min(1, f.since / 0.6); to.set(from.x + (d[5] - from.x) * k, from.y * (1 - k) + Math.sin(k * Math.PI) * (2 + d[2] * 0.35), from.z + (3 + d[2] - from.z) * k); }
      else if (ph === 'reel' || ph === 'catch') to.set(d[5] * (1 - f.in) + Math.sin(t * 3) * 0.4, -0.12, (3 + d[2]) * (1 - f.in) + 3 * f.in);
      else to.set(d[5], Math.sin(t * 2.4) * 0.04 - (ph === 'bite' ? 0.22 : 0), 3 + d[2]);
      f.bob.visible = f.line.visible = ph !== 'catch';
      f.bob.position.copy(to);
      const sag = (1 - (ph === 'reel' ? f.tight : ph === 'wait' || ph === 'bite' ? 0.15 : 1)) * Math.min(3, from.distanceTo(to) * 0.18), arr = f.geo.attributes.position.array;
      for (let i = 0; i < 12; i++) { const k = i / 11; arr[i * 3] = from.x + (to.x - from.x) * k; arr[i * 3 + 1] = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * sag; arr[i * 3 + 2] = from.z + (to.z - from.z) * k; }
      f.geo.attributes.position.needsUpdate = true;
      // the catch leaps out and hangs over the boat
      if (f.fish) {
        const k = Math.min(1, f.since / 0.8);
        f.fish.position.set(-0.2 * k, 3 * k + Math.sin(k * Math.PI) * 2.2, 4 - 3.2 * k);
        f.fish.rotation.y = Math.PI / 2 + t * 1.4 * k;
      }
    }
  };
  // the fish that leaps out on a catch
  let leaper = null, leapT = 0;
  // snow drifting down the shaft of light, and specks of glow over the water
  const SNOW = 260;
  const snowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(SNOW * 3), 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false }));
  const flakes = Array.from({ length: SNOW }, () => [rand() * 12 - 3, rand() * 24, rand() * 12 + 14, 0.4 + rand() * 0.8]);
  scene.add(snow);
  const splashGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3));
  const splash = new THREE.Points(splashGeo, new THREE.PointsMaterial({ color: 0xcff4ff, size: 0.14, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(splash);
  const drops = Array.from({ length: 60 }, () => [0, -10, 0, 0, 0, 0]);
  let splashT = 9;
  const doSplash = (at, power = 1) => {
    splashT = 0;
    for (const d of drops) { const a = Math.random() * 6.28, v = (0.8 + Math.random() * 1.6) * power; d.splice(0, 6, at.x, 0.1, at.z, Math.cos(a) * v, 2 + Math.random() * 3 * power, Math.sin(a) * v); }
  };

  // ------------------------------------------------ the HUD
  el.innerHTML = `
    <div class="wf-buddy"><canvas width="96" height="90"></canvas><div class="wf-say"></div></div>
    <div class="wf-log"><b>BUCKET</b><ul></ul><button type="button" class="wf-dexbtn"><kbd>F</kbd> Fishdex <span></span></button></div>
    <div class="wf-center"><div class="wf-bang">!</div><div class="wf-msg"></div></div>
    <div class="wf-power hidden"><span>CAST POWER</span><div class="bar"><i></i><em></em></div><div class="zones"><span>near</span><span>deep</span><span>legend waters</span></div></div>
    <div class="wf-reel hidden"><div class="lbl"><span>LINE TENSION</span><span class="tip"></span></div><div class="tension"><i class="slack"></i><i class="sweet"></i><i class="danger"></i><b></b></div><div class="lbl"><span>REEL IT IN</span><span class="fishname"></span></div><div class="progress"><i></i></div></div>
    <div class="wf-card hidden"></div>
    <div class="wf-hint"></div>
    <div class="ride-panel wf-dex hidden"></div>`;
  const q = (s) => el.querySelector(s);
  drawWalrusFace(q('.wf-buddy canvas').getContext('2d'), 0, 0, 6);
  const sayEl = q('.wf-say'), logEl = q('.wf-log ul'), bang = q('.wf-bang'), msg = q('.wf-msg'), power = q('.wf-power'), reelEl = q('.wf-reel'), card = q('.wf-card'), hint = q('.wf-hint'), dexEl = q('.wf-dex');
  let sayTimer = 0;
  const speak = (text) => { sayEl.textContent = text; sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop'); sayTimer = 4.5; };

  // the Fishdex: which fish have been caught, and the heaviest of each (kept in this browser)
  let dex = {};
  try { dex = JSON.parse(localStorage.getItem(DEX) || '{}'); } catch {}
  const saveDex = () => { try { localStorage.setItem(DEX, JSON.stringify(dex)); } catch {} };
  const dexCount = () => FISH.filter((f) => dex[f.id]).length;
  const renderDexBtn = () => { q('.wf-dexbtn span').textContent = `${dexCount()}/${FISH.length}`; };
  renderDexBtn();
  q('.wf-dexbtn').addEventListener('click', () => togglePanel());
  function renderDex() {
    dexEl.innerHTML = `<header><b>FISHDEX</b><span>${dexCount()} of ${FISH.length} caught · <kbd>F</kbd> or <kbd>ESC</kbd> to close</span></header><div class="grid"></div>`;
    const grid = dexEl.querySelector('.grid');
    for (const f of FISH) {
      const got = dex[f.id], r = RARITY[f.rarity];
      const cell = document.createElement('div');
      cell.className = `cell${got ? '' : ' unknown'}`;
      cell.style.setProperty('--rar', r.color);
      cell.append(fishCanvas(f, 96, 54, { silhouette: !got }));
      cell.insertAdjacentHTML('beforeend', `<b>${got ? f.name : '???'}</b><small>${r.label}${got ? ` · best ${kg(got.best)}` : ''}</small>`);
      grid.append(cell);
    }
  }
  function togglePanel(on = dexEl.classList.contains('hidden')) {
    if (on) renderDex();
    dexEl.classList.toggle('hidden', !on);
    return true;
  }

  const showPhase = (s, phase) => {
    const p = phase === 'play' ? s.phase : phase;
    power.classList.toggle('hidden', p !== 'charge');
    reelEl.classList.toggle('hidden', p !== 'reel');
    hint.innerHTML = {
      intro: '<kbd>SPACE</kbd> start fishing · <kbd>F</kbd> Fishdex · <kbd>ESC</kbd> leave',
      aim: 'Hold <kbd>SPACE</kbd> to charge a cast',
      charge: 'Let go of <kbd>SPACE</kbd> to cast · further out, rarer fish',
      fly: 'There it goes…',
      wait: 'Wait for the bobber to dunk… then <kbd>SPACE</kbd>!',
      bite: '<kbd>SPACE</kbd> STRIKE!',
      reel: 'Hold <kbd>SPACE</kbd> to reel · let go when the line turns red',
      catch: 'Into the bucket!',
      snap: 'Re-tie and try again',
      result: '',
    }[p] ?? '';
  };

  // ------------------------------------------------ events from the rules
  const tip = new THREE.Vector3(), bob = new THREE.Vector3(), bobFrom = new THREE.Vector3(), bobTo = new THREE.Vector3();
  let bobX = 0, shake = 0;
  function event(e, s) {
    if (e === 'cast') { sfx.whoosh(); speak(s.power > 0.78 ? say('far') : say('cast')); bobX = (Math.random() - 0.5) * 3; bobFrom.copy(tip); bobTo.set(bobX, 0, 3 + s.distance); }
    if (e === 'plop') { sfx.pop(); doSplash(bobTo, 0.5); }
    if (e === 'nibble') sfx.tick(false);
    if (e === 'bite') { sfx.buzz(); speak(say('bite')); doSplash(bob, 0.8); bang.classList.add('on'); }
    if (e === 'hook') { sfx.thud(); bang.classList.remove('on'); q('.fishname').textContent = s.fish.rarity === 'junk' ? 'something heavy…' : `${RARITY[s.fish.rarity].label.toLowerCase()} fish!`; }
    if (e === 'early') { speak(say('early')); }
    if (e === 'missed') { bang.classList.remove('on'); speak(say('missed')); }
    if (e === 'thrash') { shake = 0.4; doSplash(bob, 1.2); if (Math.random() < 0.4) speak(say('thrash')); }
    if (e === 'snap') { sfx.buzz(); shake = 0.6; speak(say('snap')); msg.textContent = 'SNAP!'; msg.className = 'wf-msg bad on'; }
    if (e === 'escaped') { speak(say('escaped')); msg.textContent = 'IT GOT AWAY'; msg.className = 'wf-msg bad on'; }
    if (e === 'catch') {
      const { fish: f, grams, points } = s.last, r = RARITY[f.rarity];
      const fresh = !dex[f.id];
      dex[f.id] = { best: Math.max(dex[f.id]?.best || 0, grams), n: (dex[f.id]?.n || 0) + 1 };
      saveDex();
      renderDexBtn();
      speak(say(f.rarity === 'junk' ? 'junk' : f.rarity === 'legendary' ? 'legendary' : f.rarity === 'epic' ? 'epic' : f.rarity === 'rare' ? 'rare' : 'common'));
      (f.rarity === 'legendary' || f.rarity === 'epic') ? sfx.fanfare() : f.rarity === 'rare' ? sfx.goldChime() : sfx.chime();
      card.style.setProperty('--rar', r.color);
      card.innerHTML = `${fresh ? '<span class="new">NEW IN THE FISHDEX!</span>' : ''}<div class="art"></div><b>${f.name}</b><span class="rar">${r.label}</span><div class="nums"><span>${kg(grams)}</span><span>+${points}</span></div>`;
      card.querySelector('.art').append(fishCanvas(f, 220, 124));
      card.classList.remove('hidden', 'out');
      void card.offsetWidth;
      card.classList.add('in');
      const li = document.createElement('li');
      li.style.setProperty('--rar', r.color);
      li.append(fishCanvas(f, 40, 22));
      li.insertAdjacentHTML('beforeend', `<span>${f.name}</span><em>+${points}</em>`);
      logEl.prepend(li);
      while (logEl.children.length > 5) logEl.lastChild.remove();
      // the fish leaps out of the water and hangs in front of the camera
      if (leaper) scene.remove(leaper);
      leaper = fishMesh(THREE, f, Math.min(2.2, 0.55 + Math.sqrt(grams / 1000) * 0.35));
      scene.add(leaper);
      leapT = 0;
      doSplash(bob, 1.4);
    }
  }

  function updateLine(s, phase, t) {
    rod.updateMatrixWorld();
    tip.copy(tipLocal).applyMatrix4(rod.matrixWorld);
    const p = phase === 'play' ? s.phase : 'aim';
    let visible = p !== 'aim' && p !== 'charge' && p !== 'snap';
    const hang = p === 'aim' || p === 'charge';
    if (hang) { // baited and ready: the line hangs from the tip
      bob.set(tip.x + Math.sin(t * 1.3) * 0.06, tip.y - 1.15, tip.z + Math.sin(t * 0.9) * 0.05);
      visible = true;
    } else if (p === 'fly') {
      const k = Math.min(1, s.t / 36);
      bob.lerpVectors(bobFrom, bobTo, k);
      bob.y += Math.sin(k * Math.PI) * (2 + s.distance * 0.35);
    } else if (p === 'wait' || p === 'bite') {
      bob.copy(bobTo);
      bob.y = Math.sin(t * 2.4) * 0.04 + (s.nibble > 0 ? -0.08 * Math.sin(s.nibble * 0.9) : 0) + (p === 'bite' ? -0.22 - Math.sin(t * 20) * 0.05 : 0);
    } else if (p === 'reel') {
      const dist = (3 + s.distance) * (1 - s.progress) + 3 * s.progress;
      bob.set(bobX * (1 - s.progress) + Math.sin(t * 3) * s.pull * 0.6, -0.12 - s.pull * 0.12, dist);
    } else if (p === 'catch') {
      visible = leapT < 0.3;
    }
    bobber.visible = visible && p !== 'catch';
    bobber.position.copy(hang ? mid.lerpVectors(tip, bob, 0.5) : bob);
    bait.visible = hang;
    if (hang) {
      bait.position.copy(bob);
      worm.forEach((w, k) => w.position.set(Math.sin(t * 6 + k) * 0.03, -0.1 - k * 0.065, 0.02));
    }
    line.visible = visible;
    if (visible) {
      // the line sags when slack and pulls straight when tight
      const tension = hang ? 1 : p === 'reel' ? s.tension : p === 'fly' ? 0.6 : 0.15;
      const sag = (1 - tension) * Math.min(3, tip.distanceTo(bob) * 0.18);
      const arr = lineGeo.attributes.position.array;
      for (let i = 0; i < LINE_N; i++) {
        const k = i / (LINE_N - 1);
        arr[i * 3] = tip.x + (bob.x - tip.x) * k;
        arr[i * 3 + 1] = tip.y + (bob.y - tip.y) * k - Math.sin(k * Math.PI) * sag;
        arr[i * 3 + 2] = tip.z + (bob.z - tip.z) * k;
      }
      lineGeo.attributes.position.needsUpdate = true;
    }
    ring.position.set(bob.x, 0.03, bob.z);
    ring.material.opacity = p === 'wait' || p === 'bite' ? 0.35 + Math.sin(t * 4) * 0.2 : 0;
    ring.scale.setScalar(1 + ((t * 0.8) % 1) * 1.6);
    shadow.position.set(bob.x + Math.sin(t * 2) * 0.4, 0.02, bob.z + 0.6);
    shadow.material.opacity = p === 'reel' ? 0.55 : p === 'bite' ? 0.4 : 0;
  }

  const camPos = new THREE.Vector3(-5.6, 4.2, -6.4), camLook = new THREE.Vector3(0.8, 0.6, 7);
  return {
    scene, camera,
    intro() { speak(say('intro')); showPhase(null, 'intro'); msg.textContent = 'WALRUS FISHING'; msg.className = 'wf-msg title on'; },
    start(s) {
      card.classList.add('hidden');
      msg.className = 'wf-msg';
      logEl.innerHTML = '';
      showPhase(s, 'play');
      speak('Three minutes. Make them count!');
    },
    event,
    // for the others on the lake: at every turn of the fishing, and a few times a second while a line is moving
    pack(s, phase) {
      const p = phase === 'play' ? s.phase : 'aim', c = s.catches.at(-1);
      return {
        every: p === 'reel' || p === 'charge' ? 250 : 3000, key: `${p}${s.catches.length}${phase}`,
        d: [PHASES.indexOf(p), s.charge, s.distance, p === 'catch' ? 1 : s.progress, s.tension, bobX, s.score, s.catches.length, c ? FISH.findIndex((f) => f.id === c.id) : -1, c ? c.grams : 0],
      };
    },
    standings(s, phase) {
      const run = [...party.mates].filter(([, m]) => m.d).map(([id, m]) => ({ id, score: m.d[6], n: m.d[7] }));
      if (!run.length || phase === 'intro') return null;
      run.push({ id: null, score: s.score, n: s.catches.length });
      return run.sort((a, b) => b.score - a.score).map((r) => ({ id: r.id, text: `${r.score} · ${r.n} fish` }));
    },
    summary(s) {
      const best = s.catches.reduce((b, c) => (c.points > (b?.points || 0) ? c : b), null);
      const bf = best && FISH.find((f) => f.id === best.id);
      setTimeout(() => speak(say('end')), 50);
      return `<p class="rr-line">${s.catches.length} catch${s.catches.length === 1 ? '' : 'es'}${bf ? ` · best: <b style="color:${RARITY[bf.rarity].color}">${bf.name}</b> (${kg(best.grams)})` : ''} · Fishdex ${dexCount()}/${FISH.length}</p>`;
    },
    togglePanel: () => togglePanel(),
    closePanel: () => { if (dexEl.classList.contains('hidden')) return false; togglePanel(false); return true; },
    update(dt, t, s, phase) {
      water.uniforms.uT.value = t;
      // the boat rocks; the camera rides with it, shaking a little on a tight line
      boat.position.y = Math.sin(t * 1.1) * 0.06;
      boat.rotation.z = Math.sin(t * 0.9) * 0.025;
      boat.rotation.x = Math.sin(t * 0.7) * 0.015;
      lantern.position.set(0.85, 2.5 + boat.position.y, -1.9);
      for (const fl of floes) { fl.f.position.y = 0.04 + Math.sin(t * 0.8 + fl.ph) * 0.04; fl.f.rotation.y += dt * 0.01; }
      const p = phase === 'play' ? s.phase : 'aim';
      // the rod: raised while charging, bent by a tight line
      const charge = p === 'charge' ? s.charge : 0;
      const target = p === 'charge' ? 0.15 - charge * 0.5 : p === 'reel' ? 0.75 + s.tension * 0.25 : p === 'fly' ? 1.0 : 0.55;
      rod.rotation.x += (target - rod.rotation.x) * Math.min(1, dt * 10);
      rodMesh.rotation.x = p === 'reel' ? s.tension * 0.18 : 0;
      reel.rotation.x += p === 'reel' && s.tension > 0.05 ? dt * 18 : 0;
      if (walrus) { walrus.rotation.y = WALRUS_YAW + Math.sin(t * 0.6) * 0.08 + (p === 'catch' ? Math.sin(t * 12) * 0.12 : 0); walrus.position.y = walrusAt.y + (p === 'catch' ? Math.abs(Math.sin(t * 10)) * 0.08 : 0); }
      if (lofi) lofi.position.y = lofiAt.y + (p === 'catch' ? Math.abs(Math.sin(t * 9)) * 0.1 : 0);
      updateLine(s, phase, t);
      updateFriends(dt, t);
      shake = Math.max(0, shake - dt);
      const sh = shake * 0.08 + (p === 'reel' ? s.tension * s.tension * 0.03 : 0);
      camera.position.set(camPos.x + (Math.random() - 0.5) * sh, camPos.y + boat.position.y * 0.6 + (Math.random() - 0.5) * sh, camPos.z);
      camera.lookAt(camLook.x, camLook.y, camLook.z + (p === 'reel' ? -1 : 0));
      // the leaping fish
      if (leaper) {
        leapT += dt;
        const k = Math.min(1, leapT / 0.9);
        const from = bob, to = new THREE.Vector3(-3.6, 2.4, -0.4); // up and in front of the camera
        leaper.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 3, from.z + (to.z - from.z) * k);
        leaper.rotation.y = Math.PI / 2 + Math.sin(t * 6) * 0.3 * (1 - k) + (k >= 1 ? Math.sin(t * 2) * 0.25 : 0);
        leaper.rotation.z = k < 1 ? Math.sin(t * 18) * 0.4 : Math.sin(t * 8) * 0.12;
        if (p !== 'catch') { scene.remove(leaper); leaper = null; card.classList.add('out'); setTimeout(() => card.classList.add('hidden'), 260); }
      }
      // particles
      const sp = snowGeo.attributes.position.array;
      flakes.forEach((f, i) => { f[1] -= dt * f[3]; if (f[1] < 0) f[1] = 24; sp[i * 3] = f[0] + Math.sin(t * 0.5 + i) * 0.4; sp[i * 3 + 1] = f[1]; sp[i * 3 + 2] = f[2]; });
      snowGeo.attributes.position.needsUpdate = true;
      splashT += dt;
      const dp = splashGeo.attributes.position.array;
      drops.forEach((d, i) => { d[4] -= 9.8 * dt; d[0] += d[3] * dt; d[1] += d[4] * dt; d[2] += d[5] * dt; dp[i * 3] = d[0]; dp[i * 3 + 1] = Math.max(-1, d[1]); dp[i * 3 + 2] = d[2]; });
      splashGeo.attributes.position.needsUpdate = true;
      splash.material.opacity = Math.max(0, 1 - splashT * 1.4);
      // the HUD
      showPhase(s, phase);
      if (p === 'charge') {
        q('.wf-power .bar i').style.width = `${s.charge * 100}%`;
        q('.wf-power .bar em').style.left = `${s.charge * 100}%`;
      }
      if (p === 'reel') {
        q('.wf-reel .tension b').style.left = `${Math.min(1, s.tension) * 100}%`;
        q('.wf-reel .progress i').style.width = `${Math.min(1, s.progress) * 100}%`;
        const tipTxt = s.tension > 0.8 ? 'TOO TIGHT!' : s.tension > 0.35 ? 'sweet spot' : 'slack';
        const tipEl = q('.wf-reel .tip');
        tipEl.textContent = tipTxt;
        tipEl.className = `tip ${s.tension > 0.8 ? 'bad' : s.tension > 0.35 ? 'ok' : ''}`;
      }
      if (p !== 'bite') bang.classList.remove('on');
      if (p !== 'snap' && phase === 'play' && msg.classList.contains('bad')) msg.className = 'wf-msg';
      if (sayTimer > 0 && (sayTimer -= dt) <= 0) sayEl.classList.remove('pop');
      if (phase === 'result') { power.classList.add('hidden'); reelEl.classList.add('hidden'); }
    },
    dispose() {
      el.innerHTML = '';
      scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) { o.geometry?.dispose(); } });
      for (const d of disposables) d.dispose?.();
    },
  };
}

export { SESSION };
