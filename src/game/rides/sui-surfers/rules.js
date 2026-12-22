// SUI Surfers, the rules: a three-minute run down the snowy railway to the
// village at the end of the line, with the Walrus, the line's conductor, on
// Lofi's heels. Lofi runs on his own and keeps speeding up; LEFT / RIGHT
// switch between the three tracks, UP jumps, DOWN rolls (and slams back down
// in the air), A steps onto a snowboard. Parked trains block a track, but a
// ramp up the back of one puts him on the roofs; steam trains roll in
// head-on; low barriers are jumped, high ones rolled under, fallen pines
// cross every track. They come in fair patterns spaced by the speed he'll
// have when he gets there.
//
// Pick-ups: Sui drops; the snowboard, every other time (he jumps straight on,
// and it takes one crash for him); a magnet; super sneakers (jump right onto a train); a
// jetpack over it all, with a trail of drops of its own; double score; mystery boxes; and the four
// letters of LOFI. Each run has three missions, and each one done adds one to
// the score multiplier. Clipping something from the side is a stumble: the
// conductor closes in, and a second stumble while he's close costs a heart,
// as does running head-on into anything. Three hearts.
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
export const DROP_PTS = 5, HEART_BONUS = 500, WORD = 'LOFI', WORD_BONUS = 1000, GRIND_PTS = 2, LONG_GRIND = 40, LONG_GRIND_BONUS = 25;
export const BIG_AIR = 45, HUGE_AIR = 70, BIG_AIR_BONUS = 25, HUGE_AIR_BONUS = 60;
export const MAGNET_T = 720, SNEAK_T = 720, X2_T = 900, BOARD_T = 780, FIRST_BOARD = 540, JET_T = 420; // steps each one lasts
export const JET_Y = 9.5, SNEAK_VY = 0.244; // how high the jetpack flies; a sneaker jump clears a train's roof
export const BOARDS = 2, GUARD_T = 330; // spare snowboards to start with; how long the conductor stays close after a stumble
const BOX_MAX = 100, POWER_GAP = 190; // the most drops in a mystery box; no two pick-up stretches closer than this
export const MISSIONS = [ // three of these a run (one from each row): [what is counted, how many, what it says]
  [['drops', 80, 'Collect 80 Sui drops'], ['drops', 120, 'Collect 120 Sui drops'], ['powers', 4, 'Grab 4 power-ups']],
  [['jumps', 20, 'Jump 20 times'], ['rolls', 12, 'Roll 12 times'], ['lanes', 45, 'Switch tracks 45 times']],
  [['roof', 160, 'Run 160 m on train roofs'], ['grinds', 2, 'Grind 2 rails'], ['clean', 900, 'Run 900 m without a stumble']],
];
export const MULT_MAX = (1 + MISSIONS.length) * 2; // every mission done, and double score on
const DROP_DZ = 2.0; // no two drops closer than this along the track (any lanes): it bounds the drop total
const AHEAD = 175; // how far ahead the canyon is laid out (the fog hides the edge)
const DEAD_T = 80, FIN_T = 100; // steps of crash / glide into the village after the run

// the longest air: off a ramp lip, falling all the way to the snow
const AIR_MAX = (() => { let y = RAMP_H, vy = RAMP_VY, n = 0; while (y > 0) { vy -= G; y += vy; n++; } return n + 1; })();

export const MAX_TICKS = SESSION + 120; // the run, the finish glide (100) and a margin
// The most a perfect run can score, an upper bound (the replay is the real check). Everything but the heart and
// word bonuses is multiplied, by MULT_MAX at the most:
// - distance: counted only while alive and before the finish, so <= D_END;
// - drops: along the ground every drop is at least DROP_DZ past the one before it (addDrop), and so are the ones in
//   the air (addAir), so at most N of each; a mystery box holds BOX_MAX at the most, and they are POWER_GAP apart;
// - tricks: grinds and airs never overlap and each pays for its own steps: a grind of k steps pays 2k (+25 if
//   k >= 40), an air of k >= 45 steps pays k + 25 (k + 60 if k >= 70).
const TRICK_RATE = Math.max(GRIND_PTS + LONG_GRIND_BONUS / LONG_GRIND, 1 + BIG_AIR_BONUS / BIG_AIR, 1 + HUGE_AIR_BONUS / HUGE_AIR);
const N_DROPS = Math.floor((D_END + 1.2) / DROP_DZ) + 1, N_BOXES = Math.floor(D_END / POWER_GAP) + 1;
export const MAX_SCORE = Math.ceil(MULT_MAX * (D_END + (2 * N_DROPS + N_BOXES * BOX_MAX) * DROP_PTS + TRICK_RATE * MAX_TICKS)) + WORD_BONUS + 3 * HEART_BONUS;
export { AIR_MAX };

