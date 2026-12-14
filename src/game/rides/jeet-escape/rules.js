// Jeet Escape, the rules: a tile-by-tile stealth breakout from the mountain
// prison, eight rooms in a row. Jeet moves one tile per press (holding a
// direction keeps walking); a fresh tap is a careful tiptoe, slower but
// silent, and so is walking with B held. Penguin guards walk fixed patrol
// scripts with a torch that lights a cone of tiles in front of them (walls,
// crates and shut doors block it; bars don't); searchlights sweep the same
// way until their power lever is pulled. Being seen, bumping a guard or
// stomping next to a sleeping one is a short "!" and then the room starts
// over (not the run). Keys open their doors, levers lift gates or kill the
// searchlights, crates push like Sokoban, vents pop out of their twin.
//
// The same pure machine as an arcade cabinet (src/game/arcade/kit.js:
// create / step / over / score), so the score server replays the session
// from its seed and buttons before it signs the score. Plain data and
// integer arithmetic only: no DOM, no clock, no Math.random.
import { BTN } from '../../arcade/kit.js';
import { LEVELS, ROUTES } from './levels.js';

export { LEVELS, ROUTES };
export const SESSION = 6 * 60 * 60; // a hard six-minute cap, in steps
export const WALK = 9, TIPTOE = 15, PUSH = 12; // steps per tile
export const ENTER = 60, RESET = 40, SEEN = 50, CLEAR = 120, END = 150; // phase lengths, in steps
export const DIR = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const DIRS = BTN.UP | BTN.DOWN | BTN.LEFT | BTN.RIGHT;
const ORDER = [[BTN.UP, 0, -1], [BTN.DOWN, 0, 1], [BTN.LEFT, -1, 0], [BTN.RIGHT, 1, 0]];

// ------------------------------------------------ scoring
// a cleared room: BASE, plus up to TIME_MAX for beating the room's par (the
// whole TIME_MAX only at zero steps, so it is never quite reached), plus CLEAN
// if nobody caught Jeet in it, minus CATCH per catch, never under FLOOR.
// Escaping all eight: RUN, plus a step of the clock left per LEFT_DIV, plus
// FLAWLESS if Jeet was never caught at all.
export const BASE = 1000, TIME_MAX = 500, CLEAN = 300, CATCH = 75, FLOOR = 250;
export const RUN = 2000, LEFT_DIV = 12, FLAWLESS = 1500;
// The most a session can score: every room at its ceiling (BASE + TIME_MAX +
// CLEAN = 1800, and a room scores nothing until it is cleared, once), then
// the run bonus with the whole clock still left (SESSION / LEFT_DIV = 1800)
// and no catches: 8 * 1800 + 2000 + 1800 + 1500 = 19700. Real runs land far
// lower, since every room takes time and the clock only runs down.
export const MAX_SCORE = LEVELS.length * (BASE + TIME_MAX + CLEAN) + RUN + Math.floor(SESSION / LEFT_DIV) + FLAWLESS;

export const roomScore = (par, ticks, caught) =>
  Math.max(FLOOR, BASE + Math.floor((TIME_MAX * Math.max(0, par - ticks)) / par) + (caught === 0 ? CLEAN : 0) - CATCH * caught);
export const starsOf = (par, ticks, caught) => 1 + (caught === 0 ? 1 : 0) + (ticks <= par ? 1 : 0);

// ------------------------------------------------ tiles
// # wall   . floor   E exit   a b c keys   A B C their doors   = gate (bars)
// _ open gate   L gate lever (l pulled)   P power lever (p pulled)
// @ searchlight (% switched off)   o crate   v w vents (twins)
// in the level maps only: S start, g guard, Z sleeping guard
export const walkable = (ch) => ch === '.' || ch === '_' || ch === 'E' || ch === 'a' || ch === 'b' || ch === 'c' || ch === 'v' || ch === 'w';
export const opaque = (ch) => ch === '#' || ch === 'o' || ch === 'A' || ch === 'B' || ch === 'C' || ch === 'E';
const guardFloor = (ch) => ch === '.' || ch === '_' || ch === 'a' || ch === 'b' || ch === 'c' || ch === 'v' || ch === 'w';

/**
 * Does a torch at (ox, oy) facing (fx, fy) with range r light the tile (tx, ty)?
 * The cone is one tile wide right in front, three wide from two tiles out:
 * 1-3-3-3... Sight runs along the centre line and steps sideways halfway out,
 * and anything opaque on the way stops it.
 */
