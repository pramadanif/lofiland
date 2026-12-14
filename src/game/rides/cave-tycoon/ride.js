// Cave Tycoon, the ride: a cutaway of a mine shaft under the hill. At the top
// stands the player's own mine on Sui (move/lofiglow/sources/tycoon.move):
// its headframe, drill, carts, yeti workers and lamps grow with each upgrade,
// and a panel opens it, claims what it dug while you were away, and buys the
// next upgrade. Below, the Crystal Rush (rules.js): two minutes of digging
// down through dirt, stone and hard rock for crystals, amethyst, gold and
// diamonds, dodging falling boulders.
import game, { W, AIR, DIRT, STONE, HARD, CRYSTAL, AMETHYST, GOLD, DIAMOND, BOULDER, BEDROCK, VALUE, NAMES } from './rules.js';

export { game };

const COLORS = { [DIRT]: 0x7a5236, [STONE]: 0x7c8494, [HARD]: 0x3f4a62, [CRYSTAL]: 0x5a6a80, [AMETHYST]: 0x5a5470, [GOLD]: 0x6a6070, [DIAMOND]: 0x4a5266, [BEDROCK]: 0x1a1e2a };
const GEM = { [CRYSTAL]: 0x5fe8ff, [AMETHYST]: 0xb06ae0, [GOLD]: 0xffd25a, [DIAMOND]: 0xf4ffff };
const KIND_NAMES = ['Drill', 'Workers', 'Carts', 'Lamps'];
const KIND_HELP = ['+3 crystals a minute', '+4 crystals a minute', '+1 hour before it fills', '+10% to everything'];
const MAX_LEVEL = [10, 10, 7, 5], BASE_COST = [40, 60, 80, 150];
const costOf = (k, lvl) => BASE_COST[k] * lvl * lvl;
const rateOf = (lv) => Math.floor(((2 + 3 * lv[0] + 4 * lv[1]) * (10 + lv[3])) / 10);
const capOf = (lv) => 3_600_000 * (1 + lv[2]);
const pendingOf = (m, now) => Math.floor((rateOf(m.levels) * Math.min(Math.max(0, now - m.lastMs), capOf(m.levels))) / 60000);
const VIEW = 26; // rows of the shaft drawn at a time

