// The Water Express: a train from Lofiland to where the gifts become water.
//
// A steam engine and a coach wait at a platform east of Lofi's cave. Board it
// and it pulls out north, over the level crossing on the loop walk (its lights
// flash) and into a tunnel in the ice cliff, and comes out in the Thar desert
// at Umerkot, Sindh: mud-brick houses, the Lofi × Tayaba solar water facility
// with its taps, clay pots and green H2O Wheels, then a gallery of the
// Foundation's own photos from Umerkot, Kharan and Jacobabad, then a village
// with a borehole like the Foundation's in Ghana, Nigeria and Niger. Back
// through the tunnel, the gift card opens: this is where a gift goes.
//
// The train, the rails and the crossing are CC0 / CC-BY assets (CREDITS.md);
// the photos are Lofi Foundation's (lofifoundation.com). The desert is built
// the first time someone rides, far under the park (it has a sky of its own),
// and hidden again after, so it costs the park nothing.
import { labelSprite } from './util.js';
import { whoosh, chime } from './audio.js';

const S = 1.3; // the Kenney rails' scale to Lofiland's (Lofi is ~1.9 m)
const TS = 0.8; // the Quaternius engine and coach (modelled in metres, 8 m long) at Lofiland's size
const NOSE = -1; // the engine model's nose (its cowcatcher) points along its -x
const DES = new Float32Array([0, -120, 0]); // where the desert is built
const PHOTOS = [
  ['photo-1.jpg', 'H2O Wheels in action', 'Umerkot, Sindh, Pakistan'],
  ['photo-2.jpg', 'Killi Shaheedabad H2O Solar Facility', 'Kharan, Balochistan: first-ever clean water for 1,100 people'],
  ['photo-3.jpg', 'Arbab Khan Lashari facility going up', 'Jacobabad, Sindh: built in record time'],
  ['photo-4.jpg', 'Ramzan Rajar Makhiyaro', 'Umerkot, Sindh: 1,400 people a day'],
  ['photo-5.jpg', 'Dhak Mandhal: water 24/7', 'Umerkot, Sindh: children at school, not walking for water'],
  ['photo-6.jpg', 'Lofi × Tayaba H2O Solar Facility', 'certified for water quality'],
];
const VILLAGES = 'Agbeka · Akonko · Ayisu · Bagadaje · Ishabiyi · Shinde · Maradi';

