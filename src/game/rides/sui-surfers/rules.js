// SUI Surfers, the rules: a three-minute board run down the snowy railway
// to the village at the end of the line. Lofi rides on his own and keeps
// speeding up; LEFT / RIGHT switch between the three tracks, UP (or A)
// jumps, DOWN ducks (and slams back down in the air). Parked trains block a
// track, but a ramp up the back of one puts him on the roofs, where he can
// hop from train to train; steam trains roll in head-on along a track;
// low barriers are jumped, high ones ducked, fallen pines and crevasses
// cross every track. They come in fair patterns spaced by the speed he'll
// have when he gets there; kickers launch big air, rails grind, Sui drops
// are the points, a magnet pulls them in and a golden board shields one hit
// and doubles them. Three hearts; reach the village for a bonus per heart.
//
// It's the same kind of pure machine as an arcade cabinet (src/game/arcade/
// kit.js: create / step / over / score), so the score server replays the
// session from its seed and buttons before signing the score. Only + - * /,
// Math.floor/abs/min/max/sqrt/sign here, and only the seeded random.
import { BTN } from '../../arcade/kit.js';

export const SESSION = 180 * 60; // three minutes down the canyon, in steps
export const LANE = 2.2; // metres between lane centres; lane 0 is on the left (-x)
const LANE_T = 9; // steps to slide across one lane

// speed, in metres per step: it ramps up for 2.5 minutes, then holds
export const V0 = 0.24, V1 = 0.46;
const RAMP_T = 150 * 60, ACC = (V1 - V0) / RAMP_T;
export const speedAt = (tick) => (tick >= RAMP_T ? V1 : V0 + ACC * tick);

// the village sits where a run that never stops is when the clock hits 0
// (summed exactly the way step() moves, so the two agree to the last bit)
export const D_END = (() => { let z = 0; for (let t = 1; t <= SESSION; t++) z += speedAt(t); return z; })();

// bodies and physics (metres, steps)
export const G = 0.0098, JUMP_VY = 0.18, RAMP_VY = 0.235, SLAM_VY = -0.32;
export const STAND_H = 1.6, DUCK_H = 0.75, DUCK_T = 36, INV_T = 90;
export const BLOCK_H = 1.1, BLOCK_D = 1.2, LOG_H = 0.75, LOG_D = 0.8, ARCH_Y = 1.15, ARCH_D = 1.0, WALL_H = 4.5;
export const RAMP_H = 0.8, RAMP_L = 3.2, RAIL_TOP = 0.6, KICK_L = 1.8, GAP_L = 5;
// trains: a carriage is CAR_L long, the roof is TRAIN_H up; a ramp of ROOF_L climbs to it;
// a steam train wakes WAKE metres before Lofi reaches it and rolls toward him
export const TRAIN_H = 2.6, CAR_L = 7.6, LOCO_L = 7.6, ROOF_L = 6.4, WAKE = 70; // every train is a line of tank engines, CAR_L each
const ROOF_HALF = 1.05, ROOF_STEP = 0.5; // how far off a roof's centre line the board still stands on it, and how far below its edge he still gets up onto it
const HALF = 0.4; // Lofi's half length along the track
const LAT = 1.25, LAT_RAIL = 0.65; // lateral overlap: a lane obstacle vs Lofi, a thin rail vs Lofi

// points
export const DROP_PTS = 5, HEART_BONUS = 500, GRIND_PTS = 2, LONG_GRIND = 40, LONG_GRIND_BONUS = 25;
export const BIG_AIR = 45, HUGE_AIR = 70, BIG_AIR_BONUS = 25, HUGE_AIR_BONUS = 60;
export const MAGNET_T = 600, GOLD_T = 480;
const DROP_DZ = 2.0; // no two drops closer than this along the track (any lanes): it bounds the drop total
const AHEAD = 175; // how far ahead the canyon is laid out (the fog hides the edge)
const DEAD_T = 80, FIN_T = 100; // steps of crash / glide into the village after the run

