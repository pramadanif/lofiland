// SNOWBALL STORM: a fixed-screen shooter for the Lofi Arcade. Smog clouds are
// rolling over the Den, greying its snow and dirtying its water, and Lofi
// clears the sky from the icy ledge with snowballs (the Lofi Foundation's
// clean-water cause, in miniature).
//
// LEFT/RIGHT walk, A throws a snowball straight up (3 in the air at most).
// Clouds fly in to a formation that sways and creeps down; some peel off in
// swooping loops, and sooty ones dive straight at Lofi. A dirty drip, a diving
// soot or any cloud reaching the ledge costs one of 3 lives. Popped clouds
// sometimes let a clean water drop fall: five of them fill the CLEAN meter for
// 8 s of triple snowballs. The round ends with the last life, or at 3:00 when
// the storm passes and every life left is worth a bonus.
//
// step() is plain arithmetic on the seeded random, so the score server's
// replay lands on the same score; the curves come from steering toward
// waypoints, not from trig.
import { W, H, BTN, PAL, text, textWidth, sprite, blit, drawLofi, rect, sky } from '../kit.js';

const LEDGE = 160;            // top of the ice; Lofi stands on it
const LOFI_Y = LEDGE - 16;
const ROUND = 60 * 60 * 3;    // the storm passes after 3 minutes, whatever happens
const OUTRO = 120;            // steps the scene holds once the storm has passed
const DEATH = 60;             // ...or once the last life is gone
const INTER = 90;             // the "WAVE n" pause before each wave
const STAGGER = 4;            // steps between clouds entering
const LIVES = 3, INV = 90;    // 1.5 s of blinking after a hit
const SPEED = 2;              // Lofi's walk, px per step
const BALL_V = 5, COOLDOWN = 10;
const SPREAD = 8 * 60, CLEAN_MAX = 5;
const CELL_W = 26, CELL_H = 18, FORM_Y = 18;
const DROP_PTS = 100, LIFE_PTS = 1000;

// size, hit points and points (doubled while swooping or diving)
const KINDS = {
  puff: { w: 12, h: 10, hp: 1, pts: 50 },
  soot: { w: 14, h: 12, hp: 1, pts: 80 },
  big: { w: 20, h: 14, hp: 3, pts: 150 },
};

const waveBonus = (n) => 100 * Math.min(n, 15);

// a wave's formation: wider and deeper as the waves go, tough clouds on top
function formation(n) {
  const cols = Math.min(8, 4 + n), rows = Math.min(4, 2 + Math.floor((n - 1) / 2));
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let kind = 'puff';
      if (r === 0 && (n === 1 ? c === 2 : c % 2 === 1)) kind = 'big';
      else if (r === 1 && n >= 2 && c % 3 === 1) kind = 'soot';
      else if (r === 2 && n >= 6 && c % 3 === 2) kind = 'soot';
      cells.push({ kind, col: c, row: r });
    }
  }
  return { cols, cells };
}

// The ceiling for a perfect round, from the rules above: every cloud popped at
// its doubled value, each one dropping a water drop that gets caught, every
// wave's clear bonus, and all 3 lives when the storm passes. Waves can't come
// faster than their INTER pause plus their entry stagger (wave n's last cloud
// enters (count-1)*STAGGER steps after it starts, and can't be hit before),
// so summing every wave that can start before 3:00 bounds what a round sees.
function scoreBound() {
  let t = INTER, total = LIVES * LIFE_PTS;
  for (let n = 1; t < ROUND; n++) {
    const { cells } = formation(n);
    for (const c of cells) total += KINDS[c.kind].pts * 2 + DROP_PTS;
    total += waveBonus(n);
    t += (cells.length - 1) * STAGGER + 1 + INTER;
  }
  return total;
}

// ------------------------------------------------ step helpers
const overlap = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
const hitsLofi = (s, x, y, w, h) => overlap(x, y, w, h, s.px + 4, LOFI_Y + 3, 8, 13);
const clampX = (x) => Math.max(14, Math.min(W - 14, x));

// a second little generator just for sparks, so effects never shift the game's random
function prand(s) {
  s.pr = (Math.imul(s.pr, 1664525) + 1013904223) >>> 0;
  return s.pr / 4294967296;
}

function burst(s, x, y, n, colors, sp) {
  for (let i = 0; i < n && s.parts.length < 180; i++) {
    s.parts.push({
      x, y, vx: (prand(s) - 0.5) * 2 * sp, vy: (prand(s) - 0.7) * 2 * sp,
      life: 14 + Math.floor(prand(s) * 16), c: colors[Math.floor(prand(s) * colors.length)],
    });
  }
}

function popText(s, x, y, txt) {
  if (s.pops.length < 12) s.pops.push({ x: Math.round(x), y: Math.round(y), txt, t: 40 });
}

