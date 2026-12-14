// Mystic Dungeon, the rules: a turn-based roguelike in a glowing ice-and-
// amethyst dungeon, ten floors deep. Every move or attack is one turn (a
// press, or a held direction repeating at a steady rate); the monsters act
// after Lofi. Each floor is built from the seeded random: rooms joined by
// corridors, stairs down in the room farthest from the start, monsters,
// gold, potions, bombs, chests and, behind locked chests, relics. The
// Ancient Yeti waits on floors 5 and 10; felling it on floor 10 wins the run.
// Death, victory or the six-minute cap ends it.
//
// It's the same kind of pure machine as an arcade cabinet (src/game/arcade/
// kit.js: create / step / over / score), so the score server replays the
// run from its seed and buttons before signing the score. Plain data and
// integer arithmetic only; the one random is the seeded one in the state.
import { BTN } from '../../arcade/kit.js';

export const W = 38, H = 26, FLOORS = 10, BOSS_FLOORS = [5, 10];
export const SESSION = 6 * 60 * 60; // six minutes, in steps
const END = 110; // steps between death / victory and the result card
const GAP = 6; // the fewest steps between two turns
const HOLD = 16, REPEAT = 10; // a held direction repeats after HOLD steps, then every REPEAT
const SIGHT = 6;
const DEPTH = 30; // points for each floor you go down
const BOSS_BONUS = { 5: 250, 10: 500 };
const POTION_HEAL = 8, CAP = 9;

export const MONSTERS = {
  slime: { name: 'snow slime', hp: 6, atk: 1, pts: 3, verb: 'splats' },
  bat: { name: 'ice bat', hp: 3, atk: 2, pts: 4, verb: 'bites' },
  mage: { name: 'frost mage', hp: 6, atk: 3, pts: 7, verb: 'zaps' },
  skeleton: { name: 'skeleton yeti', hp: 11, atk: 4, pts: 9, verb: 'smashes' },
  boss: { name: 'Ancient Yeti', hp: 40, atk: 3, pts: 0, verb: 'swipes' },
};
const MAX_PTS = 9; // the most a regular monster is worth before the depth bonus

// relic rarity: points when found, weight in a locked chest's draw, the colour on its card
export const RARITY = {
  common: { pts: 20, w: 6, color: '#cfd8e8', label: 'COMMON' },
  rare: { pts: 40, w: 3, color: '#4fa8ff', label: 'RARE' },
  epic: { pts: 70, w: 1.5, color: '#b06ae0', label: 'EPIC' },
  legendary: { pts: 150, w: 0, color: '#ffd25a', label: 'LEGENDARY' },
};
// the relics: rare named finds with a small passive effect. Locked chests
// hold the first eleven; the Ancient Yeti drops the last two.
export const RELICS = [
  { id: 'lofi-lantern', name: 'Lofi Lantern', rarity: 'common', desc: '+1 sight. Lofi\'s cosy little lamp pushes the dark back.', sight: 1 },
  { id: 'walrus-tusk', name: 'Walrus Tusk', rarity: 'common', desc: '+1 attack. A gift from an old friend on the lake.', atk: 1 },
  { id: 'golden-mitten', name: 'Golden Mitten', rarity: 'common', desc: 'Every pile of gold is worth half again.', greed: 1 },
  { id: 'mystic-compass', name: 'Mystic Compass', rarity: 'common', desc: 'Shows you the stairs down on every floor.', compass: 1 },
  { id: 'frost-crown', name: 'Frost Crown', rarity: 'rare', desc: '+1 armour. Cold, heavy and very regal.', arm: 1 },
  { id: 'yeti-heart', name: 'Yeti Heart', rarity: 'rare', desc: '+8 max HP, and it heals you fully when found.', maxhp: 8 },
  { id: 'ember-amulet', name: 'Ember Amulet', rarity: 'rare', desc: 'Heal 1 HP for every foe you fell.', leech: 1 },
  { id: 'snow-globe', name: 'Snow Globe', rarity: 'rare', desc: 'Potions heal twice as much.', globe: 1 },
  { id: 'sui-blade', name: 'Sui Blade', rarity: 'epic', desc: '+2 attack. A blade of liquid blue light.', atk: 2 },
  { id: 'aurora-cloak', name: 'Aurora Cloak', rarity: 'epic', desc: 'One blow in five slips right past you.', dodge: 1 },
  { id: 'starfire-pouch', name: 'Starfire Pouch', rarity: 'epic', desc: 'Bombs hit 4 harder. Comes with 2 bombs.', pouch: 1 },
  { id: 'yeti-fang', name: 'Ancient Yeti Fang', rarity: 'legendary', desc: '+3 attack. Torn from the Ancient Yeti on floor 5.', atk: 3, boss: 5 },
  { id: 'ancient-crown', name: 'Crown of the Ancient', rarity: 'legendary', desc: 'Proof you conquered all ten floors of the Mystic Dungeon.', boss: 10 },
];
export const relicById = (id) => RELICS.find((r) => r.id === id);

