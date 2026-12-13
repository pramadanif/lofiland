// WATER WORKS: a pipe-routing race against the clock for the Lofi Arcade.
//
// Clean water bubbles up at a spring on the left of a snowy field; the
// village well waits further right. Lofi hands you copper pipe pieces from a
// queue (straights, elbows and the odd cross), and you lay them with a cursor
// before the countdown runs out and the water starts to flow. The water fills
// pipe tile by tile; reach the well and the next level is faster, rockier and
// longer. Spill it out of an open end and the round is over.
//
// Scoring (integers only): each tile the water fills is 10 (20 once you have
// hurried the flow with B); a cross filled both ways adds 30; reaching the well
// adds 100 x level plus 5 per tile filled that level; skipping the countdown
// with B pays 5 per whole second left; replacing an unfilled pipe costs 10 and
// a short pause. Clear all seven wells for a 2000 bonus.
import { W, H, BTN, PAL, text, textWidth, sprite, blit, drawLofi, rect } from '../kit.js';

const COLS = 12, ROWS = 9, TS = 16, GX = 6, GY = 17;
const PX = 204, PY = 17, PW = 112, PH = 144; // the side panel
const LEVELS = 7;
const CAP = 6 * 60 * 60; // a round never outlasts six minutes
const FAST = 4;          // steps per tile once the flow is hurried
const FINAL = 2000;
const EMPTY = 0, ROCK = 1, ICE = 2, SPRING = 3, WELL = 4, PIPE = 5;
// pipe openings as bits; a piece is the OR of its openings
const DN = 1, DE = 2, DS = 4, DW = 8;
const DIRS = [DN, DE, DS, DW];
const DX = [0, 0, 1, 0, 0, 0, 0, 0, -1];
const DY = [0, -1, 0, 0, 1, 0, 0, 0, 0];
const opp = (d) => (d <= 2 ? d * 4 : d / 4);
const at = (x, y) => y * COLS + x;
// the piece bag: straights and elbows common, the cross rare (1 in 15)
const BAG = [10, 10, 10, 5, 5, 5, 3, 3, 6, 6, 12, 12, 9, 9, 15];
const countFor = (L) => 660 - 60 * (L - 1); // 11 s down to 5 s
const fillFor = (L) => 54 - 5 * (L - 1);    // steps per tile, 54 down to 24
const solid = (c) => c === ROCK || c === ICE || c === SPRING || c === WELL;

// The best a round can score. Per level at most 106 buildable tiles (12x9
// minus spring and well); a cross is filled twice, so at most 212 fills worth
// 20 each when hurried, plus a 30 cross bonus on each of the 106 tiles, plus a
// countdown skip of at most 11 s x 5, plus the well bonus 100L + 5 x 212.
// Summed over seven levels, plus the final bonus. Replacement only subtracts.
const MAX_SCORE = (() => {
  let m = FINAL;
  for (let L = 1; L <= LEVELS; L++) m += 212 * 20 + 106 * 30 + Math.floor(countFor(L) / 60) * 5 + 100 * L + 5 * 212;
  return m;
})();

// the shortest buildable route from the tile right of the spring to a tile
// beside the well, as cell indexes (null if the rocks wall it off)
function route(cells, sy, wx, wy) {
  const start = at(1, sy);
  if (solid(cells[start])) return null;
  const prev = new Array(COLS * ROWS).fill(-2);
  prev[start] = -1;
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const i = queue[qi], x = i % COLS, y = (i - x) / COLS;
    if (Math.abs(x - wx) + Math.abs(y - wy) === 1) {
      const path = [];
      for (let j = i; j !== -1; j = prev[j]) path.push(j);
      return path.reverse();
    }
    for (const d of DIRS) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const j = at(nx, ny);
      if (prev[j] !== -2 || solid(cells[j])) continue;
      prev[j] = i;
      queue.push(j);
    }
  }
  return null;
}

// a seeded field: spring on the left edge, the well further right each level,
// more rocks and ice; regenerated until a route exists (an open field after
// 40 walled-off tries, so it always ends)
function genLevel(s) {
  const L = s.level, r = s.rnd;
  const wx = Math.min(COLS - 1, 5 + L);
  for (let tries = 0; ; tries++) {
    const sy = Math.floor(r() * ROWS);
    let wy = Math.floor(r() * ROWS);
    if (L >= 3 && Math.abs(sy - wy) < 2) wy = (sy + 2 + Math.floor(r() * (ROWS - 3))) % ROWS;
    const cells = new Array(COLS * ROWS).fill(EMPTY);
    cells[at(0, sy)] = SPRING;
    cells[at(wx, wy)] = WELL;
    const rocks = tries < 40 ? 3 + 2 * L : 0;
    for (let n = 0, guard = 0; n < rocks && guard < 400; guard++) {
      const i = Math.floor(r() * COLS * ROWS);
      if (cells[i] !== EMPTY || i === at(1, sy)) continue;
      cells[i] = r() < 0.5 ? ROCK : ICE;
      n++;
    }
    if (route(cells, sy, wx, wy)) {
      Object.assign(s, { cells, sy, wx, wy });
      return;
    }
  }
}

