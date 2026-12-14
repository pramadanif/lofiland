// Cave Tycoon's Crystal Rush, the rules: two minutes to dig as deep as you
// can down a mine shaft. LEFT / RIGHT / DOWN dig into the block that way
// (dirt breaks in one swing, stone in two, hard rock in three) or step into
// an open cell; UP climbs back up an open cell. Lofi falls into any hole
// beneath him. Crystals, amethyst, gold and the odd diamond are worth more
// the deeper they are. Boulders fall when the cell under them is dug out:
// a boulder on the head stuns Lofi and knocks some crystals out of the bag.
//
// A pure machine like the arcade cabinets (src/game/arcade/kit.js), so the
// score server replays the session from its seed and buttons before it signs.
import { BTN } from '../../arcade/kit.js';

export const W = 11; // cells across the shaft
export const SESSION = 120 * 60;
const SWING = 9; // steps between swings
const MOVE = 7; // steps to step or climb a cell
const FALL = 5; // steps to fall a cell
const STUN = 70;
// cell kinds
export const AIR = 0, DIRT = 1, STONE = 2, HARD = 3, CRYSTAL = 4, AMETHYST = 5, GOLD = 6, DIAMOND = 7, BOULDER = 8, BEDROCK = 9;
export const HITS = [0, 1, 2, 3, 1, 2, 2, 3, 0, 0];
export const VALUE = [0, 1, 2, 3, 10, 25, 60, 150, 0, 0];
export const NAMES = ['', 'dirt', 'stone', 'hard rock', 'crystal', 'amethyst', 'gold', 'diamond', 'boulder', 'bedrock'];

// the bonus for depth: +10% every 10 rows
export const depthMult = (row) => 10 + Math.floor(row / 10); // in tenths
// the best a session could do: a swing every SWING steps, every one a diamond at the deepest reachable row
const MAX_BLOCKS = Math.ceil(SESSION / SWING);
export const MAX_SCORE = MAX_BLOCKS * (Math.floor((VALUE[DIAMOND] * depthMult(MAX_BLOCKS)) / 10) + 20); // (+20: the biggest combo bonus)

// a new row of rock, harder and richer the deeper it is
function makeRow(s, row) {
  const out = new Array(W);
  for (let x = 0; x < W; x++) {
    if (x === 0 || x === W - 1) { out[x] = BEDROCK; continue; }
    const r = s.rnd(), d = Math.min(1, row / 120);
    let c = DIRT;
    if (r < 0.32 - d * 0.22) c = DIRT;
    else if (r < 0.62) c = STONE;
    else if (r < 0.72 + d * 0.08) c = HARD;
    else if (r < 0.84) c = CRYSTAL;
    else if (r < 0.9 + d * 0.02) c = row > 8 ? AMETHYST : CRYSTAL;
    else if (r < 0.95) c = row > 18 ? GOLD : STONE;
    else if (r < 0.958 + d * 0.012) c = row > 30 ? DIAMOND : HARD;
    else c = row > 4 ? BOULDER : DIRT;
    out[x] = c;
  }
  return out;
}

const cell = (s, x, y) => (y < 0 ? AIR : x < 0 || x >= W ? BEDROCK : (s.grid[y] ?? BEDROCK_ROW)[x]);
const BEDROCK_ROW = new Array(W).fill(BEDROCK);
function ensure(s, y) { while (s.grid.length <= y + 12) s.grid.push(makeRow(s, s.grid.length)); }

