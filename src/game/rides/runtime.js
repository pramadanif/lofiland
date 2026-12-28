// Riding a Mystic Games ride. Walking into an open ride's portal (or Play in
// the Ride Pass) fades the Den out and the ride's own voxel world in: its
// scene goes through the same renderer and bloom, the Den waits (and stops
// drawing), and the ride's rules run on a fixed 1/60 s step with the
// buttons recorded, like an arcade cabinet, so the score server can replay
// the session before it signs the score for the ride's board on Sui.
// A ride module (rides/<id>/ride.js) is loaded only when first ridden.
import { BTN, seeded, recorder } from '../arcade/kit.js';
import { rideById } from './registry.js';
import { createParty } from './party.js';
import * as sfx from '../fun/audio.js';
import D from '../../sui/deployment.json';

const STEP = 1 / 60;
const DIRECTOR = typeof location !== 'undefined' && new URLSearchParams(location.search).has('director'); // N: autopilot for recording
const MODULES = {
  'walrus-fishing': () => import('./walrus/ride.js'),
  'cave-tycoon': () => import('./cave-tycoon/ride.js'),
  'yeti-kart': () => import('./yeti-kart/ride.js'),
  'sui-surfers': () => import('./sui-surfers/ride.js'),
  'mystic-dungeon': () => import('./mystic-dungeon/ride.js'),
  'jeet-escape': () => import('./jeet-escape/ride.js'),
  'coding-cave': () => import('./coding-cave/ride.js'),
};
const KEYS = {
  Space: BTN.A, KeyZ: BTN.A, KeyJ: BTN.A, Enter: BTN.A, KeyX: BTN.B, KeyK: BTN.B,
  ArrowLeft: BTN.LEFT, KeyA: BTN.LEFT, ArrowRight: BTN.RIGHT, KeyD: BTN.RIGHT, ArrowUp: BTN.UP, KeyW: BTN.UP, ArrowDown: BTN.DOWN, KeyS: BTN.DOWN,
};

