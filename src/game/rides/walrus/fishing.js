// Walrus Fishing, the rules: a three-minute session in the boat. Hold the
// button to charge a cast (the power swings up and down), let go to throw;
// wait for a bite and strike when the bobber goes under; then reel, holding
// to pull in and letting go when the line gets too tight, until the fish is
// in the boat or the line snaps. Further casts find rarer fish.
//
// It's the same kind of pure machine as an arcade cabinet (src/game/arcade/
// kit.js: create / step / over / score), so the score server replays the
// session from its seed and buttons before signing the score.
import { BTN } from '../../arcade/kit.js';

export const SESSION = 180 * 60; // three minutes of fishing, in steps
const FLY = 36, BITE = 66, CATCH = 150, SNAP = 70, SLACK = 150, WAIT = 60;

// rarity: weight in the draw, points multiplier, the colour on its card
export const RARITY = {
  junk: { w: 6, mult: 0, color: '#8a93a8', label: 'JUNK' },
  common: { w: 55, mult: 1, color: '#cfd8e8', label: 'COMMON' },
  uncommon: { w: 24, mult: 1.5, color: '#5fd08a', label: 'UNCOMMON' },
  rare: { w: 12, mult: 2.5, color: '#4fa8ff', label: 'RARE' },
  epic: { w: 4.5, mult: 4, color: '#b06ae0', label: 'EPIC' },
  legendary: { w: 1.2, mult: 8, color: '#ffd25a', label: 'LEGENDARY' },
};
// the fish of the frozen grotto: weights in grams; far: the cast it needs (0..1);
// strength: how hard it fights (0..1); colours for its art (body, belly, fin)
export const FISH = [
  { id: 'boot', name: 'Old Boot', rarity: 'junk', g: [400, 900], far: 0, strength: 0.15, col: ['#6a4a32', '#4a3222', '#2a1a10'], points: 1 },
  { id: 'can', name: 'Fizzy Can', rarity: 'junk', g: [30, 60], far: 0, strength: 0.1, col: ['#e0283a', '#ffffff', '#9a1430'], points: 1 },
  { id: 'minnow', name: 'Frost Minnow', rarity: 'common', g: [40, 300], far: 0, strength: 0.2, col: ['#bfe4f4', '#ffffff', '#7fb8d8'] },
  { id: 'perch', name: 'Snow Perch', rarity: 'common', g: [300, 1200], far: 0, strength: 0.35, col: ['#9ec8a0', '#e8f4e0', '#5a8a5e'] },
  { id: 'sardine', name: 'Ice Sardine', rarity: 'common', g: [80, 400], far: 0, strength: 0.25, col: ['#a8b8cc', '#eef4fa', '#6a7a90'] },
  { id: 'carp', name: 'Pebble Carp', rarity: 'common', g: [800, 3000], far: 0.1, strength: 0.45, col: ['#c8a46a', '#f4e0b8', '#8a6a3a'] },
  { id: 'trout', name: 'Glacier Trout', rarity: 'uncommon', g: [1000, 4000], far: 0.2, strength: 0.55, col: ['#7ab8e8', '#ffd0d8', '#3a78b8'] },
  { id: 'smelt', name: 'Aurora Smelt', rarity: 'uncommon', g: [200, 800], far: 0.15, strength: 0.4, col: ['#7ae8c8', '#e8c8ff', '#3ab89a'] },
  { id: 'bluegill', name: 'Yeti Bluegill', rarity: 'uncommon', g: [500, 2000], far: 0.2, strength: 0.5, col: ['#86c0e6', '#eef0f4', '#3e76b6'] },
  { id: 'catfish', name: 'Crystal Catfish', rarity: 'uncommon', g: [2000, 8000], far: 0.3, strength: 0.6, col: ['#8a7ab8', '#d8d0f0', '#5a4a8a'] },
  { id: 'pike', name: 'Northern Pike', rarity: 'rare', g: [3000, 12000], far: 0.4, strength: 0.72, col: ['#6a9a5a', '#e0f0c8', '#3a6a2a'] },
  { id: 'eel', name: 'Glow Eel', rarity: 'rare', g: [1000, 5000], far: 0.35, strength: 0.65, col: ['#3affc8', '#c8fff0', '#1ab890'] },
  { id: 'suidrop', name: 'Sui Drop Fish', rarity: 'rare', g: [500, 3000], far: 0.45, strength: 0.6, col: ['#3d8bff', '#cfe4ff', '#1f5fc0'] },
  { id: 'cod', name: 'Walrus Cod', rarity: 'rare', g: [4000, 15000], far: 0.5, strength: 0.75, col: ['#4ecfe6', '#e8faff', '#2a9fc0'] },
  { id: 'moonfish', name: 'Moonfish', rarity: 'epic', g: [8000, 25000], far: 0.6, strength: 0.82, col: ['#e8e0c8', '#ffffff', '#b8a878'] },
  { id: 'sturgeon', name: 'Ancient Sturgeon', rarity: 'epic', g: [15000, 50000], far: 0.65, strength: 0.88, col: ['#7a8a9a', '#c8d0d8', '#4a5a6a'] },
  { id: 'narwhal', name: 'Narwhal Pup', rarity: 'epic', g: [20000, 60000], far: 0.7, strength: 0.9, col: ['#b8c8d8', '#eef4fa', '#7a8a9a'] },
  { id: 'koi', name: 'Golden Lofi Koi', rarity: 'legendary', g: [2000, 10000], far: 0.75, strength: 0.85, col: ['#ffd25a', '#fff4c8', '#e0a020'] },
  { id: 'leviathan', name: 'Mystic Leviathan', rarity: 'legendary', g: [40000, 90000], far: 0.85, strength: 0.97, col: ['#5a3ab8', '#c8a8ff', '#2a1a6a'] },
];
export const pointsOf = (fish, grams) => fish.points ?? Math.max(1, Math.round((grams / 100) * RARITY[fish.rarity].mult));