function startLevel(s) {
  genLevel(s);
  s.pipe = new Array(COLS * ROWS).fill(0);
  s.fill = new Array(COLS * ROWS).fill(0); // 1 = filled (a cross: 1 across, 2 down)
  s.count = s.countMax = countFor(s.level);
  s.fillT = fillFor(s.level);
  s.phase = 'count';
  s.pt = 0;
  s.fast = 0;
  s.filledLv = 0;
  s.head = null;
  s.spill = null;
  s.cx = 1;
  s.cy = s.sy;
  s.lock = 0;
}

const draw1 = (s) => BAG[Math.floor(s.rnd() * BAG.length)];

function place(s) {
  const i = at(s.cx, s.cy), c = s.cells[i];
  const busy = s.fill[i] || (s.head && s.head.x === s.cx && s.head.y === s.cy);
  if (solid(c) || busy) { s.bad = 12; return; }
  if (c === PIPE) { // swapping out an unfilled pipe: points and a breath
    s.score = Math.max(0, s.score - 10);
    s.lock = 18;
  }
  s.cells[i] = PIPE;
  s.pipe[i] = s.queue.shift();
  s.queue.push(draw1(s));
  s.placed++;
  s.pop = i;
  s.popT = 8;
}

function controls(s, input) {
  const dirs = input.held & 15;
  let move = input.pressed & 15;
  // one tile per press; holding repeats after a short delay
  if (!dirs || move) s.hold = 0;
  else if (++s.hold >= 14 && (s.hold - 14) % 5 === 0) move = dirs;
  if (move & BTN.LEFT) s.cx = Math.max(0, s.cx - 1);
  if (move & BTN.RIGHT) s.cx = Math.min(COLS - 1, s.cx + 1);
  if (move & BTN.UP) s.cy = Math.max(0, s.cy - 1);
  if (move & BTN.DOWN) s.cy = Math.min(ROWS - 1, s.cy + 1);
  if (s.lock > 0) s.lock--;
  else if (input.pressed & BTN.A) place(s);
}

// the head tile has filled: score it and send the water on
function advance(s) {
  const h = s.head, i = at(h.x, h.y);
  if (s.cells[i] === PIPE) {
    if (s.pipe[i] === 15) {
      const axis = h.from & (DE | DW) ? 1 : 2;
      if (s.fill[i]) s.score += 30;
      s.fill[i] |= axis;
    } else s.fill[i] = 1;
    s.score += s.fast ? 20 : 10;
    s.filledLv++;
  } else s.fill[i] = 1; // the spring's pool
  const nx = h.x + DX[h.out], ny = h.y + DY[h.out], from = opp(h.out);
  const spill = () => { s.phase = 'spill'; s.pt = 0; s.spill = { x: h.x, y: h.y, d: h.out }; s.head = null; };
  if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return spill();
  const j = at(nx, ny);
  if (s.cells[j] === WELL) {
    s.phase = 'win';
    s.pt = 0;
    s.bonus = 100 * s.level + 5 * s.filledLv;
    s.score += s.bonus;
    s.from = from;
    if (s.level === LEVELS) s.score += FINAL;
    s.head = null;
    return;
  }
  if (s.cells[j] !== PIPE || !(s.pipe[j] & from)) return spill();
  let out;
  if (s.pipe[j] === 15) {
    if (s.fill[j] & (from & (DE | DW) ? 1 : 2)) return spill();
    out = opp(from);
  } else {
    if (s.fill[j]) return spill();
    out = s.pipe[j] & ~from;
  }
  s.head = { x: nx, y: ny, from, out, t: 0 };
}

// the attract mode's route plan: the pipe each route tile needs
function plan(s) {
  const path = route(s.cells, s.sy, s.wx, s.wy);
  if (!path) return [];
  return path.map((i, k) => {
    const x = i % COLS, y = (i - x) / COLS;
    const dirTo = (j) => { const jx = j % COLS, jy = (j - jx) / COLS; return jx > x ? DE : jx < x ? DW : jy > y ? DS : DN; };
    const enter = k === 0 ? DW : dirTo(path[k - 1]);
    const exit = k === path.length - 1 ? dirTo(at(s.wx, s.wy)) : dirTo(path[k + 1]);
    return { i, need: enter | exit };
  });
}
const fits = (piece, need) => piece === need || (piece === 15 && (need === 10 || need === 5));

