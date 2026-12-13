// ICE RUNNER: Lofi races down the mountain with the village's clean water,
// and the sun is already on its way down. The track scrolls right to left on
// its own and keeps getting faster. Jump (hold for height, tap for a hop)
// over rocks, logs, rolling snowballs and gaps in the ice; slide under pine
// boughs and frozen waterfalls; scoop up snowflakes, water drops and the odd
// golden gift (5 s of glide: Lofi floats, smashes through anything and the
// ice knits shut under him). Three hits and the round is over; survive the
// three minutes and Lofi reaches the village, with a bonus per heart left.
//
// The whole round is plain state driven by the seeded random, so the score
// server replays it step for step (see kit.js for the rules). World x grows
// to the right; the screen shows world x from s.dist to s.dist + W.

import { W, H, BTN, PAL, text, textWidth, sprite, blit, drawLofi, rect } from '../kit.js';

const ROUND = 60 * 60 * 3;           // three minutes of steps: then the village
const GROUND = 150;                  // the snow line Lofi's feet run on
const LX = 56;                       // Lofi's screen x (left edge of the 16px sprite)
const PX_PER_M = 8;                  // world pixels per metre of distance
const JUMP = BTN.A | BTN.UP;
const JUMP_V = -5.6, G_UP = 0.3, G_DOWN = 0.55, CUT_V = -3;   // held: floaty rise; released: drop
const FAST_FALL = 0.9, MAX_FALL = 7, GLIDE_FALL = 1.1;
const COYOTE = 6, BUFFER = 8;        // a few steps of grace either side of a jump
const INVULN = 90, GLIDE = 300;
const PICK_GAP = 14;                 // pickups never sit closer than this along the track
const PICKS_MAX = 1200, DROPS_MAX = 500, GIFTS_MAX = 5;   // per round; 2000 seeds peak at 979 and 394
const PTS = { flake: 10, drop: 25, gift: 100 };
const LEVELS = [1200, 2700, 4500, 6600];   // steps where levels 1..4 begin (20 s, 45 s, 75 s, 110 s)

// maxScore: a perfect run can't beat
//   distance: sum of speedAt(1..ROUND) = 21600 + 1.1 * 10801 = 33481.1 px -> 4185 m;
//   pickups (streak x3 at best): 5 gifts x 100 + 500 drops x 75 + 695 flakes x 30 = 58850;
//   arriving: 1000 + 500 per heart = 2500.
// 4185 + 58850 + 2500 = 65535; a demo-style flawless run that took every
// pickup the seed spawns tops out near 50000.
const MAX_SCORE = 65535;

const speedAt = (tick) => 2 + 2.2 * Math.min(tick, ROUND) / ROUND;
const levelAt = (tick) => { let l = 0; while (l < 4 && tick >= LEVELS[l]) l++; return l; };

// obstacle shapes: ground ones have a height, low ones hang down to GROUND - 11
const KINDS = {
  rock: { w: 16, h: 12 }, log: { w: 24, h: 10 }, ball: { w: 14, h: 14, roll: 1 },
  branch: { w: 28, low: true }, icicles: { w: 34, low: true }, gap: { w: 0 },
};

// patterns: items with waits between them, in steps at the current speed,
// so reaction time stays the same however fast the track gets
const SEQS = {
  rock: ['rock'], log: ['log'], flakes: ['flakes'], branch: ['branch'], gap: ['gap'], ball: ['ball'], icicles: ['icicles'],
  rockBranch: ['rock', 32, 'branch'], branchRock: ['branch', 30, 'rock'], twoRocks: ['rock', 4, 'rock'],
  gapLog: ['gap', 34, 'log'], logIcicles: ['log', 32, 'icicles'], ballBranch: ['ball', 34, 'branch'],
  triple: ['rock', 32, 'icicles', 30, 'gap'],
};
const PATTERNS = [   // [first level, weight, sequence]
  [0, 4, 'rock'], [0, 3, 'log'], [0, 2, 'flakes'], [1, 3, 'branch'], [1, 2, 'gap'], [2, 2, 'ball'], [2, 2, 'icicles'],
  [3, 2, 'rockBranch'], [3, 2, 'branchRock'], [3, 1, 'twoRocks'], [3, 1, 'gapLog'], [3, 1, 'logIcicles'],
  [4, 1, 'triple'], [4, 1, 'ballBranch'],
];

// ------------------------------------------------ the track generator
function addPick(s, k, x, y) {
  if (x < s.lastPick + PICK_GAP || s.nPicks >= PICKS_MAX || (k === 'drop' && s.nDrops >= DROPS_MAX)) return;
  if (k === 'gift') s.gifts++;
  if (k === 'drop') s.nDrops++;
  s.nPicks++;
  s.lastPick = x;
  s.picks.push({ k, x, y, got: false, gone: false });
}

// an arc of water drops that a good jump over cx sweeps through
function arc(s, cx, sp) {
  const dx = Math.max(PICK_GAP, Math.round(sp * 5));
  const rise = [40, 34, 20];
  for (let i = -2; i <= 2; i++) addPick(s, 'drop', cx + i * dx, GROUND - 8 - rise[Math.abs(i)]);
}

