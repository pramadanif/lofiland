// Yeti Kart, the rules: three laps of the Glacier Raceway against five
// Mystic Yetis. A (or UP) is the gas, DOWN brakes and reverses, LEFT/RIGHT
// steer; hold B while turning to drift, and let go for a boost (the longer
// the drift, the bigger it is). Blue ice pads on the track boost too. Off the
// road the snow slows you right down.
//
// A pure machine like the arcade cabinets (src/game/arcade/kit.js): the
// kart moves on a flat plane with plain arithmetic (the steering turns the
// heading by fixed little rotations, renormalised with a square root), and
// the track is a list of literal numbers, so the score server replays the
// race to the very same finishing time.
import { BTN } from '../../arcade/kit.js';

export const LAPS = 3;
const DT = 1 / 60;
const CAP = 4 * 60 * 60; // a race always ends within four minutes
const GRID = 120; // the countdown before GO, in steps

// the centre line: a closed loop of control points (metres), smoothed by Catmull-Rom
const CTRL = [
  [0, 0], [0, 40], [6, 70], [24, 88], [50, 92], [72, 80], [80, 58], [70, 38], [52, 30], [44, 14], [52, -6],
  [70, -16], [82, -38], [74, -62], [50, -72], [24, -66], [8, -48], [0, -24],
];
export const ROAD = 7.5; // half the road's width
const SUB = 8;
function buildTrack() {
  const pts = [];
  const n = CTRL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CTRL[(i - 1 + n) % n], p1 = CTRL[i], p2 = CTRL[(i + 1) % n], p3 = CTRL[(i + 2) % n];
    for (let k = 0; k < SUB; k++) {
      const t = k / SUB, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  // cumulative length, for laps and positions
  const len = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    len.push(len[i - 1] + Math.sqrt(dx * dx + dz * dz));
  }
  return { pts, len, total: len[pts.length] };
}
export const TRACK = buildTrack();
const NP = TRACK.pts.length;
// boost pads: track indices where a blue pad lies across the road
export const PADS = [Math.floor(NP * 0.12), Math.floor(NP * 0.47), Math.floor(NP * 0.79)];

// the nearest point of the centre line to (x, z), searched near a guess
function nearest(x, z, guess) {
  let best = guess, bd = Infinity;
  for (let k = -12; k <= 12; k++) {
    const i = (guess + k + NP) % NP, p = TRACK.pts[i];
    const ex = p[0] - x, ez = p[1] - z, d = ex * ex + ez * ez;
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: Math.sqrt(bd) };
}
const dirAt = (i) => {
  const a = TRACK.pts[i], b = TRACK.pts[(i + 1) % NP];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz) || 1;
  return [dx / l, dz / l];
};
// small fixed rotations, as literals (cos, sin of 0.034 and 0.052 rad)
const TURN = [0.999422011, 0.033993449], DRIFT_TURN = [0.998648236, 0.051976574];
const rot = (h, r, sgn) => {
  const x = h[0] * r[0] - h[1] * r[1] * sgn, z = h[0] * r[1] * sgn + h[1] * r[0];
  const l = Math.sqrt(x * x + z * z);
  h[0] = x / l; h[1] = z / l;
};

export const RIVALS = [
  { name: 'Frosty', color: '#9a5ce0', skill: 0.88 },
  { name: 'Blizz', color: '#2aa860', skill: 0.85 },
  { name: 'Mochi', color: '#ff7ab8', skill: 0.82 },
  { name: 'Grizz', color: '#ff8a2a', skill: 0.79 },
  { name: 'Pebble', color: '#ffd25a', skill: 0.75 },
];
const MAX_SPEED = 26, OFF_SPEED = 10;
// the best possible finish: three laps at full boost speed from the off
const FASTEST = Math.floor((TRACK.total * LAPS) / (MAX_SPEED * 1.6) / DT);
export const scoreFor = (ticks, place) => Math.max(0, 30000 - ticks * 2) + [5000, 3000, 2000, 1200, 600, 200][place - 1];
export const MAX_SCORE = scoreFor(FASTEST, 1);