// ------------------------------------------------ drawing
const COP = { dark: '#5e2c10', body: '#c8743a', light: '#f6b06a', ring: '#8a4a20', bore: '#3a1a0a' };
const WATER = '#3ab0ff', WATER_HI = '#d8f4ff', WATER_DEEP = '#1e7fd0';

function drawPipe(g, x, y, mask, sc = 1) {
  const R = (a, b, w, h, c) => rect(g, x + a * sc, y + b * sc, w * sc, h * sc, c);
  const arms = (n, s, e, w, c) => {
    if (mask & DN) R(...n, c);
    if (mask & DS) R(...s, c);
    if (mask & DE) R(...e, c);
    if (mask & DW) R(...w, c);
  };
  R(5, 5, 6, 6, COP.dark);
  arms([5, 0, 6, 6], [5, 10, 6, 6], [10, 5, 6, 6], [0, 5, 6, 6], COP.dark);
  R(6, 6, 4, 4, COP.body);
  arms([6, 0, 4, 6], [6, 10, 4, 6], [10, 6, 6, 4], [0, 6, 6, 4], COP.body);
  arms([6, 0, 1, 6], [6, 10, 1, 6], [10, 6, 6, 1], [0, 6, 6, 1], COP.light);
  arms([4, 1, 8, 2], [4, 13, 8, 2], [13, 4, 2, 8], [1, 4, 2, 8], COP.ring);
  arms([4, 1, 8, 1], [4, 13, 8, 1], [13, 4, 1, 8], [1, 4, 1, 8], COP.light);
  R(7, 7, 2, 2, COP.bore);
  arms([7, 0, 2, 7], [7, 9, 2, 7], [9, 7, 7, 2], [0, 7, 7, 2], COP.bore);
}

// water along one arm, from distance a to b out of the tile centre
function seg(g, x, y, d, a, b, col, sc = 1) {
  a = Math.round(a);
  b = Math.round(b);
  if (b <= a) return;
  const R = (u, v, w, h) => rect(g, x + u * sc, y + v * sc, w * sc, h * sc, col);
  if (d === DE) R(8 + a, 7, b - a, 2);
  else if (d === DW) R(8 - b, 7, b - a, 2);
  else if (d === DS) R(7, 8 + a, 2, b - a);
  else R(7, 8 - b, 2, b - a);
}

function waterDirs(mask, fill) {
  if (mask !== 15) return DIRS.filter((d) => mask & d);
  return [...(fill & 1 ? [DE, DW] : []), ...(fill & 2 ? [DN, DS] : [])];
}

const ROCK_ROWS = [
  '................', '......oooo......', '....ooWWWWoo....', '...oWWWWWWWWo...',
  '..oWWwWWWWwWWo..', '..olwwWWwwWwmo..', '.ollllwwllllmmo.', '.olllmmmlllmmmo.',
  '.ollmmmmmllmmdo.', 'olllmmmmmmmmmddo', 'ollmmmmmmmmmmddo', 'olmmmmmdmmmmdddo',
  'ommmmmddmmmmdddo', '.oddmmmmmmmdddo.', '..oooooooooooo..', '................'];
const ROCK_PAL = { o: '#2c3344', W: '#ffffff', w: '#d7e3f0', l: '#a9b2c0', m: '#7d8798', d: '#545c6c' };
const ICE_ROWS = [
  '................', '.oooooooooooooo.', '.oWWWWWWWWWWWIo.', '.oWiiiiiiiiiIBo.',
  '.oWiWiiiiiiiIBo.', '.oWiiWiiiiiiIBo.', '.oWiiiiiiiiiIBo.', '.oWiiiiiiWiiIBo.',
  '.oWiiiiiiiWiIBo.', '.oWiiiiiiiiiIBo.', '.oWiiiiiiiiiIBo.', '.oIIIIIIIIIIIBo.',
  '.oBBBBBBBBBBBBo.', '.oooooooooooooo.', '................', '................'];
const ICE_PAL = { o: '#2b5c8a', W: '#ffffff', i: '#bfe8ff', I: '#8fd0ff', B: '#5aa8e0' };
const WELL_ROWS = [
  '................', '.oooooooooooooo.', '.oWWWWWWWWWWWWo.', '.oooooooooooooo.',
  '..oWo..o...oWo..', '..oWo..o...oWo..', '..oWo.obo..oWo..', '..oWo.obo..oWo..',
  '.oooooooooooooo.', 'oSSsSSSsSSSsSSSo', 'osqqqqqqqqqqqqso', 'oSqQqqqqqqQqqqSo',
  'oSSsSSSsSSSsSSSo', 'osSSSsSSSsSSSsso', '.oooooooooooooo.', '................'];