function placeItem(s, k, c, sp, lvl) {
  const r = s.random;
  if (k === 'flakes') {
    const n = 4 + Math.floor(r() * 5);
    const gift = lvl >= 1 && s.gifts < GIFTS_MAX && r() < 0.3;
    for (let i = 0; i < n; i++) {
      if (gift && i === n >> 1) addPick(s, 'gift', c + i * PICK_GAP, GROUND - 34);
      else addPick(s, 'flake', c + i * PICK_GAP, GROUND - 8);
    }
    return c + n * PICK_GAP;
  }
  const kind = KINDS[k];
  let w = kind.w;
  // a gap is 9-18 steps wide at the current speed; a full jump stays up ~32
  if (k === 'gap') w = Math.max(22, Math.min(64, Math.round(sp * (9 + lvl + r() * 5))));
  const o = { k, x: c, w, h: kind.h || 0, low: !!kind.low, roll: kind.roll || 0, hit: false, smashed: false, frozen: false };
  // a snowball rolls toward Lofi, so start it further out: it arrives when a rock at c would
  if (o.roll) { const me = s.dist + LX; o.x = me + (c - me) * (sp + o.roll) / sp; }
  s.obs.push(o);
  if (o.low) for (let x = c + 6; x < c + w - 2; x += PICK_GAP) addPick(s, 'flake', x, GROUND - 4);
  else if (!o.roll && r() < 0.55) arc(s, c + w / 2, sp);
  return c + w;
}

function spawnPattern(s, sp) {
  const r = s.random, lvl = levelAt(s.tick);
  let total = 0;
  for (const [l, w] of PATTERNS) if (l <= lvl) total += w;
  let roll = r() * total, name = 'rock';
  for (const [l, w, n] of PATTERNS) {
    if (l > lvl) continue;
    if ((roll -= w) < 0) { name = n; break; }
  }
  let c = s.nextAt;
  for (const item of SEQS[name]) c = typeof item === 'number' ? c + item * sp : placeItem(s, item, c, sp, lvl);
  // breathing room: never under 32 steps between patterns
  s.nextAt = c + sp * (32 + Math.floor(r() * (40 - lvl * 4)));
  if (r() < 0.35) for (let x = c + sp * 10; x < s.nextAt - sp * 10; x += PICK_GAP) addPick(s, 'flake', x, GROUND - 8);
}

// ------------------------------------------------ the rules
const openGapAt = (s, foot) => s.obs.some((o) => o.k === 'gap' && !o.frozen && o.x + 3 <= foot && foot <= o.x + o.w - 3);
const freezeGaps = (s, foot, reach) => {
  for (const o of s.obs) if (o.k === 'gap' && o.x - reach <= foot && foot <= o.x + o.w + reach) o.frozen = true;
};
const fx = (s, k, x, y, v = 0) => s.fx.push({ k, x, y, v, t: s.tick });

function hurt(s) {
  s.lives--;
  s.inv = INVULN;
  s.streak = 0;
  fx(s, 'hit', s.dist + LX + 8, s.y - 8);
  if (s.lives <= 0) s.done = true;
}

function create(random) {
  return {
    random, tick: 0, dist: 0, sp: speedAt(0),
    y: GROUND, vy: 0, air: false, slide: false, coyote: COYOTE, buffer: 0,
    lives: 3, inv: 0, glide: 0, done: false, arrived: false, bonus: 0,
    points: 0, streak: 0, best: 0, flakes: 0, drops: 0,
    obs: [], picks: [], fx: [], nextAt: 420, lastPick: -1e9, gifts: 0, nPicks: 0, nDrops: 0, lastHeld: 0,
  };
}

