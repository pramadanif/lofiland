// Draws the three wallet images for Lofiglow's NFTs as 32x32 pixel art,
// scales them up to 512x512 with nearest-neighbour, and writes PNGs.
//
// Node has no canvas, so this file carries a tiny PNG encoder built on the
// zlib module that ships with node. Run with: node art/make.mjs

import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const N = 32; // art resolution
const SCALE = 16; // 32 * 16 = 512

// Navy / gold / ice-blue palette shared by all three pieces.
const C = {
  night: '#0b1430',
  navy: '#14214a',
  dusk: '#1f3166',
  star: '#c9d8ff',
  snow: '#eef6ff',
  amber: '#d0901c',
  goldDark: '#8a5a17',
  gold: '#e0a526',
  goldLight: '#f7d35c',
  cream: '#fff3b8',
  flame: '#ff9a2e',
  white: '#ffffff',
  iceDark: '#2b5fa8',
  ice: '#5fa8e8',
  iceLight: '#a9dcff',
  red: '#c8324a',
  redDark: '#8c1f33',
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function canvas(bg) {
  const px = Array.from({ length: N * N }, () => hex(bg));
  const set = (x, y, c) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    px[y * N + x] = typeof c === 'string' ? hex(c) : c;
  };
  const get = (x, y) => px[y * N + x];
  return { px, set, get };
}

// Soft circular glow: blends the glow colour into whatever is underneath,
// stepped into bands so it still reads as pixel art.
function glow(cv, cx, cy, r, color, strength = 0.55) {
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d > r) continue;
      const band = Math.ceil((1 - d / r) * 4) / 4; // 4 bands
      cv.set(x, y, mix(cv.get(x, y), hex(color), band * strength));
    }
  }
}

// A few fixed stars and snowflakes so the background isn't flat.
function sky(cv) {
  const stars = [[3, 3], [27, 4], [6, 27], [25, 26], [29, 15], [2, 16], [12, 2], [20, 29]];
  for (const [x, y] of stars) cv.set(x, y, C.star);
  const flakes = [[5, 9], [26, 10], [8, 21], [24, 20]];
  for (const [x, y] of flakes) {
    cv.set(x, y, C.snow);
    cv.set(x - 1, y, C.dusk);
    cv.set(x + 1, y, C.dusk);
    cv.set(x, y - 1, C.dusk);
    cv.set(x, y + 1, C.dusk);
  }
}

function rect(cv, x0, y0, x1, y1, c) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cv.set(x, y, c);
}

// --- GlowLantern: a warm gold lantern, lit at the Well of Light ---
function lantern() {
  const cv = canvas(C.night);
  sky(cv);
  glow(cv, 16, 17, 15, C.amber, 0.4);
  // hanging ring
  rect(cv, 14, 3, 17, 3, C.goldDark);
  cv.set(13, 4, C.goldDark); cv.set(18, 4, C.goldDark);
  cv.set(13, 5, C.goldDark); cv.set(18, 5, C.goldDark);
  rect(cv, 15, 6, 16, 6, C.goldDark);
  // cap (stepped roof)
  rect(cv, 13, 7, 18, 7, C.gold);
  rect(cv, 11, 8, 20, 8, C.gold);
  rect(cv, 9, 9, 22, 9, C.goldDark);
  // frame
  rect(cv, 10, 10, 21, 23, C.goldDark);
  // glass, lit from the middle out
  for (let y = 11; y <= 22; y++) {
    for (let x = 11; x <= 20; x++) {
      const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 17);
      cv.set(x, y, d < 2.5 ? C.cream : d < 4.5 ? C.goldLight : C.gold);
    }
  }
  // window bars
  for (let y = 11; y <= 22; y++) { cv.set(15, y, mix(hex(C.goldDark), hex(C.gold), 0.4)); }
  for (let x = 11; x <= 20; x++) { cv.set(x, 16, mix(hex(C.goldDark), hex(C.gold), 0.4)); }
  // flame sits over the bars
  rect(cv, 15, 15, 16, 19, C.flame);
  rect(cv, 15, 16, 16, 18, C.cream);
  cv.set(16, 14, C.flame);
  cv.set(15, 17, C.white); cv.set(16, 17, C.white);
  // base
  rect(cv, 9, 24, 22, 24, C.goldDark);
  rect(cv, 11, 25, 20, 25, C.gold);
  rect(cv, 13, 26, 18, 26, C.goldDark);
  // glass highlight
  rect(cv, 12, 11, 12, 14, C.cream);
  return cv;
}