const WELL_PAL = { o: PAL.ink, W: '#b07a44', b: '#7a4a24', S: '#b9c2d0', s: '#6c7486', q: WATER, Q: WATER_HI };
const WELL_LIT = { ...WELL_PAL, q: '#ffe27a', Q: '#ffffff', S: '#fff3c4' };
const SPRING_ROWS = [
  '................', '.......Q........', '......Q.Q.......', '....oooooooo....',
  '..ooSSsSSsSSoo..', '.oSsqqqqqqqqsSo.', '.oSqqQqqqqQqqqo.', 'oSqqqqqQQqqqqqqo',
  'oSqqQqqqqqqqQqqo', 'osqqqqqqqqqqqqqo', 'oSsqqqqqQqqqqsSo', '.oSsqqqqqqqqsSo.',
  '.ooSSsSSsSSsSoo.', '...oooooooooo...', '................', '................'];

function drawGround(g, x, y, i) {
  rect(g, x, y, TS, TS, (i + Math.floor(i / COLS)) % 2 ? '#e7edf5' : '#f2f5f9');
  const h = (i * 2654435761) >>> 0;
  rect(g, x + (h % 13) + 1, y + ((h >>> 4) % 13) + 1, 2, 1, '#c9d3e0');
  rect(g, x + ((h >>> 8) % 12) + 2, y + ((h >>> 12) % 12) + 2, 1, 1, '#d6dfea');
}

function drawWell(g, x, y, lit, t, sc = 1) {
  if (lit) {
    const p = 2 + Math.floor((Math.sin(t * 8) + 1) * 1.5);
    rect(g, x - p * sc, y - p * sc, (TS + 2 * p) * sc, (TS + 2 * p) * sc, 'rgba(255,226,122,0.45)');
  }
  blit(g, sprite(WELL_ROWS, lit ? WELL_LIT : WELL_PAL, lit ? 'ww-well-lit' : 'ww-well'), x, y, { scale: sc });
}

function drawSpring(g, x, y, t, sc = 1) {
  blit(g, sprite(SPRING_ROWS, WELL_PAL, 'ww-spring'), x, y, { scale: sc });
  const R = (a, b, w, h, c) => rect(g, x + a * sc, y + b * sc, w * sc, h * sc, c);
  R(12, 5, 4, 6, COP.dark); // the pipe stub the water leaves through
  R(12, 6, 4, 4, COP.body);
  R(12, 6, 4, 1, COP.light);
  R(13, 4, 2, 8, COP.ring);
  R(12, 7, 4, 2, WATER);
  R(4 + (Math.floor(t * 5) % 7), 7 + (Math.floor(t * 3) % 3), 1, 1, WATER_HI);
}

function banner(g, str, sub, col) {
  const cx = GX + (COLS * TS) / 2, cy = GY + (ROWS * TS) / 2;
  const w = Math.max(textWidth(str, 2), sub ? textWidth(sub) : 0) + 14;
  const h = sub ? 28 : 20;
  const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  rect(g, x - 1, y - 1, w + 2, h + 2, PAL.ink);
  rect(g, x, y, w, h, 'rgba(13,22,48,0.88)');
  rect(g, x, y, w, 1, col);
  rect(g, x, y + h - 1, w, 1, col);
  text(g, str, cx, y + 5, { scale: 2, align: 'center', color: col, shadow: PAL.ink });
  if (sub) text(g, sub, cx, y + 19, { align: 'center', color: PAL.snow });
}