function step(s, input) {
  if (s.done) return;
  const held = input.held, pressed = input.pressed;
  s.lastHeld = held;
  s.tick++;
  const sp = speedAt(s.tick);
  s.sp = sp;
  s.dist += sp;
  // the last 8 s are a clear run in to the village
  while (s.tick < ROUND - 480 && s.nextAt < s.dist + W + 60) spawnPattern(s, sp);
  for (const o of s.obs) if (o.roll) o.x -= o.roll;
  if (s.inv > 0) s.inv--;
  if (s.glide > 0) s.glide--;

  if (pressed & JUMP) s.buffer = BUFFER;
  else if (s.buffer > 0) s.buffer--;
  const hold = (held & JUMP) !== 0, down = (held & BTN.DOWN) !== 0;
  const foot = s.dist + LX + 8;
  if (s.inv > 0 || s.glide > 0) freezeGaps(s, foot, 8);   // the ice knits shut under a blinking or gliding Lofi
  if (!s.air && openGapAt(s, foot)) { s.air = true; s.vy = 0; }
  if (!s.air) s.coyote = COYOTE;
  else if (s.coyote > 0) s.coyote--;
  if (s.buffer > 0 && s.coyote > 0 && s.y <= GROUND + 2) {
    s.vy = JUMP_V;
    s.air = true;
    s.coyote = 0;
    s.buffer = 0;
  }
  if (s.air) {
    if (!hold && s.vy < CUT_V) s.vy = CUT_V;             // let go early: a short hop
    let g = hold && s.vy < 0 ? G_UP : G_DOWN;
    if (down) g += FAST_FALL;
    s.vy += g;
    if (s.glide > 0 && hold && !down && s.vy > GLIDE_FALL) s.vy = GLIDE_FALL;
    if (s.vy > MAX_FALL) s.vy = MAX_FALL;
    const prev = s.y;
    s.y += s.vy;
    if (s.vy > 0 && s.y >= GROUND) {
      const open = openGapAt(s, foot);
      if (prev <= GROUND && !open) { s.y = GROUND; s.vy = 0; s.air = false; s.coyote = COYOTE; }
      else if (s.y > GROUND + 12 || !open) {
        // into the water: lose a heart, the gap freezes, Lofi pops back up
        freezeGaps(s, foot, 64);
        fx(s, 'splash', foot, GROUND);
        hurt(s);
        if (s.done) return;
        s.y = GROUND;
        s.vy = -4;
      }
    }
  }
  s.slide = !s.air && down;

  const top = s.y - (s.slide ? 8 : 14), bot = s.y - 1, x0 = s.dist + LX + 3, x1 = s.dist + LX + 13;
  for (const o of s.obs) {
    if (o.hit || o.k === 'gap' || o.x + o.w - 2 < x0 || o.x + 2 > x1) continue;
    const oTop = o.low ? -999 : GROUND - o.h + 2, oBot = o.low ? GROUND - 11 : GROUND;
    if (bot < oTop || top > oBot) continue;
    if (s.glide > 0) { o.hit = o.smashed = true; fx(s, 'smash', o.x + o.w / 2, o.low ? GROUND - 20 : GROUND - 6); }
    else if (s.inv === 0) { o.hit = true; hurt(s); if (s.done) return; }
  }
  for (const p of s.picks) {
    if (p.got || p.gone) continue;
    if (p.x + 5 >= x0 - 2 && p.x - 5 <= x1 + 2 && p.y + 5 >= top - 2 && p.y - 5 <= bot + 2) {
      p.got = true;
      s.streak++;
      if (s.streak > s.best) s.best = s.streak;
      const v = p.k === 'gift' ? PTS.gift : PTS[p.k] * (s.streak > 20 ? 3 : s.streak > 10 ? 2 : 1);
      s.points += v;
      if (p.k === 'gift') s.glide = GLIDE;
      else if (p.k === 'drop') s.drops++;
      else s.flakes++;
      fx(s, p.k === 'flake' ? 'spark' : 'pop', p.x, p.y, v);   // flakes come in lines: a sparkle, not a number
    } else if (p.x < x0 - 8) { p.gone = true; s.streak = 0; }   // a missed pickup breaks the streak
  }
  if (s.tick % 30 === 0) {
    s.obs = s.obs.filter((o) => o.x + o.w > s.dist - 60);
    s.picks = s.picks.filter((p) => p.x > s.dist - 60);
    s.fx = s.fx.filter((f) => s.tick - f.t < 40);
  }
  if (s.tick >= ROUND) {
    s.arrived = true;
    s.bonus = 1000 + 500 * s.lives;
    s.points += s.bonus;
    s.done = true;
  }
}

// ------------------------------------------------ the attract mode's runner
function demo(s) {
  const sp = speedAt(s.tick), me = s.dist + LX;
  let near = null, eta = 1e9;
  for (const o of s.obs) {
    if (o.hit || (o.k === 'gap' && o.frozen) || o.x + o.w < me + 3) continue;
    const t = (o.x - (me + 13)) / (sp + o.roll);
    if (t < eta) { eta = t; near = o; }
  }
  if (!near) return 0;
  if (near.low) return eta < 14 ? BTN.DOWN : 0;           // in the air this fast-falls first
  if (!s.air) return eta < 6 && !(s.lastHeld & BTN.A) ? BTN.A : 0;
  const want = near.k === 'gap' || near.k === 'ball' || near.k === 'log' ? 50 : 30;
  return s.vy < 0 && s.y > GROUND - want ? BTN.A : 0;
}

// ------------------------------------------------ art
const ROCK = [
  '.....oooooo.....', '...ooWWWWWWoo...', '..oWWWWWWWWWWo..', '.oWWWsssWWWWWso.',
  '.osslllssssslgo.', 'olllllllllllggdo', 'ogllllllllggggdo', 'oggllllllgggggdo',
  'ogggllgggggggddo', 'oggggggggggdddo.', '.oggggggdddddo..', '..oooooooooooo..',
];
const ROCK_PAL = { o: '#2b3346', W: '#ffffff', s: '#d5e3f2', l: '#a3adbf', g: '#7d8799', d: '#5a6377' };
const FLAKE = ['...b...', '.b.b.b.', '..bwb..', 'bbwwwbb', '..bwb..', '.b.b.b.', '...b...'];
const DROP = ['...o...', '..obo..', '..obo..', '.obbbo.', '.olbbo.', 'olwbbbo', 'obbbbbo', '.obbbo.', '..ooo..'];
const DROP_PAL = { o: '#1b4f9a', b: '#3ab0ff', l: '#9fe0ff', w: '#ffffff' };
const GIFT = [
  '..rr..rr..', '...rrrr...', 'oooooooooo', 'oyyyrryyyo', 'oyyyrryyyo',
  'oooooooooo', 'oYYYrrYYYo', 'oYYYrrYYYo', 'oYYYrrYYYo', 'oooooooooo',
];
const GIFT_PAL = { o: PAL.ink, y: PAL.gold, Y: '#e0a020', r: PAL.red };
const PINE = [
  '....w....', '...wgw...', '...ggd...', '..wgggw..', '..gggdd..', '.wggggdw.', '.gggggdd.',
  '..wgggw..', '.wggggdw.', 'wggggggdw', 'gggggggdd', 'ddddddddd', '....t....', '....t....',
];
const SLIDE = [
  '........oooooo..', '......ooWWWWWWo.', '.....oWWbbbbbbWo', '..oooWbbbeekbeko', '.oWWWWbbbeekbeko',
  'oWWWWWbbbbbbBBbo', 'oWWWWWWbbbbbbbWo', 'oWWwwWWWWWWWWWo.', '.oWWoooWWWWWWo..', '..oo...oooooo...',
];
const LOFI_PAL = { o: PAL.ink, W: '#eef0f4', w: '#c9d3e0', b: '#86c0e6', B: '#3e76b6', e: '#f6f6f6', k: '#141418' };
const GOLD_TINT = { W: '#fff3c0', w: '#ffd25a' };

