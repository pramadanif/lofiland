// Minigames, Club Penguin style: walk up to a glowing ring in a land, press
// E, play a short round, get snowflakes for your score. The runner does the
// shared parts: 3-2-1-GO, the timer and score bar, combos (every 5 in a
// row adds x1, up to x4), the result card, best scores and rewards.
// Community arenas (src/game/arenas) join through register(), and every
// timed result goes to fun.onScore so the Sui layer can offer to post it.
import { createCatch } from './catch.js';
import { createSmash } from './smash.js';
import { createRide } from './ride.js';
import { createWheelRide } from './wheelRide.js';
import { labelSprite, groundRing } from '../util.js';
import { buzz, fanfare, tick, thud } from '../audio.js';

export function createGames(ctx, economy, fireworks, fun) {
  const { THREE, scene, world } = ctx;
  const $ = (id) => document.getElementById(id);
  const bar = $('gameBar'), big = $('countdown'), card = $('result');
  const games = { smash: createSmash(ctx), catch: createCatch(ctx), coaster: createRide(ctx), wheel: createWheelRide(ctx, fun.wheel) };

  // a start ring and a floating sign at each game's spot
  const markers = Object.entries(world.games).map(([id, spot]) => {
    const ring = groundRing(THREE, 1.1, 0xffd25a, 0.16);
    ring.position.set(spot.pos[0], 0.05, spot.pos[1]);
    const label = labelSprite(THREE, `▶ ${spot.name.toUpperCase()}`);
    label.position.set(spot.pos[0], 2.7, spot.pos[1]);
    scene.add(ring, label);
    return { id, ring, label };
  });

  const renderPlayed = () => {
    const li = $('qGames');
    if (!li) return;
    const n = economy.st.played.filter((id) => id !== 'wheel').length;
    li.querySelector('.n').textContent = `${Math.min(n, 3)}/3`;
    li.classList.toggle('done', n >= 3);
  };
  renderPlayed();

  let cur = null;
  // leaving a game early (Esc) or after it throws: its own tidy-up, then the player gets everything back. A game that
  // fails never freezes the park or keeps Lofi locked in place
  const abort = (err) => {
    if (!cur) return;
    const { g } = cur;
    if (err) console.error(err);
    cur = null;
    try { g.finish?.(); } catch (e) { console.error(e); }
    fun.lock.move = false;
    fun.clamp = null;
    fun.camHold = null;
    ctx.controls.enabled = true;
    ctx.cameraBehind();
    bar.classList.add('hidden');
    card.classList.add('hidden');
    big.classList.add('hidden');
    ctx.toast(g.name, err ? 'That game hit a snag, so you\'re back in the park.' : 'You left the game.', 3);
  };
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && cur && cur.phase !== 'result') { e.stopImmediatePropagation(); abort(null); } }, true);
  const start = (id) => {
    if (cur) return;
    const g = games[id];
    const why = fun.busy?.();
    if (why) { ctx.toast(g.name, why, 3); return; }
    if (g.canStart && !g.canStart()) return; // e.g. the claw costs snowflakes
    cur = { id, g, phase: g.countdown === false ? 'play' : 'count', t: 0, score: 0, combo: 0, best: 0, status: '' };
    fun.lock.move = g.lockMove;
    ctx.controls.enabled = !g.lockMove;
    const api = {
      get playing() { return cur?.phase === 'play'; },
      clamp: (c) => (fun.clamp = c),
      camera: (fn) => (fun.camHold = fn),
      status: (s) => (cur.status = s),
      add(n, at) {
        cur.combo++;
        const mult = Math.min(4, 1 + Math.floor(cur.combo / 5));
        cur.score += n * mult;
        economy.popup(`+${n * mult}${mult > 1 ? ` x${mult}` : ''}`, at, n >= 5 ? 'gold' : '');
        if (cur.combo % 5 === 0 && mult <= 4) { economy.popup(`COMBO x${mult}!`, [at[0], at[1] + 0.8, at[2]], 'combo'); tick(true); }
      },
      bad(n, at) { cur.combo = 0; cur.score = Math.max(0, cur.score - n); economy.popup(`-${n}`, at, 'bad'); buzz(); },
      drop(at) { if (cur.combo >= 3) economy.popup('combo lost', at, 'bad'); cur.combo = 0; thud(); },
    };
    cur.api = api;
    try { g.begin(api); } catch (e) { abort(e); return; }
    $('gameName').textContent = g.name;
    bar.classList.toggle('ride', !g.duration);
    $('gameHint').textContent = g.hint;
    bar.classList.remove('hidden');
    card.classList.add('hidden');
  };

  const addSpot = (id, name, pos, r, label) =>
    ctx.interact({
      pos, r,
      label: () => (cur ? null : label ? label() : `Play ${name}${economy.st.best[id] ? ` · best ${economy.st.best[id]}` : ''}`),
      act: () => start(id),
    });
  for (const [id, spot] of Object.entries(world.games)) addSpot(id, spot.name, spot.pos, 1.9);

  const end = () => {
    const { g, id, score } = cur;
    const reward = g.reward(score), prev = economy.st.best[id] || 0, record = g.duration && score > prev;
    if (g.duration) economy.st.best[id] = Math.max(prev, score);
    if (!economy.st.played.includes(id)) economy.st.played.push(id);
    economy.earn(reward, null, true);
    renderPlayed();
    const custom = g.card?.(); // a game can write its own result card (the claw's prize)
    card.querySelector('.who').textContent = custom?.who ?? (record ? 'NEW BEST!' : g.duration ? 'TIME!' : 'WHEEE!');
    card.querySelector('.body').innerHTML = custom?.body ?? (g.duration
      ? `<div class="big">${score}</div>score · best ${Math.max(prev, score)}<div class="earn">+${reward} ❄</div>`
      : `<div class="big">🎢</div>${g.resultText()}<div class="earn">+${reward} ❄</div>`);
    card.classList.remove('hidden');
    bar.classList.add('hidden');
    fanfare();
    if (record || (!g.duration && custom?.fireworks !== false)) fireworks.show([ctx.player.pos.x, ctx.player.pos.z - 10], 3);
    if (g.duration && score > 0) fun.onScore?.({ id, name: g.name, score, record });
    if (record) fun.share?.remember(`New best: ${score} at ${g.name}`, `New best of ${score} at ${g.name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())} in Lofiland`);
    cur.phase = 'result';
    cur.t = 0;
  };

  return {
    get active() { return !!cur; },
    start, // (tests and the director start a game by id)
    // a game from outside the Den's own set (a community arena) and where to start it
    register(game, { pos, r = 1.2, label }) {
      games[game.id] = game;
      addSpot(game.id, game.name.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase()), pos, r, label);
    },
    update(t, dt) {
      for (const m of markers) {
        m.ring.material.opacity = 0.45 + Math.sin(t * 3) * 0.25;
        m.label.position.y = 2.7 + Math.sin(t * 2 + m.ring.position.x) * 0.1;
        m.ring.visible = m.label.visible = !cur;
      }
      if (!cur) return;
      try { step(t, dt); } catch (e) { abort(e); }
    },
  };
  // one frame of the game being played (update() runs it inside a guard)
  function step(t, dt) {
    cur.t += dt;
    const { g } = cur;
    if (cur.phase === 'count') {
      const n = 3 - Math.floor(cur.t);
      const text = n > 0 ? String(n) : 'GO!';
      if (big.textContent !== text) { big.textContent = text; big.classList.remove('hidden', 'beat'); void big.offsetWidth; big.classList.add('beat'); tick(n <= 0); }
      if (cur.t >= 3.6) { cur.phase = 'play'; cur.t = 0; big.classList.add('hidden'); }
    }
    if (cur.phase !== 'result') {
      const done = g.tick(t, dt, cur.api);
      if (cur.phase === 'play') {
        if (g.duration) {
          const left = Math.max(0, g.duration - cur.t);
          $('gameTime').textContent = `⏱ ${Math.ceil(left)}`;
          $('gameTime').classList.toggle('hurry', left < 6);
          $('gameScore').textContent = `${cur.score}`;
          const mult = Math.min(4, 1 + Math.floor(cur.combo / 5));
          $('gameCombo').textContent = mult > 1 ? `x${mult}` : '';
          if (left <= 0) end();
        } else {
          $('gameTime').textContent = cur.status; // a ride has no score, just how it's going
          $('gameScore').textContent = '';
          $('gameCombo').textContent = '';
          if (done === 'done') end();
        }
      }
    } else if (cur.t > 3.4) {
      card.classList.add('hidden');
      g.finish();
      fun.lock.move = false;
      fun.clamp = null;
      fun.camHold = null;
      ctx.controls.enabled = true;
      ctx.cameraBehind();
      cur = null;
    }
  }
}
