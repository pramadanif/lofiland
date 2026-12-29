// The Mystic Wardrobe's house: a golden, violet wardrobe many times Lofi's height, on the boulevard just through the
// gate (tools/wardrobe.mjs builds it). Its doors swing open as you come near and light spills out over the runner;
// a gold coat hanger turns on top, bulbs chase round its name, and two Mystic Yetis model outfits on turntables,
// changing every few seconds. E at the runner's end goes in.
import { buildGear, dressMaterial, lookOf, lookUniforms, setUniforms, animateGear } from './look.js';
import { bakeStatic } from './util.js';

const V = 0.1, SEE = 75, NEAR = 11;
// who stands on the turntables: real Mystic Yetis, two apiece
const SHOW = [
  [{ 'Mystic  Yeti': 'Angel Yeti' }, { Fur: 'White', 'Face Pads': 'Pink', 'Head Gear': 'Headphones', Eyes: 'Lofi Snow Goggles', Mouth: 'Blue Smirk', Accessories: 'Vintage 80s Snow Suit' }],
  [{ Fur: 'RGB', 'Face Pads': 'Purple', 'Head Gear': 'MF Doom Mask', Eyes: 'Normal', Mouth: 'Pink Grillz', Accessories: 'Lofi Snowboard' }, { 'Mystic  Yeti': 'Mummy Yeti' }],
].map((l) => l.map((traits) => lookOf({ traits })));
const ART = [4796, 2963]; // the portraits inside the doors

