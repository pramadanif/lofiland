// LOFI LEAP: a side-scrolling platformer. Lofi runs and jumps through three
// stages (a snowy meadow, the ice caves, the summit at sunset) to reach the
// Well of Light at the end of each, collecting water drops, bonking gift
// boxes, stomping soot Grumps and dodging icicles. A gift with a red mitten
// lets him throw snowballs, the only way past the spiky ice crabs. Three
// hearts, two minutes a stage.
//
// Stages are built from short hand-made chunks (below), so they're the same
// for everyone; the seeded random only varies where the Grumps start walking.
import { W, H, BTN, PAL, text, textWidth, sprite, blit, drawLofi, rect, sky } from '../kit.js';

// the largest scale (up to max) at which a line fits in width w
const fit = (str, w, max) => { let k = max; while (k > 1 && textWidth(str, k) > w) k--; return k; };

const T = 16, ROWS = 11, Y0 = 4; // tile size, rows per stage, the stage's top on screen
const PW = 12, PH = 14; // Lofi's box
const STAGE_TICKS = 120 * 60;
const GRAV = 0.45, GRAV_HELD = 0.22, JUMP = 5.2, FALL_MAX = 6, RUN = 2.4, ACCEL = 0.3, SPRING = 8;
const SOLID = new Set(['#', '=', 'G', 'P', 'H', 'U', 'J']);

// ------------------------------------------------ chunks: 11 rows each
// # snow ground  = ice brick  - plank (land on it from above)  G gift (a drop)
// P gift (mittens)  H gift (a heart)  J spring (set into the ground)  ^ icicles  o water drop
// g Grump  f flying smog puff  k spiky ice crab  C checkpoint  W the Well
const GROUND = '#'.repeat(40);
const chunk = (w, rows) => {
  const out = [];
  for (let r = 0; r < ROWS; r++) out.push((rows[r] ?? (r >= 9 ? GROUND : '')).padEnd(w, '.').slice(0, w));
  return out;
};
const CH = {
  start: chunk(16, {}),
  drops: chunk(16, { 8: '...o.o.o.o......' }),
  meadow: chunk(18, { 6: '.......o.o.o......', 7: '......=====.......' }),
  gifts: chunk(18, { 5: '.....G.....P......', 8: '.............g....' }),
  pit: chunk(14, { 5: '.....oo.......', 6: '....o..o......', 9: '####....######', 10: '####....######' }),
  stairs: chunk(16, { 5: '..........o.....', 6: '.........###....', 7: '.......#####....', 8: '.....#######....' }),
  planks: chunk(18, { 3: '.........o........', 5: '........---.......', 7: '....---......---..', 9: '###............###', 10: '###............###' }),
  walkers: chunk(20, { 6: '..........ooo.......', 8: '.......g.....g......' }),
  check: chunk(10, { 8: '....C.....' }),
  spring: chunk(16, { 2: '.........ooo....', 5: '.........###....', 6: '.........###....', 7: '.........###....', 8: '.........###....', 9: '######J#########' }),
  gifts2: chunk(18, { 5: '......G.H.G.......', 8: '............g.g...' }),
  pyramid: chunk(18, { 4: '.........o........', 5: '.......####.......', 6: '......######......', 7: '.....########.....', 8: '....##########....' }),
  spikes: chunk(16, { 6: '......oo........', 8: '.....^^^^.......' }),
  goal: chunk(20, { 8: '..........W.........' }),
  // the caves
  low: chunk(20, { 6: '....=============...', 8: '.....o.o.o.o......k.' }),
  crabs: chunk(20, { 5: '....P...............', 8: '..........k.....k...' }),
  cavePit: chunk(18, { 6: '.....---..---......', 4: '.......o..o........', 9: '###...........#####', 10: '###...........#####' }),
  pillars: chunk(18, { 5: '.........o........', 6: '.....#.......#....', 7: '.....#..===..#....', 8: '.....#.......#..g.' }),
  // the summit
  flyers: chunk(20, { 4: '.......f......f.....', 6: '..........ooo.......', 9: '#######...##########', 10: '#######...##########' }),
  bigGap: chunk(22, { 3: '..........ooo.........', 5: '.........-----........', 7: '....---.........---...', 8: '......................', 9: '##J#..............####', 10: '####..............####' }),
  summitSpikes: chunk(20, { 4: '......f.............', 6: '......---...........', 8: '....^^^^...^^^^.....' }),
};