// ------------------------------------------------ laying out the canyon
const laneX = (lane) => (lane - 1) * LANE;
// the speed Lofi will have at distance z (v = sqrt(v0² + 2az) while ramping), plus a margin
const vAt = (z) => Math.min(V1, Math.sqrt(V0 * V0 + 2 * ACC * z)) + 0.01;
const pickInt = (s, n) => Math.floor(s.rnd() * n);

function addObs(s, t, lane, z0, len, h = 0, vz = 0) {
  const o = { id: s.nextId++, t, lane, x: lane < 0 ? 0 : laneX(lane), z0, z1: z0 + len, h, hit: 0, broke: 0, side: 0, vz, wake: vz ? z0 - WAKE : 0 };
  // nothing stands where a jetpack is about to set Lofi down
  if (!(o.z0 < s.clearB && o.z1 + (vz ? WAKE : 0) > s.clearA)) s.obs.push(o);
  return o;
}
function addDrop(s, lane, z, y) {
  if (z < s.lastDropZ + DROP_DZ || z > D_END - 4) return;
  s.lastDropZ = z;
  s.items.push({ id: s.nextId++, k: 'drop', lane, x: laneX(lane), z, y, got: 0 });
}
function addAir(s, lane, z) { // a drop up where the jetpack flies
  if (z < s.lastAirZ + DROP_DZ || z > D_END - 4) return;
  s.lastAirZ = z;
  s.items.push({ id: s.nextId++, k: 'drop', lane, x: laneX(lane), z, y: JET_Y + 0.9, got: 0 });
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
  // a pick-up on its own clear stretch every few hundred metres, and the next letter of LOFI now and then
  if (z0 >= s.nextPower) {
    s.nextPower = z0 + POWER_GAP + s.rnd() * 150;
    s.odd = !s.odd; // every other pick-up is the snowboard
    const lane = pickInt(s, 3), k = !s.odd ? 'board' : s.bag.length ? s.bag.splice(pickInt(s, s.bag.length), 1)[0] : 'magnet';
    if (!s.bag.length) s.bag = ['magnet', 'sneakers', 'jet', 'x2', 'box']; // each comes round before any repeats
    dropLine(s, lane, z0, z0 + 12);
    addPower(s, k === 'jet' && z0 > D_END - 420 ? 'x2' : k, lane, z0 + 16); // too close to the village to fly
    return [z0 + 18, 30];
  }
  if (z0 >= s.nextLetter && s.letters < WORD.length) {
    s.nextLetter = z0 + 380 + s.rnd() * 120; // missed it? the same one comes round again
    const lane = pickInt(s, 3);
    addPower(s, 'letter', lane, z0 + 8);
    return [z0 + 10, 26];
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
  s.trickPts += pts * s.mult;
  s.trick = name;
  s.trickPts1 = pts * s.mult;
  s.tricks++;
  if (pts * s.mult > s.bestPts) { s.bestPts = pts * s.mult; s.best = name; }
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
  if (s.inv > 0) return;
  if (s.board > 0) { s.board = 0; s.inv = 60; if (o) o.broke = 1; event(s, 'shield'); return; } // the snowboard takes it
  s.hearts--;
  s.inv = INV_T;
  s.hitType = o ? o.t : 'caught';
  s.hits++;
  s.stats.clean = 0;
  s.guard = GUARD_T;
  endGrind(s);
  event(s, 'hit');
  if (s.hearts <= 0) { s.dead = true; s.endT = 0; event(s, 'crash'); }
}
// clipped something from the side: the conductor closes in, and if he was close already, he has Lofi
function stumble(s) {
  if (s.board > 0 || s.inv > 0) return;
  s.stats.clean = 0;
  if (s.guard > 0) hurt(s, null);
  else { s.guard = GUARD_T; event(s, 'stumble'); }
}
function count(s, what, n = 1) {
  s.stats[what] += n;
  for (const m of s.missions) {
    if (m.done || m.what !== what || s.stats[what] < m.n) continue;
    m.done = true;
    s.missionDone = m.text;
    s.base++;
    event(s, 'mission');
  }
}
function gain(s, n) { // Sui drops
  s.drops += n;
  s.dropPts += n * DROP_PTS * s.mult;
  count(s, 'drops', n);
}
function pickUp(s, k) {
  s.power = k;
  if (k === 'letter') {
    s.letters++;
    event(s, 'letter');
    if (s.letters === WORD.length) { s.bonus += WORD_BONUS; event(s, 'word'); }
    return;
  }
  count(s, 'powers');
  if (k === 'magnet') s.magnet = MAGNET_T;
  else if (k === 'sneakers') s.sneak = SNEAK_T;
  else if (k === 'x2') s.x2 = X2_T;
  else if (k === 'board') { s.board = BOARD_T; event(s, 'board'); return; } // straight on
  else if (k === 'jet') {
    endGrind(s);
    s.jet = JET_T;
    s.air = true; s.vy = 0; s.launched = false; s.slam = false; s.duckT = 0;
    // a trail of drops up there, and a clear stretch to come down on
    let z = s.z, z1 = s.z;
    for (let i = 1; i <= JET_T; i++) z1 += speedAt(s.tick + i);
    let lane = s.lane, turn = z + 30;
    for (z += 16; z < z1 - 4; z += 2.4) {
      if (z > turn) { lane = lane === 1 ? pickInt(s, 2) * 2 : 1; turn = z + 18 + s.rnd() * 14; z += 5; }
      addAir(s, lane, z);
    }
    s.clearA = z1 - 6; s.clearB = z1 + 46;
    s.obs = s.obs.filter((o) => !(o.z0 < s.clearB && o.z1 > (o.vz ? s.z + 40 : s.clearA)));
  } else { // a mystery box
    const r = s.rnd();
    if (r < 0.42) { gain(s, 25); s.prizeText = '25 DROPS'; }
    else if (r < 0.66) { gain(s, 50); s.prizeText = '50 DROPS'; }
    else if (r < 0.82) { s.boards++; s.prizeText = 'A SPARE BOARD'; }
    else if (r < 0.93) { if (s.hearts < 3) { s.hearts++; s.prizeText = 'A HEART'; } else { gain(s, 50); s.prizeText = '50 DROPS'; } }
    else { gain(s, BOX_MAX); s.prizeText = 'JACKPOT! 100 DROPS'; }
  }
  event(s, 'power');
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
  perFlake: 250, // points to a snowflake of reward: the multiplier makes for big scores

  create(random) {
    const s = {
      rnd: random, tick: 0, time: SESSION, score: 0,
      v: V0, z: 0, zPrev: 0, dist: 0,
      lane: 1, fromLane: 1, lx: 1, lxPrev: 1, pxPrev: 0,
      y: 0, yPrev: 0, vy: 0, air: false, airT: 0, launched: false, duckT: 0, slam: false, gh: 0, gk: 0, lastGk: 0,
      grind: false, grindT: 0,
      hearts: 3, inv: 0, hits: 0, guard: 240, // the conductor starts right behind him
      magnet: 0, sneak: 0, x2: 0, jet: 0, board: FIRST_BOARD, boards: BOARDS, letters: 0, base: 1, mult: 1, distPts: 0,
      stats: { drops: 0, powers: 0, jumps: 0, rolls: 0, lanes: 0, roof: 0, grinds: 0, clean: 0 }, missions: [], missionDone: '', prizeText: '',
      drops: 0, dropPts: 0, trickPts: 0, bonus: 0, tricks: 0, trick: '', trickPts1: 0, best: '', bestPts: 0, airBest: 0,
      dropX: 0, dropY: 0, dropZ: 0, power: '', hitType: '',
      obs: [], items: [], genZ: 60, nextId: 1, lastDropZ: -DROP_DZ, lastAirZ: -DROP_DZ, nextPower: 130, nextLetter: 300, clearA: 0, clearB: 0,
      bag: ['magnet', 'sneakers', 'jet', 'x2', 'box'], odd: false,
      evs: [], event: null, events: 0,
      dead: false, finished: false, endT: 0, done: false,
    };
    for (const row of MISSIONS) { const [what, n, text] = row[pickInt(s, row.length)]; s.missions.push({ what, n, text, done: false }); }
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
    s.mult = s.base * (s.x2 > 0 ? 2 : 1);
    s.distPts += s.v * s.mult;
    count(s, 'clean', s.v);
    if (s.guard > 0) s.guard--;

    // ---- lanes
    if ((press & BTN.LEFT) && s.lane > 0) { s.fromLane = s.lane; s.lane--; count(s, 'lanes'); event(s, 'lane'); }
    if ((press & BTN.RIGHT) && s.lane < 2) { s.fromLane = s.lane; s.lane++; count(s, 'lanes'); event(s, 'lane'); }
    settle(s);
    const px = (s.lx - 1) * LANE;

    // ---- the snowboard
    if ((press & BTN.A) && s.boards > 0 && s.board <= 0 && s.jet <= 0) { s.boards--; s.board = BOARD_T; event(s, 'board'); }

    // ---- jump, roll, slam
    if ((press & BTN.UP) && !s.air) {
      endGrind(s);
      s.vy = s.sneak > 0 ? SNEAK_VY : JUMP_VY;
      s.air = true;
      s.airT = 0;
      s.launched = false;
      s.duckT = 0;
      s.slam = false;
      count(s, 'jumps');
      event(s, 'jump');
    }
    if ((press & BTN.DOWN) && s.jet <= 0) {
      if (s.air && s.vy > SLAM_VY) { s.vy = SLAM_VY; s.slam = true; event(s, 'slam'); } else if (!s.air) event(s, 'duck');
      if (s.duckT <= 0) count(s, 'rolls');
      s.duckT = DUCK_T;
    } else if ((hold & BTN.DOWN) && s.duckT > 0 && s.duckT < 8) s.duckT = 8; // holding keeps him down
    if (s.duckT > 0) s.duckT--;

    // ---- up and down: snow, ramps, rails, crevasses
    ground(s, px);
    const gk = s.gk, gh = s.gh;
    if (s.jet > 0) { // up, up and along
      s.jet--;
      s.y += (JET_Y - s.y) * 0.07;
      s.airT = 0;
      if (s.jet === 0) { s.vy = 0; s.inv = Math.max(s.inv, 30); event(s, 'jetEnd'); }
    } else if (s.air) {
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
        if (!s.grind) { s.grind = true; s.grindT = 0; count(s, 'grinds'); event(s, 'grind'); }
        s.grindT++;
      } else if (s.gk === 4) count(s, 'roof', s.v);
    }
    if (s.grind && (s.air || s.gk !== 2)) endGrind(s);
    s.lastGk = s.air ? 0 : s.gk;

    // ---- obstacles
    const ducking = s.duckT > 0;
    const top = s.y + (ducking ? DUCK_H : STAND_H);
    for (let i = 0; i < s.obs.length && s.jet <= 0; i++) {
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
          if (s.lane !== away) { s.lane = away; event(s, 'bump'); stumble(s); if (s.dead) break; }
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
          gain(s, 1);
          s.dropX = it.x; s.dropY = it.y; s.dropZ = it.z;
          event(s, 'drop');
        } else {
          pickUp(s, it.k);
        }
      }
    }
    for (const k of ['magnet', 'sneak', 'x2', 'board']) if (s[k] > 0 && --s[k] === 0) { s.power = k; event(s, 'powerEnd'); }

    // ---- the village
    if (!s.dead && s.time <= 0) {
      endGrind(s);
      s.finished = true;
      s.endT = 0;
      s.bonus += s.hearts * HEART_BONUS;
      event(s, 'finish');
    }

    // ---- tidy up behind, lay out ahead
    if (s.tick % 30 === 0) {
      const behind = s.z - 16;
      s.obs = s.obs.filter((o) => o.z1 > behind);
      s.items = s.items.filter((it) => !it.got && it.z > s.z - 12);
    }
    layOut(s);

    s.score = Math.floor(s.distPts) + s.dropPts + s.trickPts + s.bonus;
    if (s.tick >= MAX_TICKS - 1) s.done = true;
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // attract mode / tests: a fair player that reads the track ahead
  demo(s) {
    if (s.dead || s.finished || s.tick % 2) return 0; // every other step, so presses register
    const v = s.v, px = (s.lx - 1) * LANE, H = v * 75;
    let out = 0;
    if (s.boards > 0 && s.board <= 0 && s.jet <= 0 && !s.air && s.tick % 1500 > 1450) out |= BTN.A;
    if (s.jet > 20) { // up there: just follow the drops
      const it = s.items.find((q) => !q.got && q.z > s.z + v * 10 && q.y > JET_Y);
      return it && it.lane !== s.lane && s.lx === s.lane ? (it.lane < s.lane ? BTN.LEFT : BTN.RIGHT) : 0;
    }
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
      if (it.got || it.z < s.z || it.z > s.z + H || Math.abs(it.y - s.y) > 3) continue;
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