function hurt(s) {
  if (s.inv > 0 || s.end) return;
  s.lives--;
  s.inv = INV;
  s.hurt = 30;
  s.shake = 16;
  burst(s, s.px + 8, LOFI_Y + 6, 14, ['#ffffff', '#86c0e6', '#7a5230'], 1.6);
  if (s.lives <= 0) s.end = s.t + DEATH;
}

// a cloud that sinks to the ice smears it and leaves; it costs a life unless Lofi is blinking
function reachLedge(s, c) {
  c.dead = true;
  burst(s, c.x + c.w / 2, LEDGE - 2, 12, ['#6e655d', '#8e8174', '#3e342c'], 1.4);
  hurt(s);
}

function hitCloud(s, c) {
  c.hp--;
  c.flash = 6;
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  if (c.hp > 0) { burst(s, cx, c.y + c.h, 4, ['#ffffff', '#c9d3e0'], 1); return; }
  c.dead = true;
  const pts = KINDS[c.kind].pts * (c.st === 'swoop' || c.st === 'dive' ? 2 : 1);
  s.score += pts;
  s.kills++;
  popText(s, cx, cy - 4, '+' + pts);
  burst(s, cx, cy, c.kind === 'big' ? 22 : 14, ['#ffffff', '#eef0f4', '#b3a596', '#8e8174', '#cfeaff'], c.kind === 'big' ? 1.8 : 1.4);
  if (s.rnd() < (c.kind === 'big' ? 0.5 : 0.16)) s.drops.push({ x: cx, y: cy });
}

// steer toward a moving target and settle onto it exactly; true once there
function homeIn(c, tx, ty, sp) {
  const dx = tx - c.x, dy = ty - c.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d <= sp || ++c.wt > 600) { c.x = tx; c.y = ty; c.vx = 0; c.vy = 0; return true; }
  if (d < sp * 8) { c.vx = dx / d * sp; c.vy = dy / d * sp; } else {
    c.vx += (dx / d * sp - c.vx) * 0.08;
    c.vy += (dy / d * sp - c.vy) * 0.08;
  }
  c.x += c.vx;
  c.y += c.vy;
  return false;
}

// the swoop: velocity eases toward each waypoint in turn, which bends the path into a loop
function followPath(c, sp) {
  const p = c.path[c.wi];
  const dx = p[0] - c.w / 2 - c.x, dy = p[1] - c.h / 2 - c.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 10 || ++c.wt > 150) { c.wi++; c.wt = 0; return c.wi >= c.path.length; }
  c.vx += (dx / d * sp - c.vx) * 0.1;
  c.vy += (dy / d * sp - c.vy) * 0.1;
  c.x += c.vx;
  c.y += c.vy;
  return false;
}

function startSwoop(s, c) {
  c.wt = 0;
  if (c.kind === 'soot') { c.st = 'dive'; c.vx = 0; c.vy = 0; return; }
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  const side = cx < W / 2 ? 1 : -1, low = Math.min(118, cy + 90);
  c.st = 'swoop';
  c.wi = 0;
  c.path = [
    [clampX(cx + side * 36), cy + 26],
    [clampX(cx + side * 84), Math.floor((cy + low) / 2) + 8],
    [clampX(s.px + 8 + side * 10), low],
    [clampX(cx - side * 24), cy + 36],
  ];
}

function dropDrip(s, c, n) {
  if (s.drips.length >= Math.min(8, 3 + n)) return;
  s.drips.push({ x: Math.round(c.x + c.w / 2), y: c.y + c.h, vy: Math.min(2.6, 1.4 + 0.1 * n) });
}

function spawnWave(s) {
  const { cols, cells } = formation(s.wave);
  s.cols = cols;
  s.fx = Math.floor((W - cols * CELL_W) / 2);
  s.fy = FORM_Y;
  s.fdir = s.wave % 2 ? 1 : -1;
  s.driftT = 0;
  s.swoopT = 150;
  s.dripT = 70;
  s.clouds = cells.map((cell, i) => {
    const K = KINDS[cell.kind];
    const hx = s.fx + cell.col * CELL_W + (CELL_W - K.w) / 2;
    return {
      kind: cell.kind, w: K.w, h: K.h, hp: K.hp, col: cell.col, row: cell.row,
      x: hx + (cell.col * 2 < cols ? -56 : 56), y: -K.h - 2, vx: 0, vy: 2,
      st: 'wait', delay: i * STAGGER, wt: 0, wi: 0, path: null, flash: 0, dead: false,
    };
  });
}

function stormPasses(s) {
  const bonus = s.lives * LIFE_PTS;
  s.score += bonus;
  s.passed = true;
  s.end = s.t + OUTRO;
  s.banner = { text: 'THE STORM PASSES', sub: bonus ? `${'&'.repeat(s.lives)} BONUS +${bonus}` : 'THE SKY IS CLEAR', t: OUTRO };
}