export function lit(g, W, ox, oy, fx, fy, r, tx, ty) {
  const rx = tx - ox, ry = ty - oy;
  const d = rx * fx + ry * fy;
  if (d < 1 || d > r) return false;
  const sx = -fy, sy = fx; // the torch's right-hand side
  const o = rx * sx + ry * sy;
  const w = d >= 2 ? 1 : 0;
  if (o < -w || o > w) return false;
  if (opaque(g[ty * W + tx])) return false;
  for (let k = 1; k < d; k++) {
    const lat = 2 * k >= d ? o : 0;
    const cx = ox + fx * k + sx * lat, cy = oy + fy * k + sy * lat;
    if (opaque(g[cy * W + cx])) return false;
  }
  return true;
}

// ------------------------------------------------ rooms
function loadRoom(s, k, keepClock) {
  const L = LEVELS[k];
  const W = L.map[0].length, H = L.map.length;
  const g = [];
  const guards = [], lights = [], sleepers = [];
  let gi = 0, li = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let ch = L.map[y][x];
      if (ch === 'S') { s.j = { x, y, px: x, py: y, fx: 0, fy: 1, mv: 0, dur: 1, sneak: 0, push: 0, buf: 0, use: 0, last: 0, arrive: 0 }; ch = '.'; }
      else if (ch === 'g') {
        const c = L.guards[gi++];
        const [fx, fy] = DIR[c.f];
        guards.push({ x, y, px: x, py: y, fx, fy, i: 0, t: c.v, v: c.v, r: c.r, sc: c.s, stuck: 0 });
        ch = '.';
      } else if (ch === 'Z') { sleepers.push({ x, y }); ch = '.'; }
      else if (ch === '@') {
        const c = L.lights[li++];
        const [fx, fy] = DIR[c.s[0]];
        lights.push({ x, y, fx, fy, i: 0, t: c.v, v: c.v, r: c.r, sc: c.s });
      }
      g.push(ch);
    }
  }
  s.W = W;
  s.H = H;
  s.g = g;
  s.guards = guards;
  s.lights = lights;
  s.sleepers = sleepers;
  s.keys = '';
  s.who = null;
  if (!keepClock) { s.room = k; s.rt = 0; s.rc = 0; }
}

const guardAt = (s, x, y) => {
  for (let i = 0; i < s.guards.length; i++) if (s.guards[i].x === x && s.guards[i].y === y) return i;
  return -1;
};
const sleeperAt = (s, x, y) => {
  for (let i = 0; i < s.sleepers.length; i++) if (s.sleepers[i].x === x && s.sleepers[i].y === y) return i;
  return -1;
};

const PRIO = { step: 1, bump: 1, tiptoe: 1, push: 3, lever: 4, key: 4, door: 4, vent: 4, gate: 4, nope: 1, seen: 8, caught: 8, go: 6, room: 9, escape: 10, time: 10 };
const emit = (s, e) => {
  if (!s.event || PRIO[e] >= PRIO[s.event]) s.event = e;
  s.events++;
};

function spotted(s, kind, i) {
  if (s.phase !== 'play') return;
  s.phase = 'seen';
  s.t = 0;
  s.who = { kind, i };
  emit(s, 'seen');
}

function clearRoom(s) {
  const L = LEVELS[s.room];
  const pts = roomScore(L.par, s.rt, s.rc);
  const stars = starsOf(L.par, s.rt, s.rc);
  s.score += pts;
  s.rooms.push({ points: pts, stars, caught: s.rc, ticks: s.rt });
  s.phase = 'clear';
  s.t = 0;
  if (s.room === LEVELS.length - 1) {
    s.bonus = RUN + Math.floor(s.time / LEFT_DIV) + (s.caught === 0 ? FLAWLESS : 0);
    s.score += s.bonus;
    s.escaped = true;
    s.phase = 'end';
    emit(s, 'escape');
  } else emit(s, 'room');
}