// the most a perfect run can score, from the generator's own limits:
// per floor f, at most 6 gold piles of up to 3+3f, 2 chests of up to 7+4f
// gold, and one locked chest whose fallback (when every relic is already
// found) is 40+10f gold, all at most half again with the Golden Mitten;
// at most 3+f monsters, each slime splitting once, so at most 2(3+f) kills
// worth up to MAX_PTS+(f-1) each; then every floor's DEPTH bonus, every
// relic once, both bosses, and every second left on the clock on a win.
const goldCap = (v) => Math.floor((v * 3) / 2);
export const MAX_SCORE = (() => {
  let total = 0;
  for (let f = 1; f <= FLOORS; f++) {
    total += goldCap(3 + 3 * f) * 6 + goldCap(7 + 4 * f) * 2 + goldCap(40 + 10 * f);
    total += 2 * (3 + f) * (MAX_PTS + f - 1);
  }
  total += (FLOORS - 1) * DEPTH;
  for (const r of RELICS) total += RARITY[r.rarity].pts;
  total += BOSS_BONUS[5] + BOSS_BONUS[10];
  total += Math.floor(SESSION / 60);
  return total;
})();
export const MAX_TICKS = SESSION + 240; // the clock always ends it by SESSION

// the event the ride hears first when a step has several (s.fx holds them all)
const PRI = { move: 1, bump: 1, wait: 1, spot: 2, charge: 2, tele: 3, gold: 3, key: 3, potion: 3, bombpick: 3, drink: 3, chest: 3, locked: 2, sealed: 2, nobomb: 2, onstairs: 2, split: 3, miss: 3, hit: 4, bolt: 4, slam: 5, wave: 5, smash: 5, windup: 2, hurt: 5, bomb: 5, upgrade: 5, kill: 6, stairs: 7, relic: 8, boss: 8, bossdown: 9, timeup: 9, death: 10, win: 10 };

const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DIRS = [[BTN.LEFT, -1, 0], [BTN.RIGHT, 1, 0], [BTN.UP, 0, -1], [BTN.DOWN, 0, 1]];
const at = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

function fx(s, t, o) {
  const e = o || {};
  e.t = t;
  s.fx.push(e);
  if (!s.event || PRI[t] >= PRI[s.event]) s.event = t;
}
const monAt = (s, x, y) => { for (const m of s.mons) if (m.x === x && m.y === y) return m; return null; };
const chestAt = (s, x, y) => { for (const c of s.chests) if (c.x === x && c.y === y) return c; return null; };
const itemAt = (s, x, y) => { for (const it of s.items) if (it.x === x && it.y === y) return it; return null; };
const walkable = (s, x, y) => inside(x, y) && s.grid[at(x, y)] === 1 && !chestAt(s, x, y);
const free = (s, x, y) => walkable(s, x, y) && !monAt(s, x, y) && !(x === s.px && y === s.py);

// ------------------------------------------------ the floor
function bfs(s, x0, y0) {
  const dist = new Array(W * H).fill(-1);
  const q = [at(x0, y0)];
  dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i - x) / W;
    for (const [dx, dy] of D4) {
      const nx = x + dx, ny = y + dy, j = at(nx, ny);
      if (!walkable(s, nx, ny) || dist[j] >= 0) continue;
      dist[j] = dist[i] + 1;
      q.push(j);
    }
  }
  return dist;
}

function carve(g, x0, y0, x1, y1) {
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) g[at(x, y)] = 1;
}

const hpOf = (k, f) => MONSTERS[k].hp + Math.floor((MONSTERS[k].hp * (f - 1)) / 6);
const atkOf = (k, f) => MONSTERS[k].atk + Math.floor((f - 1) / 2);

function makeMon(s, k, x, y, small = false) {
  const f = s.floor;
  const hp = k === 'boss' ? (f >= FLOORS ? 70 : 40) : small ? Math.max(1, Math.floor(hpOf(k, f) / 2)) : hpOf(k, f);
  return { id: s.nextId++, k, x, y, hp, max: hp, atk: atkOf(k, f), awake: false, cd: 0, aim: -1, cool: 0, wind: 0, split: k === 'slime' && !small ? 0 : 1, small, t: 0, tele: 0, alt: 0, zone: null };
}

