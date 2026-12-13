// The Lofi Arcade's 2D kit: what every cabinet game shares. A cabinet game
// is a pure little machine (create / step / over / score) plus a drawing
// side (draw / demo / poster), so the same file runs on the cabinet's
// screen in the browser and in the score server's replay (src/app/api/
// attest), which plays the round again from its seed and recorded inputs.
//
// The screen is 320x180 pixels. A round runs on a fixed 1/60 s step.
//
/**
 * @typedef {object} ArcadeInput   one step's buttons, as BTN bitmasks
 * @property {number} held          the buttons down during this step
 * @property {number} pressed       the buttons that went down this step
 *
 * @typedef {object} ArcadeGame
 * @property {string} id            kebab-case; also the slug of its leaderboard on Sui
 * @property {string} name          the marquee title, in capitals
 * @property {string} tagline       one line for the poster and the cabinet
 * @property {string} color         the cabinet's main colour
 * @property {string} accent        its trim, buttons and marquee glow
 * @property {{ shape: 'upright'|'tall'|'wide'|'slant', deck: 'stick2'|'stick1'|'buttons2'|'trackball' }} cabinet
 * @property {{ keys: string, label: string }[]} controls   what the control deck shows
 * @property {number} maxScore      the best a fair round can reach; the score server refuses more
 * @property {number} maxTicks      the longest a round can last, in steps
 * @property {(random: () => number) => object} create      a fresh round; random is seeded by the server
 * @property {(s: object, input: ArcadeInput) => void} step  one 1/60 s step
 * @property {(s: object) => boolean} over
 * @property {(s: object) => number} score
 * @property {(s: object, g: CanvasRenderingContext2D, t: number) => void} draw   paint the 320x180 screen
 * @property {(s: object) => number} demo                    the attract mode's player: a BTN mask
 * @property {(g: CanvasRenderingContext2D, w: number, h: number) => void} poster   the game's poster
 *
 * Rules that keep a round replayable (the server must reach the same score):
 * - step() uses only the random it was given, never Math.random() or the clock;
 * - step() does plain arithmetic: + - * /, Math.floor/round/abs/min/max/sqrt/sign.
 *   No Math.sin/cos/atan2/pow/exp in step (browsers may round them differently);
 *   draw() and poster() can use anything;
 * - nothing touches the DOM at import time or in create/step/over/score.
 */

export const W = 320, H = 180;
export const BTN = { LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, A: 16, B: 32 };

// the Den's palette, for games and posters that want to match
export const PAL = {
  ink: '#1b2336', night: '#0d1630', snow: '#eef0f4', snowShade: '#c9d3e0', ice: '#cfeaff',
  sky: '#8fd0ff', skyDeep: '#3d7fd6', blue: '#86c0e6', blueDark: '#3e76b6', gold: '#ffd25a',
  red: '#d8283a', green: '#2aa860', pine: '#1f6b4a', purple: '#7a4fd0', pink: '#ff7ab8', water: '#3ab0ff',
};

// ------------------------------------------------ a 3x5 pixel font
const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', '!': '010010010000010',
  '?': '110001010000010', ':': '000010000010000', '-': '000000111000000', '+': '000010111010000', '/': '001001010100100',
  '*': '101010101000000', '<': '001010100010001', '>': '100010001010100', "'": '010010000000000', '(': '010100100100010',
  ')': '010001001001010', '=': '000111000111000', '#': '101111101111101', '%': '101001010100101', '&': '000101111111010',
  '$': '010010111111010', x: '000101010101000', '_': '000000000000111',
};

/** the width of a line of text, in pixels */
export const textWidth = (str, scale = 1) => Math.max(0, String(str).length * 4 - 1) * scale;

/** draw pixel text; & is a heart, $ a water drop, * a snowflake */
export function text(g, str, x, y, { color = '#ffffff', scale = 1, align = 'left', shadow = null } = {}) {
  const s = String(str).toUpperCase().replace(/X(?=\d)/g, 'x');
  let cx = Math.round(align === 'center' ? x - textWidth(s, scale) / 2 : align === 'right' ? x - textWidth(s, scale) : x);
  const cy = Math.round(y);
  if (shadow) text(g, s, cx + scale, cy + scale, { color: shadow, scale });
  g.fillStyle = color;
  for (const ch of s) {
    const bits = GLYPHS[ch] ?? GLYPHS['?'];
    for (let i = 0; i < 15; i++) if (bits[i] === '1') g.fillRect(cx + (i % 3) * scale, cy + Math.floor(i / 3) * scale, scale, scale);
    cx += 4 * scale;
  }
}

// ------------------------------------------------ sprites from strings
const sheetCache = new Map();
const canvas = (w, h) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

/**
 * a sprite from rows of characters, each a key into palette ('.' is clear);
 * built once and cached, so call it from draw() freely
 */
export function sprite(rows, palette, key = rows.join('|')) {
  const k = key + JSON.stringify(palette);
  let c = sheetCache.get(k);
  if (c) return c;
  c = canvas(rows[0].length, rows.length);
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || !palette[ch]) return;
    g.fillStyle = palette[ch];
    g.fillRect(x, y, 1, 1);
  }));
  sheetCache.set(k, c);
  return c;
}