export function createWardrobeHouse(ctx, { label, act }) {
  const { THREE, scene, world, player } = ctx, W = world.wardrobe;
  if (!W) return { update() {} };
  const root = new THREE.Group();
  root.position.set(W.pos[0], 0, W.pos[1]); root.rotation.y = W.yaw; scene.add(root);
  const at = (x, z) => { const c = Math.cos(W.yaw), s = Math.sin(W.yaw); return [W.pos[0] + x * c + z * s, W.pos[1] - x * s + z * c]; };
  const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const glow = (c, k = 1.5, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, ...o });
  const GOLD = flat(0xffc53d, { roughness: 0.4 }), VELVET = flat(0xa045c8, { roughness: 0.95 });
  const fixed = new THREE.Group(); root.add(fixed);
  const add = (geo, mat, x, y, z, to = fixed) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !mat.isMeshBasicMaterial; to.add(m); return m; };
  const box = (w, h, d, x, y, z, m, to) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, to);

  // ------------------------------------------------ its name in lights
  const c = document.createElement('canvas'); c.width = 1536; c.height = 312;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const letter = () => {
    const g = c.getContext('2d'), bg = g.createLinearGradient(0, 0, 1536, 0);
    bg.addColorStop(0, '#2a1060'); bg.addColorStop(0.5, '#4a1c94'); bg.addColorStop(1, '#2a1060');
    g.fillStyle = bg; g.fillRect(0, 0, 1536, 312);
    g.font = '400 172px "Lilita One", "Pixelify Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText('MYSTIC WARDROBE').width, k = Math.min(1, 1370 / w);
    g.save(); g.translate(768, 164); g.scale(k, 1);
    g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#170733'; g.strokeText('MYSTIC WARDROBE', 0, 8);
    g.shadowColor = '#ffb0f4'; g.shadowBlur = 34; g.fillStyle = '#ffe9a8'; g.fillText('MYSTIC WARDROBE', 0, 0); g.shadowBlur = 0;
    const f = g.createLinearGradient(0, -80, 0, 80); f.addColorStop(0, '#fffdf0'); f.addColorStop(0.55, '#ffe07a'); f.addColorStop(1, '#ffb52e');
    g.fillStyle = f; g.fillText('MYSTIC WARDROBE', 0, 0); g.restore();
    tex.needsUpdate = true;
  };
  letter(); document.fonts?.load('172px "Lilita One"').then(letter).catch(() => {});
  add(new THREE.PlaneGeometry(6.35, 1.29), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 7.5, 0.63, root);
  // bulbs all round it, chasing
  const spots = [];
  for (let k = 0; k <= 22; k++) for (const y of [6.7, 8.3]) spots.push([-3.3 + k * 0.3, y]);
  for (let k = 1; k < 5; k++) for (const x of [-3.3, 3.3]) spots.push([x, 6.7 + k * 0.32]);
  const order = spots.map(([x, y]) => (Math.atan2(y - 7.5, x / 3) / (Math.PI * 2) + 1) * 27);
  const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.1), new THREE.MeshBasicMaterial({ toneMapped: false }), spots.length);
  const M = new THREE.Matrix4(), col = new THREE.Color(), ON = new THREE.Color(2.2, 1.7, 0.9), OFF = new THREE.Color(0.75, 0.4, 0.2);
  spots.forEach(([x, y], i) => { bulbs.setMatrixAt(i, M.makeTranslation(x, y, 0.68)); bulbs.setColorAt(i, ON); });
  root.add(bulbs);

  // ------------------------------------------------ the runner down to the boulevard, gold posts and velvet ropes
  box(2.3, 0.05, 3.1, 0, 0.045, 2.85, VELVET); for (const s of [-1, 1]) box(0.1, 0.06, 3.1, s * 1.18, 0.05, 2.85, GOLD);
  for (const s of [-1, 1]) {
    for (const z of [2, 3.9]) { box(0.34, 0.1, 0.34, s * 1.55, 0.05, z, GOLD); box(0.09, 0.95, 0.09, s * 1.55, 0.55, z, GOLD); box(0.2, 0.18, 0.2, s * 1.55, 1.08, z, GOLD); ctx.addCollider(...at(s * 1.55, z), 0.12); }
    for (let k = 0; k < 7; k++) { const u = (k - 3) / 3; box(0.08, 0.08, 0.3, s * 1.55, 0.72 + u * u * 0.2, 2.95 + u * 0.8, VELVET); }
  }
  // the turntables
  const tables = [-1, 1].map((s) => {
    const x = s * 4.75, z = 3.1; // in front of the open doors
    add(new THREE.CylinderGeometry(1.05, 1.15, 0.3, 12), flat(0xe9e0f6), x, 0.15, z); add(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 12), GOLD, x, 0.34, z);
    add(new THREE.CylinderGeometry(0.82, 0.82, 0.04, 12), glow(0xc890ff, 1.3), x, 0.4, z);
    ctx.addCollider(...at(x, z), 1.2);
    const turn = new THREE.Group(); turn.position.set(x, 0.42, z); root.add(turn); turn.userData.dynamic = true;
    return { s, turn, figs: [], on: -1 };
  });
  root.updateMatrixWorld(true); // (the bake reads world places)
  bakeStatic(THREE, fixed, scene);
  // the wardrobe itself is solid: its body and its steps
  ctx.addCollider(...at(-2.9, -1.6), 2.1, ...at(2.9, -1.6)); ctx.addCollider(...at(-3.8, 0.7), 0.7, ...at(3.8, 0.7));

  // ------------------------------------------------ the model, its doors, and the light that comes out
  let doors = [], hanger = null, open = 0;
  const spill = add(new THREE.PlaneGeometry(6, 5).rotateX(-Math.PI / 2), glow(0xc070ff, 1, { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: (() => { const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32, 6, 2, 32, 20, 42); r.addColorStop(0, '#fff'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(q); })() }), 0, 0.12, 3.7, root);
  ctx.loadGLB('wardrobe.glb').then((g) => {
    const parts = {};
    for (const o of [...g.scene.children]) parts[o.name] = o;
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    parts.Lit.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1.15, 1.05, 1.2) }); o.castShadow = o.receiveShadow = false; } });
    for (const k of ['Body', 'Lit']) root.add(parts[k]);
    parts.Body.position.y = parts.Lit.position.y = 0.03; // clear of the snow
    const load = new THREE.TextureLoader();
    doors = [['DoorL', -1], ['DoorR', 1]].map(([k, s], i) => {
      const d = new THREE.Group(); d.position.set(s * 2.6, 1.43, 0.12); d.add(parts[k]); root.add(d);
      // a portrait in a gold frame on the velvet inside
      const f = new THREE.Group(); f.position.set(-s * 1.3, 2.75, -0.03); f.rotation.y = Math.PI; d.add(f);
      box(1.95, 1.95, 0.08, 0, 0, 0, GOLD, f);
      const m = new THREE.MeshBasicMaterial({ color: 0x3a1c86, toneMapped: false });
      add(new THREE.PlaneGeometry(1.7, 1.7), m, 0, 0, 0.05, f);
      load.load(`/api/art/${ART[i]}`, (t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.color.set(0xffffff); m.needsUpdate = true; });
      return { d, s };
    });
    hanger = parts.Hanger; hanger.position.set(0, 12.2, -1.2); hanger.scale.multiplyScalar(1.15); root.add(hanger);
  }).catch((e) => console.warn('wardrobe house:', e));

  // ------------------------------------------------ the two models, dressed once someone is close enough to see them
  let waking = false;
  const wake = () => {
    waking = true;
    ctx.loadGLB('lofi_far.glb').then((g) => tables.forEach((tb, i) => { tb.figs = SHOW[i].map((look) => {
      const fig = new THREE.Group(), U = lookUniforms(THREE); g.scene.traverse((o) => { if (!o.isMesh) return; const m = o.clone(); m.material = dressMaterial(o.material.clone(), U, 'ward'); m.castShadow = true; fig.add(m); });
      setUniforms(U, look); const gear = buildGear(THREE, look); fig.add(gear); fig.visible = false; fig.scale.setScalar(1.12); tb.turn.add(fig);
      return { fig, gear, U };
    }); })).catch(() => { waking = false; });
  };

  // sparkles drifting out of the doors
  const N = 46, P = new Float32Array(N * 3), seeds = Array.from({ length: N }, (_, i) => [((i * 0.618) % 1 - 0.5) * 4.6, (i * 0.377) % 1, (i * 0.731) % 1]);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const dust = new THREE.Points(pg, glow(0xffd0ff, 1.6, {})); dust.material = new THREE.PointsMaterial({ color: new THREE.Color(1.9, 1.3, 2.2), size: 0.09, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }); dust.frustumCulled = false; root.add(dust);

  ctx.interact({ pos: at(0, 3.1), r: 2.1, label, act });

  let step = -1;
  return {
    stand: at(0, 3.4),
    update(t, dt) {
      const d = Math.hypot(player.pos.x - W.pos[0], player.pos.z - W.pos[1]);
      if (d > SEE) { if (root.visible) root.visible = false; return; }
      root.visible = true;
      open += ((d < NEAR ? 1 : 0.28) - open) * Math.min(1, dt * 2.6);
      for (const { d: g, s } of doors) g.rotation.y = s * open * 2.05;
      if (hanger) { hanger.rotation.y = t * 0.8; hanger.position.y = 12.2 + Math.sin(t * 1.3) * 0.09; }
      spill.material.opacity = 0.16 + open * 0.42;
      const k = Math.floor(t * 7);
      if (k !== step) { step = k; for (let i = 0; i < spots.length; i++) bulbs.setColorAt(i, col.copy((Math.floor(order[i] * 1) + k) % 3 ? ON : OFF)); bulbs.instanceColor.needsUpdate = true; }
      dust.visible = d < 40;
      if (dust.visible) { for (let i = 0; i < N; i++) { const [x, a, b] = seeds[i], u = (t * (0.07 + b * 0.06) + a) % 1; P[i * 3] = x * (1 + u * 0.5) + Math.sin(t + i) * 0.15; P[i * 3 + 1] = 1.6 + b * 3.4 + u * 2.4; P[i * 3 + 2] = -1 + u * 5; } pg.attributes.position.needsUpdate = true; }
      if (d < 34 && !waking) wake();
      tables.forEach((tb, i) => {
        if (!tb.figs.length) return;
        tb.turn.visible = d < 45; if (!tb.turn.visible) return;
        const show = Math.floor(t / 7 + i * 0.5) % tb.figs.length, q = (t / 7 + i * 0.5) % 1;
        if (show !== tb.on) { tb.on = show; tb.figs.forEach((f, j) => { f.fig.visible = j === show; }); }
        tb.turn.rotation.y = Math.sin(t * 0.5 + i * 2) * 0.7 + (q < 0.08 ? (1 - q / 0.08) * 6 : 0); // a quick spin into the new outfit
        const f = tb.figs[show]; f.U.uLookT.value = t; animateGear(f.gear, t);
      });
    },
  };
}