function genFloor(s) {
  const r = s.rnd, f = s.floor;
  const g = new Array(W * H).fill(0);
  const rooms = [];
  const want = 7 + Math.floor(r() * 3);
  for (let tries = 0; tries < 400 && rooms.length < want; tries++) {
    const w = 4 + Math.floor(r() * 6), h = 4 + Math.floor(r() * 4);
    const x = 1 + Math.floor(r() * (W - 1 - w)), y = 1 + Math.floor(r() * (H - 1 - h));
    let ok = true;
    for (const o of rooms) if (x < o.x + o.w + 2 && o.x < x + w + 2 && y < o.y + o.h + 2 && o.y < y + h + 2) { ok = false; break; }
    if (!ok) continue;
    rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
    carve(g, x, y, x + w - 1, y + h - 1);
  }
  // corridors: each room joins the nearest room before it (a tree, so all
  // connected), then two extra links for loops
  const link = (a, b) => {
    if (r() < 0.5) { carve(g, a.cx, a.cy, b.cx, a.cy); carve(g, b.cx, a.cy, b.cx, b.cy); }
    else { carve(g, a.cx, a.cy, a.cx, b.cy); carve(g, a.cx, b.cy, b.cx, b.cy); }
  };
  for (let k = 1; k < rooms.length; k++) {
    let best = 0, bd = 1e9;
    for (let j = 0; j < k; j++) {
      const d = Math.abs(rooms[j].cx - rooms[k].cx) + Math.abs(rooms[j].cy - rooms[k].cy);
      if (d < bd) { bd = d; best = j; }
    }
    link(rooms[k], rooms[best]);
  }
  for (let k = 0; k < 2 && rooms.length > 2; k++) {
    const a = Math.floor(r() * rooms.length), b = Math.floor(r() * rooms.length);
    if (a !== b) link(rooms[a], rooms[b]);
  }

  Object.assign(s, { grid: g, rooms, mons: [], items: [], chests: [], warn: [], sx: -1, sy: -1, sealed: false, gen: s.gen + 1 });
  s.seen = new Array(W * H).fill(0);
  s.vis = new Array(W * H).fill(0);
  const start = rooms[0];
  s.px = start.cx;
  s.py = start.cy;
  // the stairs (and the boss) go in the room farthest from the start
  const dist = bfs(s, s.px, s.py);
  let far = rooms[rooms.length - 1], fd = -1;
  for (const rm of rooms) if (rm !== start && dist[at(rm.cx, rm.cy)] > fd) { fd = dist[at(rm.cx, rm.cy)]; far = rm; }
  const boss = BOSS_FLOORS.includes(f);
  if (f < FLOORS) {
    s.sx = far.x + 1 + Math.floor(r() * (far.w - 2));
    s.sy = far.y + 1 + Math.floor(r() * (far.h - 2));
    if (s.sx === s.px && s.sy === s.py) s.sx = far.x;
  }
  const taken = (x, y) => (x === s.px && y === s.py) || (x === s.sx && y === s.sy) || monAt(s, x, y) || itemAt(s, x, y) || chestAt(s, x, y);
  const spot = (filter) => {
    for (let t = 0; t < 80; t++) {
      const rm = rooms[Math.floor(r() * rooms.length)];
      if (filter && !filter(rm)) continue;
      const x = rm.x + Math.floor(r() * rm.w), y = rm.y + Math.floor(r() * rm.h);
      if (!taken(x, y)) return [x, y, rm];
    }
    return null;
  };
  // a chest only stands where all eight neighbours are open floor, away from
  // other chests and the stairs, so it can never block the way
  const chestSpot = (filter) => {
    for (let t = 0; t < 120; t++) {
      const rm = rooms[Math.floor(r() * rooms.length)];
      if (filter && !filter(rm)) continue;
      const x = rm.x + 1 + Math.floor(r() * (rm.w - 2)), y = rm.y + 1 + Math.floor(r() * (rm.h - 2));
      if (taken(x, y)) continue;
      let ok = true;
      for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (g[at(nx, ny)] !== 1 || chestAt(s, nx, ny) || (nx === s.sx && ny === s.sy) || (nx === s.px && ny === s.py)) { ok = false; break; }
      }
      if (ok) return [x, y, rm];
    }
    return null;
  };

  if (boss) {
    let bx = far.cx, by = far.cy;
    if (bx === s.sx && by === s.sy) bx = bx > far.x ? bx - 1 : bx + 1;
    s.mons.push(makeMon(s, 'boss', bx, by));
    s.sealed = f < FLOORS;
  }
  const n = boss ? 2 + Math.floor(f / 2) : 3 + f;
  for (let k = 0; k < n; k++) {
    const p = spot((rm) => rm !== start);
    if (!p) continue;
    const wts = [['slime', f < 6 ? 4 : 2], ['bat', 3], ['mage', f >= 2 ? 2 : 0], ['skeleton', f >= 3 ? 2 + Math.floor(f / 3) : 0]];
    let tot = 0;
    for (const [, w] of wts) tot += w;
    let pick = Math.floor(r() * tot), kind = 'slime';
    for (const [kk, w] of wts) { if (pick < w) { kind = kk; break; } pick -= w; }
    s.mons.push(makeMon(s, kind, p[0], p[1]));
  }
  // loot: chests first (they need the most room)
  const chests = 1 + (r() < 0.5 ? 1 : 0);
  for (let k = 0; k < chests; k++) {
    const gold = 4 + Math.floor(r() * (4 + 4 * f));
    const potion = r() < 0.35, bomb = r() < 0.25;
    const up = k === 0 ? (f % 2 ? 'atk' : 'arm') : null; // each floor's first chest holds a shard
    const p = chestSpot();
    if (p) s.chests.push({ x: p[0], y: p[1], locked: false, open: false, gold, potion, bomb, up });
    else if (up) { const q = spot(); if (q) s.items.push({ id: s.nextId++, k: up, x: q[0], y: q[1], v: 1 }); }
  }
  if (r() < (f === 1 ? 0.3 : 0.55) || f === 3 || f === 7) {
    const p = chestSpot();
    if (p) {
      s.chests.push({ x: p[0], y: p[1], locked: true, open: false, gold: 0, potion: false, bomb: false, up: null });
      const q = spot((rm) => rm !== p[2]) || spot();
      if (q) s.items.push({ id: s.nextId++, k: 'key', x: q[0], y: q[1], v: 1 });
    }
  }
  const piles = 3 + Math.floor(r() * 4);
  for (let k = 0; k < piles; k++) { const p = spot(); if (p) s.items.push({ id: s.nextId++, k: 'gold', x: p[0], y: p[1], v: 2 + Math.floor(r() * (2 + 3 * f)) }); }
  const potions = (r() < 0.7 ? 1 : 0) + (boss ? 1 : 0);
  for (let k = 0; k < potions; k++) { const p = spot(); if (p) s.items.push({ id: s.nextId++, k: 'potion', x: p[0], y: p[1], v: 1 }); }
  if (r() < 0.5) { const p = spot(); if (p) s.items.push({ id: s.nextId++, k: 'bomb', x: p[0], y: p[1], v: 1 }); }

  if (s.compass && s.sx >= 0) s.seen[at(s.sx, s.sy)] = 1;
  look(s);
}

