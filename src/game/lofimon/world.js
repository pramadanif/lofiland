// Inside the Frost Colosseum: walk the ice among wild Lofimon, meet them, catch them, and take on the Frost Cup.
// Loaded the first time someone goes through the gate; index.js mounts it in place of the park.
import * as THREE from 'three';
import * as sfx from './sound.js';
import { createCrowd } from '../university/crowd.js';
import { BY, CLANS, CUP, GLOBES, STARTERS } from './dex.js';
import { fighter, rngOf, wildOne } from './rules.js';
import { buildArena, FIELD, globeOf } from './arena.js';
import { createFx } from './fx.js';
import { load, spawn, unpack } from './mons.js';
import { createBattle } from './battle.js';
import { createBook, icon } from './book.js';
import { createDuel, DUEL_LV } from './duel.js';
import { mateTag, mateYeti, SOCKET_URL } from '../rides/party.js';
import { rec, save, owned, topLevel, team, keep, gain, see, stash } from './save.js';
import { createCloud } from './cloud.js';

const DUELS = !!SOCKET_URL, esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, WILD = 5, V = (x, y, z) => new THREE.Vector3(x, y, z);
export async function build(ctx, fun, progress) {
  let done = 0; const all = [], track = (p) => { all.push(p); p.then(() => progress(++done / all.length)).catch(() => {}); return p; };
  const seed = (Date.now() ^ (performance.now() * 1000)) >>> 0, rng = rngOf(seed), wilds = [];
  const first = owned() ? [] : STARTERS;
  const jobs = [track(unpack(ctx, 'lofimon/colosseum.glbz')), track(ctx.loadGLB('lofi.glb')), track(ctx.loadGLB('student_casual.glb')), track(ctx.loadGLB('student_casual_far.glb')), ...first.map((id) => track(load(ctx, id))), ...rec.team.map((id) => track(load(ctx, id)))];
  const [col, lofiGltf, casual, casualFar] = await Promise.all(jobs), parts = {}; col.scene.updateMatrixWorld(true); for (const o of [...col.scene.children]) parts[o.name] = o;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.1, 900), arena = buildArena(scene, parts);
  const crowd = createCrowd(THREE, scene, { casual, casual_far: casualFar }, 16);

  // waiting is by the arena's own clock, so nothing runs on while the tab sleeps
  const timers = new Set(), wait = (s) => new Promise((res) => timers.add({ t: s, res })), fx = createFx(scene, wait);

  // ------------------------------------------------ you
  const own = new THREE.Group(); own.rotation.order = 'YXZ'; own.add(lofiGltf.scene); scene.add(own); const swing = { value: V(0, 0, 0) }, side = { value: new THREE.Vector2(0.12, 0.12) };
  lofiGltf.scene.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.castShadow = true; ctx.rigLofi(o, swing, side, undefined, 'lofimon'); } }); ctx.dressLofi?.(lofiGltf.scene);
  const START = { x: 0, z: 15.4 }, pl = { x: 0, y: 0, z: START.z, vx: 0, vz: 0, vy: 0, yaw: Math.PI, phase: 0 }, view = { yaw: Math.PI, pitch: 0.2, dist: 7.4 };

  // ------------------------------------------------ who else is here
  const keeper = crowd.add({ kind: 'casual', x: -4.4, z: 13.2, yaw: 2.6, act: 'wave', fur: 0xffffff, cloth: 0x2f6fe0, accent: 0xffd25a, scale: 1.12 }), herald = crowd.add({ kind: 'casual', x: -8.6, z: -11.8, yaw: 0.62, act: 'cheer', fur: 0xffe07a, cloth: 0xe0525a, accent: 0xffd25a, scale: 1.1 });
  const rival = crowd.add({ kind: 'casual', x: 0, z: -40, yaw: 0, act: 'idle', scale: 1.1 }); rival.hidden = true;
  const marshal = crowd.add({ kind: 'casual', x: 8.6, z: -11.8, yaw: -0.62, act: 'wave', fur: 0xbfe0ff, cloth: 0x7a4fe0, accent: 0xffd25a, scale: 1.1 }); marshal.hidden = !DUELS;
  for (const [x, z, y, o] of [[-13.8, 4.5, 1.7, { act: 'chat', fur: 0xffb4d2 }], [-13.6, 6.2, 2.2, { act: 'wave', fur: 0x8fbcff }], [13.9, -3, -1.5, { act: 'cheer', fur: 0x7fe0ae }], [13.6, 7.4, -2.2, { act: 'read', fur: 0xc9b2ff }]]) crowd.add({ kind: 'casual', x, z, yaw: y, ...o });
  const rack = ['snow', 'gold', 'aurora'].map((k, i) => { const g = globeOf(parts, GLOBES[k].color, 1.5); g.group.position.set(-6.6 + i * 1.1, 0.95, 14.6 + i * 0.35); scene.add(g.group); return g; });
  { const m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), put = (w, h, d, x, y, z, c, r = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); b.position.set(x, y, z); b.rotation.y = r; b.castShadow = b.receiveShadow = true; scene.add(b); }; put(3.9, 0.5, 1.1, -5.5, 0.25, 14.95, 0x5f8dcb, -0.3); put(4.1, 0.14, 1.3, -5.5, 0.56, 14.95, 0xffffff, -0.3); }
  // the Cup itself, by the herald
  const cup = new THREE.Group(); { const gold = new THREE.MeshStandardMaterial({ color: 0xffc84a, roughness: 0.3, metalness: 0.35, emissive: 0x6a4200, emissiveIntensity: 0.5 }), ice = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.4, 1.7) }); for (const [r1, r2, h, y] of [[0.5, 0.62, 0.22, 0.11], [0.16, 0.2, 0.5, 0.45], [0.72, 0.3, 0.8, 1.1], [0.78, 0.76, 0.12, 1.52]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 8), gold); c.position.y = y; c.castShadow = true; cup.add(c); } for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 14), gold); h.position.set(s * 0.78, 1.15, 0); cup.add(h); } for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.7 + (i % 2) * 0.4, 6), ice); c.position.set(Math.cos(i) * 0.36, 1.8, Math.sin(i) * 0.36); c.rotation.set(Math.sin(i) * 0.3, 0, -Math.cos(i) * 0.3); cup.add(c); } cup.position.set(-6.2, 0.9, -13.3); scene.add(cup); const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.7), new THREE.MeshStandardMaterial({ color: 0x5f8dcb })); b.position.set(-6.2, 0.45, -13.3); b.castShadow = b.receiveShadow = true; scene.add(b); }

  // and the duelling posts across from it: two banners, one for each player
  if (DUELS) { const m = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }), put = (w, h, d, x, y, z, c, o) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c, o)); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; }; for (const [x, z, c, e] of [[5.4, -13.9, 0x4da2ff, 0x103a7a], [7.6, -13.3, 0xb06cff, 0x3a1470]]) { put(0.9, 0.4, 0.9, x, 0.2, z, 0x5f8dcb); put(0.22, 3.6, 0.22, x, 2, z, 0xdbe9f8); put(1.3, 1.9, 0.1, x, 2.7, z + 0.16, c, { emissive: e }); put(1.5, 0.16, 0.3, x, 3.7, z + 0.12, 0xffc84a); const g = globeOf(parts, x < 6 ? '#4da2ff' : '#b06cff', 0.8); g.group.position.set(x, 2.35, z + 0.3); scene.add(g.group); } }

  // ------------------------------------------------ the page
  const el = document.createElement('div'); el.id = 'lm'; el.className = 'hidden';
  el.innerHTML = `<div class="l-top"><img class="logo" src="/lofimon/logo.webp" alt="Lofimon"><span id="lmTeam"></span><i id="lmGlobes"></i></div><div class="l-btns"><button type="button" data-k="KeyB"><kbd>B</kbd> Lofidex <u id="lmCount"></u></button><button type="button" data-k="cloud" id="lmCloud" class="hidden"></button><button type="button" data-k="Escape"><kbd>ESC</kbd> Leave</button></div><div class="l-note hidden"></div><div class="l-prompt hidden"></div><div class="l-keys"><kbd>WASD</kbd> walk <kbd>SHIFT</kbd> run <kbd>SPACE</kbd> jump <kbd>E</kbd> meet · drag to look round</div><div class="l-tags"></div><div class="l-duel hidden"></div>`; document.body.appendChild(el); const $ = (s) => el.querySelector(s);
  let noteT = 0; const note = (html, s = 4) => { $('.l-note').innerHTML = html; $('.l-note').classList.remove('hidden'); noteT = s; };
  const hud = () => { $('#lmTeam').innerHTML = rec.team.map((id) => `<span title="${BY[id].name}">${icon(id)}<small>${rec.mons[id].lv}</small></span>`).join(''); $('#lmGlobes').innerHTML = Object.entries(GLOBES).map(([k, g]) => `<q style="--c:${g.color}"></q>${rec.globes[k]}`).join(' '); $('#lmCount').textContent = `${owned()}/30`; const s = cloud.state, b = $('#lmCloud'), txt = cloud.busy || { local: owned() ? 'Keep on Sui' : 'Played before?', looking: 'Sui…', new: 'Save to Sui', safe: 'Safe on Sui' }[s] || ''; b.classList.toggle('hidden', s === 'off'); b.dataset.s = cloud.busy ? 'busy' : s; if (b.textContent !== txt) b.textContent = txt; };
  // the collection on Sui: read when you come in, saved from the button (by itself, for a Guest Pass)
  const chain = fun.onchain?.chain, cloud = createCloud({ chain, rec, save, stash, onChange: () => { if (!api.active) return; hud(); book.refresh(); arrive(); } });
  const sui = async (what) => {
    if (what === 'connect') { fun.onchain.connect(); return; } if (cloud.busy) return;
    if (what === 'guest') { try { await fun.onchain.guest(); } catch (e) { note(`The Guest Pass didn’t open: ${esc(String(e?.message || e).slice(0, 120))}`, 6); return; } }
    if (await cloud.save()) { sfx.goldChime(); if (!book.open) note('<b>Safe on Sui.</b> Your Lofimon are in your wallet now.', 5); } else if (cloud.error && !book.open) note(`${cloud.error}.`, 6);
  };
  const keys = new Set(), book = createBook(el, () => { keys.clear(); hud(); }, { chain, cloud: () => cloud, act: sui });
  const stand = (spots, yaws, foe) => { Object.assign(pl, { x: spots[0].x - 3, z: spots[0].z + 2.2, yaw: yaws[0], y: 0, vx: 0, vz: 0 }); rival.hidden = !foe; if (foe) Object.assign(rival, { x: spots[1].x + 3.1, z: spots[1].z - 2.6, yaw: yaws[1], act: 'idle' }); };
  const battle = createBattle({ ctx, scene, fx, arena, parts, page: el, camera, wait, stand, icon });
  let mode = 'walk', starters = [], intro = 0, near = null, t = 0, cupAt = -1, run = 0; // run: a number that changes when you leave, so nothing carries on after

  // ------------------------------------------------ the wild ones
  const spot = () => { for (let i = 0; i < 40; i++) { const a = rng() * 6.283, r = 5 + rng() * 9, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 9.5 && Math.abs(x) < 7) continue; if (z < -10.5 && Math.abs(x) < 6) continue; if (wilds.every((w) => Math.hypot(w.a.x - x, w.a.z - z) > 4.5) && Math.hypot(pl.x - x, pl.z - z) > 5) return [x, z]; } return [rng() * 10 - 5, rng() * 10 - 5]; };
  let making = 0; async function another() { if (making + wilds.length >= WILD) return; making++; const mine = run; try { const w = wildOne(rng, topLevel(), [...wilds.map((q) => q.a.id), ...(owned() < 26 && rng() < 0.6 ? Object.keys(rec.mons) : [])]), a = await spawn(ctx, scene, w.id); if (mine !== run && !api.active) { a.dispose(); return; } const [x, z] = spot(); a.put(x, z, rng() * 6); a.do('enter'); a.root.visible = false; fx.burst(V(x, 0.6, z), [0xffffff, 0xbfe9ff], 24, { v: 4 }); const tag = document.createElement('div'); tag.innerHTML = `<b>${BY[w.id].name}</b> Lv ${w.lv}${rec.mons[w.id] ? '' : ' <s>new</s>'}`; tag.style.setProperty('--c', CLANS[BY[w.id].clan].color); $('.l-tags').appendChild(tag); wilds.push({ a, lv: w.lv, to: null, rest: 1 + rng() * 3, tag }); if (BY[w.id].rarity === 'legend' && mode === 'walk') { arena.show(BY[w.id].name.toUpperCase(), 'A legend is on the ice!', CLANS[BY[w.id].clan].color); note(`<b>A legend walks in: ${BY[w.id].name}!</b>`, 5); arena.cheer(1.2); } } catch (e) { console.warn('lofimon:', e); } finally { making--; } }
  const roam = (w, dt) => { const a = w.a; if (w.rest > 0) { w.rest -= dt; a.speed += (0 - a.speed) * Math.min(1, dt * 6); if (w.rest <= 0) { const q = rng() * 6.283, r = 3 + rng() * 5; w.to = [a.x + Math.sin(q) * r, a.z + Math.cos(q) * r]; if (Math.hypot(...w.to) > FIELD - 3 - a.size.r) { const k = (4 + rng() * 5) / Math.hypot(...w.to); w.to = [w.to[0] * k, w.to[1] * k]; } if (rng() < 0.25) a.do(rng() < 0.5 ? 'look' : 'cheer'); } return; }
    const dx = w.to[0] - a.x, dz = w.to[1] - a.z, d = Math.hypot(dx, dz), v = 0.9 + a.d.spd * 0.012; if (d < 0.4) { w.rest = 1.5 + rng() * 5; return; } a.yaw = lerpA(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 3)); a.speed += (v * 0.55 - a.speed) * Math.min(1, dt * 4); a.x += Math.sin(a.yaw) * v * dt; a.z += Math.cos(a.yaw) * v * dt;
    for (const o of [...wilds.map((q) => q.a), pl]) { if (o === a) continue; const ex = a.x - o.x, ez = a.z - o.z, e = Math.hypot(ex, ez) || 1, R = a.size.r + (o.size?.r || 0.5) + 0.2; if (e < R) { a.x += (ex / e) * (R - e); a.z += (ez / e) * (R - e); if (rng() < 0.03) w.rest = 0.6; } } };
  const drop = (w) => { w.tag.remove(); w.a.dispose(); const i = wilds.indexOf(w); if (i >= 0) wilds.splice(i, 1); };

  // ------------------------------------------------ the first friend
  let offering = false; async function offer() { mode = 'walk'; for (const s of starters) s.dispose(); starters = []; offering = true; starters = await Promise.all(STARTERS.map((id) => spawn(ctx, scene, id))); starters.forEach((a, i) => { a.put((i - 1) * 4.2, 1 + Math.abs(i - 1) * 1.1, (1 - i) * 0.35); a.do('enter'); see(a.id); }); offering = false; arrive(); }
  // they turned up on Sui while the three were waiting on the ice
  const arrive = () => { if (!owned() && !starters.length && !offering && mode === 'walk' && cloud.state === 'safe') { while (wilds.length) drop(wilds[0]); offer(); note('<b>This wallet has no Lofimon yet.</b> Choose a first friend.', 7); return; } if (!owned() || !starters.length || mode !== 'walk' || starters.some((s) => s.chosen)) return; for (const s of starters) s.dispose(); starters = []; near = null; arena.show('LOFIMON', `${owned()} of 30 found`); note(`<b>Welcome back!</b> ${owned() === 1 ? 'Your Lofimon was' : `Your ${owned()} Lofimon were`} waiting for you on Sui.`, 7); sfx.goldChime(); arena.cheer(1); for (let i = wilds.length; i < WILD; i++) another(); };
  async function choose(a) { if (a.chosen) return; mode = 'scene'; sfx.cry(a.id); const mine = run, d = a.d, yes = await book.ask(`${d.name}?`, `<div class="pick">${icon(a.id, 'big')}<div><p>${d.note}</p><p><i class="clan" style="--c:${CLANS[d.clan].color}">${CLANS[d.clan].name}</i> ${CLANS[d.clan].why}.</p></div></div>`, [['y', 'Choose it'], ['n', 'Keep looking']]); if (mine !== run) return; if (yes !== 'y') { mode = 'walk'; arrive(); return; }
    a.chosen = true; a.do('cheer'); fx.confetti(V(a.x, 1.5, a.z)); sfx.fanfare(); arena.cheer(1.2); keep(a.id, 2); hud(); note(`<b>${d.name} is with you now.</b> Walk up to a wild Lofimon and press E.`, 7); await wait(1.5); if (mine !== run) return; for (const s of starters) if (s !== a) s.do('gulp'); a.do('gulp'); await wait(0.7); for (const s of starters) s.dispose(); starters = []; mode = 'walk'; for (let i = 0; i < WILD; i++) another(); }

  // ------------------------------------------------ meeting one
  const hideWilds = (on, but) => { for (const w of wilds) if (w.a !== but) w.a.root.position.y = on ? -50 : 0, w.away = on; };
  const back = (x, z, yaw) => { battle.stop(); for (const w of wilds) w.a.scale = 1; hideWilds(false); rival.hidden = true; Object.assign(pl, { x, z, yaw, vx: 0, vz: 0, y: 0 }); view.yaw = yaw; mode = 'walk'; keys.clear(); hud(); arena.mood = 0.15; arena.show('LOFIMON', `${owned()} of 30 found`); cloud.glide(); };
  const practise = (T, xp) => T.map((f) => { const up = gain(f.id, xp); return `<li>${icon(f.id)} <b>${BY[f.id].name}</b> +${xp} xp${up ? ` <s>Lv ${rec.mons[f.id].lv}!</s>` : ''}</li>`; }).join('');
  function meet(w) {
    if (!rec.team.length) return; const mine = run, T = team(), at = { x: pl.x, z: pl.z, yaw: pl.yaw }; mode = 'battle'; w.to = null; w.rest = 3; hideWilds(true, w.a); arena.show(BY[w.a.id].name.toUpperCase(), `Wild · ${CLANS[BY[w.a.id].clan].name} clan · Lv ${w.lv}`, CLANS[BY[w.a.id].clan].color); arena.mood = 0.3;
    battle.start({ mine: T, theirs: [fighter(w.a.id, w.lv)], wild: true, wit: 0.45 + w.lv * 0.03, seed: (rng() * 4294967296) >>> 0, title: 'It', actor: w.a, done: async (how) => {
      if (mine !== run) return; const d = BY[w.a.id], stars = { common: 1, rare: 2, legend: 4 }[d.rarity]; let html = '', title = '';
      if (how === 'caught') { const fresh = keep(d.id, w.lv), n = fresh ? 12 * stars : 4 * stars; fun.economy.earn(n, null, true); title = fresh ? `${d.name} joins you!` : `${d.name} again!`; html = `<div class="pick">${icon(d.id, 'big')}<div><p>${d.note}</p><p>${fresh ? `Number ${d.n} in your Lofidex, ${owned()} of 30 found.` : 'It teaches yours a few tricks.'} +${n} ❄</p></div></div><ul class="xp">${practise(T, 12 + w.lv * 4)}</ul>`; }
      if (how === 'win') { const n = 4 + w.lv; fun.economy.earn(n, null, true); if (rng() < 0.3) { rec.globes.gold++; save(); html = '<p>It left a <b>Golden Globe</b> behind.</p>'; } title = 'Well played!'; html = `<p>${d.name} naps it off and trots away. +${n} ❄</p>${html}<ul class="xp">${practise(T, 18 + w.lv * 6)}</ul>`; }
      if (how === 'loss') { title = 'Time for cocoa'; html = `<p>${d.name} was too strong this time. Your team is rested and ready again. Try a clan that beats ${CLANS[d.clan].name}.</p><ul class="xp">${practise(T, 6 + w.lv * 2)}</ul>`; }
      if (title) await book.ask(title, html, [['ok', 'Back to the ice']]); if (mine !== run) return; if (how === 'caught' || how === 'win') drop(w); back(at.x, at.z, at.yaw); setTimeout(() => { if (mine === run) another(); }, 1500);
    } });
  }

  // ------------------------------------------------ the Frost Cup
  async function frostCup() {
    if (!rec.team.length) return; mode = 'scene'; const mine = run, go = await book.ask('The Frost Cup', `<p>Eight challengers, one after another. A mug of cocoa in between gives everyone half their health back. Every win pays; the whole Cup pays best.</p><ol class="cups">${CUP.map((c, i) => `<li class="${i < rec.cup.best ? 'won' : ''}"><b>${c.name}</b> ${c.title} <em>Lv ${c.lv}</em></li>`).join('')}</ol><p>Your team: ${rec.team.map((id) => `<b>${BY[id].name}</b> Lv ${rec.mons[id].lv}`).join(', ')}${rec.team.length < 3 ? '. There is room for more: catch a few first.' : '.'}</p>`, [['go', 'Step into the ring'], ['no', 'Not yet']]);
    if (mine !== run) return; if (go !== 'go') { mode = 'walk'; return; } const T = team(); cupAt = 0; hideWilds(true);
    for (;;) {
      const c = CUP[cupAt]; for (const f of T) f.lv = rec.mons[f.id].lv; mode = 'battle'; arena.mood = 0.35 + cupAt * 0.06; arena.show(c.name.toUpperCase(), `Frost Cup · ${cupAt + 1} of 8 · ${c.title}`, '#ffd25a'); const h = (x) => { const q = new THREE.Color(x); return [q.r, q.g, q.b]; }; rival.c.aFur = h(c.fur); rival.c.aCloth = h(c.accent); rival.c.aAccent = h(0xffd25a);
      const how = await new Promise((res) => battle.start({ mine: T, theirs: c.team.map((id) => fighter(id, c.lv)), wild: false, wit: 0.55 + cupAt * 0.055, seed: (rng() * 4294967296) >>> 0, title: c.name, done: res })); if (mine !== run) return;
      if (how !== 'win') { const n = cupAt * 10; if (how === 'loss') { rival.act = 'cheer'; await book.ask(`${c.name} wins this one`, `<p>You got past ${cupAt} of 8. Your best is ${rec.cup.best}.</p><p>${CLANS[BY[c.team[0]].clan].name} is weak to ${Object.values(CLANS).find((k) => k.beats === BY[c.team[0]].clan).name}: bring one along.</p>`, [['ok', 'Back to the ice']]); if (mine !== run) return; } void n; break; }
      rival.act = 'clap'; fx.confetti(V(0, 2, 0), 160); sfx.fanfare(); cupAt++; const pay = 8 + cupAt * 5; fun.economy.earn(pay, null, true); if (cupAt > rec.cup.best) rec.cup.best = cupAt; let prize = `+${pay} ❄`; if (cupAt % 2 === 0) { rec.globes.gold += 2; prize += ' · 2 Golden Globes'; }
      if (cupAt >= CUP.length) { rec.cup.wins++; rec.globes.aurora += 2; save(); fun.economy.earn(150, null, true); arena.show('CHAMPION!', 'The Frost Cup is yours', '#ffd25a'); arena.mood = 1; fx.confetti(V(-3, 2, 2), 200); fx.confetti(V(3, 2, 2), 200); await wait(1.4); if (mine !== run) return; await book.ask('Champion of the Frost Cup!', `<p>Nonna Glacia takes off her hat to you. The whole colosseum is on its feet.</p><p>+${pay + 150} ❄ · 2 Aurora Globes</p><ul class="xp">${practise(T, 90)}</ul>`, [['ok', 'Take a bow']]); break; }
      save(); const xp = practise(T, 24 + cupAt * 9); for (const f of T) { f.hp = Math.min(f.max, f.hp + Math.round(f.max * 0.5)); f.up = { atk: 0, def: 0, spd: 0 }; f.breath = 2; f.frozen = false; f.mends = f.helps = 0; } const next = CUP[cupAt];
      const on = await book.ask(`${c.name} is out!`, `<p>${prize}. Cocoa for everyone.</p><ul class="xp">${xp}</ul><p>Next: <b>${next.name}</b>, ${next.title}, Lv ${next.lv}: ${next.team.map((id) => (rec.seen[id] ? BY[id].name : '???')).join(', ')}.</p>`, [['go', `Face ${next.name}`], ['no', 'Stop here']]); if (mine !== run) return; battle.stop(); if (on !== 'go') break;
    }
    cupAt = -1; if (mine !== run) return; back(0, -10.4, Math.PI);
  }
  // ------------------------------------------------ against another player
  // Everyone's Lofimon fight at the same level, so it is the team and the choices that count.
  let guest = null, locked = false, shownDuel = '';
  const duel = createDuel(fun, { team: () => rec.team, onChange: (what) => {
    if (what === 'over') { battle.over(); return; } if (mode === 'battle' && duel.playing) return;
    if (what === 'came') { note(`<b>${esc(duel.mate.name)} is at the colosseum!</b> The duel starts as soon as you are both ready.`, 5); sfx.goldChime(); arena.cheer(1); }
    if (what === 'went') note('Your challenger has gone home. Still waiting for the next one.', 5); if (what === 'lost') note('The duelling posts can’t be reached right now. Try again in a little while.', 6);
  } });
  const link = async () => { const url = duel.link(), text = 'Battle me in Lofimon, at the Frost Colosseum in Lofiland 🐉'; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Lofimon', text, url }); else { await navigator.clipboard.writeText(url); note('<b>Link copied.</b> Send it to a friend: whoever opens it meets you here. Walk about while you wait.', 8); } } catch (e) { if (e?.name !== 'AbortError') note(`Send this link to a friend: ${esc(url)}`, 20); } };
  async function challenge() {
    if (duel.on) { duel.close(); note('No duel, then. The posts are always open.', 4); return; } mode = 'scene'; const mine = run, a = await book.ask('Duel another player', `<p>Up to three Lofimon each, all at level ${DUEL_LV}, so it is the team and the choices that count. You both choose at the same time; the faster one goes first.</p><p>Your team: ${rec.team.map((id) => `<b>${BY[id].name}</b>`).join(', ')}. If your friend has fewer, you play with as many as they have.</p>${rec.duel.played ? `<p>Duels won: <b>${rec.duel.won}</b> of ${rec.duel.played}.</p>` : ''}`, [['friend', 'Invite a friend'], ['any', 'Find anyone'], ['no', 'Not yet']]);
    if (mine !== run) return; mode = 'walk'; if (a === 'friend') { duel.open(fun.presence.id); link(); } else if (a === 'any') { duel.open(); note('<b>Your name is on the post.</b> The next one to look for a duel meets you. Walk about while you wait.', 7); }
  }
  const strip = () => { const m = duel.mate, txt = !duel.on || duel.playing ? '' : !duel.here ? 'Opening the duelling posts…' : !m ? 'Waiting for a challenger' : locked ? `${esc(m.name)} is ready!` : !rec.team.length ? `${esc(m.name)} is waiting: choose your first Lofimon` : `${esc(m.name)} is here, finishing something first`, html = txt && `<i></i><b>${txt}</b>${m ? '' : `${duel.room === fun.presence.id ? '<button type="button" data-d="link">Copy the link</button>' : ''}`}<button type="button" data-d="stop">Stop</button>`; if (html === shownDuel) return; shownDuel = html; const d = $('.l-duel'); d.innerHTML = html; d.classList.toggle('hidden', !html); };
  // called every frame: when both are free, the two are taken to the ring
  const pair = () => {
    if (!duel.on) { if (locked) { locked = false; if (mode === 'scene') mode = 'walk'; } strip(); return; } if (duel.playing) { strip(); return; }
    const free = (mode === 'walk' || locked) && !book.open && intro <= 0 && rec.team.length > 0 && !starters.length && !!duel.mate, M = duel.settle(free), lock = duel.stage === 2; if (M) { locked = false; fight(M); return; }
    if (lock !== locked) { locked = lock; mode = lock ? 'scene' : 'walk'; } strip();
  };
  async function fight(M) {
    const mine = run, at = { x: pl.x, z: pl.z, yaw: pl.yaw }, name = esc(M.mate.name), fit = (T) => T.map((id) => fighter(id, DUEL_LV)); mode = 'battle'; hideWilds(true); strip(); arena.mood = 0.4; arena.show(M.mate.name.toUpperCase(), 'A duel between two yetis', '#c79bff');
    const pose = { swing: { value: V(0, 0, 0) }, side: { value: new THREE.Vector2(0.14, 0.14) } }, g = mateYeti(ctx, M.mate, pose), tag = mateTag(ctx, M.mate, 1.7); tag.position.y = 2.5; g.add(tag); scene.add(g); guest = { g, pose, happy: 0 };
    const how = await new Promise((res) => battle.start({ mine: fit(M.mine), theirs: fit(M.theirs), wild: false, seed: M.seed, flip: M.flip, title: name, duel, done: (h) => res(h) })), turns = battle.st.b?.turn || 0; if (mine !== run) return; const mateId = M.mate.id; duel.done();
    const won = how === 'win' || how === 'gave' || how === 'left', count = turns >= 2 && how !== 'apart' && how !== 'lost'; if (guest) guest.happy = won ? 0 : 1; let html = '';
    if (count) { rec.duel.played++; if (won) rec.duel.won++; save(); const n = won ? 24 : 8; fun.economy.earn(n, null, true); html = `<p>+${n} ❄ · Duels won: <b>${rec.duel.won}</b> of ${rec.duel.played}</p><ul class="xp">${practise(M.mine.map((id) => ({ id })), won ? 40 : 18)}</ul>`; }
    if (won) { arena.cheer(1.2); fx.confetti(V(0, 2, 0), 160); sfx.fanfare(); }
    const [title, line] = { win: ['You win the duel!', `${name} bows and shakes your paw.`], loss: [`${name} wins this one`, 'Good fight. A different first Lofimon may surprise them next time.'], gave: ['You win the duel!', `${name} gave up.`], left: ['The match is yours', `${name} has left the ring.`], quit: ['You gave up', `${name} takes this one.`], slow: ['Too slow', 'You took too long to choose, so the match went to the other side.'], lost: ['The connection dropped', 'Nobody wins and nobody loses.'], apart: ['Called off', 'The two arenas did not agree on what happened, so this one doesn’t count.'] }[how] || ['The duel is over', ''];
    const again = (how === 'win' || how === 'loss') && duel.mate?.id === mateId, a = await book.ask(title, `<p>${line}</p>${html}`, again ? [['again', 'Play again'], ['ok', 'Back to the ice']] : [['ok', 'Back to the ice']]); if (mine !== run) return;
    guest?.g.removeFromParent(); guest = null; back(at.x, at.z, at.yaw); if (a !== 'again') duel.close(); else if (duel.mate?.id !== mateId) { duel.close(); note(`${name} has gone home.`, 5); }
  }
  const help = async () => { mode = 'scene'; const mine = run, a = await book.ask('Oma Flake keeps the globes', `<p>“Walk up to one, say hello, and play until it is tired. Then throw a globe. They only move in if they like you.”</p><p>${Object.values(CLANS).map((c) => `<i class="clan" style="--c:${c.color}">${c.name}</i>`).join(' › ')} › each beats the next.</p><p>Attacks cost breath, and every turn gives one back. Press as the ring closes on the circle to hit harder.</p>`, [['book', 'Open the Lofidex'], ['ok', 'Thank you']]); if (mine !== run) return; mode = 'walk'; if (a === 'book') book.show(); };
  const talk = [
    { p: keeper, r: 3, label: () => (owned() ? 'Ask Oma Flake how it works' : 'Oma Flake: choose one of the three!'), act: help },
    { p: herald, r: 3.6, label: () => (rec.team.length ? `Enter the Frost Cup${rec.cup.best ? ` · best ${rec.cup.best} of 8` : ''}` : null), act: frostCup },
    { p: marshal, r: 3.6, label: () => (DUELS && rec.team.length ? (duel.on ? 'Take your name off the duelling post' : 'Duel another player') : null), act: challenge },
    { p: { x: 0, z: 25.5 }, r: 3.4, label: () => 'Back to Lofiland', act: () => api.leave?.() },
  ];

  // ------------------------------------------------ every frame
  const path = [[[-46, 34, 58], [0, 12, 10]], [[-14, 27, 34], [0, 5, -4]], [[0, 3.4, 22.6], [0, 2, 4]]], INTRO = 6, q2 = (a, b, c, u) => a.map((v, i) => (1 - u) ** 2 * v + 2 * u * (1 - u) * b[i] + u * u * c[i]);
  function update(dt) {
    dt = Math.min(0.1, dt * battle.ff); t += dt; for (const w of [...timers]) { w.t -= dt; if (w.t <= 0) { timers.delete(w); w.res(); } } if (noteT > 0) { noteT -= dt; if (noteT <= 0) $('.l-note').classList.add('hidden'); }
    tune(); pair(); if (guest) { const p = battle.spots[1], hop = guest.happy ? Math.abs(Math.sin(t * 7)) : 0; guest.g.position.set(p.x + 3.1, hop * 0.25, p.z - 2.6); guest.g.rotation.y = -0.4; guest.pose.side.value.setScalar(0.14 + Math.sin(t * 1.6) * 0.04 + guest.happy * 1.5); guest.g.userData.tick(t); }
    const px = innerHeight * ctx.renderer.getPixelRatio(), walking = mode === 'walk' && !book.open && intro <= 0, fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
    let f = 0, s = 0; if (walking) { f = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')); s = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')); }
    const n = Math.hypot(f, s) || 1, sp = f || s ? (fast ? 7.2 : 3.8) : 0, fx_ = Math.sin(view.yaw), fz = Math.cos(view.yaw), k = Math.min(1, dt * 10); pl.vx += (((fx_ * f - fz * s) / n) * sp - pl.vx) * k; pl.vz += (((fz * f + fx_ * s) / n) * sp - pl.vz) * k;
    const ox = pl.x, oz = pl.z; if (mode === 'walk') { pl.x += pl.vx * dt; pl.z += pl.vz * dt; const r = Math.hypot(pl.x, pl.z), way = Math.abs(pl.x) < 3.4 && pl.z > 0; if (way && r > FIELD - 0.8) { pl.x = Math.max(-2.9, Math.min(2.9, pl.x)); pl.z = Math.min(29, pl.z); } else if (r > FIELD - 0.8) { pl.x *= (FIELD - 0.8) / r; pl.z *= (FIELD - 0.8) / r; }
      for (const o of [...wilds.map((w) => w.a), ...starters, ...crowd.people.filter((p) => !p.hidden), { x: -6.2, z: -13.3, r: 1.1 }, { x: -5.5, z: 14.95, r: 1.5 }, ...(DUELS ? [{ x: 5.4, z: -13.9, r: 0.6 }, { x: 7.6, z: -13.3, r: 0.6 }] : [])]) { const R = (o.size?.r ? o.size.r * 0.8 : o.r || 0.45) + 0.45, dx = pl.x - o.x, dz = pl.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < R) { pl.x = o.x + (dx / d) * R; pl.z = o.z + (dz / d) * R; } } }
    pl.vy -= 13 * dt; pl.y = Math.max(0, pl.y + pl.vy * dt); if (!pl.y) pl.vy = Math.max(0, pl.vy);
    const v = Math.hypot(pl.x - ox, pl.z - oz) / Math.max(dt, 1e-3), amp = Math.min(1, v / 3); if (sp) pl.yaw = lerpA(pl.yaw, Math.atan2(pl.vx, pl.vz), Math.min(1, dt * 12)); pl.phase += v * dt * ctx.STRIDE * (fast ? 0.7 : 0.95); const sw = Math.sin(pl.phase), arm = pl.y > 0.02 ? 0.45 : 0.14 + Math.sin(t * 1.6) * 0.04 * (1 - amp), hail = mode === 'battle' && battle.st.result && battle.st.result !== 'loss' ? 1 : 0;
    own.position.set(pl.x, pl.y + Math.abs(sw) * 0.06 * amp + hail * Math.abs(Math.sin(t * 7)) * 0.25, pl.z); own.rotation.set((fast ? 0.13 : 0.05) * amp, pl.yaw, 0); swing.value.set(sw * 0.6 * amp, sw * 0.55 * amp, 0.05); side.value.set(arm + hail * 1.5, arm + hail * 1.5);
    // the others
    for (const w of wilds) { if (w.away) continue; if (mode !== 'battle') roam(w, dt); if (battle.on && battle.st.act[1] === w.a) continue; w.a.update(t, dt, px); }
    for (const a of starters) { a.yaw = lerpA(a.yaw, Math.atan2(pl.x - a.x, pl.z - a.z), Math.min(1, dt * 2)); a.update(t, dt, px); }
    crowd.update(t, dt, camera, () => true); rack.forEach((g, i) => { g.group.rotation.y = t * 0.6 + i; }); cup.rotation.y = t * 0.5; cup.position.y = 0.9 + Math.sin(t * 1.4) * 0.05;
    // the camera
    if (battle.on) battle.update(t, dt); else if (intro > 0) { intro -= dt; const u = 1 - Math.max(0, intro) / INTRO, e = u * u * (3 - 2 * u); camera.position.set(...q2(path[0][0], path[1][0], path[2][0], e)); camera.lookAt(V(...q2(path[0][1], path[1][1], path[2][1], e))); el.classList.toggle('intro', intro > 0); }
    else { const cp = Math.cos(view.pitch), ty = 1.7 + pl.y * 0.6, R = Math.min(view.dist, 24), tx = pl.x - Math.sin(view.yaw) * cp * R, tz = pl.z - Math.cos(view.yaw) * cp * R; let q = 1; const r = Math.hypot(tx, tz), corridor = Math.abs(tx) < 3 && tz > 0; if (r > 17.2 && !corridor) { let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, x = pl.x + (tx - pl.x) * m, z = pl.z + (tz - pl.z) * m; if (Math.hypot(x, z) < 17.2 || (Math.abs(x) < 3 && z > 0)) lo = m; else hi = m; } q = Math.max(0.14, lo); } api.near = api.near === undefined || q < api.near ? q : api.near + (q - api.near) * Math.min(1, dt * 5); q = api.near;
      camera.position.set(pl.x + (tx - pl.x) * q, Math.max(0.5, ty + Math.sin(view.pitch) * R * (0.35 + 0.65 * q) + (1 - q) * 1.6), pl.z + (tz - pl.z) * q); camera.lookAt(pl.x, ty + 0.3, pl.z); const fov = innerWidth < innerHeight ? 72 : 56; if (camera.fov !== fov) camera.fov = fov; }
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); own.visible = camera.position.distanceTo(own.position) > 1.6;
    fx.update(dt * battle.rate, t); arena.update(t, dt, camera);
    // names over the wild ones, and who is in reach
    near = null; let bd = 1e9; for (const w of wilds) { const a = w.a, d = Math.hypot(a.x - pl.x, a.z - pl.z), vis = walking && d < 13 && !w.away; w.tag.style.display = vis ? '' : 'none'; if (vis) { const p = V(a.x, a.size.h + 0.7 + (a.float ? 0.4 : 0), a.z).project(camera); if (p.z > 1) w.tag.style.display = 'none'; else w.tag.style.transform = `translate(${((p.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-p.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; } if (walking && d < a.size.r + 2.4 && d < bd && !a.act) { bd = d; near = { label: () => `Meet ${a.d.name}${rec.mons[a.id] ? '' : ' (not in your Lofidex)'}`, act: () => meet(w) }; } }
    if (walking) { for (const a of starters) { const d = Math.hypot(a.x - pl.x, a.z - pl.z); if (d < 2.6 && d < bd) { bd = d; near = { label: () => `Look at ${a.d.name}`, act: () => choose(a) }; } } for (const o of talk) { const d = Math.hypot(o.p.x - pl.x, o.p.z - pl.z); if (d < o.r && d < bd && o.label()) { bd = d; near = o; } } }
    const txt = near ? near.label() : '', pr = $('.l-prompt'); if (pr.dataset.t !== txt) { pr.dataset.t = txt; pr.innerHTML = `<kbd>E</kbd> ${txt}`; pr.classList.toggle('hidden', !txt); }
  }

  // ------------------------------------------------ hands on
  const press = (code) => { if (book.open) { book.press(code); return; } if (battle.on) { battle.press(code); return; } if (code === 'Escape') { api.leave?.(); return; } if (intro > 0.3) { intro = 0.05; return; } if (mode !== 'walk') return; if (code === 'KeyE' && near) near.act(); else if (code === 'Space' && !pl.y) pl.vy = 5; else if (code === 'KeyB' || code === 'Tab') book.show(); };
  $('.l-duel').addEventListener('click', (e) => { const d = e.target.closest('[data-d]')?.dataset.d; if (d === 'link') link(); if (d === 'stop') { duel.close(); sfx.pop(); } });
  el.querySelector('.l-btns').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'Escape') { if (!battle.on) api.leave?.(); } else if (b.dataset.k === 'cloud') { b.blur(); if (cloud.state === 'local' && !owned()) sui('connect'); else if (cloud.state === 'new') sui('save'); else book.show(); } else press(b.dataset.k); }); $('.l-prompt').addEventListener('click', () => press('KeyE'));
  const ptr = new Map(); let pinch = 0; el.addEventListener('pointerdown', (e) => { if (e.target !== el) return; if (intro > 0.3) { intro = 0.05; return; } ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.dist = Math.max(3, Math.min(20, view.dist * (pinch / d))); pinch = d; return; } view.yaw -= dx * 0.0052; view.pitch = Math.max(-0.05, Math.min(1.15, view.pitch + dy * 0.004)); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { ptr.delete(e.pointerId); pinch = 0; }); el.addEventListener('wheel', (e) => { if (e.target.closest('#lmBook')) return; e.preventDefault(); view.dist = Math.max(3, Math.min(20, view.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });

  const tune = () => { const k = !api.active || !ctx.music.on ? null : mode === 'battle' ? 'battle' : 'hub'; sfx.music(k); };
  const api = {
    scene, camera, keys, press, update, pl, view, battle, book, wilds, rec, fx, arena, meet, frostCup, duel, sfx, active: false, leave: null, spawnFor: (id) => spawn(ctx, scene, id), get mode() { return mode; }, get starters() { return starters; }, set intro(v) { intro = v; }, choose,
    cloud, async show(long) { run++; api.active = true; sfx.ready('battle'); el.classList.remove('hidden'); if (rec.globes.snow < 10) rec.globes.snow = 10; save(); hud(); keys.clear(); ptr.clear(); Object.assign(pl, { x: 0, z: START.z, y: 0, vx: 0, vz: 0, vy: 0, yaw: Math.PI }); Object.assign(view, { yaw: Math.PI, pitch: 0.2 }); mode = 'walk'; intro = long ? INTRO : 0; el.classList.toggle('intro', intro > 0); arena.cheer(1); arena.show('LOFIMON', owned() ? `${owned()} of 30 found` : 'Thirty to find. One Frost Cup.');
      const mine = run, look = cloud.pull(); if (!owned() && cloud.on && chain.address()) { note('Looking for your Lofimon on Sui…', 5); await Promise.race([look, wait(5)]); if (mine !== run) return; }
      if (!owned()) { offer(); note('<b>Welcome to the Frost Colosseum!</b> Three Lofimon wait on the ice. Choose your first friend.', 9); } else for (let i = wilds.length; i < WILD; i++) another(); },
    // an invite link: into that friend's room (after a first Lofimon, for someone new)
    join(id) { if (DUELS && !duel.on) { duel.open(id); note('<b>Your friend is waiting for a duel.</b>', 5); } },
    hide() { cloud.glide(true); sfx.music(null); run++; duel.close(); locked = false; guest?.g.removeFromParent(); guest = null; api.active = false; battle.stop(); hideWilds(false); if (book.open) book.close(); mode = 'walk'; cupAt = -1; timers.clear(); el.classList.add('hidden'); keys.clear(); },
  };
  let known; if (cloud.on) chain.onChange(() => { const who = chain.address(); if (who === known) return; known = who; if (api.active) void cloud.pull(); });
  return api;
}
