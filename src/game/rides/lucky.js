// The Lucky Ride of the day: one cave ride a day, picked on chain by Sui's random beacon (move/lofiglow
// daily.move, read and if need be drawn by src/app/api/daily), pays double snowflakes. A gold sign hangs over its
// cave, its Ride Pass card says so, and the first time you play each day a toast tells you which one it is.
import { labelSprite } from '../fun/util.js';
import { RIDES } from './registry.js';

const ORDER = ['yeti-kart', 'sui-surfers', 'walrus-fishing', 'mystic-dungeon', 'cave-tycoon', 'jeet-escape']; // as in daily.move
const TOLD = 'lofiland.lucky.told.v1';

export function createLucky(ctx, fun) {
  const { THREE, world } = ctx;
  const sign = labelSprite(THREE, '★ LUCKY RIDE TODAY · 2× ❄ ★', { w: 4.4, color: '#1b2336', bg: 'rgba(255, 210, 90, 0.96)' });
  sign.visible = false;
  sign.userData.dynamic = true;
  ctx.scene.add(sign);
  let lucky = null, next = 0, base = 0, startedAt = 0;

  const place = (id) => {
    const c = (world.caves || []).find((v) => v.id === id);
    if (!c) return;
    base = 11.6;
    sign.position.set(c.pos[0] + Math.sin(c.yaw) * 0.6, base, c.pos[1] + Math.cos(c.yaw) * 0.6);
    sign.visible = true;
    for (const el of document.querySelectorAll('.rp-lucky')) el.remove();
    document.querySelector(`.rp-card[data-ride="${id}"] .rp-art`)?.insertAdjacentHTML('beforeend', '<span class="rp-lucky">★ LUCKY TODAY · 2× ❄</span>');
  };
  const tell = () => {
    if (!lucky || !startedAt || performance.now() - startedAt < 9000) return; // after the welcome lines, not over them
    let told = '';
    try { told = localStorage.getItem(TOLD) || ''; } catch {}
    if (told === String(lucky.day)) return;
    try { localStorage.setItem(TOLD, String(lucky.day)); } catch {}
    ctx.toast('LUCKY RIDE', `Today Sui's random beacon picked <b>${lucky.title}</b>: double ❄ there all day. Nobody chose it, not even us; the draw is on chain.`, 6);
  };
  const load = async () => {
    try {
      const r = await fetch('/api/daily');
      if (!r.ok) return;
      const d = await r.json();
      const id = ORDER[d.ride];
      if (!id) return;
      lucky = { id, day: d.day, title: RIDES.find((x) => x.id === id)?.title || id, object: d.object };
      fun.lucky = lucky;
      place(id);
      tell();
    } catch {}
  };

  return {
    get ride() { return lucky; },
    update(t) {
      const now = performance.now();
      if (!startedAt && ctx.isStarted()) startedAt = now;
      if (now > next && ctx.isStarted()) { next = now + 10 * 60_000; load(); }
      else if (lucky) tell();
      if (sign.visible) sign.position.y = base + Math.sin(t * 1.6) * 0.12;
    },
  };
}