const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b), k = Math.max(0, Math.min(1, t));
  const c = (i) => Math.round(A[i] + (B[i] - A[i]) * k).toString(16).padStart(2, '0');
  return `#${c(0)}${c(1)}${c(2)}`;
}
const hash = (n) => {
  let x = Math.imul((n | 0) ^ 0x5bd1e995, 0x27d4eb2d);
  x ^= x >>> 15;
  return ((Math.imul(x, 0x165667b1) >>> 0) % 1000) / 1000;
};
function disc(g, cx, cy, r, color) {
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy) + 0.4);
    rect(g, cx - hw, cy + dy, hw * 2 + 1, 1, color);
  }
}

// morning blue, through gold, to sunset as the three minutes run out
const SKY = [[0, '#4aa3f0', '#d4f0ff'], [0.55, '#3f86dc', '#ffe6bf'], [0.85, '#5a4fa8', '#ffb070'], [1, '#3b2f7a', '#ff7a4a']];
function skyAt(p) {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++;
  const [p0, t0, b0] = SKY[i], [p1, t1, b1] = SKY[i + 1], k = (p - p0) / (p1 - p0);
  return [mix(t0, t1, k), mix(b0, b1, k)];
}

const hillY = (wx) => Math.round(131 - 6 * Math.sin(wx * 0.017 + 1) - 4 * Math.sin(wx * 0.043));

function drawBackdrop(g, s, p) {
  const [top, bot] = skyAt(p);
  for (let i = 0; i < 12; i++) rect(g, 0, i * 13, W, 13, mix(top, bot, i / 11));
  disc(g, Math.round(258 - p * 26), Math.round(26 + p * 84), 11, mix('#fff7d0', '#ff8a4a', p));
  // far mountains, barely moving
  const mtn = mix('#86a6dc', '#8a6fae', p), cap = mix('#f4f8ff', '#ffd2c0', p);
  for (let sx = 0; sx < W; sx += 2) {
    const wx = sx + s.dist * 0.08;
    const f = 30 + 16 * Math.sin(wx * 0.021) + 9 * Math.sin(wx * 0.057 + 2) + 5 * Math.sin(wx * 0.11);
    const y = Math.round(128 - f);
    rect(g, sx, y, 2, GROUND - y, mtn);
    if (f > 36) rect(g, sx, y, 2, Math.round((f - 36) * 0.5) + 1, cap);
  }
  // mid hills with pines
  const hill = mix('#e4eef8', '#f2d4cc', p), rim = mix('#ffffff', '#ffe6da', p), ox = s.dist * 0.3;
  for (let sx = 0; sx < W; sx += 2) { const y = hillY(sx + ox); rect(g, sx, y, 2, GROUND - y, hill); rect(g, sx, y, 2, 1, rim); }
  const q = Math.round(p * 5) / 5;   // sprite palettes in a few steps, so the cache stays small
  const pine = sprite(PINE, { g: mix('#2f7d5a', '#3d4f6a', q), d: mix('#1f5a42', '#2c3550', q), w: rim, t: '#6b4a2e' }, `ir-pine-${q}`);
  for (let n = Math.floor((ox - 12) / 22); n * 22 < ox + W + 12; n++) {
    if (hash(n) > 0.55) continue;
    const wx = n * 22 + Math.floor(hash(n + 999) * 10);
    blit(g, pine, wx - ox - 4, hillY(wx) - 11);
  }
  // near snowbank with candy-cane posts
  const o6 = s.dist * 0.6;
  for (let sx = 0; sx < W; sx += 2) {
    const y = Math.round(145 - 3 * Math.abs(Math.sin((sx + o6) * 0.045)));
    rect(g, sx, y, 2, GROUND - y, mix('#f6f9fd', '#fbe9e2', p));
  }
  for (let n = Math.floor((o6 - 10) / 90); n * 90 < o6 + W + 10; n++) {
    if (hash(n + 77) > 0.5) continue;
    const x = Math.round(n * 90 + hash(n + 5) * 40 - o6);
    for (let i = 0; i < 7; i++) rect(g, x, 136 + i * 2, 2, 2, i % 2 ? '#ffffff' : PAL.red);
    rect(g, x + 2, 134, 2, 2, PAL.red);
    rect(g, x, 134, 2, 2, '#ffffff');
    rect(g, x + 4, 136, 2, 2, '#ffffff');
  }
}

