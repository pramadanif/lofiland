// The Ride Pass (G): the Mystic Games rides in one window, styled like a
// game store. Each card plays a little scene of its ride; a card opens the
// ride's page, and "Take me there" walks Lofi (with a quick fade) to the
// front of its cave in the hill wall.
import { RIDES, ICON_PAL } from './registry.js';
import D from '../../sui/deployment.json';

const W = 320, H = 200; // a card's scene, in pixels before it's scaled up
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function yeti(g, x, y, s = 2, face = '#86c0e6') {
  rect(g, '#1b2336', x - s, y - s, 14 * s + 2 * s, 16 * s + 2 * s);
  rect(g, '#eef0f4', x, y, 14 * s, 16 * s);
  rect(g, face, x + 3 * s, y + 3 * s, 8 * s, 6 * s);
  rect(g, '#141418', x + 4 * s, y + 5 * s, 2 * s, 2 * s);
  rect(g, '#141418', x + 8 * s, y + 5 * s, 2 * s, 2 * s);
}
function sky(g, a, b) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function hills(g, color, base, amp, f, ph) { g.fillStyle = color; for (let x = 0; x < W; x += 4) g.fillRect(x, base - amp * Math.abs(Math.sin(x * f + ph)), 4, H); }

// each ride's scene; t in seconds, fast when the card is hovered
const SCENES = {
  'yeti-kart'(g, t) {
    sky(g, '#9fd7ff', '#eaf6ff');
    hills(g, '#c9e2f6', 104, 34, 0.015, 0);
    rect(g, '#e9eef6', 0, 140, W, 60); rect(g, '#7a8499', 0, 150, W, 30);
    for (let i = 0; i < 12; i++) rect(g, '#ffffff', ((i * 60 - t * 220) % 720 + 720) % 720 - 40, 164, 28, 4);
    for (let i = 0; i < 8; i++) rect(g, i % 2 ? '#e0283a' : '#ffffff', ((i * 40 - t * 220) % 320 + 320) % 320, 146, 40, 4);
    const bx = 120 + Math.sin(t * 2) * 14;
    rect(g, '#1b2336', bx - 2, 142, 72, 24); rect(g, '#e0283a', bx, 144, 68, 20); rect(g, '#9a1430', bx, 158, 68, 6);
    rect(g, '#141418', bx + 4, 160, 16, 12); rect(g, '#141418', bx + 48, 160, 16, 12);
    yeti(g, bx + 22, 110, 2);
    for (let i = 0; i < 4; i++) rect(g, '#ffffff', bx - 18 - i * 14 - (t * 60 % 14), 154 + (i % 2) * 6, 8, 3);
  },
  'sui-surfers'(g, t) {
    sky(g, '#5fb6ff', '#d8f0ff');
    g.fillStyle = '#eaf6ff'; g.beginPath(); g.moveTo(0, H); g.lineTo(W / 2 - 16, 60); g.lineTo(W / 2 + 16, 60); g.lineTo(W, H); g.fill();
    g.strokeStyle = '#9cc8ec'; g.lineWidth = 2; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + k * 6, 60); g.lineTo(W / 2 + k * 60, H); g.stroke(); }
    for (let i = 0; i < 7; i++) {
      const z = (t * 0.55 + i / 7) % 1, y = 60 + z * 140, lane = [-1, 0, 1][i % 3];
      g.fillStyle = '#3d8bff'; g.beginPath(); const cx = W / 2 + lane * z * 80, r = 2 + z * 9; g.moveTo(cx, y - r * 1.4); g.quadraticCurveTo(cx + r, y, cx, y + r); g.quadraticCurveTo(cx - r, y, cx, y - r * 1.4); g.fill();
    }
    const lane = Math.round(Math.sin(t * 1.1)), x = W / 2 + lane * 60;
    rect(g, '#1b2336', x - 30, 176, 60, 10); rect(g, '#ffd25a', x - 28, 178, 56, 6);
    yeti(g, x - 14, 140, 2);
  },
  'walrus-fishing'(g, t) {
    sky(g, '#8fd0ff', '#f0faff');
    hills(g, '#c9e2f6', 92, 24, 0.012, 1);
    rect(g, '#3d8bdc', 0, 128, W, 72);
    for (let i = 0; i < 10; i++) rect(g, '#8fd0ff', ((i * 34 + t * 18) % W), 132 + (i % 4) * 16, 18, 2);
    const bob = Math.sin(t * 2) * 3;
    rect(g, '#1b2336', 98, 118 + bob, 116, 20); rect(g, '#a8703a', 100, 120 + bob, 112, 16);
    // the walrus in his shades, and Lofi beside him
    rect(g, '#1b2336', 150, 78 + bob, 40, 44); rect(g, '#5fc8b0', 152, 80 + bob, 36, 40); rect(g, '#141418', 154, 88 + bob, 32, 6);
    rect(g, '#ffffff', 158, 104 + bob, 4, 14); rect(g, '#ffffff', 176, 104 + bob, 4, 14);
    yeti(g, 108, 88 + bob, 2);
    g.strokeStyle = '#1b2336'; g.lineWidth = 2; g.beginPath(); g.moveTo(186, 86 + bob); g.lineTo(262, 30); g.lineTo(276, 150 + Math.sin(t * 3) * 6); g.stroke();
    if (Math.sin(t * 0.9) > 0.6) { const k = (Math.sin(t * 0.9) - 0.6) / 0.4; rect(g, '#ff8a2a', 250, 150 - k * 40, 22, 10); }
  },
  'mystic-dungeon'(g, t) {
    for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) rect(g, (x + y) % 2 ? '#3a2a6a' : '#33255e', x * 20, y * 20, 20, 20);
    rect(g, '#1b1236', 0, 0, W, 28);
    for (const tx of [40, 280]) { const f = 0.55 + Math.sin(t * 9 + tx) * 0.2; g.fillStyle = `rgba(255,170,60,${f})`; g.beginPath(); g.arc(tx, 40, 20, 0, 7); g.fill(); rect(g, '#7a4a22', tx - 3, 40, 6, 24); }
    yeti(g, 128, 104, 2, '#9fb8ff');
    const sw = Math.sin(t * 5) * 6; rect(g, '#dfe8f4', 166, 80 + sw, 6, 44); rect(g, '#ffd25a', 160, 120 + sw, 18, 5);
    rect(g, '#7a4fd0', 108, 120, 20, 26); rect(g, '#ffd25a', 114, 126, 8, 8);
    rect(g, '#1b2336', 214, 130, 46, 30); rect(g, '#7a4a22', 216, 132, 42, 26); rect(g, '#ffd25a', 216, 140, 42, 5);
    if (Math.sin(t * 2) > 0) { g.fillStyle = 'rgba(255,230,120,0.6)'; g.beginPath(); g.arc(237, 128, 10 + Math.sin(t * 6) * 2, 0, 7); g.fill(); }
  },
  'cave-tycoon'(g, t) {
    rect(g, '#2a1a10', 0, 0, W, H);
    g.fillStyle = '#4a2c18'; g.beginPath(); g.arc(W / 2, 150, 140, Math.PI, 0); g.fill();
    rect(g, '#5a3a20', 0, 150, W, 50);
    for (let i = 0; i < 9; i++) {
      const cx = 30 + i * 32, k = Math.sin(t * 3 + i) * 0.5 + 0.5, y = 96 + (i % 3) * 14;
      g.fillStyle = `rgba(110,230,255,${0.55 + k * 0.45})`; g.beginPath(); g.moveTo(cx, y); g.lineTo(cx + 9, y + 16); g.lineTo(cx, y + 30); g.lineTo(cx - 9, y + 16); g.fill();
    }
    rect(g, '#7a5a3a', 0, 170, W, 4);
    const cart = ((t * 50) % (W + 80)) - 60; rect(g, '#1b2336', cart - 2, 150, 54, 22); rect(g, '#8a6a4a', cart, 152, 50, 18); rect(g, '#5fd3ff', cart + 6, 146, 38, 8);
    const sw = Math.sin(t * 6) > 0 ? -0.6 : 0.3; yeti(g, 200, 128, 2);
    g.save(); g.translate(228, 136); g.rotate(sw); rect(g, '#7a4a22', -2, -26, 4, 28); rect(g, '#a8b4c8', -12, -30, 24, 6); g.restore();
  },
  'coding-cave'(g, t) {
    sky(g, '#0d1b3e', '#1b3a78');
    for (let i = 0; i < 12; i++) rect(g, i % 2 ? '#24407c' : '#1f386f', i * 28 - 6, 0, 26, 26 + (i * 13) % 22);
    rect(g, '#141c33', 96, 40, 150, 92); rect(g, '#0c1530', 102, 46, 138, 80);
    const inks = ['#ff8ac6', '#7fe8ff', '#ffd98a', '#8fb8ff'];
    for (let i = 0; i < 8; i++) { const n = Math.max(0, Math.min(1, ((t * 1.5) % 10) - i)); rect(g, inks[i % 4], 110 + (i % 3) * 8, 53 + i * 9, (34 + (i * 37) % 60) * n, 4); }
    rect(g, '#b9824c', 60, 158, 220, 10); rect(g, '#6a4422', 70, 168, 8, 32); rect(g, '#6a4422', 262, 168, 8, 32); rect(g, '#141c33', 160, 132, 20, 26);
    yeti(g, 70, 118 + (Math.sin(t * 9) > 0 ? 1 : 0), 2);
    for (let i = 0; i < 9; i++) rect(g, inks[(i + Math.floor(t * 6)) % 4], 112 + i * 9, 152, 6, 4);
  },
  'jeet-escape'(g, t) {
    sky(g, '#5a2f98', '#c86ad8');
    rect(g, '#2e1a5a', 200, 30, 90, 150); for (let i = 0; i < 5; i++) rect(g, '#ffd84a', 212 + i * 15, 48, 8, 12);
    rect(g, '#21123f', 0, 170, W, 30);
    const jx = 40 + ((t * 70) % 130);
    rect(g, '#1b2336', jx - 2, 112, 30, 38); rect(g, '#ff8a2a', jx, 114, 26, 34);
    rect(g, '#1b2336', jx - 2, 86, 30, 30); rect(g, '#f3f3f3', jx, 88, 26, 26); rect(g, '#141418', jx + 5, 96, 4, 4); rect(g, '#141418', jx + 16, 96, 4, 4); rect(g, '#141418', jx + 5, 106, 16, 4);
    for (let k = 0; k < 3; k++) rect(g, '#ffffff', jx + 7 + k * 5, 106, 2, 4);
    const a = Math.sin(t * 1.4) * 0.5; g.fillStyle = 'rgba(255,240,120,0.32)'; g.beginPath(); g.moveTo(270, 150); g.lineTo(150, 130 + a * 60); g.lineTo(150, 190 + a * 60); g.fill();
    rect(g, '#1b2336', 264, 136, 22, 30); rect(g, '#ffffff', 268, 142, 14, 14); rect(g, '#ff8a2a', 272, 158, 6, 4);
  },
};