export function mount(ctx, { el, sfx, fun }) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0d18);
  scene.fog = new THREE.Fog(0x0a0d18, 14, 34);
  const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 120);
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o });
  const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const style = document.createElement('style');
  document.head.append(style);

  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x1a1420, 1.0));
  const sunTop = new THREE.DirectionalLight(0xfff0d8, 1.6);
  sunTop.position.set(4, 20, 10);
  scene.add(sunTop);
  const lamp = new THREE.PointLight(0xffc080, 9, 7, 1.4); // Lofi's helmet lamp
  scene.add(lamp);

  // ------------------------------------------------ the shaft: blocks, the wall behind, gems, boulders
  const N = W * VIEW;
  const blockGeo = new THREE.BoxGeometry(0.98, 0.98, 1);
  const blocks = new THREE.InstancedMesh(blockGeo, flat(0xffffff), N);
  const back = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.4), flat(0xffffff, { roughness: 1 }), N);
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.26, 0), glow(0xffffff), N);
  const boulders = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.46, 0), flat(0x8a8f9c), 64);
  for (const m of [blocks, back, gems, boulders]) { m.frustumCulled = false; scene.add(m); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0), TILT = new THREE.Vector3(0.3, 1, 0.2).normalize();
  const shade = (x, y) => 0.88 + (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100 / 400; // stable per-cell variation
  let drawnTop = -999, drawnSig = '';
  function drawShaft(s, topRow, t) {
    let n = 0, g = 0, b = 0;
    for (let r = 0; r < VIEW; r++) {
      const y = topRow + r;
      const row = y >= 0 ? s.grid[y] : null;
      for (let x = 0; x < W; x++) {
        const c = row ? row[x] : AIR;
        V.set(x, -y, -0.7);
        if (y < 0) M.makeScale(0, 0, 0); // above ground: open sky
        else M.compose(V, Q.identity(), S.set(1, 1, 1));
        back.setMatrixAt(n, M);
        back.setColorAt(n, col.setHex(y < 0 ? 0x2a3550 : 0x2a2230).multiplyScalar(shade(x, y) * (y < 0 ? 1 : Math.max(0.45, 1 - y / 300))));
        if (c !== AIR && c !== BOULDER && row) {
          M.compose(V.set(x, -y, 0), Q.identity(), S.set(1, 1, 1));
          blocks.setMatrixAt(n, M);
          blocks.setColorAt(n, col.setHex(COLORS[c]).multiplyScalar(shade(x, y)));
          if (GEM[c]) {
            M.compose(V.set(x, -y, 0.52), Q.setFromAxisAngle(UP, t * 1.5 + x), S.setScalar(c === DIAMOND ? 1.15 : 1));
            gems.setMatrixAt(g, M);
            gems.setColorAt(g, col.setHex(GEM[c]));
            g++;
          }
        } else {
          M.makeScale(0, 0, 0);
          blocks.setMatrixAt(n, M);
          if (c === BOULDER && b < 64) { M.compose(V.set(x, -y, 0.1), Q.setFromAxisAngle(TILT, x + y), S.set(1, 1, 1)); boulders.setMatrixAt(b++, M); }
        }
        n++;
      }
    }
    blocks.count = n; back.count = n; gems.count = g; boulders.count = b;
    for (const m of [blocks, back, gems, boulders]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // the rock either side of the shaft, all the way down
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(14, 600, 2), flat(0x2a2028, { roughness: 1 }));
    side.position.set(W / 2 - 0.5 + sx * (W / 2 + 7), -300.5, -0.2);
    scene.add(side);
  }

  // ------------------------------------------------ the surface: snow, and the player's mine on Sui
  const top = new THREE.Group();
  scene.add(top);
  const snowGround = new THREE.Mesh(new THREE.BoxGeometry(W + 30, 0.6, 6), flat(0xf2f7fd));
  snowGround.position.set(W / 2 - 0.5, 0.8, -1.5);
  top.add(snowGround);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshBasicMaterial({ color: 0x8fc8f0, fog: false }));
  sky.position.set(5, 14, -6);
  top.add(sky);
  for (let k = 0; k < 14; k++) { // pines on the hill behind
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.7 + (k % 3) * 0.2, 2.4 + (k % 4) * 0.4, 6), flat(0x2f6a50));
    p.position.set(-8 + k * 2.1, 2.2 + (k % 3) * 0.2, -3.2 - (k % 2));
    top.add(p);
  }
  // the headframe over the shaft, and the parts that grow with the upgrades
  const wood = flat(0x8a5a32), steel = flat(0x9aa4b8, { metalness: 0.4, roughness: 0.4 }), red = flat(0xd8283a);
  const beam = (w, h, d, m, x, y, z, rz = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.z = rz; top.add(b); return b; };
  const SX = Math.floor(W / 2);
  beam(0.25, 4.2, 0.25, wood, SX - 1.2, 3.1, 0.2, 0.18);
  beam(0.25, 4.2, 0.25, wood, SX + 1.2, 3.1, 0.2, -0.18);
  beam(3.2, 0.3, 0.3, wood, SX, 5.0, 0.2);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 6, 16), steel);
  wheel.position.set(SX, 5.0, 0.45);
  top.add(wheel);
  const sign = (() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#3a2412'; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#ffd25a'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 116);
    g.fillStyle = '#ffd25a'; g.textAlign = 'center'; g.font = '64px "Lilita One", sans-serif'; g.fillText('MY MINE', 256, 74);
    g.fillStyle = '#cfe3ff'; g.font = '800 24px Nunito, sans-serif'; g.fillText('on Sui · digs while you sleep', 256, 108);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(SX, 5.7, 0.4);
    top.add(m);
    return m;
  })();
  void sign;
  const upgrades = new THREE.Group(); // rebuilt when the mine on chain changes
  top.add(upgrades);
  let workerProto = null;
  ctx.loadGLB('lofi_far.glb').then((g) => { workerProto = g.scene; if (mine) buildUpgrades(mine.levels); }).catch(() => {});
  const workers = [];
  function buildUpgrades(lv) {
    upgrades.clear();
    workers.length = 0;
    // the drill: a red rig beside the shaft, taller with each level
    const dh = 1 + lv[0] * 0.25;
    const rig = new THREE.Mesh(new THREE.BoxGeometry(1.1, dh, 1.1), red);
    rig.position.set(SX + 3.2, 1.1 + dh / 2, 0);
    upgrades.add(rig);
    const bit = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 8), steel);
    bit.rotation.x = Math.PI;
    bit.position.set(SX + 3.2, 0.9, 0.6);
    upgrades.add(bit);
    // carts on a rail to the left
    const rail = new THREE.Mesh(new THREE.BoxGeometry(8, 0.08, 0.5), steel);
    rail.position.set(SX - 6, 1.15, 0.6);
    upgrades.add(rail);
    for (let k = 0; k < 1 + lv[2]; k++) {
      const cart = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.7), wood);
      cart.position.set(SX - 2.6 - k * 1.05, 1.5, 0.6);
      const load = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glow(0x5fe8ff));
      load.position.set(0, 0.35, 0);
      cart.add(load);
      upgrades.add(cart);
    }
    // the yeti workers, one per level
    if (workerProto) for (let k = 0; k < lv[1]; k++) {
      const w = workerProto.clone(true);
      const tint = new THREE.Color().setHSL(0.55 + k * 0.07, 0.4, 0.82);
      w.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ color: tint, vertexColors: !!o.geometry.attributes.color, roughness: 0.85 }); });
      w.scale.setScalar(0.42);
      w.position.set(SX + 5 + (k % 5) * 0.9, 1.1, -0.4 - Math.floor(k / 5) * 0.8);
      upgrades.add(w);
      workers.push({ w, ph: k * 1.7 });
    }
    // lamps strung along the headframe
    for (let k = 0; k < lv[3] * 3; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), glow([0xffd25a, 0xff7ab8, 0x7fe0ff][k % 3]));
      b.position.set(SX - 4 + k * (8 / Math.max(1, lv[3] * 3 - 1)), 2.6 + Math.sin(k) * 0.15, 0.7);
      upgrades.add(b);
    }
  }
  buildUpgrades([0, 0, 0, 0]);

  // ------------------------------------------------ Lofi and his pickaxe
  const lofiG = new THREE.Group();
  scene.add(lofiG);
  let lofi = null;
  ctx.loadGLB('lofi.glb').then((g) => { lofi = g.scene.clone(true); lofi.scale.setScalar(0.4); lofiG.add(lofi); }).catch(() => {});
  const pick = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), wood);
  handle.position.y = 0.27;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.07), steel);
  head.position.y = 0.55;
  pick.add(handle, head);
  pick.position.set(0.18, 0.45, 0.2);
  lofiG.add(pick);
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), flat(0xffc83a));
  helmet.position.set(0, 0.86, 0);
  lofiG.add(helmet);

  // debris when a block breaks
  const DEB = 90;
  const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), flat(0xffffff), DEB);
  debris.frustumCulled = false;
  scene.add(debris);
  const bits = Array.from({ length: DEB }, () => ({ p: new THREE.Vector3(0, -999, 0), v: new THREE.Vector3(), life: 0, c: 0 }));
  let bitI = 0;
  const burst = (x, y, color, n = 12) => {
    for (let k = 0; k < n; k++) {
      const b = bits[bitI++ % DEB];
      b.p.set(x, -y, 0.5);
      b.v.set((Math.random() - 0.5) * 4, Math.random() * 3 + 1, Math.random() * 2);
      b.life = 0.7 + Math.random() * 0.4;
      debris.setColorAt(bitI % DEB, col.setHex(color));
    }
    if (debris.instanceColor) debris.instanceColor.needsUpdate = true;
  };

  // ------------------------------------------------ the HUD
  style.textContent = `
    #ride .ct-depth { position: absolute; left: 18px; top: 50%; transform: translateY(-50%); width: 64px; height: 300px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; gap: 6px; background: rgba(11,16,34,.82); border: 2px solid #0b1022; border-radius: 14px; box-shadow: 0 0 0 2px #c46a2a; }
    #ride .ct-depth b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 22px; color: #fff; -webkit-text-stroke: 4px #0b1022; paint-order: stroke fill; }
    #ride .ct-depth small { font-weight: 800; font-size: 11px; color: #a9b8d8; letter-spacing: .08em; }
    #ride .ct-depth .bar { position: relative; flex: 1; width: 14px; border-radius: 99px; background: linear-gradient(#7a5236, #3f4a62 40%, #2a2050); border: 2px solid #0b1022; }
    #ride .ct-depth .bar i { position: absolute; left: 50%; width: 22px; height: 6px; margin-left: -11px; background: #ffd25a; border: 2px solid #0b1022; border-radius: 3px; }
    #ride .ct-bag { position: absolute; left: 18px; top: 18px; display: flex; gap: 8px; padding: 6px 10px; background: rgba(11,16,34,.82); border: 2px solid #0b1022; border-radius: 12px; box-shadow: 0 0 0 2px #3b4d7c; }
    #ride .ct-bag span { display: flex; align-items: center; gap: 4px; font-weight: 800; font-size: 14px; }
    #ride .ct-bag i { width: 12px; height: 12px; transform: rotate(45deg); border: 2px solid #0b1022; }
    #ride .ct-combo { position: absolute; left: 50%; top: 74px; transform: translateX(-50%); font-family: 'Lilita One', sans-serif; font-size: 26px; color: #ffd25a; -webkit-text-stroke: 5px #0b1022; paint-order: stroke fill; opacity: 0; transition: opacity .2s; }
    #ride .ct-combo.on { opacity: 1; }
    #ride .ct-pops { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
    #ride .ct-pops span { position: absolute; font-family: 'Lilita One', sans-serif; font-size: 20px; color: #fff; -webkit-text-stroke: 4px #0b1022; paint-order: stroke fill; transform: translate(-50%, -50%); animation: ctPop .9s ease-out forwards; }
    @keyframes ctPop { to { transform: translate(-50%, -160%); opacity: 0; } }
    #ride .ct-msg { position: absolute; left: 50%; top: 38%; transform: translate(-50%, -50%); font-family: 'Lilita One', sans-serif; font-size: 52px; color: #ff7a8a; -webkit-text-stroke: 8px #0b1022; paint-order: stroke fill; opacity: 0; pointer-events: none; white-space: nowrap; }
    #ride .ct-msg.on { opacity: 1; animation: rpIn .25s; }
    #ride .ct-msg.title { color: #ffb070; font-size: clamp(44px, 8vw, 84px); }
    #ride .ct-hint { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); padding: 7px 16px; font-weight: 800; font-size: 15px; background: rgba(11,16,34,.75); border-radius: 99px; white-space: nowrap; }
    #ride .ct-hint kbd, #ride .ct-mine kbd { font-family: var(--pix); font-size: 10px; padding: 1px 5px; background: #fff; color: #1b2336; border-radius: 3px; margin-right: 4px; }
    #ride .ct-mine { position: absolute; right: 16px; top: 64px; width: 280px; padding: 12px; display: flex; flex-direction: column; gap: 8px; background: #141c33; border: 2px solid #0b1022; border-radius: 16px; box-shadow: 0 0 0 2px #c46a2a, 0 12px 28px rgba(0,0,0,.45); }
    #ride .ct-mine.hidden { display: none; }
    #ride .ct-mine header { display: flex; justify-content: space-between; align-items: baseline; }
    #ride .ct-mine header b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 20px; color: #ffb070; -webkit-text-stroke: 4px #0b1022; paint-order: stroke fill; }
    #ride .ct-mine header span { font-size: 11px; font-weight: 800; color: #8fd8ff; }
    #ride .ct-mine .big { font-family: 'Lilita One', sans-serif; font-size: 34px; line-height: 1; }
    #ride .ct-mine .big small { font-family: Nunito, sans-serif; font-weight: 800; font-size: 13px; color: #a9b8d8; margin-left: 6px; }
    #ride .ct-mine .fill { height: 10px; border-radius: 99px; background: #0b1022; overflow: hidden; }
    #ride .ct-mine .fill i { display: block; height: 100%; background: linear-gradient(90deg, #5fe8ff, #b06ae0); }
    #ride .ct-mine .row { display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; align-items: center; padding: 6px 8px; background: #22305a; border-radius: 10px; }
    #ride .ct-mine .row b { font-size: 14px; } #ride .ct-mine .row small { grid-column: 1; font-size: 11px; color: #a9b8d8; font-weight: 700; }
    #ride .ct-mine button { font-family: Nunito, sans-serif; font-weight: 800; font-size: 13px; padding: 5px 10px; color: #0b1022; background: #7ee24a; border: 2px solid #0b1022; border-radius: 8px; box-shadow: 0 2px 0 #0b1022; cursor: pointer; grid-row: span 2; }
    #ride .ct-mine button:disabled { background: #4a5470; color: #a9b8d8; cursor: default; }
    #ride .ct-mine .claim { width: 100%; font-size: 15px; padding: 8px; background: #ffd25a; }
    #ride .ct-mine p { margin: 0; font-size: 13px; color: #cfe3ff; line-height: 1.35; }
    @media (max-width: 760px) { #ride .ct-mine { width: 230px; top: auto; bottom: 70px; } #ride .ct-depth { height: 200px; } }
  `;
  el.innerHTML = `
    <div class="ct-depth"><small>DEPTH</small><div class="bar"><i></i></div><b>0 m</b></div>
    <div class="ct-bag"></div>
    <div class="ct-combo"></div>
    <div class="ct-pops"></div>
    <div class="ct-msg"></div>
    <div class="ride-panel ct-mine"></div>
    <div class="ct-hint"></div>`;
  const q = (s) => el.querySelector(s);
  const depthEl = q('.ct-depth b'), depthMark = q('.ct-depth .bar i'), bagEl = q('.ct-bag'), comboEl = q('.ct-combo'), pops = q('.ct-pops'), msg = q('.ct-msg'), mineEl = q('.ct-mine'), hint = q('.ct-hint');
  const GEMS = [CRYSTAL, AMETHYST, GOLD, DIAMOND];
  const renderBag = (s) => { bagEl.innerHTML = GEMS.map((k) => `<span><i style="background:#${GEM[k].toString(16).padStart(6, '0')}"></i>${s ? s.bag[k] : 0}</span>`).join(''); };
  renderBag(null);
  const popAt = (x, y, text, color = '#fff') => {
    V.set(x, -y + 0.6, 0.5).project(camera);
    const sp = document.createElement('span');
    sp.textContent = text;
    sp.style.left = `${(V.x * 0.5 + 0.5) * 100}%`;
    sp.style.top = `${(-V.y * 0.5 + 0.5) * 100}%`;
    sp.style.color = color;
    pops.append(sp);
    setTimeout(() => sp.remove(), 950);
  };

  // ------------------------------------------------ my mine on Sui
  let mine = null, mineBusy = false, mineMsg = '';
  const chain = fun.onchain?.chain;
  const refreshMine = async () => {
    if (!chain || !fun.onchain.address()) { mine = null; renderMine(); return; }
    try { mine = await chain.mine(); } catch { mine = null; }
    if (mine) buildUpgrades(mine.levels);
    renderMine();
  };
  const act = async (label, run, done) => {
    if (mineBusy) return;
    mineBusy = true;
    mineMsg = 'Check your wallet…';
    renderMine();
    await fun.onchain.run({ run, done });
    mineBusy = false;
    mineMsg = '';
    await refreshMine();
  };
  function renderMine() {
    if (!chain) { mineEl.innerHTML = '<header><b>MY MINE</b></header><p>Sui is unavailable right now.</p>'; return; }
    if (!fun.onchain.address()) { mineEl.innerHTML = '<header><b>MY MINE</b><span>ON SUI</span></header><p>Connect a wallet in the Sui panel and your mine lives on chain: it keeps digging crystals while you\'re away. Gas is on us.</p>'; return; }
    if (!mine) {
      mineEl.innerHTML = `<header><b>MY MINE</b><span>ON SUI</span></header><p>You don't have a mine yet. Open one: it's yours on Sui, it digs on its own, and every upgrade shows up at the top of the shaft.</p><button type="button" class="claim" data-a="open" ${mineBusy ? 'disabled' : ''}>${mineBusy ? mineMsg : 'Open my mine on Sui'}</button>`;
      return;
    }
    const now = Date.now(), pend = pendingOf(mine, now), cap = capOf(mine.levels), fill = Math.min(1, (now - mine.lastMs) / cap);
    const have = mine.crystals + pend;
    mineEl.innerHTML = `<header><b>MY MINE</b><span>ON SUI · ${rateOf(mine.levels)}/min</span></header>
      <div class="big">${mine.crystals}<small>crystals · +${pend} waiting</small></div>
      <div class="fill" title="how full the carts are"><i style="width:${fill * 100}%"></i></div>
      <button type="button" class="claim" data-a="claim" ${mineBusy || !pend ? 'disabled' : ''}>${mineBusy ? mineMsg : fill >= 1 ? `Full! Claim ${pend}` : `Claim ${pend}`}</button>
      ${KIND_NAMES.map((n, k) => {
        const lvl = mine.levels[k], max = lvl >= MAX_LEVEL[k], cost = costOf(k, lvl + 1);
        return `<div class="row"><b>${n} · lv ${lvl}</b><button type="button" data-a="up" data-k="${k}" ${mineBusy || max || have < cost ? 'disabled' : ''}>${max ? 'MAX' : `${cost} ◆`}</button><small>${KIND_HELP[k]}</small></div>`;
      }).join('')}
      <p>${mine.mined.toLocaleString()} crystals dug in all · <kbd>F</kbd> hide</p>`;
  }
  mineEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === 'open') act('open', () => chain.openMine(), 'Your mine is open on Sui. It\'s digging already.');
    if (a === 'claim') act('claim', () => chain.claimMine(mine.id), 'Crystals claimed on Sui.');
    if (a === 'up') { const k = Number(b.dataset.k); act('up', () => chain.upgradeMine(mine.id, k), `${KIND_NAMES[k]} upgraded on Sui.`); }
  });
  refreshMine();
  let mineTick = 0;

  const showHint = (phase, s) => {
    hint.innerHTML = phase === 'intro' ? '<kbd>SPACE</kbd> start the Crystal Rush · <kbd>F</kbd> my mine · <kbd>ESC</kbd> leave'
      : phase === 'result' ? '' : s?.stun ? 'Ouch! Shake it off…' : '<kbd>← ↓ →</kbd> dig · <kbd>↑</kbd> climb · watch for boulders above you';
  };

  // ------------------------------------------------ Lofi's place, eased between cells
  const at = new THREE.Vector3(SX, 1, 0), aim = new THREE.Vector3();
  let face = 1, swingT = 0, shake = 0, comboT = 0;
  function event(e, s) {
    if (e === 'swing') { swingT = 0.16; sfx.tick(false); face = s.tx > s.x ? 1 : s.tx < s.x ? -1 : face; }
    if (e === 'break') { sfx.thud(); burst(s.lastGain.x, s.lastGain.y, COLORS[s.grid[s.lastGain.y]?.[s.lastGain.x]] ?? 0x7a5236, 8); burst(s.lastGain.x, s.lastGain.y, 0x7a5236, 6); }
    if (e === 'gem') {
      const g = s.lastGain;
      (g.kind === DIAMOND ? sfx.fanfare : g.kind === GOLD ? sfx.goldChime : sfx.chime)();
      burst(g.x, g.y, GEM[g.kind], 16);
      popAt(g.x, g.y, `+${g.pts}`, `#${GEM[g.kind].toString(16).padStart(6, '0')}`);
      renderBag(s);
      if (s.combo >= 3) { comboEl.textContent = `COMBO x${s.combo}`; comboEl.classList.add('on'); comboT = 1.5; }
    }
    if (e === 'bonk') { sfx.buzz(); shake = 0.5; msg.textContent = 'BONK!'; msg.className = 'ct-msg on'; setTimeout(() => { if (msg.textContent === 'BONK!') msg.className = 'ct-msg'; }, 900); comboEl.classList.remove('on'); }
    if (e === 'land') { burst(s.x, s.y + 0.4, 0x5a4a40, 5); }
    if (e === 'deeper' && s.depth % 25 === 0) { sfx.whoosh(); msg.textContent = `${s.depth} m DEEP!`; msg.className = 'ct-msg on'; msg.style.color = '#ffd25a'; setTimeout(() => { msg.className = 'ct-msg'; msg.style.color = ''; }, 1000); }
  }

  return {
    scene, camera,
    intro() { msg.textContent = 'CAVE TYCOON'; msg.className = 'ct-msg title on'; showHint('intro'); },
    start(s) { msg.className = 'ct-msg'; renderBag(s); drawnTop = -999; showHint('play', s); at.set(s.x, 1, 0); },
    event,
    summary(s) {
      const gems = GEMS.reduce((n, k) => n + s.bag[k], 0);
      setTimeout(refreshMine, 50);
      return `<p class="rr-line">${s.depth} m deep · ${gems} gems (${s.bag[DIAMOND]} diamond${s.bag[DIAMOND] === 1 ? '' : 's'}, ${s.bag[GOLD]} gold)</p>`;
    },
    togglePanel() { mineEl.classList.toggle('hidden'); return true; },
    closePanel() { return false; },
    update(dt, t, s, phase) {
      // where Lofi stands: the cell, eased toward the next one mid-move
      const k = s.act && s.actKind !== 'swing' ? 1 - s.act / (s.actKind === 'fall' ? 5 : 7) : 0;
      aim.set(s.x + (s.act && s.actKind !== 'swing' ? (s.tx - s.x) * k : 0), -(s.y + (s.act && s.actKind !== 'swing' ? (s.ty - s.y) * k : 0)) - 0.5, 0.15);
      if (phase !== 'play') aim.set(SX, 1.1, 0.15);
      at.lerp(aim, Math.min(1, dt * 18));
      lofiG.position.copy(at);
      lofiG.rotation.y = face > 0 ? 0.6 : -0.6;
      if (s.stun) lofiG.rotation.z = Math.sin(t * 20) * 0.15; else lofiG.rotation.z = 0;
      swingT = Math.max(0, swingT - dt);
      pick.rotation.z = swingT > 0 ? -2.2 + (swingT / 0.16) * 2.4 : -0.3;
      pick.position.x = face > 0 ? 0.18 : -0.18;
      lamp.position.set(at.x + face * 0.3, at.y + 1.0, 1.2);
      // the camera rides down with him
      const camY = phase === 'play' ? at.y + 1.5 : 3.2;
      shake = Math.max(0, shake - dt);
      camera.position.set(W / 2 - 0.5 + (Math.random() - 0.5) * shake * 0.3, camY + (Math.random() - 0.5) * shake * 0.3, 13.5);
      camera.lookAt(W / 2 - 0.5, camY - 1.6, 0);
      // the shaft around the camera
      const topRow = Math.max(-2, Math.floor(-camY) - 9);
      const sig = `${topRow}|${s.tick}`;
      if (sig !== drawnSig || Math.floor(t * 12) !== drawnTop) { drawShaft(s, topRow, t); drawnSig = sig; drawnTop = Math.floor(t * 12); }
      top.visible = camY > -16;
      // debris
      for (let i = 0; i < DEB; i++) {
        const b = bits[i];
        if (b.life <= 0) { M.makeScale(0, 0, 0); debris.setMatrixAt(i, M); continue; }
        b.life -= dt;
        b.v.y -= 12 * dt;
        b.p.addScaledVector(b.v, dt);
        M.compose(b.p, Q.identity(), S.setScalar(Math.max(0.2, b.life)));
        debris.setMatrixAt(i, M);
      }
      debris.instanceMatrix.needsUpdate = true;
      for (const w of workers) { w.w.position.y = 1.1 + Math.abs(Math.sin(t * 4 + w.ph)) * 0.06; w.w.rotation.y = Math.sin(t * 0.8 + w.ph) * 0.6; }
      wheel.rotation.z = t * 1.5;
      // the HUD
      depthEl.textContent = `${s.depth} m`;
      depthMark.style.top = `${Math.min(96, (s.depth / 300) * 100)}%`;
      if ((comboT -= dt) <= 0) comboEl.classList.remove('on');
      showHint(phase, s);
      if ((mineTick += dt) > 1) { mineTick = 0; if (mine && !mineBusy) renderMine(); }
    },
    dispose() {
      style.remove();
      el.innerHTML = '';
      scene.traverse((o) => { if (o.isMesh || o.isPoints) o.geometry?.dispose(); });
    },
  };
}

export { NAMES, VALUE, BEDROCK, BOULDER, STONE, HARD };
