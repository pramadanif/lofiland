// Mystic Dungeon, the ride: ten floors of glowing ice-and-amethyst dungeon
// under the hill, seen from above at an angle. Floor and wall tiles are two
// instanced meshes refilled for each floor; fog of war dims what Lofi only
// remembers and hides what he has never seen (per-instance colours); amethyst
// crystals and wall braziers glow and bloom. Lofi carries a voxel sword and
// shield; monsters, loot and chests are merged voxel figures (art.js). The
// rules are in rules.js; this draws them and runs the HUD.
import game, { W, H, FLOORS, BOSS_FLOORS, MONSTERS, RELICS, RARITY, relicById } from './rules.js';
import { MODELS, chestModel, voxGeo, relicCanvas, iconCanvas } from './art.js';

export { game };

const CODEX = 'lofiglow.relics.v1';
const V = 0.04; // metres per voxel for figures and loot
const N = W * H;
const KIND = { slime: { scale: 1, y: 0 }, bat: { scale: 0.62, y: 0.42 }, skeleton: { scale: 0.8, y: 0 }, mage: { scale: 0.82, y: 0 }, boss: { scale: 1.0, y: 0 } };
const DEATH = { slime: 'melts into snow', bat: 'shatters into ice', skeleton: 'crumbles to bones', mage: 'fades into frost' };
const BURST = { slime: '#dff4ff', bat: '#a98aff', skeleton: '#efe8d8', mage: '#7fe8ff', boss: '#ff8ab0' };
const THEMES = [
  { name: 'The Frozen Halls', floor: ['#a4b0cc', '#96a2c2'], ice: '#bfe4ff', gem: '#9a7ad8', wall: ['#5a5a90', '#66669e'], cryst: ['#5fe8ff', '#b06ae0', '#9af0ff'] },
  { name: 'The Amethyst Caves', floor: ['#a49cc2', '#968eb8'], ice: '#a8c8f0', gem: '#a070e0', wall: ['#5a4690', '#66529e'], cryst: ['#b06ae0', '#5fe8ff', '#ff7ab8'] },
  { name: 'The Deep Glow', floor: ['#9486b4', '#887aaa'], ice: '#98b0e8', gem: '#b070f0', wall: ['#4a3888', '#564496'], cryst: ['#c070ff', '#ff7ab8', '#5fe8ff'] },
  { name: 'The Ancient Throne', floor: ['#988aa8', '#8c7e9e'], ice: '#b8a0e0', gem: '#e0a830', wall: ['#4a3470', '#56407e'], cryst: ['#ffd25a', '#c070ff', '#ff8ab0'] },
];
const themeOf = (f) => THEMES[f >= 10 ? 3 : f >= 7 ? 2 : f >= 4 ? 1 : 0];
const nm = (k) => (k === 'boss' ? 'Ancient Yeti' : MONSTERS[k]?.name || 'monster');
const hash = (x, y, f) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(f, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
const ease = (k) => 1 - (1 - k) * (1 - k);
// the stairs down: steps into a dark pit, in centimetres
const STEPS = [
  [0, -7, 30, 84, 6, 24, '#4a4490'], [0, -17, 8, 84, 6, 22, '#3a3478'], [0, -27, -14, 84, 6, 22, '#2c2862'], [0, -37, -34, 84, 6, 20, '#201c4c'],
  [-45, -22, 0, 6, 44, 96, '#251f52'], [45, -22, 0, 6, 44, 96, '#251f52'], [0, -22, -46, 96, 44, 6, '#1c1744'], [0, -46, 0, 96, 4, 96, '#06050f'],
];

const CSS = `
#ride .md-stats { position: absolute; left: 16px; top: 16px; width: 238px; display: flex; flex-direction: column; gap: 7px; padding: 10px 11px 11px; background: rgba(11, 16, 34, 0.82); border: 2px solid #0b1022; border-radius: 14px; box-shadow: 0 0 0 2px #7a4fd0, 0 8px 18px rgba(0, 0, 0, 0.35); }
#ride .md-floor { display: flex; align-items: baseline; gap: 6px; font-family: 'Lilita One', sans-serif; }
#ride .md-floor span { font-size: 14px; letter-spacing: 0.08em; color: #c8a8ff; }
#ride .md-floor b { font-weight: 400; font-size: 26px; line-height: 1; color: #fff; -webkit-text-stroke: 4px #0b1022; paint-order: stroke fill; }
#ride .md-floor i { font-style: normal; font-size: 16px; color: #8a7ab8; }
#ride .md-floor em { margin-left: auto; font-style: normal; font-family: Nunito, sans-serif; font-weight: 800; font-size: 11px; letter-spacing: 0.06em; color: #0b1022; background: #ff8ab0; padding: 1px 7px; border-radius: 99px; }
#ride .md-floor em:empty { display: none; }
#ride .md-hp { display: flex; align-items: center; gap: 6px; }
#ride .md-hp canvas { width: 21px; height: 21px; image-rendering: pixelated; }
#ride .md-hp .bar { position: relative; flex: 1; height: 20px; border-radius: 99px; background: #0b1022; border: 2px solid #0b1022; overflow: hidden; }
#ride .md-hp .bar em { position: absolute; inset: 0 auto 0 0; background: #fff; opacity: 0.45; transition: width 0.6s 0.2s; }
#ride .md-hp .bar i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(180deg, #ff8a9a, #e0283a 70%); border-radius: 99px; transition: width 0.18s; }
#ride .md-hp .bar i.low { animation: rpPulse 0.6s infinite; }
#ride .md-hp .bar b { position: absolute; inset: 0; display: grid; place-items: center; font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 14px; color: #fff; -webkit-text-stroke: 3px #0b1022; paint-order: stroke fill; }
#ride .md-chips { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
#ride .md-chip { display: flex; align-items: center; gap: 3px; padding: 2px 5px 2px 3px; background: #1e2a50; border: 2px solid #0b1022; border-radius: 9px; min-width: 0; }
#ride .md-chip canvas { width: 21px; height: 21px; flex: none; image-rendering: pixelated; }
#ride .md-chip b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 17px; color: #fff; }
#ride .md-chip kbd { margin-left: auto; }
#ride .md-chip.zero b { color: #6a7598; }
#ride .md-chip.bump { animation: mdBump 0.35s; }
@keyframes mdBump { 40% { transform: scale(1.18); background: #3a4a8a; } }
#ride .md-hint kbd, #ride .md-chip kbd, #ride .md-relicbtn kbd, #ride .md-relics kbd { font-family: var(--pix); font-size: 9px; padding: 1px 4px; background: #fff; color: #1b2336; border-radius: 3px; }
#ride .md-hint kbd { font-size: 10px; padding: 1px 5px; margin-right: 4px; }
#ride .md-side { position: absolute; right: 16px; top: 64px; width: 188px; display: flex; flex-direction: column; gap: 7px; padding: 10px; background: rgba(11, 16, 34, 0.8); border: 2px solid #0b1022; border-radius: 14px; box-shadow: 0 0 0 2px #5e3fa8; }
#ride .md-side header { display: flex; justify-content: space-between; align-items: baseline; }
#ride .md-side header b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 15px; letter-spacing: 0.06em; color: #c8a8ff; }
#ride .md-side header span { display: flex; align-items: center; gap: 3px; font-size: 13px; font-weight: 800; color: #a9b8d8; }
#ride .md-side header canvas { width: 14px; height: 14px; image-rendering: pixelated; }
#ride .md-map { display: block; width: 100%; aspect-ratio: ${W} / ${H}; image-rendering: pixelated; background: #070a18; border: 2px solid #0b1022; border-radius: 8px; }
#ride .md-relicbtn { font-family: Nunito, sans-serif; font-weight: 800; font-size: 13px; color: #eef4ff; background: #2e2a66; border: 2px solid #0b1022; border-radius: 9px; padding: 5px 8px; cursor: pointer; text-align: left; }
#ride .md-relicbtn span { float: right; color: #ffd25a; }
#ride .md-owned { display: flex; flex-wrap: wrap; gap: 5px; }
#ride .md-owned:empty { display: none; }
#ride .md-owned canvas { width: 30px; height: 30px; image-rendering: pixelated; background: #22305a; border-radius: 7px; box-shadow: 0 0 0 2px var(--rar); }
#ride .md-boss { position: absolute; left: 50%; top: 68px; transform: translateX(-50%); width: min(440px, calc(100% - 32px)); padding: 5px 12px 9px; text-align: center; background: rgba(11, 16, 34, 0.86); border: 2px solid #0b1022; border-radius: 12px; box-shadow: 0 0 0 2px #ff5a8a, 0 0 26px rgba(255, 90, 138, 0.35); }
#ride .md-boss.hidden, #ride .md-card.hidden, #ride .md-relics.hidden { display: none; }
#ride .md-boss b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 17px; letter-spacing: 0.08em; color: #ffb8d0; -webkit-text-stroke: 3px #0b1022; paint-order: stroke fill; }
#ride .md-boss .bar { height: 14px; margin-top: 3px; border-radius: 99px; background: #0b1022; border: 2px solid #0b1022; overflow: hidden; }
#ride .md-boss .bar i { display: block; height: 100%; width: 100%; background: linear-gradient(90deg, #b06ae0, #ff5a8a); transition: width 0.25s; }
#ride .md-center { position: absolute; left: 50%; top: 30%; transform: translate(-50%, -50%); display: grid; place-items: center; gap: 6px; text-align: center; pointer-events: none; }
#ride .md-msg { font-family: 'Lilita One', sans-serif; font-size: clamp(40px, 7vw, 70px); line-height: 1.05; color: #fff; -webkit-text-stroke: 8px #0b1022; paint-order: stroke fill; text-shadow: 5px 5px 0 #0b1022; white-space: nowrap; opacity: 0; }
#ride .md-msg.on, #ride .md-sub.on { opacity: 1; animation: rpIn 0.3s; }
#ride .md-msg.title { font-size: clamp(44px, 8vw, 84px); color: #c8a8ff; }
#ride .md-msg.bad { color: #ff7a8a; }
#ride .md-msg.gold { color: #ffd25a; }
#ride .md-msg.boss { color: #ff8ab0; }
#ride .md-sub { font-weight: 800; font-size: 17px; color: #e8dcff; padding: 5px 15px; background: rgba(11, 16, 34, 0.72); border-radius: 99px; opacity: 0; }
#ride .md-sub:empty { display: none; }
#ride .md-log { position: absolute; left: 16px; bottom: 66px; width: min(400px, calc(100% - 32px)); margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 3px; pointer-events: none; }
#ride .md-log li { align-self: flex-start; padding: 4px 10px; font-weight: 800; font-size: 14px; line-height: 1.25; color: #e8eeff; background: rgba(11, 16, 34, 0.74); border-radius: 8px; border-left: 3px solid #5e6a9a; animation: rpIn 0.2s; transition: opacity 0.3s; }
#ride .md-log li.o1 { opacity: 0.82; } #ride .md-log li.o2 { opacity: 0.62; } #ride .md-log li.o3 { opacity: 0.42; }
#ride .md-log li.bad { border-left-color: #ff5a6a; color: #ffd6dc; }
#ride .md-log li.good { border-left-color: #7ee24a; }
#ride .md-log li.gold { border-left-color: #ffd25a; color: #fff0c0; }
#ride .md-log li.relic { border-left-color: #c070ff; color: #f0e0ff; }
#ride .md-log li.boss { border-left-color: #ff5a8a; color: #ffc8da; }
#ride .md-card { position: absolute; left: 50%; top: 44%; transform: translate(-50%, -50%); width: 290px; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 16px 16px; text-align: center; background: #141c33; border: 3px solid #0b1022; border-radius: 18px; box-shadow: 0 0 0 3px var(--rar), 0 0 44px color-mix(in srgb, var(--rar) 55%, transparent); pointer-events: none; }
#ride .md-card.in { animation: mdCard 0.45s cubic-bezier(0.2, 1.6, 0.4, 1); }
#ride .md-card.out { opacity: 0; transition: opacity 0.25s; }
@keyframes mdCard { from { transform: translate(-50%, -50%) scale(0.3) rotate(-8deg); opacity: 0; } }
#ride .md-card .new { font-family: 'Lilita One', sans-serif; font-size: 13px; letter-spacing: 0.06em; color: #0b1022; background: #ffd25a; padding: 2px 10px; border-radius: 99px; }
#ride .md-card canvas { width: 120px; height: 120px; image-rendering: pixelated; }
#ride .md-card b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 26px; color: #fff; }
#ride .md-card .rar { font-weight: 800; font-size: 12px; letter-spacing: 0.1em; color: var(--rar); }
#ride .md-card p { margin: 2px 0 0; font-weight: 700; font-size: 14px; color: #cfe3ff; }
#ride .md-hint { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); max-width: calc(100% - 24px); padding: 7px 16px; font-weight: 800; font-size: 15px; color: #fff; text-align: center; background: rgba(11, 16, 34, 0.75); border-radius: 99px; white-space: nowrap; }
#ride .md-hint:empty { display: none; }
#ride .md-hint b { color: #ffd25a; }
#ride .md-pops { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
#ride .md-pop { position: absolute; left: 0; top: 0; font-family: 'Lilita One', sans-serif; font-size: 24px; color: #fff4c8; -webkit-text-stroke: 5px #0b1022; paint-order: stroke fill; white-space: nowrap; will-change: transform; display: none; }
#ride .md-pop.hurt { color: #ff5a6a; font-size: 28px; }
#ride .md-pop.heal { color: #7ee24a; }
#ride .md-pop.gold { color: #ffd25a; font-size: 20px; }
#ride .md-pop.pts { color: #c8a8ff; font-size: 18px; }
#ride .md-pop.spot { color: #ffd25a; font-size: 32px; }
#ride .md-pop.miss { color: #a9b8d8; font-size: 18px; }
#ride .md-pop.big { color: #ffd25a; font-size: 34px; }
#ride .md-hpbar { position: absolute; left: 0; top: 0; width: 36px; height: 7px; background: #0b1022; border: 1px solid #0b1022; border-radius: 4px; overflow: hidden; display: none; will-change: transform; }
#ride .md-hpbar i { display: block; height: 100%; background: #ff5a6a; }
#ride .md-relics { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(880px, calc(100% - 32px)); max-height: calc(100% - 120px); overflow-y: auto; padding: 16px; background: #141c33; border: 3px solid #0b1022; border-radius: 20px; box-shadow: 0 0 0 3px #7a4fd0, 0 24px 60px rgba(0, 0, 0, 0.55); }
#ride .md-relics header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 6px; margin-bottom: 12px; }
#ride .md-relics header b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 28px; color: #c8a8ff; -webkit-text-stroke: 5px #0b1022; paint-order: stroke fill; }
#ride .md-relics header span { font-weight: 700; color: #a9b8d8; font-size: 14px; }
#ride .md-relics .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
#ride .md-relics .cell { position: relative; display: grid; grid-template-columns: 60px 1fr; gap: 9px; align-items: center; padding: 8px; background: #22305a; border: 2px solid #0b1022; border-radius: 12px; box-shadow: 0 0 0 2px var(--rar); }
#ride .md-relics .cell.unknown { box-shadow: 0 0 0 2px #3b4d7c; opacity: 0.78; }
#ride .md-relics .cell.run { background: #33296e; }
#ride .md-relics .cell canvas { width: 60px; height: 60px; image-rendering: pixelated; }
#ride .md-relics .cell b { display: block; font-size: 14px; }
#ride .md-relics .cell small { font-size: 11px; font-weight: 800; letter-spacing: 0.06em; color: var(--rar); }
#ride .md-relics .cell p { margin: 2px 0 0; font-size: 12px; font-weight: 700; line-height: 1.25; color: #c8d4f0; }
#ride .md-relics .cell .tag { position: absolute; right: 6px; top: -9px; font-family: 'Lilita One', sans-serif; font-size: 11px; letter-spacing: 0.05em; color: #0b1022; background: #ffd25a; padding: 1px 8px; border-radius: 99px; border: 2px solid #0b1022; }
#ride .md-relics footer { margin-top: 12px; font-size: 13px; font-weight: 700; color: #a9b8d8; }
#ride .md-relics footer b { color: #ffd25a; }
@media (max-width: 760px) { #ride .md-side { display: none; } #ride .md-log { bottom: 96px; } #ride .md-log li { font-size: 12px; } #ride .md-hint { white-space: normal; font-size: 12px; bottom: 54px; } }
@media (max-width: 640px) { #ride .md-stats { width: 196px; padding: 7px 8px 8px; gap: 5px; } #ride .md-chip b { font-size: 14px; } #ride .md-chip kbd { display: none; } #ride .md-boss { top: 168px; } #ride .md-log li.o2, #ride .md-log li.o3 { display: none; } }
`;

export function mount(ctx, { el, sfx }) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04050d);
  scene.fog = new THREE.Fog(0x070818, 10, 22);
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 60);
  const geos = [], mats = [], texs = [];
  const keepG = (g) => { if (g) geos.push(g); return g; };
  const keepM = (m) => { mats.push(m); return m; };
  const flat = (o = {}) => keepM(new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true, ...o }));
  const glow = (o = {}) => keepM(new THREE.MeshBasicMaterial({ toneMapped: false, ...o }));
  const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color(), _v = new THREE.Vector3();
  let disposed = false;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  // ------------------------------------------------ light: a cool sky from above, one key light; the rest is glow
  scene.add(new THREE.HemisphereLight(0xc8d4ff, 0x2a1840, 1.55));
  const sun = new THREE.DirectionalLight(0xf0e6ff, 1.5);
  // Lofi carries a warm light with him, so the dungeon glows around him
  const torch = new THREE.PointLight(0xffc890, 3.5, 7, 1.4);
  scene.add(torch);
  sun.position.set(-4, 10, 6);
  scene.add(sun);

  const radial = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    texs.push(t);
    return t;
  })();

  // ------------------------------------------------ the floor: instanced tiles, refilled for each floor
  const inst = (geo, mat, cap) => {
    const m = new THREE.InstancedMesh(keepG(geo), mat, cap);
    m.frustumCulled = false;
    m.setColorAt(0, _c.setRGB(1, 1, 1)); // makes the colour buffer for the whole capacity
    m.count = 0;
    scene.add(m);
    return m;
  };
  // stone: worn flagstones underfoot, blocky bricks in the walls (tinted per tile)
  const stoneTex = (bricks) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#e8e8f0'; g.fillRect(0, 0, 64, 64);
    let r = bricks ? 7 : 3;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,30,0.08)' : 'rgba(255,255,255,0.12)'; g.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 64), 2, 2); }
    g.fillStyle = 'rgba(10,6,30,0.34)';
    if (bricks) { for (const y of [0, 21, 42]) g.fillRect(0, y, 64, 3); for (const [y, xs] of [[0, [0, 32]], [21, [16, 48]], [42, [0, 32]]]) for (const x of xs) g.fillRect(x, y, 3, 21); }
    else { g.fillRect(0, 0, 64, 3); g.fillRect(0, 0, 3, 64); g.fillStyle = 'rgba(10,6,30,0.18)'; g.fillRect(31, 0, 2, 64); g.fillRect(0, 31, 64, 2); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    texs.push(t);
    return t;
  };
  const floorMesh = inst(new THREE.BoxGeometry(0.97, 0.3, 0.97).translate(0, -0.15, 0), flat({ roughness: 0.55, map: stoneTex(false) }), N);
  const wallMesh = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), flat({ roughness: 0.9, map: stoneTex(true) }), N);
  const CRYST = 260, PANS = 24;
  const crystMat = glow();
  const crystMesh = inst(new THREE.OctahedronGeometry(0.15, 0), crystMat, CRYST);
  const panMesh = inst(new THREE.CylinderGeometry(0.17, 0.1, 0.16, 6), flat({ color: 0x3a3456, roughness: 0.5, metalness: 0.4 }), PANS);
  const flameMesh = inst(new THREE.ConeGeometry(0.12, 0.34, 5).translate(0, 0.17, 0), glow(), PANS);
  const L = {
    floor: { mesh: floorMesh, tile: new Int32Array(N), base: new Float32Array(N * 3), n: 0, lo: 0 },
    wall: { mesh: wallMesh, tile: new Int32Array(N), base: new Float32Array(N * 3), n: 0, lo: 0 },
    cryst: { mesh: crystMesh, tile: new Int32Array(CRYST), base: new Float32Array(CRYST * 3), n: 0, lo: 0.3 },
    pan: { mesh: panMesh, tile: new Int32Array(PANS), base: new Float32Array(PANS * 3), n: 0, lo: 0.4 },
    flame: { mesh: flameMesh, tile: new Int32Array(PANS), base: new Float32Array(PANS * 3), n: 0, lo: 0.55 },
  };
  const LAYERS = [L.floor, L.wall, L.cryst, L.pan, L.flame];
  const flameAt = new Float32Array(PANS * 4); // x, y, z, phase
  const fogCur = new Float32Array(N), fogTgt = new Float32Array(N);
  let fogDirty = false;
  const addInst = (layer, hex, k, tile) => {
    const i = layer.n++;
    layer.mesh.setMatrixAt(i, _m);
    _c.set(hex).multiplyScalar(k);
    layer.base[i * 3] = _c.r;
    layer.base[i * 3 + 1] = _c.g;
    layer.base[i * 3 + 2] = _c.b;
    layer.tile[i] = tile;
  };
  function paintFog() {
    for (const layer of LAYERS) {
      const arr = layer.mesh.instanceColor.array, lo = layer.lo;
      for (let i = 0; i < layer.n; i++) {
        const f = fogCur[layer.tile[i]], b = lo && f > 0.01 ? lo + (1 - lo) * f : f;
        arr[i * 3] = layer.base[i * 3] * b;
        arr[i * 3 + 1] = layer.base[i * 3 + 1] * b;
        arr[i * 3 + 2] = layer.base[i * 3 + 2] * b;
      }
      layer.mesh.instanceColor.needsUpdate = true;
    }
  }
  function computeFog(s) {
    const R = s.sight + 0.5;
    for (let i = 0; i < N; i++) {
      if (s.vis[i]) {
        const x = i % W, y = (i - x) / W, dx = x - s.px, dy = y - s.py;
        fogTgt[i] = 1 - 0.4 * Math.min(1, Math.sqrt(dx * dx + dy * dy) / R);
      } else fogTgt[i] = s.seen[i] ? 0.3 : 0;
    }
    fogDirty = true;
  }

  // ------------------------------------------------ the stairs down
  const voxMat = flat({ vertexColors: true, roughness: 0.7 });
  const voxGlow = glow({ vertexColors: true });
  const stairs = new THREE.Group();
  scene.add(stairs);
  stairs.add(new THREE.Mesh(keepG(voxGeo(THREE, STEPS, 0.01)), voxMat));
  const RING = new THREE.Color('#ffd25a');
  const ringMat = glow({ color: hdr('#ffd25a', 2.2), transparent: true, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(keepG(new THREE.RingGeometry(0.6, 0.67, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2)), ringMat);
  ring.position.y = 0.02;
  const beamMat = glow({ color: hdr('#ffd25a', 1.2), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(keepG(new THREE.CylinderGeometry(0.58, 0.5, 1.6, 4, 1, true)), beamMat);
  beam.rotation.y = Math.PI / 4;
  beam.position.y = 0.8;
  const seal = new THREE.Mesh(keepG(new THREE.BoxGeometry(0.9, 0.55, 0.9)), glow({ color: hdr('#b06ae0', 1.3), transparent: true, opacity: 0.55, depthWrite: false }));
  seal.position.y = 0.28;
  stairs.add(ring, beam, seal);

  // ------------------------------------------------ shared geometry for figures and loot
  const pair = (boxes, v = V) => ({ body: keepG(voxGeo(THREE, boxes, v)), glow: keepG(voxGeo(THREE, boxes, v, true)) });
  const MON = {}, ITEM = {};
  for (const k of ['slime', 'bat', 'skeleton', 'mage', 'boss']) MON[k] = pair(MODELS[k]);
  for (const k of ['gold', 'potion', 'bomb', 'key', 'atk', 'arm']) ITEM[k] = pair(MODELS[k]);
  const CHEST = [false, true].map((locked) => { const c = chestModel(locked); return { base: pair(c.base).body, lid: pair(c.lid), inner: pair(c.inner).glow }; });
  const both = (p, mat = voxMat) => { const g = new THREE.Group(); if (p.body) g.add(new THREE.Mesh(p.body, mat)); if (p.glow) g.add(new THREE.Mesh(p.glow, voxGlow)); return g; };

  // ------------------------------------------------ Lofi, his sword and shield
  const hero = new THREE.Group();
  scene.add(hero);
  const body = new THREE.Group();
  hero.add(body);
  let lofi = null;
  const lofiMats = [];
  ctx.loadGLB('lofi.glb').then((g) => {
    if (disposed) { g.scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } }); return; }
    lofi = g.scene;
    lofi.scale.setScalar(0.4); // ~1.9 m tall unscaled: about 0.76 m, inside a tile
    lofi.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; if (o.material.emissive) lofiMats.push(o.material); } });
    body.add(lofi);
    ctx.dressLofi?.(lofi); // the player's Mystic Yeti, if they wear one
  }).catch(() => {});
  const swordPivot = new THREE.Group();
  swordPivot.position.set(-0.31, 0.17, 0.07); // Lofi's right paw (his arms hang at x = ±0.3)
  body.add(swordPivot);
  const bladeMat = glow({ vertexColors: true });
  const sword = pair(MODELS.sword, 0.03);
  swordPivot.add(new THREE.Mesh(sword.body, voxMat), new THREE.Mesh(sword.glow, bladeMat));
  const shield = both(pair(MODELS.shield, 0.03));
  shield.position.set(0.33, 0.24, 0.11);
  shield.rotation.y = 0.35;
  body.add(shield);
  const crown = both(pair(MODELS.crown, 0.03));
  crown.position.y = 0.78;
  crown.visible = false;
  body.add(crown);
  const REST = 0.5;
  swordPivot.rotation.set(REST, 0, 0.25);
  // a warm glow round Lofi, and soft blob shadows under everyone
  const aura = new THREE.Mesh(keepG(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2)), glow({ map: radial, color: new THREE.Color(0.3, 0.22, 0.42), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  aura.position.y = 0.01;
  scene.add(aura);
  const SHADOWS = 48;
  const shadows = new THREE.InstancedMesh(keepG(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), keepM(new THREE.MeshBasicMaterial({ map: radial, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })), SHADOWS);
  shadows.frustumCulled = false;
  shadows.count = 0;
  scene.add(shadows);
  let nShadow = 0;
  const shadowAt = (x, z, r) => {
    if (nShadow >= SHADOWS) return;
    _m.compose(_p.set(x, 0.008, z), _q.identity(), _s.set(r, 1, r));
    shadows.setMatrixAt(nShadow++, _m);
  };

  // ------------------------------------------------ telegraphs, effects, particles
  const WARN = 64;
  const warnMat = glow({ transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  const warnMesh = new THREE.InstancedMesh(keepG(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2)), warnMat, WARN);
  warnMesh.frustumCulled = false;
  warnMesh.setColorAt(0, _c);
  warnMesh.count = 0;
  scene.add(warnMesh);
  const WARN_COL = [null, hdr('#ff3a5a', 1.6), hdr('#7fe8ff', 1.4), hdr('#ffa03a', 1.5)];
  const fxMat = (hex, k, o = {}) => glow({ color: hdr(hex, k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
  const arc = new THREE.Mesh(keepG(new THREE.RingGeometry(0.32, 0.62, 16, 1, Math.PI, Math.PI).rotateX(-Math.PI / 2)), fxMat('#dff4ff', 1.6));
  const blast = new THREE.Mesh(keepG(new THREE.IcosahedronGeometry(1, 1)), fxMat('#ffb03a', 1.8));
  const shock = new THREE.Mesh(keepG(new THREE.RingGeometry(0.75, 1, 32).rotateX(-Math.PI / 2)), fxMat('#ff8ab0', 1.8));
  const bolt = new THREE.Mesh(keepG(new THREE.OctahedronGeometry(0.14, 0)), glow({ color: hdr('#9af0ff', 3) }));
  const gem = new THREE.Mesh(keepG(new THREE.OctahedronGeometry(0.2, 0)), glow({ color: new THREE.Color() }));
  for (const o of [arc, blast, shock, bolt, gem]) { o.visible = false; scene.add(o); }
  let arcT = 9, blastT = 9, shockT = 9, boltT = 9, gemT = 9;
  const boltFrom = new THREE.Vector3(), boltTo = new THREE.Vector3(), gemAt = new THREE.Vector3();

  const PN = 260;
  const pPos = new Float32Array(PN * 3).fill(-99), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pBase = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN).fill(1);
  const pGeo = keepG(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const parts = new THREE.Points(pGeo, keepM(new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  parts.frustumCulled = false;
  scene.add(parts);
  let pNext = 0;
  function burst(x, y, z, n, hex, speed = 2, up = 2.5, life = 0.7, k = 2) {
    _c.set(hex).multiplyScalar(k);
    for (let j = 0; j < n; j++) {
      const i = pNext;
      pNext = (pNext + 1) % PN;
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
      pVel[i * 3] = Math.cos(a) * v; pVel[i * 3 + 1] = up * (0.4 + Math.random() * 0.8); pVel[i * 3 + 2] = Math.sin(a) * v;
      pBase[i * 3] = _c.r; pBase[i * 3 + 1] = _c.g; pBase[i * 3 + 2] = _c.b;
      pLife[i] = pMax[i] = life * (0.6 + Math.random() * 0.6);
    }
  }
  // glittering motes drifting up through the dark
  const MOTES = 110;
  const mPos = new Float32Array(MOTES * 3), mSeed = new Float32Array(MOTES * 4);
  for (let i = 0; i < MOTES; i++) { mSeed[i * 4] = Math.random() * 18 - 9; mSeed[i * 4 + 1] = Math.random() * 3; mSeed[i * 4 + 2] = Math.random() * 14 - 8; mSeed[i * 4 + 3] = 0.15 + Math.random() * 0.3; }
  const mGeo = keepG(new THREE.BufferGeometry());
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  const motes = new THREE.Points(mGeo, keepM(new THREE.PointsMaterial({ size: 0.05, color: hdr('#c8b0ff', 1.6), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  motes.frustumCulled = false;
  scene.add(motes);

  // ------------------------------------------------ monsters, loot and chests on the current floor
  const monVis = [], monById = new Map(), itemVis = [], itemById = new Map(), chestVis = [];
  function addMon(m) {
    const g = new THREE.Group(), inner = new THREE.Group(), kd = KIND[m.k];
    const mat = voxMat.clone();
    const sc = kd.scale * (m.small ? 0.62 : 1);
    inner.scale.setScalar(sc);
    inner.add(new THREE.Mesh(MON[m.k].body, mat));
    if (MON[m.k].glow) inner.add(new THREE.Mesh(MON[m.k].glow, voxGlow));
    g.add(inner);
    g.position.set(m.x, kd.y, m.y);
    scene.add(g);
    const v = { id: m.id, k: m.k, m, g, inner, mat, sc, x: m.x, y: m.y, fx: m.x, fy: m.y, t: 1, yaw: 0, flash: 0, lunge: 9, ldx: 0, ldy: 0, dying: -1, ph: Math.random() * 6, seen: 0 };
    monVis.push(v);
    monById.set(m.id, v);
    return v;
  }
  function dropMon(i) {
    const v = monVis[i];
    scene.remove(v.g);
    v.mat.dispose();
    monById.delete(v.id);
    monVis.splice(i, 1);
  }
  function addItem(it) {
    const g = both(ITEM[it.k]);
    g.scale.setScalar(it.k === 'key' ? 1.5 : 1.3);
    g.position.set(it.x, 0.04, it.y);
    scene.add(g);
    const v = { id: it.id, it, g, gone: -1, seen: 0, ph: Math.random() * 6 };
    itemVis.push(v);
    itemById.set(it.id, v);
    return v;
  }
  function addChest(c) {
    const G = CHEST[c.locked ? 1 : 0], g = new THREE.Group();
    g.add(new THREE.Mesh(G.base, voxMat));
    const lid = new THREE.Group();
    lid.position.set(0, 6 * V, -5 * V);
    lid.add(new THREE.Mesh(G.lid.body, voxMat));
    if (G.lid.glow) lid.add(new THREE.Mesh(G.lid.glow, voxGlow));
    const inner = new THREE.Mesh(G.inner, voxGlow);
    g.add(lid, inner);
    g.scale.setScalar(1.3);
    g.position.set(c.x, 0, c.y);
    scene.add(g);
    chestVis.push({ c, g, lid, inner, a: c.open ? -1.9 : 0, glowT: c.open ? 9 : -1 });
  }
  function clearFloor() {
    for (let i = monVis.length - 1; i >= 0; i--) dropMon(i);
    for (const v of itemVis) scene.remove(v.g);
    itemVis.length = 0;
    itemById.clear();
    for (const v of chestVis) scene.remove(v.g);
    chestVis.length = 0;
  }

  // ------------------------------------------------ building a floor
  let builtS = null, builtGen = -1;
  function buildFloor(s) {
    clearFloor();
    const f = s.floor, th = themeOf(f), g = s.grid;
    for (const layer of LAYERS) layer.n = 0;
    const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g[y * W + x] === 1;
    const wallH = (x, y) => 0.7 + hash(x, y, f + 31) * 0.35;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (g[i] === 1) {
        if (x === s.sx && y === s.sy) continue; // the stairs are a hole in the floor
        const h = hash(x, y, f);
        _m.makeTranslation(x, 0, y);
        addInst(L.floor, h < 0.08 ? th.ice : h > 0.95 ? th.gem : th.floor[(x + y) & 1], 0.9 + hash(x, y, f + 7) * 0.2, i);
        continue;
      }
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (open(x + dx, y + dy)) { near = true; break; }
      if (!near) continue;
      const hh = wallH(x, y);
      _m.compose(_p.set(x, 0, y), _q.identity(), _s.set(1, hh, 1));
      addInst(L.wall, th.wall[hash(x, y, f + 3) < 0.5 ? 0 : 1], 0.85 + hash(x, y, f + 5) * 0.3, i);
      // amethyst and ice crystals growing on some walls
      if (hash(x, y, f + 77) < 0.16) {
        const cnt = 1 + Math.floor(hash(x, y, f + 9) * 3);
        for (let j = 0; j < cnt && L.cryst.n < CRYST; j++) {
          const r1 = hash(x + j, y, f + 11), r2 = hash(x, y + j, f + 13), sc = 0.6 + hash(x - j, y, f + 17) * 0.9;
          _m.compose(_p.set(x + (r1 - 0.5) * 0.6, hh + 0.14 * sc, y + (r2 - 0.5) * 0.6), _q.setFromEuler(_e.set((r2 - 0.5) * 0.7, r1 * 3, (r1 - 0.5) * 0.7)), _s.set(sc * 0.8, sc * 2, sc * 0.8));
          addInst(L.cryst, th.cryst[(j + Math.floor(r1 * 7)) % th.cryst.length], 2.4, i);
        }
      }
    }
    // braziers on the walls at two corners of each room
    for (const rm of s.rooms) {
      for (const [x, y] of [[rm.x - 1, rm.y - 1], [rm.x + rm.w, rm.y + rm.h]]) {
        if (L.pan.n >= PANS || x < 0 || y < 0 || x >= W || y >= H || g[y * W + x] === 1) continue;
        const hh = wallH(x, y), k = L.pan.n;
        _m.makeTranslation(x, hh + 0.08, y);
        addInst(L.pan, '#ffffff', 1, y * W + x);
        _m.makeTranslation(x, hh + 0.14, y);
        addInst(L.flame, '#ff9a3a', 2.6, y * W + x);
        flameAt[k * 4] = x; flameAt[k * 4 + 1] = hh + 0.14; flameAt[k * 4 + 2] = y; flameAt[k * 4 + 3] = hash(x, y, f) * 6;
      }
    }
    for (const layer of LAYERS) {
      layer.mesh.count = layer.n;
      layer.mesh.instanceMatrix.needsUpdate = true;
    }
    fogCur.fill(0);
    computeFog(s);
    paintFog();
    stairs.visible = s.sx >= 0;
    stairs.position.set(s.sx, 0, s.sy);
    for (const m of s.mons) addMon(m);
    for (const it of s.items) addItem(it);
    for (const c of s.chests) addChest(c);
    // Lofi and the camera start where he stands
    heroX = heroFX = s.px; heroZ = heroFZ = s.py; heroT = 1;
    hero.position.set(s.px, 0, s.py);
    camT.set(s.px, 0, s.py);
    body.rotation.set(0, 0, 0);
    body.position.set(0, 0, 0);
    builtS = s;
    builtGen = s.gen;
  }

  // ------------------------------------------------ the HUD
  el.innerHTML = `
    <div class="md-stats">
      <div class="md-floor"><span>FLOOR</span><b>1</b><i>/ ${FLOORS}</i><em></em></div>
      <div class="md-hp"><span class="ic-heart"></span><div class="bar"><em></em><i></i><b></b></div></div>
      <div class="md-chips">
        <span class="md-chip c-atk" title="Attack"><b></b></span>
        <span class="md-chip c-arm" title="Armour"><b></b></span>
        <span class="md-chip c-gold" title="Gold"><b></b></span>
        <span class="md-chip c-pot" title="Potions: SPACE drinks one when you're hurt"><b></b><kbd>SPACE</kbd></span>
        <span class="md-chip c-bomb" title="Bombs: X hits everything around you"><b></b><kbd>X</kbd></span>
        <span class="md-chip c-key" title="Keys open locked chests"><b></b></span>
      </div>
    </div>
    <div class="md-side">
      <header><b>MAP</b><span class="md-kills"></span></header>
      <canvas class="md-map" width="${W * 4}" height="${H * 4}"></canvas>
      <button type="button" class="md-relicbtn"><kbd>F</kbd> Relics <span>0</span></button>
      <div class="md-owned"></div>
    </div>
    <div class="md-boss hidden"><b>THE ANCIENT YETI</b><div class="bar"><i></i></div></div>
    <div class="md-center"><div class="md-msg"></div><div class="md-sub"></div></div>
    <ul class="md-log"></ul>
    <div class="md-card hidden"></div>
    <div class="md-hint"></div>
    <div class="md-pops"></div>
    <div class="ride-panel md-relics hidden"></div>`;
  const q = (sel) => el.querySelector(sel);
  q('.ic-heart').replaceWith(iconCanvas('heart'));
  for (const [cls, icon] of [['c-atk', 'atk'], ['c-arm', 'arm'], ['c-gold', 'gold'], ['c-pot', 'potion'], ['c-bomb', 'bomb'], ['c-key', 'key']]) q(`.${cls}`).prepend(iconCanvas(icon));
  q('.md-kills').prepend(iconCanvas('skull', 14));
  q('.md-kills').append(document.createTextNode(''));
  const hud = {
    floor: q('.md-floor b'), tag: q('.md-floor em'), hpI: q('.md-hp .bar i'), hpE: q('.md-hp .bar em'), hpB: q('.md-hp .bar b'),
    atk: q('.c-atk b'), arm: q('.c-arm b'), gold: q('.c-gold b'), pot: q('.c-pot b'), bomb: q('.c-bomb b'), key: q('.c-key b'),
    kills: q('.md-kills').lastChild, relicN: q('.md-relicbtn span'), owned: q('.md-owned'), boss: q('.md-boss'), bossI: q('.md-boss .bar i'),
    msg: q('.md-msg'), sub: q('.md-sub'), log: q('.md-log'), card: q('.md-card'), hint: q('.md-hint'), panel: q('.md-relics'),
  };
  const mapCtx = q('.md-map').getContext('2d');
  q('.md-relicbtn').addEventListener('click', () => togglePanel());
  const last = {};
  const put = (key, node, v, bump) => {
    if (last[key] === v) return;
    const up = typeof v === 'number' && typeof last[key] === 'number' && v > last[key];
    last[key] = v;
    node.textContent = v;
    const chip = node.parentElement;
    if (chip.classList.contains('md-chip')) {
      chip.classList.toggle('zero', v === 0);
      if (bump && up) { chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); }
    }
  };
  function renderStats(s, bump = true) {
    put('floor', hud.floor, s.floor);
    put('tag', hud.tag, BOSS_FLOORS.includes(s.floor) ? 'BOSS FLOOR' : '');
    if (last.hp !== s.hp || last.maxHp !== s.maxHp) {
      const pct = `${(Math.max(0, s.hp) / s.maxHp) * 100}%`;
      hud.hpI.style.width = pct;
      hud.hpE.style.width = pct;
      hud.hpB.textContent = `${Math.max(0, s.hp)} / ${s.maxHp}`;
      hud.hpI.classList.toggle('low', s.hp * 10 <= s.maxHp * 3);
      last.hp = s.hp;
      last.maxHp = s.maxHp;
    }
    put('atk', hud.atk, s.atk, bump);
    put('arm', hud.arm, s.arm, bump);
    put('gold', hud.gold, s.gold, bump);
    put('pot', hud.pot, s.potions, bump);
    put('bomb', hud.bomb, s.bombs, bump);
    put('key', hud.key, s.keys, bump);
    put('kills', hud.kills, ` ${s.kills}`);
    if (last.relics !== s.relics.length) {
      last.relics = s.relics.length;
      hud.relicN.textContent = `${s.relics.length} / ${RELICS.length}`;
      hud.owned.innerHTML = '';
      for (const got of s.relics) {
        const r = relicById(got.id), c = relicCanvas(r.id, 36, 36);
        c.style.setProperty('--rar', RARITY[r.rarity].color);
        c.title = `${r.name}: ${r.desc}`;
        hud.owned.append(c);
      }
    }
    // Lofi wears what he finds
    crown.visible = s.relics.some((r) => r.id === 'frost-crown' || r.id === 'ancient-crown');
    bladeMat.color.copy(s.relics.some((r) => r.id === 'sui-blade') ? _c.setRGB(0.5, 1.1, 2.6) : _c.setRGB(1, 1, 1));
  }
  function renderBoss(s) {
    let b = null;
    for (const m of s.mons) if (m.k === 'boss' && m.awake) b = m;
    hud.boss.classList.toggle('hidden', !b);
    if (b) hud.bossI.style.width = `${(Math.max(0, b.hp) / b.max) * 100}%`;
  }
  function renderHint(s, phase) {
    let key;
    if (phase === 'intro') key = 'intro';
    else if (phase !== 'play' || s.end > 0) key = '';
    else if (s.px === s.sx && s.py === s.sy) key = s.sealed ? 'sealed' : 'down';
    else key = s.potions && s.hp * 5 < s.maxHp * 3 ? 'drink' : 'wait';
    if (last.hint === key) return;
    last.hint = key;
    const play = (a) => `<kbd>← ↑ → ↓</kbd> move / attack · <kbd>SPACE</kbd> ${a} · <kbd>X</kbd> bomb · <kbd>F</kbd> relics`;
    hud.hint.innerHTML = {
      intro: '<kbd>SPACE</kbd> enter the dungeon · <kbd>F</kbd> relics · <kbd>ESC</kbd> leave',
      down: play('<b>go down the stairs</b>'),
      sealed: play('wait · <b>beat the Ancient Yeti to unseal the stairs</b>'),
      drink: play('<b>drink a potion</b>'),
      wait: play('wait'),
      '': '',
    }[key];
  }
  let msgT = 0;
  function showMsg(text, cls = '', sub = '', time = 1.8) {
    hud.msg.textContent = text;
    hud.msg.className = `md-msg ${cls} on`;
    hud.sub.textContent = sub;
    hud.sub.className = `md-sub${sub ? ' on' : ''}`;
    msgT = time;
  }
  function log(text, cls = '') {
    const li = document.createElement('li');
    li.dataset.c = cls;
    li.textContent = text;
    hud.log.append(li);
    while (hud.log.children.length > 4) hud.log.firstChild.remove();
    // the newest line at the bottom, older ones fading
    const n = hud.log.children.length;
    for (let i = 0; i < n; i++) { const li2 = hud.log.children[i], age = n - 1 - i; li2.className = `${li2.dataset.c}${age ? ` o${age}` : ''}`; }
  }
  function drawMap(s) {
    const g = mapCtx;
    g.clearRect(0, 0, W * 4, H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!s.seen[i]) continue;
      if (s.grid[i] === 1) { g.fillStyle = s.vis[i] ? '#6a7ed0' : '#2f3a72'; g.fillRect(x * 4, y * 4, 4, 4); }
      else { g.fillStyle = '#1a1438'; g.fillRect(x * 4, y * 4, 4, 4); }
    }
    for (const it of s.items) if (s.seen[it.y * W + it.x]) { g.fillStyle = it.k === 'gold' ? '#ffd25a' : '#ff9ad0'; g.fillRect(it.x * 4 + 1, it.y * 4 + 1, 2, 2); }
    for (const c of s.chests) if (!c.open && s.seen[c.y * W + c.x]) { g.fillStyle = c.locked ? '#c070ff' : '#e0a050'; g.fillRect(c.x * 4, c.y * 4, 4, 4); }
    if (s.sx >= 0 && s.seen[s.sy * W + s.sx]) { g.fillStyle = '#ffd25a'; g.fillRect(s.sx * 4 - 1, s.sy * 4 - 1, 6, 6); g.fillStyle = '#0b1022'; g.fillRect(s.sx * 4 + 1, s.sy * 4 + 1, 2, 2); }
    for (const m of s.mons) if (s.vis[m.y * W + m.x]) { g.fillStyle = m.k === 'boss' ? '#ff5a8a' : '#ff5a6a'; const r = m.k === 'boss' ? 6 : 4; g.fillRect(m.x * 4 + 2 - r / 2, m.y * 4 + 2 - r / 2, r, r); }
    g.fillStyle = '#0b1022';
    g.fillRect(s.px * 4 - 2, s.py * 4 - 2, 8, 8);
    g.fillStyle = '#ffffff';
    g.fillRect(s.px * 4 - 1, s.py * 4 - 1, 6, 6);
  }

  // the relic codex: every relic ever found in this browser
  let codex = {};
  try { codex = JSON.parse(localStorage.getItem(CODEX) || '{}'); } catch {}
  const saveCodex = () => { try { localStorage.setItem(CODEX, JSON.stringify(codex)); } catch {} };
  let curS = null;
  function renderPanel() {
    const run = new Set((curS?.relics || []).map((r) => r.id));
    const known = RELICS.filter((r) => codex[r.id] || run.has(r.id)).length;
    hud.panel.innerHTML = `<header><b>RELICS</b><span>${run.size} this run · ${known} of ${RELICS.length} in your codex · <kbd>F</kbd> or <kbd>ESC</kbd> to close</span></header><div class="grid"></div>
      <footer>Relics come from <b>locked chests</b> (find a key on the same floor) and from the <b>Ancient Yeti</b>. Epic and legendary finds are recorded with your run.</footer>`;
    const grid = hud.panel.querySelector('.grid');
    for (const r of RELICS) {
      const got = codex[r.id] || run.has(r.id), rar = RARITY[r.rarity];
      const cell = document.createElement('div');
      cell.className = `cell${got ? '' : ' unknown'}${run.has(r.id) ? ' run' : ''}`;
      cell.style.setProperty('--rar', rar.color);
      cell.append(relicCanvas(r.id, 60, 60, { silhouette: !got }));
      cell.insertAdjacentHTML('beforeend', `<div><b>${got ? r.name : '???'}</b><small>${rar.label}</small><p>${got ? r.desc : r.boss ? `Dropped by the Ancient Yeti on floor ${r.boss}.` : 'Waiting in a locked chest somewhere below.'}</p></div>${run.has(r.id) ? '<span class="tag">THIS RUN</span>' : ''}`);
      grid.append(cell);
    }
  }
  function togglePanel(on = hud.panel.classList.contains('hidden')) {
    if (on) renderPanel();
    hud.panel.classList.toggle('hidden', !on);
    return true;
  }
  let cardT = 0;
  function showCard(id) {
    const r = relicById(id), rar = RARITY[r.rarity], fresh = !codex[id];
    codex[id] = (codex[id] || 0) + 1;
    saveCodex();
    hud.card.style.setProperty('--rar', rar.color);
    hud.card.innerHTML = `${fresh ? '<span class="new">NEW IN YOUR CODEX!</span>' : ''}<div class="art"></div><b>${r.name}</b><span class="rar">${rar.label} RELIC</span><p>${r.desc}</p>`;
    hud.card.querySelector('.art').append(relicCanvas(id, 120, 120));
    hud.card.classList.remove('hidden', 'out');
    void hud.card.offsetWidth;
    hud.card.classList.add('in');
    cardT = 3.2;
  }

  // damage numbers and little HP bars, floating over the 3D scene
  const popsEl = q('.md-pops');
  const pops = Array.from({ length: 16 }, () => { const e = document.createElement('span'); e.className = 'md-pop'; popsEl.append(e); return { e, x: 0, y: 0, z: 0, age: 9 }; });
  const bars = Array.from({ length: 10 }, () => { const e = document.createElement('div'); e.className = 'md-hpbar'; e.innerHTML = '<i></i>'; popsEl.append(e); return { e, i: e.firstChild, on: false }; });
  let popNext = 0;
  function pop(x, z, text, cls = '', y = 0.95) {
    const p = pops[popNext];
    popNext = (popNext + 1) % pops.length;
    p.e.textContent = text;
    p.e.className = `md-pop ${cls}`;
    p.e.style.display = 'block';
    p.x = x + (Math.random() - 0.5) * 0.2; p.y = y; p.z = z; p.age = 0;
  }
  const toScreen = (x, y, z) => {
    _v.set(x, y, z).project(camera);
    return _v.z < 1;
  };

  // ------------------------------------------------ events from the rules
  let swingT = 9, lungeT = 9, lungeX = 0, lungeZ = 0, hurtT = 0, shake = 0, bossCam = 0;
  const bossAt = new THREE.Vector3();
  const HOW = { splat: 'splats', bite: 'bites', smash: 'smashes', swipe: 'swipes at' };
  function event(e, s) {
    for (const f of s.fx) {
      const v = f.id ? monById.get(f.id) : null;
      switch (f.t) {
        case 'move': sfx.tone(170 + Math.random() * 30, { dur: 0.04, type: 'triangle', vol: 0.03 }); break;
        case 'bump': sfx.tone(120, { dur: 0.06, type: 'square', vol: 0.035 }); lungeT = 0; lungeX = s.dx * 0.5; lungeZ = s.dy * 0.5; break;
        case 'hit':
          if (v) v.flash = 1;
          pop(f.x, f.y, `${f.dmg}`, '', 1.05);
          burst(f.x, 0.45, f.y, 8, BURST[f.k] || '#ffffff', 1.6, 2, 0.45);
          if (!f.bomb) {
            swingT = 0; lungeT = 0; lungeX = s.dx; lungeZ = s.dy; arcT = 0;
            sfx.tone(260 + Math.random() * 60, { dur: 0.08, type: 'square', vol: 0.06, slide: 0.55 });
            log(`You hit the ${nm(f.k)} (-${f.dmg})`);
          }
          break;
        case 'kill':
          pop(f.x, f.y, `+${f.pts}`, 'pts', 0.6);
          burst(f.x, 0.4, f.y, 26, BURST[f.k] || '#ffffff', 2.4, 3, 0.8);
          sfx.chime(2);
          log(`The ${nm(f.k)} ${DEATH[f.k] || 'falls'}! +${f.pts}`, 'good');
          break;
        case 'split': sfx.pop(); burst(f.x, 0.3, f.y, 10, '#dff4ff', 1.4, 2); log('The snow slime splits in two!'); break;
        case 'hurt': {
          hurtT = 1;
          shake = Math.max(shake, f.how === 'slam' || f.how === 'wave' ? 0.55 : f.how === 'smash' ? 0.38 : 0.22);
          pop(s.px, s.py, `-${f.dmg}`, 'hurt', 1.1);
          burst(s.px, 0.5, s.py, 10, '#ff5a6a', 1.6, 2, 0.5);
          if (v) { v.lunge = 0; v.ldx = s.px - v.x; v.ldy = s.py - v.y; }
          sfx.thud();
          const n = nm(f.k);
          log(f.how === 'bolt' ? `A frost bolt hits you (-${f.dmg})` : f.how === 'slam' ? `The Ancient Yeti's slam crushes you (-${f.dmg})` : f.how === 'wave' ? `The ice wave hits you (-${f.dmg})` : `The ${n} ${HOW[f.how] || 'hits'} you (-${f.dmg})`, 'bad');
          break;
        }
        case 'miss': pop(s.px, s.py, 'MISS', 'miss'); sfx.whoosh(); log(`The ${nm(f.k)} misses! Your Aurora Cloak shimmers.`); if (v) { v.lunge = 0; v.ldx = s.px - v.x; v.ldy = s.py - v.y; } break;
        case 'gold': pop(f.x, f.y, `+${f.v}`, 'gold', 0.7); burst(f.x, 0.3, f.y, 12, '#ffd25a', 1.2, 3, 0.6); sfx.tone(1568, { dur: 0.09, type: 'triangle', vol: 0.07 }); sfx.tone(2093, { dur: 0.12, type: 'triangle', vol: 0.06, delay: 0.06 }); log(`+${f.v} gold`, 'gold'); break;
        case 'potion': sfx.pop(); burst(f.x, 0.3, f.y, 10, '#ff3a6a', 1, 2.5); log('You found a potion. SPACE drinks it when you\'re hurt.', 'good'); break;
        case 'bombpick': sfx.pop(); burst(f.x, 0.3, f.y, 10, '#ffb03a', 1, 2.5); log('You found a bomb. X to throw it down.', 'good'); break;
        case 'key': sfx.goldChime(); burst(f.x, 0.3, f.y, 12, '#ffd25a', 1, 2.5); log('You found a key! It opens a locked chest.', 'gold'); break;
        case 'upgrade': sfx.goldChime(); pop(s.px, s.py, f.k === 'atk' ? '+1 ATK' : '+1 ARM', 'big'); log(f.k === 'atk' ? 'A sword shard! +1 attack' : 'A shield shard! +1 armour', 'good'); break;
        case 'drink': pop(s.px, s.py, `+${f.heal}`, 'heal'); burst(s.px, 0.4, s.py, 18, '#7ee24a', 1, 2.5, 0.8); sfx.chime(4); log(`You drink a potion (+${f.heal} HP)`, 'good'); break;
        case 'chest': {
          lungeT = 0; lungeX = s.dx; lungeZ = s.dy;
          const cv = chestVis[f.i];
          if (cv) cv.glowT = 0;
          burst(f.x, 0.5, f.y, 20, f.locked ? '#c88aff' : '#ffd25a', 1.4, 3.5, 0.9);
          sfx.chime(1);
          const got = [];
          if (f.gold) got.push(`${f.gold} gold`);
          if (f.potion) got.push('a potion');
          if (f.bomb) got.push('a bomb');
          if (f.up) { got.push(f.up === 'atk' ? 'a sword shard (+1 attack)' : 'a shield shard (+1 armour)'); pop(f.x, f.y, f.up === 'atk' ? '+1 ATK' : '+1 ARM', 'big', 1.3); }
          if (f.gold) pop(f.x, f.y, `+${f.gold}`, 'gold', 0.8);
          log(f.locked ? 'The key turns with a click...' : `The chest holds ${got.join(', ') || 'dust'}.`, 'gold');
          break;
        }
        case 'locked': sfx.buzz(); log('Locked tight. Find this floor\'s key.'); lungeT = 0; lungeX = s.dx * 0.5; lungeZ = s.dy * 0.5; break;
        case 'relic': {
          const r = relicById(f.id);
          gemT = 0; gemAt.set(f.x, 0.5, f.y); gem.material.color.set(RARITY[r.rarity].color).multiplyScalar(3);
          burst(f.x, 0.6, f.y, 34, RARITY[r.rarity].color, 2, 4, 1.1, 2.6);
          sfx.fanfare();
          log(`Relic found: ${r.name}!`, 'relic');
          showCard(f.id);
          break;
        }
        case 'stairs': sfx.whoosh(); sfx.chime(5); log(`You go down to floor ${f.floor}.`); break;
        case 'onstairs': log(f.sealed ? 'The stairs are sealed by ice. Defeat the Ancient Yeti!' : 'Stairs down! SPACE to descend.', f.sealed ? 'boss' : 'gold'); break;
        case 'sealed': sfx.buzz(); log('The Ancient Yeti\'s ice still seals the stairs.', 'boss'); break;
        case 'nobomb': sfx.buzz(); log('No bombs left.'); break;
        case 'bomb': blastT = 0; blast.position.set(f.x, 0.4, f.y); shake = Math.max(shake, 0.45); burst(f.x, 0.3, f.y, 50, '#ffb03a', 4, 3, 0.8); sfx.boom(); log(`BOOM! Everything around you takes ${f.dmg}.`, 'gold'); break;
        case 'spot': { const m = s.mons.find((o) => o.id === f.id); if (m) pop(m.x, m.y, '!', 'spot', 1.2); break; }
        case 'charge': sfx.tick(false); log('A frost mage gathers frost... step out of the glowing line!', 'bad'); break;
        case 'bolt': boltT = 0; boltFrom.set(f.x0, 0.55, f.y0); boltTo.set(f.x1, 0.55, f.y1); sfx.whoosh(); burst(f.x1, 0.5, f.y1, 12, '#9af0ff', 1.4, 2, 0.5); break;
        case 'windup': sfx.tick(false); log('The skeleton yeti raises its club! Step away!', 'bad'); break;
        case 'smash': if (v) { v.lunge = 0; v.ldx = s.px - v.x; v.ldy = s.py - v.y; } burst(f.x, 0.1, f.y, 14, '#bfe8ff', 2, 1.5, 0.5); if (!f.hit) sfx.tone(90, { dur: 0.15, vol: 0.12, slide: 0.6 }); break;
        case 'boss':
          bossCam = 2.2; bossAt.set(f.x, 0, f.y); shake = 0.3; sfx.boom();
          showMsg('THE ANCIENT YETI', 'boss', s.floor >= FLOORS ? 'Its throne room. Fell it to conquer the dungeon!' : 'It seals the stairs. Watch for the glowing tiles!', 2.6);
          log('The Ancient Yeti awakens!', 'boss');
          break;
        case 'tele': sfx.tick(true); log(f.kind === 1 ? 'The Ancient Yeti raises its fists! Get clear!' : 'The Ancient Yeti breathes in... dodge the glowing lines!', 'boss'); break;
        case 'slam': shockT = 0; shock.position.set(f.x, 0.05, f.y); shake = Math.max(shake, 0.4); sfx.boom(); burst(f.x, 0.2, f.y, 30, '#ff8ab0', 3, 2, 0.6); if (v) { v.lunge = 0; v.ldx = 0; v.ldy = 0.01; } break;
        case 'wave':
          sfx.whoosh();
          shake = Math.max(shake, 0.25);
          for (const i of f.zone) burst(i % W, 0.2, Math.floor(i / W), 4, '#9af0ff', 0.8, 2.5, 0.5);
          break;
        case 'bossdown':
          shake = 0.6; sfx.boom(); burst(f.x, 0.8, f.y, 70, '#ff8ab0', 3.5, 4, 1.2); burst(f.x, 0.8, f.y, 40, '#ffd25a', 2.5, 5, 1.2);
          pop(f.x, f.y, `+${f.pts}`, 'big', 1.6);
          if (s.floor < FLOORS) showMsg('THE ANCIENT YETI FALLS!', 'gold', 'The stairs are unsealed.', 2.4);
          log(`The Ancient Yeti falls! +${f.pts}`, 'relic');
          break;
        case 'death': sfx.buzz(); showMsg('YOU FELL', 'bad', `on floor ${s.floor}, to the ${nm(f.k)}`, 9); log(`You fell to the ${nm(f.k)}.`, 'bad'); break;
        case 'win': sfx.fanfare(); showMsg('VICTORY!', 'gold', `The Mystic Dungeon is yours! +${f.bonus} time bonus`, 9); log('The dungeon is yours!', 'relic'); break;
        case 'timeup': showMsg('TIME\'S UP', 'bad', `You made it to floor ${s.floor}`, 9); break;
        default: break;
      }
    }
    renderStats(s);
  }

  // ------------------------------------------------ per frame
  const camT = new THREE.Vector3();
  let heroX = 0, heroZ = 0, heroFX = 0, heroFZ = 0, heroT = 1, heroYaw = 0, deadT = 0;
  let frame = 0, hudS = null, hudTurn = -1, hudGen = -1, lastPhase = '';
  function update(dt, t, s, phase) {
    frame++;
    curS = s;
    if (s !== builtS || s.gen !== builtGen) {
      const fresh = s !== builtS;
      buildFloor(s);
      deadT = 0;
      if (phase === 'play') {
        const th = themeOf(s.floor);
        showMsg(`FLOOR ${s.floor}`, BOSS_FLOORS.includes(s.floor) ? 'boss' : '', BOSS_FLOORS.includes(s.floor) ? (s.floor >= FLOORS ? 'The Ancient Throne' : 'The Yeti\'s Lair') : th.name, 1.8);
      }
      if (fresh) renderStats(s, false);
    }
    // once per turn: fog, telegraphs, the map, the HUD
    if (s !== hudS || s.turn !== hudTurn || s.gen !== hudGen || phase !== lastPhase) {
      hudS = s; hudTurn = s.turn; hudGen = s.gen; lastPhase = phase;
      computeFog(s);
      let n = 0;
      for (let k = 0; k < s.warn.length && n < WARN; k += 3) {
        _m.makeTranslation(s.warn[k], 0.015, s.warn[k + 1]);
        warnMesh.setMatrixAt(n, _m);
        warnMesh.setColorAt(n, WARN_COL[s.warn[k + 2]] || WARN_COL[1]);
        n++;
      }
      warnMesh.count = n;
      warnMesh.instanceMatrix.needsUpdate = true;
      if (warnMesh.instanceColor) warnMesh.instanceColor.needsUpdate = true;
      drawMap(s);
      if (phase === 'result') { hud.msg.classList.remove('on'); hud.sub.classList.remove('on'); msgT = 0; hud.card.classList.add('hidden'); cardT = 0; }
      renderStats(s);
      renderBoss(s);
      renderHint(s, phase);
    }
    if (fogDirty) {
      const k = Math.min(1, dt * 9);
      let moving = false;
      for (let i = 0; i < N; i++) {
        const d = fogTgt[i] - fogCur[i];
        if (d > 0.004 || d < -0.004) { fogCur[i] += d * k; moving = true; } else fogCur[i] = fogTgt[i];
      }
      paintFog();
      fogDirty = moving;
    }
    warnMat.opacity = 0.45 + Math.sin(t * 10) * 0.25;
    crystMat.color.setScalar(0.85 + Math.sin(t * 1.3) * 0.15);
    // braziers flicker
    for (let k = 0; k < L.flame.n; k++) {
      const ph = flameAt[k * 4 + 3], fl = 0.85 + Math.sin(t * 13 + ph) * 0.12 + Math.sin(t * 29 + ph * 2) * 0.08;
      _m.compose(_p.set(flameAt[k * 4], flameAt[k * 4 + 1], flameAt[k * 4 + 2]), _q.setFromEuler(_e.set(0, t * 2 + ph, Math.sin(t * 7 + ph) * 0.08)), _s.set(1, fl, 1));
      flameMesh.setMatrixAt(k, _m);
    }
    flameMesh.instanceMatrix.needsUpdate = true;
    // the stairs glow (or sit sealed under the yeti's ice)
    if (stairs.visible) {
      const seen = s.seen[s.sy * W + s.sx] === 1;
      ring.visible = beam.visible = seen && !s.sealed;
      seal.visible = seen && s.sealed;
      stairs.children[0].visible = seen;
      ringMat.color.copy(RING).multiplyScalar(1.6 + Math.sin(t * 3) * 0.6);
      beamMat.opacity = 0.08 + Math.sin(t * 2.2) * 0.03;
    }

    // Lofi
    if (s.px !== heroX || s.py !== heroZ) { heroFX = hero.position.x; heroFZ = hero.position.z; heroX = s.px; heroZ = s.py; heroT = 0; }
    heroT = Math.min(1, heroT + dt / 0.13);
    const hk = ease(heroT);
    lungeT += dt;
    const lk = lungeT < 0.2 ? Math.sin((lungeT / 0.2) * Math.PI) * 0.22 : 0;
    hero.position.set(heroFX + (heroX - heroFX) * hk + lungeX * lk, 0, heroFZ + (heroZ - heroFZ) * hk + lungeZ * lk);
    body.position.y = Math.sin(heroT * Math.PI) * 0.12;
    if (s.dx || s.dy) heroYaw += wrap(Math.atan2(s.dx, s.dy) - heroYaw) * Math.min(1, dt * 16);
    hero.rotation.y = heroYaw;
    if (s.dead) { deadT = Math.min(1, deadT + dt * 2.2); body.rotation.x = -deadT * 1.45; body.position.y = -deadT * 0.05; }
    else if (s.won && phase !== 'intro') { body.position.y = Math.abs(Math.sin(t * 7)) * 0.18; body.rotation.x = 0; }
    else body.rotation.x = 0;
    // the sword: wind back, slash through, settle
    swingT += dt;
    if (swingT < 0.3) {
      const k = swingT / 0.3, a = k < 0.3 ? -1.5 * (k / 0.3) : k < 0.6 ? -1.5 + 3.1 * ((k - 0.3) / 0.3) : 1.6 * (1 - (k - 0.6) / 0.4);
      swordPivot.rotation.x = REST + a;
    } else swordPivot.rotation.x = REST + Math.sin(t * 2) * 0.04;
    arcT += dt;
    arc.visible = arcT > 0.08 && arcT < 0.24;
    if (arc.visible) {
      arc.position.set(hero.position.x, 0.38, hero.position.z);
      arc.rotation.y = heroYaw;
      arc.material.opacity = 1 - (arcT - 0.08) / 0.16;
    }
    hurtT = Math.max(0, hurtT - dt * 3);
    for (const m of lofiMats) m.emissive.setRGB(hurtT * 0.9, hurtT * 0.1, hurtT * 0.15);
    aura.position.set(hero.position.x, 0.012, hero.position.z);
    nShadow = 0;
    shadowAt(hero.position.x, hero.position.z, 0.75);

    // monsters
    for (const m of s.mons) {
      const v = monById.get(m.id) || addMon(m);
      v.seen = frame;
      v.m = m;
      if (m.x !== v.x || m.y !== v.y) { v.fx = v.g.position.x; v.fy = v.g.position.z; v.x = m.x; v.y = m.y; v.t = 0; }
    }
    for (let i = monVis.length - 1; i >= 0; i--) {
      const v = monVis[i], kd = KIND[v.k];
      if (v.seen !== frame && v.dying < 0) v.dying = 0;
      if (v.dying >= 0) {
        v.dying += dt;
        const k = Math.min(1, v.dying / 0.35);
        v.inner.scale.setScalar(v.sc * (1 - k) + 0.001);
        v.inner.rotation.y += dt * 14;
        v.mat.emissive.setRGB(1, 1, 1);
        if (v.dying > 0.35) dropMon(i);
        continue;
      }
      const m = v.m, vis = s.vis[m.y * W + m.x] === 1;
      v.g.visible = vis;
      if (!vis) continue;
      v.t = Math.min(1, v.t + dt / 0.14);
      const k = ease(v.t);
      v.lunge += dt;
      const lg = v.lunge < 0.22 ? Math.sin((v.lunge / 0.22) * Math.PI) * 0.3 : 0;
      const ll = Math.sqrt(v.ldx * v.ldx + v.ldy * v.ldy) || 1;
      let y = kd.y + Math.sin(v.t * Math.PI) * (v.k === 'slime' ? 0.16 : 0.06);
      const w = t * 5 + v.ph;
      if (v.k === 'slime') { v.inner.scale.set(v.sc * (1 - Math.sin(w) * 0.05), v.sc * (1 + Math.sin(w) * 0.09), v.sc * (1 - Math.sin(w) * 0.05)); }
      else if (v.k === 'bat') { y += Math.sin(w * 0.6) * 0.06; v.inner.scale.set(v.sc * (1 + Math.sin(t * 17 + v.ph) * 0.28), v.sc, v.sc); }
      else if (v.k === 'mage') { y += 0.03 + Math.sin(w * 0.5) * 0.03; }
      else if (v.k === 'boss') { const b = m.tele ? 0.9 : 1 + Math.sin(w * 0.4) * 0.025; v.inner.scale.set(v.sc * (m.tele ? 1.06 : 1), v.sc * b, v.sc * (m.tele ? 1.06 : 1)); }
      v.inner.rotation.x += ((v.k === 'skeleton' && m.wind ? -0.4 : v.k === 'boss' && m.tele ? -0.2 : 0) - v.inner.rotation.x) * Math.min(1, dt * 12);
      const jit = (v.k === 'boss' && m.tele) || (v.k === 'mage' && m.aim >= 0) ? Math.sin(t * 60) * 0.025 : 0;
      v.g.position.set(v.fx + (v.x - v.fx) * k + (v.ldx / ll) * lg + jit, y, v.fy + (v.y - v.fy) * k + (v.ldy / ll) * lg);
      const dx = s.px - m.x, dy = s.py - m.y;
      if (dx || dy) v.yaw += wrap(Math.atan2(dx, dy) - v.yaw) * Math.min(1, dt * 10);
      v.g.rotation.y = v.yaw;
      v.flash = Math.max(0, v.flash - dt * 6);
      const glowUp = v.k === 'mage' && m.aim >= 0 ? 0.25 + Math.sin(t * 20) * 0.2 : 0;
      v.mat.emissive.setRGB(v.flash + glowUp * 0.3, v.flash + glowUp, v.flash + glowUp);
      shadowAt(v.g.position.x, v.g.position.z, v.k === 'boss' ? 1.5 : v.k === 'bat' ? 0.45 : 0.7 * (m.small ? 0.7 : 1));
    }
    // loot
    for (const it of s.items) { const v = itemById.get(it.id) || addItem(it); v.seen = frame; }
    for (let i = itemVis.length - 1; i >= 0; i--) {
      const v = itemVis[i];
      if (v.seen !== frame && v.gone < 0) v.gone = 0;
      if (v.gone >= 0) {
        v.gone += dt;
        const k = Math.min(1, v.gone / 0.3);
        v.g.position.y = 0.04 + k * 0.7;
        v.g.scale.setScalar(1.3 * (1 - k) + 0.001);
        if (v.gone > 0.3) { scene.remove(v.g); itemById.delete(v.id); itemVis.splice(i, 1); }
        continue;
      }
      const seen = s.seen[v.it.y * W + v.it.x] === 1;
      v.g.visible = seen;
      if (!seen) continue;
      v.g.rotation.y = t * 1.4 + v.ph;
      v.g.position.y = 0.06 + Math.sin(t * 2.5 + v.ph) * 0.04;
      shadowAt(v.it.x, v.it.y, 0.4);
    }
    for (const cv of chestVis) {
      cv.g.visible = s.seen[cv.c.y * W + cv.c.x] === 1;
      cv.a += ((cv.c.open ? -1.9 : 0) - cv.a) * Math.min(1, dt * 8);
      cv.lid.rotation.x = cv.a;
      if (cv.glowT >= 0) cv.glowT += dt;
      cv.inner.visible = cv.c.open && cv.glowT < 2.5;
      if (cv.inner.visible) cv.inner.scale.set(1, 1, 1).multiplyScalar(Math.max(0.01, 1 - Math.max(0, cv.glowT - 1.5)));
      if (cv.g.visible) shadowAt(cv.c.x, cv.c.y, 0.9);
    }
    shadows.count = nShadow;
    shadows.instanceMatrix.needsUpdate = true;

    // effects
    blastT += dt;
    blast.visible = blastT < 0.4;
    if (blast.visible) { blast.scale.setScalar(0.3 + (blastT / 0.4) * 2.3); blast.material.opacity = 1 - blastT / 0.4; }
    shockT += dt;
    shock.visible = shockT < 0.45;
    if (shock.visible) { shock.scale.setScalar(0.4 + (shockT / 0.45) * 1.8); shock.material.opacity = 1 - shockT / 0.45; }
    boltT += dt;
    bolt.visible = boltT < 0.16;
    if (bolt.visible) { bolt.position.lerpVectors(boltFrom, boltTo, boltT / 0.16); bolt.rotation.y = t * 20; }
    gemT += dt;
    gem.visible = gemT < 1.4;
    if (gem.visible) { gem.position.set(gemAt.x, gemAt.y + Math.min(1, gemT / 0.6) * 0.9, gemAt.z); gem.rotation.y = t * 6; gem.scale.setScalar(1 + Math.sin(t * 12) * 0.1); }
    for (let i = 0; i < PN; i++) {
      if (pLife[i] <= 0) continue;
      pLife[i] -= dt;
      const j = i * 3;
      pVel[j + 1] -= 7 * dt;
      pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
      if (pPos[j + 1] < 0.03) { pPos[j + 1] = 0.03; pVel[j + 1] *= -0.35; pVel[j] *= 0.6; pVel[j + 2] *= 0.6; }
      const f = pLife[i] > 0 ? pLife[i] / pMax[i] : 0;
      pCol[j] = pBase[j] * f; pCol[j + 1] = pBase[j + 1] * f; pCol[j + 2] = pBase[j + 2] * f;
      if (pLife[i] <= 0) pPos[j + 1] = -99;
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;
    for (let i = 0; i < MOTES; i++) {
      const j = i * 4, yy = (mSeed[j + 1] + t * mSeed[j + 3]) % 3;
      mPos[i * 3] = camT.x + mSeed[j] + Math.sin(t * 0.4 + i) * 0.3;
      mPos[i * 3 + 1] = yy;
      mPos[i * 3 + 2] = camT.z + mSeed[j + 2];
    }
    mGeo.attributes.position.needsUpdate = true;

    // the camera: angled down from the south, following Lofi (or the boss, for its entrance)
    const aspect = innerWidth / innerHeight;
    const zoom = aspect < 1.25 ? Math.min(1.8, (1.25 / aspect) ** 0.75) : 1;
    bossCam = Math.max(0, bossCam - dt);
    const tx = bossCam > 0.4 ? bossAt.x : hero.position.x, tz = bossCam > 0.4 ? bossAt.z : hero.position.z;
    const ck = 1 - Math.exp(-dt * (bossCam > 0 ? 3 : 6));
    camT.x += (tx - camT.x) * ck;
    camT.z += (tz - camT.z) * ck;
    const dist = (bossCam > 0.4 ? 0.7 : phase === 'intro' ? 1.15 : 1) * zoom;
    shake = Math.max(0, shake - dt);
    const sh = shake * 0.22;
    camera.position.set(camT.x + (Math.random() - 0.5) * sh, 6.3 * dist + (Math.random() - 0.5) * sh, camT.z + 4.3 * dist);
    torch.position.set(hero.position.x, 1.7, hero.position.z + 0.3);
    camera.lookAt(camT.x, 0.25, camT.z);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // floating numbers and HP bars
    for (const p of pops) {
      if (p.age > 1) continue;
      p.age += dt;
      if (p.age > 1 || !toScreen(p.x, p.y + p.age * 0.7, p.z)) { p.e.style.display = 'none'; p.age = 9; continue; }
      p.e.style.transform = `translate(${((_v.x + 1) / 2) * innerWidth}px, ${((1 - _v.y) / 2) * innerHeight}px) translate(-50%, -50%) scale(${p.age < 0.12 ? 0.6 + p.age * 4 : 1})`;
      p.e.style.opacity = p.age > 0.7 ? (1 - p.age) / 0.3 : 1;
    }
    let nb = 0;
    for (const v of monVis) {
      if (nb >= bars.length) break;
      if (v.dying >= 0 || v.k === 'boss' || !v.g.visible || v.m.hp >= v.m.max) continue;
      if (!toScreen(v.g.position.x, v.g.position.y + (v.k === 'bat' ? 0.4 : v.k === 'slime' ? 0.6 : 1.0), v.g.position.z)) continue;
      const b = bars[nb++];
      b.e.style.display = 'block';
      b.e.style.transform = `translate(${((_v.x + 1) / 2) * innerWidth - 18}px, ${((1 - _v.y) / 2) * innerHeight}px)`;
      b.i.style.width = `${(Math.max(0, v.m.hp) / v.m.max) * 100}%`;
    }
    for (let i = nb; i < bars.length; i++) if (bars[i].e.style.display !== 'none') bars[i].e.style.display = 'none';

    // HUD timers
    if (msgT > 0 && (msgT -= dt) <= 0 && phase !== 'intro') { hud.msg.classList.remove('on'); hud.sub.classList.remove('on'); }
    if (cardT > 0 && (cardT -= dt) <= 0) { hud.card.classList.add('out'); setTimeout(() => { if (cardT <= 0) hud.card.classList.add('hidden'); }, 260); }
  }

  return {
    scene, camera,
    intro() {
      showMsg('MYSTIC DUNGEON', 'title', 'Ten floors deep. Loot, fight, face the Ancient Yeti.', 1e9);
      last.hint = null;
    },
    start(s) {
      hud.log.innerHTML = '';
      hud.card.classList.add('hidden');
      cardT = 0;
      hud.msg.className = 'md-msg';
      hud.sub.className = 'md-sub';
      msgT = 0;
      for (const k of Object.keys(last)) delete last[k];
      renderStats(s, false);
      log('Find the stairs down. Bump into monsters to fight.');
      sfx.chime(0);
    },
    event,
    summary(s) {
      const fate = s.won ? 'conquered the Mystic Dungeon!' : s.dead ? `fell to the ${nm(s.cause)}` : 'ran out of time';
      const rel = s.relics.map((g) => { const r = relicById(g.id); return `<b style="color:${RARITY[r.rarity].color}">${r.name}</b>`; });
      return `<p class="rr-line">Floor <b>${s.floor}</b>/${FLOORS} · ${s.kills} kill${s.kills === 1 ? '' : 's'} · ${s.gold} gold · ${fate}</p>`
        + `<p class="rr-line">${rel.length ? `Relics: ${rel.join(', ')}` : 'No relics this time. Look for keys and locked chests!'}</p>`;
    },
    togglePanel: () => togglePanel(),
    closePanel: () => { if (hud.panel.classList.contains('hidden')) return false; togglePanel(false); return true; },
    update,
    dispose() {
      disposed = true;
      clearFloor();
      el.innerHTML = '';
      style.remove();
      scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
      if (lofi) lofi.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
    },
  };
}