// the longest air: off a ramp lip, falling all the way to the snow
const AIR_MAX = (() => { let y = RAMP_H, vy = RAMP_VY, n = 0; while (y > 0) { vy -= G; y += vy; n++; } return n + 1; })();

export const MAX_TICKS = SESSION + 120; // the run, the finish glide (100) and a margin
// The most a perfect run can score, a true upper bound:
// - distance: the score counts metres only while alive and before the finish, so <= D_END;
// - drops: every drop is at least DROP_DZ further down the track than the one before
//   (enforced in addDrop), none are collected past the village (z <= D_END + 1.2 reach),
//   so at most floor((D_END + 1.2) / DROP_DZ) + 1 of them, each worth at most 2x (golden board);
// - tricks: grinds and airs never overlap in time and each pays for its own steps: a grind
//   of k steps pays 2k (+25 if k >= 40), so <= 2 + 25/40 per step; an air of k >= 45 steps
//   pays k + 25 (k + 60 if k >= 70), so <= 1 + 60/70 per step. Every step of the session
//   at the larger rate (2.625) is a bound;
// - the finish bonus: at most 3 hearts.
const TRICK_RATE = Math.max(GRIND_PTS + LONG_GRIND_BONUS / LONG_GRIND, 1 + BIG_AIR_BONUS / BIG_AIR, 1 + HUGE_AIR_BONUS / HUGE_AIR);
export const MAX_SCORE = Math.floor(D_END)
  + (Math.floor((D_END + 1.2) / DROP_DZ) + 1) * 2 * DROP_PTS
  + Math.ceil(TRICK_RATE * MAX_TICKS)
  + 3 * HEART_BONUS;
export { AIR_MAX };

// ------------------------------------------------ laying out the canyon
const laneX = (lane) => (lane - 1) * LANE;
// the speed Lofi will have at distance z (v = sqrt(v0² + 2az) while ramping), plus a margin
const vAt = (z) => Math.min(V1, Math.sqrt(V0 * V0 + 2 * ACC * z)) + 0.01;
const pickInt = (s, n) => Math.floor(s.rnd() * n);

function addObs(s, t, lane, z0, len, h = 0, vz = 0) {
  const o = { id: s.nextId++, t, lane, x: lane < 0 ? 0 : laneX(lane), z0, z1: z0 + len, h, hit: 0, broke: 0, side: 0, vz, wake: vz ? z0 - WAKE : 0 };
  s.obs.push(o);
  return o;
}
function addDrop(s, lane, z, y) {
  if (z < s.lastDropZ + DROP_DZ || z > D_END - 4) return;
  s.lastDropZ = z;
  s.items.push({ id: s.nextId++, k: 'drop', lane, x: laneX(lane), z, y, got: 0 });
}
function addPower(s, k, lane, z) {
  s.items.push({ id: s.nextId++, k, lane, x: laneX(lane), z, y: 1.0, got: 0 });
}
const dropLine = (s, lane, z0, z1, y = 0.9) => { for (let z = z0; z <= z1; z += 2.4) addDrop(s, lane, z, y); };
// drops along a flight: taking off at zTake with vy from height y0, at speed v
function dropArc(s, lane, zTake, vy0, y0, v, steps) {
  let y = y0, vy = vy0;
  for (let n = 1; n <= steps; n++) {
    vy -= G;
    y += vy;
    if (y < 0) break;
    if (n % 6 === 0) addDrop(s, lane, zTake + n * v, y + 0.85);
  }
}
const otherLane = (s, a, b = -1) => { let l; do l = pickInt(s, 3); while (l === a || l === b); return l; };
// a parked train of n carriages in a lane, maybe with a ramp up its back; returns where it ends
function parked(s, lane, z0, n, ramp) {
  const len = n * CAR_L;
  if (ramp) {
    addObs(s, 'ramp', lane, z0, ROOF_L, TRAIN_H);
    addObs(s, 'train', lane, z0 + ROOF_L, len, TRAIN_H);
    dropLine(s, lane, z0 + ROOF_L + 1.5, z0 + ROOF_L + len - 1, TRAIN_H + 0.9);
    return z0 + ROOF_L + len;
  }
  addObs(s, 'train', lane, z0, len, TRAIN_H);
  return z0 + len;
}