function draw(s, g, t) {
  rect(g, 0, 0, W, H, '#0d1630');
  // the field
  rect(g, GX - 2, GY - 2, COLS * TS + 4, ROWS * TS + 4, '#3e76b6');
  rect(g, GX - 1, GY - 1, COLS * TS + 2, ROWS * TS + 2, PAL.ink);
  const won = s.phase === 'win' || s.end === 'clear';
  for (let i = 0; i < COLS * ROWS; i++) {
    const x = GX + (i % COLS) * TS, y = GY + Math.floor(i / COLS) * TS, c = s.cells[i];
    drawGround(g, x, y, i);
    if (c === ROCK) blit(g, sprite(ROCK_ROWS, ROCK_PAL, 'ww-rock'), x, y);
    else if (c === ICE) blit(g, sprite(ICE_ROWS, ICE_PAL, 'ww-ice'), x, y);
    else if (c === SPRING) drawSpring(g, x, y, t);
    else if (c === WELL) drawWell(g, x, y, won, t);
    else if (c === PIPE) {
      drawPipe(g, x, y, s.pipe[i]);
      if (s.fill[i]) {
        for (const d of waterDirs(s.pipe[i], s.fill[i])) {
          seg(g, x, y, d, 0, 8, WATER);
          const o = Math.floor(t * 14 + i * 3) % 8;
          seg(g, x, y, d, o, o + 1, WATER_HI);
        }
      }
      if (s.pop === i && s.popT > 0) {
        rect(g, x, y, TS, 1, '#ffffff');
        rect(g, x, y + TS - 1, TS, 1, '#ffffff');
      }
    }
  }
  // the water front, creeping through the head tile
  const h = s.head;
  if (s.phase === 'flow' && h && s.cells[at(h.x, h.y)] === PIPE) {
    const x = GX + h.x * TS, y = GY + h.y * TS;
    const f = Math.min(1, h.t / (s.fast ? FAST : s.fillT));
    const p1 = Math.min(1, f * 2), p2 = Math.max(0, f * 2 - 1);
    seg(g, x, y, h.from, 8 - 8 * p1, 8, WATER);
    seg(g, x, y, h.out, 0, 8 * p2, WATER);
    if (p2 > 0) seg(g, x, y, h.out, 8 * p2 - 1, 8 * p2, WATER_HI);
    else seg(g, x, y, h.from, 8 - 8 * p1, 9 - 8 * p1, WATER_HI);
  }
  // the spill: water splashing out over the snow
  if (s.spill) {
    const { x: sx, y: sy, d } = s.spill;
    const ex = GX + sx * TS + 8 + DX[d] * 8, ey = GY + sy * TS + 8 + DY[d] * 8;
    const k = Math.min(1, (s.phase === 'spill' ? s.pt : 75) / 40);
    rect(g, ex - 6 * k - 1, ey - 3 * k, 12 * k + 2, 6 * k + 1, 'rgba(58,176,255,0.55)');
    const base = Math.atan2(DY[d], DX[d]);
    for (let n = 0; n < 8; n++) {
      const a = base + (n - 3.5) * 0.35, r = 3 + k * (8 + (n % 3) * 4);
      rect(g, ex + Math.cos(a) * r, ey + Math.sin(a) * r - k * 3 * (n % 2), 2, 2, n % 3 ? WATER : WATER_HI);
    }
  }
  // the cursor and a ghost of the next piece
  if (!s.over && (s.phase === 'count' || s.phase === 'flow')) {
    const x = GX + s.cx * TS, y = GY + s.cy * TS, i = at(s.cx, s.cy);
    const ok = !solid(s.cells[i]) && !s.fill[i];
    if (ok && s.queue.length) {
      g.save();
      g.globalAlpha = 0.45;
      drawPipe(g, x, y, s.queue[0]);
      g.restore();
    }
    const col = s.bad > 0 || !ok ? PAL.red : Math.floor(t * 4) % 2 ? PAL.gold : '#ffffff';
    rect(g, x - 1, y - 1, TS + 2, 1, col);
    rect(g, x - 1, y + TS, TS + 2, 1, col);
    rect(g, x - 1, y, 1, TS, col);
    rect(g, x + TS, y, 1, TS, col);
    if (s.lock > 0) text(g, '-10', x + 8, y - 7, { align: 'center', color: PAL.red, shadow: PAL.ink });
  }
  // banners (the cabinet overlays its own GAME OVER)
  if (!s.over) {
    if (s.phase === 'count' && s.pt < 90) banner(g, 'LEVEL ' + s.level, 'LAY PIPE TO THE WELL', PAL.gold);
    else if (s.phase === 'win') {
      if (s.level === LEVELS) banner(g, 'ALL WELLS FLOW!', '+' + s.bonus + '  +' + FINAL + ' BONUS', PAL.gold);
      else banner(g, 'WELL REACHED!', '+' + s.bonus + ' BONUS', '#7cf0a8');
    } else if (s.phase === 'spill') banner(g, 'SPILL!', null, PAL.red);
  }
  drawHud(s, g, t);
}

