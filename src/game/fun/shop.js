// The Gift Shop (Main Street): spend snowflakes on hats for Lofi, Club
// Penguin style, and pick up a daily gift from the present pile outside
// (more for every day in a row). Hats are little voxel models built here
// and worn on Lofi's head. $LOFI holders (read on mainnet) get the Golden
// Flurry beanie free and a bigger daily gift; Mystic Yeti holders get a
// bigger gift too, more for a rarer yeti (their yeti's own head gear, when it
// has some, is worn instead of a shop hat).
import { fanfare, goldChime, pop } from './audio.js';
import { TIER_GIFT } from './look.js';

export const HATS = [
  { id: 'santa', name: 'Santa Hat', price: 30, icon: '🎅' },
  { id: 'beanie', name: 'Frost Beanie', price: 45, icon: '🧶' },
  { id: 'antlers', name: 'Reindeer Antlers', price: 70, icon: '🦌' },
  { id: 'tophat', name: 'Top Hat', price: 100, icon: '🎩' },
  { id: 'crown', name: 'Snow Crown', price: 160, icon: '👑' },
  { id: 'halo', name: 'Glow Halo', price: 260, icon: '✨' },
  { id: 'golden', name: 'Golden Flurry Beanie', price: 0, icon: '🌟', holder: true }, // free for $LOFI holders
];
const HOLDER_GIFT = 15; // extra ❄ in a holder's daily gift

// voxel hats: boxes of 6 cm on a head about 1 m across, origin on the crown
function buildHat(THREE, id) {
  const g = new THREE.Group();
  const mat = {};
  const m = (c, glow) => (mat[c + glow] ??= glow ? new THREE.MeshBasicMaterial({ color: c, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
  const box = (w, h, d, x, y, z, c, glow) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c, glow)); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
  const U = 0.06;
  if (id === 'santa') {
    box(0.78, 0.14, 0.78, 0, 0.04, 0, 0xffffff);
    for (let k = 0; k < 6; k++) box(0.66 - k * 0.1, 0.1, 0.66 - k * 0.1, -k * 0.035, 0.16 + k * 0.1, -k * 0.02, 0xd8283a);
    box(0.16, 0.16, 0.16, -0.26, 0.74, -0.12, 0xffffff);
  } else if (id === 'beanie') {
    for (let k = 0; k < 5; k++) box(0.76 - k * k * 0.035, 0.1, 0.76 - k * k * 0.035, 0, 0.05 + k * 0.1, 0, k % 2 ? 0xffffff : 0x3a7ae0);
    box(0.2, 0.18, 0.2, 0, 0.6, 0, 0xffffff);
  } else if (id === 'antlers') {
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k++) box(U, U, U, s * (0.26 + k * 0.035), 0.05 + k * U, 0, 0x8a5a34);
      for (let k = 0; k < 3; k++) box(U, U, U, s * (0.36 + k * U), 0.24 + k * U * 0.6, 0.05, 0x8a5a34);
      for (let k = 0; k < 3; k++) box(U, U, U, s * (0.27), 0.25 + k * U, -0.05, 0x8a5a34);
    }
    box(0.14, 0.1, 0.1, 0, 0.04, 0.32, 0xe0283a);
  } else if (id === 'tophat') {
    box(0.8, 0.05, 0.8, 0, 0.03, 0, 0x1b1d24);
    box(0.5, 0.5, 0.5, 0, 0.3, 0, 0x1b1d24);
    box(0.52, 0.09, 0.52, 0, 0.12, 0, 0xd8283a);
    box(0.1, 0.1, 0.06, 0.18, 0.16, 0.25, 0x2aa860);
  } else if (id === 'crown') {
    box(0.6, 0.14, 0.6, 0, 0.07, 0, 0xf2b632);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; box(0.1, 0.16, 0.1, Math.cos(a) * 0.26, 0.21, Math.sin(a) * 0.26, 0xf2b632); }
    for (const [x, z, c] of [[0, 0.31, 0xe0283a], [0.31, 0, 0x5fd0ff], [-0.31, 0, 0x2aa860], [0, -0.31, 0x9a4ae0]]) box(0.08, 0.08, 0.04, x, 0.08, z, c, true);
  } else if (id === 'golden') {
    for (let k = 0; k < 5; k++) box(0.78 - k * k * 0.035, 0.1, 0.78 - k * k * 0.035, 0, 0.05 + k * 0.1, 0, k % 2 ? 0xfff2c0 : 0xf2b632);
    box(0.8, 0.12, 0.8, 0, 0.04, 0, 0xd89a10);
    for (const [x, y] of [[0, 0], [U, 0], [-U, 0], [0, U], [0, -U]]) box(U, U, 0.04, x, 0.26 + y, 0.39, 0x7fe8ff, true); // a snowflake badge
    box(0.22, 0.2, 0.22, 0, 0.62, 0, 0xffe28a, true);
  } else if (id === 'halo') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 24).rotateX(Math.PI / 2), m(0xffe28a, true));
    ring.position.y = 0.32;
    g.add(ring);
  }
  return g;
}

