// Coding Cave, the rules: ten questions on Move and Sui, easy ones first,
// three minutes on the clock. LEFT/RIGHT/UP/DOWN move between the four
// answers and A picks one; B held with a direction picks answer 1 to 4 at
// once (what the number keys and a tap send). The clock stops while the
// professor explains. Quick answers and runs of right ones are worth more.
//
// A pure machine like the arcade cabinets (src/game/arcade/kit.js): the seed
// picks and shuffles the questions, so the score server plays the round
// again from the buttons and must reach the same score.
import { BTN } from '../../arcade/kit.js';
import { QUESTIONS } from './questions.js';

export const TOTAL = 10, SESSION = 180 * 60;
const PLAN = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3]; // the level of each question
const RIGHT = 100, FAST = 50, FAST_TICKS = 24, STREAK = 10, STREAK_MAX = 50;
export const READY = 30; // steps before a new question takes an answer
const SHOW_RIGHT = 150, SHOW_WRONG = 1200, SKIP_AFTER = 40; // the professor's word: how long it stays, and when A may skip it
export const PICK = [BTN.UP, BTN.LEFT, BTN.RIGHT, BTN.DOWN].map((d) => BTN.B | d); // the buttons for answers 1 to 4
let MAX_SCORE = 0;
for (let i = 0; i < TOTAL; i++) MAX_SCORE += RIGHT + FAST + Math.min(STREAK_MAX, STREAK * i);

const shuffle = (list, random) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export default {
  id: 'coding-cave',
  maxScore: MAX_SCORE,
  maxTicks: SESSION + TOTAL * (SHOW_WRONG + READY) + 60,
  perFlake: 40,
  create(random) {
    const pool = [1, 2, 3].map((lv) => shuffle(QUESTIONS.filter((q) => q.lv === lv), random));
    const list = PLAN.map((lv) => {
      const q = pool[lv - 1].pop(), order = shuffle([0, 1, 2, 3], random);
      return { q, a: order.map((k) => q.a[k]), right: order.indexOf(0) };
    });
    return { list, n: 0, phase: 'ask', t: 0, cur: 0, pick: -1, time: SESSION, score: 0, streak: 0, best: 0, right: 0, gain: 0, log: [], event: null, done: false };
  },
  step(s, { held, pressed }) {
    s.event = null;
    s.t++;
    if (s.phase === 'ask') {
      s.time--;
      let pick = -1;
      if (s.t > READY) {
        if (held & BTN.B) { for (let k = 0; k < 4; k++) if ((held & 47) === PICK[k] && pressed) pick = k; } // (47: every button but A)
        else {
          if (pressed & (BTN.LEFT | BTN.RIGHT)) { s.cur ^= 1; s.event = 'move'; }
          if (pressed & (BTN.UP | BTN.DOWN)) { s.cur ^= 2; s.event = 'move'; }
          if (pressed & BTN.A) pick = s.cur;
        }
      }
      if (pick >= 0) {
        const ok = pick === s.list[s.n].right;
        s.pick = s.cur = pick;
        s.gain = 0;
        if (ok) {
          s.gain = RIGHT + Math.max(0, FAST - Math.floor((s.t - READY) / FAST_TICKS)) + Math.min(STREAK_MAX, STREAK * s.streak);
          s.streak++;
          s.right++;
          if (s.streak > s.best) s.best = s.streak;
          s.score += s.gain;
        } else s.streak = 0;
        s.log.push(ok);
        s.phase = ok ? 'right' : 'wrong';
        s.event = s.phase;
        s.t = 0;
      } else if (s.time <= 0) { s.time = 0; s.done = true; s.event = 'timeup'; }
      return;
    }
    // the professor explains
    if (s.t >= (s.phase === 'right' ? SHOW_RIGHT : SHOW_WRONG) || (s.t > SKIP_AFTER && pressed & BTN.A)) {
      s.n++;
      s.t = 0;
      s.pick = -1;
      s.cur = 0;
      if (s.n >= TOTAL) { s.n = TOTAL - 1; s.done = true; s.event = 'finish'; } else { s.phase = 'ask'; s.event = 'next'; }
    }
  },
  over: (s) => s.done,
  score: (s) => s.score,
  // the autopilot for filming: reads for a moment, then answers, and gets the sixth one wrong
  demo(s) {
    if (s.phase !== 'ask') return s.phase === 'wrong' && s.t > 330 && s.t % 2 ? BTN.A : 0;
    if (s.t < 200) return 0;
    return PICK[s.n === 5 ? (s.list[s.n].right + 1) % 4 : s.list[s.n].right];
  },
};