// one stretch of canyon from s.genZ; returns where it ends and the steps of room it needs after
function pattern(s) {
  const z0 = s.genZ, v = vAt(z0), prog = Math.min(1, z0 / D_END);
  // a power-up on its own clear stretch every few hundred metres
  if (z0 >= s.nextPower) {
    s.nextPower = z0 + 520 + s.rnd() * 420;
    const lane = pickInt(s, 3);
    dropLine(s, lane, z0, z0 + 12);
    addPower(s, s.rnd() < 0.5 ? 'magnet' : 'gold', lane, z0 + 16);
    return [z0 + 18, 30];
  }
  const w = [
    3, // blocks
    2.6, // parked trains
    prog > 0.02 ? 1.5 : 0, // log
    prog > 0.05 ? 1.5 : 0, // arch
    0, // gap (retired on the railway: rails don't float over a crevasse)
    prog > 0.04 ? 1.4 : 0, // rail
    0.8, // lone ramp
    Math.max(0.3, 1.2 - prog), // breather
    prog > 0.12 ? 0.9 + prog * 1.2 : 0, // a steam train head-on
    prog > 0.3 ? prog * 2.2 : 0, // trains + a lane barrier
  ];
  let total = 0;
  for (const x of w) total += x;
  let r = s.rnd() * total, kind = 0;
  for (; kind < w.length - 1; kind++) { r -= w[kind]; if (r <= 0) break; }

  switch (kind) {
    case 0: { // ice blocks in one or two lanes: change lane or jump
      const two = s.rnd() < 0.25 + prog * 0.45;
      const a = pickInt(s, 3), b = two ? otherLane(s, a) : -1;
      addObs(s, 'block', a, z0, BLOCK_D, BLOCK_H);
      if (b >= 0) addObs(s, 'block', b, z0, BLOCK_D, BLOCK_H);
      if (!two && s.rnd() < 0.5) dropArc(s, a, z0 - v * 13, JUMP_VY, 0, v, 36);
      else dropLine(s, otherLane(s, a, b), z0 - 10, z0 + 8);
      let end = z0 + BLOCK_D;
      // later on, a second row zig-zags back
      if (prog > 0.35 && s.rnd() < 0.4) {
        const z2 = end + v * 42, c = pickInt(s, 3);
        addObs(s, 'block', c, z2, BLOCK_D, BLOCK_H);
        if (s.rnd() < 0.5) addObs(s, 'block', otherLane(s, c), z2, BLOCK_D, BLOCK_H);
        end = z2 + BLOCK_D;
      }
      return [end, 52];
    }
    case 1: { // parked trains on one or two tracks: go round, or up a ramp and over the roofs
      const two = s.rnd() < 0.35 + prog * 0.4;
      const a = pickInt(s, 3), b = two ? otherLane(s, a) : -1, free = otherLane(s, a, b);
      const n = 2 + pickInt(s, prog > 0.3 ? 3 : 2), ramp = s.rnd() < 0.55;
      let end = parked(s, a, z0, n, ramp);
      if (b >= 0) end = Math.max(end, parked(s, b, z0 + (ramp ? ROOF_L : 0) + pickInt(s, 2) * 3, 2 + pickInt(s, 2), false));
      if (!ramp) dropLine(s, free, z0 - 6, end);
      return [end, 46];
    }
    case 2: { // a fallen pine across the whole track: jump
      addObs(s, 'log', -1, z0, LOG_D, LOG_H);
      dropArc(s, pickInt(s, 3), z0 - v * 10, JUMP_VY, 0, v, 36);
      return [z0 + LOG_D, 54];
    }
    case 3: { // a low ice arch across the track: duck
      addObs(s, 'arch', -1, z0, ARCH_D, ARCH_Y);
      dropLine(s, pickInt(s, 3), z0 - 6, z0 + 6, 0.45);
      return [z0 + ARCH_D, 50];
    }
    case 4: { // a crevasse: ride a ramp over it, or time a jump
      const a = pickInt(s, 3), b = s.rnd() < 0.45 ? otherLane(s, a) : -1;
      addObs(s, 'ramp', a, z0, RAMP_L, RAMP_H);
      if (b >= 0) addObs(s, 'ramp', b, z0, RAMP_L, RAMP_H);
      const gz = z0 + RAMP_L + 1.5;
      addObs(s, 'gap', -1, gz, GAP_L, 0);
      dropArc(s, a, z0 + RAMP_L, RAMP_VY, RAMP_H, v, 50);
      return [gz + GAP_L, 76];
    }
    case 5: { // a grind rail with a kicker; maybe something in the next lane
      const a = pickInt(s, 3), len = 16 + s.rnd() * 16;
      addObs(s, 'ramp', a, z0, KICK_L, RAIL_TOP);
      addObs(s, 'rail', a, z0 + KICK_L, len, RAIL_TOP);
      dropLine(s, a, z0 + KICK_L + 1, z0 + KICK_L + len - 1, RAIL_TOP + 0.9);
      if (s.rnd() < 0.3 + prog * 0.5) {
        const b = otherLane(s, a);
        if (prog > 0.3 && s.rnd() < 0.5) parked(s, b, z0 + 4, 1, false);
        else addObs(s, 'block', b, z0 + len * 0.5, BLOCK_D, BLOCK_H);
      }
      return [z0 + KICK_L + len, 52];
    }
    case 6: { // a lone ramp with drops hanging in the air past it
      const a = pickInt(s, 3);
      addObs(s, 'ramp', a, z0, RAMP_L, RAMP_H);
      dropArc(s, a, z0 + RAMP_L, RAMP_VY, RAMP_H, v, 50);
      return [z0 + RAMP_L, 76];
    }
    case 8: { // a steam train rolling in head-on: get off its track
      const a = pickInt(s, 3), vt = 0.09 + prog * 0.08;
      const vMin = Math.max(V0, vAt(z0) - 0.02);
      const sweep = (vt * WAKE) / (vMin + vt); // how far it rolls before it reaches Lofi
      const zt = z0 + sweep + 6, len = LOCO_L + (1 + pickInt(s, 2)) * CAR_L;
      addObs(s, 'train', a, zt, len, TRAIN_H, -vt);
      const b = otherLane(s, a);
      dropLine(s, b, z0, zt);
      return [zt + len, 40];
    }
    case 7: { // a breather: a line of drops that changes lanes
      const a = pickInt(s, 3), b = otherLane(s, a);
      dropLine(s, a, z0, z0 + 14);
      dropLine(s, b, z0 + 14 + v * 20, z0 + 30 + v * 20);
      return [z0 + 30 + v * 20, 24];
    }
    default: { // trains on two tracks, and the free one has a high barrier (duck) or a low one (jump) halfway
      const a = pickInt(s, 3), b = otherLane(s, a), free = otherLane(s, a, b);
      const n = 2 + pickInt(s, 2), len = n * CAR_L;
      addObs(s, 'train', a, z0, len, TRAIN_H);
      addObs(s, 'train', b, z0, len, TRAIN_H);
      const mid = z0 + len * 0.5;
      if (s.rnd() < 0.5) { addObs(s, 'arch', free, mid, ARCH_D, ARCH_Y); dropLine(s, free, mid - 5, mid + 5, 0.45); }
      else { addObs(s, 'block', free, mid, BLOCK_D, BLOCK_H); dropArc(s, free, mid - v * 13, JUMP_VY, 0, v, 36); }
      return [z0 + len, 50];
    }
  }
}

