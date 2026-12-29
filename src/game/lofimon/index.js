// The Frost Colosseum in the park: the same ring of ice as inside, small enough to stand on a plot of the Arena
// District, with two Lofimon on guard at its gate. E swaps the park for the arena (world.js, loaded only then).
import * as THREE from 'three';
import { globeOf, logoCard, nameplate, ringOf } from './arena.js';
import { spawn, unpack } from './mons.js';

export function createLofimon(ctx, fun) {
  const { scene, world } = ctx, L = world.lofimon, fadeEl = document.getElementById('rpFade'), S = L.scale, st = { active: false, entering: false, w: null };
  const grp = new THREE.Group(); grp.position.set(L.pos[0], 0, L.pos[1]); grp.rotation.y = L.yaw; scene.add(grp);
  const at = (x, z) => { const c = Math.cos(L.yaw), s = Math.sin(L.yaw); return [L.pos[0] + x * c + z * s, L.pos[1] - x * s + z * c]; };
  ctx.addCollider(L.pos[0], L.pos[1], L.r - 0.4); for (const s of [-1, 1]) ctx.addCollider(...at(s * 6.6 * S, L.r + 0.2), 0.9);
  let archAt = null; let globe = null, wall = null, guards = [], waking = false;
  unpack(ctx, 'lofimon/colosseum.glbz').then(async (g) => {
    g.scene.updateMatrixWorld(true); const parts = {}; for (const o of [...g.scene.children]) parts[o.name] = o; const big = new THREE.Group(); big.scale.setScalar(S); big.position.y = 0.03; const ring = ringOf(big, parts, { bays: 20, gates: [0] }), { Rp } = ring;
    // one plain drum throws its shadow: 220,000 triangles fewer in the park's shadow map
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(Rp + 1.5, Rp + 1.5, 15, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); drum.position.y = 7.5; drum.castShadow = true; big.add(drum);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.9), new THREE.MeshBasicMaterial({ map: nameplate('', ''), toneMapped: false })); plate.position.set(0, 16.1, Rp + 3.75); big.add(plate); const sign = logoCard(16.5); sign.position.set(0, 16.5, Rp + 4.1); big.add(sign);
    // the seats inside, seen from the wheel or the big top; and through the arch, the arena itself
    const prof = []; for (let i = 0; i < 9; i++) prof.push(new THREE.Vector2(7 + i, 2 + i * 1.5), new THREE.Vector2(8 + i, 2 + i * 1.5)); const seats = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 1.4), new THREE.Vector2(7, 1.4), ...prof], 20), new THREE.MeshStandardMaterial({ color: 0xc4def6, roughness: 0.8, flatShading: true, side: THREE.DoubleSide })); big.add(seats);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 10.6), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load('/lofimon/arena.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; }), toneMapped: false })); view.position.set(0, 5.2, Rp + 0.5); big.add(view); const back = new THREE.Mesh(new THREE.BoxGeometry(7.4, 11, 0.3), new THREE.MeshBasicMaterial({ color: 0x1a2c60 })); back.position.set(0, 5.4, Rp + 0.3); big.add(back);
    globe = globeOf(parts, '#4da2ff', 9.5); globe.group.position.set(0, 25.4, Rp + 2.1); big.add(globe.group);
    await ctx.warm(big); grp.add(big); wall = { ring, big };
    for (const s of [-1, 1]) { const g = globeOf(parts, s < 0 ? '#4da2ff' : '#b06cff', 2).group; g.position.set(L.posts[0], 3.08, L.posts[1] + s * 2.5); g.updateMatrixWorld(true); archAt.add(g); }
    big.updateMatrixWorld(true); big.traverse((o) => { if (o !== globe.group) o.matrixAutoUpdate = false; });
  }).catch((e) => console.warn('colosseum:', e));
  // two posts of ice with a snow globe each where its street begins, and the logo on a board by the avenue, pointing the way
  {
    const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true, ...o }), ice = M(0xdbe9f8), blue = M(0x5f8dcb), gold = M(0xffc84a, { roughness: 0.4 }), navy = M(0x24407c); archAt = new THREE.Group(); scene.add(archAt);
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; archAt.add(b); };
    for (const s of [-1, 1]) { const [x, z] = [L.posts[0], L.posts[1] + s * 2.5]; box(1.1, 0.5, 1.1, blue, x, 0.25, z); box(0.74, 1.9, 0.74, ice, x, 1.4, z); box(0.82, 0.14, 0.82, blue, x, 1.4, z); box(1.05, 0.24, 1.05, gold, x, 2.4, z); ctx.addCollider(x, z, 0.65); }
    const [x, z] = L.board; for (const s of [-1, 1]) { box(0.3, 3.4, 0.3, ice, x + s * 1.75, 1.7, z); box(0.5, 0.4, 0.5, blue, x + s * 1.75, 0.2, z); } box(4.3, 1.75, 0.22, navy, x, 2.75, z); box(4.5, 0.18, 0.4, gold, x, 1.86, z); box(4.5, 0.2, 0.44, ice, x, 3.68, z); ctx.addCollider(x - 1.4, z, 0.7); ctx.addCollider(x, z, 0.7); ctx.addCollider(x + 1.4, z, 0.7);
    // the arrow under it points at the Colosseum, on both faces
    for (const s of [-1, 1]) { const c = logoCard(4.7); c.position.set(x, 3, z + s * 0.17); if (s < 0) c.rotation.y = Math.PI; archAt.add(c); const g = new THREE.Shape([[-0.75, 0.09], [0.35, 0.09], [0.35, 0.26], [0.8, 0], [0.35, -0.26], [0.35, -0.09], [-0.75, -0.09]].map(([a, b]) => new THREE.Vector2(a, b))), m = new THREE.Mesh(new THREE.ShapeGeometry(g), new THREE.MeshBasicMaterial({ color: 0xffd25a, side: THREE.DoubleSide })); m.position.set(x, 2.13, z + s * 0.13); m.rotation.y = L.pos[0] < 0 ? Math.PI : 0; archAt.add(m); }
    archAt.updateMatrixWorld(true); archAt.traverse((o) => { o.matrixAutoUpdate = false; });
  }
  const light = matchMedia('(pointer: coarse)').matches;
  // the narrow one of the two guards stands on the Giant Claw's side
  const wake = () => { if (waking) return; waking = true; Promise.all((light ? ['erminip', 'prickicle'] : ['howlrime', 'auristag']).map(async (id) => { const a = await spawn(ctx, scene, id); a.root.visible = false; await ctx.warm(a.root); return a; })).then((g) => { guards = g; g.forEach((a, i) => { const s = i ? 1 : -1, [x, z] = at(i ? 4.6 : -2.8, L.r + 2); a.scale = light ? 1.1 : 0.92; a.put(x, z, L.yaw - s * 0.2); }); }).catch(() => { waking = false; }); };

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function enter() {
    if (st.active || st.entering) return; const why = fun.busy?.(); if (why) { ctx.toast('Lofimon', why, 3); return; }
    st.entering = true; fun.rides?.toggle?.(false); fun.lock.move = true; fadeEl.classList.add('on'); const tip = document.createElement('div'); tip.id = 'uniLoad'; tip.innerHTML = '<img src="/lofimon/logo.webp" alt="Lofimon" style="width:min(520px,80vw)"><span>Sweeping the ice…</span><i><u></u></i>'; document.body.appendChild(tip);
    try {
      const first = !st.w; if (first) { const mod = await import('./world.js'); st.w = await Promise.race([mod.build(ctx, fun, (p) => { tip.querySelector('u').style.width = `${p * 100}%`; }), wait(60000).then(() => { throw new Error('the colosseum took too long to load'); })]); st.w.leave = leave; }
      await wait(first ? 60 : 380); if (first) { st.w.update(0.016); await ctx.warm(st.w.scene, st.w.camera, st.w.scene); }
      st.active = true; document.body.classList.add('campus', 'colosseum'); ctx.controls.enabled = false; ctx.music.arena(true); st.w.show(first || new URLSearchParams(location.search).has('director')); last = performance.now(); requestAnimationFrame(loop);
    } catch (e) { console.error(e); back(); ctx.toast('Lofimon', 'The gate wouldn\'t open. Try again in a moment.', 4); } finally { st.entering = false; tip.remove(); }
    fadeEl.classList.remove('on');
  }
  function back() { st.active = false; ctx.music.arena(false); ctx.renderPass.scene = ctx.scene; ctx.renderPass.camera = ctx.camera; document.body.classList.remove('campus', 'colosseum'); fun.lock.move = false; ctx.controls.enabled = true; const [x, z] = at(0, L.r + 8); /* down the street: the camera stands 5.6 m behind, clear of the wall */ ctx.player.pos.set(x, 0, z); ctx.player.yaw = L.yaw; ctx.cameraBehind?.(); }
  function leave() { if (!st.active || st.leaving) return; st.leaving = true; fadeEl.classList.add('on'); setTimeout(() => { st.leaving = false; st.w.hide(); back(); fadeEl.classList.remove('on'); }, 360); }
  let last = 0;
  function loop(now) { if (!st.active) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; try { st.w.update(dt); ctx.renderPass.scene = st.w.scene; ctx.renderPass.camera = st.w.camera; ctx.renderer.info.reset(); ctx.draw(); } catch (e) { console.error(e); st.w.hide(); back(); ctx.toast('Lofimon', 'Something slipped on the ice. You are back in the park.', 4); return; } requestAnimationFrame(loop); }
  addEventListener('keydown', (e) => { if (!st.active || e.metaKey || e.ctrlKey) return; if (fun.onchain?.choosing) { if (e.code === 'Escape') { e.preventDefault(); fun.onchain.closePicker(); } return; } e.stopImmediatePropagation(); e.preventDefault(); st.w.keys.add(e.code); if (!e.repeat) st.w.press(e.code); }, true);
  addEventListener('keyup', (e) => { if (st.active) st.w.keys.delete(e.code); }, true); addEventListener('blur', () => st.w?.keys.clear());
  ctx.interact({ pos: at(0, L.r + 0.6), r: 2.6, label: () => 'Enter the Frost Colosseum · Lofimon', act: enter });
  // an invite to a duel (?join=<id>&ride=lofimon): straight into the arena once the game has started
  const q = new URLSearchParams(location.search), friend = q.get('ride') === 'lofimon' && /^[a-z0-9]{6,24}$/.test(q.get('join') || '') ? q.get('join') : null;
  if (friend) { const w = setInterval(async () => { if (!ctx.isStarted() || st.active || st.entering || fun.busy?.()) return; clearInterval(w); await enter(); if (st.active && friend !== fun.presence.id) st.w.join(friend); }, 600); }
  let lastT = 0;
  return { get active() { return st.active; }, get entering() { return st.entering; }, enter, leave, get world() { return st.w; },
    update(t) { const d = Math.hypot(ctx.player.pos.x - L.pos[0], ctx.player.pos.z - L.pos[1]), dt = Math.min(0.05, t - lastT); lastT = t; wall?.ring.cull(ctx.camera, wall.big); if (d < 42) wake(); for (const a of guards) { a.root.visible = d < 45; if (d < 45) a.update(t, dt, innerHeight * ctx.renderer.getPixelRatio()); } if (globe) { globe.group.rotation.y = t * 0.4; globe.group.updateMatrix(); } } };
}