function drawGround(g, s) {
  rect(g, 0, GROUND, W, H - GROUND, '#eef3fa');
  rect(g, 0, GROUND, W, 2, '#ffffff');
  rect(g, 0, 166, W, 8, '#dbe6f2');
  rect(g, 0, 174, W, 6, '#c3d5ea');
  const off = s.dist % 24;
  for (let x = -off; x < W; x += 24) { rect(g, x, 156, 6, 1, '#d5e3f2'); rect(g, x + 12, 161, 4, 1, '#d5e3f2'); rect(g, x + 5, 170, 8, 1, '#c3d5ea'); }
  for (const o of s.obs) {
    if (o.k !== 'gap') continue;
    const x = Math.round(o.x - s.dist);
    if (x > W || x + o.w < 0) continue;
    if (o.frozen) {
      rect(g, x, GROUND, o.w, H - GROUND, '#bfe6ff');
      rect(g, x, GROUND, o.w, 2, '#e8f7ff');
      for (let i = 4; i < o.w - 4; i += 7) rect(g, x + i, GROUND + 4 + (i % 3) * 3, 3, 1, '#ffffff');
    } else {
      rect(g, x, GROUND, o.w, H - GROUND, '#13264c');
      rect(g, x, GROUND, 2, H - GROUND, '#6fa8de');
      rect(g, x + o.w - 2, GROUND, 2, H - GROUND, '#4f86c4');
      rect(g, x + 2, 170, o.w - 4, 10, '#2a6fc0');
      if ((s.tick >> 3) % 2) rect(g, x + 5, 172, 4, 1, '#9fe0ff');
      rect(g, x - 1, GROUND, 4, 2, '#ffffff');
      rect(g, x + o.w - 3, GROUND, 4, 2, '#ffffff');
    }
  }
}

function drawObstacle(g, s, o) {
  const x = Math.round(o.x - s.dist);
  if (o.smashed || o.k === 'gap' || x > W + 4 || x + o.w < -4) return;
  if (o.k === 'rock') blit(g, sprite(ROCK, ROCK_PAL, 'ir-rock'), x, GROUND - 12);
  else if (o.k === 'log') {
    const t = GROUND - 10;
    rect(g, x, t, o.w, 10, '#3a2418');
    rect(g, x + 1, t + 1, o.w - 6, 8, '#8a5a34');
    rect(g, x + 3, t + 3, 6, 1, '#6b4226');
    rect(g, x + 10, t + 6, 7, 1, '#6b4226');
    rect(g, x + o.w - 5, t + 1, 4, 8, '#e8c58a');
    rect(g, x + o.w - 4, t + 3, 2, 4, '#c69a5a');
    rect(g, x + 1, t - 2, o.w - 4, 3, '#ffffff');
    rect(g, x + 4, t + 1, 4, 1, '#ffffff');
  } else if (o.k === 'ball') {
    const cx = x + 7, cy = GROUND - 7, a = -o.x * 0.25;
    disc(g, cx, cy, 7, PAL.ink);
    disc(g, cx, cy, 6, '#ffffff');
    rect(g, cx + 1, cy + 2, 4, 3, '#d5e3f2');
    rect(g, Math.round(cx + Math.cos(a) * 3), Math.round(cy + Math.sin(a) * 3), 2, 2, '#b8c8dc');
    rect(g, Math.round(cx - Math.cos(a) * 3), Math.round(cy - Math.sin(a) * 3), 1, 1, '#b8c8dc');
    rect(g, x + 14, GROUND - 3, 2, 1, '#ffffff');
  } else if (o.k === 'branch') {
    // a pine's boughs sweeping down from above; the bottom one stops a slide's height off the snow
    const cx = x + o.w / 2, bottom = GROUND - 11;
    rect(g, cx - 2, 0, 4, bottom - 6, '#5a3a22');
    for (let tier = 5; tier >= 0; tier--) {
      const tb = bottom - tier * 24;
      for (let r = 0; r < 18; r += 2) {
        const hw = Math.round(5 + (r / 18) * (o.w / 2 + 2 - 5) + (tier === 0 ? 3 : 0));
        rect(g, cx - hw, tb - 18 + r, hw * 2, 2, r < 4 ? '#2f7d5a' : '#1f6b4a');
        rect(g, cx - hw, tb - 18 + r, 2, 2, '#14503a');
        if (r < 6) rect(g, cx - hw + 2, tb - 18 + r, Math.max(2, hw - 3), 1, '#ffffff');
      }
      for (let i = 0; i < o.w + 4; i += 4) rect(g, cx - o.w / 2 - 2 + i, tb, 2, 1 + (i % 8 ? 0 : 1), '#14503a');
    }
    rect(g, x + 2, GROUND - 1, o.w - 4, 1, '#c3d5ea');   // its shadow on the snow
  } else if (o.k === 'icicles') {
    // a frozen waterfall from the cliff above, its icicles ending a slide's height up
    const bottom = GROUND - 16;
    rect(g, x, 0, o.w, bottom, '#bfe6ff');
    for (let i = 0; i < o.w; i += 3) {
      rect(g, x + i, 0, 1, bottom, hash(i + 31) > 0.5 ? '#e8f7ff' : '#9fd2f2');
      const len = 2 + Math.floor(hash(i + Math.floor(o.x)) * 4);
      rect(g, x + i, bottom, 3, len, '#cfeeff');
      rect(g, x + i + 1, bottom + len, 1, 1, '#ffffff');
    }
    rect(g, x, 0, 1, bottom, '#6aa6d8');
    rect(g, x + o.w - 1, 0, 1, bottom, '#6aa6d8');
    rect(g, x + 2, GROUND - 1, o.w - 4, 1, '#c3d5ea');
  }
}