export default {
  id: 'cave-tycoon',
  name: 'CAVE TYCOON',
  maxScore: MAX_SCORE,
  maxTicks: SESSION + 60,

  create(random) {
    const s = { rnd: random, tick: 0, time: SESSION, score: 0, grid: [], x: Math.floor(W / 2), y: -1, depth: 0,
      act: 0, actKind: '', tx: 0, ty: 0, hits: 0, stun: 0, falling: [], combo: 0, bag: [0, 0, 0, 0, 0, 0, 0, 0], event: null, events: [], done: false };
    ensure(s, 0);
    // the shaft opens under the mine's entrance
    s.grid[0][s.x] = DIRT;
    return s;
  },

  step(s, input) {
    if (s.done) return;
    s.tick++;
    s.events = [];
    s.event = null;
    const ev = (e) => { s.events.push(e); s.event = e; };
    if (--s.time <= 0) { s.done = true; ev('end'); return; }
    ensure(s, Math.max(0, s.y));

    // boulders whose cell below has opened up drop, a cell at a time
    for (let i = s.falling.length - 1; i >= 0; i--) {
      const b = s.falling[i];
      if (--b.t > 0) continue;
      if (cell(s, b.x, b.y + 1) === AIR && !(b.x === s.x && b.y + 1 === s.y)) {
        s.grid[b.y][b.x] = AIR;
        b.y++;
        ensure(s, b.y);
        s.grid[b.y][b.x] = BOULDER;
        b.t = FALL;
      } else {
        if (b.x === s.x && b.y + 1 === s.y && s.stun === 0) {
          // on Lofi's head: stunned, and crystals spill out of the bag
          s.stun = STUN;
          const lost = Math.min(s.score, 40 + Math.floor(s.score / 20));
          s.score -= lost;
          s.combo = 0;
          ev('bonk');
        }
        s.falling.splice(i, 1);
      }
    }
    if (s.stun > 0) { s.stun--; return; }

    // falling into a hole
    if (s.act === 0 && s.y >= 0 && cell(s, s.x, s.y + 1) === AIR) { s.act = FALL; s.actKind = 'fall'; s.tx = s.x; s.ty = s.y + 1; }
    if (s.act > 0) {
      if (--s.act === 0) {
        if (s.actKind !== 'swing') {
          s.x = s.tx;
          s.y = s.ty;
          if (s.y > s.depth) { s.depth = s.y; ev('deeper'); }
          if (s.actKind === 'fall') ev('land');
        }
      }
      return;
    }

    // a direction: dig the block that way, or step into the open cell
    const h = input.held;
    let dx = 0, dy = 0;
    if (h & BTN.DOWN) dy = 1;
    else if (h & BTN.LEFT) dx = -1;
    else if (h & BTN.RIGHT) dx = 1;
    else if (h & BTN.UP) dy = -1;
    if (!dx && !dy) return;
    const nx = s.x + dx, ny = s.y + dy;
    if (dy === -1 && s.y <= -1) return; // already at the surface
    const c = cell(s, nx, ny);
    if (c === BEDROCK) return;
    if (c === AIR) {
      if (dy === -1 && cell(s, s.x, s.y + 1) === AIR) return; // can't climb from mid-air
      s.act = MOVE; s.actKind = 'move'; s.tx = nx; s.ty = ny;
      ev('step');
      return;
    }
    if (c === BOULDER) return; // too heavy to dig: go round
    // a swing at the block
    if (s.tx !== nx || s.ty !== ny || s.actKind !== 'swing') s.hits = 0;
    s.tx = nx; s.ty = ny; s.actKind = 'swing'; s.act = SWING;
    s.hits++;
    ev('swing');
    if (s.hits >= HITS[c]) {
      s.grid[ny][nx] = AIR;
      s.hits = 0;
      s.actKind = '';
      const v = VALUE[c];
      if (v > 3) { s.combo++; s.bag[c]++; } else if (v) s.bag[c]++;
      const pts = Math.floor((v * depthMult(Math.max(0, ny))) / 10) + (v > 3 ? Math.min(20, s.combo) : 0);
      s.score += pts;
      s.lastGain = { kind: c, pts, x: nx, y: ny };
      ev(v > 3 ? 'gem' : 'break');
      // anything resting on the cell just emptied may come down
      if (cell(s, nx, ny - 1) === BOULDER && ny - 1 >= 0) s.falling.push({ x: nx, y: ny - 1, t: 30 });
    }
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // dig down, sideways round boulders and bedrock, grab gems beside you
  demo(s) {
    if (s.act || s.stun) return 0;
    const below = cell(s, s.x, s.y + 1);
    for (const d of [-1, 1]) if (VALUE[cell(s, s.x + d, s.y)] > 3) return d < 0 ? BTN.LEFT : BTN.RIGHT;
    if (below !== BOULDER && below !== BEDROCK && !(cell(s, s.x, s.y - 1) === BOULDER)) return BTN.DOWN;
    return s.x < W / 2 ? BTN.RIGHT : BTN.LEFT;
  },
};
