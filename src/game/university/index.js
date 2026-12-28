// Lofi University's gate in the park, and the way through it. The gatehouse
// (Tom Tower's shape, tools/university.mjs) stands in the east hill, between the Ice Rink
// and the Reindeer Stable with its iron gates open on a view of the quad; E, or the G panel's
// link, swaps the park for the campus (world.js, loaded only then) through
// the same renderer, the way the cave rides do.
import { createCrowd } from './crowd.js';
import { DEPTS } from './lessons.js';

export function createUniversity(ctx, fun) {
  const { THREE, scene, world } = ctx, U = world.university, fadeEl = document.getElementById('rpFade');
  const st = { active: false, entering: false, w: null };
  const grp = new THREE.Group(); grp.position.set(U.pos[0], 0, U.pos[1]); grp.rotation.y = U.yaw; scene.add(grp);
  const at = (x, z) => { const c = Math.cos(U.yaw), s = Math.sin(U.yaw); return [U.pos[0] + x * c + z * s, U.pos[1] - x * s + z * c]; };

  // ------------------------------------------------ the gatehouse
  const flat = (h) => new THREE.MeshStandardMaterial({ color: h, roughness: 0.8 });
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; grp.add(b); return b; };
  ctx.loadGLB('university_gate.glb').then((g) => {
    g.scene.traverse((o) => { if (!o.isMesh) return; const lit = o.name.startsWith('GateLit') || o.parent?.name === 'GateLit'; if (lit) o.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1.1, 0.98, 0.8) }); else o.material.color.setScalar(1.18); o.castShadow = o.receiveShadow = !lit; });
    g.scene.position.y = 0.05; // clear of the snow (0) and the path (0.012): at one height the three flickered
    grp.add(g.scene); g.scene.updateMatrixWorld(true);
  }).catch((e) => console.warn('university gate:', e));
  // the name over the arch
  const c = document.createElement('canvas'); c.width = 1024; c.height = 232; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const letter = () => { const g = c.getContext('2d'); g.fillStyle = '#232c44'; g.fillRect(0, 0, 1024, 232); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd25a'; g.font = '400 104px "Lilita One", "Pixelify Sans", serif'; g.fillText('LOFI UNIVERSITY', 512, 92); g.fillStyle = '#cfe4ff'; g.font = '800 40px Nunito, sans-serif'; g.fillText('TEN DEPARTMENTS · ALL YETIS WELCOME', 512, 180); tex.needsUpdate = true; };
  letter(); document.fonts?.load('40px "Lilita One"').then(letter).catch(() => {});
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 1.2), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); plate.position.set(0, 7.5, 0.83); grp.add(plate);
  // through the arch: the quad itself (a picture taken inside), a little brighter than the passage
  const view = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load('/university/quad.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; }), toneMapped: false })); view.position.set(0, 3, -5.65); grp.add(view);
  // hedges, lanterns, and a board of what is taught
  const leaf = flat(0x4f9a58), snow = flat(0xf6faff), iron = flat(0x232c44), bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.7), toneMapped: false });
  for (const s of [-1, 1]) {
    box(1.9, 0.9, 0.9, s * 5.4, 0.45, 1.1, leaf); box(1.8, 0.12, 0.8, s * 5.4, 0.95, 1.1, snow);
    box(0.5, 0.3, 0.5, s * 2.9, 0.15, 3.2, iron); box(0.16, 3, 0.16, s * 2.9, 1.7, 3.2, iron); box(0.62, 0.1, 0.62, s * 2.9, 3.2, 3.2, iron); box(0.42, 0.55, 0.42, s * 2.9, 3.5, 3.2, bulb); box(0.6, 0.14, 0.6, s * 2.9, 3.85, 3.2, iron);
    ctx.addCollider(...at(s * 2.9, 3.2), 0.3); ctx.addCollider(...at(s * 2.9, 0.7), 0.6, ...at(s * 6.4, 0.7));
  }
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 384; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  { const g = bc.getContext('2d'); g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#a82430'; g.fillRect(0, 0, 512, 62); g.fillStyle = '#fff'; g.font = '800 34px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText('WHAT WE TEACH', 256, 43); g.textAlign = 'left'; DEPTS.forEach((d, i) => { const y = 104 + (i % 5) * 58, x = i < 5 ? 26 : 270; g.fillStyle = d.color; g.fillRect(x, y - 21, 26, 26); g.fillStyle = '#1b2336'; let px = 25; do g.font = `800 ${px}px Nunito, sans-serif`; while (g.measureText(d.name).width > 188 && --px > 12); g.fillText(d.name, x + 38, y); }); }
  const post = box(0.14, 1.6, 0.14, 4.9, 0.8, 1.8, iron); box(2.3, 1.75, 0.1, 4.9, 1.9, 1.8, iron); const board = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.62), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false, color: 0xeeeeee })); board.position.set(4.9, 1.9, 1.86); grp.add(board); void post;
  ctx.addCollider(...at(3.9, 1.8), 0.2, ...at(5.9, 1.8));

  // graduates and freshmen by the gate, once someone comes near
  let crowd = null, loading = false;
  const wake = () => {
    if (loading) return; loading = true;
    Promise.all(['grad', 'casual'].map((k) => ctx.loadGLB(`student_${k}.glb`))).then(([grad, casual]) => {
      crowd = createCrowd(THREE, scene, { grad, casual }, 10);
      for (const [x, z, yaw, o] of [[-3.5, 2, 0.35, { act: 'wave', accent: 0xffd25a, fur: 0xffffff }], [3.3, 4.6, -0.5, { act: 'read', accent: 0xe0525a, fur: 0xffb4d2, cloth: 0x23232c }], [-4.4, 4.2, 1.2, { act: 'chat', kind: 'casual', fur: 0x8fbcff, cloth: 0xf0a03a, accent: 0x3a4260 }], [-3.3, 5.2, -2.2, { act: 'chat', accent: 0x3f9a5c, fur: 0xffb066 }], [2.1, 6, 3.0, { act: 'idle', kind: 'casual', fur: 0x7fe0ae, cloth: 0x8a5ac8, accent: 0xffd25a }]]) { const [X, Z] = at(x, z); crowd.add({ ...o, x: X, z: Z, yaw: yaw + U.yaw, out: true }); ctx.addCollider(X, Z, 0.35); }
    }).catch(() => { loading = false; });
  };
  let lastT = 0;
  const near = () => Math.hypot(ctx.player.pos.x - U.pos[0], ctx.player.pos.z - U.pos[1]);

  // ------------------------------------------------ in and out
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function enter() {
    if (st.active || st.entering) return;
    const why = fun.busy?.(); if (why) { ctx.toast('Lofi University', why, 3); return; }
    st.entering = true; fun.rides?.toggle?.(false); fun.lock.move = true; fadeEl.classList.add('on');
    const tip = document.createElement('div'); tip.id = 'uniLoad'; tip.innerHTML = '<b>LOFI UNIVERSITY</b><span>Opening the gates…</span><i><u></u></i>'; document.body.appendChild(tip);
    try {
      const first = !st.w;
      if (first) { const mod = await import('./world.js'); st.w = await Promise.race([mod.build(ctx, fun, (p) => { tip.querySelector('u').style.width = `${p * 100}%`; }), wait(60000).then(() => { throw new Error('university: timed out'); })]); st.w.leave = leave; st.w.fade = (f) => { fadeEl.classList.add('on'); setTimeout(() => { f(); setTimeout(() => fadeEl.classList.remove('on'), 80); }, 330); }; if (window.__dbg) window.__dbg.uni = st.w; }
      await wait(first ? 60 : 380);
      if (first) { st.w.update(0.016); await ctx.renderer.compileAsync?.(st.w.scene, st.w.camera).catch(() => {}); }
      st.active = true; document.body.classList.add('campus'); ctx.controls.enabled = false; st.w.show(first || new URLSearchParams(location.search).has('director')); last = performance.now(); requestAnimationFrame(loop);
    } catch (e) { console.error(e); back(); ctx.toast('Lofi University', 'The gates wouldn\'t open. Try again in a moment.', 4); } finally { st.entering = false; tip.remove(); }
    fadeEl.classList.remove('on');
  }
  function back() { st.active = false; ctx.renderPass.scene = ctx.scene; ctx.renderPass.camera = ctx.camera; document.body.classList.remove('campus'); fun.lock.move = false; ctx.controls.enabled = true; const [x, z] = at(0, 5.5); ctx.player.pos.x = x; ctx.player.pos.z = z; ctx.player.yaw = U.yaw; ctx.cameraBehind(); fadeEl.classList.remove('on'); }
  function leave() { if (!st.active || st.leaving) return; st.leaving = true; fadeEl.classList.add('on'); setTimeout(() => { st.leaving = false; st.w.hide(); back(); }, 360); }
  let last = 0;
  function loop(now) {
    if (!st.active) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    try { st.w.update(dt); ctx.renderPass.scene = st.w.scene; ctx.renderPass.camera = st.w.camera; ctx.renderer.info.reset(); ctx.composer.render(); } catch (e) { console.error(e); st.w.hide(); back(); ctx.toast('Lofi University', 'Something broke, so you\'re back in the park.', 4); return; }
    requestAnimationFrame(loop);
  }
  addEventListener('keydown', (e) => {
    if (!st.active || (e.metaKey || e.ctrlKey)) return;
    if (st.w.typing() && e.code !== 'Escape') { e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation(); st.w.keys.add(e.code);
    const range = document.activeElement?.type === 'range' && e.code.startsWith('Arrow'); if (!range) e.preventDefault();
    if (!e.repeat && !range) st.w.press(e.code);
  }, true);
  addEventListener('keyup', (e) => { if (st.active) st.w.keys.delete(e.code); }, true);
  addEventListener('blur', () => st.w?.keys.clear());

  ctx.interact({ pos: at(0, 0.6), r: 3.4, label: () => 'Go through to Lofi University', act: enter });
  return {
    get active() { return st.active; }, get entering() { return st.entering; }, enter, leave,
    update(t) { const d = near(), dt = Math.min(0.05, t - lastT); lastT = t; grp.visible = true; if (d < 48) wake(); if (crowd && d < 60) crowd.update(t, dt, ctx.camera, () => true); },
  };
}