// ------------------------------------------------ Jeet
function tryMove(s, dx, dy, sneak) {
  const j = s.j, W = s.W, g = s.g;
  j.fx = dx;
  j.fy = dy;
  const nx = j.x + dx, ny = j.y + dy, ni = ny * W + nx;
  const ch = g[ni];
  if (guardAt(s, nx, ny) >= 0) { spotted(s, 'bump', guardAt(s, nx, ny)); return; }
  const z = sleeperAt(s, nx, ny);
  if (z >= 0) { spotted(s, 'sleeper', z); return; }
  let push = 0;
  if (ch === 'o') {
    // a crate slides onto bare floor only, never into a guard
    const bx = nx + dx, by = ny + dy, bi = by * W + bx;
    const bc = g[bi];
    if (!(bc === '.' || bc === '_') || guardAt(s, bx, by) >= 0 || sleeperAt(s, bx, by) >= 0) { emit(s, 'bump'); return; }
    g[bi] = 'o';
    g[ni] = '.';
    push = 1;
  } else if ((ch === 'A' || ch === 'B' || ch === 'C') && s.keys.indexOf(ch.toLowerCase()) >= 0) {
    const k = s.keys.indexOf(ch.toLowerCase());
    s.keys = s.keys.slice(0, k) + s.keys.slice(k + 1);
    g[ni] = '.';
    emit(s, 'door');
  } else if (!walkable(ch)) { emit(s, 'bump'); return; }
  j.px = j.x;
  j.py = j.y;
  j.x = nx;
  j.y = ny;
  j.sneak = sneak ? 1 : 0;
  j.push = push;
  j.dur = push ? PUSH + (sneak ? 4 : 0) : sneak ? TIPTOE : WALK;
  j.mv = j.dur;
  j.arrive = 1;
  emit(s, push ? 'push' : sneak ? 'tiptoe' : 'step');
  // stomping (not tiptoeing) right next to a sleeping guard wakes him up
  if (!sneak) {
    for (let i = 0; i < s.sleepers.length; i++) {
      const z2 = s.sleepers[i];
      if (Math.abs(z2.x - nx) <= 1 && Math.abs(z2.y - ny) <= 1) { spotted(s, 'sleeper', i); return; }
    }
  }
}

function tryLever(s) {
  const j = s.j, W = s.W, g = s.g;
  // the tile Jeet faces first, then the others round him
  const cand = [[j.fx, j.fy], [0, -1], [1, 0], [0, 1], [-1, 0]];
  for (const [dx, dy] of cand) {
    const i = (j.y + dy) * W + (j.x + dx), ch = g[i];
    if (ch === 'L') {
      g[i] = 'l';
      for (let k = 0; k < g.length; k++) if (g[k] === '=') g[k] = '_';
      j.fx = dx; j.fy = dy;
      emit(s, 'lever');
      return;
    }
    if (ch === 'P') {
      g[i] = 'p';
      for (let k = 0; k < g.length; k++) if (g[k] === '@') g[k] = '%';
      j.fx = dx; j.fy = dy;
      emit(s, 'lever');
      return;
    }
  }
  emit(s, 'nope');
}

function arrive(s) {
  const j = s.j, W = s.W, g = s.g;
  const i = j.y * W + j.x, ch = g[i];
  if (ch === 'a' || ch === 'b' || ch === 'c') { s.keys += ch; g[i] = '.'; emit(s, 'key'); }
  else if (ch === 'v' || ch === 'w') {
    for (let k = 0; k < g.length; k++) {
      if (k !== i && g[k] === ch) {
        j.x = k % W; j.y = (k - j.x) / W; j.px = j.x; j.py = j.y;
        emit(s, 'vent');
        if (guardAt(s, j.x, j.y) >= 0) spotted(s, 'bump', guardAt(s, j.x, j.y));
        break;
      }
    }
  } else if (ch === 'E') clearRoom(s);
}

function jeet(s, input) {
  const j = s.j;
  const pressed = input.pressed, held = input.held;
  if (j.mv > 0) {
    j.mv--;
    // a tap while still moving is kept for the next step
    if (pressed & DIRS) j.buf = pressed & DIRS;
    if (pressed & BTN.A) j.use = 1;
    if (j.mv > 0) return;
  }
  if (j.arrive) { j.arrive = 0; arrive(s); if (s.phase !== 'play') return; }
  if ((pressed & BTN.A) || j.use) { j.use = 0; j.buf = 0; tryLever(s); return; }
  // a fresh tap (or one kept from mid-step) is a tiptoe; holding keeps walking
  let mask = 0, sneak = (held & BTN.B) !== 0;
  if (j.buf) { mask = j.buf; sneak = true; j.buf = 0; }
  else if (pressed & DIRS) { mask = pressed & DIRS; sneak = true; }
  else if (held & DIRS) mask = (held & j.last) ? j.last : held & DIRS;
  if (!mask) return;
  for (const [b, dx, dy] of ORDER) {
    if (mask & b) { j.last = b; tryMove(s, dx, dy, sneak); return; }
  }
}