// --- ArenaBadge: a medal on a ribbon, earned in a community arena ---
function badge() {
  const cv = canvas(C.navy);
  sky(cv);
  glow(cv, 16, 20, 13, C.amber, 0.32);
  // ribbon: two straps meeting behind the medal
  for (let y = 2; y <= 13; y++) {
    const off = Math.floor((y - 2) / 2);
    for (let w = 0; w < 4; w++) {
      cv.set(8 + off + w, y, w === 0 ? C.redDark : C.red);
      cv.set(23 - off - w, y, w === 0 ? C.iceDark : C.ice);
    }
  }
  // medal disc
  const cx = 16, cy = 20;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= 9) cv.set(x, y, d > 7.6 ? C.goldDark : d > 6.4 ? C.gold : C.goldLight);
    }
  }
  // five-point star, tested per pixel against the star polygon
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 6.4 : 2.7;
    pts.push([cx + r * Math.cos(a), cy + 0.5 + r * Math.sin(a)]);
  }
  const inside = (px, py) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (inside(x + 0.5, y + 0.5)) cv.set(x, y, y < cy ? C.white : C.cream);
  }
  // shine on the rim
  cv.set(11, 15, C.cream); cv.set(12, 14, C.cream); cv.set(13, 13, C.cream);
  return cv;
}

// --- PatronLantern: a blue water drop holding a small warm light ---
function patron() {
  const cv = canvas(C.night);
  sky(cv);
  glow(cv, 16, 19, 15, C.ice, 0.38);
  const cx = 15.5, cy = 19.5, r = 8.5, tip = 4;
  const inDrop = (x, y) => {
    const px = x + 0.5, py = y + 0.5;
    if (Math.hypot(px - cx, py - cy) <= r) return true;
    if (py >= tip && py <= cy) return Math.abs(px - cx) <= (r * (py - tip)) / (cy - tip);
    return false;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!inDrop(x, y)) continue;
    // outline where a neighbour is outside the drop
    const edge = !inDrop(x - 1, y) || !inDrop(x + 1, y) || !inDrop(x, y - 1) || !inDrop(x, y + 1);
    const shade = (x + 0.5 - cx) / r + (y + 0.5 - cy) / (r * 2); // light from top-left
    cv.set(x, y, edge ? C.iceDark : shade < -0.35 ? C.iceLight : shade < 0.35 ? C.ice : C.iceDark);
  }
  // highlight streak
  cv.set(11, 15, C.white); cv.set(11, 16, C.white); cv.set(12, 14, C.white); cv.set(11, 17, C.iceLight);
  // the small gold light inside
  glow(cv, 16, 21, 3.5, C.goldLight, 0.4);
  rect(cv, 15, 20, 16, 22, C.goldLight);
  cv.set(15, 21, C.cream); cv.set(16, 21, C.cream);
  cv.set(16, 19, C.flame); cv.set(15, 23, C.gold); cv.set(16, 23, C.gold);
  return cv;
}

// --- Plush prizes from the Giant Claw ---
// Each sits on a soft glow tinted by rarity, the way a prize shelf is lit.

const RARITY_GLOW = {
  common: '#7fa6cf',
  uncommon: '#5cc49a',
  rare: '#4f8fe0',
  epic: '#9a6be0',
  legendary: '#d0901c',
};

// Filled ellipse with a one-pixel outline where it meets the outside.
function blob(cv, cx, cy, rx, ry, fill, outline) {
  const inside = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!inside(x, y)) continue;
    const edge = outline && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
    cv.set(x, y, edge ? outline : fill);
  }
}

// A 2x2 eye: white with the pupil looking slightly in.
function eye(cv, x, y, right) {
  rect(cv, x, y, x + 1, y + 1, C.white);
  cv.set(right ? x : x + 1, y + 1, '#141418');
  cv.set(right ? x : x + 1, y, '#141418');
}

