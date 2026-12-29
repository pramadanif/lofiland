// The park map (M, or a click on the minimap): the whole park, north up, with a number on every place and a list beside
// it. Pick one and the gold arrow leads there (src/game/fun/guide.js), or go there straight away. Two boards in the park
// show the same map with YOU ARE HERE: right of where you start, and by the videotron at the Well of Light.
import { RIDES } from '../rides/registry.js';
import { drawPin, drawSign, GROUPS, MAP, parkCanvas, placesOf } from './parkmap.js';
import { bakeStatic } from './util.js';

export function createMap(ctx, fun) {
  const { THREE, scene, world, player } = ctx;
  const el = document.getElementById('parkMap'), box = el.querySelector('.pm-map'), canvas = el.querySelector('canvas'), listEl = el.querySelector('.pm-list'), card = el.querySelector('.pm-card');
  const g = canvas.getContext('2d');
  const places = placesOf(world, RIDES, fun.district.plots);
  let open = false, ground = null, picked = null, hover = null, others = [], last = 0;
  const showOthers = ctx.othersAt;
  ctx.othersAt = (list) => { others = list; showOthers(list); }; // the same dots as the minimap

  listEl.innerHTML = `<div>${GROUPS.map((gr) => `<section><h4 style="color:${gr.color}">${gr.name}</h4>${places.filter((p) => p.group === gr.id).map((p) => `<button type="button" data-n="${p.n}"><i style="background:${p.color}">${p.n}</i>${p.name}</button>`).join('')}</section>`).join('')}</div>`;

  let S = 1; // canvas pixels per metre
  const X = (x) => (x - MAP.X0) * S, Z = (z) => (z - MAP.Z0) * S;
  const fit = () => {
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * d);
    canvas.height = Math.round((canvas.width * MAP.H) / MAP.W);
    S = canvas.width / MAP.W;
  };
  const draw = (t) => {
    const r = Math.max(9 * (canvas.width / canvas.clientWidth), 2.7 * S), pulse = 0.5 + 0.5 * Math.sin(t * 4);
    g.drawImage(ground, 0, 0, canvas.width, canvas.height);
    for (const [ox, oz, hue] of others) {
      g.fillStyle = '#1b2336'; g.beginPath(); g.arc(X(ox), Z(oz), r * 0.55, 0, Math.PI * 2); g.fill();
      g.fillStyle = `hsl(${Math.round(hue * 360)}, 70%, 70%)`; g.beginPath(); g.arc(X(ox), Z(oz), r * 0.38, 0, Math.PI * 2); g.fill();
    }
    for (const p of places) if (p !== picked && p !== hover) drawPin(g, X(p.pin[0]), Z(p.pin[1]), r, p);
    for (const p of new Set([hover, picked])) {
      if (!p) continue;
      const x = X(p.pin[0]), y = Z(p.pin[1]);
      drawPin(g, x, y, r, p, true);
      g.font = `900 ${r * 1.25}px Nunito, system-ui, sans-serif`;
      const w = g.measureText(p.name).width + r, lx = Math.max(4, Math.min(canvas.width - w - 4, x - w / 2)), ly = y - r * 3.7;
      g.fillStyle = '#1b2336'; g.fillRect(lx, ly, w, r * 1.9);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(p.name, lx + w / 2, ly + r);
    }
    // Lofi, pointing where he faces
    const px = X(player.pos.x), pz = Z(player.pos.z), a = r * 1.15;
    g.strokeStyle = `rgba(224, 40, 58, ${1 - pulse})`; g.lineWidth = r * 0.3;
    g.beginPath(); g.arc(px, pz, r * (1.1 + pulse), 0, Math.PI * 2); g.stroke();
    g.save(); g.translate(px, pz); g.rotate(Math.atan2(Math.cos(player.yaw), Math.sin(player.yaw)));
    for (const [k, c] of [[1.45, '#1b2336'], [1, '#ffd25a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(a * k, 0); g.lineTo(-a * 0.75 * k, a * 0.8 * k); g.lineTo(-a * 0.35 * k, 0); g.lineTo(-a * 0.75 * k, -a * 0.8 * k); g.closePath(); g.fill(); }
    g.restore();
  };

  const metres = (p) => Math.round(Math.hypot(p.stand[0] - player.pos.x, p.stand[1] - player.pos.z));
  const pick = (p, scroll) => {
    picked = p;
    for (const b of listEl.querySelectorAll('button')) b.classList.toggle('on', Number(b.dataset.n) === p?.n);
    card.classList.toggle('none', !p);
    card.querySelector('b').textContent = p ? p.name : 'Where to?';
    card.querySelector('p').textContent = p ? `${metres(p)} m away. ${p.text}` : 'Pick a place on the map or in the list. The yellow arrow is you.';
    if (p && scroll) listEl.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    if (p) box.scrollTo({ top: Z(p.pin[1]) * (canvas.clientWidth / canvas.width) - box.clientHeight / 2, behavior: 'smooth' });
  };

  const toggle = (on = !open) => {
    if (on === open) return;
    if (on && (fun.shop.open || fun.pass?.open || fun.rides?.open || !ctx.isStarted())) return;
    if (on && (fun.busy?.() || fun.lock.move)) { if (fun.busy?.()) ctx.toast('PARK MAP', fun.busy(), 3); return; }
    open = on;
    fun.lock.move = on;
    ctx.controls.enabled = !on;
    el.classList.toggle('hidden', !on);
    if (!on) return;
    ground ??= parkCanvas(world, 8);
    fit();
    hover = null;
    pick(null);
    box.scrollTop = Z(player.pos.z) * (canvas.clientWidth / canvas.width) - box.clientHeight / 2;
    draw(0);
  };

  const lead = () => { // the gold arrow takes it from here
    const p = picked;
    toggle(false);
    fun.guide.visit(p);
    ctx.toast('PARK MAP', `Follow the gold arrow to <b>${p.name}</b>.`, 3.5);
  };
  const fade = document.getElementById('rpFade');
  const jump = () => {
    const p = picked;
    toggle(false);
    fun.lock.move = true;
    fade.classList.add('on');
    setTimeout(() => {
      player.pos.set(p.stand[0], 0, p.stand[1]);
      player.yaw = Math.atan2(p.look[0] - p.stand[0], p.look[1] - p.stand[1]);
      ctx.cameraBehind();
      fun.guide.visit(null);
      fun.lock.move = false;
      fade.classList.remove('on');
      ctx.toast(p.name.toUpperCase(), p.text, 4);
    }, 380);
  };

  const nearest = (e) => {
    const b = canvas.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * MAP.W + MAP.X0, z = ((e.clientY - b.top) / b.height) * MAP.H + MAP.Z0;
    const best = places.reduce((m, p) => { const d = Math.hypot(p.pin[0] - x, p.pin[1] - z); return d < m[1] ? [p, d] : m; }, [null, 7]);
    return best[0];
  };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { hover = nearest(e); canvas.style.cursor = hover ? 'pointer' : ''; } });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('click', (e) => { const p = nearest(e); if (p) pick(p, true); });
  listEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(places[b.dataset.n - 1]); });
  listEl.addEventListener('pointerover', (e) => { const b = e.target.closest('button'); hover = b && e.pointerType === 'mouse' ? places[b.dataset.n - 1] : null; });
  listEl.addEventListener('pointerleave', () => { hover = null; });
  card.querySelector('.lead').addEventListener('click', () => picked && lead());
  card.querySelector('.jump').addEventListener('click', () => picked && jump());
  el.querySelector('.pm-close').addEventListener('click', () => toggle(false));
  el.addEventListener('click', (e) => { if (e.target === el) toggle(false); });
  document.getElementById('mapWrap').addEventListener('click', () => toggle(true));
  addEventListener('resize', () => { if (open) fit(); });
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat && !fun.university?.active && !fun.lofimon?.active) { toggle(); return; }
    if (open && e.code === 'Escape') { e.stopImmediatePropagation(); toggle(false); }
  });

  // ------------------------------------------------ the boards in the park
  const boards = new THREE.Group();
  scene.add(boards);
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.9 }), snow = new THREE.MeshStandardMaterial({ color: 0xf4f8fe, roughness: 0.95 });
  const SW = 3.2, SH = 2.4, Y = 0.55;
  const faces = (world.maps || []).map(({ pos, rot }) => {
    const b = new THREE.Group();
    b.position.set(pos[0], 0, pos[1]);
    b.rotation.y = rot;
    const part = (w, h, d, m, x, y, z = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; b.add(q); };
    part(SW + 0.3, SH + 0.3, 0.14, wood, 0, Y + SH / 2);
    for (const s of [-1, 1]) part(0.2, Y + SH + 0.35, 0.2, wood, s * (SW / 2 + 0.2), (Y + SH + 0.35) / 2);
    part(SW + 0.9, 0.16, 0.55, snow, 0, Y + SH + 0.3);
    boards.add(b);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    face.position.set(pos[0] + Math.sin(rot) * 0.09, Y + SH / 2, pos[1] + Math.cos(rot) * 0.09);
    face.rotation.y = rot;
    scene.add(face);
    const cs = Math.cos(rot) * (SW / 2), sn = Math.sin(rot) * (SW / 2);
    ctx.addCollider?.(pos[0] - cs, pos[1] + sn, 0.22, pos[0] + cs, pos[1] - sn);
    ctx.interact({ pos: [pos[0] + Math.sin(rot) * 1.4, pos[1] + Math.cos(rot) * 1.4], r: 1.9, label: () => (open ? null : 'Open the park map'), act: () => toggle(true) });
    return { face, pos };
  });
  bakeStatic(THREE, boards, scene);
  Promise.all(['400 74px "Lilita One"', '800 33px Nunito', '900 25px Nunito'].map((f) => document.fonts?.load(f))).catch(() => {}).then(() => {
    for (const { face, pos } of faces) {
      const tex = new THREE.CanvasTexture(drawSign(world, places, pos));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = ctx.renderer.capabilities.getMaxAnisotropy();
      face.material.map = tex;
      face.material.needsUpdate = true;
    }
  });

  return {
    get open() { return open; },
    places, toggle, pick,
    update(t) { if (open && t - last > 0.05) { last = t; draw(t); } else if (t < last) last = t; },
  };
}