// ------------------------------------------------ sight: a disc around Lofi, walls block it
function clear(s, x0, y0, x1, y1) {
  // Bresenham from (x0, y0) to (x1, y1); the cells between must be open
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), err = dx + dy;
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let x = x0, y = y0;
  for (;;) {
    if (x === x1 && y === y1) return true;
    if ((x !== x0 || y !== y0) && s.grid[at(x, y)] !== 1) return false;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function look(s) {
  const R = s.sight;
  s.vis.fill(0);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > R * R + R) continue;
    const x = s.px + dx, y = s.py + dy;
    if (!inside(x, y) || !clear(s, s.px, s.py, x, y)) continue;
    s.vis[at(x, y)] = 1;
    s.seen[at(x, y)] = 1;
  }
}

// ------------------------------------------------ Lofi's stats
function recalc(s) {
  let atk = 3 + s.upAtk, arm = s.upArm, sight = SIGHT, maxhp = s.baseMax;
  const flags = { greed: 0, compass: 0, leech: 0, globe: 0, dodge: 0, pouch: 0 };
  for (const got of s.relics) {
    const r = relicById(got.id);
    atk += r.atk || 0; arm += r.arm || 0; sight += r.sight || 0; maxhp += r.maxhp || 0;
    for (const k in flags) if (r[k]) flags[k] = 1;
  }
  Object.assign(s, { atk, arm, sight, maxHp: maxhp }, flags);
  s.hp = Math.min(s.hp, s.maxHp);
}
function addGold(s, v) {
  const g = s.greed ? goldCap(v) : v;
  s.gold += g;
  s.score += g;
  return g;
}
function giveRelic(s, id, x, y) {
  if (s.relics.some((r) => r.id === id)) return;
  const r = relicById(id);
  s.relics.push({ id, floor: s.floor, turn: s.turn });
  s.score += RARITY[r.rarity].pts;
  recalc(s);
  if (r.maxhp) s.hp = s.maxHp;
  if (r.pouch) s.bombs = Math.min(CAP, s.bombs + 2);
  if (r.compass && s.sx >= 0) s.seen[at(s.sx, s.sy)] = 1;
  fx(s, 'relic', { id, x, y });
}
function pickRelic(s) {
  // weighted by rarity among the chest relics not yet found
  const pool = RELICS.filter((r) => !r.boss && !s.relics.some((g) => g.id === r.id));
  if (!pool.length) return null;
  let total = 0;
  for (const r of pool) total += RARITY[r.rarity].w;
  let v = s.rnd() * total;
  for (const r of pool) { v -= RARITY[r.rarity].w; if (v <= 0) return r.id; }
  return pool[pool.length - 1].id;
}

