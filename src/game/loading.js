// ---------------------------------------------------------------- loading art
// A tiny 320x180 pixel-art scene drawn every frame and scaled up with
// nearest-neighbour: morning sky, two mountain ranges, pines, falling snow
// and Lofi walking along the snow. Runs before the 3D scene has loaded.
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
  const SKY = ['#3d86dc', '#5b9ee6', '#7db5ee', '#a3cbf3', '#c9e0f6', '#f2e6d6'];
  const LOFI = [ // 16 x 18, two leg frames below
    '.....wwwwww.....', '...wwwwwwwwww...', '..wwwwwwwwwwww..', '.wwwbbbbbbbbwww.', 'dwwbbbbbbbbbbwwd', 'dwwbekbbbbekbwwd',
    '.wwbbbbddbbbbww.', '.wwbbbbbbbbbbww.', '..wwbbddddbbww..', '...wwwbbbbwww...', '..wwwwwwwwwwww..', '.wwwwwwwwwwwwww.',
    'bwwwwwwwwwwwwwwb', 'bwwwwwwwwwwwwwwb', '.swwwwwwwwwwwws.'];
  const LEGS = [['..wwwww..wwwww..', '..wwww....wwww..', '..bbbb....bbbb..'], ['...wwww..wwww...', '...wwww...wwww..', '..bbbb.....bbbb.']];
  const PAL = { w: '#ffffff', s: '#d6e2f0', b: '#76b6e2', d: '#3f78c0', e: '#ffffff', k: '#141820' };
  const flakes = Array.from({ length: 90 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, v: 6 + hash(i, 3) * 14, s: hash(i, 4) > 0.8 ? 2 : 1 }));
  let t0 = performance.now(), raf;
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const frame = (now) => {
    const t = Math.max(0, (now - t0) / 1000); // rAF's first timestamp can be a hair before t0
    // sky in hard bands
    SKY.forEach((c, i) => px(0, i * 18, W, 18 + 1, c));
    px(0, 108, W, 72, SKY[5]);
    // sun with a stepped halo
    px(250, 30, 16, 16, '#fff6d8'); px(248, 34, 20, 8, '#fff6d8'); px(254, 28, 8, 20, '#fff6d8');
    // far range (slow parallax) and near range
    for (let x = 0; x < W; x++) {
      const h1 = 60 + ridge(x + t * 2, 3, 70, 60);
      px(x, 140 - h1, 1, h1, '#a9b7d8');
      px(x, 140 - h1, 1, Math.min(8, h1), '#eef3fb');
      const h2 = 30 + ridge(x + t * 5 + 900, 7, 45, 40);
      px(x, 150 - h2, 1, h2, '#7b8db8');
      px(x, 150 - h2, 1, Math.min(6, h2), '#ffffff');
    }
    // snow ground with a soft step and pines
    px(0, 146, W, 34, '#f4f8fe'); px(0, 146, W, 2, '#dfe8f4');
    for (let x = 0; x < W; x += 8) px((x - t * 12 % 8 + W) % W, 168 + (x % 16 ? 0 : 3), 4, 1, '#e3ebf6'); // tracks in the snow
    for (let i = 0; i < 14; i++) {
      const x = ((i * 47 + 13 - t * 9) % (W + 40) + W + 40) % (W + 40) - 20, h = 16 + (i % 3) * 6;
      for (let k = 0; k < h; k++) {
        const half = Math.floor((k / h) * (h / 3));
        px(x - half, 146 - h + k, half * 2 + 1, 1, k % 4 === 0 ? '#e9f1f8' : '#2f6a58');
      }
      px(x, 146, 1, 3, '#6b4a2e');
    }
    // Lofi walking in place on the snow (the world scrolls past)
    const step = Math.floor(t * 5) % 2, bob = step ? 1 : 0, lx = 144, ly = 124 + bob * 2, K = 2;
    LOFI.concat(LEGS[step]).forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') px(lx + i * K, ly + (j - (j > 14 ? bob : 0)) * K, K, K, PAL[c]); }));
    px(lx + 2, ly + 18 * K + 1, 28, 2, 'rgba(60,90,140,0.25)');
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
  const FACTS = [
    'Lofi Foundation has raised <b>$230K+</b> for clean water and more.',
    '<b>12 water wells</b> funded so far, from Pakistan to Nigeria.',
    'Clean water for <b>25,000+ people</b> across 5 countries.',
    'Solar facilities produce <b>65,000+ litres</b> of clean water a day.',
    'Lofi woke up to a warming world, determined to restore <b>Earth’s water</b>.',
  ];
  const factEl = document.getElementById('fact');
  let fi = 0;
  const nextFact = () => { factEl.innerHTML = '💧 ' + FACTS[fi++ % FACTS.length]; };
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
