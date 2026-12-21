// SUI Surfers, the ride: a board run down a snowy railway at dusk, three
// tracks of sleepers and steel streaming toward the camera between fences,
// lamp posts, pines and little stations, an aurora overhead and snow
// falling. Voxel trains stand on the tracks (maroon, green and Sui-blue
// carriages with warm windows and snow on the roofs) and steam engines roll
// in head-on with their lamps lit and smoke pouring from the stack. Lofi
// rides a board built from blocks: he leans into his lane changes, crouches
// to duck, spins off the kickers, runs the train roofs and boardslides the
// rails. The rules are in rules.js; this draws them, between fixed steps so
// the run is smooth at any frame rate, and runs the HUD. Everything that
// moves comes from fixed pools (InstancedMesh and point buffers), so nothing
// grows while you ride.
import game, { LANE, D_END, V0, V1, BLOCK_H, BLOCK_D, LOG_H, LOG_D, ARCH_Y, ARCH_D, WALL_H, MAGNET_T, GOLD_T, AIR_MAX, TRAIN_H, CAR_L } from './rules.js';
import { snowTexture, dotTexture, wedgeGeometry, dropGeometry, makeSky, makeVillage, ICON } from './art.js';

export { game };

const STANCE = Math.PI - 0.8; // Lofi rides sideways on the board, chest to the right
const TAU = Math.PI * 2;

const CSS = `
#ride .ss-stats { position: absolute; left: 16px; top: 16px; display: flex; flex-direction: column; gap: 8px; min-width: 156px; padding: 10px 12px 12px; background: rgba(11, 16, 34, 0.8); border: 2px solid #0b1022; border-radius: 16px; box-shadow: 0 0 0 2px #2f8fe8, 0 8px 18px rgba(0, 0, 0, 0.35); pointer-events: none; }
#ride .ss-drops { display: flex; align-items: center; gap: 8px; }
#ride .ss-drops svg { width: 26px; height: 34px; flex: none; filter: drop-shadow(0 0 6px rgba(61, 139, 255, 0.85)); }
#ride .ss-drops b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 32px; line-height: 1; color: #fff; -webkit-text-stroke: 5px #0b1022; paint-order: stroke fill; font-variant-numeric: tabular-nums; }
#ride .ss-x2 { font-family: 'Lilita One', sans-serif; font-size: 15px; line-height: 1.3; color: #0b1022; background: #ffd25a; border: 2px solid #0b1022; border-radius: 99px; padding: 0 7px; animation: rpPulse 0.6s infinite; }
#ride .ss-x2.hidden, #ride .ss-pw.hidden { display: none; }
#ride .ss-hearts { display: flex; gap: 4px; }
#ride .ss-hearts svg { width: 26px; height: 24px; fill: #ff4a6a; transition: transform 0.2s, fill 0.2s; }
#ride .ss-hearts svg.off { fill: #2a3352; transform: scale(0.8); }
#ride .ss-hearts.hurt { animation: ssShake 0.45s; }
#ride .ss-pw { display: grid; grid-template-columns: 22px 1fr; align-items: center; gap: 7px; }
#ride .ss-pw svg { width: 22px; height: 22px; }
#ride .ss-pw .bar { height: 10px; border-radius: 99px; background: #0b1022; overflow: hidden; border: 2px solid #0b1022; }
#ride .ss-pw .bar i { display: block; height: 100%; background: linear-gradient(90deg, #ff4a6a, #ffb0bc); border-radius: 99px; transform-origin: left center; }
#ride .ss-pw.gold .bar i { background: linear-gradient(90deg, #ffd25a, #fff2b8); }
#ride .ss-prog { position: absolute; left: 50%; top: 76px; transform: translateX(-50%); width: min(440px, calc(100% - 430px)); display: grid; grid-template-columns: 1fr 28px; align-items: center; gap: 6px 8px; padding: 8px 12px 6px; background: rgba(11, 16, 34, 0.72); border: 2px solid #0b1022; border-radius: 14px; box-shadow: 0 0 0 2px #2a5a98; pointer-events: none; }
#ride .ss-prog .track { position: relative; height: 12px; border-radius: 99px; background: #0b1022; border: 2px solid #0b1022; }
#ride .ss-prog .track i { position: absolute; inset: 0 auto 0 0; border-radius: 99px; background: linear-gradient(90deg, #2f8fe8, #7fe8ff); }
#ride .ss-prog .track em { position: absolute; top: 50%; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; background: radial-gradient(circle at 50% 58%, #86c0e6 0 42%, #eef0f4 44%); border: 2px solid #0b1022; box-shadow: 0 0 10px rgba(127, 232, 255, 0.8); }
#ride .ss-prog .goal svg { width: 26px; height: 26px; display: block; }
#ride .ss-prog small { grid-column: 1 / -1; font-weight: 800; font-size: 12px; color: #a9b8d8; text-align: center; }
#ride .ss-prog small b { color: #fff; font-variant-numeric: tabular-nums; }
#ride .ss-pops { position: absolute; left: 50%; top: 26%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 2px; pointer-events: none; }
#ride .ss-pop { font-family: 'Lilita One', sans-serif; font-size: 34px; color: #fff; -webkit-text-stroke: 6px #0b1022; paint-order: stroke fill; text-shadow: 4px 4px 0 #0b1022; white-space: nowrap; animation: ssPop 1.3s ease-out forwards; }
#ride .ss-pop.gold { color: #ffd25a; } #ride .ss-pop.cyan { color: #7fe8ff; } #ride .ss-pop.bad { color: #ff7a8a; } #ride .ss-pop.pink { color: #ff9ae0; }
#ride .ss-pop.big { font-size: 44px; }
@keyframes ssPop { 0% { transform: scale(0.4) rotate(-6deg); opacity: 0; } 12% { transform: scale(1.15) rotate(2deg); opacity: 1; } 22% { transform: scale(1) rotate(0); } 75% { transform: translateY(-10px); opacity: 1; } 100% { transform: translateY(-34px); opacity: 0; } }
#ride .ss-center { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); display: grid; place-items: center; gap: 4px; pointer-events: none; text-align: center; }
#ride .ss-big { font-family: 'Lilita One', sans-serif; font-size: clamp(56px, 11vw, 120px); line-height: 1; color: #7fe8ff; -webkit-text-stroke: 10px #0b1022; paint-order: stroke fill; text-shadow: 6px 6px 0 #0b1022; white-space: nowrap; opacity: 0; }
#ride .ss-big.on { opacity: 1; animation: ssBig 0.45s cubic-bezier(0.2, 1.6, 0.4, 1); }
#ride .ss-big.go { color: #ffd25a; } #ride .ss-big.bad { color: #ff7a8a; } #ride .ss-big.title { font-size: clamp(46px, 9vw, 96px); }
#ride .ss-tag { font-weight: 800; font-size: 18px; color: #dff4ff; padding: 5px 14px; background: rgba(11, 16, 34, 0.72); border-radius: 99px; opacity: 0; }
#ride .ss-tag.on { opacity: 1; animation: rpIn 0.4s; }
@keyframes ssBig { from { transform: scale(0.3) rotate(-8deg); opacity: 0; } }
@keyframes ssShake { 20% { transform: translateX(-5px); } 40% { transform: translateX(5px); } 60% { transform: translateX(-3px); } 80% { transform: translateX(3px); } }
#ride .ss-vig { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.4s; }
#ride .ss-vig.red { box-shadow: inset 0 0 140px 40px rgba(255, 40, 80, 0.6); }
#ride .ss-vig.gold { box-shadow: inset 0 0 110px 16px rgba(255, 205, 80, 0.4); }
#ride .ss-vig.on { opacity: 1; }
#ride .ss-vig.flash { opacity: 1; transition: none; }
#ride .ss-hint { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); padding: 7px 16px; font-weight: 800; font-size: 15px; color: #fff; background: rgba(11, 16, 34, 0.75); border-radius: 99px; white-space: nowrap; pointer-events: none; }
#ride .ss-hint:empty { display: none; }
#ride .ss-hint kbd { font-family: var(--pix); font-size: 10px; padding: 1px 5px; background: #fff; color: #1b2336; border-radius: 3px; margin: 0 2px; }
#ride .ss-hint .touch { display: none; }
@media (hover: none) and (pointer: coarse) { #ride .ss-hint .keys { display: none; } #ride .ss-hint .touch { display: inline; } }
@media (max-width: 900px) { #ride .ss-prog { top: 74px; left: auto; right: 16px; transform: none; width: min(300px, calc(100% - 220px)); } }
@media (max-width: 640px) {
  #ride .ss-stats { top: 12px; left: 12px; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 6px 10px; min-width: 0; max-width: calc(100% - 150px); padding: 6px 10px; }
  #ride .ss-drops svg { width: 20px; height: 26px; } #ride .ss-drops b { font-size: 24px; }
  #ride .ss-hearts svg { width: 20px; height: 19px; }
  #ride .ss-pw { width: 100%; }
  #ride .ss-prog { top: auto; bottom: 64px; left: 12px; right: 12px; width: auto; padding: 6px 10px 4px; }
  #ride .ss-hint { bottom: 118px; font-size: 13px; }
  #ride .ss-pop { font-size: 26px; } #ride .ss-pop.big { font-size: 32px; }
}
`;

const SAY_GO = ['GO!', 'SHRED!', 'GO GO GO!'];

