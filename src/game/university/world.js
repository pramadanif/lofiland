// Walking about Lofi University: loaded the first time someone goes through
// the gate. The player walks as in the park (WASD or the joystick, Shift to
// run, drag to look), in the gown lent at the gate or as their own Lofi, and
// talks to the professors. Index.js mounts this in place of the park.
import * as THREE from 'three';
import * as sfx from '../fun/audio.js';
import { DEPTS } from './lessons.js';
import { buildCampus, hallAt, hallLocal, hallPoint, GATE_Z, LIB, DAIS_Z } from './campus.js';
import { buildHalls, FURNITURE } from './halls.js';
import { createCrowd, FACES, FURS } from './crowd.js';
import { createPanel, record, sealCount } from './panel.js';

const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export async function build(ctx, fun, progress) {
  const packed = async (path) => { // the campus is 20 MB of voxels, 5 packed
    const res = await fetch(`/models/${path}`); if (!res.ok) throw new Error(`${path}: ${res.status}`);
    let buf = await res.arrayBuffer();
    if (new Uint8Array(buf, 0, 2)[0] === 0x1f) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return ctx.parseGLB(buf);
  };
  let done = 0; const all = [], track = (p) => { all.push(p); p.then(() => progress(++done / all.length)).catch(() => {}); return p; };
  const names = ['grad', 'casual', 'lab'].flatMap((k) => [k, `${k}_far`]);
  const jobs = [track(packed('university.glbz')), track(ctx.loadGLB('university_gate.glb')), track(ctx.loadGLB('lofi.glb')), ...names.map((n) => track(ctx.loadGLB(`student_${n}.glb`)))];
  const [uni, gate, lofiGltf, ...st] = await Promise.all(jobs);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 600);
  const parts = {}; for (const o of [...uni.scene.children]) parts[o.name] = o;
  const campus = buildCampus(THREE, scene, parts, gate.scene), { boxes } = campus;
  const crowd = createCrowd(THREE, scene, Object.fromEntries(names.map((n, i) => [n, st[i]])));
  const life = buildHalls(THREE, scene, crowd);
  FURNITURE.forEach((l, k) => l.forEach(([x, z, w, d]) => { const a = hallPoint(k, x - w / 2, z - d / 2), b = hallPoint(k, x + w / 2, z + d / 2); campus.wall(a[0], b[0], a[1], b[1], 0, 1); }));
  // a warm light that goes from hall to hall with you
  const glow = new THREE.PointLight(0xffd9a0, 0, 17, 1.1); scene.add(glow);

  // ------------------------------------------------ the player: in a gown, or as they came
  const me = crowd.add({ me: true, kind: 'grad', fur: 0xffffff, skin: 0x4a8fe0, accent: 0x4da2ff, x: 0, z: 49, yaw: Math.PI });
  const own = new THREE.Group(); own.rotation.order = 'YXZ'; own.add(lofiGltf.scene); scene.add(own);
  const swing = { value: new THREE.Vector3() }, side = { value: new THREE.Vector2(0.12, 0.12) };
  lofiGltf.scene.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); ctx.rigLofi(o, swing, side, undefined, 'uni'); } });
  ctx.dressLofi?.(lofiGltf.scene);
  let gown = true; own.visible = false;
  const setGown = (on) => { gown = on; me.hidden = !on; own.visible = !on; };

  // ------------------------------------------------ the page: where you are, your seals, what E does
  const el = document.createElement('div'); el.id = 'uni'; el.className = 'hidden';
  el.innerHTML = `<div class="u-top"><b>LOFI UNIVERSITY</b><span id="uniPlace"></span><i id="uniSeals"></i></div>
    <div class="u-btns"><button type="button" data-k="KeyM"><kbd>M</kbd> Departments</button><button type="button" data-k="KeyG"><kbd>G</kbd> <span id="uniGown">Gown off</span></button><button type="button" data-k="Escape"><kbd>ESC</kbd> Leave</button></div>
    <div class="u-prompt hidden" id="uniPrompt"></div><div class="u-keys"><kbd>WASD</kbd> walk <kbd>SHIFT</kbd> run <kbd>SPACE</kbd> jump <kbd>E</kbd> talk · drag to look round</div><div class="u-note hidden" id="uniNote"></div>`;
  document.body.appendChild(el);
  const $ = (id) => el.querySelector(`#${id}`);
  const seals = () => { $('uniSeals').innerHTML = DEPTS.map((d) => `<u style="--dc:${d.color}" class="${record.seals[d.id] ? 'on' : ''}" title="${d.name}"></u>`).join(''); };
  let noteT = 0; const note = (html, s = 4) => { $('uniNote').innerHTML = html; $('uniNote').classList.remove('hidden'); clearTimeout(noteT); noteT = setTimeout(() => $('uniNote').classList.add('hidden'), s * 1000); };
  const hex = (h) => `#${h.toString(16).padStart(6, '0')}`;
  const face = (c, k) => { // a professor's portrait: mortarboard, fur, face, the subject's hood
    const g = c.getContext('2d'), s = 4, p = life.halls[k].prof, fur = hex(p.fur), skin = hex(p.skin), r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x * s, y * s, w * s, h * s); };
    r(DEPTS[k].color, 0, 0, 24, 24); r('#ffffff22', 0, 0, 24, 12); r(fur, 5, 6, 14, 13); r(fur, 4, 8, 16, 9); r(skin, 7, 9, 10, 8); r('#fff', 8, 10, 3, 3); r('#fff', 13, 10, 3, 3); r('#141418', 9, 11, 2, 2); r('#141418', 13, 11, 2, 2); r('#00000040', 9, 15, 6, 1);
    r('#23232c', 3, 4, 18, 2); r('#23232c', 6, 6, 12, 2); r('#ffd25a', 18, 6, 1, 4); r(hex(p.cloth === 0xffffff ? 0xf4f6fa : p.cloth), 3, 19, 18, 5); r(DEPTS[k].color, 8, 19, 8, 2); r('#fff', 11, 19, 2, 4);
  };
  const pl = { x: 0, y: 0, z: 49, vx: 0, vz: 0, vy: 0, yaw: Math.PI, phase: 0 }, cam = { yaw: Math.PI, pitch: 0.2, dist: 6.5, want: 6.5, now: 6.5 };
  let fade = null;
  const panel = createPanel(el, { sfx, tone: sfx.tone, face, onClose: () => { keys.clear(); },
    onSeal(d, first) { seals(); if (first) { fun.economy.earn(25, null, true); sfx.fanfare(); burst(pl.x, 2.4, pl.z, 60); note(`<b>The seal of ${d.name}!</b> +25 ❄ · ${sealCount()} of 10`, 5); } },
    goTo(go) { fade?.(() => { const at = go === 'lib' ? [LIB[0], LIB[1] + 14, Math.PI] : go === 'grad' ? [0, DAIS_Z + 6, Math.PI] : (() => { const h = hallAt(+go), [x, z] = hallPoint(+go, 0, 3.4); return [x, z, h.yaw + Math.PI]; })(); Object.assign(pl, { x: at[0], z: at[1], yaw: at[2], y: 0, vx: 0, vz: 0 }); cam.yaw = at[2]; cam.pitch = 0.16; }); } });

  // ------------------------------------------------ who you can talk to
  const talk = [
    ...life.halls.map((h) => ({ p: h.prof, r: h.k === 7 ? 3.6 : 3, label: `Learn ${h.d.name} with ${h.d.prof}`, act: () => { pl.yaw = Math.atan2(h.prof.x - pl.x, h.prof.z - pl.z); panel.open(h.d); } })),
    { p: life.librarian, r: 3.6, label: 'Ask the librarian for your record', act: () => panel.directory() },
    { p: life.chancellor, r: 5.4, label: () => (sealCount() === DEPTS.length ? (record.grad ? 'Collect your diploma again' : 'Graduate!') : `The chancellor: ${sealCount()} of 10 seals`), act: () => (sealCount() === DEPTS.length ? graduate() : note(`“Come back with the seals of all ten departments. You have ${sealCount()}.”`, 5)) },
    { p: life.porter, r: 2.8, label: 'Ask the porter where to begin', act: () => { note('“Five departments down each side, library in the middle. Your gown is on loan: <b>G</b> takes it off.”', 6); panel.directory(); } },
    { p: { x: 0, z: GATE_Z + 1.4 }, r: 3.2, label: 'Back to Lofiland', act: () => api.leave?.() },
  ];
  // confetti, and the caps that go up at graduation
  const CN = 260, conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.03), new THREE.MeshBasicMaterial({ toneMapped: false }), CN), bits = []; conf.frustumCulled = false; conf.count = 0; scene.add(conf);
  const capG = new THREE.Group(), capM = new THREE.MeshStandardMaterial({ color: 0x23232c }), caps = []; scene.add(capG);
  for (let i = 0; i < 24; i++) { const g = new THREE.Group(); for (const [w, h, m] of [[0.95, 0.05, capM], [0.55, 0.16, capM], [0.1, 0.08, new THREE.MeshBasicMaterial({ color: 0xffd25a })]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), m); b.position.y = w > 0.9 ? 0 : w > 0.5 ? -0.1 : 0.05; g.add(b); } g.visible = false; capG.add(g); caps.push({ g, x: 0, y: 0, z: 0, v: 0, s: 0 }); }
  const burst = (x, y, z, n = 90) => { for (let i = 0; i < n && bits.length < CN; i++) bits.push({ x, y, z, a: Math.random() * 7, vx: (Math.random() - 0.5) * 7, vy: 3 + Math.random() * 6, vz: (Math.random() - 0.5) * 7, life: 3.4, c: new THREE.Color().setHSL(Math.random(), 0.9, 0.6) }); };
  let party = 0;
  function graduate() {
    const first = !record.grad; party = 7; sfx.fanfare(); setTimeout(() => sfx.fanfare(), 900);
    for (const p of life.grads) p.act = 'cheer';
    caps.forEach((c, i) => { const p = life.grads[i]; Object.assign(c, { x: p.x, y: 2.2, z: p.z, v: 8 + Math.random() * 3, s: Math.random() * 6 }); c.g.visible = true; });
    burst(-3, 2, DAIS_Z + 2); burst(3, 2, DAIS_Z + 2);
    if (first) fun.economy.earn(150, null, true);
    note(`<b>Congratulations, graduate!</b>${first ? ' +150 ❄' : ''}`, 5);
    setTimeout(() => { if (api.active) panel.diploma(); for (const p of life.grads) p.act = 'clap'; }, 4200);
  }

  // ------------------------------------------------ moving, bumping, looking
  const keys = new Set();
  const bump = (r = 0.42) => {
    for (let it = 0; it < 2; it++) for (const [x0, x1, y0, y1, z0, z1] of boxes) {
      if (y0 > 1.6 || y1 < pl.y + 0.1 || pl.x < x0 - r || pl.x > x1 + r || pl.z < z0 - r || pl.z > z1 + r) continue;
      const cx = Math.max(x0, Math.min(x1, pl.x)), cz = Math.max(z0, Math.min(z1, pl.z)), dx = pl.x - cx, dz = pl.z - cz, d = Math.hypot(dx, dz);
      if (d > r) continue;
      if (d > 1e-4) { pl.x = cx + (dx / d) * r; pl.z = cz + (dz / d) * r; } else { const o = [[pl.x - x0 + r, -1, 0], [x1 - pl.x + r, 1, 0], [pl.z - z0 + r, 0, -1], [z1 - pl.z + r, 0, 1]].sort((a, b) => a[0] - b[0])[0]; pl.x += o[1] * o[0]; pl.z += o[2] * o[0]; }
    }
    for (const p of crowd.people) { if (p.me || p.lie || Math.abs(p.x - pl.x) > 1 || Math.abs(p.z - pl.z) > 1) continue; const dx = pl.x - p.x, dz = pl.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < 0.85) { pl.x = p.x + (dx / d) * 0.85; pl.z = p.z + (dz / d) * 0.85; } }
    pl.x = Math.max(-38, Math.min(38, pl.x)); pl.z = Math.max(-57, Math.min(GATE_Z + 3.6, pl.z));
  };
  const hallOf = (x, z) => { for (let k = 0; k < 10; k++) { const [lx, lz] = hallLocal(k, x, z); if (Math.abs(lx) < 8.6 && lz < 0 && lz > -13) return k; } return -1; };
  const ray = (tx, ty, tz, dx, dy, dz, max) => { // how far the camera may stand back before something is in the way
    let best = max;
    for (const [x0, x1, y0, y1, z0, z1] of boxes) {
      if (y1 < 1.05) continue; // over the furniture
      const pad = 0.22; let a = 0, b = best;
      for (const [o, d, lo, hi] of [[tx, dx, x0 - pad, x1 + pad], [ty, dy, y0 - pad, y1 + pad], [tz, dz, z0 - pad, z1 + pad]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { a = 1; b = 0; break; } continue; } const p = (lo - o) / d, q = (hi - o) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a > b) break; }
      if (a < b && a > 0) best = Math.min(best, a);
    }
    return best;
  };
  let place = '', near = null, intro = 0, t = 0;
  const INTRO = 6.2, shot = [[[-24, 40, 47], [6, 9, -20]], [[14, 21, 44], [0, 13, -8]], [[0, 2.9, 55.4], [0, 3.2, 40]]]; // over the spires, then down the walk to your shoulder
  const q2 = (a, b, c, u) => a.map((v, i) => (1 - u) ** 2 * v + 2 * u * (1 - u) * b[i] + u * u * c[i]);

  function update(dt) {
    t += dt;
    // walking
    const busy = panel.isOpen || intro > 0, run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    let f = 0, s = 0; if (!busy) { f = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')); s = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')); }
    const n = Math.hypot(f, s) || 1, sp = (f || s) ? (run ? 7 : 3.4) : 0, fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), wx = ((fx * f - fz * s) / n) * sp, wz = ((fz * f + fx * s) / n) * sp, k = Math.min(1, dt * 10);
    pl.vx += (wx - pl.vx) * k; pl.vz += (wz - pl.vz) * k; const ox = pl.x, oz = pl.z; pl.x += pl.vx * dt; pl.z += pl.vz * dt; bump();
    pl.vy -= 13 * dt; pl.y = Math.max(0, pl.y + pl.vy * dt); if (!pl.y) pl.vy = Math.max(0, pl.vy);
    const v = Math.hypot(pl.x - ox, pl.z - oz) / Math.max(dt, 1e-3), amp = Math.min(1, v / 3); if (sp) pl.yaw = lerpA(pl.yaw, Math.atan2(pl.vx, pl.vz), Math.min(1, dt * 12));
    pl.phase += v * dt * ctx.STRIDE * (run ? 0.7 : 0.95); const sw = Math.sin(pl.phase), air = pl.y > 0.02, idle = Math.sin(t * 1.6) * 0.04 * (1 - amp);
    const lean = (run ? 0.13 : 0.05) * amp, bob = air ? 0 : Math.abs(sw) * 0.06 * amp, arm = air ? 0.45 : 0.14 + idle;
    Object.assign(me, { x: pl.x, y: pl.y + bob, z: pl.z, yaw: pl.yaw, lean, turn: 0, bob: 0, floor: 0 }); me.pose[0] = sw * 0.75 * amp; me.pose[1] = -sw * 0.55 * amp; me.pose[2] = sw * 0.55 * amp; me.side[0] = me.side[1] = arm;
    if (party > 0) { me.side[0] = me.side[1] = 1.5 + Math.sin(t * 9) * 0.2; me.y += Math.abs(Math.sin(t * 6)) * 0.25; }
    own.position.set(pl.x, pl.y + bob, pl.z); own.rotation.set(lean, pl.yaw, 0); swing.value.set(sw * 0.6 * amp, sw * 0.55 * amp, 0.05); side.value.set(arm, arm);
    // where we are
    const hk = hallOf(pl.x, pl.z), lib = Math.hypot(pl.x - LIB[0], pl.z - LIB[1]) < 10.6, inside = hk >= 0 || lib;
    const now = hk >= 0 ? DEPTS[hk].name : lib ? 'The round library' : pl.z < -42 ? 'Graduation Court' : pl.z > 44 ? 'The Gatehouse' : 'The Great Quad';
    if (now !== place) { place = now; $('uniPlace').textContent = now; if (hk >= 0 && !busy) note(`<b>${DEPTS[hk].name}</b> ${DEPTS[hk].watch}`, 4.5); }
    // the camera
    if (intro > 0) {
      intro -= dt; const u = 1 - Math.max(0, intro) / INTRO, e = u * u * (3 - 2 * u); camera.position.set(...q2(shot[0][0], shot[1][0], shot[2][0], e)); camera.lookAt(...q2(shot[0][1], shot[1][1], shot[2][1], e)); el.classList.toggle('intro', intro > 0); if (intro <= 0) { cam.now = 6.5; }
    } else {
      cam.want += ((inside ? Math.min(cam.dist, 5.4) : cam.dist) - cam.want) * Math.min(1, dt * 4); const ty = 1.75 + pl.y * 0.6, cp = Math.cos(cam.pitch), dx = -Math.sin(cam.yaw) * cp, dy = Math.sin(cam.pitch), dz = -Math.cos(cam.yaw) * cp;
      const free = Math.max(1.1, ray(pl.x, ty, pl.z, dx, dy, dz, cam.want) - 0.05); cam.now = free < cam.now ? free : cam.now + (free - cam.now) * Math.min(1, dt * 5);
      camera.position.set(pl.x + dx * cam.now, Math.max(0.3, ty + dy * cam.now), pl.z + dz * cam.now); camera.lookAt(pl.x, ty + 0.25, pl.z);
      const tall = innerWidth < innerHeight ? 72 : 58; if (camera.fov !== tall) camera.fov = tall;
    }
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    me.hidden = !gown || (intro <= 0 && cam.now < 1.3); own.visible = !gown && cam.now >= 1.3;
    // life: only the halls in reach of the camera are worth their people and their moving parts
    const seen = life.halls.map((h) => { const a = hallAt(h.k), d = Math.hypot(camera.position.x - a.x, camera.position.z - a.z); const [, lz] = hallLocal(h.k, camera.position.x, camera.position.z); return d < 40 && lz > -13; });
    let best = -1, bd = 1e9; life.halls.forEach((h) => { h.grp.visible = seen[h.k]; if (!seen[h.k]) return; h.tick(t); const a = hallAt(h.k), d = Math.hypot(pl.x - a.x, pl.z - a.z); if (d < bd) { bd = d; best = h.k; } });
    if (best >= 0 && t - life.halls[best].at > 0.08) { life.halls[best].at = t; life.halls[best].draw(t + best * 3); }
    crowd.update(t, dt, camera, (p) => p.me || (p.hall !== undefined ? seen[p.hall] : p.lib ? Math.hypot(camera.position.x - LIB[0], camera.position.z - LIB[1]) < 34 : true));
    if (inside) { const c = hk >= 0 ? hallPoint(hk, 0, -6) : LIB; glow.position.set(c[0], 5, c[1]); } glow.intensity += ((inside ? 8 : 0) - glow.intensity) * Math.min(1, dt * 3);
    campus.update(t, camera, inside);
    // who's in reach
    near = null; if (!busy) { let b = 1e9; for (const o of talk) { const d = Math.hypot(o.p.x - pl.x, o.p.z - pl.z); if (d < o.r && d < b) { b = d; near = o; } } }
    const pr = $('uniPrompt'), txt = near ? (typeof near.label === 'function' ? near.label() : near.label) : ''; if (pr.dataset.t !== txt) { pr.dataset.t = txt; pr.innerHTML = `<kbd>E</kbd> ${txt}`; pr.classList.toggle('hidden', !txt); }
    // confetti and caps
    const M = new THREE.Matrix4(), E = new THREE.Euler(); for (let i = bits.length - 1; i >= 0; i--) { const c = bits[i]; c.life -= dt; if (c.life < 0) { bits.splice(i, 1); continue; } c.vy -= 6 * dt; c.vx *= 0.985; c.vz *= 0.985; c.x += c.vx * dt; c.y = Math.max(0.05, c.y + Math.max(-2.2, c.vy) * dt); c.z += c.vz * dt; }
    conf.count = bits.length; bits.forEach((c, i) => { M.makeRotationFromEuler(E.set(c.a + t * 5, c.a, t * 3)).setPosition(c.x, c.y, c.z); conf.setMatrixAt(i, M); conf.setColorAt(i, c.c); }); conf.instanceMatrix.needsUpdate = true; if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
    if (party > 0) { party -= dt; caps.forEach((c) => { c.v -= 9.8 * dt; c.y += c.v * dt; if (c.y < 1.9 && c.v < 0) c.g.visible = false; c.g.position.set(c.x, c.y, c.z); c.g.rotation.set(t * 5 + c.s, t * 3, c.s); }); if (party <= 0) caps.forEach((c) => { c.g.visible = false; }); }
  }

  // ------------------------------------------------ hands on: keys, drag, wheel, pinch
  const press = (code) => {
    if (code === 'Escape') { if (panel.close()) return; api.leave?.(); return; }
    if (panel.isOpen) { panel.key(code); return; }
    if (intro > 0.3) { intro = Math.min(intro, 0.05); return; }
    if (code === 'KeyE' && near) near.act();
    else if (code === 'Space' && !pl.y) pl.vy = 5;
    else if (code === 'KeyM' || code === 'Tab') panel.directory();
    else if (code === 'KeyG') { setGown(!gown); $('uniGown').textContent = gown ? 'Gown off' : 'Gown on'; sfx.pop(); burst(pl.x, 1.4, pl.z, 18); }
  };
  el.querySelector('.u-btns').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
  $('uniPrompt').addEventListener('click', () => press('KeyE'));
  const ptr = new Map(); let pinch = 0;
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('button, input, #uniPanel, .u-prompt')) return; if (intro > 0.3) { intro = 0.05; return; } ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.dist = Math.max(2.4, Math.min(16, cam.dist * (pinch / d))); pinch = d; return; } cam.yaw -= dx * 0.0052; cam.pitch = Math.max(-0.42, Math.min(1.2, cam.pitch + dy * 0.004)); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { ptr.delete(e.pointerId); pinch = 0; });
  el.addEventListener('wheel', (e) => { if (e.target.closest('#uniPanel')) return; e.preventDefault(); cam.dist = Math.max(2.4, Math.min(16, cam.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });

  const api = {
    scene, camera, keys, press, update, pl, cam, panel, crowd, life, active: false, leave: null, graduate, record, renderer: null,
    typing: () => document.activeElement?.tagName === 'INPUT' && document.activeElement.type === 'text',
    set fade(f) { fade = f; },
    show(first) {
      api.active = true; el.classList.remove('hidden'); seals(); keys.clear(); ptr.clear(); Object.assign(pl, { x: 0, y: 0, z: 49.4, vx: 0, vz: 0, vy: 0, yaw: Math.PI }); Object.assign(cam, { yaw: Math.PI, pitch: 0.12, want: cam.dist, now: cam.dist });
      const L = fun.look?.look; // the gown keeps the fur of the yeti you came as
      const fur = { Pink: FURS[1], 'Light Purple': FURS[2], Orange: FURS[3], Blue: FURS[4], Beige: FURS[5], Ice: FURS[6], Emerald: FURS[7], Gray: FURS[9], 'BAYC Gold': 0xf2b530, Fuscia: 0xff4fb4, RGB: 0x2a2a36, Mummy: 0xd8c8a0 }[L?.fur] ?? 0xffffff, c = (h) => { const q = new THREE.Color(h); return [q.r, q.g, q.b]; };
      setGown(!L); $('uniGown').textContent = gown ? 'Gown off' : 'Gown on'; // dressed as a Mystic Yeti, you walk in as that; G puts the gown on
      me.c.aFur = c(fur); me.c.aSkin = c(FACES[Math.max(0, FURS.indexOf(fur))]);
      place = ''; intro = first ? INTRO : 0; el.classList.toggle('intro', intro > 0); campus.sun.shadow.needsUpdate = true;
      if (!first) note('Welcome back.', 2);
    },
    hide() { api.active = false; panel.close(); el.classList.add('hidden'); keys.clear(); },
  };
  return api;
}