/** draw a sprite, flipped to face left if asked, at a whole-pixel position */
export function blit(g, img, x, y, { flip = false, scale = 1 } = {}) {
  const w = img.width * scale, h = img.height * scale;
  x = Math.round(x);
  y = Math.round(y);
  if (!flip) { g.drawImage(img, x, y, w, h); return; }
  g.save();
  g.translate(x + w, y);
  g.scale(-1, 1);
  g.drawImage(img, 0, 0, w, h);
  g.restore();
}

// ------------------------------------------------ Lofi, 16x16, facing right
const LOFI_PAL = { o: PAL.ink, W: '#eef0f4', w: '#c9d3e0', b: '#86c0e6', B: '#3e76b6', e: '#f6f6f6', k: '#141418' };
const HEAD = [
  '.....oooooo.....',
  '...ooWWWWWWoo...',
  '..oWWWWWWWWWWo..',
  '.oWWWbbbbbbWWWo.',
  '.oWWbbbbbbbbWWo.',
  'oWWbbbeekbeekWWo',
  'oWWbbbeekbeekWWo',
  'oWWbbbbbbBBbbWWo',
  'oWWWbbbbbbbbWWWo',
  'oWWWWbbbbbbWWWWo',
];
const LOFI_FRAMES = {
  idle: [...HEAD,
    '.oWWWWWWWWWWWWo.',
    'oWWoWWWWWWWWoWWo',
    'oWo.oWWWWWWo.oWo',
    '.o..oWWwwWWo..o.',
    '....oWWooWWo....',
    '....ooo..ooo....'],
  run1: [...HEAD,
    '.oWWWWWWWWWWWWo.',
    'oWWoWWWWWWWWoWWo',
    '.oo.oWWWWWWo.oo.',
    '...oWWwwwWWWo...',
    '..oWWo...oWWo...',
    '..ooo.....ooo...'],
  run2: [...HEAD,
    '.oWWWWWWWWWWWWo.',
    'oWWoWWWWWWWWoWWo',
    '.oo.oWWWWWWo.oo.',
    '....oWWwwWWo....',
    '....oWWoWWo.....',
    '....oooooo......'],
  jump: [
    'oo...oooooo...oo',
    'oWoooWWWWWWoooWo',
    'oWWWWWWWWWWWWWWo',
    '.oWWWbbbbbbWWWo.',
    '.oWWbbbbbbbbWWo.',
    'oWWbbbeekbeekWWo',
    'oWWbbbeekbeekWWo',
    'oWWbbbbbbBBbbWWo',
    'oWWWbbbbbbbbWWWo',
    'oWWWWbbbbbbWWWWo',
    '.oWWWWWWWWWWWWo.',
    '..oWWWWWWWWWWo..',
    '...oWWWwwWWWo...',
    '...oWWo..oWWo...',
    '...oWo....oWo...',
    '...oo......oo...'],
  hurt: [...HEAD.slice(0, 5),
    'oWWbbbkbkbkbkWWo',
    'oWWbbbbkbbbkbWWo',
    'oWWbbbkbkbkbkWWo',
    'oWWWbbbbBBbbWWWo',
    'oWWWWbbbbbbWWWWo',
    '.oWWWWWWWWWWWWo.',
    'oWWoWWWWWWWWoWWo',
    'oWo.oWWWWWWo.oWo',
    '.o..oWWwwWWo..o.',
    '....oWWooWWo....',
    '....ooo..ooo....'],
};

/** draw Lofi (16x16 at scale 1); frame: idle | run1 | run2 | jump | hurt */
export function drawLofi(g, x, y, { frame = 'idle', flip = false, scale = 1, tint = null } = {}) {
  const pal = tint ? { ...LOFI_PAL, ...tint } : LOFI_PAL;
  blit(g, sprite(LOFI_FRAMES[frame] || LOFI_FRAMES.idle, pal, `lofi-${frame}`), x, y, { flip, scale });
}

// ------------------------------------------------ small drawing helpers
export const rect = (g, x, y, w, h, color) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

/** a vertical sky gradient across the whole screen */
export function sky(g, top, bottom, w = W, h = H) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, top);
  gr.addColorStop(1, bottom);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
}

/** the blinking prompt and best line an attract screen shows */
export function attractLine(g, t, line = 'PRESS START') {
  if (Math.floor(t * 2) % 2 === 0) text(g, line, W / 2, H - 22, { color: PAL.gold, scale: 2, align: 'center', shadow: PAL.ink });
}

// a seeded random (mulberry32): the same as the arenas use
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------ replay
/**
 * Play a round again from its seed and its held buttons, run-length coded as
 * [[mask, steps], ...]: what the score server does before it signs a score.
 * Returns the score, or -1 if the inputs don't describe a finished round.
 */
export function replay(game, seed, held) {
  const s = game.create(seeded(seed));
  let prev = 0, ticks = 0;
  for (const [mask, n] of held) {
    for (let i = 0; i < n; i++) {
      if (game.over(s) || ++ticks > game.maxTicks) return -1;
      game.step(s, { held: mask, pressed: mask & ~prev });
      prev = mask;
    }
  }
  return game.over(s) ? game.score(s) : -1;
}

/** records a round's held buttons as the run-length list replay() reads */
export function recorder() {
  const held = [];
  return {
    held,
    push(mask) {
      const last = held[held.length - 1];
      if (last && last[0] === mask) last[1]++;
      else held.push([mask, 1]);
    },
  };
}