function drawHud(s, g, t) {
  // top bar
  rect(g, 0, 0, W, 14, '#0d1630');
  text(g, 'SCORE', 6, 5, { color: PAL.snowShade });
  text(g, String(s.score).padStart(6, '0'), 28, 2, { scale: 2, color: PAL.gold, shadow: PAL.ink });
  text(g, 'LEVEL', 112, 5, { color: PAL.snowShade });
  text(g, s.level + '/' + LEVELS, 134, 2, { scale: 2, color: '#ffffff', shadow: PAL.ink });
  const left = Math.max(0, Math.ceil((CAP - s.tick) / 60));
  const clock = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  text(g, clock, 314, 2, { scale: 2, align: 'right', color: left < 30 ? PAL.red : PAL.ice, shadow: PAL.ink });
  text(g, 'TIME', 314 - textWidth(clock, 2) - 4, 5, { align: 'right', color: PAL.snowShade });

  // side panel: the queue, a hint, Lofi and the village well
  rect(g, PX, PY, PW, PH, '#3e76b6');
  rect(g, PX + 1, PY + 1, PW - 2, PH - 2, '#16244a');
  text(g, 'NEXT', PX + 6, PY + 5, { color: PAL.gold });
  text(g, 'THEN', PX + 48, PY + 5, { color: PAL.snowShade });
  rect(g, PX + 6, PY + 12, 36, 36, s.lock > 0 ? PAL.red : PAL.gold);
  rect(g, PX + 8, PY + 14, 32, 32, '#eef0f4');
  if (s.queue[0]) drawPipe(g, PX + 8, PY + 14, s.queue[0], 2);
  for (let k = 1; k < 5 && k < s.queue.length; k++) {
    const x = PX + 48 + ((k - 1) % 2) * 22, y = PY + 12 + Math.floor((k - 1) / 2) * 20;
    rect(g, x, y, 18, 18, '#0d1630');
    rect(g, x + 1, y + 1, 16, 16, '#c9d3e0');
    drawPipe(g, x + 1, y + 1, s.queue[k]);
  }
  const hint = s.phase === 'count' ? 'X: FLOW NOW' : s.phase === 'flow' ? (s.fast ? 'FAST FLOW x2' : 'X: HURRY x2') : '';
  if (hint) text(g, hint, PX + PW / 2, PY + 55, { align: 'center', color: s.fast ? PAL.gold : PAL.sky });
  text(g, 'PIPES ' + s.placed, PX + PW / 2, PY + 64, { align: 'center', color: PAL.snowShade });

  rect(g, PX + 2, PY + PH - 20, PW - 4, 18, '#eef0f4');
  rect(g, PX + 2, PY + PH - 20, PW - 4, 1, '#ffffff');
  const spill = s.phase === 'spill' || s.end === 'spill';
  const cheer = s.phase === 'win' || s.end === 'clear';
  const frame = spill ? 'hurt' : cheer ? 'jump' : s.phase === 'flow' ? (Math.floor(t * 6) % 2 ? 'run1' : 'run2') : 'idle';
  const hop = cheer ? Math.round(Math.abs(Math.sin(t * 7)) * 6) : 0;
  drawLofi(g, PX + 10, PY + PH - 50 - hop, { frame, scale: 3 });
  drawWell(g, PX + PW - 40, PY + PH - 34, cheer, t, 2);
  const say = spill ? 'OH NO!' : cheer ? 'YAY!' : s.phase === 'flow' ? 'GO GO!' : 'BUILD!';
  const sx = PX + PW - 24, sw = textWidth(say) + 6;
  rect(g, sx - sw / 2, PY + 76, sw, 11, '#ffffff');
  rect(g, sx - 1, PY + 87, 3, 2, '#ffffff');
  text(g, say, sx, PY + 79, { align: 'center', color: spill ? PAL.red : PAL.ink });

  // bottom bar: the flow countdown
  rect(g, 0, 163, W, 17, '#0d1630');
  let label, frac, col;
  if (s.phase === 'count') {
    label = 'FLOW IN ' + Math.ceil(s.count / 60);
    frac = s.count / s.countMax;
    col = s.count < 180 && Math.floor(t * 6) % 2 ? PAL.red : PAL.gold;
  } else if (s.phase === 'flow') {
    label = s.fast ? 'FAST x2' : 'FLOWING';
    frac = s.head ? 1 - s.head.t / (s.fast ? FAST : s.fillT) : 0;
    col = WATER;
  } else if (cheer) { label = 'WELL!'; frac = 1; col = '#7cf0a8'; } else { label = spill ? 'SPILL' : 'TIME'; frac = 0; col = PAL.red; }
  text(g, label, 6, 169, { color: col });
  rect(g, 56, 166, 258, 10, '#3e76b6');
  rect(g, 57, 167, 256, 8, PAL.ink);
  rect(g, 57, 167, Math.round(256 * Math.max(0, Math.min(1, frac))), 8, col);
  if (s.phase === 'flow') for (let x = 57 + (Math.floor(t * 30) % 12); x < 311; x += 12) rect(g, x, 168, 3, 2, WATER_HI);
}