function drawPick(g, s, p) {
  const x = Math.round(p.x - s.dist);
  if (p.got || x < -8 || x > W + 8) return;
  if (p.k === 'flake') {
    const tw = (s.tick + Math.floor(p.x)) % 40 < 20;   // a slow twinkle
    blit(g, sprite(FLAKE, { w: '#ffffff', b: tw ? '#3f8fd8' : '#6fb8f0' }, `ir-flake-${tw}`), x - 3, p.y - 3);
  }
  else if (p.k === 'drop') blit(g, sprite(DROP, DROP_PAL, 'ir-drop'), x - 3, p.y - 5);
  else {
    const bob = (s.tick >> 3) % 2;
    rect(g, x - 7, p.y - 7 + bob, 14, 14, (s.tick >> 2) % 2 ? '#fff3c0' : '#ffe08a');
    blit(g, sprite(GIFT, GIFT_PAL, 'ir-gift'), x - 5, p.y - 5 + bob);
  }
}

function drawVillage(g, s) {
  const gate = Math.round(LX + 40 + (ROUND - s.tick) * s.sp);
  if (gate > W + 10) return;
  // water tower, houses with warm windows, and the arch Lofi runs through
  const tw = gate + 118;   // the tower stands behind the houses, its tank above their roofs
  rect(g, tw + 6, GROUND - 52, 2, 52, '#5a3a22');
  rect(g, tw + 24, GROUND - 52, 2, 52, '#5a3a22');
  rect(g, tw, GROUND - 74, 32, 24, PAL.blueDark);
  rect(g, tw, GROUND - 78, 32, 5, '#ffffff');
  text(g, '$', tw + 13, GROUND - 67, { color: PAL.water, scale: 2 });
  const houses = [[60, '#c8643a'], [104, PAL.purple], [150, '#2a8a70'], [196, '#c8643a']];
  for (const [dx, col] of houses) {
    const hx = gate + dx;
    rect(g, hx, GROUND - 24, 34, 24, col);
    for (let r = 0; r < 12; r++) rect(g, hx - 3 + r, GROUND - 36 + r, 40 - r * 2, 1, r < 4 ? '#ffffff' : '#e4eef8');
    rect(g, hx + 6, GROUND - 16, 7, 7, PAL.gold);
    rect(g, hx + 21, GROUND - 16, 7, 7, PAL.gold);
    rect(g, hx + 14, GROUND - 12, 6, 12, '#4a2a18');
  }
  rect(g, gate, GROUND - 44, 3, 44, PAL.red);
  rect(g, gate + 50, GROUND - 44, 3, 44, PAL.red);
  rect(g, gate - 2, GROUND - 50, 57, 10, PAL.red);
  text(g, 'VILLAGE', gate + 26, GROUND - 48, { color: '#ffffff', align: 'center' });
}

function drawLofiRunner(g, s) {
  const blink = s.inv > 0 && (s.tick >> 2) % 2 === 0;
  if (blink && !s.done) return;
  const x = LX, y = Math.round(s.y) - 16, tint = s.glide > 0 && (s.glide > 60 || (s.tick >> 2) % 2) ? GOLD_TINT : null;
  if (s.slide) { blit(g, sprite(SLIDE, tint ? { ...LOFI_PAL, ...tint } : LOFI_PAL, `ir-slide-${!!tint}`), x, y + 6); return; }
  const frame = s.inv > INVULN - 30 ? 'hurt' : s.air ? 'jump' : Math.floor(s.dist / 14) % 2 ? 'run1' : 'run2';
  drawLofi(g, x, y, { frame, tint });
  if (s.glide > 0) {   // a little golden scarf streaming back
    const wave = (s.tick >> 2) % 2;
    rect(g, x - 2, y + 10, 6, 2, PAL.gold);
    rect(g, x - 6, y + 9 + wave, 4, 2, PAL.gold);
    rect(g, x - 9, y + 10 - wave, 3, 1, '#e0a020');
  }
}

function drawPuffs(g, s) {
  if (s.air || s.done) return;
  // kicked-up snow behind the feet: stateless, from the clock
  for (let k = 0; k < 6; k++) {
    const a = (s.tick + k * 7) % 21;
    const x = LX + 4 - a * (s.sp * 0.6), y = GROUND - 2 - Math.floor((a * (14 - a)) / 14);
    if (y > GROUND - 1) continue;
    rect(g, x, y, a < 8 ? 2 : 1, a < 8 ? 2 : 1, a < 10 ? '#ffffff' : '#d5e3f2');
  }
  if (s.slide) for (let k = 0; k < 4; k++) rect(g, LX + 16 + ((s.tick + k * 5) % 8), GROUND - 3 - ((s.tick + k * 3) % 5), 1, 1, '#ffffff');
}

function drawFx(g, s) {
  for (const f of s.fx) {
    const age = s.tick - f.t;
    if (age >= 30) continue;
    const x = f.x - s.dist;
    if (f.k === 'pop') {
      text(g, `+${f.v}`, x, f.y - 8 - (age >> 1), { color: f.v >= 50 ? PAL.gold : '#ffffff', align: 'center', shadow: PAL.ink });
    } else if (f.k === 'spark') {
      if (age < 10) for (let i = 0; i < 4; i++) rect(g, x + (i % 2 ? age : -age) * 0.7, f.y + (i < 2 ? age : -age) * 0.7, 1, 1, '#ffffff');
    } else {
      const col = f.k === 'hit' ? PAL.red : f.k === 'splash' ? PAL.water : f.k === 'smash' ? PAL.gold : '#ffffff';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.3, d = age * 1.2;
        rect(g, x + Math.cos(a) * d, f.y + Math.sin(a) * d + (f.k === 'splash' ? age * age * 0.05 - age : 0), 2, 2, i % 2 ? col : '#ffffff');
      }
    }
  }
}