function layOut(s) {
  while (s.genZ < s.z + AHEAD) {
    if (s.genZ > D_END - 110) {
      // the last stretch into the village: open snow and a trail of drops
      dropLine(s, 1, s.genZ, D_END - 6);
      s.genZ = Infinity;
      return;
    }
    const [end, room] = pattern(s);
    const prog = Math.min(1, s.genZ / D_END);
    s.genZ = end + vAt(end) * room * (1.35 - prog * 0.35);
  }
}

// ------------------------------------------------ the run
function event(s, e) {
  s.evs.push(e);
  if (!s.event) s.event = e;
  s.events++;
}
function trick(s, name, pts) {
  s.trickPts += pts;
  s.trick = name;
  s.trickPts1 = pts;
  s.tricks++;
  if (pts > s.bestPts) { s.bestPts = pts; s.best = name; }
  event(s, 'trick');
}
function endGrind(s) {
  if (!s.grind) return;
  s.grind = false;
  const pts = s.grindT * GRIND_PTS + (s.grindT >= LONG_GRIND ? LONG_GRIND_BONUS : 0);
  if (pts > 0) trick(s, s.grindT >= LONG_GRIND ? 'LONG GRIND' : 'GRIND', pts);
  s.grindT = 0;
}
function hurt(s, o) {
  if (s.shield) { s.shield = false; if (o) o.broke = 1; event(s, 'shield'); return; }
  if (s.inv > 0) return;
  s.hearts--;
  s.inv = INV_T;
  s.hitType = o ? o.t : 'gap';
  s.hits++;
  endGrind(s);
  event(s, 'hit');
  if (s.hearts <= 0) { s.dead = true; s.endT = 0; event(s, 'crash'); }
}