// ------------------------------------------------ the poster
function poster(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0b1230');
  gr.addColorStop(0.55, '#1d3f86');
  gr.addColorStop(1, '#3d7fd6');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.imageSmoothingEnabled = false;
  // stars and snow
  for (let k = 0; k < 70; k++) {
    const x = (k * 97 + 13) % w, y = (k * 57 + 29) % Math.floor(h * 0.75);
    rect(g, x, y, k % 5 ? 1 : 2, k % 5 ? 1 : 2, k % 3 ? 'rgba(255,255,255,0.6)' : '#ffffff');
  }
  const tile = 32, cols = w >= 280 ? 6 : 4, rows = 3;
  const mx = Math.round((w - (cols * tile + 70)) / 2), my = Math.round(h * 0.42);
  const wellX = mx + cols * tile + 4, wellY = my + 2 * tile + 16 - 44;
  // a sunburst from the well
  const cx = wellX + 32, cy = wellY + 40;
  g.save();
  g.globalAlpha = 0.16;
  g.fillStyle = '#9fe0ff';
  for (let k = 0; k < 28; k += 2) {
    const a0 = (k / 28) * Math.PI * 2, a1 = ((k + 1) / 28) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a0) * 900, cy + Math.sin(a0) * 900);
    g.lineTo(cx + Math.cos(a1) * 900, cy + Math.sin(a1) * 900);
    g.closePath();
    g.fill();
  }
  g.restore();
  // the title, chrome-striped
  const sc = Math.max(4, Math.min(11, Math.floor((w - 40) / 19), Math.floor(h / 34)));
  const ty = Math.round(h * 0.04);
  const title = (str, y, col, hi) => {
    text(g, str, w / 2 + 4, y + 4, { scale: sc, align: 'center', color: '#050a1c' });
    for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) {
      text(g, str, w / 2 + ox, y + oy, { scale: sc, align: 'center', color: PAL.ink });
    }
    text(g, str, w / 2, y, { scale: sc, align: 'center', color: col });
    g.save();
    g.beginPath();
    g.rect(0, y, w, sc * 2);
    g.clip();
    text(g, str, w / 2, y, { scale: sc, align: 'center', color: hi });
    g.restore();
  };
  title('WATER', ty, '#4cc2ff', '#d6f3ff');
  title('WORKS', ty + sc * 6, '#ffb347', '#ffe9a8');
  const tag = 'EVERY PIPE BRINGS WATER HOME.';
  const tsc = textWidth(tag, 2) <= w - 16 ? 2 : 1;
  text(g, tag, w / 2, ty + sc * 11 + 8, { scale: tsc, align: 'center', color: '#ffffff', shadow: PAL.ink });
  // snowy ground under the scene
  const ground = my + rows * tile + 6;
  rect(g, 0, ground, w, h - ground, '#eef0f4');
  rect(g, 0, ground, w, 3, '#ffffff');
  for (let x = 4; x < w; x += 23) rect(g, x, ground + 8 + (x % 3) * 9, 6, 2, '#c9d3e0');
  // the pipe maze: spring top-left, snaking down into the well
  const path = [];
  for (let y = 0; y < rows; y++) for (let k = 1; k < cols; k++) path.push([y % 2 ? cols - k : k, y]);
  rect(g, mx - 3, my - 3, cols * tile + 6, rows * tile + 6, PAL.ink);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    rect(g, mx + x * tile, my + y * tile, tile, tile, (x + y) % 2 ? '#e7edf5' : '#f6f8fb');
  }
  blit(g, sprite(ROCK_ROWS, ROCK_PAL, 'ww-rock'), mx, my + tile, { scale: 2 });
  blit(g, sprite(ICE_ROWS, ICE_PAL, 'ww-ice'), mx, my + 2 * tile, { scale: 2 });
  drawSpring(g, mx, my, 0.3, 2);
  const dirTo = (a, b) => (b[0] > a[0] ? DE : b[0] < a[0] ? DW : b[1] > a[1] ? DS : DN);
  path.forEach((p, k) => {
    const prev = k ? path[k - 1] : [0, 0];
    const mask = dirTo(p, prev) | (k === path.length - 1 ? DE : dirTo(p, path[k + 1]));
    const x = mx + p[0] * tile, y = my + p[1] * tile;
    drawPipe(g, x, y, mask, 2);
    for (const d of DIRS) if (mask & d) {
      seg(g, x, y, d, 0, 8, WATER, 2);
      seg(g, x, y, d, (k * 3) % 7, (k * 3) % 7 + 1, WATER_HI, 2);
    }
  });
  // the glowing well, with water leaping out of it
  g.save();
  const glow = g.createRadialGradient(cx, cy, 4, cx, cy, 70);
  glow.addColorStop(0, 'rgba(255,230,140,0.9)');
  glow.addColorStop(1, 'rgba(255,230,140,0)');
  g.fillStyle = glow;
  g.fillRect(cx - 70, cy - 70, 140, 140);
  g.restore();
  rect(g, mx + cols * tile, my + 2 * tile + 12, 8, 8, COP.dark);
  rect(g, mx + cols * tile, my + 2 * tile + 14, 8, 4, WATER);
  drawWell(g, wellX, wellY, true, 0.2, 4);
  for (let k = 0; k < 14; k++) {
    const a = -Math.PI / 2 + (k - 6.5) * 0.2, r = 22 + (k % 4) * 9;
    rect(g, cx + Math.cos(a) * r, wellY + 36 + Math.sin(a) * r, k % 3 ? 4 : 3, k % 3 ? 4 : 3, k % 2 ? WATER : WATER_HI);
  }
  // Lofi, cheering
  const sy = h - 42;
  const lsc = Math.max(3, Math.min(6, Math.floor(w / 60), Math.floor((sy - my - 40) / 16)));
  const ly = sy - 2 - 16 * lsc;
  drawLofi(g, Math.round(w * 0.12), ly, { frame: 'jump', scale: lsc });
  text(g, '$ $ $', Math.round(w * 0.12) + 8 * lsc, ly - 12, { scale: 2, align: 'center', color: WATER_HI });
  // the high-score strip
  rect(g, 0, sy, w, 28, PAL.ink);
  rect(g, 0, sy + 2, w, 24, PAL.gold);
  for (let x = -20; x < w; x += 20) rect(g, x + 10, sy + 2, 6, 24, '#ffe28a');
  const strip = 'HIGH SCORES ON SUI';
  const ssc = textWidth(strip, 2) <= w - 30 ? 2 : 1;
  text(g, strip, w / 2, sy + 14 - ssc * 2.5, { scale: ssc, align: 'center', color: PAL.ink });
  text(g, 'LOFI ARCADE * CLEAN WATER FOR ALL', w / 2, h - 9, { align: 'center', color: PAL.blueDark });
}

