// The arena acts out what rules.js decides: the camera, the timing ring, the snow globes, and the page's buttons.
import * as THREE from 'three';
import * as sfx from '../fun/audio.js';
import { BY, CLANS, GLOBES } from './dex.js';
import { MAX_BREATH, active, against, catchOdds, health, movesOf, newBattle, turn } from './rules.js';
import { sizeOf, spawn } from './mons.js';
import { globeOf } from './arena.js';
import { rec, save, see } from './save.js';
import { createCine } from './cine.js';
import { THINK } from './duel.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const STAT = { atk: 'Attack', def: 'Defence', spd: 'Speed' };
export const chip = (c) => `<i class="clan" style="--c:${CLANS[c].color}">${CLANS[c].name}</i>`;

export function createBattle({ ctx, scene, fx, arena, parts, page, camera, wait, stand, icon }) {
  const el = document.createElement('div'); el.id = 'lmBattle'; el.className = 'hidden';
  el.innerHTML = `<div class="lb-card me"></div><div class="lb-card foe"></div><div class="lb-ring hidden"><i></i><b></b><span></span></div><div class="lb-pops"></div><div class="lb-clock hidden"></div>
    <div class="lb-low"><div class="lb-msg"></div><div class="lb-acts"><div class="lb-moves"></div><div class="lb-side"></div></div><div class="lb-sub hidden"></div></div>`;
  page.appendChild(el); const $ = (s) => el.querySelector(s);
  const st = { on: false, b: null, busy: true, sub: null, act: [null, null] }, spots = [V(-2.3, 0, 5.4), V(2.3, 0, -5.4)], yaws = [Math.PI - 0.4, -0.4];
  const cam = { pos: V(1, 4, 14), look: V(0, 1.7, -1), to: V(), at: V(), k: 4, name: '' }, v1 = V(), v2 = V();
  const globes = {}; const globe = (kind) => (globes[kind] ||= (() => { const g = globeOf(parts, GLOBES[kind]?.color || '#4da2ff', 1.25); g.group.visible = false; scene.add(g.group); return g; })());

  const cine = createCine({ el, camera, fx, arena, wait, icon });

  // ------------------------------------------------ the page
  const card = (s) => { const f = active(st.b, s), d = BY[f.id], T = st.b.sides[s].team, up = Object.entries(f.up).filter(([, n]) => n).map(([k, n]) => `<u class="${n > 0 ? 'up' : 'dn'}">${n > 0 ? '▲' : '▼'} ${STAT[k]}</u>`).join('') + (f.frozen ? '<u class="fz">Frozen</u>' : '');
    $(s ? '.foe' : '.me').innerHTML = `<div class="nm"><b>${d.name}</b>${chip(d.clan)}<em>Lv ${f.lv}</em></div><div class="hp"><i style="width:${(f.hp / f.max) * 100}%" class="${f.hp < f.max * 0.25 ? 'low' : f.hp < f.max * 0.5 ? 'mid' : ''}"></i></div>
      <div class="rw"><span>${f.hp} / ${f.max}</span>${s ? '' : `<span class="br" title="Breath: attacks cost it, every turn gives one back">${[...Array(MAX_BREATH)].map((_, i) => `<q class="${i < f.breath ? 'on' : ''}"></q>`).join('')}</span>`}<span class="tm">${T.length > 1 ? T.map((x) => `<q class="${x.hp > 0 ? 'on' : ''}"></q>`).join('') : ''}</span></div><div class="ups">${up}</div>`; };
  const cards = () => { card(0); card(1); };
  const say = (html) => { $('.lb-msg').innerHTML = html; };
  // how far apart they stand depends on how big they are; little ones stand on their dignity
  const settle = () => { for (const s of [0, 1]) { const z = active(st.b, s), r = sizeOf(z.id).r; spots[s].z = (s ? -1 : 1) * (2.7 + r * 1.05); spots[s].x = (s ? 1 : -1) * (1.7 + r * 0.35); } };
  const boost = (id) => Math.max(1, Math.min(1.35, 2.5 / sizeOf(id).h));
  const project = (p) => { v1.copy(p).project(camera); return [(v1.x * 0.5 + 0.5) * innerWidth, (-v1.y * 0.5 + 0.5) * innerHeight]; };
  const pop = (s, html, cls = '') => { const a = st.act[s]; if (!a) return; const [x, y] = project(v2.set(a.x + a.off.x, a.off.y + a.size.h * a.scale * 0.8, a.z + a.off.z)), d = document.createElement('div'); d.className = cls; d.innerHTML = html; if (/low/.test(cls)) d.style.marginTop = '86px'; d.style.left = `${Math.max(70, Math.min(innerWidth - 70, x + rnd(-18, 18)))}px`; d.style.top = `${Math.max(/huge/.test(cls) ? innerHeight * 0.24 : 90, y)}px`; $('.lb-pops').appendChild(d); setTimeout(() => d.remove(), 1300); };
  function menu() {
    const b = st.b, f = active(b, 0), foe = BY[active(b, 1).id], low = $('.lb-low'); st.sub = null; $('.lb-sub').classList.add('hidden'); low.classList.toggle('busy', st.busy); if (st.busy) return;
    $('.lb-moves').innerHTML = movesOf(f.id).map((m, i) => { const e = m.kind === 'hit' ? against(m.clan, foe.clan) : 1; return `<button type="button" data-a="move${i}" style="--c:${CLANS[m.clan].color}" ${m.cost > f.breath ? 'disabled' : ''} class="${m.sig ? 'sig' : ''}"><kbd>${i + 1}</kbd><b>${m.name}</b><span>${m.kind === 'hit' ? `${m.power} power` : 'Help'}${e > 1 ? ' · <s class="g">strong</s>' : e < 1 ? ' · <s class="w">weak</s>' : ''}</span><small>${m.text}</small><em>${[...Array(m.cost)].map(() => '<q></q>').join('') || 'free'}</em></button>`; }).join('');
    const G = rec.globes.snow + rec.globes.gold + rec.globes.aurora, rest = b.sides[0].team.filter((x, i) => i !== b.sides[0].at && x.hp > 0).length;
    $('.lb-side').innerHTML = `${b.wild ? `<button type="button" data-a="globes" class="gl" ${G ? '' : 'disabled'}><kbd>5</kbd><b>Snow globe</b><small>${G} left</small></button>` : ''}<button type="button" data-a="swap" ${rest ? '' : 'disabled'}><kbd>6</kbd><b>Swap</b><small>${rest} ready</small></button><button type="button" data-a="run"><kbd>7</kbd><b>${b.wild ? 'Leave' : 'Give up'}</b></button>`;
    if (!b.turn) say(`What will <b>${BY[f.id].name}</b> do?`);
  }
  function sub(kind) {
    const b = st.b, s = $('.lb-sub'); st.sub = kind; s.classList.remove('hidden');
    s.innerHTML = kind === 'globes' ? `<p>The weaker it is, the better a globe holds.</p>${Object.entries(GLOBES).map(([k, g], i) => `<button type="button" data-a="globe:${k}" style="--c:${g.color}" ${rec.globes[k] ? '' : 'disabled'}><kbd>${i + 1}</kbd><b>${g.name}</b><small>${rec.globes[k]} left · ${Math.round(catchOdds(active(b, 1), k, 1) * 100)}% with a good throw</small></button>`).join('')}<button type="button" data-a="back"><kbd>ESC</kbd><b>Back</b></button>`
      : `<p>${b.needSend ? 'Who goes next?' : 'Swapping takes your turn.'}</p>${b.sides[0].team.map((f, i) => `<button type="button" data-a="send${i}" style="--c:${CLANS[BY[f.id].clan].color}" ${f.hp > 0 && i !== b.sides[0].at ? '' : 'disabled'}><kbd>${i + 1}</kbd><b>${BY[f.id].name}</b><small>Lv ${f.lv} · ${f.hp} / ${f.max} · ${CLANS[BY[f.id].clan].name}</small></button>`).join('')}${b.needSend ? '' : '<button type="button" data-a="back"><kbd>ESC</kbd><b>Back</b></button>'}`;
  }

  // ------------------------------------------------ the ring: press as it closes on the circle
  let ring = null;
  const timing = (label, D = 1.15) => new Promise((res) => { ring = { t: 0, D, res }; const r = $('.lb-ring'); r.classList.remove('hidden', 'hit0', 'hit1', 'hit2'); r.querySelector('span').innerHTML = `<kbd>${matchMedia('(pointer: coarse)').matches ? 'TAP' : 'SPACE'}</kbd> ${label}`; });
  const ringAt = () => 2.7 - (ring.t / ring.D) * 2.1; // 1 is dead on
  const hitRing = () => { if (!ring || ring.done) return; const e = Math.abs(ringAt() - 1), q = e < 0.13 ? 2 : e < 0.36 ? 1 : 0; ring.done = true; st.rung = performance.now(); st.ff = 1; const r = $('.lb-ring'); r.classList.add(`hit${q}`); r.querySelector('span').textContent = ['Missed the beat', 'Good!', 'PERFECT!'][q]; if (q === 2) { sfx.goldChime(); arena.cheer(0.8); } else if (q) sfx.chime(4); else sfx.buzz(); const R = ring; setTimeout(() => { r.classList.add('hidden'); if (ring === R) ring = null; R.res(q); }, 260); };

  // ------------------------------------------------ the camera
  const mid = V();
  const shot = (name, k = 4) => {
    const was = cine.busy; cine.release(); cam.name = name; cam.k = k; const M = st.act[0], F = st.act[1], tall = innerWidth < innerHeight, hM = M?.size.h || 2, hF = F?.size.h || 2, rM = M?.size.r || 1, far = 1 + (Math.max(hM, hF) - 2) * 0.1;
    if (name === 'wide') { cam.to.set(tall ? 3.6 : 2.6 + rM * 0.4, 2.2 + hM * 0.45, spots[0].z + (tall ? 11 : 5.4) + rM * 1.5).multiplyScalar(tall ? 1 : far); cam.at.set(tall ? 0 : 0.5, (tall ? -0.6 : 0.75) + hF * 0.24, spots[1].z * 0.5); }
    else if (name === 'me') { cam.to.set(spots[0].x + 5.2 + rM, 1.6 + hM * 0.35, spots[0].z - 3.4 - rM); cam.at.set(spots[0].x + 0.4, hM * 0.5, spots[0].z); }
    else if (name === 'foe') { cam.to.set(spots[1].x + 2.2 + (F?.size.r || 1) * 0.6, 1.5 + hF * 0.35, spots[1].z + 5.6 + (F?.size.r || 1) * 1.5 + hF * 0.3); cam.at.set(spots[1].x, hF * 0.48, spots[1].z); }
    else if (name === 'globe') { cam.to.set(spots[1].x + 0.6, 1.5, spots[1].z + 3.6); cam.at.set(spots[1].x, 0.35, spots[1].z); }
    else if (name === 'trainer') { cam.to.set(spots[1].x + 1.2, 2.2, spots[1].z + 1.8); cam.at.set(spots[1].x + 3.1, 1.3, spots[1].z - 2.6); }
    if (was) { cam.pos.copy(cam.to).multiplyScalar(1.06); cam.look.copy(cam.at); } // a cut, not a flight
  };

  // ------------------------------------------------ throwing a globe from one place to another
  async function toss(kind, from, to, D = 0.62, h = 3) { const g = globe(kind); g.group.visible = true; g.open(0); g.group.rotation.set(0, 0, 0); g.fly = { from: from.clone(), to: to.clone(), t: 0, D, h }; sfx.whoosh(); await wait(D); g.fly = null; g.group.position.copy(to); g.group.rotation.set(0, 0, 0); return g; }
  async function send(s, idx, first) {
    settle(); const f = st.b.sides[s].team[idx], p = spots[s], old = st.act[s];
    if (old && !old.keepIt) { if (!old.gone) { old.do('gulp'); sfx.tone(900, { dur: 0.3, vol: 0.08, slide: 0.4 }); await wait(0.45); } old.dispose(); }
    const next = await spawn(ctx, scene, f.id); if (!st.on) { next.dispose(); return; } next.gone = true; next.scale = boost(f.id) * (s ? 1.18 : 1); next.put(p.x, p.z, yaws[s]); st.act[s] = next; see(f.id);
    const g = await toss('snow', V(p.x + (s ? 2.8 : -2.4), 1.6, p.z + (s ? -2.4 : 2)), V(p.x, 1.1, p.z), first ? 0.55 : 0.45, 1.6); g.open(1); fx.burst(V(p.x, 1.2, p.z), [0xffffff, 0xbfe9ff, parseInt(CLANS[next.d.clan].color.slice(1), 16)], 44, { v: 6 }); fx.ring(p, 4, parseInt(CLANS[next.d.clan].color.slice(1), 16)); sfx.pop(); sfx.chime(6); next.do('enter'); next.flash = 1; const other = st.act[1 - s]; if (other) cine.hero(next, other, 1.1); arena.cheer(0.6); cards(); await wait(0.34); g.group.visible = false; await wait(other ? 0.75 : 0.2); shot('wide');
  }

  // ------------------------------------------------ acting out a turn
  async function play(events) {
    let end = null;
    for (const [i, e] of events.entries()) {
      if (!st.on) return null; const A = st.act[e.side], O = st.act[1 - e.side], name = (s) => `${s ? (st.b.wild ? 'The wild ' : 'Their ') : ''}<b>${BY[active(st.b, s).id].name}</b>`;
      if (e.k === 'use') {
        const m = e.move, big = !!m.sig; say(`${name(e.side)} uses <b style="color:${CLANS[m.clan].color}">${m.name}</b>!`); if (m.kind === 'help') await cine.help(A, O, m); else await cine.attack(A, O, m, e.side);
        A.breathShown = e.breath;
      } else if (e.k === 'hit') {
        const last = active(st.b, e.side).hp <= 0 && events.slice(i + 1).some((q) => q.k === 'faint' && q.side === e.side); arena.cheer(e.sig ? 1 : 0.45); const w = [e.crit && 'Critical hit!', e.eff > 1 && 'It is super strong!', e.eff < 1 && 'It hardly tickles.', e.guard && 'The shield takes half.'].filter(Boolean); await cine.hurt(A, O, e, last, () => { pop(e.side, `${e.n}`, `n ${e.eff > 1 ? 'big' : e.eff < 1 ? 'small' : ''} ${e.sig || last ? 'huge' : ''}`); card(e.side); if (w.length) { say(w.join(' ')); setTimeout(() => st.on && pop(e.side, w[0], e.sig || last ? 'w low' : 'w'), 160); } }); await wait(w.length ? 0.45 : 0.2); if (!last) shot('wide');
      } else if (e.k === 'heal') { fx.help.mend(A.chest(V())); pop(e.side, `+${e.n}`, 'h'); card(e.side); await wait(0.6); }
      else if (e.k === 'up') { cards(); if (e.by) { pop(e.side, `${e.by > 0 ? '▲' : '▼'} ${STAT[e.stat]}`, e.by > 0 ? 'u' : 'd'); } else say('It cannot go any further.'); await wait(0.5); }
      else if (e.k === 'freeze') { A.frozen = true; fx.burst(A.chest(V()), [0xffffff, 0x8fdcff], 40); say(`${name(e.side)} is frozen solid!`); cards(); await wait(0.8); }
      else if (e.k === 'thaw') { say(`${name(e.side)} is frozen and cannot move!`); await wait(0.7); A.frozen = false; fx.burst(A.chest(V()), [0xffffff, 0x8fdcff], 30, { v: 3 }); cards(); await wait(0.3); }
      else if (e.k === 'faint') { A.keepIt = false; sfx.tone(420, { dur: 0.7, vol: 0.13, slide: 0.3 }); arena.cheer(1.1); say(`${name(e.side)} needs a nap.`); await cine.nap(A, O); shot('wide'); }
      else if (e.k === 'send') { shot('wide'); say(e.side ? `${st.title} sends out <b>${BY[st.b.sides[1].team[e.to].id].name}</b>!` : `Go, <b>${BY[st.b.sides[0].team[e.to].id].name}</b>!`); await send(e.side, e.to); }
      else if (e.k === 'globe') await capture(e);
      else if (e.k === 'end') end = e.how;
    }
    cards(); return end;
  }
  async function capture(e) {
    const F = st.act[1], p = spots[1]; rec.globes[e.globe]--; save(); say(`You throw ${/^[AEIOU]/.test(GLOBES[e.globe].name) ? 'an' : 'a'} <b>${GLOBES[e.globe].name}</b>!`);
    const top = V(F.x, F.size.h * 0.5, F.z), g = await toss(e.globe, V(spots[0].x - 1.6, 1.8, spots[0].z + 1.4), top, 0.7, 3.4); g.open(1); fx.flash(top, 0xffffff, 40); fx.burst(top, [0xffffff, 0xbfe9ff], 40, { g: 0, v: 4 }); sfx.tone(700, { dur: 0.45, vol: 0.12, slide: 2.4 }); F.do('gulp'); for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), r = F.size.r * 1.6; v1.set(F.x + Math.cos(a) * r, rnd(0.3, F.size.h), F.z + Math.sin(a) * r); fx.add({ p: v1, v: v2.copy(top).sub(v1).multiplyScalar(2.2), life: 0.45, size: 0.16, c: new THREE.Color(1.4, 1.6, 1.8) }); }
    await wait(0.55); g.open(0); shot('globe', 4); g.drop = { y: top.y, v: 0 }; await wait(0.75); g.drop = null; g.group.position.set(p.x, 0.36, p.z); arena.mood = 0.02;
    for (let i = 0; i < Math.min(3, e.shakes + (e.caught ? 0 : 1)); i++) { if (!e.caught && i === e.shakes) break; await wait(0.35); g.rock = 0.45; sfx.tone(330 + i * 60, { dur: 0.12, type: 'square', vol: 0.05 }); sfx.tick(i === 2); await wait(0.5); }
    await wait(0.35); arena.mood = 0.2;
    if (e.caught) { fx.burst(V(p.x, 0.7, p.z), [0xffd25a, 0xffffff, 0x8fdcff], 60, { v: 5 }); fx.ring(p, 3, 0xffd25a); sfx.fanfare(); arena.cheer(1.2); fx.confetti(V(p.x, 1.5, p.z), 90); say(`<b>${F.d.name}</b> moves into the globe. It likes the little tree.`); pop(1, 'Caught!', 'w'); await wait(1.7); g.group.visible = false; } else { g.open(1); fx.burst(V(p.x, 0.8, p.z), [0xffffff, 0xbfe9ff], 40); F.do('enter'); sfx.buzz(); say(['It climbed straight out.', 'It nearly stayed.', 'So close! One more shake.'][e.shakes] || 'It climbed out.'); await wait(0.5); g.group.visible = false; shot('wide'); await wait(0.6); }
  }
  // against another player: tell them, hear them, and work the turn out here as they do there. Returns how it ended, if it did
  async function duelTurn(a) {
    const D = st.duel, run = st.run, gone = () => (!st.on || run !== st.run ? 'stopped' : { gave: 'gave', late: 'left', left: 'left', slow: 'slow' }[D.over] || 'lost');
    for (;;) {
      const alone = st.b.needSend || st.b.foeSend; let theirs = null;
      if (!st.b.foeSend) D.tell(a, health(st.b));
      if (!st.b.needSend) { st.ff = 1; st.waiting = true; if (!D.has) { say(`Waiting for <b>${st.title}</b> to ${alone ? 'send the next one' : 'choose'}…`); shot('wide', 2); } theirs = await D.their(); st.waiting = false; if (!st.on || run !== st.run || !theirs) return gone(); if (theirs.sum !== health(st.b)) return 'apart'; }
      D.next(); const how = await play(turn(st.b, a, theirs)); if (!st.on || run !== st.run) return 'stopped'; if (how) return how;
      if (D.over) return gone(); if (!st.b.foeSend) return null; a = null;
    }
  }
  const halt = (how) => { st.busy = true; menu(); $('.lb-sub').classList.add('hidden'); finish(how); };
  async function act(a) {
    if (st.busy || !st.on) return; if (st.duel && a.type === 'run') { st.duel.quit(); halt('quit'); return; } st.busy = true; menu(); $('.lb-sub').classList.add('hidden');
    const m = a.type === 'move' ? movesOf(active(st.b, 0).id)[a.i] : null;
    if (m?.kind === 'hit' && !active(st.b, 0).frozen) a.timing = await timing(m.sig ? 'as the ring closes!' : 'as the ring closes', m.sig ? 0.95 : 1.15); if (a.type === 'globe') a.timing = await timing('to throw', 0.9);
    if (!st.on) return; const how = st.duel ? await duelTurn(a) : await play(turn(st.b, a)); if (!st.on || how === 'stopped') return;
    if (how) { if (how === 'win' && st.act[0]) await cine.win(st.act[0], st.act[1], 'YOU WIN!', BY[st.act[0].id].name); await wait(how === 'win' || how === 'loss' || how === 'caught' ? 0.4 : 0.1); if (st.on) finish(how); return; }
    st.busy = false; st.due = performance.now() + THINK * 1000; st.ff = 1; shot('wide'); menu(); if (st.b.needSend) sub('swap'); else if (st.b.turn) say(`What will <b>${BY[active(st.b, 0).id].name}</b> do?`);
  }
  function finish(how) { const cb = st.done; if (how === 'win' || how === 'caught') st.act[0]?.do('cheer'); st.result = how; cb(how, st.b); }

  // ------------------------------------------------ in and out
  // Space while they fight: the same scene, three times as fast
  const hurry = () => { if (st.busy && performance.now() - (st.rung || 0) > 500) st.ff = 3; };
  const api = {
    get ff() { return st.on && st.busy ? st.ff || 1 : 1; }, get rate() { return st.on ? cine.rate : 1; }, cine,
    st, el, get on() { return st.on; }, spots,
    // actor: the wild one, already standing in the arena
    async start({ mine, theirs, wild, wit, seed, title, actor, done, duel = null, flip = false }) {
      const run = (st.run || 0) + 1; Object.assign(st, { run, duel, waiting: false, on: true, busy: true, title, done, result: null, act: [null, null], b: newBattle({ seed, mine, theirs, wild, wit, pvp: !!duel, flip }) }); el.classList.remove('hidden'); $('.lb-low').classList.add('busy'); $('.lb-pops').innerHTML = '';
      settle(); stand(spots, yaws, !wild); if (actor) { actor.keepIt = true; actor.scale = boost(actor.id) * 1.18; actor.speed = 0; actor.put(spots[1].x, spots[1].z, yaws[1]); st.act[1] = actor; see(actor.id); actor.do('look'); }
      cards(); say(wild ? `A wild <b>${BY[theirs[0].id].name}</b> wants to play!` : `<b>${title}</b> wants to battle!`); shot(wild ? 'foe' : 'trainer'); cam.pos.copy(cam.to).multiplyScalar(1.12); cam.look.copy(cam.at); sfx.tone(440, { dur: 0.16, type: 'square', vol: 0.06 }); sfx.tone(660, { dur: 0.26, type: 'square', vol: 0.06, delay: 0.14 }); arena.cheer(0.8);
      await wait(wild ? 1.05 : 1.1); if (!st.on) return; await cine.vs([mine[0].id, 'You'], [theirs[0].id, wild ? 'Wild' : title]); if (!st.on) return; shot('wide', 3); if (!wild) { say(`${title} sends out <b>${BY[theirs[0].id].name}</b>!`); await send(1, 0, true); } if (!st.on) return; say(`Go, <b>${BY[active(st.b, 0).id].name}</b>!`); await send(0, st.b.sides[0].at, true); if (!st.on || run !== st.run) return; if (duel?.over) { finish({ gave: 'gave', slow: 'slow', lost: 'lost' }[duel.over] || 'left'); return; } st.busy = false; st.due = performance.now() + THINK * 1000; menu();
    },
    // the other player gave up or left while we were choosing
    over() { const o = st.duel?.over; if (st.on && !st.busy && o) halt({ gave: 'gave', slow: 'slow', lost: 'lost' }[o] || 'left'); },
    stop() { if (!st.on) return; st.on = false; st.duel = null; st.ff = 1; $('.lb-clock').classList.add('hidden'); cine.reset(); ring = null; el.classList.add('hidden'); $('.lb-ring').classList.add('hidden'); for (const a of st.act) if (a && !a.keepIt) a.dispose(); st.act = [null, null]; for (const g of Object.values(globes)) { g.group.visible = false; g.fly = g.drop = null; } },
    press(code) {
      if (ring) { if (/^(Space|Enter|KeyE|Digit\d)$/.test(code)) hitRing(); return; } if (st.busy) { if (/^(Space|Enter|KeyE)$/.test(code)) hurry(); return; } const n = /^Digit(\d)$/.exec(code)?.[1];
      if (st.sub) { if (code === 'Escape' || code === 'Backspace') { if (!st.b.needSend) menu(); return; } if (n) { const k = Object.keys(GLOBES)[n - 1]; if (st.sub === 'globes') { if (rec.globes[k]) act({ type: 'globe', globe: k }); } else pick(+n - 1); } return; }
      if (n >= 1 && n <= 4) { const b = $(`[data-a="move${n - 1}"]`); if (b && !b.disabled) act({ type: 'move', i: n - 1 }); else sfx.buzz(); } else if (n === '5' && st.b.wild && !$('[data-a="globes"]').disabled) sub('globes'); else if (n === '6' && !$('[data-a="swap"]').disabled) sub('swap'); else if (n === '7' || code === 'Escape') act({ type: 'run' });
    },
    update(t, dt) {
      if (st.duel) { // whose clock is running, and how long it has left
        const c = $('.lb-clock'), left = st.waiting ? 0 : st.busy ? 0 : Math.ceil((st.due - performance.now()) / 1000), txt = st.busy ? (st.waiting && st.duel.waited > 5 ? `${st.title} is thinking… ${Math.floor(st.duel.waited)}s` : '') : `${Math.max(0, left)}s to choose`; if (c.textContent !== txt) { c.textContent = txt; c.classList.toggle('hidden', !txt); c.classList.toggle('soon', !st.busy && left <= 8); }
        if (!st.busy && left <= 0) act(st.b.needSend ? { type: 'send', to: st.b.sides[0].team.findIndex((f) => f.hp > 0) } : { type: 'move', i: 0 });
      }
      const held = cine.update(dt, t);
      for (const a of st.act) a?.update(t, dt * cine.rate, innerHeight * ctx.renderer.getPixelRatio());
      for (const g of Object.values(globes)) { if (g.fly) { const f = g.fly; f.t += dt; const u = Math.min(1, f.t / f.D); g.group.position.lerpVectors(f.from, f.to, u); g.group.position.y += Math.sin(u * Math.PI) * f.h * (1 - Math.abs(f.to.y - f.from.y) * 0.05); g.group.rotation.x = -u * 12.57; } if (g.drop) { g.drop.v -= 16 * dt; g.drop.y += g.drop.v * dt; if (g.drop.y < 0.36) { g.drop.y = 0.36; if (g.drop.v < -1) sfx.tick(); g.drop.v *= -0.35; } g.group.position.y = g.drop.y; } if (g.rock > 0) { g.rock -= dt; g.group.rotation.z = Math.sin(g.rock * 26) * 0.42 * (g.rock / 0.45); } }
      if (ring && !ring.done) { ring.t += dt; const k = ringAt(), r = $('.lb-ring'), a = st.act[1], [x, y] = a ? project(v2.set(a.x, Math.min(2.2, a.size.h * 0.5), a.z)) : [innerWidth / 2, innerHeight / 2]; r.style.left = `${x}px`; r.style.top = `${y}px`; r.querySelector('i').style.transform = `scale(${Math.max(0.5, k)})`; if (ring.t >= ring.D) hitRing(); }
      if (held) return;
      // a slow drift, so the picture is never quite still
      const w = cam.name === 'wide' ? 1 : 0.3; mid.set(Math.sin(t * 0.22) * 0.7 * w, Math.sin(t * 0.31) * 0.18 * w, 0); cam.pos.lerp(v1.copy(cam.to).add(mid), 1 - Math.exp(-dt * cam.k)); cam.look.lerp(cam.at, 1 - Math.exp(-dt * cam.k * 1.2)); const s = fx.shake * 0.16; camera.position.set(cam.pos.x + Math.sin(t * 61) * s, cam.pos.y + Math.cos(t * 53) * s, cam.pos.z); camera.lookAt(cam.look);
      const fov = innerWidth < innerHeight ? 62 : innerHeight < 520 ? 44 : 46; if (camera.fov !== fov) camera.fov = fov;
    },
  };
  const pick = (i) => { const f = st.b.sides[0].team[i]; if (!f || f.hp <= 0 || i === st.b.sides[0].at) return; act({ type: st.b.needSend ? 'send' : 'swap', to: i }); };
  el.addEventListener('pointerdown', (e) => { if (ring) { e.preventDefault(); hitRing(); return; } if (st.busy) { hurry(); return; } const b = e.target.closest('[data-a]'); if (!b || b.disabled || st.busy) return; e.preventDefault(); const a = b.dataset.a; sfx.pop(); if (a.startsWith('move')) act({ type: 'move', i: +a.slice(4) }); else if (a.startsWith('globe:')) act({ type: 'globe', globe: a.slice(6) }); else if (a.startsWith('send')) pick(+a.slice(4)); else if (a === 'back') menu(); else if (a === 'run') act({ type: 'run' }); else sub(a); });
  return api;
}
