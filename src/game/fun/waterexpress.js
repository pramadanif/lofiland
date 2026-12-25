// The Water Express: a train from Lofiland to where the gifts become water.
//
// A steam engine and a coach wait at a platform east of the Coding Cave. Board it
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
const INDO_Z = 200; // the Indonesia stop, this far along z in the same group (INDO_Z in tools/desert.mjs)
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
  // the coach's own wheels are small and hidden under its skirts: lift its body onto two bogies of proper wheels,
  // which turn as it rolls (spin() takes how far it has gone along its own x)
  const WR = 0.34;
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, metalness: 0.5, roughness: 0.5 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 0.6, roughness: 0.4 });
  const onBogies = (coa) => {
    const g = new THREE.Group(), body = coa.clone(true), wheels = [];
    body.traverse((o) => { if (/Wheels/.test(o.name)) o.visible = false; });
    body.position.y = 0.36;
    g.add(body);
    const rim = new THREE.CylinderGeometry(WR, WR, 0.1, 16).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(0.12, 0.12, 0.13, 8).rotateX(Math.PI / 2);
    for (const bx of [-2.6, 2.6]) {
      for (const sz of [-0.82, 0.82]) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 0.1), wheelMat); f.position.set(bx, WR + 0.04, sz * 1.08); g.add(f); }
      for (const ax of [-0.6, 0.6]) for (const sz of [-0.82, 0.82]) {
        const w = new THREE.Group();
        w.position.set(bx + ax, WR, sz);
        const r = new THREE.Mesh(rim, wheelMat), h = new THREE.Mesh(hub, hubMat), spoke = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.12), hubMat);
        r.castShadow = true;
        w.add(r, h, spoke);
        g.add(w);
        wheels.push(w);
      }
    }
    g.userData.spin = (d) => { for (const w of wheels) w.rotation.z = d / WR; };
    return g;
  };
  const glbs = Promise.all(['locomotive.glb', 'carriage.glb', 'railroad-straight.glb', 'crossing.glb'].map(load)); // the Quaternius train in its own colours

  // ------------------------------------------------ in the park (the bay east of the Coding Cave)
  const park = new THREE.Group();
  scene.add(park);
  const RZ = R.z, LEN = 4 * S; // a rail piece runs 4 kit units (its mesh spans z 0..4)
  const parked = { engine: R.platform.x0 + 3.0, coach: R.platform.x0 + 9.6 }; // the engine's middle, nose west at the crossing's edge
  const train = new THREE.Group(); // the engine and the coach, nose west (-x); it slides along x
  park.add(train);
  let engine = null, coach = null;
  const flashers = [];
  const booms = []; // the crossing's two booms, on their hinges
  let boomDown = false;
  const puffs = [];
  glbs.then(([eng, coa, rail, cross]) => {
    engine = eng.clone(true);
    engine.scale.setScalar(TS);
    engine.rotation.y = NOSE > 0 ? Math.PI : 0; // nose to -x
    engine.position.set(parked.engine, 0.14, RZ);
    coach = onBogies(coa);
    coach.scale.setScalar(TS);
    coach.rotation.y = NOSE > 0 ? Math.PI : 0;
    coach.position.set(parked.coach, 0.14, RZ);
    train.add(engine, coach);
    // the rails, from the buffer stop west into the tunnel
    for (let x = R.x1; x > R.tunnelX - 0.5; x -= LEN) { // (no further: the Coding Cave's tunnel is behind that wall)
      const r = rail.clone(true);
      r.scale.setScalar(S);
      r.rotation.y = -Math.PI / 2;
      r.position.set(x - S, S - 0.02, RZ);
      park.add(r);
    }
    // the level crossing where the walk crosses the line: a signal each side of the line on the walk's west edge, clear
    // of the tunnel's pillars; each boom stands up and comes down across the walk as the train goes
    for (const [x, z, rot] of [[R.crossingX - 1.5, RZ + 3.3, 0], [R.crossingX - 1.5, RZ - 3.3, 0]]) {
      const c = cross.clone(true);
      c.scale.setScalar(2.6);
      c.position.set(x, 0.44 * 2.6, z);
      c.rotation.y = rot;
      park.add(c);
      // the boom is its own primitive, reaching +x from a hinge on the post: hang it on a pivot
      const arm = [];
      c.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.min.x > 0.1) arm.push(o); } });
      if (arm.length) {
        const pivot = new THREE.Group();
        pivot.position.set(0.11, -0.166, 0.012);
        arm[0].parent.add(pivot);
        for (const o of arm) { o.position.sub(pivot.position); pivot.add(o); }
        pivot.rotation.z = Math.PI / 2;
        booms.push(pivot);
      }
      for (const lx of [-0.15, 0.09]) { // in the signal's own space: on the lenses at the two ends of its lamp bar
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), lit(0xff2a2a, 2.2));
        lamp.position.set(lx, 0.078, 0.075);
        lamp.visible = false;
        c.add(lamp);
        flashers.push({ lamp, k: lx > 0 ? 1 : 0 });
      }
      ctx.addCollider?.(x, z, 0.4);
    }
  }).catch((e) => console.warn('Water Express:', e));
  // smoke from the engine's chimney
  for (let k = 0; k < 10; k++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 1, transparent: true, opacity: 0.7 }));
    p.visible = false;
    scene.add(p);
    puffs.push(p);
  }

  // the platform, on the walk's side of the line: a deck with a yellow edge, a canopy on posts, benches, the line's sign over the front
  {
    const P = R.platform, cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2, w = P.x1 - P.x0, d = P.z1 - P.z0;
    const box = (bw, bh, bd, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), flat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; park.add(m); return m; };
    box(w, 0.5, d, 0xb9c2cf, cx, 0.25, cz);
    box(w + 0.02, 0.52, 0.26, 0xffd25a, cx, 0.26, P.z0 + 0.11); // the yellow edge, on the line's (north) side, standing proud of the deck so their faces never fight
    for (const x of [P.x0 + 1, cx, P.x1 - 1]) for (const z of [P.z1 - 0.3, P.z0 + 0.5]) box(0.16, 2.9, 0.16, 0x2c3e66, x, 1.95, z);
    box(w + 0.6, 0.18, d + 0.8, 0xe0283a, cx, 3.45, cz - 0.1);
    box(w + 0.7, 0.12, d + 0.9, 0xf4f8fe, cx, 3.6, cz - 0.1); // snow on the canopy
    for (const x of [cx - 3, cx + 3]) { box(1.6, 0.12, 0.45, 0x7a4a2a, x, 0.85, P.z1 - 0.55); for (const dx of [-0.6, 0.6]) box(0.1, 0.35, 0.1, 0x3a2414, x + dx, 0.67, P.z1 - 0.55); }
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
    for (const x of [P.x0 + 1, cx, P.x1 - 1]) for (const z of [P.z1 - 0.3, P.z0 + 0.5]) ctx.addCollider?.(x, z, 0.3);
    // the buffer stop at the line's east end
    box(0.4, 0.5, 2.6, 0xe0283a, R.x1 - 0.4, 0.75, RZ);
    box(0.2, 0.46, 2.4, 0xffd25a, R.x1 - 0.65, 0.73, RZ);
    ctx.addCollider?.(R.x1 - 0.4, RZ, 1.2);
    // a sign at the foot of the walk, and lanterns up it
    const welcome = labelSprite(THREE, 'WATER EXPRESS ↑  ride to the wells', { w: 3.6, color: '#1b2336', bg: 'rgba(255, 210, 90, 0.95)' });
    welcome.position.set(R.crossingX + 1.6, 2.6, -14.2);
    park.add(welcome);
  }
  // the engine's water tower across the line, where the walk ends: a stave tank banded in iron on a timber trestle,
  // a snowy cone roof, a spout swung out over the track
  if (R.tower) {
    const [tx, tz] = R.tower, wood = flat(0x7a4a2a), dark = flat(0x2a2c34), g = new THREE.Group();
    g.position.set(tx, 0, tz);
    park.add(g);
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) add(new THREE.BoxGeometry(0.22, 3.2, 0.22), wood, a, 1.6, b);
    for (const y of [1.1, 2.3]) { add(new THREE.BoxGeometry(1.8, 0.12, 0.12), wood, 0, y, -0.8); add(new THREE.BoxGeometry(1.8, 0.12, 0.12), wood, 0, y, 0.8); add(new THREE.BoxGeometry(0.12, 0.12, 1.8), wood, -0.8, y, 0); add(new THREE.BoxGeometry(0.12, 0.12, 1.8), wood, 0.8, y, 0); }
    add(new THREE.CylinderGeometry(1.25, 1.25, 0.2, 16), wood, 0, 3.3, 0);
    add(new THREE.CylinderGeometry(1.15, 1.15, 1.9, 16), flat(0x9a6034), 0, 4.35, 0);
    for (const y of [3.75, 4.35, 4.95]) add(new THREE.CylinderGeometry(1.18, 1.18, 0.09, 16), dark, 0, y, 0);
    add(new THREE.ConeGeometry(1.4, 0.8, 16), dark, 0, 5.7, 0);
    add(new THREE.ConeGeometry(1.2, 0.6, 16), flat(0xf4f8fe), 0, 5.85, 0);
    const spout = add(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), dark, 0, 3.6, 1.6);
    spout.rotation.x = Math.PI / 2 - 0.35;
    ctx.addCollider?.(tx, tz, 1.3);
  }
  // the tunnel mouth in the bay's west wall: a stone arch round a dark opening, facing the line
  {
    const x = R.tunnelX, dark = new THREE.MeshBasicMaterial({ color: 0x07080c });
    const box = (bw, bh, bd, m, xx, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); b.position.set(xx, y, z); b.castShadow = b.receiveShadow = true; park.add(b); return b; };
    box(1.8, 4.6, 3.8, dark, x - 0.9, 2.3, RZ); // the dark mouth, deep enough to swallow the engine's nose
    // the pillars and the lintel laid in rough stone blocks over dark mortar, in Lofiland's voxel look
    const mortar = flat(0x3a404a, { roughness: 1 });
    for (const sz of [-1, 1]) box(1.2, 5.6, 0.9, mortar, x + 0.2, 2.8, RZ + sz * 2.4);
    box(1.2, 1.0, 5.7, mortar, x + 0.2, 5.6, RZ);
    const blocks = [];
    for (const sz of [-1, 1]) for (let r = 0; r < 7; r++) for (let k = 0; k < 2; k++) blocks.push([x + 0.2, 0.36 + r * 0.72, RZ + sz * 2.4 + (k - 0.5) * 0.5 + (r % 2 ? 0.08 : -0.08), 1.3, 0.66, 0.46]);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) blocks.push([x + 0.2, 5.33 + r * 0.54, RZ - 2.6 + k * 1.04 + (r ? 0.3 : 0), 1.3, 0.5, 0.98]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), flat(0xffffff, { roughness: 0.95 }), blocks.length);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    blocks.forEach(([bx, by, bz, w, h, d], i) => {
      m4.compose(new THREE.Vector3(bx, by, Math.min(RZ + 2.85, Math.max(RZ - 2.85, bz))), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
      im.setMatrixAt(i, m4);
      im.setColorAt(i, col.setHex(0x6a7280).multiplyScalar(0.82 + ((i * 37) % 11) / 40));
    });
    im.castShadow = im.receiveShadow = true;
    park.add(im);
    box(1.5, 0.25, 6.2, flat(0xf4f8fe), x + 0.2, 6.25, RZ);
    const name = labelSprite(THREE, 'WATER EXPRESS · to Umerkot', { w: 3.2, color: '#ffffff', bg: 'rgba(27, 35, 54, 0.9)' });
    name.position.set(x + 0.6, 7.1, RZ);
    park.add(name);
  }

  // ------------------------------------------------ the desert (built on the first ride)
  let desert = null, dTrain = null, dEngine = null, dCoach = null, screenTick = null, villageTick = null, indoTick = null, residents = [];
  const D_LEN = 150; // the desert line runs along x from -75 to +75
  const buildDesert = async (bytes) => {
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
    const vox = bytes && ctx.parseGLB ? await ctx.parseGLB(bytes.buffer) : await ctx.loadGLB('desert.glb'); // the bytes already fetched: one download, never two
    for (const ex of [-73.6, 73.6]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 5), new THREE.MeshBasicMaterial({ color: 0x07080c })); d.position.set(ex, 3, 0); g.add(d); } // the tunnels' dark insides
    vox.scene.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = o.name !== 'Sand' && !/Sand/.test(o.parent?.name || ''); } });
    g.add(vox.scene);
    // the residents who move: each pose is its own mesh at the origin (tools/desert.mjs); stand them where
    // desert-people.json says, one pose showing, all on one shared material
    const meta = await fetch('/models/desert-people.json', { signal: AbortSignal.timeout?.(10000) }).then((r) => r.json()).catch(() => []); // without it the ride still goes, just with fewer people
    const FACE = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
    let figMat = null;
    residents = meta.map((m, i) => {
      const grp = new THREE.Group();
      grp.position.set(m.x, m.move?.y || 0, m.z);
      grp.rotation.y = FACE[m.face];
      const poses = [];
      for (let k = 0; k < m.poses; k++) {
        const o = vox.scene.getObjectByName(`Fig${i}_${k}`);
        if (!o) continue;
        o.traverse((c) => { if (c.isMesh) { figMat ??= c.material; c.material = figMat; } });
        o.visible = k === 0;
        grp.add(o);
        poses.push(o);
      }
      g.add(grp);
      return { ...m, grp, poses, cur: 0 };
    });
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
    // ---- the village screen: an LED board on a steel frame, cycling the Foundation's numbers, its photos, and the ask
    {
      const sx = 60.5, sz = -8, SW = 6.4, SH = 3.6, sy = 4.4;
      const steel = flat(0x3a3e48, { metalness: 0.5, roughness: 0.5 });
      const part = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      part(SW + 0.5, SH + 0.5, 0.45, flat(0x16181e), sx, sy, sz - 0.25); // the cabinet and its bezel
      for (const lx of [-2.2, 2.2]) {
        part(0.28, sy - SH / 2 + 0.1, 0.28, steel, sx + lx, (sy - SH / 2) / 2, sz - 0.3);
        part(0.9, 0.25, 0.9, flat(0xb9c2cf), sx + lx, 0.12, sz - 0.3);
        for (let k = 0; k < 2; k++) { const br = part(0.08, 1.3, 0.08, steel, sx + lx, 0.8 + k * 1.1, sz - 0.3); br.rotation.z = k ? -0.6 : 0.6; }
      }
      part(SW + 0.7, 0.14, 0.6, steel, sx, sy + SH / 2 + 0.3, sz - 0.2); // a hood over the top
      const imgs = PHOTOS.map(([file]) => { const im = new Image(); im.src = `/water-express/${file}`; return im; });
      let slide = 0, photo = 0;
      const fit = (gg, text, size, font, maxW) => { let px = size; do { gg.font = `${font.replace('#', px)}`; px -= 4; } while (gg.measureText(text).width > maxW && px > 16); };
      const draw = (gg, W, H) => {
        gg.fillStyle = '#06080e'; gg.fillRect(0, 0, W, H);
        gg.textAlign = 'center'; gg.textBaseline = 'middle';
        const k = slide % 7; // numbers, a photo, people, Indonesia, a photo, RWI, what's next
        if ((k === 1 || k === 4) && imgs[photo].complete && imgs[photo].naturalWidth) { // a photo, filling the screen, with its caption
          const im = imgs[photo], r = Math.max(W / im.naturalWidth, H / im.naturalHeight);
          gg.drawImage(im, (W - im.naturalWidth * r) / 2, (H - im.naturalHeight * r) / 2, im.naturalWidth * r, im.naturalHeight * r);
          gg.fillStyle = 'rgba(6, 8, 14, 0.78)'; gg.fillRect(0, H - 130, W, 130);
          gg.fillStyle = '#ffd25a'; fit(gg, PHOTOS[photo][1], 60, '400 #px "Lilita One", sans-serif', W - 80); gg.fillText(PHOTOS[photo][1], W / 2, H - 82);
          gg.fillStyle = '#bfe6ff'; fit(gg, PHOTOS[photo][2], 36, '800 #px Nunito, sans-serif', W - 80); gg.fillText(PHOTOS[photo][2], W / 2, H - 32);
        } else {
          // the founder's own words and news (@eyezenhour, Nov-Dec 2026)
          const lines = [
            [['LOFI FOUNDATION', '#5fc0f0', 70], ['~$250K raised', '#ffd25a', 150], ['12 wells built · 2 more nearly done', '#ffffff', 58]],
            null,
            [['CLEAN WATER', '#5fc0f0', 70], ['25,000+ people', '#ffd25a', 150], ['in Pakistan, Ghana, Nigeria and Niger', '#ffffff', 54]],
            [['NEXT WELL: INDONESIA', '#5fc0f0', 64], ['almost ready', '#ffd25a', 140], ['Built with Komodo Water: pump tested, solar going up', '#ffffff', 46]],
            null,
            [['RWAs WERE 2026', '#5fc0f0', 64], ['2027: RWI', '#ffd25a', 150], ['Real World Impact · @eyezenhour', '#ffffff', 50]],
            [['AFTER INDONESIA', '#5fc0f0', 64], ['Benin Republic', '#ffd25a', 130], ['A gift from Lofiland goes straight to the Foundation', '#ffffff', 50]],
          ][k] || [['LOFI FOUNDATION', '#5fc0f0', 70], ['clean water for everyone', '#ffd25a', 100], ['', '#ffffff', 40]];
          lines.forEach(([t, c, px], i) => { gg.fillStyle = c; fit(gg, t, px, i === 1 ? '400 #px "Lilita One", sans-serif' : '800 #px Nunito, sans-serif', W - 100); gg.fillText(t, W / 2, [150, 360, 560][i]); });
        }
        gg.fillStyle = 'rgba(0, 0, 0, 0.28)'; // the LED grid
        for (let x = 0; x < W; x += 8) gg.fillRect(x, 0, 2, H);
        for (let y = 0; y < H; y += 8) gg.fillRect(0, y, W, 2);
      };
      const tex = canvasTex(1280, 720, draw);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      screen.position.set(sx, sy, sz + 0.0);
      g.add(screen);
      let next = 0;
      screenTick = (t) => {
        if (t < next) return;
        next = t + 4;
        slide++;
        if (slide % 7 === 1 || slide % 7 === 4) photo = (photo + 1) % imgs.length;
        const c = tex.image, gg = c.getContext('2d');
        draw(gg, c.width, c.height);
        tex.needsUpdate = true;
      };
    }
    // the children's football, and smoke from the cooking fire
    {
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), flat(0xf4f4f4));
      ball.castShadow = true;
      g.add(ball);
      const smoke = Array.from({ length: 6 }, () => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false })); g.add(p); return p; });
      villageTick = (t) => {
        const f = 0.5 - 0.5 * Math.cos(t * 1.7), up = Math.abs(Math.sin(t * 1.7));
        // the residents: walkers go to the end of their path, rest, turn and come back, stepping as they go; the rest
        // flip between their two poses (pumping, pounding, stirring, chatting); the footballers kick when the ball comes
        for (const r of residents) {
          const mv = r.move;
          let pose = 0;
          if (mv.path) {
            const [[ax, az], [bx, bz]] = mv.path, len = Math.hypot(bx - ax, bz - az), leg = len / (mv.speed || 0.6), rest = 1.6;
            const cycle = 2 * (leg + rest), u = (t + (mv.phase || 0) * cycle) % cycle;
            const out = u < leg + rest, k = out ? Math.min(1, u / leg) : Math.max(0, 1 - (u - leg - rest) / leg);
            const moving = out ? u < leg : u < 2 * leg + rest;
            r.grp.position.set(ax + (bx - ax) * k, moving ? Math.abs(Math.sin(t * 9.4)) * 0.03 : 0, az + (bz - az) * k);
            if (!mv.fixedFace) r.grp.rotation.y = out ? Math.atan2(bx - ax, bz - az) : Math.atan2(ax - bx, az - bz);
            pose = moving ? Math.floor(t * 3.2) % 2 : 0;
          } else if (mv.sync) pose = (mv.sync === 'a' ? f < 0.12 : f > 0.88) ? 1 : 0;
          else if (mv.rate) pose = Math.floor((t + (mv.phase || 0)) * mv.rate * 2) % 2;
          if (pose !== r.cur && r.poses[pose]) { r.poses[r.cur].visible = false; r.poses[pose].visible = true; r.cur = pose; }
        }
        ball.position.set(45.1 + f * 3.1, 0.13 + up * 0.7, 4.35 + Math.sin(t * 0.9) * 0.15);
        ball.rotation.set(t * 3, t * 2, 0);
        smoke.forEach((p, i) => { const k = (t * 0.3 + i / smoke.length) % 1; p.position.set(63.2 + Math.sin(i * 2.1) * 0.15 * k + k * 0.4, 0.6 + k * 2.6, -4.2); p.scale.setScalar(0.6 + k * 1.6); p.material.opacity = 0.55 * (1 - k); });
      };
    }
    // ---- Indonesia, an island kampung near Komodo National Park: its own tropical sky, the sea, the line, the signs
    {
      const I = new THREE.Group();
      I.position.z = INDO_Z;
      g.add(I);
      const isky = new THREE.Mesh(new THREE.SphereGeometry(72, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, fog: false,
        uniforms: { top: { value: new THREE.Color(0x2f86e0) }, horizon: { value: new THREE.Color(0xd8f0f2) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: 'uniform vec3 top, horizon; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(horizon, top, smoothstep(-0.02, 0.55, vP.y)), 1.); }',
      }));
      isky.renderOrder = -1;
      I.add(isky);
      // the sea north of the beach: turquoise over the shallows, deeper blue beyond (two flat planes: no voxels)
      for (const [w, d, z, y, c] of [[140, 70, -52, 0, 0x1e96b8], [140, 6, -19.5, 0.01, 0x5ccfd0]]) {
        const sea = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.05 }));
        sea.rotation.x = -Math.PI / 2;
        sea.position.set(0, y, z);
        sea.receiveShadow = true;
        I.add(sea);
      }
      for (let x = -46; x < 46; x += LEN) {
        const r = rail.clone(true);
        r.scale.setScalar(S);
        r.rotation.y = Math.PI / 2;
        r.position.set(x + S, S - 0.02, 0);
        I.add(r);
      }
      const board = (w, h, px, draw, x, y, z, ry = 0) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(px, Math.round((px * h) / w), draw), toneMapped: false }));
        m.position.set(x, y, z);
        m.rotation.y = ry;
        I.add(m);
        return m;
      };
      // at the well: whose it is, and how far along
      board(3.2, 1.05, 1100, (gg, W, H) => {
        gg.fillStyle = '#fffdf6'; gg.fillRect(0, 0, W, H);
        gg.fillStyle = '#2c7be0'; gg.fillRect(0, 0, W, 16); gg.fillStyle = '#e0283a'; gg.fillRect(0, H - 16, W, 16);
        gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = '400 62px "Lilita One", sans-serif'; gg.fillStyle = '#1b2336'; gg.fillText('LOFI FOUNDATION × KOMODO WATER', W / 2, 92);
        gg.font = '800 44px Nunito, sans-serif'; gg.fillStyle = '#2c7be0'; gg.fillText('Sumur air bersih · a clean water well', W / 2, 180);
        gg.font = '800 36px Nunito, sans-serif'; gg.fillStyle = '#5b6884'; gg.fillText('Indonesia · near Komodo National Park', W / 2, 254);
      }, -9.6, 2.5, -4.9, 0.35);
      for (const sx of [-1.4, 1.4]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), flat(0x6a4a2a)); post.position.set(-9.6 + sx * Math.cos(0.35), 1.25, -5.0 - sx * Math.sin(0.35)); I.add(post); }
      // over the bathrooms' doors
      board(3.4, 0.55, 800, (gg, W, H) => {
        gg.fillStyle = '#2a7ab8'; gg.fillRect(0, 0, W, H);
        gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = '800 40px Nunito, sans-serif'; gg.fillStyle = '#ffffff'; gg.fillText('MCK UMUM · built by Komodo Water', W / 2, H / 2 + 2);
      }, 6.5, 2.25, -8.5);
      // the end of the line: next stop, Benin (its flag: a green band, yellow over red)
      board(5.2, 2.6, 1000, (gg, W, H) => {
        gg.fillStyle = '#1b2336'; gg.fillRect(0, 0, W, H);
        gg.fillStyle = '#008751'; gg.fillRect(40, 40, 140, 200); gg.fillStyle = '#fcd116'; gg.fillRect(180, 40, 240, 100); gg.fillStyle = '#e8112d'; gg.fillRect(180, 140, 240, 100);
        gg.textAlign = 'left'; gg.textBaseline = 'middle';
        gg.font = '800 40px Nunito, sans-serif'; gg.fillStyle = '#5fc0f0'; gg.fillText('NEXT STOP', 460, 80);
        gg.font = '400 92px "Lilita One", sans-serif'; gg.fillStyle = '#ffd25a'; gg.fillText('BENIN', 460, 170);
        gg.textAlign = 'center'; gg.font = '800 34px Nunito, sans-serif'; gg.fillStyle = '#ffffff';
        gg.fillText('Where Lofi Foundation wants to build next.', W / 2, 340);
        gg.fillText('A gift from Lofiland goes straight to the Foundation.', W / 2, 410);
      }, 35, 3.6, -4.6, -0.35);
      for (const sx of [-2.3, 2.3]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), flat(0x3a3e48)); post.position.set(35 + sx * Math.cos(0.35), 1.2, -4.65 + sx * Math.sin(0.35)); I.add(post); }
    }
    // the train in the desert: its own engine and coach, nose to +x
    dTrain = new THREE.Group();
    g.add(dTrain);
    dEngine = eng.clone(true);
    dEngine.scale.setScalar(TS);
    dEngine.rotation.y = NOSE > 0 ? 0 : Math.PI; // nose to +x
    dEngine.position.set(3.3, 0.14, 0);
    dCoach = onBogies(coa);
    dCoach.scale.setScalar(TS);
    dCoach.rotation.y = NOSE > 0 ? 0 : Math.PI;
    dCoach.position.set(-3.3, 0.14, 0);
    dTrain.add(dEngine, dCoach);
    desert = g;
  };

  // the desert's voxels are the park's heaviest file (~4.5 MB over the wire): fetch them in the background once the game
  // has settled (on desktops) or someone nears the station, counting the bytes, so boarding seldom waits; when it does,
  // the fade shows how far along it is. The model then loads from the browser's cache.
  const DESERT_BYTES = 21.85e6; // desert.glb unpacked, for the progress bar when the response is compressed
  let dlGot = 0, prefetch = null, desertLoad = null;
  // one fetch, its bytes counted for the bar and handed straight to the parser; a download that stalls
  // (no bytes for 12 s) is dropped and tried again, twice, so a hiccup never leaves the screen waiting forever
  const fetchDesert = async () => {
    for (let attempt = 0; ; attempt++) {
      const ac = new AbortController();
      let stall = setTimeout(() => ac.abort(), 12000);
      try {
        const r = await fetch('/models/desert.glb', { signal: ac.signal });
        if (!r.ok || !r.body) throw new Error(`desert.glb ${r.status}`);
        const total = r.headers.get('content-encoding') ? 0 : +r.headers.get('content-length') || 0;
        const rd = r.body.getReader(), parts = [];
        dlGot = 0;
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          clearTimeout(stall);
          stall = setTimeout(() => ac.abort(), 12000);
          parts.push(value);
          dlGot += value.length * (total ? DESERT_BYTES / total : 1);
        }
        const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
        let at = 0;
        for (const p of parts) { bytes.set(p, at); at += p.length; }
        dlGot = DESERT_BYTES;
        return bytes;
      } catch (e) {
        if (attempt >= 2) throw e;
        console.warn('Water Express: retrying the desert', e);
      } finally { clearTimeout(stall); }
    }
  };
  const prefetchDesert = () => (prefetch ??= fetchDesert().catch((e) => { prefetch = null; dlGot = 0; throw e; }));
  const ensureDesert = () => (desertLoad ??= prefetchDesert().then(buildDesert).catch((e) => { desertLoad = null; throw e; }));
  const loadPct = () => Math.min(99, Math.round((dlGot / DESERT_BYTES) * 100));

  // ------------------------------------------------ the ride
  const capEl = document.createElement('div');
  capEl.id = 'wxCap';
  capEl.className = 'hidden';
  capEl.innerHTML = '<small></small><b></b><span></span>';
  document.body.append(capEl);
  const fadeEl = document.createElement('div');
  fadeEl.id = 'wxFade';
  fadeEl.innerHTML = '<div class="wxLoad"><b>Loading the desert</b><i><em></em></i><span></span></div>';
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
    [-16, 'THE PHOTOS', 'From the Foundation\'s own projects', 'Umerkot, Kharan and Jacobabad: six solar facilities, 65,000 litres a day. Photos: Lofi Foundation × Tayaba.'],
    [30, 'VILLAGE WELLS', 'Ghana, Nigeria and Niger', 'Boreholes by Lofi Foundation: ' + VILLAGES + '.'],
    [58, 'YOUR GIFT', '~$250K raised · 12 wells, 2 more nearly done', 'A gift from Lofiland goes straight to the Foundation\'s address.'],
  ];
  const STOPS_INDO = [
    [-60, 'INDONESIA', 'An island by the Komodo dragons', 'Near Komodo National Park, where villages had no running water. Lofi Foundation × Komodo Water: the pump has passed its test, the solar panels are going up.'],
    [3, 'KOMODO WATER', 'Public bathrooms beside the well', 'Built by Lofi Foundation\'s partner on this job, alongside the well, for the whole kampung.'],
    [20, 'NEXT STOP', 'Benin Republic', 'Where Lofi Foundation wants to build next. A gift from Lofiland goes straight to the Foundation.'],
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
    // from across the line, watching the train pull out over the crossing and into the tunnel
    const nose = train.position.x + parked.engine - 3.2;
    const k = Math.min(1, ride.t / 7);
    cam.position.set(16.5 - k * 2, 3.4 + k * 0.3, RZ - 4.6); // across the line on the north walk: the train, the platform behind it, the tunnel ahead
    cam.lookAt(Math.max(R.tunnelX - 1, nose - 2), 1.3, RZ);
  };
  const _look = new THREE.Vector3(), _screen = new THREE.Vector3(60.5, 3.7, -7.5), _tunnel = new THREE.Vector3(67, 1.8, -1); // the village screen and the east tunnel
  const camDesert = (cam) => {
    const x = dTrain.position.x, y = DES[1];
    if (x < -20) { cam.position.set(x + 7, y + 3.4, 5.6); cam.lookAt(x - 5, y + 1.8, -6.5); } // beside the train (between it and the houses), Umerkot and the facility beyond
    else if (x < 30) { cam.position.set(x + 1.5, y + 3.0, 2.6); cam.lookAt(x + 6, y + 4.6, -6.2); } // out of the window, at the photos
    else { // the village, close enough to see what everyone is doing; then the camera stays at its east end and watches
      // the train go into the tunnel, never following it past the mesa into nothing
      // high and ahead, so the engine runs in below the village; from x 44 the eye lifts to the whole LED screen, and
      // past it, to the tunnel the train is about to enter
      const ss = (a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
      const cx = Math.min(x, 50), toScreen = ss(44, 51), toTunnel = ss(60, 66);
      cam.position.set(cx + 8, y + 6.4, 5.8 + toTunnel * 1.5);
      _look.set(x + 8, 0.9, -4.2).lerp(_screen, toScreen).lerp(_tunnel, toTunnel);
      cam.lookAt(_look.x, y + _look.y, _look.z);
    }
  };
  const camIndo = (cam) => {
    // from the line's south side, high enough to see the well, the bathrooms and the boats over the train;
    // at the end it waits and turns to the Benin board
    const x = dTrain.position.x, y = DES[1], cx = Math.min(x, 18);
    cam.position.set(cx + 11, y + 8.5, INDO_Z + 10); // ahead of the train and high: it runs in along the bottom, the kampung fills the frame
    cam.lookAt(Math.min(x + 11, 32), y + 0.2, INDO_Z - 17); // over the kampung to the beach, the sea and the islands
  };
  const camHold = (cam) => { if (!ride) return; if (ride.phase === 'desert') camDesert(cam); else if (ride.phase === 'indo') camIndo(cam); else camPark(cam); };

  const board = async () => {
    if (ride || !ctx.isStarted()) return;
    // never a silent no: say why the train won't take you
    const why = fun.busy?.();
    if (why) { ctx.toast('WATER EXPRESS', why, 4); return; }
    if (!engine) { ctx.toast('WATER EXPRESS', 'The train is still pulling in. Try again in a moment.', 4); return; }
    ride = { phase: 'board', t: 0, before: { x: player.pos.x, z: player.pos.z, yaw: player.yaw } };
    fun.lock.move = true;
    document.body.classList.add('wx-riding');
    await fade(true);
    if (!desert) { // still on its way: say so on the fade, and if it fails, step back off the train
      const bar = fadeEl.querySelector('em'), pct = fadeEl.querySelector('span');
      const show = () => { bar.style.width = `${loadPct()}%`; pct.textContent = `${loadPct()}%`; };
      show();
      fadeEl.classList.add('loading');
      const timer = setInterval(show, 150);
      try { await ensureDesert(); }
      catch (e) {
        console.warn('Water Express:', e);
        clearInterval(timer);
        fadeEl.classList.remove('loading');
        fun.lock.move = false;
        document.body.classList.remove('wx-riding');
        ride = null;
        await fade(false);
        ctx.toast('WATER EXPRESS', 'The desert did not load this time. Try boarding again.', 5);
        return;
      }
      clearInterval(timer);
      fadeEl.classList.remove('loading');
    }
    ctx.lofi.visible = false;
    fun.pin = [player.pos.x, player.pos.z];
    fun.camHold = camHold;
    ride.phase = 'depart';
    ride.t = 0;
    caption('ALL ABOARD', 'The Water Express', 'From Lofiland to where the gifts become water.');
    ctx.music?.tour?.(true);
    whoosh();
    await fade(false);
  };
  const finish = async () => {
    await fade(true);
    // the scenery steps can fail; handing Lofi back to the player cannot
    try { goDesert(false); train.position.x = 0; caption(); ctx.music?.tour?.(false); } catch (e) { console.warn('Water Express:', e); }
    fun.camFocus = null;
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
    ctx.toast('WATER EXPRESS', 'Umerkot, the village wells, and Indonesia\'s well with Komodo Water; next, Benin. A gift goes straight to Lofi Foundation.', 7);
  };

  ctx.interact({
    pos: [R.platform.x0 + 2.5, (R.platform.z0 + R.platform.z1) / 2], r: 2.6,
    label: () => (ride ? null : 'Board the Water Express: ride to the wells'),
    act: () => board(),
  });

  let flashT = 0, retryAt = 0;
  const FINE = !matchMedia('(pointer: coarse)').matches; // desktops fetch the desert early; phones wait until they near the station
  return {
    get riding() { return !!ride; },
    board,
    update(t, dt) {
      if (!desertLoad && t > retryAt && (Math.hypot(player.pos.x - (R.platform.x0 + R.platform.x1) / 2, player.pos.z - R.z) < 40 || (FINE && t > 15 && ctx.isStarted()))) { retryAt = t + 30; ensureDesert().catch(() => {}); }
      // the chimney smokes, more when the train is moving
      const far = ride?.phase === 'desert' || ride?.phase === 'indo';
      const moving = ride && (ride.phase === 'depart' || far);
      const src = far && dEngine ? dEngine : engine;
      if (src) {
        src.updateMatrixWorld();
        const tip = new THREE.Vector3(NOSE * 2.2, 3.7, 0).applyMatrix4(src.matrixWorld);
        puffs.forEach((p, i) => {
          const k = ((t * (moving ? 0.9 : 0.35)) + i / puffs.length) % 1;
          p.visible = true;
          const drift = moving ? k * 1.8 : 0; // the smoke trails behind a moving train
          p.position.set(tip.x + (far ? -drift : drift), tip.y + k * 2.2, tip.z + Math.sin(i * 1.7) * 0.25 * k);
          p.scale.setScalar(0.4 + k * 1.1);
          p.material.opacity = 0.75 * (1 - k);
        });
      }
      coach?.userData.spin?.(-train.position.x);
      if (desert?.visible) { dCoach?.userData.spin?.(dTrain.position.x); screenTick?.(t); villageTick?.(t); indoTick?.(t); }
      // the booms come down while the train pulls across the walk, and stand back up once it is gone
      for (const b of booms) b.rotation.z += ((boomDown ? 0 : Math.PI / 2) - b.rotation.z) * Math.min(1, dt * 2.5);
      boomDown = false;
      if (!ride) { for (const f of flashers) f.lamp.visible = false; return; }
      ride.t += dt;
      // the watchdog: whatever goes wrong (a throw, a tab left in the background), a ride always moves on and always
      // ends with Lofi back on the platform, never stuck on a black screen or a train that won't leave
      if (!ride.ending && ((ride.phase === 'depart' && ride.t > 25) || (ride.phase === 'desert' && ride.t > 150) || (ride.phase === 'indo' && ride.t > 100))) { ride.ending = true; finish(); return; }
      if (ride.phase === 'depart') {
        // pull out north: ease away, cross the walk with the lights flashing, into the tunnel
        train.position.x = -0.5 * Math.min(ride.t, 9) ** 2 * 0.42;
        flashT += dt;
        const tail = train.position.x + parked.coach + 3.2;
        boomDown = tail > R.crossingX - 1;
        for (const f of flashers) f.lamp.visible = boomDown && ((flashT * 2.4) % 2 < 1) === !!f.k; // until the last coach is over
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
          }).catch((e) => { console.warn('Water Express:', e); if (ride && !ride.ending) { ride.ending = true; finish(); } });
        }
      } else if (ride.phase === 'desert') {
        const px = dTrain.position.x, slow = (px > -47 && px < -30) || (px > 42 && px < 58) ? 0.5 : 1; // easing past the facility and the village
        const speed = (2.3 + Math.min(1, ride.t / 3) * 0.6) * slow; // about a minute across: time to look
        dTrain.position.x += speed * dt;
        focus.set(dTrain.position.x + DES[0], DES[1], DES[2]);
        fun.camFocus = focus;
        const s = STOPS.findLastIndex((st) => dTrain.position.x >= st[0]);
        if (s !== ride.stop) { ride.stop = s; if (s >= 0) caption(...STOPS[s].slice(1)); }
        if (dTrain.position.x > 68.5 && !ride.leaving2) { // into the east tunnel, and out in Indonesia
          ride.leaving2 = true;
          fade(true, 600).then(() => {
            if (!ride || ride.ending) return;
            dTrain.position.set(-40, 0, INDO_Z);
            if (scene.fog) scene.fog.color.set(0xd6ecef);
            Object.assign(ride, { phase: 'indo', t: 0, stop: -1 });
            fade(false, 600);
          }).catch((e) => { console.warn('Water Express:', e); if (ride && !ride.ending) { ride.ending = true; finish(); } });
        }
      } else if (ride.phase === 'indo') {
        const px = dTrain.position.x, slow = px > -12 && px < 14 ? 0.5 : 1; // easing past the well and the bathrooms
        dTrain.position.x += (2.3 + Math.min(1, ride.t / 3) * 0.6) * slow * dt;
        focus.set(dTrain.position.x + DES[0], DES[1], DES[2] + INDO_Z);
        fun.camFocus = focus;
        const s = STOPS_INDO.findLastIndex((st) => dTrain.position.x >= st[0]);
        if (s !== ride.stop) { ride.stop = s; if (s >= 0) caption(...STOPS_INDO[s].slice(1)); }
        if (dTrain.position.x > 36 && !ride.ending) { ride.ending = true; finish(); }
      }
    },
  };
}