// ------------------------------------------------ fights
function die(s, cause) {
  s.hp = 0;
  s.dead = true;
  s.cause = cause;
  s.end = END;
  fx(s, 'death', { k: cause });
}
function win(s) {
  s.won = true;
  s.bonus = Math.floor(s.time / 60);
  s.score += s.bonus;
  s.end = END;
  fx(s, 'win', { bonus: s.bonus });
}
function hurt(s, m, dmg, how) {
  if (s.dodge && s.rnd() < 0.2) { fx(s, 'miss', { id: m.id, k: m.k }); return; }
  const d = Math.max(1, dmg - s.arm);
  s.hp -= d;
  s.halt = true;
  fx(s, 'hurt', { id: m.id, k: m.k, dmg: d, how, x: s.px, y: s.py });
  if (s.hp <= 0) die(s, m.k);
}
function kill(s, m) {
  s.mons.splice(s.mons.indexOf(m), 1);
  s.kills++;
  if (m.k === 'boss') {
    s.score += BOSS_BONUS[s.floor] || 0;
    s.bosses++;
    s.sealed = false;
    fx(s, 'bossdown', { id: m.id, x: m.x, y: m.y, pts: BOSS_BONUS[s.floor] || 0 });
    giveRelic(s, s.floor >= FLOORS ? 'ancient-crown' : 'yeti-fang', m.x, m.y);
    if (s.floor >= FLOORS) win(s);
  } else {
    const pts = (m.small ? 1 : MONSTERS[m.k].pts) + s.floor - 1;
    s.score += pts;
    fx(s, 'kill', { id: m.id, k: m.k, x: m.x, y: m.y, pts });
  }
  if (s.leech && s.hp > 0 && s.hp < s.maxHp) s.hp++;
}
function strike(s, m) {
  const dmg = Math.max(1, s.atk + Math.floor(s.rnd() * 3) - 1);
  m.hp -= dmg;
  m.awake = true;
  fx(s, 'hit', { id: m.id, k: m.k, x: m.x, y: m.y, dmg });
  if (m.hp <= 0) { kill(s, m); return; }
  // a snow slime that survives a blow splits in two (once)
  if (m.k === 'slime' && !m.split && m.hp >= 2) {
    m.split = 1;
    for (const [dx, dy] of D4) {
      const x = m.x + dx, y = m.y + dy;
      if (!free(s, x, y)) continue;
      const c = makeMon(s, 'slime', x, y, true);
      c.hp = c.max = Math.floor(m.hp / 2);
      m.hp -= c.hp;
      c.awake = true;
      s.mons.push(c);
      fx(s, 'split', { id: m.id, child: c.id, x, y });
      break;
    }
  }
}

// ------------------------------------------------ the monsters' turn
function stepToward(s, m, dist) {
  let bd = dist[at(m.x, m.y)], bx = -1, by = -1;
  if (bd < 0) return false;
  for (const [dx, dy] of D4) {
    const x = m.x + dx, y = m.y + dy, d = dist[at(x, y)];
    if (d < 0 || d >= bd || !free(s, x, y)) continue;
    bd = d; bx = x; by = y;
  }
  if (bx < 0) return false;
  m.x = bx; m.y = by;
  return true;
}
function wander(s, m) {
  const [dx, dy] = D4[Math.floor(s.rnd() * 4)];
  if (free(s, m.x + dx, m.y + dy)) { m.x += dx; m.y += dy; }
}
const adjacent = (s, m) => Math.abs(m.x - s.px) + Math.abs(m.y - s.py) === 1;
// the tiles a frost bolt flies through from (x, y) along (dx, dy)
function boltPath(s, x, y, dx, dy, out) {
  for (let k = 1; k <= 6; k++) {
    const nx = x + dx * k, ny = y + dy * k;
    if (!walkable(s, nx, ny)) break;
    out.push(nx, ny);
    if (monAt(s, nx, ny)) break;
  }
  return out;
}