function drawHud(g, s) {
  const sc = String(score(s)).padStart(6, '0');
  text(g, sc, 5, 5, { color: '#ffffff', scale: 2, shadow: PAL.ink });
  if (s.streak > 10) text(g, s.streak > 20 ? 'x3' : 'x2', 5 + textWidth(sc, 2) + 4, 5, { color: PAL.gold, scale: 2, shadow: PAL.ink });
  if (s.streak >= 3) text(g, `COMBO ${s.streak}`, 5, 18, { color: PAL.ice, shadow: PAL.ink });
  for (let i = 0; i < 3; i++) text(g, '&', W - 31 + i * 9, 5, { color: i < s.lives ? '#ff4a5e' : '#4a2a3a', scale: 2, shadow: PAL.ink });
  // the run toward the village
  const bx = 118, bw = 84, p = Math.min(1, s.tick / ROUND);
  rect(g, bx - 1, 5, bw + 2, 6, PAL.ink);
  rect(g, bx, 6, bw, 4, '#3a4a6a');
  rect(g, bx, 6, Math.round(bw * p), 4, PAL.water);
  rect(g, bx + Math.round(bw * p) - 1, 4, 3, 8, '#ffffff');
  rect(g, bx + bw + 3, 6, 6, 5, PAL.red);
  rect(g, bx + bw + 2, 4, 8, 2, '#ffffff');
  text(g, `${Math.floor(s.dist / PX_PER_M)}M`, W / 2, 14, { color: '#ffffff', align: 'center', shadow: PAL.ink });
  if (s.glide > 0) {
    text(g, 'GLIDE', W - 31, 18, { color: PAL.gold, shadow: PAL.ink });
    rect(g, W - 31, 25, Math.round(26 * s.glide / GLIDE), 2, PAL.gold);
  }
}

function draw(s, g) {
  g.imageSmoothingEnabled = false;
  const p = Math.min(1, s.tick / ROUND);
  drawBackdrop(g, s, p);
  drawGround(g, s);
  drawVillage(g, s);
  for (const o of s.obs) drawObstacle(g, s, o);
  for (const pk of s.picks) drawPick(g, s, pk);
  drawPuffs(g, s);
  drawLofiRunner(g, s);
  drawFx(g, s);
  drawHud(g, s);
  if (s.tick < 150 && (s.tick >> 4) % 2 === 0) text(g, 'DELIVER THE WATER BY SUNSET!', W / 2, 44, { color: PAL.gold, align: 'center', shadow: PAL.ink });
  if (s.arrived) {
    text(g, 'WATER DELIVERED!', W / 2, 52, { color: PAL.gold, scale: 2, align: 'center', shadow: PAL.ink });
    text(g, `+${s.bonus} BONUS`, W / 2, 70, { color: '#ffffff', align: 'center', shadow: PAL.ink });
  }
}