// ------------------------------------------------ guards and lights
function guards(s) {
  const j = s.j;
  for (let gi = 0; gi < s.guards.length; gi++) {
    const q = s.guards[gi];
    if (--q.t > 0) continue;
    q.t = q.v;
    q.px = q.x;
    q.py = q.y;
    const c = q.sc[q.i];
    if (c === 'U' || c === 'D' || c === 'L' || c === 'R') {
      const [dx, dy] = DIR[c];
      q.fx = dx; q.fy = dy;
      const nx = q.x + dx, ny = q.y + dy;
      if (nx === j.x && ny === j.y) { spotted(s, 'bump', gi); return; }
      if (!guardFloor(s.g[ny * s.W + nx]) || guardAt(s, nx, ny) >= 0 || sleeperAt(s, nx, ny) >= 0) { q.stuck = 1; continue; }
      q.stuck = 0;
      q.x = nx; q.y = ny;
    } else if (c === 'u' || c === 'd' || c === 'l' || c === 'r') {
      const [dx, dy] = DIR[c.toUpperCase()];
      q.fx = dx; q.fy = dy;
      q.stuck = 0;
    }
    q.i = (q.i + 1) % q.sc.length;
  }
  for (const L of s.lights) {
    if (--L.t > 0) continue;
    L.t = L.v;
    L.i = (L.i + 1) % L.sc.length;
    const [fx, fy] = DIR[L.sc[L.i]];
    L.fx = fx; L.fy = fy;
  }
}

function look(s) {
  const j = s.j, g = s.g, W = s.W;
  for (let i = 0; i < s.guards.length; i++) {
    const q = s.guards[i];
    if (lit(g, W, q.x, q.y, q.fx, q.fy, q.r, j.x, j.y)) { spotted(s, 'guard', i); return; }
  }
  for (let i = 0; i < s.lights.length; i++) {
    const L = s.lights[i];
    if (g[L.y * W + L.x] === '@' && lit(g, W, L.x, L.y, L.fx, L.fy, L.r, j.x, j.y)) { spotted(s, 'light', i); return; }
  }
}

/** is anything about to see Jeet? the nearest guard's distance, in tiles (for the sweat) */
export function nearest(s) {
  let best = 99;
  for (const q of s.guards) best = Math.min(best, Math.abs(q.x - s.j.x) + Math.abs(q.y - s.j.y));
  return best;
}

export const maxTicks = SESSION + 600;

// ------------------------------------------------ the demo player's helpers
const BIT = { L: BTN.LEFT, R: BTN.RIGHT, U: BTN.UP, D: BTN.DOWN, A: BTN.A, B: BTN.B, '.': 0 };
const ROUTE_MASKS = ROUTES.map((str) => {
  const out = [];
  for (const tok of str.split(' ')) {
    let mask = 0, i = 0;
    while (i < tok.length && BIT[tok[i]] !== undefined) mask |= BIT[tok[i++]];
    for (let n = Number(tok.slice(i)); n > 0; n--) out.push(mask);
  }
  return out;
});
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// will (x, y) be lit or walked into on the next beat?
function threatened(s, x, y) {
  const { g, W } = s;
  for (const q of s.guards) {
    if (lit(g, W, q.x, q.y, q.fx, q.fy, q.r + 1, x, y)) return true;
    const c = q.sc[q.i], d = DIR[c.toUpperCase()];
    if (!d) continue;
    const nx = c === c.toUpperCase() ? q.x + d[0] : q.x, ny = c === c.toUpperCase() ? q.y + d[1] : q.y;
    if (nx === x && ny === y) return true;
    if (lit(g, W, nx, ny, d[0], d[1], q.r + 1, x, y)) return true;
  }
  for (const L of s.lights) {
    if (g[L.y * W + L.x] !== '@') continue;
    const d = DIR[L.sc[(L.i + 1) % L.sc.length]];
    if (lit(g, W, L.x, L.y, L.fx, L.fy, L.r, x, y) || lit(g, W, L.x, L.y, d[0], d[1], L.r, x, y)) return true;
  }
  return false;
}
function walker(s) {
  const { W, H, g, j } = s;
  const near = (x, y) => s.sleepers.some((z) => Math.abs(z.x - x) <= 1 && Math.abs(z.y - y) <= 1);
  const go = (dx, dy, x, y) => (near(x, y) ? BTN.B : 0) | (dx < 0 ? BTN.LEFT : dx > 0 ? BTN.RIGHT : dy < 0 ? BTN.UP : BTN.DOWN);
  if (j.mv > 1) return j.sneak ? BTN.B | j.last : j.last; // keep walking
  for (const [dx, dy] of N4) {
    const ch = g[(j.y + dy) * W + j.x + dx];
    if (ch === 'L' || ch === 'P') return s.tick % 2 ? BTN.A : 0;
  }
  const pass = (i) => {
    const ch = g[i], x = i % W, y = (i - x) / W;
    if (guardAt(s, x, y) >= 0 || sleeperAt(s, x, y) >= 0) return false;
    if (walkable(ch)) return true;
    return (ch === 'A' || ch === 'B' || ch === 'C') && s.keys.indexOf(ch.toLowerCase()) >= 0;
  };
  const goal = (i) => {
    const ch = g[i];
    if (ch === 'E' || ch === 'a' || ch === 'b' || ch === 'c') return true;
    const x = i % W, y = (i - x) / W;
    for (const [dx, dy] of N4) { const c2 = g[(y + dy) * W + x + dx]; if (c2 === 'L' || c2 === 'P') return true; }
    return false;
  };
  const from = new Array(W * H).fill(-1);
  const start = j.y * W + j.x;
  from[start] = start;
  const queue = [start];
  let found = -1;
  for (let h = 0; h < queue.length && found < 0; h++) {
    const i = queue[h], x = i % W, y = (i - x) / W;
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || from[n] >= 0 || !pass(n)) continue;
      from[n] = i;
      if (goal(n)) { found = n; break; }
      queue.push(n);
    }
  }
  if (found < 0) return 0;
  let st = found;
  while (from[st] !== start) st = from[st];
  const sx = st % W, sy = (st - sx) / W;
  if (!threatened(s, sx, sy)) return go(sx - j.x, sy - j.y, sx, sy);
  if (!threatened(s, j.x, j.y)) return 0;
  // back off to any safe tile beside it
  for (const [dx, dy] of N4) {
    const nx = j.x + dx, ny = j.y + dy;
    if (pass(ny * W + nx) && !threatened(s, nx, ny)) return go(dx, dy, nx, ny);
  }
  return 0;
}