const ACT = {
  slime(s, m, dist) {
    m.cd ^= 1; // slow: acts every other turn
    if (m.cd) return;
    if (adjacent(s, m)) hurt(s, m, m.atk, 'splat');
    else stepToward(s, m, dist);
  },
  bat(s, m, dist) {
    // erratic: bites most of the time, flutters about the rest
    if (adjacent(s, m) && s.rnd() < 0.75) { hurt(s, m, m.atk, 'bite'); return; }
    if (s.rnd() < 0.45) wander(s, m);
    else stepToward(s, m, dist);
  },
  skeleton(s, m, dist) {
    // a skeleton yeti hits hard but raises its club first: next to Lofi it
    // winds up (the tiles round it glow), then smashes whoever is still there
    if (m.wind) {
      m.wind = 0;
      const hit = adjacent(s, m);
      fx(s, 'smash', { id: m.id, x: m.x, y: m.y, hit });
      if (hit) hurt(s, m, m.atk + 2, 'smash');
      return;
    }
    if (adjacent(s, m)) {
      m.wind = 1;
      for (const [dx, dy] of D4) if (walkable(s, m.x + dx, m.y + dy)) s.warn.push(m.x + dx, m.y + dy, 3);
      fx(s, 'windup', { id: m.id, x: m.x, y: m.y });
    } else stepToward(s, m, dist);
  },
  mage(s, m, dist) {
    // a frost mage lines up with Lofi, gathers frost for a turn (the line
    // glows), then fires along it: step out of the line in time
    if (m.aim >= 0) {
      const [dx, dy] = D4[m.aim];
      const path = boltPath(s, m.x, m.y, dx, dy, []);
      let ex = m.x, ey = m.y, hit = false;
      for (let k = 0; k < path.length; k += 2) {
        ex = path[k]; ey = path[k + 1];
        if (ex === s.px && ey === s.py) { hit = true; break; }
      }
      fx(s, 'bolt', { id: m.id, x0: m.x, y0: m.y, x1: ex, y1: ey, hit });
      if (hit) hurt(s, m, m.atk, 'bolt');
      m.aim = -1;
      m.cool = 1;
      return;
    }
    if (m.cool > 0) { m.cool--; stepToward(s, m, dist); return; }
    const ddx = s.px - m.x, ddy = s.py - m.y;
    if ((ddx === 0 || ddy === 0) && Math.abs(ddx + ddy) <= 6) {
      const dir = ddx === 0 ? (ddy < 0 ? 0 : 2) : ddx > 0 ? 1 : 3;
      const [dx, dy] = D4[dir];
      const path = boltPath(s, m.x, m.y, dx, dy, []);
      let reaches = false;
      for (let k = 0; k < path.length; k += 2) if (path[k] === s.px && path[k + 1] === s.py) reaches = true;
      if (reaches) {
        m.aim = dir;
        for (let k = 0; k < path.length; k += 2) s.warn.push(path[k], path[k + 1], 2);
        fx(s, 'charge', { id: m.id, x: m.x, y: m.y });
        return;
      }
    }
    stepToward(s, m, dist);
  },
  boss(s, m, dist) {
    // the Ancient Yeti: slow swipes, and every third turn near Lofi a big
    // telegraphed hit (a slam all round it, or an ice wave along its rows)
    m.t++;
    if (m.tele) {
      let hit = false;
      for (const i of m.zone) if (i === at(s.px, s.py)) hit = true;
      fx(s, m.tele === 1 ? 'slam' : 'wave', { id: m.id, x: m.x, y: m.y, zone: m.zone, hit });
      if (hit) hurt(s, m, (m.tele === 1 ? 10 : 8) + (s.floor >= FLOORS ? 4 : 2), m.tele === 1 ? 'slam' : 'wave');
      m.tele = 0;
      m.zone = null;
      return;
    }
    const cheb = Math.max(Math.abs(s.px - m.x), Math.abs(s.py - m.y));
    if (cheb <= 2 && m.t % 3 === 0) {
      m.alt ^= 1;
      m.tele = m.alt ? 1 : 2;
      const zone = [];
      if (m.tele === 1) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inside(m.x + dx, m.y + dy) && s.grid[at(m.x + dx, m.y + dy)] === 1) zone.push(at(m.x + dx, m.y + dy));
      } else {
        for (const [dx, dy] of D4) for (let k = 1; k <= 4; k++) { const x = m.x + dx * k, y = m.y + dy * k; if (!inside(x, y) || s.grid[at(x, y)] !== 1) break; zone.push(at(x, y)); }
      }
      m.zone = zone;
      for (const i of zone) s.warn.push(i % W, Math.floor(i / W), 1);
      fx(s, 'tele', { id: m.id, kind: m.tele, x: m.x, y: m.y });
      return;
    }
    if (adjacent(s, m)) hurt(s, m, m.atk, 'swipe');
    else if (m.t % 4 !== 1) stepToward(s, m, dist); // a little slower than Lofi
  },
};

function monstersAct(s) {
  s.warn = [];
  const dist = bfs(s, s.px, s.py);
  const n = s.mons.length;
  for (let i = 0; i < n && i < s.mons.length; i++) {
    const m = s.mons[i];
    if (!m.awake) {
      if (s.vis[at(m.x, m.y)]) {
        m.awake = true;
        s.halt = true;
        if (m.k === 'boss') fx(s, 'boss', { id: m.id, x: m.x, y: m.y });
        else fx(s, 'spot', { id: m.id, k: m.k });
      }
      continue;
    }
    ACT[m.k](s, m, dist);
    if (s.dead) return;
  }
}