function sparkle(cv, x, y, c) {
  cv.set(x, y, C.white);
  cv.set(x - 1, y, c); cv.set(x + 1, y, c); cv.set(x, y - 1, c); cv.set(x, y + 1, c);
}

function shelf(cv) {
  rect(cv, 4, 29, 27, 29, C.dusk);
  rect(cv, 6, 30, 25, 30, C.navy);
}

function penguin() {
  const cv = canvas(C.night);
  sky(cv);
  glow(cv, 16, 18, 14, RARITY_GLOW.common, 0.35);
  shelf(cv);
  blob(cv, 9.5, 20, 2.5, 5, '#1c2440', '#0a0f1f'); // flippers
  blob(cv, 22.5, 20, 2.5, 5, '#1c2440', '#0a0f1f');
  blob(cv, 16, 18.5, 7.5, 10, '#1c2440', '#0a0f1f'); // body
  blob(cv, 16, 21, 5, 6.5, C.snow, null); // belly
  blob(cv, 16, 13, 4.5, 3.5, C.snow, null); // face
  eye(cv, 13, 12, false);
  eye(cv, 17, 12, true);
  rect(cv, 15, 15, 16, 15, C.flame); // beak
  rect(cv, 15, 16, 16, 16, C.gold);
  rect(cv, 9, 17, 22, 18, C.red); // scarf
  rect(cv, 19, 19, 20, 22, C.red);
  rect(cv, 9, 17, 22, 17, '#e0485f');
  rect(cv, 11, 28, 14, 28, C.flame); // feet
  rect(cv, 17, 28, 20, 28, C.flame);
  return cv;
}

// Lofi-style yeti: white fur, light-blue face. `pal` recolours it.
const YETI = {
  fur: '#eef0f4', furEdge: '#9fb0c8', face: '#86c0e6', faceDark: '#3e76b6', faceLight: '#a9d6f2',
};
const GOLD_YETI = {
  fur: '#f7d35c', furEdge: '#8a5a17', face: '#e0a526', faceDark: '#8a5a17', faceLight: '#fff3b8',
};

function yetiFigure(cv, pal, headY = 15) {
  blob(cv, 8.5, 22, 3, 4, pal.fur, pal.furEdge); // arms
  blob(cv, 23.5, 22, 3, 4, pal.fur, pal.furEdge);
  blob(cv, 16, 23, 8, 6, pal.fur, pal.furEdge); // body
  blob(cv, 12, 28, 2.5, 1.5, pal.fur, pal.furEdge); // feet
  blob(cv, 20, 28, 2.5, 1.5, pal.fur, pal.furEdge);
  blob(cv, 16, headY, 9, 8, pal.fur, pal.furEdge); // head
  // fur tufts on top
  cv.set(13, headY - 8, pal.fur); cv.set(16, headY - 9, pal.fur); cv.set(16, headY - 8, pal.fur); cv.set(19, headY - 8, pal.fur);
  blob(cv, 16, headY + 1.5, 6, 4.5, pal.face, pal.faceDark); // face
  rect(cv, 12, headY - 1, 14, headY - 1, pal.faceDark); // brows
  rect(cv, 17, headY - 1, 19, headY - 1, pal.faceDark);
  eye(cv, 12, headY, false);
  eye(cv, 18, headY, true);
  rect(cv, 15, headY + 2, 16, headY + 2, pal.faceDark); // nose
  rect(cv, 14, headY + 4, 17, headY + 4, pal.faceDark); // smile
  cv.set(13, headY + 3, pal.faceDark); cv.set(18, headY + 3, pal.faceDark);
  rect(cv, 13, headY + 5, 18, headY + 5, pal.faceLight); // chin under the smile
  cv.set(12, headY + 3, pal.faceLight); cv.set(19, headY + 3, pal.faceLight); // cheeks
}

function miniYeti() {
  const cv = canvas(C.night);
  sky(cv);
  glow(cv, 16, 18, 14, RARITY_GLOW.uncommon, 0.35);
  shelf(cv);
  yetiFigure(cv, YETI, 14);
  return cv;
}