export default {
  id: 'water-works',
  name: 'WATER WORKS',
  tagline: 'Every pipe brings water home.',
  color: '#1e8fd0',
  accent: '#ffb347',
  cabinet: { shape: 'slant', deck: 'trackball' },
  controls: [
    { keys: '← ↑ → ↓', label: 'CURSOR' },
    { keys: 'Z / SPACE', label: 'PLACE' },
    { keys: 'X', label: 'FLOW' },
  ],
  maxScore: MAX_SCORE,
  maxTicks: CAP + 120, // the six-minute cap ends every round; a small margin

  create(random) {
    const s = { rnd: random, level: 1, score: 0, tick: 0, over: false, end: '', queue: [], hold: 0, bad: 0, pop: -1, popT: 0, placed: 0, bonus: 0 };
    startLevel(s);
    for (let k = 0; k < 5; k++) s.queue.push(draw1(s));
    return s;
  },

  step(s, input) {
    if (s.over) return;
    s.tick++;
    if (s.tick >= CAP) { s.over = true; if (!s.end) s.end = 'time'; return; }
    s.pt++;
    if (s.bad > 0) s.bad--;
    if (s.popT > 0) s.popT--;
    if (s.phase === 'spill') {
      if (s.pt >= 75) { s.over = true; s.end = 'spill'; }
      return;
    }
    if (s.phase === 'win') {
      if (s.pt < 120) return;
      if (s.level === LEVELS) { s.over = true; s.end = 'clear'; return; }
      s.level++;
      startLevel(s);
      return;
    }
    controls(s, input);
    if (s.phase === 'count') {
      if ((input.pressed & BTN.B) && s.count > 30) { // skip ahead, paid for the seconds saved
        s.score += Math.floor(s.count / 60) * 5;
        s.count = 0;
      } else s.count--;
      if (s.count <= 0) {
        s.phase = 'flow';
        s.head = { x: 0, y: s.sy, from: DW, out: DE, t: 0 };
      }
    } else if (s.phase === 'flow') {
      if (input.pressed & BTN.B) s.fast = 1;
      if (++s.head.t >= (s.fast ? FAST : s.fillT)) advance(s);
    }
  },

  over: (s) => s.over,
  score: (s) => s.score,
  draw,

  // a plodding player: walk the cursor along the shortest route, lay each
  // piece where it fits, dump the misfits off the route
  demo(s) {
    if (s.phase !== 'count' && s.phase !== 'flow') return 0;
    const steps = plan(s).filter(({ i, need }) => !s.fill[i] && !(s.cells[i] === PIPE && fits(s.pipe[i], need)));
    if (!steps.length) return s.tick % 20 === 0 ? BTN.B : 0;
    const q = s.queue[0];
    const onRoute = new Set(plan(s).map((p) => p.i));
    let target = steps.find((p) => fits(q, p.need) && !(s.head && at(s.head.x, s.head.y) === p.i));
    let ti = target ? target.i : -1;
    if (ti < 0) { // park the misfit on the nearest open snow
      let best = 1e9;
      for (let i = 0; i < COLS * ROWS; i++) {
        if (s.cells[i] !== EMPTY || onRoute.has(i)) continue;
        const dd = Math.abs((i % COLS) - s.cx) + Math.abs(Math.floor(i / COLS) - s.cy);
        if (dd < best) { best = dd; ti = i; }
      }
      if (ti < 0) ti = steps[steps.length - 1].i;
    }
    const tx = ti % COLS, ty = Math.floor(ti / COLS);
    if (tx === s.cx && ty === s.cy) return s.tick % 6 === 3 && s.lock === 0 ? BTN.A : 0;
    if (s.tick % 6 !== 0) return 0;
    if (tx !== s.cx) return tx > s.cx ? BTN.RIGHT : BTN.LEFT;
    return ty > s.cy ? BTN.DOWN : BTN.UP;
  },

  poster,
};