// what's under the board: s.gh (height) and s.gk (0 snow, 1 ramp, 2 rail, 3 crevasse, 4 train roof)
function ground(s, px) {
  let h = 0, k = 0, gap = false;
  for (let i = 0; i < s.obs.length; i++) {
    const o = s.obs[i];
    if (s.z < o.z0 || s.z > o.z1) continue;
    if (o.t === 'ramp' && Math.abs(px - o.x) < 0.95) {
      const rh = o.h * (s.z - o.z0) / (o.z1 - o.z0);
      if (rh >= h) { h = rh; k = 1; }
    } else if (o.t === 'rail' && Math.abs(px - o.x) < 0.6 && s.y >= o.h - 0.25) {
      if (o.h >= h) { h = o.h; k = 2; }
    } else if (o.t === 'train' && !o.vz && Math.abs(px - o.x) < ROOF_HALF && s.y >= o.h - ROOF_STEP) {
      if (o.h >= h) { h = o.h; k = 4; }
    } else if (o.t === 'gap') gap = true;
  }
  if (gap && k === 0) { h = 0; k = 3; }
  s.gh = h;
  s.gk = k;
}

function settle(s) { // tween across the lanes
  const d = s.lane - s.lx, st = 1 / LANE_T;
  if (Math.abs(d) <= st) s.lx = s.lane;
  else s.lx += Math.sign(d) * st;
}