export function createWaterExpress(ctx, fun) {
  const { THREE, world, player } = ctx;
  const R = world.rail;
  if (!R) return { update() {}, get riding() { return false; } };
  const scene = ctx.scene;
  const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true, ...o });
  const lit = (c, k = 1.6, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, ...o });
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const redraw = () => { draw(g, w, h); tex.needsUpdate = true; };
    redraw();
    document.fonts?.load('400 60px "Lilita One"').catch(() => {}).then(redraw);
    return tex;
  };
  const load = (f) => ctx.loadGLB(`train/${f}`).then((g) => { g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; });
  const glbs = Promise.all(['locomotive.glb', 'carriage.glb', 'railroad-straight.glb', 'crossing.glb'].map(load)); // the Quaternius train in its own colours

  // ------------------------------------------------ in the park (the bay east of Lofi's cave)
  const park = new THREE.Group();
  scene.add(park);
  const RZ = R.z, LEN = 4 * S; // a rail piece runs 4 kit units (its mesh spans z 0..4)
  const parked = { engine: R.platform.x0 + 3.0, coach: R.platform.x0 + 9.6 }; // the engine's middle, nose west at the crossing's edge
  const train = new THREE.Group(); // the engine and the coach, nose west (-x); it slides along x
  park.add(train);
  let engine = null, coach = null;
  const flashers = [];
  const puffs = [];
  glbs.then(([eng, coa, rail, cross]) => {
    engine = eng.clone(true);
    engine.scale.setScalar(TS);
    engine.rotation.y = NOSE > 0 ? Math.PI : 0; // nose to -x
    engine.position.set(parked.engine, 0.14, RZ);
    coach = coa.clone(true);
    coach.scale.setScalar(TS);
    coach.rotation.y = NOSE > 0 ? Math.PI : 0;
    coach.position.set(parked.coach, 0.14, RZ);
    train.add(engine, coach);
    // the rails, from the buffer stop west into the tunnel
    for (let x = R.x1; x > R.x0 - LEN; x -= LEN) {
      const r = rail.clone(true);
      r.scale.setScalar(S);
      r.rotation.y = -Math.PI / 2;
      r.position.set(x - S, S - 0.02, RZ);
      park.add(r);
    }
    // the level crossing where the walk crosses the line: a signal each side, facing the walk, the booms across it
    for (const [sz, rot] of [[-2.4, 0], [2.4, Math.PI]]) {
      const c = cross.clone(true);
      c.scale.setScalar(2.6);
      c.position.set(R.crossingX + (sz > 0 ? -1.1 : 1.1), 0.44 * 2.6, RZ + sz);
      c.rotation.y = rot;
      park.add(c);
      for (const lx of [-0.28, 0.28]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lit(0xff2a2a, 2.2));
        lamp.position.set(c.position.x + Math.cos(rot) * lx, 2.25, c.position.z - Math.sin(rot) * lx + (sz > 0 ? -0.2 : 0.2));
        lamp.visible = false;
        park.add(lamp);
        flashers.push({ lamp, k: lx > 0 ? 1 : 0 });
      }
      ctx.addCollider?.(c.position.x, c.position.z, 0.4);
    }
  }).catch((e) => console.warn('Water Express:', e));
  // smoke from the engine's chimney
  for (let k = 0; k < 10; k++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 1, transparent: true, opacity: 0.7 }));
    p.visible = false;
    scene.add(p);
    puffs.push(p);
  }

  // the platform: a deck with a yellow edge on the line's side, a canopy on posts, a bench, the line's sign
  {
    const P = R.platform, cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2, w = P.x1 - P.x0, d = P.z1 - P.z0;
    const box = (bw, bh, bd, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), flat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; park.add(m); return m; };
    box(w, 0.5, d, 0xb9c2cf, cx, 0.25, cz);
    box(w, 0.52, 0.22, 0xffd25a, cx, 0.26, P.z1 - 0.11);
    for (const x of [P.x0 + 1, cx, P.x1 - 1]) for (const z of [P.z0 + 0.3, P.z1 - 0.5]) box(0.16, 2.9, 0.16, 0x2c3e66, x, 1.95, z);
    box(w + 0.6, 0.18, d + 0.8, 0xe0283a, cx, 3.45, cz + 0.1);
    box(w + 0.7, 0.12, d + 0.9, 0xf4f8fe, cx, 3.6, cz + 0.1); // snow on the canopy
    for (const x of [cx - 3, cx + 3]) { box(1.6, 0.12, 0.45, 0x7a4a2a, x, 0.85, P.z0 + 0.45); for (const dx of [-0.6, 0.6]) box(0.1, 0.35, 0.1, 0x3a2414, x + dx, 0.67, P.z0 + 0.45); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.0), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 270, (g, W, H) => {
      g.fillStyle = '#1b2336'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#5fc0f0'; g.fillRect(0, H - 22, W, 22);
      g.font = '400 112px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      g.fillText('WATER EXPRESS', W / 2, 108);
      g.font = '800 46px Nunito, sans-serif'; g.fillStyle = '#ffd25a';
      g.fillText('to the wells Lofi Foundation builds', W / 2, 200);
    }), toneMapped: false }));
    sign.position.set(cx, 4.25, P.z1 + 0.42);
    park.add(sign);
    for (const sx of [-1.7, 1.7]) box(0.12, 0.8, 0.12, 0x2c3e66, cx + sx, 3.95, P.z1 + 0.38);
    for (const x of [P.x0 + 1, cx, P.x1 - 1]) ctx.addCollider?.(x, P.z1 - 0.5, 0.3);
    // the buffer stop at the line's east end
    box(0.4, 0.5, 2.6, 0xe0283a, R.x1 - 0.4, 0.75, RZ);
    box(0.2, 0.5, 2.4, 0xffd25a, R.x1 - 0.65, 0.75, RZ);
    ctx.addCollider?.(R.x1 - 0.4, RZ, 1.2);
    // a sign at the foot of the walk, and lanterns up it
    const welcome = labelSprite(THREE, 'WATER EXPRESS ↑  ride to the wells', { w: 3.6, color: '#1b2336', bg: 'rgba(255, 210, 90, 0.95)' });
    welcome.position.set(R.crossingX + 1.6, 2.6, -14.2);
    park.add(welcome);
  }
  // the tunnel mouth in the bay's west wall: a stone arch round a dark opening, facing the line
  {
    const x = R.tunnelX, stone = flat(0x6a7280, { roughness: 0.95 }), dark = new THREE.MeshBasicMaterial({ color: 0x07080c });
    const box = (bw, bh, bd, m, xx, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); b.position.set(xx, y, z); b.castShadow = b.receiveShadow = true; park.add(b); return b; };
    box(1.8, 4.6, 3.8, dark, x - 0.9, 2.3, RZ); // the dark mouth, deep enough to swallow the engine's nose
    for (const sz of [-1, 1]) box(1.3, 5.6, 1.0, stone, x + 0.2, 2.8, RZ + sz * 2.4);
    box(1.3, 1.1, 5.8, stone, x + 0.2, 5.6, RZ);
    box(1.5, 0.25, 6.2, flat(0xf4f8fe), x + 0.2, 6.25, RZ);
    const name = labelSprite(THREE, 'WATER EXPRESS · to Umerkot', { w: 3.2, color: '#ffffff', bg: 'rgba(27, 35, 54, 0.9)' });
    name.position.set(x + 0.6, 7.1, RZ);
    park.add(name);
  }

  // ------------------------------------------------ the desert (built on the first ride)
  let desert = null, dTrain = null, dEngine = null;
  const D_LEN = 150; // the desert line runs along x from -75 to +75
  const buildDesert = async () => {
    const [eng, coa, rail] = await glbs;
    const g = new THREE.Group();
    g.position.set(DES[0], DES[1], DES[2]);
    g.visible = false;
    scene.add(g);
    const box = (bw, bh, bd, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), typeof c === 'number' ? flat(c, o) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    // a sky of its own (it writes depth, so nothing of the park above shows through), sand and dunes
    const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, fog: false,
      uniforms: { top: { value: new THREE.Color(0x4a9ae0) }, horizon: { value: new THREE.Color(0xf6dcae) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top, horizon; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(horizon, top, smoothstep(-0.02, 0.6, vP.y)), 1.); }',
    }));
    sky.renderOrder = -1;
    g.add(sky);
    // the desert itself, in voxels (tools/desert.mjs): dunes, the mesas and their tunnels, Umerkot, the facility, the
    // village, the people
    const vox = await ctx.loadGLB('desert.glb');
    for (const ex of [-73.6, 73.6]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 5), new THREE.MeshBasicMaterial({ color: 0x07080c })); d.position.set(ex, 3, 0); g.add(d); } // the tunnels' dark insides
    vox.scene.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = o.name !== 'Sand' && !/Sand/.test(o.parent?.name || ''); } });
    g.add(vox.scene);
    // the line through it
    for (let x = -D_LEN / 2; x < D_LEN / 2; x += LEN) {
      const r = rail.clone(true);
      r.scale.setScalar(S);
      r.rotation.y = Math.PI / 2;
      r.position.set(x + S, S - 0.02, 0);
      g.add(r);
    }
    // the Lofi × Tayaba H2O solar facility (voxels): water running from two of its taps, and its sign
    {
      const fx = -38, fz = -7.5;
      for (const k of [1, 2, 4]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.55, 6), lit(0x8fd8ff, 1.2, { transparent: true, opacity: 0.8 })); w.position.set(fx - 3 + k * 1.2, 0.88, fz + 0.68); g.add(w); }
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 320, (gg, W, H) => {
        gg.fillStyle = '#ffffff'; gg.fillRect(0, 0, W, H);
        gg.strokeStyle = '#2aa860'; gg.lineWidth = 16; gg.strokeRect(8, 8, W - 16, H - 16);
        gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = '800 58px Nunito, sans-serif'; gg.fillStyle = '#1f7a3a'; gg.fillText('H2O SOLAR FACILITY', W / 2, 92);
        gg.font = '400 96px "Lilita One", sans-serif'; gg.fillStyle = '#1b2336'; gg.fillText('LOFI × TAYABA', W / 2, 200);
        gg.font = '700 34px Nunito, sans-serif'; gg.fillStyle = '#3a6a8a'; gg.fillText('clean water for everyone', W / 2, 272);
      }), toneMapped: false }));
      sign.position.set(fx, 3.15, fz + 0.62); // on the white panel, as in the photos
      g.add(sign);
    }
    // ---- the gallery (x -14..34): the Foundation's photos on boards along the line, to the north
    const photoLoader = new THREE.TextureLoader();
    PHOTOS.forEach(([file, title, line], i) => {
      const x = -12 + i * 8.6, z = -6.2;
      const frame = new THREE.Group();
      frame.position.set(x, 0, z);
      g.add(frame);
      for (const sx of [-2.4, 2.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.22), flat(0x6a4a2a)); p.position.set(sx, 1.7, -0.1); p.castShadow = true; frame.add(p); }
      const board = new THREE.Mesh(new THREE.BoxGeometry(5.4, 4.2, 0.18), flat(0xffd25a, { metalness: 0.4, roughness: 0.4 }));
      board.position.y = 4.9;
      frame.add(board);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
      photoLoader.load(`/water-express/${file}`, (t) => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; });
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.12), mat);
      ph.position.set(0, 5.35, 0.1);
      frame.add(ph);
      const cap = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.78), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 160, (gg, W, H) => {
        gg.fillStyle = '#1b2336'; gg.fillRect(0, 0, W, H);
        gg.textAlign = 'left'; gg.textBaseline = 'middle';
        gg.font = '400 58px "Lilita One", sans-serif'; gg.fillStyle = '#ffffff'; gg.fillText(title, 28, 52);
        gg.font = '700 34px Nunito, sans-serif'; gg.fillStyle = '#ffd25a'; gg.fillText(line, 28, 118);
      }), toneMapped: false }));
      cap.position.set(0, 3.25, 0.1);
      frame.add(cap);
    });
    const credit = labelSprite(THREE, 'Photos: Lofi Foundation × Tayaba (lofifoundation.com)', { w: 5.2, color: '#1b2336', bg: 'rgba(255, 253, 246, 0.92)' });
    credit.position.set(9, 8.3, -6.2);
    g.add(credit);
    // ---- the village and its borehole (voxels): the pump's water, and the sign of the Foundation's villages
    {
      const bx = 52, bz = -5;
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 6), lit(0x8fd8ff, 1.2, { transparent: true, opacity: 0.85 }));
      water.position.set(bx, 0.95, bz + 0.5);
      g.add(water);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), new THREE.MeshBasicMaterial({ map: canvasTex(1200, 300, (gg, W, H) => {
        gg.fillStyle = '#fffdf6'; gg.fillRect(0, 0, W, H);
        gg.strokeStyle = '#2c7be0'; gg.lineWidth = 14; gg.strokeRect(7, 7, W - 14, H - 14);
        gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = '400 74px "Lilita One", sans-serif'; gg.fillStyle = '#1b2336'; gg.fillText('VILLAGE WATER WELLS', W / 2, 84);
        gg.font = '800 38px Nunito, sans-serif'; gg.fillStyle = '#2c7be0'; gg.fillText(VILLAGES, W / 2, 168);
        gg.font = '700 32px Nunito, sans-serif'; gg.fillStyle = '#5b6884'; gg.fillText('boreholes by Lofi Foundation in Ghana, Nigeria and Niger', W / 2, 236);
      }), toneMapped: false }));
      sign.position.set(bx - 4.5, 3.4, bz - 1.2);
      g.add(sign);
      for (const sx of [-2.6, 2.6]) box(0.18, 3.4, 0.18, 0x6a4a2a, bx - 4.5 + sx, 1.7, bz - 1.3);
    }
    // ---- the last board before the tunnel home: what the Foundation has done, and where a gift goes
    {
      const ex = 68, b = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.4), new THREE.MeshBasicMaterial({ map: canvasTex(1280, 680, (gg, W, H) => {
        gg.fillStyle = '#1b2336'; gg.fillRect(0, 0, W, H);
        gg.fillStyle = '#5fc0f0'; gg.fillRect(0, 0, W, 18);
        gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = '400 84px "Lilita One", sans-serif'; gg.fillStyle = '#ffffff'; gg.fillText('LOFI FOUNDATION', W / 2, 110);
        gg.font = '400 120px "Lilita One", sans-serif'; gg.fillStyle = '#ffd25a'; gg.fillText('~$250K · 12 WELLS', W / 2, 270);
        gg.font = '800 52px Nunito, sans-serif'; gg.fillStyle = '#bfe6ff'; gg.fillText('25,000+ people with clean water, 2 more wells nearly done', W / 2, 410);
        gg.font = '800 54px Nunito, sans-serif'; gg.fillStyle = '#ffffff'; gg.fillText('A gift from Lofiland goes straight to the Foundation', W / 2, 540);
      }), toneMapped: false }));
      b.position.set(ex - 8, 4.2, -6.5);
      g.add(b);
      for (const sx of [-3.1, 3.1]) box(0.2, 2.6, 0.2, 0x3a3e48, ex - 8 + sx, 1.3, -6.6);
    }
    // the train in the desert: its own engine and coach, nose to +x
    dTrain = new THREE.Group();
    g.add(dTrain);
    dEngine = eng.clone(true);
    dEngine.scale.setScalar(TS);
    dEngine.rotation.y = NOSE > 0 ? 0 : Math.PI; // nose to +x
    dEngine.position.set(3.3, 0.14, 0);
    const dCoach = coa.clone(true);
    dCoach.scale.setScalar(TS);
    dCoach.rotation.y = NOSE > 0 ? 0 : Math.PI;
    dCoach.position.set(-3.3, 0.14, 0);
    dTrain.add(dEngine, dCoach);
    desert = g;
  };

  // the desert loads quietly once someone walks up to the station, so boarding never waits on it
  let desertLoad = null;
  const ensureDesert = () => (desertLoad ??= buildDesert().catch((e) => { desertLoad = null; throw e; }));

  // ------------------------------------------------ the ride
  const capEl = document.createElement('div');
  capEl.id = 'wxCap';
  capEl.className = 'hidden';
  capEl.innerHTML = '<small></small><b></b><span></span>';
  document.body.append(capEl);
  const fadeEl = document.createElement('div');
  fadeEl.id = 'wxFade';
  document.body.append(fadeEl);
  const fade = (on, ms = 450) => new Promise((r) => { fadeEl.style.transitionDuration = `${ms}ms`; fadeEl.classList.toggle('on', on); setTimeout(r, ms + 20); });
  const caption = (kicker, title, line) => {
    if (!kicker) { capEl.classList.add('hidden'); return; }
    capEl.querySelector('small').textContent = kicker;
    capEl.querySelector('b').textContent = title;
    capEl.querySelector('span').textContent = line;
    capEl.classList.remove('hidden');
  };
  // the desert's captions, by the train's x
  const STOPS = [
    [-75, 'THE WATER EXPRESS', 'Umerkot, Sindh, Pakistan', 'On the edge of the Thar desert, families walked hours for water.'],
    [-46, 'LOFI × TAYABA', 'H2O Solar Facility', 'Solar pumps, clean taps and certified water: 1,400 people a day here.'],
    [-30, 'H2O WHEELS', '560 rolling water drums', 'A day of carrying water becomes under an hour, mostly for women and girls.'],
    [-16, 'THE PHOTOS', 'From the Foundation\'s own projects', 'Umerkot, Kharan and Jacobabad: six solar facilities, 65,000 litres a day.'],
    [36, 'VILLAGE WELLS', 'Ghana, Nigeria and Niger', 'Boreholes by Lofi Foundation: ' + VILLAGES + '.'],
    [58, 'YOUR GIFT', '~$250K raised · 12 wells, 2 more nearly done', 'A gift from Lofiland goes straight to the Foundation\'s address.'],
  ];
  let ride = null; // { phase, t, before }
  const indoors = { fog: null, color: null, points: [] };
  const goDesert = (on) => {
    if (on) {
      indoors.fog = scene.fog?.density; indoors.color = scene.fog?.color.getHex();
      if (scene.fog) { scene.fog.density = 0.006; scene.fog.color.set(0xf0d8a8); }
      indoors.points = scene.children.filter((o) => o.isPoints && o.visible);
      for (const o of indoors.points) o.visible = false;
    } else {
      if (scene.fog && indoors.fog != null) { scene.fog.density = indoors.fog; scene.fog.color.setHex(indoors.color); }
      for (const o of indoors.points) o.visible = true;
      indoors.points = [];
    }
    if (desert) desert.visible = on;
  };
  const focus = new THREE.Vector3();
  const camPark = (cam) => {
    // from the walk south of the line, watching the train pull out over the crossing and into the tunnel
    const nose = train.position.x + parked.engine - 3.2;
    const k = Math.min(1, ride.t / 7);
    cam.position.set(R.crossingX + 9 - k * 5, 3.0 + k * 0.8, RZ + 9 - k * 2);
    cam.lookAt(Math.max(R.tunnelX - 1, nose - 1.5), 1.6, RZ);
  };
  const camDesert = (cam) => {
    const x = dTrain.position.x, y = DES[1];
    if (x < -20) { cam.position.set(x + 7, y + 3.4, 5.6); cam.lookAt(x - 5, y + 1.8, -6.5); } // beside the train (between it and the houses), Umerkot and the facility beyond
    else if (x < 30) { cam.position.set(x + 1.5, y + 3.0, 2.6); cam.lookAt(x + 6, y + 4.6, -6.2); } // out of the window, at the photos
    else { cam.position.set(x + 11, y + 6.8, 7.5); cam.lookAt(x + 3, y + 1.2, -5.5); } // the village and its well, from above the line
  };
  const camHold = (cam) => { if (!ride) return; if (ride.phase === 'desert') camDesert(cam); else camPark(cam); };

  const board = async () => {
    if (ride || !ctx.isStarted() || fun.games.active || fun.rideRuntime?.active || !engine) return;
    ride = { phase: 'board', t: 0, before: { x: player.pos.x, z: player.pos.z, yaw: player.yaw } };
    fun.lock.move = true;
    document.body.classList.add('wx-riding');
    await fade(true);
    await ensureDesert();
    ctx.lofi.visible = false;
    fun.pin = [player.pos.x, player.pos.z];
    fun.camHold = camHold;
    ride.phase = 'depart';
    ride.t = 0;
    caption('ALL ABOARD', 'The Water Express', 'From Lofiland to where the gifts become water.');
    whoosh();
    await fade(false);
  };
  const finish = async () => {
    await fade(true);
    goDesert(false);
    fun.camFocus = null;
    train.position.x = 0;
    caption();
    ctx.lofi.visible = true;
    player.pos.set(R.crossingX, player.pos.y, R.z + 3.6); // off at the crossing, facing the train
    player.yaw = Math.PI;
    fun.pin = null;
    if (fun.camHold === camHold) fun.camHold = null;
    ctx.cameraBehind?.();
    fun.lock.move = false;
    document.body.classList.remove('wx-riding');
    ride = null;
    await fade(false);
    chime();
    fun.onchain?.donate?.();
    ctx.toast('WATER EXPRESS', 'That was Umerkot and the village wells. A gift goes straight to Lofi Foundation, for the next ones.', 6);
  };

  ctx.interact({
    pos: [R.platform.x0 + 2.5, (R.platform.z0 + R.platform.z1) / 2], r: 2.6,
    label: () => (ride ? null : 'Board the Water Express: ride to the wells'),
    act: () => board(),
  });

  let flashT = 0;
  return {
    get riding() { return !!ride; },
    board,
    update(t, dt) {
      if (!desertLoad && Math.hypot(player.pos.x - (R.platform.x0 + R.platform.x1) / 2, player.pos.z - R.z) < 26) ensureDesert();
      // the chimney smokes, more when the train is moving
      const moving = ride && (ride.phase === 'depart' || ride.phase === 'desert');
      const src = ride?.phase === 'desert' && dEngine ? dEngine : engine;
      if (src) {
        src.updateMatrixWorld();
        const tip = new THREE.Vector3(NOSE * 2.2, 3.7, 0).applyMatrix4(src.matrixWorld);
        puffs.forEach((p, i) => {
          const k = ((t * (moving ? 0.9 : 0.35)) + i / puffs.length) % 1;
          p.visible = true;
          const drift = moving ? k * 1.8 : 0; // the smoke trails behind a moving train
          p.position.set(tip.x + (ride?.phase === 'desert' ? -drift : drift), tip.y + k * 2.2, tip.z + Math.sin(i * 1.7) * 0.25 * k);
          p.scale.setScalar(0.4 + k * 1.1);
          p.material.opacity = 0.75 * (1 - k);
        });
      }
      if (!ride) { for (const f of flashers) f.lamp.visible = false; return; }
      ride.t += dt;
      if (ride.phase === 'depart') {
        // pull out north: ease away, cross the walk with the lights flashing, into the tunnel
        train.position.x = -0.5 * Math.min(ride.t, 9) ** 2 * 0.42;
        flashT += dt;
        const tail = train.position.x + parked.coach + 3.2;
        for (const f of flashers) f.lamp.visible = tail > R.crossingX - 1 && ((flashT * 2.4) % 2 < 1) === !!f.k; // until the last coach is over
        if (tail < R.tunnelX + 0.5 && !ride.leaving) {
          ride.leaving = true;
          fade(true, 600).then(() => {
            for (const f of flashers) f.lamp.visible = false;
            goDesert(true);
            dTrain.position.set(-D_LEN / 2 + 2, 0, 0);
            ride.phase = 'desert';
            ride.t = 0;
            ride.stop = -1;
            fade(false, 600);
          });
        }
      } else if (ride.phase === 'desert') {
        const px = dTrain.position.x, slow = (px > -47 && px < -30) || (px > 42 && px < 58) ? 0.5 : 1; // easing past the facility and the village
        const speed = (2.3 + Math.min(1, ride.t / 3) * 0.6) * slow; // about a minute across: time to look
        dTrain.position.x += speed * dt;
        focus.set(dTrain.position.x + DES[0], DES[1], DES[2]);
        fun.camFocus = focus;
        const s = STOPS.findLastIndex((st) => dTrain.position.x >= st[0]);
        if (s !== ride.stop) { ride.stop = s; if (s >= 0) caption(...STOPS[s].slice(1)); }
        if (dTrain.position.x > D_LEN / 2 - 4 && !ride.leaving2) { ride.leaving2 = true; finish(); }
      }
    },
  };
}