function reindeer() {
  const cv = canvas(C.night);
  sky(cv);
  glow(cv, 16, 18, 14, RARITY_GLOW.rare, 0.38);
  shelf(cv);
  const brown = '#8a5a2b', edge = '#4a2c12', light = '#c89a64', antler = '#d9b27a';
  // antlers: a trunk and two tines each side
  for (const s of [-1, 1]) {
    const bx = 16 + s * 5;
    for (let y = 3; y <= 9; y++) cv.set(bx + s * Math.floor((9 - y) / 2), y, antler);
    cv.set(bx + s * 3, 4, antler); cv.set(bx + s * 4, 3, antler);
    cv.set(bx - s, 5, antler); cv.set(bx - s * 2, 4, antler);
  }
  blob(cv, 9, 12, 3, 1.6, brown, edge); // ears
  blob(cv, 23, 12, 3, 1.6, brown, edge);
  blob(cv, 16, 25, 7, 5, brown, edge); // body
  blob(cv, 16, 26, 4, 3, light, null);
  blob(cv, 16, 16, 7, 7, brown, edge); // head
  blob(cv, 16, 20, 4.5, 3, light, edge); // muzzle
  eye(cv, 12, 14, false);
  eye(cv, 18, 14, true);
  rect(cv, 15, 18, 16, 19, C.red); // the famous nose
  cv.set(15, 18, '#ff7a8a');
  rect(cv, 15, 21, 16, 21, edge);
  rect(cv, 10, 22, 21, 22, C.gold); // collar
  cv.set(16, 23, C.goldLight);
  return cv;
}

function santaLofi() {
  const cv = canvas(C.night);
  sky(cv);
  glow(cv, 16, 18, 14, RARITY_GLOW.epic, 0.38);
  shelf(cv);
  yetiFigure(cv, YETI, 16);
  // Santa hat: red cone leaning right, white brim and pom-pom
  for (let y = 3; y <= 9; y++) {
    const half = Math.floor((y - 2) * 1.1);
    const lean = Math.floor((9 - y) * 0.9);
    for (let x = 16 - half + lean; x <= 16 + half + lean; x++) cv.set(x, y, y === 3 ? C.redDark : C.red);
  }
  rect(cv, 7, 9, 25, 10, C.snow);
  rect(cv, 7, 10, 25, 10, '#cfdcec');
  blob(cv, 24, 3, 2, 2, C.snow, '#cfdcec');
  return cv;
}

function goldenLofi() {
  const cv = canvas(C.night);
  sky(cv);
  glow(cv, 16, 17, 15, RARITY_GLOW.legendary, 0.5);
  shelf(cv);
  yetiFigure(cv, GOLD_YETI, 14);
  sparkle(cv, 4, 6, C.goldLight);
  sparkle(cv, 27, 8, C.goldLight);
  sparkle(cv, 26, 22, C.cream);
  sparkle(cv, 5, 20, C.cream);
  sparkle(cv, 22, 3, C.goldLight);
  cv.set(12, 9, C.white); cv.set(11, 10, C.cream); // shine on the head
  return cv;
}

// --- PNG encoding (RGBA, 8-bit, filter 0 on every row) ---
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(cv) {
  const W = N * SCALE;
  const raw = Buffer.alloc((W * 4 + 1) * W);
  for (let y = 0; y < W; y++) {
    const row = y * (W * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < W; x++) {
      const [r, g, b] = cv.get(Math.floor(x / SCALE), Math.floor(y / SCALE));
      raw.set([r, g, b, 255], row + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(W, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const pieces = [
  ['lantern', lantern],
  ['badge', badge],
  ['patron', patron],
  ['plush-0-penguin', penguin],
  ['plush-1-mini-yeti', miniYeti],
  ['plush-2-reindeer', reindeer],
  ['plush-3-santa-lofi', santaLofi],
  ['plush-4-golden-lofi', goldenLofi],
];

for (const [name, draw] of pieces) {
  const file = join(HERE, `${name}.png`);
  writeFileSync(file, png(draw()));
  console.log('wrote', file);
}