// ------------------------------------------------ Lofi's turn
function pickup(s) {
  const it = itemAt(s, s.px, s.py);
  if (!it) return;
  if (it.k === 'gold') fx(s, 'gold', { id: it.id, x: it.x, y: it.y, v: addGold(s, it.v) });
  else if (it.k === 'potion') { if (s.potions >= CAP) return; s.potions++; fx(s, 'potion', { id: it.id, x: it.x, y: it.y }); }
  else if (it.k === 'bomb') { if (s.bombs >= CAP) return; s.bombs++; fx(s, 'bombpick', { id: it.id, x: it.x, y: it.y }); }
  else if (it.k === 'key') { s.keys++; fx(s, 'key', { id: it.id, x: it.x, y: it.y }); }
  else if (it.k === 'atk' || it.k === 'arm') { if (it.k === 'atk') s.upAtk++; else s.upArm++; recalc(s); fx(s, 'upgrade', { id: it.id, k: it.k, x: it.x, y: it.y }); }
  s.items.splice(s.items.indexOf(it), 1);
}
function openChest(s, c) {
  if (c.open) return false;
  if (c.locked && !s.keys) { fx(s, 'locked', { x: c.x, y: c.y }); return false; }
  if (c.locked) s.keys--;
  c.open = true;
  const got = { x: c.x, y: c.y, i: s.chests.indexOf(c), locked: c.locked, gold: 0, potion: false, bomb: false, up: c.up };
  if (c.gold) got.gold = addGold(s, c.gold);
  if (c.potion && s.potions < CAP) { s.potions++; got.potion = true; }
  if (c.bomb && s.bombs < CAP) { s.bombs++; got.bomb = true; }
  if (c.up === 'atk') s.upAtk++;
  if (c.up === 'arm') s.upArm++;
  if (c.up) recalc(s);
  fx(s, 'chest', got);
  if (c.locked) {
    const id = pickRelic(s);
    if (id) giveRelic(s, id, c.x, c.y);
    else fx(s, 'gold', { x: c.x, y: c.y, v: addGold(s, 40 + 10 * s.floor) });
  }
  return true;
}
function descend(s) {
  s.floor++;
  s.score += DEPTH;
  s.baseMax += 2;
  recalc(s);
  s.hp = Math.min(s.maxHp, s.hp + 4);
  genFloor(s);
  s.halt = true;
  fx(s, 'stairs', { floor: s.floor });
}
function turn(s, act, repeat) {
  if (act & 15) {
    let dx = 0, dy = 0;
    for (const d of DIRS) if (act === d[0]) { dx = d[1]; dy = d[2]; }
    s.dx = dx;
    s.dy = dy;
    const nx = s.px + dx, ny = s.py + dy;
    const m = monAt(s, nx, ny);
    if (m) { strike(s, m); return true; }
    const c = chestAt(s, nx, ny);
    if (c) return openChest(s, c);
    if (!inside(nx, ny) || s.grid[at(nx, ny)] !== 1) { if (!repeat) fx(s, 'bump'); return false; }
    s.px = nx;
    s.py = ny;
    fx(s, 'move', { x: nx, y: ny });
    pickup(s);
    if (nx === s.sx && ny === s.sy) { s.halt = true; fx(s, 'onstairs', { sealed: s.sealed }); }
    return true;
  }
  if (act === BTN.A) {
    // SPACE: go down the stairs if you're on them, drink a potion if you're
    // hurt (under 60% HP), or wait a turn
    if (s.px === s.sx && s.py === s.sy) {
      if (s.sealed) { fx(s, 'sealed'); return false; }
      descend(s);
      return 'down';
    }
    if (s.potions > 0 && s.hp * 5 < s.maxHp * 3) {
      s.potions--;
      const heal = Math.min(s.maxHp - s.hp, POTION_HEAL * (s.globe ? 2 : 1));
      s.hp += heal;
      fx(s, 'drink', { heal, x: s.px, y: s.py });
      return true;
    }
    fx(s, 'wait');
    return true;
  }
  if (act === BTN.B) {
    if (!s.bombs) { fx(s, 'nobomb'); return false; }
    s.bombs--;
    const dmg = 6 + Math.floor(s.floor / 2) + (s.pouch ? 4 : 0);
    fx(s, 'bomb', { x: s.px, y: s.py, dmg });
    for (const m of s.mons.slice()) {
      if (Math.max(Math.abs(m.x - s.px), Math.abs(m.y - s.py)) > 2) continue;
      m.hp -= dmg;
      m.awake = true;
      fx(s, 'hit', { id: m.id, k: m.k, x: m.x, y: m.y, dmg, bomb: true });
      if (m.hp <= 0) kill(s, m);
    }
    return true;
  }
  return false;
}