function tickFx(s) {
  for (const p of s.parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life--; }
  s.parts = s.parts.filter((p) => p.life > 0);
  for (const p of s.pops) p.t--;
  s.pops = s.pops.filter((p) => p.t > 0);
  if (s.banner && --s.banner.t <= 0) s.banner = null;
  if (s.shake > 0) s.shake--;
}

// ------------------------------------------------ sprites (built lazily in draw)
const PUFF = [
  '...oo..ooo..', '..oLLooLLLo.', '.oLLggggLLLo', 'oLgkggggkggo', 'oggkkggkkggo',
  'ogggggggggdo', 'oggggkkggddo', 'odggkggkgddo', '.oddddddddo.', '..oooooooo..',
];
const SOOT = [
  '....ooo..oo...', '...oLLLooLLo..', '..oLLLLLLLLLo.', '.oLggggggggLLo', 'oLgkkggggkkgLo', 'ogggkkggkkgggo',
  'ogggeeggeegggo', 'oggggggggggddo', 'odgggkkkkggddo', 'oddgkggggkgddo', '.oddddddddddo.', '..oooooooooo..',
];
const BIG = [
  '.....ooo....ooo.....', '...ooLLLoooLLLLo....', '..oLLLLLLLLLLLLLLo..', '.oLLLggggggggggLLLo.',
  'oLLggggggggggggggLLo', 'oLgggkkggggggkkgggLo', 'oggggkkkggggkkkggggo', 'ogggggkkggggkkgggggo',
  'oggggggggggggggggddo', 'ogggggggkkkkgggggddo', 'odgggggkggggkggggddo', 'oddggggggggggggdddo.',
  '.oddddddddddddddddo.', '..oooooooooooooooo..',
];
const SHAPES = { puff: PUFF, soot: SOOT, big: BIG };
const SMOG_PAL = { o: '#3e342c', L: '#b3a596', g: '#8e8174', d: '#665a50', k: '#2a201a' };
const ANGRY_PAL = { ...SMOG_PAL, g: '#8a6f62', k: '#a8322a' };
const SOOT_PAL = { o: '#17141a', L: '#5d5560', g: '#423b46', d: '#2a252e', k: '#120f14', e: '#ff7a3a' };
const FLASH_PAL = { o: '#ffffff', L: '#ffffff', g: '#ffffff', d: '#dfe6ef', k: '#c9d3e0', e: '#c9d3e0' };
const PINE = [
  '....s....', '...sPs...', '..sPPPs..', '...pPp...', '..sPPPs..', '.sPPpPPs.', '..pPPPp..',
  '.sPPPPPs.', 'sPPpPpPPs', '.pPPPPPp.', 'sppPpPpps', 'ppppppppp', '....t....', '....t....',
];
const PINE_PAL = { p: '#1f6b4a', P: '#2f8a5e', s: '#eef0f4', t: '#6b4a32' };
const DRIP = ['.d.', '.d.', 'ddd', 'dDd', '.d.'];
const DRIP_PAL = { d: '#6b4423', D: '#a87a4c' };
const DROP = ['..w..', '..w..', '.wWw.', 'wWlWw', 'wWWWw', 'wwWww', '.www.'];
const DROP_PAL = { w: '#1f7fd0', W: '#3ab0ff', l: '#e8f8ff' };

const cloudImg = (kind, pal) => sprite(SHAPES[kind], pal, 'ss-' + kind);

// the far mountains, near hills and pines never move, so they're painted once
let bgCache = null;
function background() {
  if (bgCache) return bgCache;
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  sky(g, '#8fcfff', '#fde6d4');
  for (let dy = -14; dy <= 14; dy++) {
    const hw = Math.round(Math.sqrt(196 - dy * dy));
    rect(g, 262 - hw, 36 + dy, hw * 2, 1, Math.abs(dy) > 10 || hw > 11 ? '#fff0c8' : '#fff8e4');
  }
  for (let x = 0; x < W; x++) {
    const top = Math.round(96 - 22 * Math.abs(Math.sin(x * 0.018 + 0.5)) - 10 * Math.abs(Math.sin(x * 0.047)));
    rect(g, x, top, 1, LEDGE - top, '#a9c1e0');
    if (top < 86) rect(g, x, top, 1, Math.round((86 - top) * 0.6) + 2, '#f2f7ff');
  }
  const hill = (x) => Math.round(134 - 8 * Math.sin(x * 0.03 + 2) - 4 * Math.sin(x * 0.071));
  for (let x = 0; x < W; x++) {
    const top = hill(x);
    rect(g, x, top, 1, LEDGE - top, '#e6eff9');
    rect(g, x, top, 1, 1, '#ffffff');
  }
  for (const px of [6, 20, 48, 66, 108, 150, 198, 236, 258, 296, 310]) blit(g, sprite(PINE, PINE_PAL, 'ss-pine'), px, hill(px + 4) - 10);
  // the ice ledge: a lip of snow over blocks of blue ice
  rect(g, 0, LEDGE, W, H - LEDGE, '#bfe2f6');
  rect(g, 0, LEDGE + 2, W, 1, '#9fcbe6');
  for (let row = 0; row < 3; row++) {
    const y = LEDGE + 7 + row * 6;
    rect(g, 0, y, W, 1, '#a7d3ee');
    for (let x = (row % 2) * 16; x < W; x += 32) rect(g, x, y + 1, 1, 5, '#a7d3ee');
  }
  rect(g, 0, LEDGE, W, 2, '#f6fbff');
  for (let x = 4; x < W; x += 37) rect(g, x, LEDGE - 1, 10, 1, '#f6fbff');
  bgCache = c;
  return c;
}