export default {
  id: 'jeet-escape',
  name: 'JEET ESCAPE',
  maxScore: MAX_SCORE,
  maxTicks,

  // opts.room: start in a later room (tests and the solver only)
  create(random, opts = {}) {
    const s = {
      rnd: random, tick: 0, time: SESSION, score: 0, phase: 'enter', t: 0,
      room: 0, rt: 0, rc: 0, caught: 0, rooms: [], bonus: 0, escaped: false,
      W: 0, H: 0, g: [], j: null, guards: [], lights: [], sleepers: [], keys: '', who: null,
      event: null, events: 0, done: false,
    };
    loadRoom(s, opts.room || 0, false);
    return s;
  },

  step(s, input) {
    if (s.done) return;
    s.tick++;
    s.t++;
    s.event = null;
    if (s.time > 0) s.time--;
    if (s.time <= 0) { s.done = true; emit(s, 'time'); return; }
    switch (s.phase) {
      case 'enter':
        s.rt++;
        if (s.t >= ENTER) { s.phase = 'play'; s.t = 0; emit(s, 'go'); }
        break;
      case 'reset':
        s.rt++;
        if (s.t >= RESET) { s.phase = 'play'; s.t = 0; emit(s, 'go'); }
        break;
      case 'play':
        s.rt++;
        jeet(s, input);
        if (s.phase === 'play') guards(s);
        if (s.phase === 'play') look(s);
        break;
      case 'seen':
        s.rt++;
        if (s.t >= SEEN) {
          s.caught++;
          s.rc++;
          loadRoom(s, s.room, true);
          s.phase = 'reset';
          s.t = 0;
          emit(s, 'caught');
        }
        break;
      case 'clear':
        if (s.t >= CLEAR) { loadRoom(s, s.room + 1, false); s.phase = 'enter'; s.t = 0; }
        break;
      case 'end':
        if (s.t >= END) s.done = true;
        break;
    }
    if (s.tick >= maxTicks - 1) s.done = true;
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // attract mode / tests: plays the room's known route (levels.js ROUTES)
  // from the first play step, and after a slip a careful BFS walker takes
  // over: it heads for a key, a lever or the exit, waits while the next tile
  // is about to be lit, backs off when its own tile is, tiptoes by sleepers.
  demo(s) {
    if (s.phase !== 'play') return 0;
    const r = ROUTE_MASKS[s.room];
    if (r && s.t < r.length) return r[s.t];
    return walker(s);
  },
};
