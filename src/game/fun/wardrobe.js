// The Mystic Wardrobe: choosing which Mystic Yeti Lofi wears, like a
// character's outfit screen. The camera swings round to face Lofi and turns
// slowly (drag to turn him yourself); on the left, the yetis found in the
// wallet (wallet and kiosks, read on Sui mainnet, src/sui/chain.js), rarest
// first; on the right, the yeti's own art from the collection's Walrus Site
// with its traits and rarity. Moving through the list dresses Lofi at once,
// with a flash of light; WEAR keeps the yeti, BACK puts the last one back.
// It all happens in a dressing room off the map, not out on the street.
// It opens with Y for everyone, at its house on the boulevard (wardrobehouse.js), from the Den Pass, and by itself the
// first time a wallet holds more than one yeti. Without a Mystic Yeti you try on a demo wallet of five real ones, and
// the one you wear stays on: after a wallet or Guest Pass connects, and the next time you come back (TRIED).
import { lookOf } from './look.js';
import { createWardrobeHouse } from './wardrobehouse.js';
import { pop, whoosh, goldChime } from './audio.js';

const ART = (n) => `/api/art/${n}`; // the collection's Walrus Site art, through our CDN (src/app/api/art)
// the demo wallet: five real Mystic Yetis, with their traits as they are on chain
const DEMO = [
  { number: 4796, tier: 4, traits: { 'Mystic  Yeti': 'Zeues Yeti' } }, // the golden guardian: the Big Top's statue is after its art
  { number: 3565, tier: 3, traits: { Fur: 'RGB', 'Face Pads': 'Purple', 'Head Gear': 'MF Doom Mask', Eyes: 'Normal', Mouth: 'Pink Grillz', Accessories: 'Lofi Snowboard' } },
  { number: 2963, tier: 4, traits: { 'Mystic  Yeti': 'Angel Yeti' } },
  { number: 4197, tier: 4, traits: { 'Mystic  Yeti': 'Mummy Yeti' } },
  { number: 2086, tier: 3, traits: { Fur: 'White', 'Face Pads': 'Pink', 'Head Gear': 'Headphones', Eyes: 'Lofi Snow Goggles', Mouth: 'Blue Smirk', Accessories: 'Vintage 80s Snow Suit' } },
].map((y) => ({ ...y, id: `demo-${y.number}`, name: `Mystic Yeti #${y.number}`, image: ART(y.number) }));
const TRAITS = [['Fur', 'Fur'], ['Face Pads', 'Face'], ['Head Gear', 'Head gear'], ['Eyes', 'Eyes'], ['Mouth', 'Mouth'], ['Accessories', 'Outfit']];
const SEEN = 'lofiland.wardrobe.seen.v1', TRIED = 'lofiland.wardrobe.tried.v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createWardrobe(ctx, fun) {
  const { THREE, player } = ctx;
  const el = document.createElement('div');
  el.id = 'wardrobe';
  el.className = 'hidden';
  el.innerHTML = `
    <div class="wl">
      <div class="wh"><small>LOFILAND</small><b>MYSTIC WARDROBE</b><span class="wsub"></span></div>
      <div class="wlist"></div>
    </div>
    <div class="wr">
      <div class="wart"><img alt=""><i class="wtier"></i></div>
      <div class="wname"></div>
      <div class="wsrc">art from the collection's Walrus Site · held in your wallet on Sui mainnet</div>
      <div class="wrare"><span>RARITY</span><div class="wbar"><i></i><i></i><i></i><i></i></div><em></em></div>
      <dl class="wtraits"></dl>
    </div>
    <div class="wbtm">
      <button type="button" class="wk" data-w="up"><kbd>↑↓</kbd> browse</button>
      <button type="button" class="wk" data-w="turn"><kbd>←→</kbd> turn</button>
      <button type="button" class="wk wear" data-w="wear"><kbd>ENTER</kbd> WEAR</button>
      <button type="button" class="wk" data-w="back"><kbd>ESC</kbd> back</button>
    </div>
    <div class="wscan"><div class="wspin"></div><b>Reading your wallet on Sui mainnet</b><span>wallet and kiosks · Mystic Yeti collection</span></div>
    <div class="wflash"></div>`;
  document.body.append(el);
  const $ = (s) => el.querySelector(s);

  // a ring of light round Lofi's feet as the look changes
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8c8ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  ring.visible = false;
  ctx.scene.add(ring);
  let ringT = 9;

  let open = false, list = [], sel = 0, demo = false, before = null, turn = 0, drag = null, t0 = 0;
  const plain = { id: '', name: 'Plain Lofi', plain: true };
  const cur = () => list[sel];

  // the demo yeti they last chose to wear, kept in this browser
  let tried = '';
  try { tried = localStorage.getItem(TRIED) || ''; } catch {}
  const keep = (id) => { tried = id; try { if (id) localStorage.setItem(TRIED, id); else localStorage.removeItem(TRIED); } catch {} };
  const triedLook = () => { const y = DEMO.find((d) => d.id === tried); return y ? lookOf(y) : null; };
  if (!fun.onchain?.wearing && triedLook()) fun.look.set(triedLook());

  const dress = (y, fx = true) => {
    fun.look.set(y.plain ? null : lookOf(y));
    if (!fx) return;
    ringT = 0;
    ring.visible = true;
    el.querySelector('.wflash').classList.remove('go');
    void el.offsetWidth;
    el.querySelector('.wflash').classList.add('go');
    fun.fireworks?.confetti(player.pos.x, 1.6, player.pos.z, 16);
    whoosh();
  };
  const render = () => {
    const worn = demo ? tried : fun.onchain?.wearing?.id || '';
    $('.wsub').textContent = demo ? `DEMO WALLET · ${list.length - 1} Mystic Yetis` : `${list.length - 1} Mystic Yeti${list.length === 2 ? '' : 's'} found in your wallet`;
    $('.wlist').innerHTML = list.map((y, i) => `<button type="button" class="wrow ${i === sel ? 'sel' : ''}" data-i="${i}">
        ${y.plain ? '<span class="wthumb plain">🐾</span>' : `<img class="wthumb" src="${esc(ART(y.number))}" alt="">`}
        <span class="wtxt"><b>${esc(y.plain ? 'Plain Lofi' : `#${y.number}`)}</b><small>${esc(y.plain ? 'no yeti' : y.traits['Mystic  Yeti'] || `Tier ${y.tier}`)}</small></span>
        ${(y.plain ? worn === '' : y.id === worn) ? '<em>WEARING</em>' : ''}</button>`).join('');
    $('.wlist .sel')?.scrollIntoView({ block: 'nearest' });
    const y = cur();
    const one = y.traits?.['Mystic  Yeti'];
    $('.wart img').src = y.plain ? '/lofiland-logo.png' : ART(y.number);
    $('.wart').classList.toggle('one', !!one);
    $('.wtier').textContent = y.plain ? 'LOFI' : one ? '1 OF 1' : `TIER ${y.tier}`;
    $('.wname').textContent = y.plain ? 'Plain Lofi' : one ? `${one} · #${y.number}` : y.name;
    $('.wsrc').style.visibility = y.plain ? 'hidden' : '';
    $('.wsrc').textContent = demo ? 'art from the collection\'s Walrus Site · a demo wallet of real Mystic Yetis' : 'art from the collection\'s Walrus Site · held in your wallet on Sui mainnet';
    $('.wrare').style.visibility = y.plain ? 'hidden' : '';
    $('.wbar').querySelectorAll('i').forEach((b, k) => b.classList.toggle('on', !y.plain && k < y.tier));
    $('.wrare em').textContent = y.plain ? '' : ['', 'common', 'uncommon', 'rare', 'legendary'][y.tier] || '';
    $('.wtraits').innerHTML = y.plain ? '<dt>Lofi</dt><dd>as he comes</dd>'
      : one ? `<dt>One of one</dt><dd>${esc(one)}</dd><dt>Lofi wears</dt><dd>its fur, face, gear and outfit</dd>`
      : TRAITS.filter(([k]) => y.traits[k]).map(([k, label]) => `<dt>${label}</dt><dd>${esc(y.traits[k])}</dd>`).join('');
    $('[data-w=wear]').innerHTML = `<kbd>ENTER</kbd> ${(y.plain ? worn === '' : y.id === worn) ? 'WEARING' : 'WEAR'}`;
  };
  const pick = (i, fx = true) => {
    const n = (i + list.length) % list.length;
    if (n === sel && fx) return;
    sel = n;
    dress(cur(), fx);
    hang(cur());
    render();
    pop();
  };

  // the camera: in front of Lofi, a little to his left so the art card has room, turning slowly
  const hold = (cam) => {
    const t = performance.now() / 1000 - t0;
    const a = player.yaw + Math.sin(t * 0.35) * 0.35 + turn;
    const ease = Math.min(1, t / 0.9), e = 1 - (1 - ease) ** 3; // swing in from behind
    const d = 4.5 + (1 - e) * 2.4, y = 1.5 + (1 - e) * 1.4;
    const aa = a + (1 - e) * Math.PI;
    const side = 0.55; // Lofi sits a little right of centre
    cam.position.set(player.pos.x + Math.sin(aa) * d - Math.cos(aa) * side, player.y + y, player.pos.z + Math.cos(aa) * d + Math.sin(aa) * side);
    cam.lookAt(player.pos.x - Math.cos(aa) * side, player.y + 1.0, player.pos.z + Math.sin(aa) * side);
  };

  // ---- the dressing room: a boutique off the map, where Lofi is taken while the wardrobe is open. A marble podium
  // under a spotlight, velvet curtains, two rails of outfits, a neon sign, the picked yeti's art in a gold frame and
  // a mirror. Built once and kept hidden (so its lights cost nothing in the Den).
  const ROOM = [0, -320];
  const room = new THREE.Group();
  room.position.set(ROOM[0], 0, ROOM[1]);
  room.visible = false;
  ctx.scene.add(room);
  const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true, ...o });
  const glowM = (c, k = 1.6, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, ...o });
  const put = (geo, mat, x, y, z, o) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o) Object.entries(o).forEach(([k, v]) => (m.rotation[k] = v)); m.receiveShadow = m.castShadow = true; room.add(m); return m; }; // (walls and ceiling keep the sun out)
  let artMat = null;
  {
    put(new THREE.BoxGeometry(14, 0.3, 12), flat(0x3a2418, { roughness: 0.55 }), 0, -0.4, -0.5); // floor, its top a podium's height below Lofi's feet
    put(new THREE.CylinderGeometry(2.7, 2.7, 0.02, 48), flat(0x3a1658), 0, -0.24, 0); // a round rug
    put(new THREE.CylinderGeometry(1.15, 1.25, 0.25, 48), flat(0xcfc8dc, { roughness: 0.45 }), 0, -0.125, 0); // the podium
    put(new THREE.TorusGeometry(1.16, 0.04, 8, 56), flat(0xe8b84a, { metalness: 0.7, roughness: 0.3 }), 0, 0, 0, { x: Math.PI / 2 });
    put(new THREE.TorusGeometry(1.28, 0.03, 6, 56), glowM(0xb48aff, 2), 0, -0.23, 0, { x: Math.PI / 2 });
    for (let k = -14; k <= 14; k++) put(new THREE.BoxGeometry(0.5, 6.2, 0.3), flat(k % 2 ? 0x4a1868 : 0x5e2484, { roughness: 0.9 }), k * 0.5, 2.85, -4.5 + (k % 2 ? 0.14 : 0)); // velvet folds
    put(new THREE.BoxGeometry(15, 0.55, 0.5), flat(0xc89a3a, { metalness: 0.5, roughness: 0.4 }), 0, 5.7, -4.25); // the gold valance
    for (const sx of [-1, 1]) put(new THREE.BoxGeometry(0.3, 6.4, 12), flat(0x2a1a3a), sx * 6.8, 2.9, -0.5);
    put(new THREE.BoxGeometry(14, 0.3, 12), flat(0x1a1222), 0, 6.1, -0.5); // ceiling
    // the yeti's art in a gold frame on the left of the podium, a mirror on the right
    put(new THREE.BoxGeometry(1.7, 1.7, 0.12), flat(0xd8a838, { metalness: 0.6, roughness: 0.35 }), -2.5, 2.2, -4.22);
    artMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    put(new THREE.PlaneGeometry(1.46, 1.46), artMat, -2.5, 2.2, -4.15);
    put(new THREE.BoxGeometry(1.3, 2.3, 0.12), flat(0xd8a838, { metalness: 0.6, roughness: 0.35 }), 2.5, 2.0, -4.22);
    put(new THREE.PlaneGeometry(1.1, 2.1), flat(0xa8c8ea, { metalness: 0.9, roughness: 0.08, emissive: 0x24384c }), 2.5, 2.0, -4.15);
    put(new THREE.PlaneGeometry(0.18, 2.1), glowM(0xffffff, 0.6, { transparent: true, opacity: 0.35 }), 2.3, 2.0, -4.14, { z: 0.25 }); // a shine across the glass
    // MYSTIC WARDROBE in neon over it all
    const nc = document.createElement('canvas');
    nc.width = 1024; nc.height = 192;
    const ng = nc.getContext('2d'), ntex = new THREE.CanvasTexture(nc);
    ntex.colorSpace = THREE.SRGBColorSpace;
    const drawNeon = () => {
      ng.clearRect(0, 0, 1024, 192);
      ng.font = '400 120px "Lilita One", sans-serif'; ng.textAlign = 'center'; ng.textBaseline = 'middle';
      ng.shadowColor = '#c890ff'; ng.shadowBlur = 28; ng.fillStyle = '#f4e8ff'; ng.fillText('MYSTIC WARDROBE', 512, 100);
      ng.shadowBlur = 0; ng.lineWidth = 3; ng.strokeStyle = '#b48aff'; ng.strokeText('MYSTIC WARDROBE', 512, 100);
      ntex.needsUpdate = true;
    };
    drawNeon();
    document.fonts?.load('400 120px "Lilita One"').catch(() => {}).then(drawNeon);
    put(new THREE.PlaneGeometry(4.6, 0.86), new THREE.MeshBasicMaterial({ map: ntex, transparent: true, toneMapped: false }), 0, 4.55, -4.18);
    // rails of outfits either side
    const OUT = [0xff5aa8, 0x2ad0c0, 0xff7a1a, 0xf4f4f4, 0x3a78e0, 0x15151c, 0xc88a3a, 0x8a9a58];
    for (const sx of [-1, 1]) {
      put(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8), flat(0xc8ccd4, { metalness: 0.7, roughness: 0.3 }), sx * 4.6, 2.2, -1.6, { x: Math.PI / 2 });
      for (const z of [-2.8, -0.4]) put(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), flat(0xc8ccd4, { metalness: 0.7, roughness: 0.3 }), sx * 4.6, 1.1, z);
      for (let k = 0; k < 6; k++) put(new THREE.BoxGeometry(0.1, 1.0, 0.55), flat(OUT[(k + (sx > 0 ? 3 : 0)) % OUT.length], { roughness: 0.85 }), sx * 4.6, 1.62, -2.6 + k * 0.4, { x: (k % 2 ? 0.06 : -0.06) });
    }
    // the spotlight's beam on the podium
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.25, 6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.03, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    beam.position.y = 3;
    room.add(beam);
    const key = new THREE.PointLight(0xfff0dc, 16, 14, 2);
    key.position.set(0, 4.4, 2.2);
    const rimL = new THREE.PointLight(0xb48aff, 14, 12, 2);
    rimL.position.set(-4, 3, -2.2);
    const rimR = new THREE.PointLight(0x6ae0ff, 10, 12, 2);
    rimR.position.set(4, 3, -2.2);
    room.add(key, rimL, rimR);
  }
  const artLoader = new THREE.TextureLoader();
  const hang = (y) => {
    if (!y || y.plain) { artMat.map = null; artMat.color.set(0x2a1a3a); artMat.needsUpdate = true; return; }
    artLoader.load(`/api/art/${y.number}`, (tex) => {
      if (cur() !== y) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      artMat.map?.dispose();
      artMat.map = tex;
      artMat.color.set(0xffffff);
      artMat.needsUpdate = true;
    });
  };

  // a fade to black while Lofi is moved in or out
  const fadeEl = document.createElement('div');
  fadeEl.id = 'wfade';
  document.body.append(fadeEl);
  const fade = (on) => new Promise((r) => { fadeEl.classList.toggle('on', on); setTimeout(r, 320); });
  let back = null; // where Lofi was standing
  // indoors: no snowfall, and the valley's haze thinned so the room keeps its colours
  let outdoors = null;
  const indoors = (on) => {
    if (on) {
      outdoors = { fog: ctx.scene.fog?.density, points: ctx.scene.children.filter((o) => o.isPoints && o.visible) };
      if (ctx.scene.fog) ctx.scene.fog.density = 0.0006;
      for (const o of outdoors.points) o.visible = false;
    } else if (outdoors) {
      if (ctx.scene.fog && outdoors.fog !== undefined) ctx.scene.fog.density = outdoors.fog;
      for (const o of outdoors.points) o.visible = true;
      outdoors = null;
    }
  };

  const show = (on) => {
    open = on;
    el.classList.toggle('hidden', !on);
    document.body.classList.toggle('wardrobe-open', on);
    fun.lock.move = on;
    room.visible = on;
    indoors(on);
    if (on) {
      back = { x: player.pos.x, z: player.pos.z, yaw: player.yaw };
      fun.pin = ROOM;
      player.pos.set(ROOM[0], player.pos.y, ROOM[1]);
      player.yaw = 0;
      fun.camHold = hold;
    } else {
      fun.pin = null;
      if (back) { player.pos.set(back.x, player.pos.y, back.z); player.yaw = back.yaw; }
      if (fun.camHold === hold) fun.camHold = null;
      ctx.cameraBehind?.();
    }
  };
  const scan = async (ms) => {
    el.classList.add('scanning');
    await new Promise((r) => setTimeout(r, ms));
    el.classList.remove('scanning');
  };

  let opening = false; // between the first press and the room showing: a second press (or the auto-open) waits
  async function openWardrobe({ demo: d = false, scanMs = 0 } = {}) {
    if (open || opening || !ctx.isStarted()) return;
    const why = fun.busy?.();
    if (why) { ctx.toast('MYSTIC WARDROBE', why, 3); return; }
    const yetis = d ? DEMO : fun.onchain?.yetis || [];
    if (!yetis.length) { ctx.toast('MYSTIC WARDROBE', 'No Mystic Yeti in this wallet yet. Hold one (in the wallet or a kiosk) and Lofi can wear it.', 5); return; }
    demo = d;
    list = [...yetis, plain];
    before = { look: fun.look.look };
    const worn = d ? tried : fun.onchain?.wearing?.id || '';
    sel = d && !worn ? 0 : Math.max(0, list.findIndex((y) => (y.plain ? worn === '' : y.id === worn))); // a demo opens on its first yeti
    for (const y of yetis) new Image().src = ART(y.number); // the art is full size: start loading it all now
    turn = 0;
    opening = true;
    try { await fade(true); } finally { opening = false; }
    t0 = performance.now() / 1000;
    show(true);
    render();
    dress(cur(), false);
    hang(cur());
    fade(false);
    if (scanMs) await scan(scanMs);
    goldChime();
  }
  const wear = () => {
    const y = cur();
    if (demo) keep(y.id);
    else { keep(''); fun.onchain?.wear(y.plain ? null : y.id); }
    before.look = fun.look.look;
    render();
    goldChime();
    ctx.toast('MYSTIC WARDROBE', y.plain ? 'Plain Lofi it is.' : `Lofi is wearing ${y.traits['Mystic  Yeti'] || y.name}${demo ? ' (demo wallet)' : ''}, and everyone in the Den sees it.`, 3.5);
    setTimeout(leave, 450);
  };
  const leave = async () => { await fade(true); show(false); fade(false); };
  const cancel = () => {
    const y = cur(), worn = demo ? tried : fun.onchain?.wearing?.id || '';
    fun.look.set(before?.look ?? null);
    if (y.id !== worn) ctx.toast('MYSTIC WARDROBE', `Back to your old look. To keep ${y.plain ? 'plain Lofi' : y.traits['Mystic  Yeti'] || y.name}, press ENTER (or WEAR).`, 4);
    leave();
  };
  // your own yetis if you hold any, else the demo wallet: everyone gets to dress up
  const enter = () => (fun.onchain?.yetis?.length ? openWardrobe() : openWardrobe({ demo: true, scanMs: 900 }));

  el.addEventListener('click', (e) => {
    const r = e.target.closest('.wrow');
    if (r) { const i = Number(r.dataset.i); if (i === sel) wear(); else pick(i); return; } // (again on the picked one: wear it)
    const w = e.target.closest('[data-w]')?.dataset.w;
    if (w === 'wear') wear();
    else if (w === 'back') cancel();
    else if (w === 'up') pick(sel + 1);
    else if (w === 'turn') turn += 0.8;
  });
  // drag anywhere off the panels to turn Lofi round
  addEventListener('pointerdown', (e) => { if (open && !e.target.closest('#wardrobe .wl, #wardrobe .wr, #wardrobe .wbtm')) drag = e.clientX; });
  addEventListener('pointermove', (e) => { if (drag !== null) { turn -= (e.clientX - drag) * 0.008; drag = e.clientX; } });
  addEventListener('pointerup', () => { drag = null; });
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea')) return;
    if (!open) {
      if (e.code === 'KeyY' && !e.repeat && !fun.university?.active && !fun.lofimon?.active) enter();
      return;
    }
    e.stopImmediatePropagation();
    if (e.code === 'ArrowDown' || e.code === 'KeyS') pick(sel + 1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') pick(sel - 1);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') turn += 0.25;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') turn -= 0.25;
    else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); wear(); }
    else if (e.code === 'Escape' || e.code === 'KeyY') cancel();
  }, true);

  const house = createWardrobeHouse(ctx, { label: () => (open ? null : fun.onchain?.yetis?.length ? 'Mystic Wardrobe: wear your Mystic Yeti' : 'Mystic Wardrobe: dress up as a Mystic Yeti'), act: () => enter() });

  return {
    get isOpen() { return open; },
    open: openWardrobe,
    enter,
    triedLook, // what Lofi wears when the wallet has no Mystic Yeti of its own
    forget: () => keep(''),
    demo: () => openWardrobe({ demo: true, scanMs: 1400 }),
    // the first time a wallet turns out to hold more than one yeti, the wardrobe opens by itself
    found(who, n) {
      if (n < 2) return;
      let seen = {};
      try { seen = JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch {}
      if (seen[who]) return;
      seen[who] = 1;
      try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch {}
      setTimeout(() => openWardrobe({ scanMs: 900 }), 600);
    },
    update(t, dt) {
      house.update(t, dt);
      if (!ring.visible) return;
      ringT += dt;
      const k = Math.min(1, ringT / 0.7);
      ring.position.set(player.pos.x, player.y + 0.06, player.pos.z);
      ring.scale.setScalar(0.6 + k * 1.6);
      ring.material.opacity = (1 - k) * 0.9;
      if (k >= 1) ring.visible = false;
    },
  };
}