// ------------------------------------------------ the game
const game = {
  id: 'snowball-storm',
  name: 'SNOWBALL STORM',
  tagline: 'Clear the smog. Save the snow.',
  color: '#2c5ea8',
  accent: '#ffd25a',
  cabinet: { shape: 'tall', deck: 'stick1' },
  controls: [{ keys: '← →', label: 'MOVE' }, { keys: 'Z / SPACE', label: 'THROW' }],
  maxScore: scoreBound(),
  maxTicks: ROUND + 300,

  create(random) {
    return {
      rnd: random, pr: Math.floor(random() * 4294967296) >>> 0,
      t: 0, score: 0, lives: LIVES, kills: 0, end: 0, passed: false,
      px: W / 2 - 8, face: 1, walk: 0, inv: 0, hurt: 0, cool: 0, throwT: 0, spread: 0, clean: 0,
      wave: 1, inter: INTER, cols: 0, fx: 0, fy: FORM_Y, fdir: 1, driftT: 0, swoopT: 0, dripT: 0,
      clouds: [], balls: [], drips: [], drops: [], parts: [], pops: [],
      banner: { text: 'WAVE 1', sub: 'CLEAR THE SMOG!', t: INTER }, shake: 0,
    };
  },

  step(s, input) {
    s.t++;
    tickFx(s);
    if (s.end) {
      // the round is decided; if the storm passed, the last clouds drift off
      if (s.passed) for (const c of s.clouds) { c.y -= 1.5; c.x += c.x < W / 2 ? -0.5 : 0.5; }
      return;
    }
    if (s.t >= ROUND) { stormPasses(s); return; }
    const n = s.wave, held = input.held;

    // Lofi
    const dx = (held & BTN.RIGHT ? 1 : 0) - (held & BTN.LEFT ? 1 : 0);
    s.px = Math.max(0, Math.min(W - 16, s.px + dx * SPEED));
    if (dx) { s.face = dx; s.walk++; } else s.walk = 0;
    if (s.inv > 0) s.inv--;
    if (s.hurt > 0) s.hurt--;
    if (s.cool > 0) s.cool--;
    if (s.throwT > 0) s.throwT--;
    if (s.spread > 0) s.spread--;
    if ((held & BTN.A) && s.cool === 0 && s.balls.length < (s.spread ? 9 : 3)) {
      const bx = s.px + 8, by = LOFI_Y + 2;
      s.balls.push({ x: bx, y: by, vx: 0 });
      if (s.spread) s.balls.push({ x: bx, y: by, vx: -1.2 }, { x: bx, y: by, vx: 1.2 });
      s.cool = COOLDOWN;
      s.throwT = 8;
    }

    // the formation sways, and creeps down once everyone has arrived
    if (s.inter > 0) { if (--s.inter === 0) spawnWave(s); } else {
      const width = s.cols * CELL_W;
      s.fx += s.fdir * Math.min(0.9, 0.3 + 0.08 * n);
      if (s.fx < 6) { s.fx = 6; s.fdir = 1; } else if (s.fx > W - 6 - width) { s.fx = W - 6 - width; s.fdir = -1; }
      const arrived = s.clouds.every((c) => c.st !== 'wait' && c.st !== 'enter');
      if (arrived && ++s.driftT >= Math.max(10, 46 - 4 * n)) { s.driftT = 0; s.fy++; }
    }

    // clouds
    const swoopV = Math.min(2.6, 1.6 + 0.1 * n);
    let swooping = 0;
    for (const c of s.clouds) {
      if (c.flash > 0) c.flash--;
      if (c.st === 'wait') { if (--c.delay <= 0) c.st = 'enter'; continue; }
      const hx = s.fx + c.col * CELL_W + (CELL_W - c.w) / 2, hy = s.fy + c.row * CELL_H + (CELL_H - c.h) / 2;
      if (c.st === 'home') {
        c.x = hx;
        c.y = hy;
        if (c.y + c.h >= LEDGE - 2) reachLedge(s, c);
      } else if (c.st === 'enter') {
        if (homeIn(c, hx, hy, 2.2)) c.st = 'home';
      } else if (c.st === 'swoop') {
        swooping++;
        const wi = c.wi;
        if (followPath(c, swoopV)) { c.st = 'enter'; c.wt = 0; }
        if (wi === 1 && c.wi === 2) dropDrip(s, c, n);
        if (wi === 2 && c.wi === 3 && n >= 4) dropDrip(s, c, n);
      } else if (c.st === 'dive') {
        swooping++;
        const tx = s.px + 8 - c.w / 2;
        c.vx = Math.max(-1.4, Math.min(1.4, c.vx + Math.sign(tx - c.x) * 0.06));
        c.x += c.vx;
        c.y += Math.min(2.2, 1.3 + 0.06 * n);
        if (hitsLofi(s, c.x, c.y, c.w, c.h)) { c.dead = true; burst(s, c.x + c.w / 2, c.y + c.h / 2, 12, ['#423b46', '#2a252e', '#ff7a3a'], 1.6); hurt(s); }
        else if (c.y + c.h >= LEDGE) reachLedge(s, c);
      }
    }

    // who swoops and who drips next
    if (s.inter === 0 && s.clouds.length) {
      const ready = s.clouds.filter((c) => c.st === 'home' && !c.dead);
      if (--s.swoopT <= 0) {
        s.swoopT = Math.max(40, 150 - 12 * n) + Math.floor(s.rnd() * 40);
        if (ready.length && swooping < Math.min(4, 1 + Math.floor(n / 2))) startSwoop(s, ready[Math.floor(s.rnd() * ready.length)]);
      }
      if (--s.dripT <= 0) {
        s.dripT = Math.max(16, 64 - 6 * n) + Math.floor(s.rnd() * 30);
        const can = s.clouds.filter((c) => (c.st === 'home' || c.st === 'swoop') && !c.dead && c.y >= 0);
        if (can.length) {
          let pick = can[Math.floor(s.rnd() * can.length)];
          if (s.rnd() < 0.5) {
            // half the time, the cloud right over Lofi's head
            const pc = s.px + 8;
            for (const c of can) if (Math.abs(c.x + c.w / 2 - pc) < Math.abs(pick.x + pick.w / 2 - pc)) pick = c;
          }
          dropDrip(s, pick, n);
        }
      }
    }

    // snowballs
    for (const b of s.balls) {
      b.x += b.vx;
      b.y -= BALL_V;
      for (const c of s.clouds) {
        if (c.dead || c.st === 'wait' || c.y < 0) continue;
        if (overlap(b.x - 1, b.y - 1, 3, 3, c.x, c.y, c.w, c.h)) { b.dead = true; hitCloud(s, c); break; }
      }
    }
    s.balls = s.balls.filter((b) => !b.dead && b.y > -6 && b.x > -4 && b.x < W + 4);
    s.clouds = s.clouds.filter((c) => !c.dead);

    // dirty drips and clean drops
    for (const d of s.drips) {
      d.y += d.vy;
      if (hitsLofi(s, d.x - 1, d.y, 3, 5)) { d.dead = true; hurt(s); }
      else if (d.y + 5 >= LEDGE) { d.dead = true; burst(s, d.x, LEDGE - 1, 3, ['#6b4423', '#a87a4c'], 0.8); }
    }
    s.drips = s.drips.filter((d) => !d.dead);
    for (const d of s.drops) {
      d.y += 1;
      if (overlap(d.x - 2, d.y, 5, 7, s.px, LOFI_Y, 16, 16)) {
        d.dead = true;
        s.score += DROP_PTS;
        popText(s, d.x, d.y - 6, '$+' + DROP_PTS);
        burst(s, d.x, d.y + 3, 8, ['#3ab0ff', '#cfeaff', '#ffffff'], 1.2);
        if (!s.spread && ++s.clean >= CLEAN_MAX) {
          s.clean = 0;
          s.spread = SPREAD;
          if (!s.inter) s.banner = { text: 'TRIPLE SNOW!', sub: 'THE WATER RUNS CLEAN', t: 60 };
        }
      } else if (d.y + 7 >= LEDGE) { d.dead = true; burst(s, d.x, LEDGE - 1, 4, ['#3ab0ff', '#cfeaff'], 0.8); }
    }
    s.drops = s.drops.filter((d) => !d.dead);

    // a clear sky: bonus, then the next wave
    if (s.inter === 0 && s.clouds.length === 0 && !s.end) {
      const bonus = waveBonus(n);
      s.score += bonus;
      s.wave++;
      s.inter = INTER;
      s.banner = { text: 'WAVE ' + s.wave, sub: `SKY CLEAR! +${bonus}`, t: INTER };
    }
  },

  over: (s) => s.end > 0 && s.t >= s.end,
  score: (s) => s.score,

  draw(s, g) {
    g.imageSmoothingEnabled = false;
    const over = game.over(s);
    const k = Math.min(3, s.shake / 4);
    const sx = s.shake > 0 ? Math.round(Math.sin(s.t * 1.7) * k) : 0, sy = s.shake > 0 ? Math.round(Math.cos(s.t * 2.3) * k) : 0;
    rect(g, 0, 0, W, H, PAL.ink);
    g.save();
    g.translate(sx, sy);
    g.drawImage(background(), 0, 0);
    // the more smog in the sky, the browner the light; clearing it brightens the Den
    const smog = Math.min(0.24, s.clouds.length * 0.008);
    if (smog > 0) { g.globalAlpha = smog; rect(g, 0, 0, W, LEDGE, '#8a7a66'); g.globalAlpha = 1; }

    for (const d of s.drops) blit(g, sprite(DROP, DROP_PAL, 'ss-drop'), d.x - 2, d.y);
    for (const d of s.drips) blit(g, sprite(DRIP, DRIP_PAL, 'ss-drip'), d.x - 1, d.y);

    for (const c of s.clouds) {
      if (c.st === 'wait') continue;
      const bob = c.st === 'home' ? Math.round(Math.sin((s.t + c.col * 9 + c.row * 5) / 14)) : 0;
      const pal = c.flash > 0 ? FLASH_PAL : c.kind === 'soot' ? SOOT_PAL : c.kind === 'big' && c.hp === 1 ? ANGRY_PAL : SMOG_PAL;
      if (c.st === 'dive') {
        g.globalAlpha = 0.35;
        rect(g, c.x + 3, c.y - 6, c.w - 6, 4, '#2a252e');
        rect(g, c.x + 5, c.y - 11, c.w - 10, 3, '#2a252e');
        g.globalAlpha = 1;
      }
      blit(g, cloudImg(c.kind, pal), c.x, c.y + bob, { flip: c.st === 'swoop' && c.vx < 0 });
    }

    for (const b of s.balls) {
      g.globalAlpha = 0.45;
      rect(g, b.x, b.y + 2, 1, 4, '#ffffff');
      g.globalAlpha = 1;
      rect(g, b.x - 1, b.y - 1, 3, 3, '#ffffff');
      rect(g, b.x + 1, b.y + 1, 1, 1, '#9fcbe6');
    }

    // Lofi: blinking while hurt, arms up as he throws, a jig when the storm passes
    if (s.spread > 0 && !over && (s.spread > 90 || Math.floor(s.t / 4) % 2)) {
      g.globalAlpha = 0.5;
      rect(g, s.px - 2, LEDGE - 2, 20, 2, PAL.water);
      rect(g, s.px, LOFI_Y - 3, 16, 1, PAL.ice);
      g.globalAlpha = 1;
    }
    const blink = s.inv > 0 && !s.end && Math.floor(s.inv / 4) % 2 === 1;
    if (!blink) {
      let frame = 'idle', ly = LOFI_Y;
      if (s.end && !s.passed) frame = 'hurt';
      else if (s.passed) { frame = Math.floor(s.t / 10) % 2 ? 'jump' : 'idle'; ly -= frame === 'jump' ? 4 : 0; }
      else if (s.hurt > 0) frame = 'hurt';
      else if (s.throwT > 0) frame = 'jump';
      else if (s.walk) frame = Math.floor(s.walk / 6) % 2 ? 'run1' : 'run2';
      drawLofi(g, s.px, ly, { frame, flip: s.face < 0 });
    }

    for (const p of s.parts) rect(g, p.x, p.y, p.life > 6 ? 2 : 1, p.life > 6 ? 2 : 1, p.c);
    g.restore();

    for (const p of s.pops) text(g, p.txt, p.x, p.y - Math.round((40 - p.t) / 3), { color: p.txt[0] === '$' ? PAL.ice : PAL.gold, align: 'center', shadow: PAL.ink });

    // HUD: score, CLEAN meter, wave, time left, hearts
    g.globalAlpha = 0.6;
    rect(g, 0, 0, W, 9, PAL.night);
    g.globalAlpha = 1;
    text(g, String(s.score).padStart(6, '0'), 4, 2, { color: '#ffffff' });
    text(g, '$', 34, 2, { color: PAL.water });
    const lit = s.spread > 0 ? Math.ceil(s.spread / SPREAD * CLEAN_MAX) : s.clean;
    for (let i = 0; i < CLEAN_MAX; i++) {
      const on = i < lit && (s.spread === 0 || Math.floor(s.t / 6) % 2 === 0 || i < lit - 1);
      rect(g, 40 + i * 6, 2, 5, 5, on ? (s.spread ? PAL.ice : PAL.water) : '#33415e');
    }
    text(g, 'CLEAN', 72, 2, { color: '#9fcbe6' });
    text(g, 'WAVE ' + s.wave, W / 2, 2, { color: PAL.gold, align: 'center' });
    const secs = Math.max(0, Math.ceil((ROUND - s.t) / 60));
    text(g, `*${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 236, 2, { color: secs <= 10 && !s.end ? PAL.pink : '#ffffff' });
    for (let i = 0; i < LIVES; i++) text(g, '&', W - 17 + i * 5, 2, { color: i < s.lives ? PAL.red : '#4a5068' });

    if (s.banner && !over) {
      text(g, s.banner.text, W / 2, 58, { color: PAL.gold, scale: 3, align: 'center', shadow: PAL.ink });
      if (s.banner.sub) text(g, s.banner.sub, W / 2, 80, { color: '#ffffff', align: 'center', shadow: PAL.ink });
    }
  },

  // the attract mode's player: stand under the most pressing cloud, throw, sidestep drips
  demo(s) {
    if (s.end) return 0;
    const pc = s.px + 8;
    let goal = null, best = -1e9, mask = 0;
    for (const c of s.clouds) {
      if (c.st === 'wait' || c.y < 0) continue;
      const cx = c.x + c.w / 2;
      const v = (c.st === 'dive' ? 400 : 0) + c.y - Math.abs(cx - pc) * 0.6;
      if (v > best) { best = v; goal = cx + (c.st === 'dive' ? c.vx * 6 : 0); }
    }
    for (const d of s.drops) if (d.y > 60 && Math.abs(d.x - pc) < d.y - 40) { goal = d.x; break; }
    let dodge = 0;
    for (const d of s.drips) {
      if (d.y < LOFI_Y - 56 || d.y > LEDGE) continue;
      if (Math.abs(d.x - pc) < 11) dodge = d.x > pc ? -1 : 1;
    }
    if (dodge && pc < 18) dodge = 1;
    if (dodge && pc > W - 18) dodge = -1;
    if (dodge) mask |= dodge < 0 ? BTN.LEFT : BTN.RIGHT;
    else if (goal !== null && goal < pc - 3) mask |= BTN.LEFT;
    else if (goal !== null && goal > pc + 3) mask |= BTN.RIGHT;
    if (goal !== null && Math.abs(goal - pc) < 14) mask |= BTN.A;
    return mask;
  },

  poster(g, w, h) {
    g.imageSmoothingEnabled = false;
    const u = Math.max(1, Math.floor(Math.min(w, h * 0.75) / 100));
    const m = 4 * u, iw = w - 2 * m, ih = h - 2 * m;
    rect(g, 0, 0, w, h, PAL.night);
    const gr = g.createLinearGradient(0, m, 0, h - m);
    gr.addColorStop(0, '#132057');
    gr.addColorStop(0.32, '#2c5ea8');
    gr.addColorStop(0.6, '#8fc4f0');
    gr.addColorStop(0.78, '#ffc7a0');
    gr.addColorStop(1, '#ffe9d2');
    g.fillStyle = gr;
    g.fillRect(m, m, iw, ih);
    g.save();
    g.beginPath();
    g.rect(m, m, iw, ih);
    g.clip();

    // a sunburst behind the action
    const bx = w / 2, by = h * 0.6;
    g.fillStyle = 'rgba(255,255,255,0.09)';
    for (let i = 0; i < 20; i += 2) {
      const a0 = i / 20 * Math.PI * 2, a1 = (i + 1) / 20 * Math.PI * 2;
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(bx + Math.cos(a0) * h, by + Math.sin(a0) * h);
      g.lineTo(bx + Math.cos(a1) * h, by + Math.sin(a1) * h);
      g.closePath();
      g.fill();
    }
    for (let i = 0; i < 26; i++) rect(g, m + ((i * 97) % iw), m + ((i * 53) % Math.round(h * 0.28)), u, u, i % 3 ? '#cfe2ff' : '#ffffff');

    // mountains, hills and pines, all on the u-pixel grid
    const ly = Math.round(h * 0.8 / u) * u;
    for (let x = m; x < w - m; x += u) {
      const top = Math.round((h * 0.66 - Math.abs(Math.sin(x / w * 6 + 0.4)) * h * 0.13 - Math.sin(x / w * 17) * h * 0.015) / u) * u;
      rect(g, x, top, u, ly - top, '#3a5a9a');
      if (top < h * 0.6) rect(g, x, top, u, Math.round((h * 0.6 - top) * 0.55 / u) * u + u, '#e8f1fb');
      const hill = Math.round((h * 0.75 - Math.abs(Math.sin(x / w * 4 + 1)) * h * 0.04) / u) * u;
      rect(g, x, hill, u, ly - hill, '#d6e6f5');
      rect(g, x, hill, u, u, '#ffffff');
    }
    for (const f of [0.06, 0.16, 0.8, 0.9]) blit(g, sprite(PINE, PINE_PAL, 'ss-pine'), w * f, h * 0.75 - 11 * u, { scale: u });

    // the smog, the snowballs, and a cloud mid-pop
    const cs = u + 1;
    blit(g, cloudImg('big', SMOG_PAL), w * 0.4, h * 0.37, { scale: cs });
    blit(g, cloudImg('puff', SMOG_PAL), w * 0.06, h * 0.42, { scale: cs });
    blit(g, cloudImg('soot', SOOT_PAL), w * 0.7, h * 0.53, { scale: cs });
    for (const [fx, fy] of [[0.78, 0.69], [0.14, 0.56], [0.76, 0.76]]) blit(g, sprite(DRIP, DRIP_PAL, 'ss-drip'), w * fx, h * fy, { scale: u });
    blit(g, sprite(DROP, DROP_PAL, 'ss-drop'), w * 0.2, h * 0.66, { scale: u });
    const popX = w * 0.24, popY = h * 0.55;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, r = 9 * u + (i % 2) * 4 * u;
      rect(g, popX + Math.cos(a) * r, popY + Math.sin(a) * r, 2 * u, 2 * u, i % 3 ? '#ffffff' : '#b3a596');
    }
    rect(g, popX - 2 * u, popY - 2 * u, 4 * u, 4 * u, '#ffffff');
    const lofiS = Math.max(4, Math.min(6, Math.floor(w / 60)));
    const lx = Math.round(w / 2 - 8 * lofiS), lTop = ly - 16 * lofiS;
    const shotX = Math.round(w * 0.4 + 10 * cs - u), cloudBottom = Math.round(h * 0.37 + 14 * cs);
    for (let y = lTop - 4 * u, i = 0; y > cloudBottom + 2 * u && i < 3; y -= 10 * u, i++) {
      g.globalAlpha = 0.5;
      rect(g, shotX + u / 2, y + 2 * u, u, 5 * u, '#ffffff');
      g.globalAlpha = 1;
      rect(g, shotX, y, 2 * u, 2 * u, '#ffffff');
    }
    for (let i = 0; i < 7; i++) rect(g, shotX - 4 * u + i * 1.5 * u, cloudBottom - u + (i % 2) * u, u, u, '#ffffff');

    // the ice, and Lofi on it
    rect(g, m, ly, iw, h - ly, '#cfeaff');
    rect(g, m, ly, iw, 2 * u, '#ffffff');
    rect(g, m, ly + 3 * u, iw, u, '#9fcbe6');
    drawLofi(g, lx, lTop, { frame: 'jump', scale: lofiS });

    // tagline and the leaderboard strip
    const tag = 'CLEAR THE SMOG. SAVE THE SNOW.', ts = textWidth(tag, 2) <= iw - 8 ? 2 : 1;
    text(g, tag, w / 2, ly + 6 * u, { color: '#2c5ea8', scale: ts, align: 'center', shadow: '#ffffff' });
    const sh = 10 * u, stripY = h - m - sh;
    rect(g, m, stripY, iw, sh, PAL.ink);
    rect(g, m, stripY, iw, u, PAL.gold);
    const hs = 'HIGH SCORES ON SUI', hsS = textWidth('$ ' + hs + ' $', 2) <= iw - 8 ? 2 : 1;
    text(g, '$ ' + hs + ' $', w / 2, stripY + Math.round((sh - 5 * hsS) / 2) + 1, { color: PAL.gold, scale: hsS, align: 'center' });

    // the title, extruded in two shades
    const t1 = 'SNOWBALL', t2 = 'STORM';
    const s1 = Math.max(1, Math.floor((iw - 4 * u) / textWidth(t1))), s2 = Math.max(1, Math.min(s1 + 2, Math.floor((iw - 4 * u) / textWidth(t2))));
    const y1 = m + 10 * u, y2 = y1 + 5 * s1 + 3 * u;
    text(g, 'LOFI ARCADE PRESENTS', w / 2, m + 3 * u, { color: PAL.ice, scale: Math.max(1, u - 1), align: 'center' });
    const title = (str, y, sc, face, mid, deep) => {
      text(g, str, w / 2 + sc / 2, y + sc / 2, { color: deep, scale: sc, align: 'center' });
      text(g, str, w / 2 + sc / 4, y + sc / 4, { color: mid, scale: sc, align: 'center' });
      text(g, str, w / 2, y, { color: face, scale: sc, align: 'center' });
    };
    title(t1, y1, s1, '#f4fbff', '#3e76b6', '#0d1630');
    title(t2, y2, s2, PAL.gold, '#d8283a', '#4a1020');
    g.restore();

    // a bold frame
    rect(g, u, u, w - 2 * u, u, PAL.gold);
    rect(g, u, h - 2 * u, w - 2 * u, u, PAL.gold);
    rect(g, u, u, u, h - 2 * u, PAL.gold);
    rect(g, w - 2 * u, u, u, h - 2 * u, PAL.gold);
    g.strokeStyle = PAL.ice;
    g.lineWidth = 1;
    g.strokeRect(m - u + 0.5, m - u + 0.5, iw + 2 * u - 1, ih + 2 * u - 1);
  },
};

export default game;