// the most a perfect session can score: back-to-back catches of the heaviest
// legendary, each as fast as the rules allow (a 1-step charge, the flight,
// the shortest wait, an instant strike, the fastest reel, the catch card)
const FASTEST_REEL = Math.ceil(1 / (0.0052 * 1.75));
export const MAX_SCORE = Math.ceil((SESSION + 1200) / (1 + FLY + WAIT + 1 + FASTEST_REEL + CATCH)) * pointsOf(FISH.at(-1), 90000);

const pick = (s) => {
  // further casts unlock the rarer fish; the draw is weighted by rarity
  const pool = FISH.filter((f) => f.far <= s.power + 0.02);
  let total = 0;
  for (const f of pool) total += RARITY[f.rarity].w;
  let r = s.rnd() * total;
  for (const f of pool) { r -= RARITY[f.rarity].w; if (r <= 0) return f; }
  return pool[pool.length - 1];
};

export default {
  id: 'walrus-fishing',
  name: 'WALRUS FISHING',
  maxScore: MAX_SCORE,
  maxTicks: SESSION + 1260,

  create(random) {
    return {
      rnd: random, tick: 0, time: SESSION, score: 0, phase: 'aim', t: 0,
      power: 0, powerDir: 1, charge: 0, distance: 0,
      waitFor: 0, nibble: 0, fish: null, grams: 0, tension: 0, progress: 0, pull: 0, pullFor: 0, slack: 0,
      catches: [], last: null, event: null, events: 0, done: false,
    };
  },

  step(s, input) {
    if (s.done) return;
    s.tick++;
    s.t++;
    s.event = null;
    const press = input.pressed & BTN.A, hold = input.held & BTN.A;
    if (s.time > 0) s.time--;
    const ending = s.time <= 0;
    const event = (e) => { s.event = e; s.events++; };

    switch (s.phase) {
      case 'aim':
        if (ending) { s.done = true; return; }
        if (press) { s.phase = 'charge'; s.t = 0; s.charge = 0; }
        break;
      case 'charge':
        // the power swings 0 → 1 → 0 while the button is held
        s.charge += s.powerDir * (1 / 75);
        if (s.charge >= 1) { s.charge = 1; s.powerDir = -1; }
        if (s.charge <= 0) { s.charge = 0; s.powerDir = 1; }
        if (!hold) {
          s.power = s.charge;
          s.powerDir = 1;
          s.distance = 6 + s.power * 16;
          s.phase = 'fly'; s.t = 0;
          event('cast');
        }
        break;
      case 'fly':
        if (s.t >= FLY) { s.phase = 'wait'; s.t = 0; s.waitFor = WAIT + Math.floor(s.rnd() * 150); s.nibble = 0; event('plop'); }
        break;
      case 'wait':
        // little nibbles tease; striking early pulls the line in empty
        if (s.nibble > 0) s.nibble--;
        else if (s.rnd() < 0.006) { s.nibble = 14; event('nibble'); }
        if (press) { s.phase = 'aim'; s.t = 0; event('early'); break; }
        if (ending && s.t > 30) { s.done = true; return; }
        if (s.t >= s.waitFor) { s.phase = 'bite'; s.t = 0; s.fish = pick(s); event('bite'); }
        break;
      case 'bite':
        if (press) {
          const f = s.fish;
          s.grams = f.g[0] + Math.floor(s.rnd() * (f.g[1] - f.g[0]));
          s.tension = 0.3; s.progress = 0.12; s.pull = 0.5; s.pullFor = 0; s.slack = 0;
          s.phase = 'reel'; s.t = 0;
          event('hook');
        } else if (s.t >= BITE) { s.phase = 'aim'; s.t = 0; s.fish = null; event('missed'); }
        break;
      case 'reel': {
        const f = s.fish;
        // the fish fights in bursts: each lasts a moment, some harder than others
        if (--s.pullFor <= 0) { s.pull = 0.25 + s.rnd() * 0.75; s.pullFor = 30 + Math.floor(s.rnd() * 60); if (s.pull > 0.8) event('thrash'); }
        const fight = f.strength * s.pull;
        if (hold) {
          s.tension += 0.006 + fight * 0.01;
          const sweet = s.tension > 0.3 && s.tension < 0.8;
          s.progress += 0.0052 * (1 - f.strength * 0.4) * (sweet ? 1.75 : 0.8);
        } else {
          s.tension -= 0.016;
          s.progress -= fight * 0.0011;
        }
        s.tension = Math.max(0, s.tension);
        s.progress = Math.max(0, s.progress);
        s.slack = s.tension < 0.05 ? s.slack + 1 : 0;
        if (s.tension >= 1) { s.phase = 'snap'; s.t = 0; s.last = { fish: f, grams: s.grams, lost: 'snap' }; event('snap'); break; }
        if (s.slack > SLACK || s.progress <= 0) { s.phase = 'snap'; s.t = 0; s.last = { fish: f, grams: s.grams, lost: 'escaped' }; event('escaped'); break; }
        if (s.progress >= 1) {
          const pts = pointsOf(f, s.grams);
          s.score += pts;
          s.last = { fish: f, grams: s.grams, points: pts };
          s.catches.push({ id: f.id, grams: s.grams, points: pts });
          s.phase = 'catch'; s.t = 0;
          event('catch');
        }
        break;
      }
      case 'catch':
        if (s.t >= CATCH) { s.phase = 'aim'; s.t = 0; s.fish = null; if (ending) s.done = true; }
        break;
      case 'snap':
        if (s.t >= SNAP) { s.phase = 'aim'; s.t = 0; s.fish = null; if (ending) s.done = true; }
        break;
    }
    if (s.tick >= this.maxTicks - 1) s.done = true;
  },

  over: (s) => s.done,
  score: (s) => s.score,

  // attract mode / tests: a fair player
  demo(s) {
    if (s.phase === 'aim') return s.tick % 2 ? BTN.A : 0;
    if (s.phase === 'charge') return s.charge > 0.8 + (s.tick % 7) * 0.02 ? 0 : BTN.A;
    if (s.phase === 'bite') return s.t > 8 ? BTN.A : 0;
    if (s.phase === 'reel') return s.tension < 0.62 ? BTN.A : 0;
    return 0;
  },
};