export function createShop(ctx, economy, fireworks, fun) {
  const { THREE, world } = ctx;
  const $ = (id) => document.getElementById(id);
  const panel = $('shop'), list = panel.querySelector('.items');
  const st = economy.st;

  // the hat on Lofi's head (rides along with his bounce and squash)
  const HEAD = { y: 1.74, z: 0.02 };
  const holder = new THREE.Group();
  holder.position.set(0, HEAD.y, HEAD.z);
  ctx.lofiLod.add(holder);
  const wear = (id) => {
    holder.clear();
    st.hat = id;
    if (id) holder.add(buildHat(THREE, id));
    economy.save();
  };
  wear(st.hat);

  // ------------------------------------------------ the shop panel
  let open = false, sel = 0;
  const render = () => {
    const holder = !!fun.onchain?.holder;
    list.innerHTML = HATS.map((h, i) => {
      const owned = st.hats.includes(h.id) || (h.holder && holder), worn = st.hat === h.id;
      const act = worn ? 'TAKE OFF' : owned ? 'WEAR' : h.holder ? '$LOFI holders' : `${h.price} ❄`;
      return `<button class="item ${i === sel ? 'sel' : ''} ${owned ? 'owned' : ''} ${!owned && (h.holder || st.flakes < h.price) ? 'poor' : ''}" data-i="${i}">
        <span class="icon">${h.icon}</span><span class="name">${h.name}</span><span class="act">${act}</span></button>`;
    }).join('');
    panel.querySelector('.wallet b').textContent = st.flakes;
  };
  const choose = (i) => {
    const h = HATS[i];
    if (h.holder && !fun.onchain?.holder) {
      ctx.toast('$LOFI HOLDERS', 'Hold $LOFI on mainnet and connect that wallet in the Sui panel: the Golden Flurry Beanie is yours, free.', 5);
      return;
    }
    if (st.hats.includes(h.id) || h.holder) { wear(st.hat === h.id ? null : h.id); pop(); }
    else if (economy.spend(h.price)) {
      st.hats.push(h.id);
      wear(h.id);
      fanfare();
      fireworks.confetti(ctx.player.pos.x, 2.4, ctx.player.pos.z, 30);
    } else economy.popup(`need ${h.price - st.flakes} more ❄`, [ctx.player.pos.x, 2.4, ctx.player.pos.z], 'bad');
    render();
  };
  const toggle = (on) => {
    open = on;
    fun.lock.move = on;
    panel.classList.toggle('hidden', !on);
    if (on) render();
  };
  list.addEventListener('click', (e) => { const b = e.target.closest('.item'); if (b) { sel = +b.dataset.i; choose(sel); } });
  panel.querySelector('.close').addEventListener('click', () => toggle(false));
  addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.code === 'Escape' || (e.code === 'KeyE' && !e.repeat)) { e.stopImmediatePropagation(); toggle(false); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = (sel + 1) % HATS.length; render(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = (sel + HATS.length - 1) % HATS.length; render(); }
    else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); choose(sel); }
  }, true);

  const gift = world.cabins.find((c) => c.id === 'gift');
  ctx.interact({ pos: [gift.pos[0] + 3.1, gift.pos[1] + 1.1], r: 1.9, label: () => (open ? null : 'Gift Shop: hats for Lofi'), act: () => toggle(true) });

  // ------------------------------------------------ the daily gift
  const today = () => new Date().toISOString().slice(0, 10);
  const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const PILE = [-2.7, 17.6];
  ctx.interact({
    pos: PILE, r: 1.8,
    label: () => (st.daily === today() ? `Daily gift opened · come back tomorrow (streak ${st.streak})` : `Open your daily gift 🎁${st.streak ? ` (streak ${st.streak})` : ''}`),
    act() {
      if (st.daily === today()) return;
      st.streak = st.daily === yesterday() ? st.streak + 1 : 1;
      st.daily = today();
      const tier = fun.onchain?.mysticTier || 0;
      const bonus = (fun.onchain?.holder ? HOLDER_GIFT : 0) + (TIER_GIFT[tier] || 0);
      const amount = 20 + 5 * Math.min(6, st.streak - 1) + Math.floor(Math.random() * 11) + bonus;
      economy.earn(amount, [PILE[0], 1.8, PILE[1]]);
      goldChime();
      fireworks.confetti(PILE[0], 1.4, PILE[1], 40);
      fireworks.burst(PILE[0], 7, PILE[1] - 2, 0xffd25a, 70, 6);
      ctx.toast('DAILY GIFT', `+${amount} ❄${bonus ? ` (+${bonus} holder bonus)` : ''} · day ${st.streak} in a row! Come back tomorrow for more.`, 4);
    },
  });

  return {
    get open() { return open; },
    update() { holder.visible = !ctx.isFpp() && !fun.look?.hasHat; },
  };
}