export function createRideRuntime(ctx, fun) {
  const $ = (id) => document.getElementById(id);
  const el = $('ride'), fade = $('rpFade');
  const st = { active: false, ride: null, mod: null, game: null, s: null, phase: 'intro', acc: 0, down: 0, latch: 0, prev: 0, rec: null, ticks: 0, seed: null, run: null, t: 0, result: null };
  const runs = {};
  const loaded = {};
  // the others on the same ride (src/game/rides/party.js): seen, raced and out-fished, but never part of the rules
  const party = createParty(ctx, fun, {
    onStart: () => { if (st.active && (st.phase === 'intro' || st.phase === 'result')) start(); else party.idle(); },
    onDrop: () => { if (st.active && (st.phase === 'intro' || st.phase === 'result')) start(); },
  });
  const go = () => { if (!party.ready()) start(); }; // with others about to race, the room starts everyone at once

  const fetchSeed = (id) => fetch('/api/round', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ arena: id }) })
    .then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) st.seed = { ...j, arena: id }; }).catch(() => {});

  const setTop = () => {
    const s = st.s;
    $('rideTime').textContent = s ? `${Math.floor(Math.ceil(s.time / 60) / 60)}:${String(Math.ceil(s.time / 60) % 60).padStart(2, '0')}` : '';
    $('rideScore').textContent = s ? s.score : 0;
    $('rideTime').classList.toggle('hurry', !!s && s.time < 20 * 60);
  };

  let entering = false; // from the press to the ride showing: a second press waits
  async function enter(id) {
    const ride = rideById(id);
    if (st.active || entering || !ride?.open || !MODULES[id]) return;
    const why = fun.busy?.();
    if (why) { ctx.toast(ride.name, why, 3); return; }
    entering = true;
    fun.rides?.toggle(false);
    fade.classList.add('on');
    st.seed = null;
    fetchSeed(id);
    // everything from here can fail (a stalled chunk, a ride that throws while it mounts): whatever happens, the fade
    // comes off and Lofi is back in the Den, with a word about it
    try {
      if (!loaded[id]) loaded[id] = await Promise.race([MODULES[id](), new Promise((_, no) => setTimeout(() => no(new Error(`${id}: timed out loading`)), 20000))]);
      await new Promise((r) => setTimeout(r, 380));
      st.ride = ride;
      st.game = loaded[id].game;
      if (window.__dbg) window.__dbg.ride = st; // ?debug: tests can drive a ride (st.down) and read its state
      st.mod = loaded[id].mount(ctx, { el: $('rideHud'), sfx, fun, ride, party });
      Object.assign(st, { active: true, phase: 'intro', t: 0, acc: 0, down: 0, latch: 0, prev: 0, result: null });
      st.s = st.game.create(seeded(1));
      $('rideName').textContent = ride.name;
      el.style.setProperty('--rc', ride.color);
      el.style.setProperty('--ra', ride.accent);
      $('rideResult').classList.add('hidden');
      el.classList.remove('hidden');
      document.body.classList.add('riding');
      document.body.classList.toggle('upright', !!st.mod.upright);
      fun.lock.move = true;
      ctx.controls.enabled = false;
      st.mod.onTap?.(() => { st.latch |= BTN.A; });
      st.mod.onButtons?.((mask) => { st.latch |= mask; });
      $('toast')?.classList.add('hidden'); // the Den's last word doesn't follow him in
      st.mod.intro?.();
      setTop();
      party.standings(st.mod.standings ? () => st.mod.standings(st.s, st.phase) : null);
      party.open(id);
    } catch (e) {
      console.error(e);
      try { st.mod?.dispose?.(); } catch {}
      backToDen();
      ctx.toast(ride.name, 'This ride couldn\'t start. Try again in a moment.', 4);
      return;
    } finally { entering = false; }
    fade.classList.remove('on');
    last = performance.now();
    requestAnimationFrame(loop);
  }
  // put the Den back as it was before the ride: used by every way out
  function backToDen() {
    party.close();
    st.active = false;
    st.mod = null;
    ctx.renderPass.scene = ctx.scene;
    ctx.renderPass.camera = ctx.camera;
    el.classList.add('hidden');
    document.body.classList.remove('riding', 'upright');
    fun.lock.move = false;
    ctx.controls.enabled = true;
    ctx.cameraBehind();
    fade.classList.remove('on');
  }

  function start() {
    const fresh = st.seed && st.seed.arena === st.ride.id && st.seed.expires - Date.now() > 5000;
    const seed = fresh ? st.seed.seed : (Math.random() * 2 ** 32) >>> 0;
    st.run = fresh ? { seed: st.seed.seed, expires: st.seed.expires, token: st.seed.token } : null; // offline: still plays, can't be posted
    st.seed = null;
    st.s = st.game.create(seeded(seed));
    st.rec = recorder();
    if (st.autopilot) st.run = null; // an autopilot run is footage, not a score
    Object.assign(st, { ticks: 0, prev: 0, latch: 0, acc: 0, phase: 'play', t: 0 });
    $('rideResult').classList.add('hidden');
    party.playing();
    st.mod.start?.(st.s);
    // a ride can play an opening first (SUI Surfers' chase): the rules wait, nothing is recorded
    const pre = st.mod.preroll?.() || 0;
    if (pre > 0) Object.assign(st, { phase: 'opening', pre });
    sfx.tick(true);
  }

  function leave() {
    if (!st.active) return;
    party.close();
    fade.classList.add('on');
    setTimeout(() => {
      st.active = false;
      try { st.mod?.dispose?.(); } catch (e) { console.error(e); } // a ride that fails to tidy up still lets Lofi out
      backToDen();
    }, 360);
  }

  function finish() {
    const { ride, s, game } = st;
    party.tell(st.mod.pack?.(s, 'result')); // the last word first: where I finished
    party.idle();
    const score = game.score(s);
    const best = fun.economy.st.best[ride.id] || 0, record = score > best;
    fun.economy.st.best[ride.id] = Math.max(best, score);
    if (!fun.economy.st.played.includes(ride.id)) fun.economy.st.played.push(ride.id);
    const lucky = fun.lucky?.id === ride.id; // today's Lucky Ride (src/game/rides/lucky.js) pays double
    const reward = Math.max(1, Math.min(80, Math.round(score / (game.perFlake || 40)))) * (lucky ? 2 : 1);
    fun.economy.earn(reward, null, true);
    if (st.run) runs[ride.id] = { ...st.run, held: st.rec.held };
    else delete runs[ride.id];
    st.result = { score, record, reward, best: Math.max(best, score) };
    if (score > 0) fun.onScore?.({ id: ride.id, name: ride.name, score, record });
    if (record && score > 0) fun.share?.remember(`New best: ${score} at ${ride.title}`, `New best of ${score} at ${ride.title} in Lofiland`);
    fetchSeed(ride.id);
    renderResult();
    record ? sfx.fanfare() : sfx.chime();
  }

  function renderResult() {
    const { ride, result: r } = st;
    const onChain = D.arenas[ride.id] !== undefined, wallet = !!fun.onchain?.address();
    let sui = '';
    if (r.score > 0 && onChain) {
      if (!runs[ride.id]) sui = '<p class="sui off">This session ran offline, so it can\'t go on the board.</p>';
      else sui = `<button type="button" class="sui go" data-a="post"><kbd>P</kbd> Post to the Sui board · ${wallet ? 'replay-checked' : 'as a guest, no wallet'}</button>`;
    }
    const extra = st.mod.summary?.(st.s) || '';
    $('rideResult').innerHTML = `<div class="rr-t">${r.record ? 'NEW BEST!' : 'SESSION OVER'}</div><div class="rr-big">${r.score}</div><div class="rr-sub">best ${r.best} · +${r.reward} ❄</div>${extra}${sui}
      <div class="rr-btns"><button type="button" data-a="again"><kbd>SPACE</kbd> Go again</button><button type="button" data-a="leave"><kbd>ESC</kbd> Leave the ride</button></div>`;
    $('rideResult').classList.remove('hidden');
    st.mod.afterResult?.(st.s);
  }
  $('rideResult')?.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'again') go();
    if (a === 'leave') leave();
    if (a === 'post') post();
  });
  $('rideLeave')?.addEventListener('click', leave);
  const post = () => {
    const b = $('rideResult').querySelector('[data-a=post]');
    if (!b || !fun.onchain?.post) return;
    b.disabled = true;
    b.textContent = fun.onchain.address() && !fun.onchain.isGuest ? 'Check your wallet…' : 'Sending…';
    fun.onchain.post().then((ok) => { b.outerHTML = ok ? '<p class="sui done">On the board! ✓</p>' : '<p class="sui off">That didn\'t go through. Try again from the Sui panel.</p>'; });
  };

  // the ride's keys go to the ride only
  addEventListener('keydown', (e) => {
    if (!st.active) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); if (st.mod?.closePanel?.()) return; leave(); return; }
    if (e.code === 'KeyP' && st.phase === 'result') { e.stopImmediatePropagation(); if (!e.repeat) post(); return; }
    if (e.code === 'KeyF') { st.mod?.togglePanel?.(); e.stopImmediatePropagation(); return; }
    if (e.code === 'KeyN' && DIRECTOR && !e.repeat) { st.autopilot = !st.autopilot; st.run = null; ctx.toast(st.ride.name, st.autopilot ? 'Autopilot on (this run can\'t be posted).' : 'Autopilot off.', 2); e.stopImmediatePropagation(); return; }
    if (st.mod?.keys?.[e.code]) { if (!e.repeat) st.latch |= st.mod.keys[e.code]; e.preventDefault(); e.stopImmediatePropagation(); return; } // a ride's own keys (the Coding Cave's 1 to 4)
    const b = KEYS[e.code];
    if (b) { st.down |= b; if (!e.repeat) st.latch |= b; }
    if (!e.repeat && b === BTN.A && (st.phase === 'intro' || (st.phase === 'result' && st.t > 0.8))) { st.latch = 0; go(); }
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', (e) => { if (st.active && KEYS[e.code]) st.down &= ~KEYS[e.code]; }, true);
  addEventListener('blur', () => { st.down = 0; });
  // on a phone the screen is the controller: touch and hold is the action
  // button; a swipe is a direction, held for as long as the finger stays down
  let touch = null;
  el?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, .ride-panel')) return;
    touch = { x: e.clientX, y: e.clientY, dir: 0 };
    if (!st.mod.doubleTap && !(st.mod.buttonsOnly && st.phase === 'play')) { st.down |= BTN.A; st.latch |= BTN.A; }
    if (st.phase === 'intro' || (st.phase === 'result' && st.t > 0.8)) { st.latch = 0; go(); }
  });
  addEventListener('pointermove', (e) => {
    if (!st.active || !touch || st.mod?.buttonsOnly || (touch.dir && !st.mod?.doubleTap)) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.hypot(dx, dy) < 28) return;
    const was = touch.dir, to = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? BTN.RIGHT : BTN.LEFT) : (dy > 0 ? BTN.DOWN : BTN.UP);
    if (st.mod?.doubleTap && was === to && performance.now() - touch.t < 180) { touch.x = e.clientX; touch.y = e.clientY; return; } // still the same swipe
    touch.dir = to;
    st.down = (st.down & ~(BTN.A | was)) | touch.dir;
    st.latch = (st.latch & ~BTN.A) | touch.dir;
    if (st.mod?.doubleTap) { // one swipe can run on into the next without lifting the finger
      if (was === touch.dir) st.prev &= ~touch.dir;
      touch.x = e.clientX; touch.y = e.clientY; touch.t = performance.now();
    }
  });
  let tapAt = 0;
  addEventListener('pointerup', () => {
    if (!st.active) return;
    if (st.mod?.doubleTap && touch && !touch.dir && st.phase === 'play') { const now = performance.now(); if (now - tapAt < 320) { st.latch |= BTN.A; tapAt = 0; } else tapAt = now; } st.down &= ~(BTN.A | (touch?.dir || 0)); touch = null; });
  addEventListener('pointercancel', () => { if (!st.active) return; st.down &= ~(BTN.A | (touch?.dir || 0)); touch = null; });

  let last = 0;
  // a ride that throws mid-frame ends the ride (with a word), never freezes the screen on its last frame
  function loop(now) {
    if (!st.active) return;
    try { frame(now); } catch (e) {
      console.error(e);
      ctx.toast(st.ride?.name || 'Ride', 'The ride hit a snag, so you\'re back in the Den.', 4);
      leave();
      return;
    }
    requestAnimationFrame(loop);
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    st.t += dt;
    if (st.phase === 'opening' && (st.pre -= dt) <= 0) Object.assign(st, { phase: 'play', acc: 0, latch: 0, prev: 0 });
    if (st.phase === 'play') {
      st.acc += dt;
      let n = 0;
      while (st.acc >= STEP && n++ < 6) {
        st.acc -= STEP;
        const held = st.autopilot && st.game.demo ? st.game.demo(st.s) : st.down | st.latch;
        st.latch = 0;
        st.rec.push(held);
        st.ticks++;
        st.game.step(st.s, { held, pressed: held & ~st.prev });
        st.prev = held;
        if (st.s.event) st.mod.event?.(st.s.event, st.s);
        if (st.game.over(st.s) || st.ticks >= st.game.maxTicks) { st.phase = 'result'; st.t = 0; finish(); break; }
      }
    }
    // how far into the next fixed step this frame is, so a ride can draw between steps
    st.mod.update(dt, now / 1000, st.s, st.phase, st.phase === 'play' ? Math.min(1, st.acc / STEP) : 1);
    if (st.phase === 'play') party.tell(st.mod.pack?.(st.s, 'play'));
    party.draw(st.phase === 'opening' ? 'play' : st.phase);
    setTop();
    ctx.renderPass.scene = st.mod.scene;
    ctx.renderPass.camera = st.mod.camera;
    st.mod.camera.aspect = innerWidth / innerHeight;
    st.mod.camera.updateProjectionMatrix();
    ctx.composer.render();
  }

  // an invite to a ride (?join=<id>&ride=<ride>): straight to it once the game has started
  const invited = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ride');
  if (invited && party.takes(invited)) {
    const wait = setInterval(() => { if (!ctx.isStarted() || st.active || fun.busy?.()) return; clearInterval(wait); enter(invited); }, 600);
  }

  return {
    get active() { return st.active; },
    party,
    enter,
    runOf: (id) => runs[id] || null,
  };
}