// ------------------------------------------------ the poster
function poster(g, w, h) {
  g.imageSmoothingEnabled = false;
  const strip = 40, tg = textWidth('DELIVER THE WATER.', 2) <= w - 16 ? 2 : 1;
  const gy = Math.min(Math.round(h * 0.76), h - strip - 18 - tg * 13);   // leave the tagline room above the strip
  const bands = ['#2a1f5c', '#3b2f7a', '#5a3f8f', '#7d4f9c', '#a85a9a', '#d8688a', '#f07f6e', '#ff9a5a', '#ffb860'];
  const bh = Math.ceil(gy / bands.length);
  bands.forEach((c, i) => rect(g, 0, i * bh, w, bh, c));
  // the striped 80s sun
  const sr = Math.round(w * 0.3), scx = Math.round(w / 2), scy = Math.round(h * 0.42);
  for (let dy = -sr; dy <= sr; dy++) {
    const k = (dy + sr) / (2 * sr);
    if (dy > 0 && (dy % 12) < 2 + dy / 14) continue;
    const hw = Math.floor(Math.sqrt(sr * sr - dy * dy));
    rect(g, scx - hw, scy + dy, hw * 2, 1, mix('#fff2a0', '#ff5a3a', k));
  }
  for (let i = 0; i < 40; i++) rect(g, Math.floor(hash(i) * w), Math.floor(hash(i + 50) * gy * 0.6), 2, 2, hash(i + 9) > 0.5 ? '#ffffff' : PAL.ice);
  // mountains, far then near
  const ridge = (base, amp, f, ph, col, capCol) => {
    for (let x = 0; x < w; x += 2) {
      const hgt = amp * (0.55 + 0.3 * Math.sin(x * f + ph) + 0.15 * Math.sin(x * f * 3.1 + ph * 2));
      const y = Math.round(base - hgt);
      rect(g, x, y, 2, gy - y, col);
      if (capCol && hgt > amp * 0.7) rect(g, x, y, 2, Math.round((hgt - amp * 0.7) * 0.6) + 1, capCol);
    }
  };
  ridge(gy - 20, h * 0.2, 0.03, 1, '#5a4f9a', '#f0e0ff');
  ridge(gy, h * 0.12, 0.05, 4, '#3d3a7a', '#d8d0f8');
  // snow and speed streaks
  rect(g, 0, gy, w, h - gy, '#eef0f4');
  rect(g, 0, gy, w, 3, '#ffffff');
  for (let i = 0; i < 10; i++) {
    const y = gy + 8 + i * 5, len = 30 + Math.floor(hash(i + 3) * w * 0.6);
    rect(g, Math.floor(hash(i + 70) * (w - len)), y, len, 1, i % 2 ? '#c9d3e0' : '#d8e2ee');
  }
  // Lofi, mid-leap over a rock, chased by motion lines
  const rs = Math.max(2, Math.round(w / 75)), ls = Math.max(3, Math.round(w / 60));
  const rx = Math.round(w * 0.56 - 8 * rs), ry = gy - 12 * rs + rs;
  blit(g, sprite(ROCK, ROCK_PAL, 'ir-rock'), rx, ry, { scale: rs });
  const lx = Math.round(w * 0.5 - 9 * ls), ly = ry - 16 * ls - Math.round(h * 0.06);
  for (let i = 0; i < 7; i++) {
    const y = ly + ls * 2 + i * ls * 2, len = Math.round(w * (0.12 + hash(i + 20) * 0.25));
    rect(g, lx - len - 4 - (i % 3) * 6, y, len, Math.max(2, ls >> 1), i % 2 ? PAL.ice : '#ffffff');
  }
  for (let i = 0; i < 6; i++) rect(g, Math.floor(hash(i + 40) * w * 0.4), Math.round(h * 0.15 + hash(i + 41) * h * 0.4), Math.round(w * 0.15), 1, '#ffd8b0');
  drawLofi(g, lx, ly, { frame: 'jump', scale: ls });
  const ds = Math.max(2, Math.round(w / 100));
  [[0.78, -0.02], [0.86, 0.02], [0.93, 0.08]].forEach(([fx0, fy]) => blit(g, sprite(DROP, DROP_PAL, 'ir-drop'), Math.round(w * fx0), ly + Math.round(h * fy) + 8, { scale: ds }));
  const flake = sprite(FLAKE, { w: '#ffffff', b: '#9fd8ff' }, 'ir-flake-poster');
  blit(g, flake, Math.round(w * 0.12), gy - 40, { scale: ds });
  blit(g, flake, Math.round(w * 0.06), Math.round(h * 0.13), { scale: ds });
  blit(g, flake, Math.round(w * 0.88), Math.round(h * 0.1), { scale: ds });
  // the title: stacked, extruded, two-tone
  text(g, 'LOFI ARCADE PRESENTS', w / 2, Math.round(h * 0.02) + 2, { color: PAL.gold, align: 'center', shadow: PAL.ink });
  const ts = Math.max(3, Math.min(Math.floor((w - 24) / 23), Math.floor(h * 0.115 / 5)));
  const t1 = Math.round(h * 0.06), t2 = t1 + ts * 6;
  const title = (str, y) => {
    for (let k = ts; k >= 1; k--) text(g, str, w / 2 + k * 0.6, y + k * 0.6, { color: k > ts / 2 ? '#2a1f5c' : '#e0563a', scale: ts, align: 'center' });
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(g, str, w / 2 + ox, y + oy, { color: PAL.ink, scale: ts, align: 'center' });
    text(g, str, w / 2, y, { color: PAL.ice, scale: ts, align: 'center' });
    g.save();
    g.beginPath();
    g.rect(0, y, w, Math.round(ts * 2.5));
    g.clip();
    text(g, str, w / 2, y, { color: '#ffffff', scale: ts, align: 'center' });
    g.restore();
  };
  title('ICE', t1);
  title('RUNNER', t2);
  // tagline on the snow, and the strip
  text(g, 'RACE THE SUNSET.', w / 2, gy + 10, { color: '#e0563a', scale: tg, align: 'center', shadow: PAL.ink });
  text(g, 'DELIVER THE WATER.', w / 2, gy + 10 + tg * 8, { color: PAL.blueDark, scale: tg, align: 'center', shadow: PAL.ink });
  rect(g, 0, h - strip - 4, w, 2, '#e0563a');
  rect(g, 0, h - strip - 2, w, 2, PAL.gold);
  rect(g, 0, h - strip, w, strip, PAL.ink);
  const ss = textWidth('HIGH SCORES ON SUI', 2) <= w - 40 ? 2 : 1;
  text(g, 'HIGH SCORES ON SUI', w / 2, h - strip / 2 - ss * 2.5, { color: PAL.gold, scale: ss, align: 'center' });
  text(g, '$', 10, h - strip / 2 - 5, { color: PAL.water, scale: 2 });
  text(g, '$', w - 16, h - strip / 2 - 5, { color: PAL.water, scale: 2 });
}

const score = (s) => Math.floor(s.dist / PX_PER_M) + s.points;

export default {
  id: 'ice-runner',
  name: 'ICE RUNNER',
  tagline: 'Race the sunset. Deliver the water.',
  color: '#e0563a',
  accent: '#3ab0ff',
  cabinet: { shape: 'wide', deck: 'buttons2' },
  controls: [{ keys: 'Z / SPACE / ↑', label: 'JUMP' }, { keys: '↓', label: 'SLIDE' }],
  maxScore: MAX_SCORE,
  maxTicks: ROUND + 60,
  create,
  step,
  over: (s) => s.done,
  score,
  draw,
  demo,
  poster,
};