export default {
  id: 'mystic-dungeon',
  name: 'MYSTIC DUNGEON',
  maxScore: MAX_SCORE,
  maxTicks: MAX_TICKS,

  create(random) {
    const s = {
      rnd: random, tick: 0, time: SESSION, score: 0, turn: 0, floor: 1, gen: 0, nextId: 1,
      grid: null, rooms: [], seen: null, vis: null, mons: [], items: [], chests: [], warn: [],
      px: 0, py: 0, dx: 0, dy: 1, sx: -1, sy: -1, sealed: false,
      hp: 20, baseMax: 20, maxHp: 20, atk: 3, arm: 0, sight: SIGHT, upAtk: 0, upArm: 0,
      gold: 0, potions: 1, bombs: 1, keys: 0, kills: 0, bosses: 0, relics: [],
      greed: 0, compass: 0, leech: 0, globe: 0, dodge: 0, pouch: 0,
      queue: 0, lastDir: 0, holdT: 0, since: 99, halt: false,
      dead: false, won: false, timeout: false, cause: null, bonus: 0, end: 0,
      fx: [], event: null, done: false,
    };
    recalc(s);
    genFloor(s);
    return s;
  },

  step(s, input) {
    if (s.done) return;
    s.tick++;
    s.fx.length = 0;
    s.event = null;
    if (s.time > 0) s.time--;
    if (s.end > 0) { if (--s.end <= 0) s.done = true; return; }
    if (s.time <= 0) { s.timeout = true; s.done = true; fx(s, 'timeup'); return; }

    s.since++;
    const p = input.pressed, h = input.held;
    for (const d of DIRS) if (p & d[0]) { s.queue = d[0]; s.lastDir = d[0]; }
    if (p & BTN.A) s.queue = BTN.A;
    if (p & BTN.B) s.queue = BTN.B;
    const dirs = h & 15;
    if (!dirs) { s.holdT = 0; s.halt = false; } else s.holdT++;
    if (dirs && !(dirs & s.lastDir)) for (const d of DIRS) if (dirs & d[0]) { s.lastDir = d[0]; break; }

    let act = 0, repeat = false;
    if (s.queue && s.since >= GAP) { act = s.queue; s.queue = 0; }
    else if (!s.queue && dirs && !s.halt && s.holdT >= HOLD && s.since >= REPEAT) { act = s.lastDir; repeat = true; }
    if (act) {
      s.since = 0;
      const done = turn(s, act, repeat);
      if (done === true) {
        s.turn++;
        look(s);
        if (!s.end) monstersAct(s);
      } else if (done === 'down') s.turn++;
    }
    if (s.tick >= MAX_TICKS - 1) s.done = true;
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // attract mode / tests: a fair little adventurer. Fights what's next to
  // it, drinks when hurt, bombs crowds, picks up what it sees, heads for
  // the stairs, and explores when it doesn't know where they are.
  demo(s) {
    if (s.done || s.end > 0 || s.tick % 2 || s.queue || s.since < GAP) return 0;
    const dirBtn = (dx, dy) => (dx < 0 ? BTN.LEFT : dx > 0 ? BTN.RIGHT : dy < 0 ? BTN.UP : BTN.DOWN);
    const onStairs = s.px === s.sx && s.py === s.sy;
    let foe = null, near = 0;
    for (const m of s.mons) {
      if (adjacent(s, m) && (!foe || m.k === 'boss' || m.hp < foe.hp)) foe = m;
      if (Math.max(Math.abs(m.x - s.px), Math.abs(m.y - s.py)) <= 2 && m.awake) near += m.k === 'boss' ? 3 : 1;
    }
    if (s.potions && s.hp * 5 < s.maxHp * 2 && !onStairs) return BTN.A;
    if (s.bombs && near >= 3) return BTN.B;
    // step out of a glowing line or slam zone
    let warned = false;
    for (let k = 0; k < s.warn.length; k += 3) if (s.warn[k] === s.px && s.warn[k + 1] === s.py) warned = true;
    if (warned) {
      for (const [dx, dy] of D4) {
        const x = s.px + dx, y = s.py + dy;
        if (!free(s, x, y)) continue;
        let bad = false;
        for (let k = 0; k < s.warn.length; k += 3) if (s.warn[k] === x && s.warn[k + 1] === y) bad = true;
        if (!bad) return dirBtn(dx, dy);
      }
    }
    if (foe) return dirBtn(foe.x - s.px, foe.y - s.py);
    if (onStairs && !s.sealed) return BTN.A;
    // let a skeleton yeti come to you: it can't wind up on the turn it steps in
    for (const m of s.mons) if (m.awake && m.k === 'skeleton' && Math.abs(m.x - s.px) + Math.abs(m.y - s.py) === 2) return BTN.A;
    // a walk over the tiles it knows to the cheapest goal
    const dist = new Array(W * H).fill(-1), prev = new Array(W * H).fill(-1);
    const q = [at(s.px, s.py)];
    dist[q[0]] = 0;
    const goal = new Array(W * H).fill(0);
    for (const it of s.items) if (s.seen[at(it.x, it.y)] && !((it.k === 'potion' && s.potions >= CAP) || (it.k === 'bomb' && s.bombs >= CAP))) goal[at(it.x, it.y)] = 1;
    for (const c of s.chests) if (!c.open && s.seen[at(c.x, c.y)] && (!c.locked || s.keys)) goal[at(c.x, c.y)] = 1;
    for (const m of s.mons) if (m.awake && (m.k === 'boss' || Math.abs(m.x - s.px) + Math.abs(m.y - s.py) < 5)) goal[at(m.x, m.y)] = 1;
    let best = -1, bc = 1e9;
    for (let hd = 0; hd < q.length; hd++) {
      const i = q[hd], x = i % W, y = (i - x) / W, d = dist[i];
      let c = 1e9;
      if (goal[i] && i !== q[0]) c = d;
      else if (x === s.sx && y === s.sy && !s.sealed && s.seen[i]) c = d + 10;
      else {
        for (const [dx, dy] of D4) if (inside(x + dx, y + dy) && !s.seen[at(x + dx, y + dy)]) { c = d + 14; break; }
      }
      if (c < bc) { bc = c; best = i; }
      if (goal[i] && i !== q[0]) continue; // chests and foes are bumped, not walked through
      for (const [dx, dy] of D4) {
        const nx = x + dx, ny = y + dy, j = at(nx, ny);
        if (!inside(nx, ny) || dist[j] >= 0 || !s.seen[j] || s.grid[j] !== 1) continue;
        const ch = chestAt(s, nx, ny);
        if (ch && !goal[j]) continue;
        dist[j] = d + 1;
        prev[j] = i;
        q.push(j);
      }
    }
    if (best < 0 || best === q[0]) return BTN.A;
    let i = best;
    while (prev[i] !== q[0] && prev[i] >= 0) i = prev[i];
    const x = i % W, y = (i - x) / W;
    return dirBtn(x - s.px, y - s.py);
  },
};