const STAGES = [
  { name: 'SNOWY MEADOW', sky: ['#8fd0ff', '#e4f6ff'], far: '#b9d6f0', near: '#7fb0d8', soil: '#7a5a48', cave: false,
    chunks: ['start', 'drops', 'meadow', 'gifts', 'pit', 'stairs', 'walkers', 'check', 'planks', 'spring', 'gifts2', 'pyramid', 'spikes', 'goal'] },
  { name: 'ICE CAVES', sky: ['#14223f', '#2d4a78'], far: '#24406a', near: '#31588c', soil: '#3c4f78', cave: true,
    chunks: ['start', 'crabs', 'low', 'cavePit', 'pillars', 'check', 'gifts', 'low', 'spikes', 'pit', 'crabs', 'goal'] },
  { name: 'THE SUMMIT', sky: ['#ff9a6a', '#ffe0a8'], far: '#c97a8a', near: '#8a5a8a', soil: '#6a4058', cave: false,
    chunks: ['start', 'gifts', 'flyers', 'planks', 'check', 'bigGap', 'summitSpikes', 'walkers', 'flyers', 'gifts2', 'spring', 'goal'] },
];

// a stage's map, enemies and markers, from its chunks
function build(stage) {
  const rows = Array.from({ length: ROWS }, () => '');
  for (const name of stage.chunks) CH[name].forEach((r, i) => { rows[i] += r; });
  if (stage.cave) { rows[0] = '#'.repeat(rows[0].length); rows[1] = rows[1].replace(/[^#]/g, (c, i) => (i % 7 < 3 ? '#' : c)); }
  const w = rows[0].length, map = [], foes = [], checks = [];
  let well = null;
  rows.forEach((row, r) => [...row].forEach((c, x) => {
    if (c === 'g' || c === 'f' || c === 'k') { foes.push({ kind: c, x: x * T + 2, y: r * T + 4 }); c = '.'; }
    if (c === 'C') checks.push([x, r]);
    if (c === 'W') well = [x, r];
    map.push(c);
  }));
  return { w, map, foes, checks, well };
}
const BUILT = STAGES.map(build);

// the most a perfect round can score: every drop, gift and foe, each stage cleared
// with all its time left, and three hearts at the end
const MAX = BUILT.reduce((sum, b) => {
  let n = 1000 + Math.ceil(STAGE_TICKS / 60) * 10;
  for (const c of b.map) n += c === 'o' ? 10 : c === 'G' ? 60 : c === 'P' ? 50 : c === 'H' ? 250 : 0;
  return sum + n + b.foes.length * 100;
}, 3 * 500);

// ------------------------------------------------ the round
function load(s, i) {
  const b = BUILT[i];
  s.stage = i;
  s.w = b.w;
  s.map = b.map.slice();
  s.checks = b.checks;
  s.well = b.well;
  s.foes = b.foes.map((f) => ({ ...f, vx: f.kind === 'f' ? 0 : -(0.45 + s.rnd() * 0.2), vy: 0, y0: f.y, dir: 1, dead: 0, on: false, t: Math.floor(s.rnd() * 60) }));
  s.balls = [];
  s.pops = [];
  s.spawn = [2 * T + 2, 8 * T + 2];
  s.time = STAGE_TICKS;
  s.intro = 100;
  s.clear = 0;
  reset(s);
}
function reset(s) {
  const p = s.p;
  p.x = s.spawn[0];
  p.y = s.spawn[1];
  p.vx = p.vy = 0;
  p.ground = false;
  p.coyote = p.buffer = 0;
}

const tile = (s, tx, ty) => (ty < 0 || ty >= ROWS ? '.' : tx < 0 || tx >= s.w ? '#' : s.map[ty * s.w + tx]);
const solid = (s, tx, ty) => SOLID.has(tile(s, tx, ty));

// move a box through the map one axis at a time; returns what it hit
function move(s, b, bw, bh) {
  const hit = { x: false, down: false, up: false, upTile: null, spring: false };
  b.x += b.vx;
  const top = Math.floor(b.y / T), bot = Math.floor((b.y + bh - 0.01) / T);
  if (b.vx > 0) {
    const tx = Math.floor((b.x + bw - 0.01) / T);
    for (let ty = top; ty <= bot; ty++) if (solid(s, tx, ty)) { b.x = tx * T - bw; hit.x = true; break; }
  } else if (b.vx < 0) {
    const tx = Math.floor(b.x / T);
    for (let ty = top; ty <= bot; ty++) if (solid(s, tx, ty)) { b.x = (tx + 1) * T; hit.x = true; break; }
  }
  const prevBottom = b.y + bh;
  b.y += b.vy;
  const l = Math.floor(b.x / T), r = Math.floor((b.x + bw - 0.01) / T);
  if (b.vy > 0) {
    const ty = Math.floor((b.y + bh - 0.01) / T);
    for (let tx = l; tx <= r; tx++) {
      const c = tile(s, tx, ty);
      if (SOLID.has(c) || (c === '-' && prevBottom <= ty * T + 0.01)) {
        b.y = ty * T - bh;
        hit.down = true;
        if (c === 'J') hit.spring = true;
        break;
      }
    }
  } else if (b.vy < 0) {
    const ty = Math.floor(b.y / T);
    const mid = Math.floor((b.x + bw / 2) / T);
    for (const tx of [mid, l, r]) if (solid(s, tx, ty)) { b.y = (ty + 1) * T; hit.up = true; hit.upTile = [tx, ty]; break; }
  }
  return hit;
}

const overlap = (a, aw, ah, b, bw, bh) => a.x < b.x + bw && a.x + aw > b.x && a.y < b.y + bh && a.y + ah > b.y;
const pop = (s, kind, x, y, n = 0) => s.pops.push({ kind, x, y, n, t: 0 });

function hurt(s) {
  const p = s.p;
  if (p.inv > 0 || s.clear) return;
  s.hearts--;
  p.mitts = false;
  p.inv = 110;
  p.vy = -3.5;
  p.vx = -p.face * 2;
  if (s.hearts <= 0) s.done = true;
}

function bonk(s, tx, ty) {
  const c = tile(s, tx, ty);
  if (c !== 'G' && c !== 'P' && c !== 'H') return;
  s.map[ty * s.w + tx] = 'U';
  s.score += 50;
  const x = tx * T + 8, y = ty * T;
  if (c === 'G') { s.score += 10; s.drops++; pop(s, 'drop', x, y, 10); }
  if (c === 'P') { s.p.mitts = true; pop(s, 'mitts', x, y); }
  if (c === 'H') { if (s.hearts < 3) s.hearts++; else s.score += 200; pop(s, 'heart', x, y, s.hearts < 3 ? 0 : 200); }
  pop(s, 'bump', tx, ty);
}

function stepPlayer(s, input) {
  const p = s.p;
  const dir = (input.held & BTN.RIGHT ? 1 : 0) - (input.held & BTN.LEFT ? 1 : 0);
  if (dir) { p.vx += dir * ACCEL; p.face = dir; } else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), p.ground ? 0.25 : 0.08);
  p.vx = Math.max(-RUN, Math.min(RUN, p.vx));

  const jumpKey = BTN.A | BTN.UP;
  p.buffer = input.pressed & jumpKey ? 7 : Math.max(0, p.buffer - 1);
  p.coyote = p.ground ? 6 : Math.max(0, p.coyote - 1);
  if (p.buffer && p.coyote) { p.vy = -JUMP; p.buffer = p.coyote = 0; p.jumped = true; }
  const rising = p.vy < 0 && input.held & jumpKey && p.jumped;
  p.vy = Math.min(FALL_MAX, p.vy + (rising ? GRAV_HELD : GRAV));

  // snowballs, with the mittens
  if (p.mitts && input.pressed & BTN.B && s.balls.length < 2) s.balls.push({ x: p.x + (p.face > 0 ? PW : -6), y: p.y + 3, vx: p.face * 4.2 + p.vx * 0.5, vy: -1.5, life: 80 });

  const hit = move(s, p, PW, PH);
  if (hit.x) p.vx = 0;
  p.ground = hit.down;
  if (hit.down) {
    p.vy = 0;
    p.jumped = false;
    if (hit.spring) { p.vy = -SPRING; p.ground = false; p.jumped = true; pop(s, 'boing', p.x + PW / 2, p.y + PH); }
  }
  if (hit.up) { p.vy = 0.5; bonk(s, hit.upTile[0], hit.upTile[1]); }
  p.x = Math.max(0, p.x);

  // what Lofi is touching: drops, icicles, a checkpoint, the Well
  const l = Math.floor(p.x / T), r = Math.floor((p.x + PW - 0.01) / T), t0 = Math.floor(p.y / T), b0 = Math.floor((p.y + PH - 0.01) / T);
  for (let ty = t0; ty <= b0; ty++) for (let tx = l; tx <= r; tx++) {
    const c = tile(s, tx, ty);
    if (c === 'o') { s.map[ty * s.w + tx] = '.'; s.score += 10; s.drops++; pop(s, 'drop', tx * T + 8, ty * T + 4, 10); }
    if (c === '^' && p.y + PH > ty * T + 7) hurt(s);
  }
  for (const [cx, cy] of s.checks) if (p.x >= cx * T && s.spawn[0] < cx * T) { s.spawn = [cx * T + 2, cy * T + 2]; pop(s, 'check', cx * T + 8, cy * T); }
  if (s.well && p.x + PW > s.well[0] * T + 4 && p.x < s.well[0] * T + 28 && p.y + PH > (s.well[1] - 1) * T) {
    const secs = Math.ceil(s.time / 60);
    s.clear = 160;
    s.bonus = 1000 + secs * 10;
    s.score += s.bonus;
    p.vx = 0;
  }
  // a fall into a pit costs a heart and puts Lofi back at the last checkpoint
  if (p.y > ROWS * T + 24) {
    p.inv = 0;
    hurt(s);
    reset(s);
    p.inv = 90;
  }
  if (p.inv > 0) p.inv--;
}

function stepFoes(s) {
  const p = s.p;
  for (const f of s.foes) {
    if (f.dead) { f.dead++; continue; }
    if (!f.on) { if (f.x - p.x < 250) f.on = true; else continue; }
    f.t++;
    if (f.kind === 'f') {
      // a smog puff bobs up and down, drifting along a short patrol
      f.vy = f.dir * 0.6;
      if (f.y < f.y0 - 40) f.dir = 1;
      if (f.y > f.y0 + 6) f.dir = -1;
      f.y += f.vy;
      f.x += (Math.floor(f.t / 90) % 2 ? 0.3 : -0.3);
    } else {
      f.vy = Math.min(FALL_MAX, f.vy + GRAV);
      const hit = move(s, f, 12, 10);
      if (hit.x) f.vx = -f.vx;
      if (hit.down) f.vy = 0;
      if (f.y > ROWS * T + 40) f.dead = 99;
    }
    if (s.clear) continue;
    if (overlap(p, PW, PH, f, 12, 10)) {
      const stomp = p.vy > 0 && p.y + PH - f.y < 9 && f.kind !== 'k';
      if (stomp) {
        f.dead = 1;
        s.score += 100;
        pop(s, 'pts', f.x + 6, f.y, 100);
        p.vy = -4.2;
        p.jumped = true;
      } else hurt(s);
    }
  }
  for (const b of s.balls) {
    b.vy = Math.min(5, b.vy + 0.25);
    const hit = move(s, b, 5, 5);
    if (hit.down) b.vy = -2.6;
    if (hit.x) b.life = 0;
    b.life--;
    for (const f of s.foes) if (!f.dead && f.on && overlap(b, 5, 5, f, 12, 10)) { f.dead = 1; b.life = 0; s.score += 100; pop(s, 'pts', f.x + 6, f.y, 100); }
  }
  s.balls = s.balls.filter((b) => b.life > 0);
}

export default {
  id: 'lofi-leap',
  name: 'LOFI LEAP',
  tagline: 'Run, jump, bring the light home.',
  color: '#d8283a',
  accent: '#ffd25a',
  cabinet: { shape: 'upright', deck: 'stick2' },
  controls: [{ keys: '← →', label: 'RUN' }, { keys: 'Z / SPACE', label: 'JUMP' }, { keys: 'X', label: 'SNOWBALL' }],
  maxScore: MAX,
  maxTicks: STAGES.length * (STAGE_TICKS + 300) + 600,

  create(random) {
    const s = { rnd: random, score: 0, drops: 0, hearts: 3, done: false, won: false, tick: 0, bonus: 0,
      p: { x: 0, y: 0, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, buffer: 0, jumped: false, inv: 0, mitts: false } };
    load(s, 0);
    return s;
  },

  step(s, input) {
    if (s.done) return;
    s.tick++;
    for (const q of s.pops) q.t++;
    s.pops = s.pops.filter((q) => q.t < 50);
    if (s.intro > 0) s.intro--;
    if (s.clear) {
      // the Well glows, then the next stage (or the end)
      if (--s.clear === 0) {
        if (s.stage + 1 < STAGES.length) load(s, s.stage + 1);
        else { s.score += s.hearts * 500; s.won = true; s.done = true; }
      }
      return;
    }
    stepPlayer(s, input);
    stepFoes(s);
    if (--s.time <= 0) s.done = true;
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // attract mode: run right, jump at walls, gaps, foes and icicles
  demo(s) {
    const p = s.p;
    if (s.clear) return 0;
    const fx = Math.floor((p.x + PW + 10) / T), feet = Math.floor((p.y + PH + 2) / T), body = Math.floor((p.y + 4) / T);
    const wall = solid(s, fx, body) || solid(s, fx, feet - 1);
    const gap = !solid(s, fx, feet) && tile(s, fx, feet) !== '-' && !solid(s, fx + 1, feet);
    const spike = tile(s, fx, feet - 1) === '^' || tile(s, fx + 1, feet - 1) === '^';
    const foe = s.foes.some((f) => !f.dead && f.on && f.x > p.x && f.x - p.x < 34 && Math.abs(f.y - p.y) < 20);
    let m = BTN.RIGHT;
    if ((wall || gap || spike || foe) && p.ground && s.tick % 2) m |= BTN.A; // let go between jumps, so each is a fresh press
    if (p.vy < 0 && p.jumped) m |= BTN.A;
    if (p.mitts && foe && s.tick % 20 === 0) m |= BTN.B;
    return m;
  },

  draw(s, g, t) {
    const st = STAGES[s.stage], p = s.p;
    const cam = Math.max(0, Math.min(s.w * T - W, Math.round(p.x - 130)));
    // the sky, far mountains and near hills, each scrolling slower than the stage
    sky(g, st.sky[0], st.sky[1]);
    if (st.cave) {
      for (let i = 0; i < 14; i++) { const x = ((i * 97 - cam * 0.3) % 420 + 420) % 420 - 50; rect(g, x, 40 + (i * 37) % 70, 2, 2, '#9fe0ff'); }
    } else {
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) { const x = ((i * 140 - cam * 0.1 - t * 4) % 520 + 520) % 520 - 80; g.fillRect(Math.round(x), 22 + (i * 23) % 40, 34, 6); g.fillRect(Math.round(x) + 8, 18 + (i * 23) % 40, 18, 4); }
    }
    for (const [k, color, base, amp] of [[0.2, st.far, 112, 34], [0.45, st.near, 140, 22]]) {
      g.fillStyle = color;
      for (let x = 0; x < W; x += 4) {
        const wx = x + cam * k;
        const h = amp * (0.55 + 0.3 * Math.sin(wx * 0.013) + 0.15 * Math.sin(wx * 0.041 + 1));
        g.fillRect(x, Math.round(base - h), 4, H);
        if (!st.cave && k < 0.3) { g.fillStyle = '#f4f8ff'; g.fillRect(x, Math.round(base - h), 4, 3); g.fillStyle = color; }
      }
    }

    // the stage's tiles
    const c0 = Math.floor(cam / T), c1 = Math.min(s.w - 1, c0 + Math.ceil(W / T) + 1);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = c0; tx <= c1; tx++) {
      const c = s.map[ty * s.w + tx], x = tx * T - cam, y = Y0 + ty * T;
      if (c === '#') {
        const cap = !solid(s, tx, ty - 1);
        rect(g, x, y, T, T, st.soil);
        rect(g, x + 3, y + 6, 2, 2, 'rgba(0,0,0,0.18)');
        rect(g, x + 10, y + 11, 2, 2, 'rgba(0,0,0,0.18)');
        if (cap) { rect(g, x, y, T, 6, PAL.snow); rect(g, x, y + 6, T, 2, PAL.snowShade); rect(g, x + (tx % 2) * 8, y + 8, 4, 2, PAL.snowShade); }
      } else if (c === '=') {
        rect(g, x, y, T, T, '#8fd8f5'); rect(g, x, y, T, 2, '#e6fbff'); rect(g, x, y + 14, T, 2, '#4f9fd0');
        rect(g, x + 3, y + 4, 2, 6, '#e6fbff'); rect(g, x + 15, y, 1, T, '#4f9fd0');
      } else if (c === 'G' || c === 'P' || c === 'H') {
        const bob = Math.round(Math.sin(t * 4 + tx) * 0.6);
        const body = c === 'P' ? '#2aa860' : c === 'H' ? '#ff7ab8' : PAL.red;
        rect(g, x + 1, y + 2 + bob, 14, 13, body); rect(g, x + 1, y + 2 + bob, 14, 2, 'rgba(255,255,255,0.35)');
        rect(g, x + 7, y + 2 + bob, 2, 13, PAL.gold); rect(g, x + 1, y + 7 + bob, 14, 2, PAL.gold);
        rect(g, x + 4, y + bob, 3, 3, PAL.gold); rect(g, x + 9, y + bob, 3, 3, PAL.gold);
        if (Math.floor(t * 3 + tx) % 4 === 0) rect(g, x + 12, y + 4 + bob, 1, 1, '#ffffff');
      } else if (c === 'U') {
        rect(g, x + 1, y + 2, 14, 13, '#8a93a8'); rect(g, x + 7, y + 2, 2, 13, '#b0b8c8'); rect(g, x + 1, y + 7, 14, 2, '#b0b8c8');
      } else if (c === '-') {
        rect(g, x, y, T, 4, '#a8703a'); rect(g, x, y, T, 1, PAL.snow); rect(g, x + 2, y + 4, 2, 3, '#7a4a22'); rect(g, x + 12, y + 4, 2, 3, '#7a4a22');
      } else if (c === 'J') {
        // a spring set into the ground: step on it to bounce
        rect(g, x, y, T, T, st.soil); rect(g, x + 3, y + 4, 10, 12, '#4a3a30');
        for (let k = 0; k < 3; k++) rect(g, x + 4, y + 6 + k * 4, 8, 2, '#c9d3e0');
        rect(g, x + 1, y, 14, 4, PAL.red); rect(g, x + 3, y, 2, 4, '#fff'); rect(g, x + 9, y, 2, 4, '#fff'); rect(g, x + 1, y, 14, 1, PAL.snow);
      } else if (c === '^') {
        g.fillStyle = '#cfeaff';
        for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 4, y + T); g.lineTo(x + k * 4 + 2, y + 6); g.lineTo(x + k * 4 + 4, y + T); g.fill(); }
      } else if (c === 'o') {
        drop(g, x + 4, y + 3 + Math.round(Math.sin(t * 5 + tx) * 1.5));
      } else if (c === 'C') {
        const lit = s.spawn[0] >= tx * T;
        rect(g, x + 7, y - 14, 2, 30, lit ? PAL.gold : '#ffffff');
        for (let k = 0; k < 6; k++) rect(g, x + 7, y - 14 + k * 5, 2, 2, lit ? '#ff9a3a' : PAL.red);
        rect(g, x + 4, y - 16, 6, 3, lit ? PAL.gold : '#ffffff');
      } else if (c === 'W') well(g, x, y, s.clear ? 1 : 0.4 + Math.sin(t * 3) * 0.2);
    }

    // foes, snowballs, Lofi
    for (const f of s.foes) {
      const x = Math.round(f.x - cam), y = Math.round(f.y + Y0);
      if (x < -20 || x > W + 20) continue;
      if (f.dead) { if (f.dead < 20) g.drawImage(foeSprite(f.kind, 0), x, y + 5, 12, 5); continue; }
      const fr = Math.floor(f.t / 12) % 2;
      blit(g, foeSprite(f.kind, fr), x, y, { flip: f.vx > 0 });
      if (f.kind === 'f') { rect(g, x - 3, y + 3 + fr * 2, 3, 2, '#ffffff'); rect(g, x + 12, y + 3 + fr * 2, 3, 2, '#ffffff'); }
    }
    for (const b of s.balls) { rect(g, b.x - cam, b.y + Y0, 5, 5, '#ffffff'); rect(g, b.x - cam + 3, b.y + Y0 + 3, 2, 2, PAL.snowShade); }
    if (!(p.inv > 0 && Math.floor(p.inv / 4) % 2) || s.done) {
      const frame = s.done && !s.won ? 'hurt' : s.clear ? 'jump' : !p.ground ? 'jump' : Math.abs(p.vx) > 0.3 ? (Math.floor(s.tick / 7) % 2 ? 'run1' : 'run2') : 'idle';
      const lx = p.x - cam - 2, ly = p.y + Y0 - 2 - (s.clear ? Math.abs(Math.sin(t * 8)) * 6 : 0);
      drawLofi(g, lx, ly, { frame, flip: p.face < 0 });
      if (p.mitts) { rect(g, lx + 3, ly + 10, 10, 2, PAL.red); rect(g, lx + (p.face < 0 ? 12 : 1), ly + 11, 3, 3, PAL.red); }
    }

    // popups
    for (const q of s.pops) {
      if (q.kind === 'bump') continue;
      const x = q.x - cam, y = q.y + Y0 - q.t * 0.6;
      if (q.kind === 'drop') { if (q.t < 16) drop(g, x - 4, y - 10); if (q.n) text(g, `+${q.n}`, x, y - 4, { align: 'center', color: '#ffffff', shadow: PAL.ink }); }
      if (q.kind === 'pts' || (q.kind === 'heart' && q.n)) text(g, `+${q.n}`, x, y - 4, { align: 'center', color: PAL.gold, shadow: PAL.ink });
      if (q.kind === 'heart' && !q.n) text(g, '&', x, y - 6, { align: 'center', color: PAL.pink, scale: 2, shadow: PAL.ink });
      if (q.kind === 'mitts') text(g, 'MITTENS! X: SNOWBALL', x, y - 8, { align: 'center', color: '#ffffff', shadow: PAL.ink });
      if (q.kind === 'check' && q.t < 40) text(g, 'CHECKPOINT', x, y - 16, { align: 'center', color: PAL.gold, shadow: PAL.ink });
      if (q.kind === 'boing' && q.t < 14) text(g, 'BOING', x, y - 6, { align: 'center', color: '#ffffff', shadow: PAL.red });
    }

    // the HUD
    rect(g, 0, 0, W, 11, 'rgba(13,22,48,0.72)');
    text(g, `SCORE ${String(s.score).padStart(6, '0')}`, 4, 3, { color: '#ffffff' });
    text(g, `$${s.drops}`, 92, 3, { color: '#8fd8ff' });
    for (let i = 0; i < 3; i++) text(g, '&', 122 + i * 6, 3, { color: i < s.hearts ? PAL.pink : '#4a5470' });
    text(g, `${s.stage + 1}-${STAGES.length} ${st.name}`, 214, 3, { color: PAL.gold, align: 'center' });
    const secs = Math.ceil(s.time / 60);
    text(g, `TIME ${secs}`, W - 4, 3, { color: secs <= 20 && Math.floor(t * 4) % 2 ? PAL.red : '#ffffff', align: 'right' });

    if (s.intro > 0 && !s.clear) {
      const a = Math.min(1, s.intro / 20);
      g.globalAlpha = a;
      rect(g, 0, 62, W, 40, 'rgba(13,22,48,0.75)');
      text(g, `STAGE ${s.stage + 1}`, W / 2, 68, { align: 'center', scale: 2, color: PAL.gold });
      text(g, st.name, W / 2, 86, { align: 'center', scale: 2, color: '#ffffff' });
      g.globalAlpha = 1;
    }
    if (s.clear) {
      rect(g, 0, 56, W, 50, 'rgba(13,22,48,0.78)');
      text(g, 'THE WELL GLOWS!', W / 2, 62, { align: 'center', scale: 2, color: '#8fd8ff', shadow: PAL.ink });
      text(g, `+${s.bonus}`, W / 2, 82, { align: 'center', scale: 2, color: PAL.gold });
      text(g, 'CLEAR 1000 + TIME BONUS', W / 2, 98, { align: 'center', color: '#cfe3ff' });
    }
  },

  poster(g, w, h) {
    // a sunrise over the meadow, Lofi mid-leap over a Grump, the Well glowing behind
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a1a6a');
    gr.addColorStop(0.45, '#ff7a6a');
    gr.addColorStop(0.75, '#ffd25a');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,0.9)';
    g.beginPath();
    g.arc(w * 0.5, h * 0.62, w * 0.28, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + (i % 3) * 0.1})`; g.fillRect((i * 53) % w, (i * 37) % (h * 0.4), 2, 2); }
    g.fillStyle = '#7a4fa0';
    for (let x = 0; x < w; x += 4) g.fillRect(x, h * 0.68 - (30 + 22 * Math.sin(x * 0.03)), 4, h);
    g.fillStyle = PAL.snow;
    g.fillRect(0, h * 0.8, w, h * 0.2);
    g.fillStyle = PAL.snowShade;
    g.fillRect(0, h * 0.8, w, 4);
    const u = Math.max(2, Math.floor(w / 75));
    well(g, w * 0.7, h * 0.8 - 16 * u, 1, u);
    blit(g, foeSprite('g', 0), w * 0.22, h * 0.8 - 10 * u, { scale: u });
    drawLofi(g, w * 0.28, h * 0.42, { frame: 'jump', scale: u + 2 });
    g.fillStyle = 'rgba(255,255,255,0.7)';
    for (let k = 0; k < 4; k++) g.fillRect(w * 0.1, h * 0.46 + k * 12 * u / 3, w * 0.15 - k * 6, u);
    for (let k = 0; k < 5; k++) drop(g, w * (0.55 + k * 0.07), h * (0.36 - Math.sin(k * 0.8) * 0.05), u > 3 ? 2 : 1);
    // title and frame
    const ts = Math.max(3, Math.floor(w / 46));
    text(g, 'LOFI', w / 2, h * 0.07, { align: 'center', scale: ts + 1, color: PAL.gold, shadow: '#7a1020' });
    text(g, 'LEAP', w / 2, h * 0.07 + 7 * (ts + 1), { align: 'center', scale: ts + 1, color: '#ffffff', shadow: PAL.red });
    const tag = 'RUN, JUMP, BRING THE LIGHT HOME';
    text(g, tag, w / 2, h * 0.29, { align: 'center', scale: fit(tag, w - 24, 3), color: '#ffffff', shadow: PAL.ink });
    g.fillStyle = PAL.ink;
    g.fillRect(0, h - 26, w, 26);
    const strip = '3 STAGES * HIGH SCORES ON SUI';
    text(g, strip, w / 2, h - 18, { align: 'center', scale: fit(strip, w - 16, 2), color: PAL.gold });
    g.strokeStyle = PAL.gold;
    g.lineWidth = 6;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.strokeStyle = PAL.red;
    g.lineWidth = 2;
    g.strokeRect(9, 9, w - 18, h - 18);
  },
};

// ------------------------------------------------ art
const FOES = {
  g: [['...oooooo...', '.oossssssoo.', 'osssssssssso', 'osoossssooso', 'ossWkssWksso', 'osssssssssso', 'ossoooooosso', 'osssssssssso', '.osssssssso.', '..oo....oo..'],
    ['...oooooo...', '.oossssssoo.', 'osssssssssso', 'osoossssooso', 'ossWkssWksso', 'osssssssssso', 'ossoooooosso', 'osssssssssso', '.osssssssso.', '.oo......oo.']],
  k: [['..c..cc..c..', '.cic.cc.cic.', '.cciiiiiicc.', 'ciiiiiiiiiic', 'ciWkiiiiWkic', 'ciiiiiiiiiic', '.ciiiiiiiic.', '.c.c.cc.c.c.', 'c.c......c.c', '............'],
    ['..c..cc..c..', '.cic.cc.cic.', '.cciiiiiicc.', 'ciiiiiiiiiic', 'ciWkiiiiWkic', 'ciiiiiiiiiic', '.ciiiiiiiic.', '..c.c..c.c..', '.c..c..c..c.', '............']],
  f: [['...oooooo...', '.oossssssoo.', 'osssssssssso', 'osoossssooso', 'ossWkssWksso', 'osssssssssso', '.osssooosso.', '..oossssoo..', '....oooo....', '............']],
};
FOES.f.push(FOES.f[0]);
const FOE_PAL = { g: { o: PAL.ink, s: '#6a6470', W: '#ffffff', k: '#141418' }, k: { c: '#2e5f9e', i: '#a8e6ff', W: '#ffffff', k: '#141418' }, f: { o: '#4a4452', s: '#9a94a4', W: '#ffffff', k: '#141418' } };
const foeSprite = (kind, fr) => sprite(FOES[kind][fr], FOE_PAL[kind], `leap-${kind}-${fr}`);

const DROP = ['...oo...', '..obbo..', '..obbo..', '.obbbbo.', '.obWbbo.', 'obWbbbbo', 'obbbbbbo', 'obbbbbbo', '.obbbbo.', '..oooo..'];
function drop(g, x, y, scale = 1) { blit(g, sprite(DROP, { o: '#1d5fa8', b: '#3ab0ff', W: '#ffffff' }, 'leap-drop'), x, y, { scale }); }

// the Well of Light: two tiles wide, standing on the tile below its marker
function well(g, x, y, glow, u = 1) {
  const R = (a, b, c, d, col) => rect(g, x + a * u, y + b * u - 16 * u, c * u, d * u, col);
  g.globalAlpha = Math.max(0, Math.min(1, glow)) * 0.5;
  g.fillStyle = '#8fd8ff';
  g.beginPath();
  g.arc(x + 16 * u, y + 8 * u - 16 * u, 22 * u, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  R(2, 18, 28, 14, '#8a93a8'); R(2, 18, 28, 3, '#b0b8c8');
  for (let k = 0; k < 4; k++) R(4 + k * 7, 24, 5, 3, '#6a7388');
  R(5, 15, 22, 4, '#3ab0ff'); R(8, 15, 6, 1, '#e6fbff');
  R(3, 2, 2, 16, '#7a4a22'); R(27, 2, 2, 16, '#7a4a22');
  R(0, 0, 32, 4, PAL.red); R(0, 0, 32, 1, PAL.snow);
  R(14, 4, 4, 6, '#ffd25a');
}