export function mount(ctx, { el, sfx }) {
  const { THREE } = ctx;
  const geos = [], mats = [], texs = [];
  const track = (x) => { (x.isMaterial ? mats : x.isTexture ? texs : geos).push(x); return x; };
  let disposed = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.5, 300); // near 0.5: precise depth out to the far trains
  const sky = makeSky(THREE, track);
  scene.add(sky.group);
  scene.fog = new THREE.Fog(sky.fog, 45, 185);
  scene.background = sky.fog.clone();

  // ------------------------------------------------ light: one sky, one moon-sun, no shadow maps
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x3a2a6a, 1.15));
  const sun = new THREE.DirectionalLight(0xeaf4ff, 1.6);
  sun.position.set(-7, 14, 5);
  scene.add(sun);

  const flat = (color, o = {}) => track(new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...o }));
  // glow: colours past 1.0 so the bloom pass picks them up
  const glow = (hex, k = 2.2, o = {}) => track(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), ...o }));
  const BOX = track(new THREE.BoxGeometry(1, 1, 1));
  const OCTA = track(new THREE.OctahedronGeometry(1, 0));
  const WEDGE = track(wedgeGeometry(THREE));
  const DROP = track(dropGeometry(THREE));
  const dotTex = track(dotTexture(THREE));

  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
  const put = (mesh, i, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    if (rx || ry || rz) _q.setFromEuler(_e.set(rx, ry, rz));
    else _q.set(0, 0, 0, 1);
    mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
  };

  // ------------------------------------------------ the track: groomed snow, neon edges, lane dashes
  const snowTex = track(snowTexture(THREE));
  snowTex.repeat.set(14, 105); // tiles of 2.86 x 4 m
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(40, 420).rotateX(-Math.PI / 2)), flat(0xffffff, { map: snowTex, roughness: 0.9, flatShading: false }));
  floor.position.z = -190;
  scene.add(floor);
  // three tracks: a bed of ballast, steel rails (static, they run to the horizon)
  // and sleepers that stream past
  const bedMat = flat(0x6a6470, { roughness: 1 }), railMat = flat(0xc8d0e0, { metalness: 0.75, roughness: 0.28, emissive: 0x1a3050, emissiveIntensity: 0.35 });
  const beds = new THREE.InstancedMesh(BOX, bedMat, 3), rails = new THREE.InstancedMesh(BOX, railMat, 6);
  for (let l = 0; l < 3; l++) {
    const x = (l - 1) * LANE;
    put(beds, l, x, 0.02, -190, 2.05, 0.04, 420);
    put(rails, l * 2, x - 0.72, 0.1, -190, 0.1, 0.1, 420);
    put(rails, l * 2 + 1, x + 0.72, 0.1, -190, 0.1, 0.1, 420);
  }
  scene.add(beds, rails);
  const dashG = new THREE.Group();
  const SLEEPERS = 165, SL_DZ = 1.2; // out past the fog (185 m), so the far end never blinks as they wrap
  const sleepers = new THREE.InstancedMesh(BOX, flat(0x5a3a22, { roughness: 1 }), SLEEPERS * 3);
  for (let k = 0; k < SLEEPERS; k++) for (let l = 0; l < 3; l++) put(sleepers, k * 3 + l, (l - 1) * LANE, 0.055, 12 - k * SL_DZ, 1.95, 0.07, 0.26);
  sleepers.frustumCulled = false;
  dashG.add(sleepers);
  scene.add(dashG);

  // ------------------------------------------------ the railway side: six 40 m chunks that leapfrog ahead
  // snowbanks, a wooden fence, lamp posts and telegraph poles, pines, now and then a
  // little station with lit windows, and snowy hills closing off the view
  const CH_N = 6, CH_L = 40, CH_CAP = 520, LIT_CAP = 60;
  const voxMat = flat(0xffffff, { roughness: 0.7 }), litMat = glow(0xffffff, 2.3);
  const openAt = (d) => Math.min(1, Math.max(0, (d - (D_END - 50)) / 45)); // it opens out round the village
  const chunks = [];
  function fill(c) {
    const { vox, cry } = c;
    let n = 0, m = 0;
    const V = (x, y, z, sx, sy, sz, col, ry = 0) => { if (n < CH_CAP) { put(vox, n, x, y, z, sx, sy, sz, 0, ry, 0); vox.setColorAt(n++, _c.set(col)); } };
    const L = (x, y, z, sx, sy, sz, col) => { if (m < LIT_CAP) { put(cry, m, x, y, z, sx, sy, sz); cry.setColorAt(m++, _c.set(col)); } };
    for (let si = 0; si < 2; si++) {
      const side = si ? 1 : -1;
      for (let k = 0; k < 20; k++) {
        const zl = -(k * 2 + 1), o = openAt(c.start + k * 2 + 1);
        V(side * (3.9 + Math.random() * 0.15), 0.14, zl, 0.9, 0.22 + Math.random() * 0.22, 2.05, Math.random() < 0.5 ? 0xf4f8ff : 0xe6eefa); // the bank along the track
        if (o < 0.5) { // the fence: a post and two rails
          V(side * 4.7, 0.55, zl - 1, 0.14, 1.1, 0.14, 0x7a5232);
          V(side * 4.7, 0.75, zl, 0.07, 0.12, 2.0, 0x9a6a3e);
          V(side * 4.7, 0.4, zl, 0.07, 0.12, 2.0, 0x9a6a3e);
          V(side * 4.7, 1.13, zl - 1, 0.2, 0.08, 0.2, 0xf4f8ff);
        }
        if (k % 6 === 3 && o < 0.5) { // a lamp post with a warm lamp
          V(side * 5.3, 1.6, zl, 0.16, 3.2, 0.16, 0x2a2f3a);
          V(side * 5.0, 3.18, zl, 0.75, 0.1, 0.12, 0x2a2f3a);
          L(side * 4.7, 3.0, zl, 0.34, 0.34, 0.34, 0xffc46a);
        }
        if (k % 10 === 7 && o < 0.5) { // a telegraph pole
          V(side * 6.2, 2.5, zl, 0.22, 5.0, 0.22, 0x6a4a2a);
          V(side * 6.2, 4.6, zl, 1.6, 0.14, 0.14, 0x6a4a2a);
        }
        if (Math.random() < 0.45) { // pines behind the fence
          const x = side * (7 + Math.random() * 9 + o * 6), y0 = 0, sc = 0.8 + Math.random() * 0.7;
          V(x, y0 + 0.5 * sc, zl, 0.35 * sc, 1.0 * sc, 0.35 * sc, 0x6a4422);
          for (let j = 0; j < 3; j++) {
            const w = (2.1 - j * 0.6) * sc, y = y0 + (1.25 + j * 0.8) * sc;
            V(x, y, zl, w, 0.85 * sc, w, j % 2 ? 0x2a8a5a : 0x1f6b4a, j * 0.4);
            V(x, y + 0.45 * sc, zl, w * 0.78, 0.14 * sc, w * 0.78, 0xf4f8ff, j * 0.4);
          }
        }
      }
      if (Math.random() < 0.35 && openAt(c.start + 20) < 0.3) { // a little station
        const x = side * (9 + Math.random() * 3), z = -(8 + Math.random() * 24), w = 5 + Math.random() * 2;
        V(x, 1.4, z, 3.2, 2.8, w, [0xa8703a, 0x8a3a3a, 0x4a6a8a][Math.floor(Math.random() * 3)]);
        V(x, 3.05, z, 3.8, 0.5, w + 0.6, 0xf4f8ff);
        V(x, 3.5, z, 2.6, 0.4, w + 0.4, 0xf4f8ff);
        V(x + side * 1.2, 4.2, z + 1, 0.5, 1.4, 0.5, 0x6a4422);
        for (let j = 0; j < 3; j++) L(x - side * 1.62, 1.5, z - w / 2 + 1 + j * ((w - 2) / 2), 0.06, 0.8, 0.8, j % 2 ? 0xffb050 : 0xffc46a);
        V(x - side * 2.4, 0.2, z, 1.6, 0.4, w + 2, 0xd8dce6); // the platform
      }
      for (let k = 0; k < 4; k++) { // snowy hills closing the view
        const h = 3 + Math.random() * 6;
        V(side * (22 + Math.random() * 14), h / 2, -(k * 10 + Math.random() * 10), 10 + Math.random() * 8, h, 12, Math.random() < 0.5 ? 0xe8eef8 : 0xdbe4f2);
      }
    }
    vox.count = n;
    cry.count = m;
    vox.instanceMatrix.needsUpdate = true;
    cry.instanceMatrix.needsUpdate = true;
    if (vox.instanceColor) vox.instanceColor.needsUpdate = true;
    if (cry.instanceColor) cry.instanceColor.needsUpdate = true;
    vox.computeBoundingSphere();
    cry.computeBoundingSphere();
  }
  for (let i = 0; i < CH_N; i++) {
    const g = new THREE.Group();
    const vox = new THREE.InstancedMesh(BOX, voxMat, CH_CAP), cry = new THREE.InstancedMesh(BOX, litMat, LIT_CAP);
    for (let k = 0; k < CH_CAP; k++) vox.setColorAt(k, _c.set(0xffffff));
    for (let k = 0; k < LIT_CAP; k++) cry.setColorAt(k, _c.set(0xffffff));
    g.add(vox, cry);
    scene.add(g);
    const c = { g, vox, cry, start: 0 };
    chunks.push(c);
  }
  const resetCanyon = () => { chunks.forEach((c, i) => { c.start = -20 + i * CH_L; fill(c); }); };
  resetCanyon();

  // ------------------------------------------------ obstacle and pickup pools: one draw call each
  const pool = (geo, mat, cap, colors = false) => {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    if (colors) for (let i = 0; i < cap; i++) m.setColorAt(i, _c.set(0xffffff));
    m.count = 0;
    m.visible = false;
    m.userData.n = 0;
    scene.add(m);
    return m;
  };
  const dropMat = flat(0x5fb0ff, { roughness: 0.3, emissive: 0x3d8bff, emissiveIntensity: 3.4 });
  const P = {
    wall: pool(BOX, flat(0xa9b4ff, { roughness: 0.2, emissive: 0x3a2a9a, emissiveIntensity: 0.5 }), 16),
    snow: pool(BOX, flat(0xf4f8ff, { roughness: 0.9 }), 220),
    gcry: pool(OCTA, glow(0xffffff, 2.4), 48, true),
    gbox: pool(BOX, glow(0xffffff, 2.2), 1100, true),
    vox: pool(BOX, flat(0xffffff, { roughness: 0.6 }), 2800, true),
    wood: pool(WEDGE, flat(0xb07a44, { roughness: 0.9 }), 8),
    log: pool(BOX, flat(0x7a4a26, { roughness: 0.95 }), 8),
    logEnd: pool(BOX, flat(0xd8a868), 16),
    tuft: pool(BOX, flat(0x1f6b4a), 24),
    gap: pool(BOX, track(new THREE.MeshBasicMaterial({ color: 0x040a1c })), 4),
    ramp: pool(WEDGE, flat(0xd8ecff, { roughness: 0.5, emissive: 0x2050a0, emissiveIntensity: 0.25 }), 12),
    steel: pool(BOX, flat(0xc8d8f0, { metalness: 0.7, roughness: 0.3, emissive: 0x2a4a80, emissiveIntensity: 0.4 }), 90),
    drop: pool(DROP, dropMat, 140),
  };
  const PL = Object.values(P);
  const CYAN = new THREE.Color(0x5fe8ff), PINK = new THREE.Color(0xff5ac8), PURPLE = new THREE.Color(0xa070ff), GOLD = new THREE.Color(0xffc23a);
  const C = (hex) => new THREE.Color(hex);
  const WARM = C(0xffc46a), WARM2 = C(0xffa848), RED_L = C(0xff3a3a), HEAD = C(0xfff0b0);
  const COAL = C(0x0c0d10), BULBS = [C(0xff4a6a), C(0xffd25a), C(0x7fe8ff), C(0x7dffb0)], BLACK = C(0x1c1f28), IRON = C(0x2e323e), BRASS = C(0xd8a040), SNOWC = C(0xf4f8ff), DOOR = C(0x3a2418), REDW = C(0xc8283a), WHITE = C(0xf4f4f4), YEL = C(0xffc21a);
  // carriage liveries: maroon, forest green, Sui blue (body, trim)
  const LIVERY = [[C(0xb8283a), C(0xffd25a)], [C(0x2a8a5a), C(0xffd25a)], [C(0x6a3ab0), C(0xffd25a)], [C(0x2f8fe8), C(0xeaf6ff)]];
  const FACE = C(0x76b6e2), FACE2 = C(0x2c5ea8);
  const STONE = C(0x6a7088), STONE_D = C(0x2e3240), STONE_K = C(0x8a90a8), TUNNEL = C(0x07080c);
  const add = (m, x, y, z, sx, sy, sz, rx, ry, rz) => {
    const i = m.userData.n;
    if (i >= m.instanceMatrix.count) return;
    put(m, i, x, y, z, sx, sy, sz, rx, ry, rz);
    m.userData.n++;
  };
  const addc = (m, col, x, y, z, sx, sy, sz, rx, ry, rz) => {
    const i = m.userData.n;
    if (i >= m.instanceMatrix.count) return;
    put(m, i, x, y, z, sx, sy, sz, rx, ry, rz);
    m.setColorAt(i, col);
    m.userData.n++;
  };

  // power-ups: a magnet and a golden board, two of each, floating in glowing rings
  const pickups = { magnet: [], gold: [] };
  const ringGeo = track(new THREE.TorusGeometry(0.62, 0.05, 6, 28));
  const magRed = flat(0xe0283a, { emissive: 0x7a0a1a, emissiveIntensity: 0.5 }), magTip = flat(0xeef4ff), goldMat = flat(0xffd25a, { metalness: 0.5, roughness: 0.3, emissive: 0xa06a00, emissiveIntensity: 0.9 });
  for (let k = 0; k < 2; k++) {
    const mg = new THREE.Group();
    for (const [x, y, sx, sy, mat] of [[-0.25, 0.1, 0.18, 0.62, magRed], [0.25, 0.1, 0.18, 0.62, magRed], [0, -0.22, 0.68, 0.18, magRed], [-0.25, 0.45, 0.2, 0.16, magTip], [0.25, 0.45, 0.2, 0.16, magTip]]) {
      const b = new THREE.Mesh(BOX, mat);
      b.position.set(x, y, 0);
      b.scale.set(sx, sy, 0.2);
      mg.add(b);
    }
    const mr = new THREE.Mesh(ringGeo, glow(0xff5a7a, 2.0));
    mg.add(mr);
    mg.visible = false;
    scene.add(mg);
    pickups.magnet.push(mg);
    const bg = new THREE.Group();
    const deck = new THREE.Mesh(BOX, goldMat);
    deck.scale.set(0.34, 0.07, 1.1);
    deck.rotation.x = 1.1;
    bg.add(deck);
    const br = new THREE.Mesh(ringGeo, glow(0xffd25a, 2.2));
    bg.add(br);
    bg.visible = false;
    scene.add(bg);
    pickups.gold.push(bg);
  }

  // ------------------------------------------------ Lofi on his board
  const rider = new THREE.Group(), lean = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group();
  scene.add(rider);
  rider.add(lean);
  lean.add(spin);
  const boardMat = flat(0x2f8fe8, { roughness: 0.4 });
  const deckParts = [];
  for (const [y, z, sz, rx] of [[0.1, 0, 1.3, 0], [0.14, -0.78, 0.32, 0.42], [0.14, 0.78, 0.32, -0.42]]) {
    const d = new THREE.Mesh(BOX, boardMat);
    d.position.set(0, y, z);
    d.scale.set(0.52, 0.07, sz);
    d.rotation.x = rx;
    spin.add(d);
    deckParts.push(d);
  }
  const underglow = new THREE.Mesh(BOX, glow(0x7fe8ff, 2.4));
  underglow.position.y = 0.065;
  underglow.scale.set(0.56, 0.02, 1.36);
  spin.add(underglow);
  for (const z of [-0.3, 0.3]) {
    const b = new THREE.Mesh(BOX, flat(0x1b2336));
    b.position.set(0, 0.17, z);
    b.scale.set(0.42, 0.1, 0.16);
    spin.add(b);
  }
  body.position.y = 0.13;
  body.rotation.y = STANCE;
  spin.add(body);
  let lofi = null;
  ctx.loadGLB('lofi.glb').then((g) => {
    if (disposed) { g.scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach((x) => x.dispose()); } }); return; }
    lofi = g.scene;
    lofi.scale.setScalar(0.9);
    body.add(lofi);
    ctx.dressLofi?.(lofi); // the player's Mystic Yeti, if they wear one (src/game/fun/look.js)
  }).catch(() => {});
  // the shield bubble, the magnet's field ring, and a soft contact shadow
  const bubble = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.2, 1)), glow(0xffd25a, 1.6, { wireframe: true, transparent: true, opacity: 0.45, depthWrite: false }));
  bubble.position.y = 0.95;
  bubble.visible = false;
  rider.add(bubble);
  const field = new THREE.Mesh(track(new THREE.TorusGeometry(1.0, 0.035, 6, 36).rotateX(Math.PI / 2)), glow(0xff5a7a, 2.2));
  field.position.y = 0.2;
  field.visible = false;
  rider.add(field);
  const shadow = new THREE.Mesh(track(new THREE.CircleGeometry(0.8, 20).rotateX(-Math.PI / 2)), track(new THREE.MeshBasicMaterial({ color: 0x0a1030, transparent: true, opacity: 0.35, depthWrite: false })));

  // ------------------------------------------------ the opening: the Walrus, the line's conductor
  // Lofi is hanging Christmas lights on a parked carriage at the depot when the conductor
  // catches him, blows his whistle and gives chase; Lofi jumps on his board and he's off
  const OPEN = 4.4;
  let openT = -1, hung = 0, chaseRun = 0;
  const conductor = new THREE.Group();
  conductor.visible = false;
  scene.add(conductor);
  ctx.loadGLB('walrus.glb').then((g) => {
    if (disposed) return;
    const w = g.scene.clone(true);
    w.scale.setScalar(0.95);
    w.rotation.y = Math.PI; // facing down the line, at Lofi
    conductor.add(w);
    const top = new THREE.Box3().setFromObject(w).max.y;
    const capM = flat(0x1f2a5a), band = flat(0xd8a040, { metalness: 0.4, roughness: 0.4 });
    const cap = new THREE.Mesh(BOX, capM); cap.scale.set(0.62, 0.22, 0.62); cap.position.y = top + 0.06;
    const brim = new THREE.Mesh(BOX, capM); brim.scale.set(0.5, 0.05, 0.3); brim.position.set(0, top - 0.04, -0.36);
    const badge = new THREE.Mesh(BOX, band); badge.scale.set(0.64, 0.06, 0.64); badge.position.y = top - 0.02;
    conductor.add(cap, brim, badge);
  }).catch(() => {});
  const lerpA = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  scene.add(shadow);

  // ------------------------------------------------ the village at the bottom
  const village = makeVillage(THREE, track, BOX, flat, glow);
  village.visible = false;
  scene.add(village);

  // ------------------------------------------------ particles: snowfall, board spray, sparkles
  // spray and sparkles live in track space (x, y, distance down the run) so they stay behind as Lofi moves on
  function particles(n, size, { grav = 6, ...opts }) {
    const pos = new Float32Array(n * 3), col = opts.vertexColors ? new Float32Array(n * 3) : null;
    for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999;
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(geo, track(new THREE.PointsMaterial({ size, map: dotTex, transparent: true, depthWrite: false, ...opts })));
    pts.frustumCulled = false;
    scene.add(pts);
    return { pts, pos, col, n, x: new Float32Array(n), y: new Float32Array(n), d: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), vd: new Float32Array(n), life: new Float32Array(n), max: new Float32Array(n), r: new Float32Array(n), g: new Float32Array(n), b: new Float32Array(n), next: 0, grav };
  }
  const spray = particles(180, 0.16, { color: 0xf4faff, grav: 7 });
  const spark = particles(160, 0.2, { color: 0xffffff, vertexColors: true, blending: THREE.AdditiveBlending, grav: 2.5 });
  const steam = particles(220, 1.1, { color: 0xffffff, vertexColors: true, blending: THREE.AdditiveBlending, grav: -0.4 });
  const steamCol = new THREE.Color(0.55, 0.58, 0.66);
  let steamAcc = 0;
  const emit = (P0, x, y, d, vx, vy, vd, life, col) => {
    const i = P0.next;
    P0.next = (i + 1) % P0.n;
    P0.x[i] = x; P0.y[i] = y; P0.d[i] = d; P0.vx[i] = vx; P0.vy[i] = vy; P0.vd[i] = vd; P0.life[i] = life; P0.max[i] = life;
    if (col) { P0.r[i] = col.r; P0.g[i] = col.g; P0.b[i] = col.b; }
  };
  const stepParticles = (P0, dt, vz) => {
    const { pos, col } = P0;
    for (let i = 0; i < P0.n; i++) {
      if (P0.life[i] <= 0) { pos[i * 3 + 1] = -999; continue; }
      P0.life[i] -= dt;
      P0.vy[i] -= P0.grav * dt;
      P0.x[i] += P0.vx[i] * dt;
      P0.y[i] += P0.vy[i] * dt;
      P0.d[i] += P0.vd[i] * dt;
      if (P0.y[i] < 0.02) { P0.y[i] = 0.02; P0.vy[i] *= -0.3; P0.vx[i] *= 0.7; }
      pos[i * 3] = P0.x[i];
      pos[i * 3 + 1] = P0.life[i] > 0 ? P0.y[i] : -999;
      pos[i * 3 + 2] = vz - P0.d[i];
      if (col) { const k = Math.max(0, P0.life[i] / P0.max[i]); col[i * 3] = P0.r[i] * k; col[i * 3 + 1] = P0.g[i] * k; col[i * 3 + 2] = P0.b[i] * k; }
    }
    P0.pts.geometry.attributes.position.needsUpdate = true;
    if (col) P0.pts.geometry.attributes.color.needsUpdate = true;
  };
  const clearParticles = (P0) => { P0.life.fill(0); };
  // falling snow, in camera space: it streams past at the speed of the run
  const SNOW = 420;
  const snowPos = new Float32Array(SNOW * 3), snowSpd = new Float32Array(SNOW);
  for (let i = 0; i < SNOW; i++) { snowPos[i * 3] = (Math.random() - 0.5) * 34; snowPos[i * 3 + 1] = Math.random() * 16; snowPos[i * 3 + 2] = 8 - Math.random() * 70; snowSpd[i] = 0.6 + Math.random() * 1.1; }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3).setUsage(THREE.DynamicDrawUsage));
  const snow = new THREE.Points(snowGeo, track(new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, map: dotTex, transparent: true, opacity: 0.9, depthWrite: false })));
  snow.frustumCulled = false;
  scene.add(snow);
  // speed lines streaking past near the edges of the view
  const LINES = 36;
  const linePos = new Float32Array(LINES * 6), lineSeed = new Float32Array(LINES * 3);
  for (let i = 0; i < LINES; i++) { const side = i % 2 ? 1 : -1; lineSeed[i * 3] = side * (2.6 + Math.random() * 5); lineSeed[i * 3 + 1] = 0.4 + Math.random() * 5.5; lineSeed[i * 3 + 2] = 8 - Math.random() * 46; }
  const lineGeo = track(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3).setUsage(THREE.DynamicDrawUsage));
  const lines = new THREE.LineSegments(lineGeo, track(new THREE.LineBasicMaterial({ color: new THREE.Color(0xdff6ff).multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
  lines.frustumCulled = false;
  scene.add(lines);

  // ------------------------------------------------ the HUD
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  el.innerHTML = `
    <div class="ss-vig red"></div><div class="ss-vig gold"></div>
    <div class="ss-stats">
      <div class="ss-drops">${ICON.drop}<b>0</b><span class="ss-x2 hidden">×2</span></div>
      <div class="ss-hearts">${ICON.heart}${ICON.heart}${ICON.heart}</div>
      <div class="ss-pw magnet hidden">${ICON.magnet}<div class="bar"><i></i></div></div>
      <div class="ss-pw gold hidden">${ICON.board}<div class="bar"><i></i></div></div>
    </div>
    <div class="ss-prog"><div class="track"><i></i><em></em></div><span class="goal">${ICON.house}</span><small><b>0 m</b> to the village</small></div>
    <div class="ss-pops"></div>
    <div class="ss-center"><div class="ss-big"></div><div class="ss-tag"></div></div>
    <div class="ss-hint"></div>`;
  const q = (sel) => el.querySelector(sel);
  const dropsBox = q('.ss-drops'), dropsEl = q('.ss-drops b'), x2El = q('.ss-x2'), heartsEl = q('.ss-hearts'), hearts = [...heartsEl.querySelectorAll('svg')];
  const magEl = q('.ss-pw.magnet'), magBar = q('.ss-pw.magnet i'), goldEl = q('.ss-pw.gold'), goldBar = q('.ss-pw.gold i');
  const progFill = q('.ss-prog .track i'), progHead = q('.ss-prog .track em'), progLeft = q('.ss-prog small b');
  const popsEl = q('.ss-pops'), bigEl = q('.ss-big'), tagEl = q('.ss-tag'), hint = q('.ss-hint'), vigRed = q('.ss-vig.red'), vigGold = q('.ss-vig.gold');
  const HINTS = {
    intro: '<span class="keys"><kbd>SPACE</kbd> start · <kbd>←</kbd><kbd>→</kbd> lanes · <kbd>↑</kbd> jump · <kbd>↓</kbd> duck · <kbd>ESC</kbd> leave</span><span class="touch">Tap to start · swipe to steer, jump and duck</span>',
    play: '<span class="keys"><kbd>←</kbd><kbd>→</kbd> lanes · <kbd>↑</kbd> / <kbd>SPACE</kbd> jump · <kbd>↓</kbd> duck</span><span class="touch">swipe ← → lanes · swipe ↑ or tap jump · swipe ↓ duck</span>',
    result: '',
  };
  let hintKey = '';
  const setHint = (k) => { if (k !== hintKey) { hintKey = k; hint.innerHTML = HINTS[k] ?? ''; } };
  const pop = (text, cls = '') => {
    const d = document.createElement('div');
    d.className = `ss-pop ${cls}`;
    d.textContent = text;
    popsEl.append(d);
    while (popsEl.children.length > 3) popsEl.firstChild.remove();
    setTimeout(() => d.remove(), 1300);
  };
  let bigKey = '';
  const big = (text, cls = '') => {
    const k = text + cls;
    if (k === bigKey) return;
    bigKey = k;
    bigEl.textContent = text;
    bigEl.className = 'ss-big';
    if (text) { void bigEl.offsetWidth; bigEl.className = `ss-big on ${cls}`; }
  };
  const tag = (text) => { tagEl.textContent = text; tagEl.className = text ? 'ss-tag on' : 'ss-tag'; };
  const flash = (v) => { v.classList.add('flash'); setTimeout(() => v.classList.remove('flash'), 90); };

  // HUD values, written to the DOM only when they change
  const shown = { drops: -1, hearts: -1, mag: -1, gold: -1, prog: -1, left: -1, shield: null };
  function hud(s) {
    if (s.drops !== shown.drops) { shown.drops = s.drops; dropsEl.textContent = s.drops; }
    if (s.hearts !== shown.hearts) {
      if (shown.hearts > s.hearts) { heartsEl.classList.remove('hurt'); void heartsEl.offsetWidth; heartsEl.classList.add('hurt'); }
      shown.hearts = s.hearts;
      hearts.forEach((h, i) => h.classList.toggle('off', i >= s.hearts));
    }
    const mag = Math.ceil((s.magnet / MAGNET_T) * 50), gold = Math.ceil((s.gold / GOLD_T) * 50);
    if (mag !== shown.mag) { shown.mag = mag; magEl.classList.toggle('hidden', mag <= 0); magBar.style.transform = `scaleX(${mag / 50})`; }
    if (gold !== shown.gold) { shown.gold = gold; goldEl.classList.toggle('hidden', gold <= 0); goldBar.style.transform = `scaleX(${gold / 50})`; x2El.classList.toggle('hidden', gold <= 0); }
    const shield = s.shield && s.gold > 0;
    if (shield !== shown.shield) { shown.shield = shield; vigGold.classList.toggle('on', shield); }
    const prog = Math.round(Math.min(1, s.z / D_END) * 1000);
    if (prog !== shown.prog) { shown.prog = prog; progFill.style.width = `${prog / 10}%`; progHead.style.left = `${prog / 10}%`; }
    const left = Math.max(0, Math.ceil(D_END - s.z));
    if (left !== shown.left) { shown.left = left; progLeft.textContent = `${left} m`; }
  }

  // ------------------------------------------------ events from the rules
  let shake = 0, kick = 0, wobble = 0, squash = 0, crashT = -1, chain = 0, chainT = 0, sprayDir = 0;
  const sparkCol = new THREE.Color(), dropCol = new THREE.Color(0.25, 0.65, 2.4), goldCol = new THREE.Color(2.4, 1.7, 0.4), iceCol = new THREE.Color(1.2, 2.0, 2.4);
  const burst = (x, y, d, n, col, spd, vd) => {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, v = spd * (0.4 + Math.random() * 0.8);
      emit(spark, x, y, d, Math.cos(a) * v, Math.random() * spd * 0.9 + 0.5, vd + Math.sin(a) * v, 0.4 + Math.random() * 0.4, col);
    }
  };
  const puff = (s, n, spd) => {
    for (let k = 0; k < n; k++) emit(spray, (s.lx - 1) * LANE + (Math.random() - 0.5) * 0.8, s.y + 0.1, s.z + 0.5 - Math.random(), (Math.random() - 0.5) * spd * 2, 1 + Math.random() * spd, s.v * 60 * (0.3 + Math.random() * 0.5), 0.35 + Math.random() * 0.35);
  };
  function event(_, s) {
    const px = (s.lx - 1) * LANE;
    for (let i = 0; i < s.evs.length; i++) {
      switch (s.evs[i]) {
        case 'lane': sprayDir = s.lane > s.lx ? 1 : -1; sfx.tone(260, { dur: 0.06, type: 'triangle', vol: 0.035, slide: 1.4 }); break;
        case 'jump': sfx.whoosh(); squash = -0.25; puff(s, 8, 1.5); break;
        case 'ramp': sfx.whoosh(); sfx.tone(420, { dur: 0.25, type: 'triangle', vol: 0.06, slide: 2 }); kick = Math.max(kick, 7); puff(s, 10, 2); break;
        case 'land': sfx.tone(150, { dur: 0.12, vol: 0.12, slide: 0.6 }); squash = 0.35; puff(s, 14, 2.2); break;
        case 'slam': sfx.tone(240, { dur: 0.14, vol: 0.09, slide: 0.4 }); break;
        case 'duck': sfx.tone(320, { dur: 0.07, type: 'triangle', vol: 0.04, slide: 0.6 }); break;
        case 'bump': sfx.tone(130, { dur: 0.1, vol: 0.12 }); shake = Math.max(shake, 0.25); wobble = 0.6; break;
        case 'hit':
          sfx.buzz(); sfx.thud();
          shake = 0.6; wobble = 1; kick = -4;
          flash(vigRed);
          pop(s.hitType === 'gap' ? 'INTO THE CREVASSE!' : s.hitType === 'train' ? 'TRAIN!' : 'OUCH!', 'bad');
          burst(px, 1, s.z, 16, iceCol, 4, s.v * 60 * 0.5);
          break;
        case 'bounce': puff(s, 16, 3); break;
        case 'horn': sfx.tone(233, { dur: 0.7, type: 'sawtooth', vol: 0.035 }); sfx.tone(294, { dur: 0.7, type: 'sawtooth', vol: 0.03 }); break;
        case 'crash': sfx.boom(); shake = 1; crashT = 0; big('WIPEOUT!', 'bad'); puff(s, 40, 4); break;
        case 'shield': sfx.goldChime(); shake = 0.35; pop('SHIELD SAVED YOU!', 'gold'); burst(px, 1, s.z + 1.2, 28, iceCol, 6, s.v * 60 * 0.6); break;
        case 'drop':
          chain = chainT > 0 ? chain + 1 : 0;
          chainT = 0.7;
          sfx.chime(chain % 15);
          burst(s.dropX, s.dropY, s.dropZ, 6, s.gold > 0 ? goldCol : dropCol, 2.2, s.v * 60 * 0.9);
          dropsBox.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 180 });
          break;
        case 'power':
          sfx.goldChime(); kick = Math.max(kick, 5);
          if (s.power === 'magnet') pop('MAGNET!', 'pink big');
          else pop('GOLDEN BOARD! ×2', 'gold big');
          burst(px, 1, s.z + 0.5, 24, s.power === 'magnet' ? sparkCol.setRGB(2.4, 0.5, 0.8) : goldCol, 4, s.v * 60 * 0.8);
          break;
        case 'powerEnd': sfx.tone(520, { dur: 0.18, type: 'triangle', vol: 0.05, slide: 0.5 }); break;
        case 'grind': sfx.tone(980, { dur: 0.12, type: 'sawtooth', vol: 0.025, slide: 0.8 }); break;
        case 'trick': {
          const huge = s.trick === 'HUGE AIR', air = s.trick.includes('AIR');
          pop(`${s.trick}${air ? '!' : ''} +${s.trickPts1}`, huge ? 'gold big' : air ? 'cyan' : 'pink');
          huge || s.trickPts1 >= 100 ? sfx.goldChime() : sfx.pop();
          break;
        }
        case 'finish': sfx.goldChime(); big('THE VILLAGE!', 'go'); if (s.bonus) setTimeout(() => !disposed && pop(`${'♥'.repeat(s.hearts)} +${s.bonus}`, 'gold big'), 500); break;
      }
    }
  }

  // ------------------------------------------------ the trains: chunky little tank engines in voxels
  // Each CAR_L of a train is one engine with a yeti face on its smokebox (Lofi's blue face in
  // a ring of white fur, sleepy eyes, a small smile), a boiler and side tanks whose tops make
  // the roof Lofi runs along, a cab and a coal bunker. Engines rolling in face the camera;
  // parked ones face away, so you meet their bunkers, tail lamps and the ramps up their backs.
  const ENG = CAR_L - 0.4;
  function tankEngine(x, zf, liv, facing, id, rear = !facing) {
    // dz runs from the face (0) to the bunker (ENG); Z turns it into the scene's z
    const Z = facing ? (dz) => zf - dz : (dz) => zf - ENG + dz, out = facing ? 1 : -1;
    const V = (col, px, py, dz, sx, sy, sz) => addc(P.vox, col, x + px, py, Z(dz), sx, sy, sz);
    const L = (col, px, py, dz, sx, sy, sz) => addc(P.gbox, col, x + px, py, Z(dz), sx, sy, sz);
    V(REDW, 0, 0.8, 0.15, 2.0, 0.32, 0.3); // buffer beam and buffers
    for (const sx of [-0.7, 0.7]) V(BLACK, sx, 0.8, -0.05, 0.22, 0.22, 0.2);
    if (facing) for (const sx of [-0.45, 0.45]) L(HEAD, sx, 1.08, 0.08, 0.18, 0.18, 0.08); // lamps
    V(BLACK, 0, 1.85, 0.9, 1.6, 1.6, 0.7); // smokebox
    // the face
    V(WHITE, 0, 1.88, 0.52, 1.5, 1.44, 0.06);
    V(FACE, 0, 1.82, 0.47, 1.08, 0.98, 0.06);
    for (const sx of [-0.27, 0.27]) {
      V(WHITE, sx, 1.98, 0.42, 0.3, 0.16, 0.04); // eyes, half shut
      V(BLACK, sx + 0.04, 1.97, 0.38, 0.11, 0.11, 0.04);
      V(FACE2, sx, 2.07, 0.415, 0.34, 0.07, 0.05); // lids
    }
    V(FACE2, 0, 1.6, 0.42, 0.5, 0.07, 0.04); // a small smile
    V(FACE2, -0.27, 1.64, 0.42, 0.08, 0.07, 0.04); V(FACE2, 0.27, 1.64, 0.42, 0.08, 0.07, 0.04);
    V(liv[0], 0, 1.85, 2.9, 1.5, 1.5, 3.3); // boiler: its top is the roof
    for (const sx of [-0.78, 0.78]) {
      V(liv[0], sx, 1.62, 3.05, 0.44, 1.36, 2.9); // side tanks
      V(liv[1], sx * 0.81, 1.05, 3.05, 0.5, 0.08, 2.96); // lining, standing proud of the tank
      V(liv[1], sx * 0.81, 2.2, 3.05, 0.5, 0.08, 2.96);
    }
    V(BLACK, 0, 2.78, 0.9, 0.46, 0.4, 0.46); // chimney
    V(BLACK, 0, 2.98, 0.9, 0.6, 0.1, 0.6);
    V(BRASS, 0, 2.7, 2.7, 0.56, 0.22, 0.6); // dome
    V(liv[0], 0, 1.5, 5.55, 1.96, 2.0, 2.1); // cab
    V(IRON, 0, 2.55, 5.55, 2.1, 0.1, 2.3); // its roof, level with the boiler top
    for (const sx of [-0.45, 0.45]) L((id % 2) ? WARM : WARM2, sx, 2.05, 4.48, 0.42, 0.42, 0.04);
    for (const sx of [-1, 1]) L(WARM, sx * 0.99, 2.0, 5.55, 0.04, 0.5, 0.8);
    V(liv[0], 0, 1.3, 6.85, 1.84, 1.3, 0.7); // bunker
    V(COAL, 0, 2.0, 6.85, 1.6, 0.14, 0.6);
    V(liv[1], 0, 1.05, 6.85, 1.88, 0.08, 0.72);
    if (rear) { // the back you meet: tail lamps and buffers
      for (const sx of [-0.6, 0.6]) { L(RED_L, sx, 1.12, ENG + 0.02, 0.18, 0.18, 0.06); V(BLACK, sx, 0.78, ENG + 0.1, 0.22, 0.22, 0.2); }
      V(REDW, 0, 0.78, ENG - 0.05, 1.96, 0.3, 0.2);
    }
    V(BLACK, 0, 0.55, 3.6, 1.7, 0.42, ENG - 0.4); // frame
    for (const sx of [-1, 1]) {
      for (const dz of [1.9, 3.15, 4.4]) V(REDW, sx * 0.9, 0.6, dz, 0.16, 1.0, 1.0); // wheels
      V(BRASS, sx * 1.0, 0.6, 3.15, 0.06, 0.1, 2.6); // rods
    }
    void out;
  }
  // the rest of the rolling stock, each CAR_L long with its top near TRAIN_H so the roofs
  // stay runnable: coaches, box vans, clean-water tank wagons, open trucks heaped with
  // presents or coal, and the brake van that ends a train
  const WL = CAR_L - 0.4;
  const PLANKS = [C(0x8a4a2a), C(0x5a6a3a), C(0xa8703a)], COACH = [C(0x7a1c28), C(0x1f5a3a), C(0x1f5fc0)], TANKC = [C(0x9fd8f8), C(0xeef4fa)];
  const GIFT = [C(0xe0283a), C(0x2aa860), C(0xffd25a), C(0x7a4ae0), C(0x2f8fe8)];
  const W = (col, x, y, z, sx, sy, sz) => addc(P.vox, col, x, y, z, sx, sy, sz);
  function underframe(x, zf) {
    W(BLACK, x, 0.45, zf - WL / 2, 1.7, 0.36, WL - 0.4);
    for (const dz of [1.0, WL - 1.0]) W(IRON, x, 0.28, zf - dz, 2.0, 0.42, 1.1); // bogies
    for (const z of [zf + 0.05, zf - WL - 0.05]) for (const sx of [-0.65, 0.65]) W(BLACK, x + sx, 0.62, z, 0.22, 0.22, 0.2); // buffers
  }
  function tailLamps(x, z) { for (const sx of [-0.6, 0.6]) addc(P.gbox, RED_L, x + sx, 1.1, z, 0.18, 0.18, 0.06); }
  function coach(x, zf, id) {
    const c = COACH[id % 3], zc = zf - WL / 2;
    underframe(x, zf);
    W(c, x, 1.55, zc, 1.9, 1.9, WL); W(IRON, x, 2.55, zc, 2.0, 0.1, WL + 0.1); W(SNOWC, x, 2.62, zc - 0.3, 1.55, 0.05, WL - 1.4);
    W(BRASS, x, 1.0, zc, 2.0, 0.1, WL + 0.06);
    for (let j = 0; j < 5; j++) { const z = zf - 0.9 - j * ((WL - 1.8) / 4); for (const sx of [-0.975, 0.975]) addc(P.gbox, (id + j) % 3 ? WARM : WARM2, x + sx, 1.75, z, 0.04, 0.55, 0.78); }
  }
  function van(x, zf, id) {
    const c = PLANKS[id % 3], zc = zf - WL / 2;
    underframe(x, zf);
    W(c, x, 1.55, zc, 1.9, 1.9, WL); W(IRON, x, 2.55, zc, 2.0, 0.1, WL + 0.1); W(SNOWC, x, 2.62, zc, 1.6, 0.05, WL - 0.8);
    for (const sx of [-1, 1]) {
      for (const dz of [0.4, 1.6, WL - 1.6, WL - 0.4]) W(BLACK, x + sx * 0.98, 1.55, zf - dz, 0.08, 1.86, 0.1); // strapping
      W(DOOR, x + sx * 0.98, 1.5, zc, 0.08, 1.6, 1.8); // the sliding door
      W(BRASS, x + sx * 1.03, 1.5, zc + 0.75, 0.05, 0.1, 0.1);
    }
  }
  function tanker(x, zf, id) {
    const c = TANKC[id % 2], zc = zf - WL / 2;
    underframe(x, zf);
    W(BLACK, x, 0.75, zc, 1.8, 0.16, WL - 0.2); // the deck
    W(c, x, 1.75, zc, 1.8, 1.3, WL - 0.7); W(c, x, 1.75, zc, 1.3, 1.8, WL - 0.7); // a round-ish barrel
    W(c, x, 1.75, zc, 1.62, 1.62, WL - 0.5);
    for (const dz of [0.8, WL / 2, WL - 0.8]) W(IRON, x, 1.75, zf - dz, 1.92, 1.92, 0.1); // bands
    W(C(0x2f8fe8), x, 1.75, zc, 1.9, 0.34, 2.4); // a Sui-blue water stripe
    W(IRON, x, 2.7, zc, 0.6, 0.16, 0.6); // the filler
  }
  function truck(x, zf, id) {
    const zc = zf - WL / 2, gifts = id % 2 === 0;
    underframe(x, zf);
    W(PLANKS[(id + 1) % 3], x, 0.8, zc, 1.9, 0.14, WL); // floor
    for (const sx of [-0.92, 0.92]) W(PLANKS[(id + 1) % 3], x + sx, 1.35, zc, 0.12, 1.0, WL);
    for (const dz of [0.06, WL - 0.06]) W(PLANKS[(id + 1) % 3], x, 1.35, zf - dz, 1.9, 1.0, 0.12);
    if (gifts) { // a heap of Christmas presents
      for (let k = 0; k < 14; k++) {
        const h = ((id * 13 + k * 7) % 5) * 0.12, row = k % 2, col = Math.floor(k / 2);
        const sz = 0.7 + h * 0.4, y = 1.25 + sz / 2 + (row ? 0.35 : 0) + h;
        W(GIFT[(id + k) % 5], x + (row ? 0.35 : -0.35), Math.min(y, 2.6 - sz / 2), zf - 0.6 - col * ((WL - 1.2) / 6), sz, sz, sz);
        W(WHITE, x + (row ? 0.35 : -0.35), Math.min(y, 2.6 - sz / 2) + sz / 2, zf - 0.6 - col * ((WL - 1.2) / 6), sz * 0.25, 0.06, sz + 0.02);
      }
    } else { // coal, heaped
      W(COAL, x, 1.95, zc, 1.72, 0.7, WL - 0.3); W(COAL, x, 2.4, zc, 1.3, 0.3, WL - 1.2); W(SNOWC, x, 2.56, zc, 0.9, 0.06, WL - 2.4);
    }
  }
  function brakeVan(x, zf, lampNear) {
    const zc = zf - WL / 2, red = C(0xa8283a);
    underframe(x, zf);
    W(BLACK, x, 0.75, zc, 1.9, 0.16, WL);
    W(red, x, 1.55, zc, 1.9, 1.7, WL - 2.4); // the van between two verandas
    W(IRON, x, 2.55, zc, 2.0, 0.1, WL + 0.1); W(SNOWC, x, 2.62, zc, 1.5, 0.05, WL - 1.0);
    for (const dz of [0.15, WL - 0.15]) for (const sx of [-0.9, 0.9]) W(IRON, x + sx, 1.6, zf - dz, 0.1, 1.8, 0.1); // veranda posts
    for (const sx of [-0.96, 0.96]) addc(P.gbox, WARM, x + sx, 1.75, zc, 0.04, 0.5, 0.7);
    W(BLACK, x + 0.5, 2.8, zc - 0.8, 0.2, 0.4, 0.2); // its stove chimney
    tailLamps(x, lampNear ? zf + 0.03 : zf - WL - 0.03);
  }
  const WAGONS = [coach, van, tanker, truck];
  const PARKED = [coach, coach, van, coach, tanker, truck]; // mostly passenger coaches
  // a train: rolling in, an engine leads the wagons with a brake van on the end;
  // parked, it's wagons only, tail lamps on the end you meet
  function train(o, near, len) {
    const liv = LIVERY[o.id % LIVERY.length], n = Math.max(1, Math.round(len / CAR_L));
    for (let i = 0; i < n; i++) {
      const zf = near - i * CAR_L, id = o.id * 7 + i * 3;
      if (o.vz) { // rolling in: the engine faces you, the brake van brings up the rear
        if (i === 0) tankEngine(o.x, zf, liv, true, id);
        else if (i === n - 1 && n >= 3) brakeVan(o.x, zf, false);
        else WAGONS[id % 4](o.x, zf, id);
      } else {
        PARKED[(o.id + i) % PARKED.length](o.x, zf, id);
        if (i === 0) tailLamps(o.x, zf + 0.03);
      }
    }
  }

  // ------------------------------------------------ drawing the run
  function drawTrack(s, vz, t, px, py, a = 1) {
    for (let i = 0; i < PL.length; i++) PL[i].userData.n = 0;
    for (let i = 0; i < s.obs.length; i++) {
      const o = s.obs[i];
      if (o.broke) continue;
      const lag = o.rolling ? -o.vz * (1 - a) : 0; // a rolling train, drawn between steps like Lofi
      const near = vz - o.z0 - lag, far = vz - o.z1 - lag, zc = (near + far) / 2, len = o.z1 - o.z0;
      if (far > 12 || near < -200) continue;
      switch (o.t) {
        case 'train':
          if (far > 12 || near < -200) break;
          train(o, near, len);
          break;
        case 'block': { // a low barrier: jump it
          for (const sx of [-0.82, 0.82]) addc(P.vox, IRON, o.x + sx, BLOCK_H / 2, zc, 0.14, BLOCK_H, 0.14);
          for (let j = 0; j < 4; j++) addc(P.vox, j % 2 ? WHITE : REDW, o.x - 0.675 + j * 0.45, BLOCK_H - 0.3, zc, 0.45, 0.42, 0.12);
          for (const sx of [-0.82, 0.82]) addc(P.vox, IRON, o.x + sx, 0.06, zc, 0.5, 0.12, BLOCK_D * 0.8);
          addc(P.gbox, RED_L, o.x - 0.82, BLOCK_H + 0.08, zc, 0.16, 0.16, 0.16);
          addc(P.gbox, RED_L, o.x + 0.82, BLOCK_H + 0.08, zc, 0.16, 0.16, 0.16);
          add(P.snow, o.x, BLOCK_H - 0.06, zc, 1.8, 0.06, 0.14);
          break;
        }
        case 'wall':
          add(P.wall, o.x, WALL_H / 2, zc, 1.9, WALL_H, len);
          add(P.snow, o.x, WALL_H + 0.12, zc, 2.0, 0.24, len + 0.1);
          addc(P.gbox, PURPLE, o.x - 0.5, WALL_H * 0.42, near + 0.03, 0.09, WALL_H * 0.72, 0.05);
          addc(P.gbox, CYAN, o.x + 0.38, WALL_H * 0.55, near + 0.03, 0.09, WALL_H * 0.58, 0.05);
          addc(P.gbox, PURPLE, o.x + 0.05, WALL_H * 0.28, near + 0.03, 0.09, WALL_H * 0.36, 0.05);
          addc(P.gcry, PURPLE, o.x, WALL_H + 0.55, near - 0.4, 0.28, 0.8, 0.28, 0, o.id, 0);
          break;
        case 'log':
          add(P.log, 0, LOG_H / 2, zc, 8.2, LOG_H, LOG_D);
          add(P.logEnd, -4.12, LOG_H / 2, zc, 0.04, LOG_H * 0.86, LOG_D * 0.86);
          add(P.logEnd, 4.12, LOG_H / 2, zc, 0.04, LOG_H * 0.86, LOG_D * 0.86);
          add(P.snow, 0, LOG_H + 0.06, zc, 7.8, 0.12, LOG_D * 0.55);
          add(P.tuft, -2.6, LOG_H + 0.2, zc - 0.1, 0.55, 0.5, 0.55, 0, 0.4, 0);
          add(P.tuft, 0.5, LOG_H + 0.24, zc + 0.1, 0.5, 0.55, 0.5, 0, 1.1, 0);
          add(P.tuft, 2.9, LOG_H + 0.2, zc - 0.05, 0.6, 0.45, 0.6, 0, 2.0, 0);
          break;
        case 'arch': { // a high barrier: duck under its striped beam
          const full = o.lane < 0, w = full ? 8.6 : 2.0, x = o.x, ph = ARCH_Y + 0.75;
          for (const sx of [-1, 1]) {
            addc(P.vox, IRON, x + sx * (w / 2 - 0.1), ph / 2, zc, 0.2, ph, 0.2);
            addc(P.gbox, RED_L, x + sx * (w / 2 - 0.1), ph + 0.12, zc, 0.2, 0.2, 0.2);
          }
          const nS = full ? 14 : 4;
          for (let j = 0; j < nS; j++) addc(P.vox, j % 2 ? BLACK : YEL, x - w / 2 + (j + 0.5) * (w / nS), ARCH_Y + 0.25, zc, w / nS, 0.36, 0.2);
          add(P.snow, x, ARCH_Y + 0.46, zc, w, 0.07, 0.24);
          break;
        }
        case 'gap':
          add(P.gap, 0, 0.022, zc, 9.2, 0.044, len); // above the lane dashes, so they stop at the edge
          addc(P.gbox, CYAN, 0, 0.05, near, 9.2, 0.05, 0.12);
          addc(P.gbox, CYAN, 0, 0.05, far, 9.2, 0.05, 0.12);
          for (let j = 0; j < 10; j++) {
            const x = -4.2 + j * 0.93;
            add(P.snow, x, 0.07, near - 0.12, 0.5, 0.14, 0.32, 0, j, 0);
            add(P.snow, x + 0.4, 0.07, far + 0.12, 0.45, 0.14, 0.3, 0, j * 1.7, 0);
          }
          break;
        case 'ramp': {
          if (o.h > 1.5) { // the wooden ramp up the back of a parked train
            add(P.wood, o.x, 0, near, 1.9, o.h, len);
            for (let j = 1; j < 5; j++) addc(P.vox, BRASS, o.x, o.h * (j / 5) + 0.02, near - len * (j / 5), 1.7, 0.04, 0.12, Math.atan2(o.h, len), 0, 0);
            break;
          }
          add(P.ramp, o.x, 0, near, 1.9, o.h, len);
          const ang = Math.atan2(o.h, len);
          addc(P.gbox, CYAN, o.x, o.h * 0.4 + 0.03, near - len * 0.4, 1.4, 0.03, 0.14, ang, 0, 0);
          addc(P.gbox, CYAN, o.x, o.h * 0.75 + 0.03, near - len * 0.75, 1.4, 0.03, 0.14, ang, 0, 0);
          addc(P.gbox, GOLD, o.x, o.h + 0.01, far + 0.06, 1.9, 0.05, 0.12);
          break;
        }
        case 'rail':
          add(P.steel, o.x, o.h - 0.05, zc, 0.14, 0.1, len);
          addc(P.gbox, CYAN, o.x, o.h + 0.01, zc, 0.06, 0.02, len);
          for (let d = 0.6; d < len; d += 3) add(P.steel, o.x, (o.h - 0.1) / 2, near - d, 0.09, o.h - 0.1, 0.09);
          break;
      }
    }
    // the run starts at the mouth of a dark stone tunnel: the depot is just outside it, the
    // conductor comes out of it, and the camera starts inside it looking out
    if (vz < 70) {
      const mouth = vz + 3, deep = 44, zc = mouth + deep / 2;
      addc(P.vox, STONE_D, -4.4, 2.9, zc, 0.9, 5.8, deep); addc(P.vox, STONE_D, 4.4, 2.9, zc, 0.9, 5.8, deep);
      addc(P.vox, STONE_D, 0, 6.0, zc, 9.8, 0.6, deep);
      addc(P.vox, TUNNEL, 0, 5.62, zc, 8.0, 0.12, deep); // the dark of the vault
      for (const sx of [-1, 1]) {
        addc(P.vox, STONE, sx * 4.75, 3.3, mouth - 0.3, 1.5, 6.6, 1.2); // the portal's piers
        for (let k = 0; k < 6; k++) addc(P.gbox, WARM2, sx * 3.92, 3.6, mouth + 3 + k * 6.5, 0.12, 0.34, 0.5); // lamps inside
        addc(P.gbox, WARM, sx * 4.75, 4.6, mouth - 0.95, 0.34, 0.42, 0.12);
      }
      addc(P.vox, STONE, 0, 6.65, mouth - 0.3, 11.0, 1.4, 1.3); // lintel
      addc(P.vox, STONE_K, 0, 6.65, mouth - 0.98, 1.2, 1.5, 0.1); // keystone
      addc(P.vox, SNOWC, 0, 7.42, mouth - 0.3, 11.2, 0.22, 1.5);
      addc(P.vox, STONE_D, 0, 9.2, mouth + 4, 16, 4, 8); // the hill it cuts through
      addc(P.vox, SNOWC, 0, 11.3, mouth + 4, 16.4, 0.3, 8.4);
    }
    // the depot at the start of the line: a parked carriage beside Lofi, with the Christmas
    // lights he was hanging along it when the conductor caught him
    if (vz < 40) {
      const zf = vz + 4.2;
      coach(-LANE, zf, 0);
      tailLamps(-LANE, zf + 0.03);
      for (let k = 0; k < hung; k++) addc(P.gbox, BULBS[k % 4], -LANE + 0.99, 2.3 - Math.sin(((k % 5) / 5) * Math.PI) * 0.14, zf - 0.6 - k * 0.42, 0.1, 0.13, 0.1);
    }
    // the drops, spinning; with the magnet on, the near ones swoop in toward Lofi
    let nm = 0, ng = 0;
    for (let i = 0; i < s.items.length; i++) {
      const it = s.items[i];
      if (it.got) continue;
      const dz = it.z - vz;
      if (dz < -10 || dz > 200) continue;
      if (it.k === 'drop') {
        let x = it.x, y = it.y;
        if (s.magnet > 0 && dz < 16 && dz > -1) { const k = 1 - Math.max(0, dz) / 16, k2 = k * k; x += (px - x) * k2; y += (py + 0.9 - y) * k2; }
        add(P.drop, x, y + Math.sin(t * 3 + it.id) * 0.06, -dz, 1, 1, 1, 0, t * 2.6 + it.id * 0.7, 0);
      } else {
        const g = it.k === 'magnet' ? pickups.magnet[nm++] : pickups.gold[ng++];
        if (!g) continue;
        g.visible = true;
        g.position.set(it.x, it.y + 0.2 + Math.sin(t * 2.4 + it.id) * 0.12, -dz);
        g.rotation.y = t * 1.8;
      }
    }
    for (let k = nm; k < 2; k++) pickups.magnet[k].visible = false;
    for (let k = ng; k < 2; k++) pickups.gold[k].visible = false;
    for (let i = 0; i < PL.length; i++) {
      const m = PL[i], n = m.userData.n;
      m.count = n;
      m.visible = n > 0;
      if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    }
  }

  // ------------------------------------------------ camera and rider state
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), chasePos = new THREE.Vector3(), chaseLook = new THREE.Vector3(), showPos = new THREE.Vector3(), showLook = new THREE.Vector3();
  let chaseX = 0, camY = 0, blend = 0, crane = 0, leanZ = 0, pitch = 0, crouch = 0.94, spinY = 0, startT = -1, emitAcc = 0, sparkAcc = 0, lastPhase = '';
  const ease = (k) => k * k * (3 - 2 * k);

  function update(dt, t, s, phase, a = 1) {
    // draw between the last two fixed steps (a is how far into the next one this frame is),
    // so the run glides at 60, 120 or 144 Hz alike
    const playing = phase === 'play' && !s.done;
    const k = playing ? a : 1;
    const vz = s.zPrev + (s.z - s.zPrev) * k;
    const px = (s.lxPrev + (s.lx - s.lxPrev) * k - 1) * LANE, py = s.yPrev + (s.y - s.yPrev) * k;
    const speedK = Math.max(0, Math.min(1, (s.v - V0) / (V1 - V0)));
    sky.aurora.material.uniforms.uT.value = t;

    // the canyon leapfrogs ahead, the snow and the dashes stream past
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      if (vz - c.start - CH_L > 14) { c.start += CH_N * CH_L; fill(c); }
      c.g.position.z = vz - c.start;
    }
    snowTex.offset.y = (vz / 4) % 1;
    dashG.position.z = vz % SL_DZ;
    village.visible = D_END - vz < 260;
    if (village.visible) village.position.z = vz - D_END;
    drawTrack(s, vz, t, px, py, k);

    // ---- Lofi: lean into lane changes, crouch to duck, spin off ramps, boardslide rails
    rider.position.set(px, py, 0);
    const k10 = Math.min(1, dt * 10);
    const dir = s.lane - s.lx;
    leanZ += (-dir * 0.55 + Math.sin(t * 2.1) * 0.05 - leanZ) * k10;
    wobble = Math.max(0, wobble - dt * 1.6);
    if (crashT >= 0) crashT += dt;
    if (s.dead && crashT >= 0) {
      lean.rotation.set(Math.min(0.3, crashT), 0, Math.min(1.45, crashT * 5));
      rider.position.y = py + Math.max(0, Math.sin(Math.min(1, crashT * 2.5) * Math.PI) * 0.6);
    } else {
      const slope = !s.air && s.gk === 1 ? 0.25 : 0;
      pitch += ((s.air ? Math.max(-0.3, Math.min(0.3, s.vy * 1.6)) : slope) + (s.slam ? -0.3 : 0) - pitch) * k10;
      lean.rotation.set(pitch, 0, leanZ + Math.sin(t * 28) * 0.28 * wobble);
    }
    const crouchTo = s.dead ? 0.6 : s.duckT > 0 ? 0.52 : s.grind ? 0.8 : s.air ? 0.86 : 0.93;
    crouch += (crouchTo - crouch) * Math.min(1, dt * 16);
    squash += (0 - squash) * Math.min(1, dt * 9);
    body.scale.set(1 + (1 - crouch) * 0.3 + squash * 0.25, Math.max(0.4, crouch - squash * 0.4), 1 + (1 - crouch) * 0.3 + squash * 0.25);
    body.position.y = 0.13 + (s.finished && !s.air ? Math.abs(Math.sin(t * 7)) * 0.18 : 0);
    if (s.air && s.launched) spinY = ease(Math.min(1, s.airT / (AIR_MAX - 8))) * TAU; // a full 360 off the ramp
    else if (s.air) spinY = Math.sin(Math.min(1, s.airT / 36) * Math.PI) * 0.55;
    else {
      // back on the snow: take the spin the short way round to the rail (sideways) or straight ahead
      spinY = ((spinY % TAU) + TAU) % TAU;
      if (spinY > Math.PI) spinY -= TAU;
      const goal = s.grind ? Math.PI / 2 : s.finished ? Math.PI * 0.85 : 0;
      spinY += (goal - spinY) * Math.min(1, dt * 14);
    }
    spin.rotation.y = spinY;
    // at the depot: hanging lights (the title), then caught, a jump, and off on the board
    if (phase === 'intro' || phase === 'opening') {
      const ot = phase === 'opening' ? openT : 0;
      const toCar = -Math.PI / 2 - 0.6 - STANCE, toConductor = -STANCE, ride = 0; // to the carriage, turned three-quarters to the camera
      let yaw = toCar;
      if (ot > 1.3) yaw = lerpA(toCar, toConductor, (ot - 1.3) / 0.35);
      if (ot > 2.0) yaw = lerpA(toConductor, ride, (ot - 2.0) / 0.4);
      spin.rotation.y = yaw;
      lean.rotation.set(0, 0, ot > 2.3 ? Math.sin(ot * 9) * 0.04 : 0);
      body.position.y = 0.13 + (ot < 1.3 ? Math.abs(Math.sin(t * 3)) * 0.05 : 0) + (ot > 1.3 && ot < 1.75 ? Math.sin(((ot - 1.3) / 0.45) * Math.PI) * 0.45 : 0);
    }
    for (const d of deckParts) d.material = s.gold > 0 ? goldMat : boardMat;
    rider.visible = !(s.inv > 0 && !s.dead && Math.floor(t * 18) % 2 === 0);
    bubble.visible = s.shield && s.gold > 0;
    bubble.rotation.y = t * 0.8;
    bubble.material.opacity = 0.3 + Math.sin(t * 6) * 0.12 + (s.gold < 120 ? (Math.floor(t * 8) % 2) * -0.25 : 0);
    field.visible = s.magnet > 0;
    field.rotation.y = t * 3;
    field.scale.setScalar(1 + Math.sin(t * 8) * 0.06);
    const gh = s.gk === 3 ? -1 : s.air ? s.gh : py; // on a roof the shadow sits on the roof
    shadow.visible = gh >= 0;
    shadow.position.set(px, gh + 0.03, 0);
    const lift = Math.max(0, py - Math.max(0, gh));
    shadow.scale.set(0.8 / (1 + lift * 0.35), 1, 1.3 / (1 + lift * 0.35));
    shadow.material.opacity = 0.35 / (1 + lift * 0.6);

    // ---- particles
    if (playing && !s.air && !s.dead) {
      emitAcc += dt * (20 + speedK * 45 + (sprayDir ? 60 : 0));
      while (emitAcc >= 1) {
        emitAcc -= 1;
        emit(spray, px + (Math.random() - 0.5) * 0.5, py + 0.08, vz - 0.75, (Math.random() - 0.5) * 1.6 - sprayDir * 2.5, 0.8 + Math.random() * 1.6, s.v * 60 * (0.35 + Math.random() * 0.3), 0.3 + Math.random() * 0.3);
      }
    }
    if (Math.abs(dir) < 0.05) sprayDir = 0;
    if (playing && s.grind) {
      sparkAcc += dt * 50;
      while (sparkAcc >= 1) { sparkAcc -= 1; emit(spark, px + (Math.random() - 0.5) * 0.2, py + 0.05, vz + 0.4, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, s.v * 60 * 0.5, 0.25 + Math.random() * 0.25, Math.random() < 0.5 ? iceCol : goldCol); }
    }
    // steam from the stacks of the engines rolling in
    steamAcc += dt * 24;
    while (steamAcc >= 1) {
      steamAcc -= 1;
      for (let i = 0; i < s.obs.length; i++) {
        const o = s.obs[i];
        if (!o.vz || o.z0 - vz > 120 || o.z1 < vz - 10) continue;
        emit(steam, o.x + (Math.random() - 0.5) * 0.3, 3.1, o.z0 + 0.9, (Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 0.8, (o.rolling ? o.vz * 60 : 0) + 1 + Math.random(), 1.4 + Math.random() * 0.8, steamCol);
      }
    }
    stepParticles(spray, dt, vz);
    stepParticles(spark, dt, vz);
    stepParticles(steam, dt, vz);
    const flow = playing || (phase === 'result' && !s.dead) ? s.v * 60 : 0;
    for (let i = 0; i < SNOW; i++) {
      const j = i * 3;
      snowPos[j + 1] -= dt * snowSpd[i];
      snowPos[j + 2] += dt * (flow + 0.5);
      snowPos[j] += Math.sin(t * 0.7 + i) * dt * 0.3;
      if (snowPos[j + 1] < 0) snowPos[j + 1] += 16;
      if (snowPos[j + 2] > 8) snowPos[j + 2] -= 70;
    }
    snowGeo.attributes.position.needsUpdate = true;
    const lineOn = playing ? Math.max(0, speedK - 0.3) * 0.7 + Math.max(0, kick) * 0.05 : 0;
    lines.material.opacity += (lineOn - lines.material.opacity) * Math.min(1, dt * 4);
    lines.visible = lines.material.opacity > 0.01;
    if (lines.visible) {
      const len = 1.5 + speedK * 3;
      for (let i = 0; i < LINES; i++) {
        lineSeed[i * 3 + 2] += dt * flow * 1.6;
        if (lineSeed[i * 3 + 2] > 8) lineSeed[i * 3 + 2] -= 46;
        const j = i * 6;
        linePos[j] = linePos[j + 3] = lineSeed[i * 3] + px * 0.5;
        linePos[j + 1] = linePos[j + 4] = lineSeed[i * 3 + 1];
        linePos[j + 2] = lineSeed[i * 3 + 2];
        linePos[j + 5] = lineSeed[i * 3 + 2] - len;
      }
      lineGeo.attributes.position.needsUpdate = true;
    }

    // ---- camera: in front of Lofi on the title and the result, behind him while he rides
    // (after reaching the village the camera stays behind and cranes up over the square instead)
    if (phase !== lastPhase) {
      if (lastPhase === 'opening' && phase === 'play') { blend = 1; startT = 0.8; } // straight on to GO!
      lastPhase = phase;
      if (phase === 'intro') blend = 0;
    }
    if (phase === 'intro') hung = Math.floor((t * 1.6) % 14); // the lights going up, one by one
    if (phase === 'opening') {
      const was = openT;
      openT += dt;
      const at = (x) => was < x && openT >= x;
      if (at(0.95)) { sfx.tone(2200, { dur: 0.35, type: 'square', vol: 0.045, slide: 1.05 }); sfx.tone(2600, { dur: 0.35, type: 'square', vol: 0.03, slide: 1.05 }); }
      if (at(1.05)) pop('HEY! THAT\'S MY TRAIN!', 'bad big');
      if (at(1.45)) { sfx.tone(2200, { dur: 0.5, type: 'square', vol: 0.045, slide: 0.9 }); squash = 0.35; }
      if (at(2.15)) { big('RUN!', 'go'); sfx.whoosh(); puff(s, 14, 2); }
      if (at(3.7)) big('');
    }
    // the conductor: walks in, whistles, gives chase, then falls behind once the run starts
    const showConductor = phase === 'opening' || (phase === 'play' && vz < 30);
    conductor.visible = showConductor;
    if (showConductor) {
      const ot = phase === 'opening' ? openT : OPEN;
      if (phase === 'play') chaseRun -= dt * 4; // he can't keep up: the line pulls away from him
      else chaseRun = 0;
      const local = ot < 1.2 ? lerpA(10, 4.6, ot / 1.2) : ot < 2.0 ? 4.6 : lerpA(4.6, 2.4, (ot - 2.0) / 2.4);
      const running = ot < 1.2 || ot > 2.0;
      conductor.position.set(lerpA(0.95, 1.9, (ot - 2.0) / 1.5), running ? Math.abs(Math.sin(t * 11)) * 0.12 : 0, local + vz - chaseRun);
      conductor.rotation.z = running ? Math.sin(t * 11) * 0.06 : Math.sin(t * 20) * 0.03 * (ot > 0.9 && ot < 1.6 ? 1 : 0);
    }
    const overVillage = phase === 'result' && s.finished;
    blend = Math.max(0, Math.min(1, blend + ((phase === 'play' && !s.done) || overVillage ? dt * 1.4 : -dt * 0.6)));
    crane = overVillage ? Math.min(1, crane + dt * 0.35) : Math.max(0, crane - dt);
    const cr = ease(crane);
    chaseX += (px * 0.55 - chaseX) * Math.min(1, dt * 5);
    camY += (py - camY) * Math.min(1, dt * 6);
    chasePos.set(chaseX, 3.7 + camY * 0.6 + cr * 4.5, 7.2 + cr * 4);
    chaseLook.set(chaseX * 1.15, 1.25 + camY * 0.7, -11 - cr * 14);
    // the showcase: in front of Lofi, a little to his right, looking at him from above his head
    // so the title over the middle of the screen clears him
    const orb = 0.9 + Math.sin(t * 0.22) * 0.3;
    showPos.set(px + Math.sin(orb) * 5.4, 2.2 + py * 0.6, -Math.cos(orb) * 5.4);
    showLook.set(px, 1.75 + py * 0.6, 0);
    const e = ease(blend);
    camPos.lerpVectors(showPos, chasePos, e);
    camLook.lerpVectors(showLook, chaseLook, e);
    shake = Math.max(0, shake - dt * 1.5);
    const sh = shake * shake * 0.35;
    camera.position.set(camPos.x + (Math.random() - 0.5) * sh, camPos.y + (Math.random() - 0.5) * sh, camPos.z);
    if (phase === 'opening') {
      // in front of Lofi at the carriage, round to see the conductor, then a swing round behind him
      const k = (openT - 2.1) / (OPEN - 2.1), e2 = k <= 0 ? 0 : ease(Math.min(1, k));
      const a = 0.42 + (Math.PI - 0.42) * e2, r = 4.4 + (7.2 - 4.4) * e2;
      camera.position.set(Math.sin(a) * r, 2.0 + 1.7 * e2, -Math.cos(a) * r);
      const lookC = openT < 0.8 ? 0 : openT < 1.9 ? Math.min(1, (openT - 0.8) / 0.4) : Math.max(0, 1 - (openT - 1.9) / 0.4);
      camLook.set(lerpA(-0.4, 0.4, lookC), 1.4 + 0.1 * lookC, lerpA(0.4, 4.0, lookC));
      camLook.lerp(chaseLook, e2);
    }
    camera.lookAt(camLook);
    kick += (0 - kick) * Math.min(1, dt * 2.5);
    camera.fov = 58 + speedK * 10 * e + kick;
    sky.group.position.copy(camera.position);

    // ---- the HUD
    hud(s);
    setHint(phase === 'intro' ? 'intro' : phase === 'play' ? 'play' : 'result');
    if (chainT > 0) chainT -= dt;
    if (startT >= 0 && phase === 'play') {
      startT += dt;
      if (startT < 0.8) big('READY?', '');
      else if (startT < 1.6) big(SAY_GO[lastGo], 'go');
      else { big(''); startT = -1; }
    }
    if (phase === 'result' && startT >= 0) { big(''); startT = -1; }
  }

  let lastGo = 0;
  return {
    scene, camera,
    preroll() { openT = 0; chaseRun = 0; startT = -1; return OPEN; },
    intro() {
      big('SUI SURFERS', 'title');
      tag('Ride the rails, run the roofs, collect the drops!');
      setHint('intro');
    },
    start(s) {
      tag('');
      big('');
      popsEl.innerHTML = '';
      clearParticles(spray);
      clearParticles(spark);
      clearParticles(steam);
      resetCanyon();
      Object.assign(shown, { drops: -1, hearts: -1, mag: -1, gold: -1, prog: -1, left: -1, shield: null });
      shake = 0; kick = 0; wobble = 0; squash = 0; crashT = -1; chain = 0; spinY = 0; pitch = 0; leanZ = 0; blend = 0; crane = 0; chaseX = 0; camY = 0;
      lastGo = Math.floor(Math.random() * SAY_GO.length);
      startT = 0;
      hung = 13; // every light is up by the time he's caught
      hud(s);
    },
    event,
    summary(s) {
      const trick = s.best ? `${s.best} +${s.bestPts}` : 'none yet';
      const end = s.finished ? `made it to the village with ${'♥'.repeat(s.hearts)} (+${s.bonus})` : `wiped out at ${Math.floor(s.dist)} m`;
      return `<p class="rr-line">${Math.floor(s.dist)} m · <b style="color:#7fe8ff">${s.drops}</b> Sui drops · best trick: <b style="color:#ffd25a">${trick}</b><br>${end}</p>`;
    },
    update,
    dispose() {
      disposed = true;
      el.innerHTML = '';
      style.remove();
      lofi?.traverse((m) => { if (m.isMesh) [].concat(m.material).forEach((x) => x.dispose()); });
      scene.traverse((o) => {
        if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose();
        if (o.isInstancedMesh) o.dispose(); // frees the instance buffers
      });
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const x of texs) x.dispose();
    },
  };
}
