// ---------------------------------------------------------------- loading art
// A 320x180 pixel-art scene drawn every frame and scaled up with
// nearest-neighbour: dusk over Lofiland. An aurora ripples over two mountain
// ranges, and on the horizon the park is lighting up: the Big Top, the Glow
// Wheel turning, a coaster car looping its track, strings of bulbs. Lofi
// walks toward it through the snow with his lantern while the pines and
// the snow drift past. Runs before the 3D scene has loaded.
export function startLoading() {
  const cv = document.getElementById('loadArt'), g = cv.getContext('2d');
  const W = 320, H = 180;
  // cover the screen: crop the canvas to the window's aspect
  const fit = () => {
    const a = innerWidth / innerHeight;
    cv.style.width = a > W / H ? '100%' : `${(a < 1 ? 100 * (W / H) / a : 100 * (W / H) / a)}%`;
    cv.style.height = a > W / H ? `${100 * a / (W / H)}%` : '100%';
    cv.style.left = a > W / H ? '0' : `${-(parseFloat(cv.style.width) - 100) / 2}%`;
    cv.style.top = a > W / H ? `${-(parseFloat(cv.style.height) - 100) / 2}%` : '0';
  };
  fit();
  addEventListener('resize', fit);
  const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ridge = (x, seed, scale, amp) => {
    let v = 0, f = 1, a = 1;
    for (let o = 0; o < 4; o++) {
      const t = (x * f) / scale, i = Math.floor(t), u = t - i, s = u * u * (3 - 2 * u);
      v += a * (hash(i, seed + o) * (1 - s) + hash(i + 1, seed + o) * s);
      f *= 2.3; a *= 0.45;
    }
    return Math.pow(v / 1.7, 1.6) * amp;
  };
  const SKY = ['#0d1240', '#16205a', '#22327a', '#344a98', '#5a64b0', '#9a7fc0', '#e0a6c0']; // dusk, top to horizon
  const LOFI = [ // 16 x 15, two leg frames below
    '.....wwwwww.....', '...wwwwwwwwww...', '..wwwwwwwwwwww..', '.wwwbbbbbbbbwww.', 'dwwbbbbbbbbbbwwd', 'dwwbekbbbbekbwwd',
    '.wwbbbbddbbbbww.', '.wwbbbbbbbbbbww.', '..wwbbddddbbww..', '...wwwbbbbwww...', '..wwwwwwwwwwww..', '.wwwwwwwwwwwwww.',
    'bwwwwwwwwwwwwwwb', 'bwwwwwwwwwwwwwwb', '.swwwwwwwwwwwws.'];
  const LEGS = [['..wwwww..wwwww..', '..wwww....wwww..', '..bbbb....bbbb..'], ['...wwww..wwww...', '...wwww...wwww..', '..bbbb.....bbbb.']];
  const PAL = { w: '#f4f6ff', s: '#c6d0ea', b: '#76b6e2', d: '#3f78c0', e: '#ffffff', k: '#141820' };
  const BULBS = ['#ff4a6a', '#ffd25a', '#7fe8ff', '#7dffb0', '#c08aff'];
  const flakes = Array.from({ length: 90 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, v: 6 + hash(i, 3) * 14, s: hash(i, 4) > 0.8 ? 2 : 1 }));
  const stars = Array.from({ length: 70 }, (_, i) => ({ x: Math.floor(hash(i, 9) * W), y: Math.floor(hash(i, 10) * 70), p: hash(i, 11) * 6 }));
  let t0 = performance.now(), raf;
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const frame = (now) => {
    const t = Math.max(0, (now - t0) / 1000); // rAF's first timestamp can be a hair before t0
    // dusk sky in hard bands, stars, and an aurora rippling in stepped columns
    SKY.forEach((c, i) => px(0, i * 17, W, 18, c));
    px(0, 119, W, 61, SKY[6]);
    for (const s of stars) if (Math.sin(t * 2 + s.p) > -0.3) px(s.x, s.y, 1, 1, '#e8ecff');
    for (let x = 0; x < W; x += 2) {
      const y = 28 + Math.sin(x / 34 + t * 0.6) * 8 + Math.sin(x / 13 - t * 0.9) * 3;
      const k = 0.5 + 0.5 * Math.sin(x / 21 + t);
      g.globalAlpha = 0.18 + k * 0.22;
      px(x, y, 2, 14 + k * 10, x % 6 ? '#7dffc8' : '#b48aff');
      g.globalAlpha = 1;
    }
    // far range (slow parallax), then the park on the horizon, then the near range
    for (let x = 0; x < W; x++) {
      const h1 = 50 + ridge(x + t * 2, 3, 70, 55);
      px(x, 132 - h1, 1, h1, '#4a4f8a');
      px(x, 132 - h1, 1, Math.min(6, h1), '#c8cdf0');
    }
    const P = 196; // the park's centre on the horizon
    // the Glow Wheel: a ring of bulbs turning, spokes, gondolas, a stand
    const WX = P + 42, WY = 98, R = 20, turn = t * 0.5;
    for (let k = 0; k < 36; k++) { px(WX - 2 - k * 0.3, WY + k, 1, 1, '#8a90d0'); px(WX + 2 + k * 0.3, WY + k, 1, 1, '#8a90d0'); }
    for (let k = 0; k < 8; k++) {
      const a = turn + (k / 8) * Math.PI * 2;
      for (let r = 0; r < R; r += 2) px(WX + Math.cos(a) * r, WY + Math.sin(a) * r, 1, 1, '#a8b0ee');
      px(WX + Math.cos(a) * R - 2, WY + Math.sin(a) * R, 4, 4, BULBS[k % 5]);
    }
    for (let k = 0; k < 64; k++) { const a = (k / 64) * Math.PI * 2; px(WX + Math.cos(a) * R, WY + Math.sin(a) * R, 1, 1, Math.sin(t * 4 + k * 0.7) > -0.2 ? '#fff2b0' : '#8a90d0'); }
    px(WX - 1, WY - 1, 3, 3, '#ffd25a');
    // the coaster: a wavy track on stilts, a car running along it
    const track = (x) => 104 + Math.sin((x - P + 90) / 14) * 9 + Math.sin((x - P + 90) / 5.5) * 2;
    for (let x = P - 96; x < P - 30; x++) {
      px(x, track(x), 1, 2, '#e0283a');
      if (x % 7 === 0) px(x, track(x) + 2, 1, 134 - track(x), '#2a2f5a');
    }
    const cx = P - 96 + ((t * 26) % 66);
    px(cx - 3, track(cx) - 4, 7, 4, '#ffd25a'); px(cx - 2, track(cx) - 6, 2, 2, '#f4f6ff');
    // the Big Top: a striped tent with a flag and a scalloped rim
    const BX = P - 6, BY = 134;
    for (let k = 0; k < 30; k++) {
      const half = Math.floor(4 + k * 1.05), y = BY - 30 + k;
      for (let x = -half; x <= half; x++) px(BX + x, y, 1, 1, Math.floor((x + 40) / 4) % 2 ? '#f4ead8' : '#d8283a');
    }
    px(BX, BY - 38, 1, 8, '#2a2f5a'); px(BX + 1, BY - 38, 6, 4, '#ffd25a');
    for (let x = -34; x <= 34; x += 4) px(BX + x, BY - 1, 3, 2, '#ffd25a');
    // strings of bulbs swinging between the rides
    for (let x = P - 100; x < P + 76; x += 4) {
      const y = 126 + Math.sin((x - P) / 22) * 3;
      px(x, y, 1, 1, Math.floor(t * 3 + x / 4) % 3 ? BULBS[(x / 4) % 5 | 0] : '#3a4080');
    }
    for (let x = 0; x < W; x++) {
      const h2 = 22 + ridge(x + t * 5 + 900, 7, 45, 26);
      if (x > P - 104 && x < P + 70) continue; // the park sits in a gap in the near range
      px(x, 142 - h2, 1, h2, '#303868');
      px(x, 142 - h2, 1, Math.min(5, h2), '#e8ecff');
    }
    // snow ground, tracks in it and pines drifting past
    px(0, 140, W, 40, '#dfe6f8'); px(0, 140, W, 2, '#b8c4e6');
    for (let x = 0; x < W; x += 8) px((x - t * 12 % 8 + W) % W, 166 + (x % 16 ? 0 : 3), 4, 1, '#c8d2ee');
    for (let i = 0; i < 12; i++) {
      const x = ((i * 53 + 13 - t * 9) % (W + 40) + W + 40) % (W + 40) - 20, h = 16 + (i % 3) * 6;
      if (x > P - 110 && x < P + 70 && i % 2) continue; // keep the view of the park
      for (let k = 0; k < h; k++) {
        const half = Math.floor((k / h) * (h / 3));
        px(x - half, 140 - h + k, half * 2 + 1, 1, k % 4 === 0 ? '#dfe8f8' : '#1f4a48');
      }
      px(x, 140, 1, 3, '#4a3424');
    }
    // Lofi walking toward the park with his lantern (the world scrolls past)
    const step = Math.floor(t * 5) % 2, bob = step ? 1 : 0, lx = 96, ly = 120 + bob * 2, K = 2;
    const glow = 0.55 + Math.sin(t * 7) * 0.08;
    g.globalAlpha = 0.22 * glow; px(lx + 18, ly + 2, 26, 26, '#ffd27a'); g.globalAlpha = 0.35 * glow; px(lx + 24, ly + 8, 14, 14, '#ffe6a0'); g.globalAlpha = 1;
    LOFI.concat(LEGS[step]).forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') px(lx + i * K, ly + (j - (j > 14 ? bob : 0)) * K, K, K, PAL[c]); }));
    px(lx + 30, ly + 12, 1, 4, '#2a2f3a'); px(lx + 28, ly + 16, 5, 6, '#ffe6a0'); px(lx + 28, ly + 15, 5, 1, '#2a2f3a'); px(lx + 28, ly + 22, 5, 1, '#2a2f3a');
    px(lx + 2, ly + 18 * K + 1, 28, 2, 'rgba(40,50,110,0.3)');
    // snow
    for (const f of flakes) {
      f.y += f.v / 60; f.x += Math.sin(t + f.v) * 0.15;
      if (f.y > H) { f.y = -2; f.x = Math.random() * W; }
      px(f.x, f.y, f.s, f.s, '#ffffff');
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  // facts about the cause, rotating while things load
  // facts about the cause and tips for the park, taking turns
  const FACTS = [
    '💧 Lofi has raised <b>~$250K</b> for charity: <b>12 water wells</b> built, 2 more nearly finished.',
    '🎢 <b>Tip:</b> seven rides wait in the caves. <b>G</b> opens the Ride Pass.',
    '💧 <b>12 water wells</b> funded so far, from Pakistan to Nigeria.',
    '✦ <b>Tip:</b> follow the gold arrow. The bar at the top always shows your next step.',
    '💧 Clean water for <b>25,000+ people</b> across 5 countries.',
    '🕹️ <b>Tip:</b> sit at a cabinet in the Lofi Arcade with <b>E</b> to play a 2D game inside the game.',
    '💧 Solar facilities produce <b>65,000+ litres</b> of clean water a day.',
    '⛽ <b>Tip:</b> gas is on us. Play as a guest or connect any Sui wallet to keep your scores on Sui.',
  ];
  const factEl = document.getElementById('fact');
  let fi = 0;
  const nextFact = () => { factEl.innerHTML = FACTS[fi++ % FACTS.length]; };
  nextFact();
  const factTimer = setInterval(nextFact, 3200);
  let shown = 0;
  const fill = document.getElementById('barFill'), pct = document.getElementById('loadPct'), step = document.getElementById('loadStep');
  window.__loading = {
    progress(p, label) {
      shown = Math.max(shown, Math.min(0.97, p));
      fill.style.width = `${(shown * 100).toFixed(1)}%`;
      pct.textContent = `${Math.round(shown * 100)}%`;
      if (label) step.textContent = label;
    },
    done() {
      fill.style.width = '100%';
      pct.textContent = '100%';
      step.textContent = 'Ready!';
      clearInterval(factTimer);
      setTimeout(() => {
        document.getElementById('loading').classList.add('hidden');
        setTimeout(() => cancelAnimationFrame(raf), 900);
      }, 350);
    },
  };
}