// a ride's icon as flat pixel art (the same art as the voxel one over its cave)
function drawIcon(g, ride, x, y, s) {
  ride.icon.forEach((row, ry) => [...row].forEach((ch, rx) => { if (ch !== '.' && ICON_PAL[ch]) rect(g, ICON_PAL[ch], x + rx * s, y + ry * s, s, s); }));
}

export function createRidePass(ctx, fun) {
  const $ = (id) => document.getElementById(id);
  const el = $('rides'), grid = $('rpGrid'), detail = $('rpDetail'), fade = $('rpFade');
  if (!el) return { open: false, show() {}, update() {} };
  let caves = null, open = false, view = null, hover = null, last = 0;
  const scenes = [];

  const card = (r) => `
    <article class="rp-card" data-ride="${r.id}" style="--rc:${r.color};--ra:${r.accent}" tabindex="0">
      <div class="rp-art">${r.shot ? `<img src="${r.shot}" alt="${r.title} gameplay" loading="lazy">` : `<canvas width="${W}" height="${H}"></canvas>`}
        <div class="rp-title">${r.name.split(' ').map((w, i) => `<span${i ? ' class="b"' : ''}>${w}</span>`).join('')}</div>
        <span class="rp-chip ${r.open ? 'on' : ''}">${r.open ? 'OPEN' : 'OPENING SOON'}</span>
      </div>
      <div class="rp-meta">
        <div class="rp-row"><h4>${r.title}</h4><button type="button" class="rp-play" data-go="${r.id}">${r.open ? '▶ Play' : '➜ Visit'}</button></div>
        <p>${r.desc.split('. ')[0]}.</p>
        <div class="rp-tags">${r.tags.map((t) => `<span>${t}</span>`).join('')}</div>
      </div>
    </article>`;
  grid.innerHTML = RIDES.map(card).join('');
  for (const art of grid.querySelectorAll('.rp-card')) {
    const id = art.dataset.ride;
    const cv = art.querySelector('canvas');
    if (cv) scenes.push({ id, g: cv.getContext('2d') }); // no gameplay shot yet: a little drawn scene
    art.addEventListener('mouseenter', () => { hover = id; });
    art.addEventListener('mouseleave', () => { if (hover === id) hover = null; });
    art.addEventListener('click', (e) => { if (e.target.closest('[data-go]')) return; show(id); });
    art.addEventListener('keydown', (e) => { if (e.key === 'Enter') show(id); });
  }
  const play = (id) => (RIDES.find((r) => r.id === id)?.open ? fun.rideRuntime?.enter(id) : takeMeThere(id));
  grid.addEventListener('click', (e) => { const go = e.target.closest('[data-go]')?.dataset.go; if (go) play(go); });

  // a ride's own page
  function renderDetail(id) {
    const r = RIDES.find((x) => x.id === id);
    detail.style.setProperty('--rc', r.color);
    detail.style.setProperty('--ra', r.accent);
    detail.innerHTML = `
      <button type="button" class="rp-back">← All rides</button>
      <div class="rp-hero">${r.shot ? `<img src="${r.shot}" alt="${r.title} gameplay">` : `<canvas width="${W}" height="${H}"></canvas>`}<div class="rp-title big">${r.name.split(' ').map((w, i) => `<span${i ? ' class="b"' : ''}>${w}</span>`).join('')}</div></div>
      <div class="rp-info">
        <div class="rp-icon"><canvas width="128" height="128"></canvas></div>
        <div class="rp-text">
          <p class="rp-tag">${r.tagline}</p>
          <p>${r.desc}</p>
          <div class="rp-tags">${r.tags.map((t) => `<span>${t}</span>`).join('')}</div>
          <p class="rp-status ${r.open ? 'on' : ''}">${r.open ? D.arenas[r.id] === undefined ? 'Open now. Its board on Sui comes next.' : 'Open now: scores go to its board on Sui.' : 'Opening soon. Its cave is already in the hill wall: go and see it.'}</p>
        </div>
        <div class="rp-actions"><button type="button" class="rp-play big" data-go="${r.id}">${r.open ? '▶ Play' : '➜ Take me to the cave'}</button></div>
      </div>`;
    const ic = detail.querySelector('.rp-icon canvas').getContext('2d');
    const s = Math.floor(112 / Math.max(r.icon.length, ...r.icon.map((x) => x.length)));
    drawIcon(ic, r, (128 - r.icon[0].length * s) / 2, (128 - r.icon.length * s) / 2, s);
    detail.querySelector('.rp-back').addEventListener('click', () => show(null));
    detail.querySelector('[data-go]').addEventListener('click', () => play(r.id));
    const hc = detail.querySelector('.rp-hero canvas');
    view = hc ? { id, g: hc.getContext('2d') } : null;
  }

  function show(id) {
    if (!open) toggle(true);
    if (!id) { view = null; detail.classList.add('hidden'); grid.classList.remove('hidden'); return; }
    renderDetail(id);
    grid.classList.add('hidden');
    detail.classList.remove('hidden');
  }

  function toggle(on = !open) {
    if (on && (fun.shop.open || fun.pass?.open || fun.map?.open || !ctx.isStarted())) return;
    if (on && fun.busy?.()) { ctx.toast('RIDE PASS', fun.busy(), 3); return; }
    open = on;
    el.classList.toggle('hidden', !on);
    fun.lock.move = on;
    ctx.controls.enabled = !on;
    if (!on) { view = null; detail.classList.add('hidden'); grid.classList.remove('hidden'); }
    else { last = 0; requestAnimationFrame(loop); }
  }

  // walk to a ride's cave: a quick fade, and Lofi is at its queue
  function takeMeThere(id) {
    const c = caves?.frontOf(id);
    toggle(false);
    if (!c) return;
    fade.classList.add('on');
    setTimeout(() => {
      ctx.player.pos.set(c.front[0], 0, c.front[1]);
      ctx.player.yaw = Math.atan2(c.pos[0] - c.front[0], c.pos[1] - c.front[1]);
      ctx.cameraBehind();
      fade.classList.remove('on');
      ctx.toast(c.ride.name, c.ride.open ? 'Walk into the cave and press <b>E</b> at the portal.' : 'This ride opens soon. Its cave is ready and waiting.', 3.5);
    }, 380);
  }

  function loop(now) {
    if (!open) return;
    if (now - last > 50) {
      last = now;
      const t = now / 1000;
      for (const s of scenes) if (!view) SCENES[s.id]?.(s.g, s.id === hover ? t * 1.8 : t);
      if (view) SCENES[view.id]?.(view.g, t);
    }
    requestAnimationFrame(loop);
  }

  el.querySelector('.rp-close')?.addEventListener('click', () => toggle(false));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat && ctx.isStarted()) { if (open) toggle(false); else toggle(true); return; }
    if (open && e.code === 'Escape') { e.stopImmediatePropagation(); if (view) show(null); else toggle(false); }
  });
  // a first frame for every card, so the window never opens on blank art
  for (const s of scenes) SCENES[s.id]?.(s.g, 0);

  return {
    get open() { return open; },
    attach(c) { caves = c; },
    show,
    toggle,
  };
}