export default {
  id: 'sui-surfers',
  name: 'SUI SURFERS',
  maxScore: MAX_SCORE,
  maxTicks: MAX_TICKS,

  create(random) {
    const s = {
      rnd: random, tick: 0, time: SESSION, score: 0,
      v: V0, z: 0, zPrev: 0, dist: 0,
      lane: 1, fromLane: 1, lx: 1, lxPrev: 1, pxPrev: 0,
      y: 0, yPrev: 0, vy: 0, air: false, airT: 0, launched: false, duckT: 0, slam: false, gh: 0, gk: 0, lastGk: 0,
      grind: false, grindT: 0,
      hearts: 3, inv: 0, shield: false, gold: 0, magnet: 0, hits: 0,
      drops: 0, dropPts: 0, trickPts: 0, bonus: 0, tricks: 0, trick: '', trickPts1: 0, best: '', bestPts: 0, airBest: 0,
      dropX: 0, dropY: 0, dropZ: 0, power: '', hitType: '',
      obs: [], items: [], genZ: 60, nextId: 1, lastDropZ: -DROP_DZ, nextPower: 420,
      evs: [], event: null, events: 0,
      dead: false, finished: false, endT: 0, done: false,
    };
    dropLine(s, 1, 22, 56); // the runway
    layOut(s);
    return s;
  },

  step(s, input) {
    if (s.done) return;
    s.tick++;
    s.evs.length = 0;
    s.event = null;
    s.yPrev = s.y;
    s.lxPrev = s.lx;
    const press = input.pressed, hold = input.held;
    // steam trains roll once Lofi comes within WAKE of them
    for (let i = 0; i < s.obs.length; i++) {
      const o = s.obs[i];
      if (o.vz && s.z >= o.wake) { if (!o.rolling) { o.rolling = 1; event(s, 'horn'); } o.z0 += o.vz; o.z1 += o.vz; }
    }

    // ---- after the run: the crash, or the glide into the village
    if (s.dead || s.finished) {
      s.endT++;
      s.v = s.dead ? Math.max(0, s.v - 0.012) : Math.max(0.1, s.v - 0.004);
      s.zPrev = s.z;
      s.z += s.v;
      if (s.air) { s.vy -= G; s.y += s.vy; if (s.y <= 0) { s.y = 0; s.vy = 0; s.air = false; } } else s.y = 0;
      settle(s);
      if (s.inv > 0) s.inv--;
      if (s.endT >= (s.dead ? DEAD_T : FIN_T) || s.tick >= MAX_TICKS - 1) s.done = true;
      return;
    }

    if (s.time > 0) s.time--;
    s.v = speedAt(s.tick);
    s.zPrev = s.z;
    s.z += s.v;
    s.dist = s.z;

    // ---- lanes
    if ((press & BTN.LEFT) && s.lane > 0) { s.fromLane = s.lane; s.lane--; event(s, 'lane'); }
    if ((press & BTN.RIGHT) && s.lane < 2) { s.fromLane = s.lane; s.lane++; event(s, 'lane'); }
    settle(s);
    const px = (s.lx - 1) * LANE;

    // ---- jump, duck, slam
    if ((press & (BTN.UP | BTN.A)) && !s.air) {
      endGrind(s);
      s.vy = JUMP_VY;
      s.air = true;
      s.airT = 0;
      s.launched = false;
      s.duckT = 0;
      s.slam = false;
      event(s, 'jump');
    }
    if (press & BTN.DOWN) {
      if (s.air && s.vy > SLAM_VY) { s.vy = SLAM_VY; s.slam = true; event(s, 'slam'); } else if (!s.air) event(s, 'duck');
      s.duckT = DUCK_T;
    } else if ((hold & BTN.DOWN) && s.duckT > 0 && s.duckT < 8) s.duckT = 8; // holding keeps the duck
    if (s.duckT > 0) s.duckT--;

    // ---- up and down: snow, ramps, rails, crevasses
    ground(s, px);
    const gk = s.gk, gh = s.gh;
    if (s.air) {
      s.vy -= G;
      s.y += s.vy;
      s.airT++;
      if (gk === 3) {
        if (s.y <= 0) { s.y = 0; hurt(s, null); s.vy = RAMP_VY * 0.85; s.airT = 0; s.launched = false; event(s, 'bounce'); }
      } else if (s.vy <= 0 && s.y <= gh) {
        // touchdown
        s.y = gh;
        s.vy = 0;
        s.air = false;
        if (s.launched && s.airT >= BIG_AIR) {
          const huge = s.airT >= HUGE_AIR;
          trick(s, huge ? 'HUGE AIR' : 'BIG AIR', s.airT + (huge ? HUGE_AIR_BONUS : BIG_AIR_BONUS));
        }
        if (s.airT > s.airBest) s.airBest = s.airT;
        s.launched = false;
        s.slam = false;
        event(s, 'land');
      }
    } else if (gk === 3) {
      // rode straight into the crevasse: a bonk, and a bounce out the other side
      hurt(s, null);
      s.vy = RAMP_VY * 0.85;
      s.air = true;
      s.airT = 0;
      s.launched = false;
      event(s, 'bounce');
    } else if (gh < s.y - 0.001) {
      // the ground fell away: off a ramp's lip that's a launch, off a rail's end a hop
      s.air = true;
      s.airT = 0;
      if (s.lastGk === 1 && s.y < TRAIN_H - 0.5) { s.vy = RAMP_VY; s.launched = true; event(s, 'ramp'); } else { s.vy = s.lastGk === 2 || s.lastGk === 4 ? 0.06 : 0; s.launched = false; }
    } else s.y = gh;
    if (!s.air) {
      if (s.gk === 2) {
        if (!s.grind) { s.grind = true; s.grindT = 0; event(s, 'grind'); }
        s.grindT++;
      }
    }
    if (s.grind && (s.air || s.gk !== 2)) endGrind(s);
    s.lastGk = s.air ? 0 : s.gk;

    // ---- obstacles
    const ducking = s.duckT > 0;
    const top = s.y + (ducking ? DUCK_H : STAND_H);
    for (let i = 0; i < s.obs.length; i++) {
      const o = s.obs[i];
      if (o.hit || o.t === 'ramp' || o.t === 'gap') continue;
      if (!(s.z + HALF > o.z0 && s.z - HALF < o.z1)) continue;
      if (o.lane >= 0 && Math.abs(px - o.x) >= (o.t === 'rail' ? LAT_RAIL : LAT)) continue;
      let hit = false;
      if (o.t === 'block') hit = s.y < BLOCK_H - 0.02;
      else if (o.t === 'log') hit = s.y < LOG_H - 0.02;
      else if (o.t === 'arch') hit = top > ARCH_Y;
      else if (o.t === 'wall') hit = s.y < WALL_H;
      else if (o.t === 'train') hit = o.vz ? s.y < o.h + 0.6 : s.y < o.h - ROOF_STEP;
      else if (o.t === 'rail') hit = !(s.grind || s.y >= o.h - 0.25);
      if (!hit) continue;
      if (s.zPrev + HALF > o.z0 && s.zPrev - HALF < o.z1) {
        // it was already alongside last step
        if (o.lane < 0) continue; // already under / over it: no harm
        if (o.side || Math.abs(s.pxPrev - o.x) >= (o.t === 'rail' ? LAT_RAIL : LAT)) {
          // brushed it from the side while changing lanes: pushed back out, no harm
          o.side = 1;
          const away = Math.max(0, Math.min(2, px < o.x ? o.lane - 1 : o.lane + 1));
          if (s.lane !== away) { s.lane = away; event(s, 'bump'); }
          continue;
        }
      }
      o.hit = 1;
      hurt(s, o);
      if (s.dead) break;
    }
    if (s.inv > 0) s.inv--;
    s.pxPrev = px;

    // ---- drops and power-ups
    if (!s.dead) {
      for (let i = 0; i < s.items.length; i++) {
        const it = s.items[i];
        if (it.got) continue;
        const dz = it.z - s.z;
        if (dz > 1.2 || dz < -0.8) continue;
        const pulled = s.magnet > 0 && it.k === 'drop';
        if (!pulled && !(Math.abs(px - it.x) < 1.0 && it.y > s.y - 0.4 && it.y < top + 0.3)) continue;
        it.got = 1;
        if (it.k === 'drop') {
          s.drops++;
          s.dropPts += s.gold > 0 ? 2 * DROP_PTS : DROP_PTS;
          s.dropX = it.x; s.dropY = it.y; s.dropZ = it.z;
          event(s, 'drop');
        } else {
          s.power = it.k;
          if (it.k === 'magnet') s.magnet = MAGNET_T;
          else { s.gold = GOLD_T; s.shield = true; }
          event(s, 'power');
        }
      }
    }
    if (s.magnet > 0 && --s.magnet === 0) { s.power = 'magnet'; event(s, 'powerEnd'); }
    if (s.gold > 0 && --s.gold === 0) { s.shield = false; s.power = 'gold'; event(s, 'powerEnd'); }

    // ---- the village
    if (!s.dead && s.time <= 0) {
      endGrind(s);
      s.finished = true;
      s.endT = 0;
      s.bonus = s.hearts * HEART_BONUS;
      event(s, 'finish');
    }

    // ---- tidy up behind, lay out ahead
    if (s.tick % 30 === 0) {
      const behind = s.z - 16;
      s.obs = s.obs.filter((o) => o.z1 > behind);
      s.items = s.items.filter((it) => !it.got && it.z > s.z - 12);
    }
    layOut(s);

    s.score = Math.floor(s.dist) + s.dropPts + s.trickPts + s.bonus;
    if (s.tick >= MAX_TICKS - 1) s.done = true;
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // attract mode / tests: a fair player that reads the track ahead
  demo(s) {
    if (s.dead || s.finished || s.tick % 2) return 0; // every other step, so presses register
    const v = s.v, px = (s.lx - 1) * LANE, H = v * 75;
    let out = 0;
    // which lane looks best over the next second or so
    const cost = [0, 0, 0];
    for (let l = 0; l < 3; l++) cost[l] = Math.abs(l - s.lane) * 1.5;
    for (const o of s.obs) {
      if (o.lane < 0 || o.hit || o.z1 < s.z - 0.5 || o.z0 > s.z + H - o.vz * 75) continue;
      const near = Math.max(0.5, 1 + (o.z0 - s.z) / (v * 30));
      if (o.t === 'wall') cost[o.lane] += 60 / near;
      else if (o.t === 'train') {
        const climb = !o.vz && (s.y >= o.h - 0.3 || s.obs.some((r) => r.t === 'ramp' && r.lane === o.lane && r.z1 === o.z0 && r.z0 > s.z + 1));
        cost[o.lane] += climb ? -3 : (o.vz ? 400 : 60) / near;
      }
      else if (o.t === 'block' || o.t === 'arch') cost[o.lane] += 3;
      else if (o.t === 'rail') cost[o.lane] += o.z0 > s.z + 1 ? -4 : (s.grind ? -4 : 30);
      else if (o.t === 'ramp') cost[o.lane] -= 2;
    }
    for (const it of s.items) {
      if (it.got || it.z < s.z || it.z > s.z + H) continue;
      cost[it.lane] -= it.k === 'drop' ? 0.4 : 6;
    }
    let best = s.lane;
    for (let l = 0; l < 3; l++) if (cost[l] < cost[best]) best = l;
    const blockedNear = (l) => {
      for (const o of s.obs) {
        if (o.lane !== l || o.hit || o.t === 'ramp') continue;
        if (o.z0 < s.z + v * 14 - o.vz * 14 && o.z1 > s.z - 0.6) {
          if (o.t === 'train' && !o.vz && s.y >= o.h - 0.3) continue;
          if (o.t === 'rail' && (o.z0 > s.z + 1 || s.y >= o.h - 0.2)) continue;
          if (o.t === 'block' && s.y > BLOCK_H + 0.2) continue;
          return true;
        }
      }
      return false;
    };
    if (best !== s.lane && s.lx === s.lane) {
      const next = s.lane + Math.sign(best - s.lane);
      if (!blockedNear(next)) out |= next < s.lane ? BTN.LEFT : BTN.RIGHT;
    }
    // the next thing in the lane Lofi is in: jump it, duck it
    let th = null, tt = 1e9;
    for (const o of s.obs) {
      if (o.hit || o.z1 < s.z - HALF || o.t === 'ramp') continue;
      if (o.lane >= 0 && Math.abs(px - o.x) >= (o.t === 'rail' ? LAT_RAIL : LAT)) continue;
      if (o.t === 'rail' && (o.z0 > s.z || s.grind)) continue;
      const t = (o.z0 - HALF - s.z) / v;
      if (t < tt) { tt = t; th = o; }
    }
    if (th) {
      if (!s.air) {
        if (th.t === 'gap') {
          let ramp = false;
          for (const o of s.obs) if (o.t === 'ramp' && o.z1 <= th.z0 && o.z1 > th.z0 - 3 && Math.abs(px - o.x) < 0.95) ramp = true;
          if (!ramp && tt <= 6) out |= BTN.UP;
        } else if (th.t === 'block' && tt <= 13) out |= BTN.UP;
        else if ((th.t === 'log' || th.t === 'rail') && tt <= 10) out |= BTN.UP;
        else if (th.t === 'arch' && tt <= 14 && s.duckT < 4) out |= BTN.DOWN;
      } else if (th.t === 'arch' && tt < 24) out |= BTN.DOWN;
    }
    return out;
  },
};