export default {
  id: 'yeti-kart',
  name: 'YETI KART',
  maxScore: MAX_SCORE,
  maxTicks: CAP + GRID + 120,

  create(random) {
    const d = dirAt(0);
    // the grid: the player starts last, rivals two by two in front
    const slot = (k) => {
      const back = 4 + Math.floor(k / 2) * 6, side = k % 2 ? 2.5 : -2.5;
      return [TRACK.pts[0][0] - d[0] * back - d[1] * side, TRACK.pts[0][1] - d[1] * back + d[0] * side];
    };
    const rivals = RIVALS.map((r, k) => {
      const [x, z] = slot(k);
      return { x, z, h: [d[0], d[1]], v: 0, idx: NP - 2, lap: -1, dist: 0, skill: r.skill * (0.97 + random() * 0.05), lane: (random() - 0.5) * 6, wob: random() * 100, done: 0 };
    });
    const [px, pz] = slot(6);
    return {
      rnd: random, tick: 0, time: CAP, score: 0, phase: 'grid', t: 0,
      p: { x: px, z: pz, h: [d[0], d[1]], v: 0, idx: NP - 2, lap: -1, drift: 0, dsign: 0, charge: 0, boost: 0, off: false, slide: 0 },
      rivals, place: 6, race: 0, finish: 0, event: null, done: false,
    };
  },

  step(s, input) {
    if (s.done) return;
    s.tick++;
    s.t++;
    s.event = null;
    if (s.phase === 'grid') { if (s.t >= GRID) { s.phase = 'race'; s.t = 0; s.event = 'go'; } return; }
    if (s.phase === 'finish') { if (s.t >= 120) s.done = true; return; }
    s.race++;
    if (--s.time <= 0) { s.phase = 'finish'; s.t = 0; s.event = 'timeout'; s.score = 0; return; }

    // ---- the player
    const p = s.p, h = input.held;
    // seen from behind the kart, a positive turn is to the right
    const gas = h & (BTN.A | BTN.UP), brake = h & BTN.DOWN, steer = (h & BTN.RIGHT ? 1 : 0) - (h & BTN.LEFT ? 1 : 0);
    const near = nearest(p.x, p.z, p.idx);
    p.off = near.d > ROAD;
    const top = (p.off ? OFF_SPEED : MAX_SPEED) * (p.boost > 0 ? 1.6 : 1);
    if (gas) p.v += (p.v < top ? 0.42 : -0.3);
    else if (brake) p.v -= p.v > 0 ? 0.9 : 0.25;
    else p.v -= Math.sign(p.v) * Math.min(Math.abs(p.v), 0.12);
    if (p.v > top) p.v = Math.max(top, p.v - (p.off ? 0.9 : 0.35));
    if (p.v < -6) p.v = -6;
    // drifting: hold B into a turn; the charge builds while you hold it
    const drifting = (h & BTN.B) && steer !== 0 && p.v > 8;
    if (drifting) {
      if (!p.drift) { p.dsign = steer; s.event = 'drift'; }
      p.drift++;
      p.charge = Math.min(180, p.charge + (steer === p.dsign ? 1.4 : 0.6));
    } else if (p.drift) {
      if (p.charge > 50) { p.boost = Math.floor(p.charge * 0.6); s.event = 'turbo'; }
      p.drift = 0; p.charge = 0;
    }
    if (steer && Math.abs(p.v) > 0.5) rot(p.h, drifting ? DRIFT_TURN : TURN, steer * (p.v > 0 ? 1 : -1));
    // a drifting kart slides outward a little
    p.slide = drifting ? p.dsign * Math.min(1, p.v / MAX_SPEED) * 0.12 : p.slide * 0.85;
    p.x += (p.h[0] * p.v + p.h[1] * p.slide * p.v) * DT;
    p.z += (p.h[1] * p.v - p.h[0] * p.slide * p.v) * DT;
    if (p.boost > 0) p.boost--;
    // a boost pad under the kart
    for (const pad of PADS) if (Math.abs(near.i - pad) <= 1 && !p.off && p.boost < 40) { p.boost = 70; s.event = 'pad'; }
    // laps: crossing the line forwards
    if (p.idx > NP - 20 && near.i < 20) { p.lap++; if (p.lap >= 1 && p.lap < LAPS) s.event = 'lap'; }
    if (p.idx < 20 && near.i > NP - 20) p.lap--;
    p.idx = near.i;
    // the walls of the cavern keep everyone near the road
    const lim = ROAD * 2.2;
    if (near.d > lim) {
      const c = TRACK.pts[near.i], k = lim / near.d;
      p.x = c[0] + (p.x - c[0]) * k;
      p.z = c[1] + (p.z - c[1]) * k;
      p.v *= 0.6;
      s.event = 'bump';
    }

    // ---- the rivals: follow the road at their own pace, weaving a little
    for (const r of s.rivals) {
      if (r.done) { r.v *= 0.97; }
      const ahead = (r.idx + 6) % NP, c = TRACK.pts[ahead], dn = dirAt(ahead);
      const tx = c[0] - dn[1] * r.lane, tz = c[1] + dn[0] * r.lane;
      const dx = tx - r.x, dz = tz - r.z, dl = Math.sqrt(dx * dx + dz * dz) || 1;
      // steer toward the target a little each step
      const want = [dx / dl, dz / dl];
      const cross = r.h[0] * want[1] - r.h[1] * want[0];
      if (cross > 0.02) rot(r.h, TURN, 1); else if (cross < -0.02) rot(r.h, TURN, -1);
      // they ease off into the corners: the sharper the road ahead turns, the slower they take it
      const d0 = dirAt(r.idx), d1 = dirAt((r.idx + 8) % NP), bend = d0[0] * d1[0] + d0[1] * d1[1];
      const rtop = MAX_SPEED * r.skill * (0.62 + 0.38 * Math.max(0, bend));
      if (!r.done) r.v += r.v < rtop ? 0.38 : -0.2;
      r.x += r.h[0] * r.v * DT;
      r.z += r.h[1] * r.v * DT;
      const rn = nearest(r.x, r.z, r.idx);
      if (r.idx > NP - 20 && rn.i < 20) r.lap++;
      r.idx = rn.i;
      if (++r.wob % 240 === 0) r.lane = (s.rnd() - 0.5) * 7;
      if (r.lap >= LAPS && !r.done) r.done = s.race;
      // bumping the player: both are pushed apart
      const bx = p.x - r.x, bz = p.z - r.z, bd = bx * bx + bz * bz;
      if (bd < 4 && bd > 0.0001) {
        const l = Math.sqrt(bd), push = (2 - l) * 0.5;
        p.x += (bx / l) * push; p.z += (bz / l) * push;
        r.x -= (bx / l) * push; r.z -= (bz / l) * push;
        p.v *= 0.92;
        s.event = 'bump';
      }
    }

    // ---- places: laps first, then how far round the lap
    const prog = (lap, idx) => lap * NP + idx;
    const mine = prog(p.lap, p.idx);
    let place = 1;
    for (const r of s.rivals) if (r.done || prog(r.lap, r.idx) > mine) place++;
    s.place = Math.min(6, place);
    if (p.lap >= LAPS) {
      s.finish = s.race;
      s.score = scoreFor(s.race, s.place);
      s.phase = 'finish';
      s.t = 0;
      s.event = 'finish';
    }
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // aims down the road and drifts the sharp corners
  demo(s) {
    if (s.phase !== 'race') return 0;
    const p = s.p, ahead = (p.idx + 7) % NP, c = TRACK.pts[ahead];
    const dx = c[0] - p.x, dz = c[1] - p.z, dl = Math.sqrt(dx * dx + dz * dz) || 1;
    const cross = p.h[0] * (dz / dl) - p.h[1] * (dx / dl);
    let m = BTN.A;
    if (cross > 0.05) m |= BTN.RIGHT; else if (cross < -0.05) m |= BTN.LEFT;
    if (Math.abs(cross) > 0.35 && p.v > 14) m |= BTN.B;
    return m;
  },
};

export { NP, dirAt };
