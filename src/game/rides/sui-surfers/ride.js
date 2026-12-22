// SUI Surfers, the ride: Lofi runs for it down a snowy railway with the
// conductor behind him, three tracks of sleepers and steel streaming under
// the camera and bending away over the horizon, through a painted town, a
// yard full of sweets, a pine pass and a night of aurora. The rules are in
// rules.js, the places in world.js, Lofi and the Walrus in runner.js; this
// draws the trains, barriers and pick-ups between fixed steps, so the run is
// smooth at any frame rate, and runs the camera and the HUD. Everything that
// moves comes from fixed pools (InstancedMesh and point buffers), so nothing
// grows while he runs.
import game, { LANE, D_END, V0, V1, BLOCK_H, BLOCK_D, LOG_H, LOG_D, ARCH_Y, ARCH_D, MAGNET_T, SNEAK_T, X2_T, BOARD_T, JET_T, JET_Y, TRAIN_H, CAR_L, WORD } from './rules.js';
import { snowTexture, dotTexture, wedgeGeometry, dropGeometry, makeSky, makeVillage, tileTexture, graffitiTexture, ICON } from './art.js';
import { makeWorld, makeBend, shadedBox, placeAt, PLACES } from './world.js';
import { makeRunner } from './runner.js';

export { game };

const TAU = Math.PI * 2;

const CSS = `
#ride .ss-stats { position: absolute; left: 16px; top: 16px; display: grid; gap: 7px; padding: 9px 14px 10px 10px; background: rgba(11, 22, 60, 0.72); border: 3px solid #fff; border-radius: 18px; box-shadow: 0 4px 0 rgba(11, 16, 34, 0.55); pointer-events: none; }
#ride .ss-top { display: flex; align-items: center; gap: 10px; }
#ride .ss-mult, #ride .ss-drops b, #ride .ss-board b, #ride .ss-word u, #ride .ss-sign, #ride .ss-pop, #ride .ss-big, #ride .ss-miss h6 { font-family: 'Lilita One', sans-serif; font-weight: 400; -webkit-text-stroke: 5px #0b1022; paint-order: stroke fill; }
#ride .ss-mult { min-width: 46px; padding: 3px 7px 4px; font-size: 27px; line-height: 1; text-align: center; color: #fff; background: linear-gradient(#ffb52e, #ff7a1e); border-radius: 12px; }
#ride .ss-mult.hot { background: linear-gradient(#ff6ad0, #a03af0); }
#ride .ss-drops { display: flex; align-items: center; gap: 6px; }
#ride .ss-drops svg { width: 22px; height: 29px; flex: none; }
#ride .ss-drops b { font-size: 30px; line-height: 1; color: #fff; font-variant-numeric: tabular-nums; }
#ride .ss-hearts { display: flex; gap: 4px; }
#ride .ss-hearts svg { width: 27px; height: 25px; fill: #ff4a6a; transition: transform 0.2s, fill 0.2s; }
#ride .ss-hearts svg.off { fill: #2a3352; transform: scale(0.8); }
#ride .ss-hearts.hurt { animation: ssShake 0.45s; }
#ride .ss-board { position: absolute; left: 16px; bottom: 20px; width: 70px; height: 70px; padding: 0; display: grid; place-items: center; background: linear-gradient(#46b4ff, #1f6fe0); border: 3px solid #fff; border-radius: 50%; box-shadow: 0 5px 0 rgba(11, 16, 34, 0.55); cursor: pointer; pointer-events: auto; transition: transform 0.1s, filter 0.2s; }
#ride .ss-board:active { transform: scale(0.92); }
#ride .ss-board svg { width: 44px; height: 44px; }
#ride .ss-board b { position: absolute; right: -5px; top: -7px; min-width: 26px; padding: 2px 5px 3px; font-size: 19px; line-height: 1; color: #fff; background: #ff4a6a; border: 2px solid #fff; border-radius: 99px; -webkit-text-stroke: 0; }
#ride .ss-board.none { filter: grayscale(1) brightness(0.7); }
#ride .ss-pws { position: absolute; left: 16px; top: 116px; display: grid; gap: 6px; pointer-events: none; }
#ride .ss-pw { display: grid; grid-template-columns: 32px 104px; align-items: center; gap: 6px; padding: 3px 9px 3px 4px; background: rgba(11, 22, 60, 0.72); border-radius: 99px; animation: rpIn 0.25s; }
#ride .ss-pw.hidden { display: none; }
#ride .ss-pw svg { width: 30px; height: 30px; }
#ride .ss-pw .bar { height: 12px; border-radius: 99px; background: #0b1022; overflow: hidden; border: 2px solid #fff; }
#ride .ss-pw .bar i { display: block; height: 100%; background: #ff4a6a; transform-origin: left center; }
#ride .ss-pw.sneak .bar i { background: #3ae0a0; } #ride .ss-pw.x2 .bar i { background: #ffc23a; } #ride .ss-pw.jet .bar i { background: #ff8a2e; } #ride .ss-pw.board .bar i { background: #4ab8ff; }
#ride .ss-prog { position: absolute; left: 50%; top: 74px; transform: translateX(-50%); width: min(360px, calc(100% - 470px)); display: grid; grid-template-columns: 1fr 28px; align-items: center; gap: 4px 8px; pointer-events: none; }
#ride .ss-prog .track { position: relative; height: 14px; border-radius: 99px; background: rgba(11, 22, 60, 0.8); border: 2px solid #fff; }
#ride .ss-prog .track i { position: absolute; inset: 0 auto 0 0; border-radius: 99px; background: linear-gradient(90deg, #3a9cff, #7fe8ff); }
#ride .ss-prog .track em { position: absolute; top: 50%; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; background: radial-gradient(circle at 50% 58%, #86c0e6 0 42%, #eef0f4 44%); border: 2px solid #0b1022; }
#ride .ss-prog .goal svg { width: 28px; height: 28px; display: block; }
#ride .ss-prog small { grid-column: 1 / -1; display: flex; justify-content: center; align-items: center; gap: 5px; font-weight: 800; font-size: 13px; color: #fff; text-shadow: 0 1px 3px #0b1022, 0 0 2px #0b1022; }
#ride .ss-prog small b { white-space: nowrap; font-variant-numeric: tabular-nums; }
#ride .ss-word { display: inline-flex; gap: 3px; margin-right: 8px; }
#ride .ss-word u { width: 22px; height: 23px; font-size: 15px; line-height: 21px; text-align: center; text-decoration: none; color: #a8b4d8; background: rgba(11, 22, 60, 0.7); border-radius: 6px; -webkit-text-stroke: 0; }
#ride .ss-word u.on { color: #0b1022; background: #ffd25a; animation: rpIn 0.3s; }
#ride .ss-miss { position: absolute; right: 16px; top: 66px; width: 236px; padding: 9px 13px 11px; background: rgba(11, 22, 60, 0.8); border: 3px solid #fff; border-radius: 16px; transform: translateX(120%); opacity: 0; transition: transform 0.35s cubic-bezier(0.2, 1.3, 0.4, 1), opacity 0.3s; pointer-events: none; }
#ride .ss-miss.on { transform: none; opacity: 1; }
#ride .ss-miss h6 { margin: 0 0 5px; font-size: 17px; color: #ffd25a; -webkit-text-stroke: 0; } #ride .ss-miss h6 span { font: 800 11px/1 inherit; font-family: inherit; color: #b8c8f0; margin-left: 4px; }
#ride .ss-miss p, .ss-done li { position: relative; margin: 4px 0 0; padding-left: 23px; font-weight: 800; font-size: 14px; line-height: 1.3; color: #fff; }
#ride .ss-miss p::before, .ss-done li::before { content: ''; position: absolute; left: 0; top: 1px; width: 12px; height: 12px; border: 2px solid #b8c8f0; border-radius: 5px; }
#ride .ss-miss p.done, .ss-done li.done { color: #7dffb8; } #ride .ss-miss p.done::before, .ss-done li.done::before { content: '✓'; border-color: #2ac890; background: #2ac890; color: #fff; font-size: 12px; line-height: 12px; text-align: center; }
.ss-done { list-style: none; width: max-content; max-width: 100%; margin: 8px auto 0; padding: 0; text-align: left; }
#ride .ss-sign { position: absolute; left: 50%; top: 21%; padding: 7px 26px 9px; font-size: clamp(26px, 5vw, 44px); line-height: 1; color: #fff; white-space: nowrap; background: linear-gradient(#2f9cff, #1a5fd8); border: 4px solid #fff; border-radius: 14px; box-shadow: 0 6px 0 rgba(11, 16, 34, 0.5); transform: translateX(-50%); opacity: 0; pointer-events: none; }
#ride .ss-sign.on { animation: ssSign 2.4s ease-out; }
@keyframes ssSign { 0% { transform: translate(-50%, -80px) rotate(-4deg); opacity: 0; } 12% { transform: translate(-50%, 6px) rotate(1deg); opacity: 1; } 18%, 80% { transform: translateX(-50%); opacity: 1; } 100% { transform: translate(-50%, -50px); opacity: 0; } }
#ride .ss-pops { position: absolute; left: 50%; top: 32%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 2px; pointer-events: none; }
#ride .ss-pop { font-size: 30px; color: #fff; -webkit-text-stroke-width: 7px; text-shadow: 0 4px 0 #0b1022; white-space: nowrap; animation: ssPop 1.2s ease-out forwards; }
#ride .ss-pop.gold { color: #ffd25a; } #ride .ss-pop.cyan { color: #7fe8ff; } #ride .ss-pop.bad { color: #ff7a8a; } #ride .ss-pop.pink { color: #ff9ae0; } #ride .ss-pop.green { color: #7dffb8; }
#ride .ss-pop.big { font-size: 40px; }
@keyframes ssPop { 0% { transform: scale(0.4) rotate(-6deg); opacity: 0; } 12% { transform: scale(1.15) rotate(2deg); opacity: 1; } 22% { transform: scale(1) rotate(0); } 70% { transform: translateY(-10px); opacity: 1; } 100% { transform: translateY(-34px); opacity: 0; } }
#ride .ss-center { position: absolute; left: 50%; top: 27%; transform: translate(-50%, -50%); display: grid; place-items: center; gap: 8px; pointer-events: none; text-align: center; }
#ride .ss-big { font-size: clamp(56px, 11vw, 120px); line-height: 1; color: #7fe8ff; -webkit-text-stroke-width: 14px; text-shadow: 0 8px 0 #0b1022; white-space: nowrap; opacity: 0; }
#ride .ss-big.on { opacity: 1; animation: ssBig 0.45s cubic-bezier(0.2, 1.6, 0.4, 1); }
#ride .ss-big.go { color: #ffd25a; } #ride .ss-big.bad { color: #ff7a8a; }
#ride .ss-big.title { font-size: clamp(50px, 10vw, 118px); color: #ffd84a; rotate: -4deg; text-shadow: 0 5px 0 #ff7a1e, 0 13px 0 #0b1022; }
#ride .ss-tag { font-weight: 800; font-size: 18px; color: #fff; padding: 6px 16px; background: #1f6fe0; border: 3px solid #fff; border-radius: 99px; opacity: 0; }
#ride .ss-tag.on { opacity: 1; animation: rpIn 0.4s; }
@keyframes ssBig { from { transform: scale(0.3) rotate(-8deg); opacity: 0; } }
@keyframes ssShake { 20% { transform: translateX(-5px); } 40% { transform: translateX(5px); } 60% { transform: translateX(-3px); } 80% { transform: translateX(3px); } }
#ride .ss-vig { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.4s; }
#ride .ss-vig.red { box-shadow: inset 0 0 140px 40px rgba(255, 40, 80, 0.6); }
#ride .ss-vig.chase { background: linear-gradient(0deg, rgba(255, 60, 90, 0.4), transparent 26%); }
#ride .ss-vig.on { opacity: 1; }
#ride .ss-vig.flash { opacity: 1; transition: none; }
#ride .ss-hint { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); padding: 7px 16px; font-weight: 800; font-size: 15px; color: #fff; background: rgba(11, 22, 60, 0.8); border-radius: 99px; white-space: nowrap; pointer-events: none; }
#ride .ss-hint:empty { display: none; }
#ride .ss-hint kbd { font-family: var(--pix); font-size: 10px; padding: 1px 5px; background: #fff; color: #1b2336; border-radius: 3px; margin: 0 2px; }
#ride .ss-hint .touch { display: none; }
@media (hover: none) and (pointer: coarse) { #ride .ss-hint .keys { display: none; } #ride .ss-hint .touch { display: inline; } }
@media (max-width: 900px) { #ride .ss-prog { width: min(300px, calc(100% - 400px)); } }
@media (max-width: 640px) {
  #ride .ss-stats { top: 56px; left: 10px; padding: 6px 10px 7px 7px; gap: 5px; border-width: 2px; }
  #ride .ss-mult { min-width: 38px; font-size: 21px; } #ride .ss-drops svg { width: 17px; height: 22px; } #ride .ss-drops b { font-size: 23px; } #ride .ss-hearts svg { width: 20px; height: 19px; }
  #ride .ss-pws { top: 136px; left: 10px; } #ride .ss-pw { grid-template-columns: 26px 70px; } #ride .ss-pw svg { width: 25px; height: 25px; }
  #ride .ss-prog { top: 62px; left: auto; right: 12px; transform: none; width: calc(100% - 172px); }
  #ride .ss-miss { top: 118px; right: 10px; width: 200px; } #ride .ss-miss p { font-size: 13px; }
  #ride .ss-to { display: none; } #ride .ss-board { bottom: 74px; width: 62px; height: 62px; }
  #ride .ss-hint { bottom: 78px; left: auto; right: 10px; transform: none; font-size: 12px; max-width: calc(100% - 104px); white-space: normal; text-align: center; }
  #ride .ss-pop { font-size: 23px; } #ride .ss-pop.big { font-size: 29px; }
}
@media (max-height: 480px) { #ride .ss-big { font-size: 58px; } #ride .ss-big.title { font-size: 56px; } #ride .ss-center { top: 38%; } #ride .ss-tag { font-size: 14px; white-space: nowrap; } #ride .ss-sign { top: 30%; font-size: 26px; } #ride .ss-pop.big { font-size: 28px; } #ride .ss-pws { top: 106px; } #ride .ss-board { width: 58px; height: 58px; bottom: 12px; } }
`;

const SAY_GO = ['GO!', 'SHRED!', 'GO GO GO!'];

export function mount(ctx, { el, sfx }) {
  const { THREE } = ctx;
  const geos = [], mats = [], texs = [];
  const track = (x) => { (x.isMaterial ? mats : x.isTexture ? texs : geos).push(x); return x; };
  let disposed = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.4, 420); // near 0.5: precise depth out to the far trains
  const sky = makeSky(THREE, track);
  scene.add(sky.group);
  scene.fog = new THREE.Fog(sky.fog, 85, 200);
  scene.background = sky.fog.clone();

  // ------------------------------------------------ light: one sky, one moon-sun, no shadow maps
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8090c0, 1.8), sun = new THREE.DirectionalLight(0xffffff, 2.5);
  scene.add(hemi, sun);
  const bend = makeBend(THREE);

  const flat = (color, o = {}) => track(bend.apply(new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...o })));
  // glow: colours past 1.0 so the bloom pass picks them up
  const glow = (hex, k = 2.2, o = {}) => track(bend.apply(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), ...o })));
  const BOX = track(shadedBox(THREE)), LONG = track(shadedBox(THREE, 90)), BAR = track(shadedBox(THREE, 10)); // the long ones have joints, so they can bend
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
  snowTex.repeat.set(31, 105); // tiles of 2.9 x 4 m
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(90, 420, 1, 90).rotateX(-Math.PI / 2)), flat(0xdfe8f6, { map: snowTex, roughness: 0.9, flatShading: false }));
  floor.position.z = -190;
  scene.add(floor);
  // three tracks: a bed of ballast, steel rails (static, they run to the horizon)
  // and sleepers that stream past
  const bedMat = flat(0x8a8098, { roughness: 1 }), railMat = flat(0xe4ecfa, { metalness: 0.35, roughness: 0.3, emissive: 0x3a5a88, emissiveIntensity: 0.35 });
  const beds = new THREE.InstancedMesh(LONG, bedMat, 3), rails = new THREE.InstancedMesh(LONG, railMat, 6);
  for (let l = 0; l < 3; l++) {
    const x = (l - 1) * LANE;
    put(beds, l, x, 0.02, -190, 2.05, 0.04, 420);
    put(rails, l * 2, x - 0.72, 0.1, -190, 0.1, 0.1, 420);
    put(rails, l * 2 + 1, x + 0.72, 0.1, -190, 0.1, 0.1, 420);
  }
  beds.frustumCulled = rails.frustumCulled = floor.frustumCulled = false;
  scene.add(beds, rails);
  const dashG = new THREE.Group();
  const SLEEPERS = 165, SL_DZ = 1.2; // out past the fog (185 m), so the far end never blinks as they wrap
  const sleepers = new THREE.InstancedMesh(BOX, flat(0x9a6438, { roughness: 1, vertexColors: true }), SLEEPERS * 3);
  for (let k = 0; k < SLEEPERS; k++) for (let l = 0; l < 3; l++) put(sleepers, k * 3 + l, (l - 1) * LANE, 0.055, 12 - k * SL_DZ, 1.95, 0.07, 0.26);
  sleepers.frustumCulled = false;
  dashG.add(sleepers);
  scene.add(dashG);

  const world = makeWorld({ THREE, scene, sky, hemi, sun, box: BOX, flat, glow, track, put });
  world.reset();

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
  const dropMat = flat(0x1f86ff, { roughness: 0.12, emissive: 0x0a5cff, emissiveIntensity: 0.9 });
  const art = track(graffitiTexture(THREE)), artGeo = [0, 1, 2, 3].map((i) => { // one plane for each piece on the sheet
    const g = track(new THREE.PlaneGeometry(1, 1)), uv = g.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 4);
    return g;
  }), artMat = track(bend.apply(new THREE.MeshBasicMaterial({ map: art, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })));
  const P = {
    shade: pool(BOX, track(bend.apply(new THREE.MeshBasicMaterial({ color: 0x141c48, transparent: true, opacity: 0.3, depthWrite: false }))), 40), // what the trains keep the sun off
    snow: pool(BOX, flat(0xe6eefa, { roughness: 0.9 }), 80),
    gbox: pool(BOX, glow(0xffffff, 1.6), 1100, true),
    vox: pool(BOX, flat(0xffffff, { roughness: 0.5, vertexColors: true }), 2800, true),
    wood: pool(WEDGE, flat(0xf0a050, { roughness: 0.8 }), 8),
    ramp: pool(WEDGE, flat(0x4ab8ff, { roughness: 0.4, emissive: 0x1050a0, emissiveIntensity: 0.35 }), 12),
    steel: pool(BAR, flat(0xffd25a, { metalness: 0.4, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.4 }), 60),
    drop: pool(DROP, dropMat, 200),
    art0: pool(artGeo[0], artMat, 12), art1: pool(artGeo[1], artMat, 12), art2: pool(artGeo[2], artMat, 12), art3: pool(artGeo[3], artMat, 12),
  };
  const ART = [P.art0, P.art1, P.art2, P.art3];
  const PL = Object.values(P);
  const CYAN = new THREE.Color(0x5fe8ff), GOLD = new THREE.Color(0xffc23a);
  const C = (hex) => new THREE.Color(hex);
  const WARM = C(0xffc46a), WARM2 = C(0xffa848), RED_L = C(0xff3a3a), HEAD = C(0xfff0b0);
  const BARK = C(0xa8683a), BARK2 = C(0x8a5230), CUT = C(0xf0c890), LEAF = C(0x2fa06a);
  const COAL = C(0x0c0d10), BULBS = [C(0xff4a6a), C(0xffd25a), C(0x7fe8ff), C(0x7dffb0)], BLACK = C(0x1c1f28), IRON = C(0x2e323e), BRASS = C(0xd8a040), SNOWC = C(0xe2ebf8), DOOR = C(0x3a2418), REDW = C(0xc8283a), WHITE = C(0xf4f4f4), YEL = C(0xffc21a);
  // carriage liveries: maroon, forest green, Sui blue (body, trim)
  const LIVERY = [[C(0xf03a4a), C(0xffd25a)], [C(0x22b878), C(0xffe89a)], [C(0x9a5af0), C(0xffd25a)], [C(0x2f8fe8), C(0xffffff)]];
  const FACE = C(0x7cc8f4), FACE2 = C(0x2c5ea8);
  const STONE = C(0x9aa2c4), STONE_D = C(0x4a5078), STONE_K = C(0xffc23a), TUNNEL = C(0x05060a), DEEP = Array.from({ length: 9 }, (_, k) => C(0x5a6290).multiplyScalar(0.72 ** k));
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

  // pick-ups: each floats and turns in a ring of its own colour, two of each kind
  const KINDS = {
    magnet: [0xff4a6a, [[-0.27, 0.1, 0.2, 0.66, 0xf0283e], [0.27, 0.1, 0.2, 0.66, 0xf0283e], [0, -0.24, 0.74, 0.2, 0xf0283e], [-0.27, 0.48, 0.22, 0.18, 0xffffff], [0.27, 0.48, 0.22, 0.18, 0xffffff]]],
    sneakers: [0x5affb0, [[-0.02, 0.02, 0.34, 0.5, 0xff3a52], [0.18, -0.14, 0.66, 0.26, 0xff3a52], [0.12, -0.31, 0.86, 0.12, 0xffffff], [0.0, 0.3, 0.4, 0.1, 0xffffff], [0.24, 0.02, 0.24, 0.07, 0xffffff]]],
    jet: [0x7fe8ff, [[-0.22, 0.06, 0.3, 0.62, 0x2f8fe8], [0.22, 0.06, 0.3, 0.62, 0x2f8fe8], [-0.22, 0.44, 0.2, 0.16, 0xffffff], [0.22, 0.44, 0.2, 0.16, 0xffffff], [0, 0.08, 0.2, 0.2, 0xffffff], [-0.22, -0.38, 0.18, 0.26, 0xffb02e], [0.22, -0.38, 0.18, 0.26, 0xffb02e]]],
    board: [0x4aa8ff, [[0, 0, 1.2, 0.14, 0x2f8fe8], [-0.66, 0.08, 0.26, 0.13, 0x2f8fe8], [0.66, 0.08, 0.26, 0.13, 0x2f8fe8], [0, -0.1, 1.1, 0.06, 0x9ff0ff]]],
    box: [0xffd25a, [[0, 0, 0.72, 0.72, 0x9a5af0], [0, 0, 0.18, 0.75, 0xffd25a], [0, 0, 0.75, 0.18, 0xffd25a], [0, 0.44, 0.44, 0.16, 0xffd25a]]],
    x2: [0xffd25a, 'tile', ['2×', '#ff8a1e', '#ffe45a']],
    letter: [0xffffff, 'tile', null],
  };
  const pickups = {}, ringGeo = track(new THREE.TorusGeometry(0.78, 0.05, 6, 28));
  const tile = (text, bg, fg) => track(bend.apply(new THREE.MeshBasicMaterial({ map: track(tileTexture(THREE, text, bg, fg)) })));
  const letterMats = [...WORD].map((l, i) => tile(l, ['#ff4a6a', '#ffb02e', '#2ac890', '#2f8fe8'][i]));
  for (const [kind, [hue, parts, words]] of Object.entries(KINDS)) {
    const ring = glow(hue, 1.6), mats1 = {};
    pickups[kind] = [0, 1].map(() => {
      const g = new THREE.Group(), turn = new THREE.Group();
      g.add(turn);
      if (parts === 'tile') { const m = new THREE.Mesh(BOX, words ? (mats1.t ??= tile(...words)) : letterMats[0]); m.scale.set(0.8, 0.8, 0.22); turn.add(m); g.userData.tile = m; } else for (const [x, y, sx, sy, col] of parts) {
        const m = new THREE.Mesh(BOX, (mats1[col] ??= flat(col, { roughness: 0.35, emissive: col, emissiveIntensity: 0.25 })));
        m.position.set(x, y, 0); m.scale.set(sx, sy, kind === 'box' ? (sx > 0.5 && sy > 0.5 ? 0.72 : 0.75) : kind === 'board' ? 0.42 : 0.24);
        turn.add(m);
      }
      g.add(new THREE.Mesh(ringGeo, ring));
      g.userData.turn = turn;
      g.visible = false;
      g.traverse((o) => { o.frustumCulled = false; });
      scene.add(g);
      return g;
    });
  }

  const runner = makeRunner(ctx, { scene, box: BOX, flat, glow, track, isDisposed: () => disposed });
  // the opening: Lofi is hanging Christmas lights on a parked carriage at the depot when the conductor catches him,
  // blows his whistle and gives chase
  const OPEN = 3.9;
  let openT = -1, hung = 0;
  const lerpA = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));

  // ------------------------------------------------ the village at the bottom
  const village = makeVillage(THREE, track, BOX, flat, glow);
  village.visible = false;
  village.traverse((o) => { o.frustumCulled = false; });
  scene.add(village);

  // ------------------------------------------------ particles: snowfall, board spray, sparkles
  // spray and sparkles live in track space (x, y, distance down the run) so they stay behind as Lofi moves on
  function particles(n, size, { grav = 6, ...opts }) {
    const pos = new Float32Array(n * 3), col = opts.vertexColors ? new Float32Array(n * 3) : null;
    for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999;
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(geo, track(bend.apply(new THREE.PointsMaterial({ size, map: dotTex, transparent: true, depthWrite: false, ...opts }))));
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
    <div class="ss-vig red"></div><div class="ss-vig chase"></div>
    <div class="ss-stats">
      <div class="ss-top"><span class="ss-mult">×1</span><span class="ss-drops">${ICON.drop}<b>0</b></span></div>
      <div class="ss-hearts">${ICON.heart}${ICON.heart}${ICON.heart}</div>
    </div>
    <button type="button" class="ss-board" aria-label="Ride a spare snowboard">${ICON.board}<b>2</b></button>
    <div class="ss-pws">${['magnet', 'sneak', 'x2', 'jet', 'board'].map((k) => `<div class="ss-pw ${k} hidden">${ICON[k]}<div class="bar"><i></i></div></div>`).join('')}</div>
    <div class="ss-prog"><div class="track"><i></i><em></em></div><span class="goal">${ICON.house}</span><small><span class="ss-word">${[...WORD].map((l) => `<u>${l}</u>`).join('')}</span><b>0 m</b><span class="ss-to">to the village</span></small></div>
    <div class="ss-miss"></div>
    <div class="ss-sign"></div>
    <div class="ss-pops"></div>
    <div class="ss-center"><div class="ss-big"></div><div class="ss-tag"></div></div>
    <div class="ss-hint"></div>`;
  const q = (sel) => el.querySelector(sel);
  const dropsBox = q('.ss-drops'), dropsEl = q('.ss-drops b'), multEl = q('.ss-mult'), heartsEl = q('.ss-hearts'), hearts = [...heartsEl.querySelectorAll('svg')];
  const boardBtn = q('.ss-board'), boardN = q('.ss-board b'), letters = [...el.querySelectorAll('.ss-word u')], missEl = q('.ss-miss'), signEl = q('.ss-sign');
  const POWERS = { magnet: MAGNET_T, sneak: SNEAK_T, x2: X2_T, jet: JET_T, board: BOARD_T };
  const bars = Object.keys(POWERS).map((k) => ({ k, el: q(`.ss-pw.${k}`), bar: q(`.ss-pw.${k} i`), max: POWERS[k], shown: -1 }));
  const progFill = q('.ss-prog .track i'), progHead = q('.ss-prog .track em'), progLeft = q('.ss-prog small b');
  const progEl = q('.ss-prog'), popsEl = q('.ss-pops'), bigEl = q('.ss-big'), tagEl = q('.ss-tag'), hint = q('.ss-hint'), vigRed = q('.ss-vig.red'), vigChase = q('.ss-vig.chase');
  boardBtn.addEventListener('click', () => { boardBtn.blur(); tap?.(); });
  let missTimer = 0;
  // the three missions, shown as he sets off and again each time one is done
  const showMissions = (s, secs) => {
    missEl.innerHTML = `<h6>MISSIONS <span>each one adds ×1</span></h6>${s.missions.map((m) => `<p class="${m.done ? 'done' : ''}">${m.text}</p>`).join('')}`;
    missEl.classList.add('on');
    clearTimeout(missTimer);
    missTimer = setTimeout(() => missEl.classList.remove('on'), secs * 1000);
  };
  const mission = (s) => { pop(`MISSION DONE! ×${s.base}`, 'green big'); showMissions(s, 3); };
  const sign = (name) => { signEl.textContent = name; signEl.classList.remove('on'); void signEl.offsetWidth; signEl.classList.add('on'); };
  const HINTS = {
    intro: '<span class="keys"><kbd>SPACE</kbd> start · <kbd>←</kbd><kbd>→</kbd> switch tracks · <kbd>↑</kbd> jump · <kbd>↓</kbd> roll · <kbd>ESC</kbd> leave</span><span class="touch">Tap to start · swipe to switch tracks, jump and roll</span>',
    play: '<span class="keys"><kbd>←</kbd><kbd>→</kbd> tracks · <kbd>↑</kbd> jump · <kbd>↓</kbd> roll · <kbd>SPACE</kbd> snowboard</span><span class="touch">swipe to move, jump and roll · double-tap: snowboard</span>',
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
  const FRESH = { drops: -1, hearts: -1, mult: '', boards: -1, letters: -1, chase: null, prog: -1, left: -1 }, shown = { ...FRESH };
  function hud(s) {
    if (s.drops !== shown.drops) { shown.drops = s.drops; dropsEl.textContent = s.drops; }
    if (s.hearts !== shown.hearts) {
      if (shown.hearts > s.hearts) { heartsEl.classList.remove('hurt'); void heartsEl.offsetWidth; heartsEl.classList.add('hurt'); }
      shown.hearts = s.hearts;
      hearts.forEach((h, i) => h.classList.toggle('off', i >= s.hearts));
    }
    for (const b of bars) {
      const v = Math.ceil((s[b.k] / b.max) * 60);
      if (v !== b.shown) { if ((v > 0) !== (b.shown > 0) || b.shown < 0) b.el.classList.toggle('hidden', v <= 0); b.shown = v; b.bar.style.transform = `scaleX(${v / 60})`; }
    }
    const mult = `×${s.mult}`;
    if (mult !== shown.mult) { shown.mult = mult; multEl.textContent = mult; multEl.classList.toggle('hot', s.x2 > 0); multEl.animate([{ transform: 'scale(1.5) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 260 }); }
    if (s.boards !== shown.boards) { shown.boards = s.boards; boardN.textContent = s.boards; boardBtn.classList.toggle('none', !s.boards); }
    if (s.letters !== shown.letters) { shown.letters = s.letters; letters.forEach((l, i) => l.classList.toggle('on', i < s.letters)); }
    const chase = s.guard > 0 && s.z > 60 && !s.finished && !s.dead;
    if (chase !== shown.chase) { shown.chase = chase; vigChase.classList.toggle('on', chase); }
    const prog = Math.round(Math.min(1, s.z / D_END) * 1000);
    if (prog !== shown.prog) { shown.prog = prog; progFill.style.width = `${prog / 10}%`; progHead.style.left = `${prog / 10}%`; }
    const left = Math.max(0, Math.ceil(D_END - s.z));
    if (left !== shown.left) { shown.left = left; progLeft.textContent = `${left} m`; }
  }

  // ------------------------------------------------ events from the rules
  let shake = 0, kick = 0, chain = 0, chainT = 0, sprayDir = 0;
  const dropCol = new THREE.Color(0.25, 0.65, 2.4), goldCol = new THREE.Color(2.4, 1.7, 0.4), iceCol = new THREE.Color(0.5, 1.6, 2.2), fireCol = new THREE.Color(2.4, 1.1, 0.25), greenCol = new THREE.Color(0.4, 2.0, 1.1), pinkCol = new THREE.Color(2.4, 0.5, 0.9);
  const burst = (x, y, d, n, col, spd, vd) => {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, v = spd * (0.4 + Math.random() * 0.8);
      emit(spark, x, y, d, Math.cos(a) * v, Math.random() * spd * 0.9 + 0.5, vd + Math.sin(a) * v, 0.4 + Math.random() * 0.4, col);
    }
  };
  const puff = (s, n, spd) => {
    for (let k = 0; k < n; k++) emit(spray, (s.lx - 1) * LANE + (Math.random() - 0.5) * 0.8, s.y + 0.1, s.z + 0.5 - Math.random(), (Math.random() - 0.5) * spd * 2, 1 + Math.random() * spd, s.v * 60 * (0.3 + Math.random() * 0.5), 0.35 + Math.random() * 0.35);
  };
  const SAY = { magnet: ['MAGNET!', 'pink', pinkCol], sneakers: ['SUPER SNEAKERS!', 'green', greenCol], jet: ['JETPACK!', 'cyan', fireCol], x2: ['DOUBLE SCORE!', 'gold', goldCol], board: ['SNOWBOARD!', 'cyan', iceCol], box: ['', 'gold', goldCol] };
  function event(_, s) {
    const px = (s.lx - 1) * LANE;
    for (let i = 0; i < s.evs.length; i++) {
      switch (s.evs[i]) {
        case 'lane': sprayDir = s.lane > s.lx ? 1 : -1; sfx.tone(260, { dur: 0.06, type: 'triangle', vol: 0.035, slide: 1.4 }); break;
        case 'jump': sfx.whoosh(); if (s.sneak > 0) sfx.tone(300, { dur: 0.22, type: 'square', vol: 0.05, slide: 2.6 }); runner.jump(false); puff(s, 8, 1.5); break;
        case 'ramp': sfx.whoosh(); sfx.tone(420, { dur: 0.25, type: 'triangle', vol: 0.06, slide: 2 }); kick = Math.max(kick, 7); runner.jump(true); puff(s, 10, 2); break;
        case 'land': sfx.tone(150, { dur: 0.12, vol: 0.12, slide: 0.6 }); runner.land(); puff(s, 14, 2.2); break;
        case 'slam': sfx.tone(240, { dur: 0.14, vol: 0.09, slide: 0.4 }); break;
        case 'duck': sfx.tone(320, { dur: 0.12, type: 'triangle', vol: 0.05, slide: 0.5 }); runner.roll(); break;
        case 'board': sfx.goldChime(); kick = Math.max(kick, 4); runner.mount(); pop('SNOWBOARD!', 'cyan big'); burst(px, s.y + 0.3, s.z + 0.4, 26, iceCol, 4, s.v * 60 * 0.8); break;
        case 'jetEnd': sfx.tone(500, { dur: 0.5, type: 'triangle', vol: 0.05, slide: 0.4 }); break;
        case 'bump': sfx.tone(130, { dur: 0.1, vol: 0.12 }); shake = Math.max(shake, 0.4); runner.knock(0.7); break;
        case 'stumble': sfx.buzz(); pop('STUMBLE!', 'bad'); sfx.tone(2300, { dur: 0.22, type: 'square', vol: 0.03, slide: 1.05, delay: 0.1 }); break;
        case 'mission': sfx.fanfare(); mission(s); break;
        case 'letter': sfx.goldChime(); pop(WORD.slice(0, s.letters).padEnd(WORD.length, '·').split('').join(' '), 'gold big'); burst(px, s.y + 1, s.z + 0.5, 20, goldCol, 4, s.v * 60 * 0.8); break;
        case 'word': sfx.fanfare(); pop('LOFI! +1000', 'gold big'); break;
        case 'hit':
          sfx.buzz(); sfx.thud();
          shake = 0.8; runner.knock(1); kick = -4;
          flash(vigRed);
          pop(s.hitType === 'caught' ? 'GOT YOU!' : s.hitType === 'train' ? 'TRAIN!' : 'OUCH!', 'bad');
          burst(px, s.y + 1, s.z, 16, iceCol, 4, s.v * 60 * 0.5);
          break;
        case 'horn': sfx.tone(233, { dur: 0.7, type: 'sawtooth', vol: 0.035 }); sfx.tone(294, { dur: 0.7, type: 'sawtooth', vol: 0.03 }); break;
        case 'crash': sfx.boom(); shake = 1; runner.crash(); big('CAUGHT!', 'bad'); puff(s, 40, 4); break;
        case 'shield': sfx.boom(); sfx.goldChime(); shake = 0.5; runner.lose(); pop('BOARD SAVED YOU!', 'cyan big'); burst(px, s.y + 0.8, s.z + 1, 40, iceCol, 6, s.v * 60 * 0.6); break;
        case 'drop':
          chain = chainT > 0 ? chain + 1 : 0;
          chainT = 0.7;
          sfx.chime(chain % 15);
          burst(s.dropX, s.dropY, s.dropZ, 6, s.x2 > 0 ? goldCol : dropCol, 2.2, s.v * 60 * 0.9);
          dropsBox.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 180 });
          break;
        case 'power': {
          sfx.goldChime(); kick = Math.max(kick, s.power === 'jet' ? 9 : 5);
          const [text, cls, col] = SAY[s.power];
          pop(s.power === 'box' ? s.prizeText : text, `${cls} big`);
          if (s.power === 'jet') sfx.whoosh();
          burst(px, s.y + 1, s.z + 0.5, 26, col, 4, s.v * 60 * 0.8);
          break;
        }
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
    const Z = facing ? (dz) => zf - dz : (dz) => zf - ENG + dz;
    const V = (col, px, py, dz, sx, sy, sz) => addc(P.vox, col, x + px, py, Z(dz), sx, sy, sz);
    const L = (col, px, py, dz, sx, sy, sz) => addc(P.gbox, col, x + px, py, Z(dz), sx, sy, sz);
    V(REDW, 0, 0.8, 0.15, 2.0, 0.32, 0.3); // buffer beam and buffers
    for (const sx of [-0.7, 0.7]) V(BLACK, sx, 0.8, -0.05, 0.22, 0.22, 0.2);
    if (facing) for (const sx of [-0.6, 0.6]) { V(IRON, sx, 1.12, 0.12, 0.42, 0.42, 0.2); L(HEAD, sx, 1.12, 0.0, 0.32, 0.32, 0.08); } // big lamps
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
  }
  // the rest of the rolling stock, each CAR_L long with its top near TRAIN_H so the roofs
  // stay runnable: coaches, box vans, clean-water tank wagons, open trucks heaped with
  // presents or logs, and the brake van that ends a train
  const WL = CAR_L - 0.4;
  const PLANKS = [C(0xc8683a), C(0x5a9a5a), C(0xe09a4a)], COACH = [C(0xe8384a), C(0x22a86a), C(0x2f8fe8), C(0xffa62e), C(0x8a5af0)], TANKC = [C(0x9fe0ff), C(0xf4f8ff)], PANE = C(0x6cc4f8), CREAM = C(0xfff2dc);
  // a piece of graffiti on both sides of a wagon
  const paint = (id, x, y, zc, w, h) => { const m = ART[id % 4]; for (const s of [-1, 1]) add(m, x + s * 1.02, y, zc, w, h, 1, 0, s * Math.PI / 2, 0); };
  const GIFT = [C(0xe0283a), C(0x2aa860), C(0xffd25a), C(0x7a4ae0), C(0x2f8fe8)];
  const W = (col, x, y, z, sx, sy, sz) => addc(P.vox, col, x, y, z, sx, sy, sz);
  function underframe(x, zf) {
    W(BLACK, x, 0.45, zf - WL / 2, 1.7, 0.36, WL - 0.4);
    for (const dz of [1.0, WL - 1.0]) W(IRON, x, 0.28, zf - dz, 2.0, 0.42, 1.1); // bogies
    for (const z of [zf + 0.05, zf - WL - 0.05]) for (const sx of [-0.65, 0.65]) W(BLACK, x + sx, 0.62, z, 0.22, 0.22, 0.2); // buffers
  }
  function tailLamps(x, z) { for (const sx of [-0.6, 0.6]) addc(P.gbox, RED_L, x + sx, 1.1, z, 0.18, 0.18, 0.06); }
  function coach(x, zf, id) {
    const c = COACH[id % 5], zc = zf - WL / 2;
    underframe(x, zf);
    W(c, x, 1.35, zc, 1.94, 1.5, WL); W(CREAM, x, 2.2, zc, 1.9, 0.6, WL); W(c, x, 2.52, zc, 2.0, 0.12, WL + 0.1); W(SNOWC, x, 2.6, zc, 1.7, 0.08, WL - 0.5);
    W(WHITE, x, 0.86, zc, 1.99, 0.12, WL + 0.04);
    for (const z of [zf + 0.01, zf - WL - 0.01]) { // the ends: a door between two windows
      W(IRON, x, 1.45, z, 0.62, 1.6, 0.06);
      for (const sx of [-0.62, 0.62]) addc(night ? P.gbox : P.vox, night ? WARM : PANE, x + sx, 1.95, z, 0.4, 0.52, 0.07);
    }
    const arty = id % 3 === 0;
    for (let j = 0; j < 5; j++) { const z = zf - 0.9 - j * ((WL - 1.8) / 4); for (const sx of [-0.975, 0.975]) addc(night ? P.gbox : P.vox, night ? ((id + j) % 3 ? WARM : WARM2) : PANE, x + sx, 2.0, z, 0.05, arty ? 0.4 : 0.6, 0.9); }
    if (arty) paint(id >> 1, x, 1.28, zc, 4.6, 1.15);
  }
  function van(x, zf, id) {
    const c = PLANKS[id % 3], zc = zf - WL / 2;
    underframe(x, zf);
    W(c, x, 1.55, zc, 1.9, 1.9, WL); W(IRON, x, 2.53, zc, 2.0, 0.12, WL + 0.1); W(SNOWC, x, 2.6, zc, 1.7, 0.08, WL - 0.5);
    paint(id + 1, x + 0, 1.5, zc, 5.2, 1.3);
    for (const s of [-1, 1]) { W(YEL, x, 1.55 + s * 0.75, zf + 0.01, 1.7, 0.14, 0.06); W(BLACK, x + s * 0.5, 1.55, zf + 0.01, 0.12, 1.5, 0.05); }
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
    } else { // logs, stacked
      for (const [y, n] of [[1.6, 3], [2.05, 3], [2.42, 2]]) for (let k = 0; k < n; k++) { const lx = x + (k - (n - 1) / 2) * 0.56; W(k % 2 ? BARK : BARK2, lx, y, zc, 0.5, 0.42, WL - 0.3); W(CUT, lx, y, zf - 0.13, 0.36, 0.3, 0.04); }
      W(SNOWC, x, 2.66, zc, 1.0, 0.06, WL - 0.6);
    }
  }
  function brakeVan(x, zf, lampNear) {
    const zc = zf - WL / 2, red = REDW;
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
  let night = false; // lamps lit behind the windows
  // a train: rolling in, an engine leads the wagons with a brake van on the end;
  // parked, it's wagons only, tail lamps on the end you meet
  function train(o, near, len) {
    const liv = LIVERY[o.id % LIVERY.length], n = Math.max(1, Math.round(len / CAR_L));
    add(P.shade, o.x + 1.5, 0.17, near - len / 2, 1.5, 0.01, len - 0.4);
    add(P.shade, o.x, 0.175, near + 0.35, 2.0, 0.01, 0.7);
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
    night = placeAt(vz + 40) > 0;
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
          for (const sx of [-0.8, 0.8]) { addc(P.vox, IRON, o.x + sx, BLOCK_H / 2, zc, 0.16, BLOCK_H, 0.16); addc(P.vox, IRON, o.x + sx, 0.16, zc, 0.5, 0.14, BLOCK_D * 0.8); }
          for (let r = 0; r < 2; r++) for (let j = 0; j < 5; j++) addc(P.vox, (j + r) % 2 ? WHITE : REDW, o.x - 0.76 + j * 0.38, BLOCK_H - 0.22 - r * 0.46, zc + 0.06, 0.38, 0.36, 0.12);
          for (const sx of [-0.8, 0.8]) addc(P.gbox, WARM2, o.x + sx, BLOCK_H + 0.12, zc, 0.24, 0.24, 0.2);
          add(P.snow, o.x, BLOCK_H - 0.01, zc + 0.04, 1.86, 0.09, 0.22);
          add(P.shade, o.x + 0.3, 0.17, zc, 1.9, 0.01, 0.9);
          break;
        }
        case 'log': // a pine across the whole line: jump it
          addc(P.vox, BARK, 0, LOG_H / 2 + 0.05, zc, 8.0, LOG_H * 0.86, LOG_D * 0.86);
          for (let k = 0; k < 5; k++) addc(P.vox, BARK2, -3.2 + k * 1.6, LOG_H / 2 + 0.05, zc, 0.22, LOG_H * 0.94, LOG_D * 0.94);
          for (const sx of [-1, 1]) { addc(P.vox, CUT, sx * 4.02, LOG_H / 2 + 0.05, zc, 0.06, LOG_H * 0.8, LOG_D * 0.8); addc(P.vox, BARK, sx * 4.06, LOG_H / 2 + 0.05, zc, 0.04, 0.26, 0.26); }
          for (const [x, w] of [[-2.6, 0.62], [-0.7, 0.5], [0.9, 0.56], [2.9, 0.66]]) { addc(P.vox, LEAF, x, LOG_H + 0.2, zc - 0.1, w, 0.42, w, 0, x, 0); add(P.snow, x, LOG_H + 0.44, zc - 0.1, w * 0.8, 0.09, w * 0.8, 0, x, 0); }
          add(P.snow, 0, LOG_H + 0.0, zc, 7.6, 0.1, LOG_D * 0.5);
          add(P.shade, 0.3, 0.17, zc, 8.4, 0.01, 1.3);
          break;
        case 'arch': { // a high barrier: roll under its striped beam
          const full = o.lane < 0, w = full ? 8.6 : 2.0, x = o.x, ph = ARCH_Y + 0.75;
          for (const sx of [-1, 1]) {
            addc(P.vox, IRON, x + sx * (w / 2 - 0.1), ph / 2, zc, 0.2, ph, 0.2);
            addc(P.gbox, RED_L, x + sx * (w / 2 - 0.1), ph + 0.12, zc, 0.2, 0.2, 0.2);
          }
          const nS = full ? 14 : 4;
          for (let j = 0; j < nS; j++) addc(P.vox, j % 2 ? BLACK : YEL, x - w / 2 + (j + 0.5) * (w / nS), ARCH_Y + 0.36, zc, w / nS, 0.56, 0.22);
          if (!full) for (const sx of [-0.4, 0.4]) addc(P.vox, WHITE, x + sx, ARCH_Y + 0.86, zc, 0.5, 0.3, 0.1);
          add(P.shade, x + 0.2, 0.17, zc, w, 0.01, 0.8);
          add(P.snow, x, ARCH_Y + 0.68, zc, w, 0.1, 0.3);
          break;
        }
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
      const mouth = vz + 3;
      for (let k = 0; k < 9; k++) { // rings of masonry, darker the deeper they go, closed off at the far end
        const z = mouth + 2.2 + k * 4.4, col = DEEP[k];
        for (const sx of [-1, 1]) { addc(P.vox, col, sx * 4.5, 2.9, z, 1.1, 5.8, 4.4); addc(P.vox, DEEP[Math.max(0, k - 1)], sx * 3.86, 2.9, z - 1.9, 0.3, 5.8, 0.5); }
        addc(P.vox, col, 0, 5.95, z, 9.8, 0.7, 4.4); addc(P.vox, DEEP[Math.max(0, k - 1)], 0, 5.5, z - 1.9, 7.8, 0.3, 0.5);
        addc(P.vox, col, 0, 0.0, z, 8, 0.06, 4.4);
      }
      addc(P.vox, TUNNEL, 0, 3, mouth + 34, 10, 7, 0.6);
      // the conductor's own engine waits in the dark with its lamps lit
      tankEngine(0, vz + 19 + ENG, LIVERY[3], false, 1, false);
      for (const sx of [-0.6, 0.6]) { addc(P.vox, IRON, sx, 1.12, vz + 18.9, 0.46, 0.46, 0.2); addc(P.gbox, HEAD, sx, 1.12, vz + 18.78, 0.34, 0.34, 0.08); }
      for (const sx of [-1, 1]) {
        addc(P.vox, STONE, sx * 4.75, 3.3, mouth - 0.3, 1.5, 6.6, 1.2); // the portal's piers
        for (let k = 0; k < 5; k++) addc(P.gbox, WARM2, sx * 3.92, 3.7, mouth + 2.6 + k * 4.4, 0.14, 0.4, 0.3); // lamps inside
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
    for (const k in pickups) pickups[k].n = 0;
    for (let i = 0; i < s.items.length; i++) {
      const it = s.items[i];
      if (it.got) continue;
      const dz = it.z - vz;
      if (dz < -8 || dz > 190) continue;
      if (it.k === 'drop') {
        let x = it.x, y = it.y;
        if (s.magnet > 0 && dz < 16 && dz > -1 && Math.abs(y - py) < 5) { const k = 1 - Math.max(0, dz) / 16, k2 = k * k; x += (px - x) * k2; y += (py + 0.9 - y) * k2; }
        add(P.drop, x, y + 0.05 + Math.sin(t * 3 + it.z * 0.4) * 0.07, -dz, 1.05, 1.05, 1.05, 0, t * 3.4 - it.z * 0.25, 0); // a wave runs down the line of them
      } else {
        const list = pickups[it.k], g = list[list.n++];
        if (!g) continue;
        g.visible = true;
        g.position.set(it.x, it.y + 0.25 + Math.sin(t * 2.4 + it.id) * 0.12, -dz);
        g.userData.turn.rotation.y = it.k === 'letter' || it.k === 'x2' ? Math.sin(t * 2.2) * 0.5 : t * 2.2;
        if (it.k === 'letter') g.userData.tile.material = letterMats[Math.min(WORD.length - 1, s.letters)];
      }
    }
    for (const k in pickups) for (let i = pickups[k].n; i < 2; i++) pickups[k][i].visible = false;
    for (let i = 0; i < PL.length; i++) {
      const m = PL[i], n = m.userData.n;
      m.count = n;
      m.visible = n > 0;
      if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    }
  }

  // ------------------------------------------------ the camera, and each frame
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), chasePos = new THREE.Vector3(), chaseLook = new THREE.Vector3(), showPos = new THREE.Vector3(), showLook = new THREE.Vector3();
  let chaseX = 0, camY = 0, blend = 0, crane = 0, roll = 0, startT = -1, emitAcc = 0, sparkAcc = 0, lastPhase = '', place = 0;
  const ease = (k) => k * k * (3 - 2 * k);

  function update(dt, t, s, phase, a = 1) {
    // draw between the last two fixed steps (a is how far into the next one this frame is),
    // so the run glides at 60, 120 or 144 Hz alike
    const playing = phase === 'play' && !s.done, atDepot = phase === 'intro' || phase === 'opening';
    const k = playing ? a : 1;
    const vz = s.zPrev + (s.z - s.zPrev) * k;
    const px = (s.lxPrev + (s.lx - s.lxPrev) * k - 1) * LANE, py = s.yPrev + (s.y - s.yPrev) * k;
    const speedK = Math.max(0, Math.min(1, (s.v - V0) / (V1 - V0)));
    sky.aurora.material.uniforms.uT.value = t;
    bend.u.value.x = Math.sin(vz * 0.0065) * 0.00075 * Math.min(1, vz / 120); // the line sways as he goes

    world.update(vz, t);
    const sunZ = world.sunZ;
    snowTex.offset.y = (vz / 4) % 1;
    dashG.position.z = vz % SL_DZ;
    village.visible = D_END - vz < 260;
    if (village.visible) village.position.z = vz - D_END;
    drawTrack(s, vz, t, px, py, k);
    if (atDepot) runner.pose(dt, t, phase === 'opening' ? openT : 0);
    else runner.update(dt, t, s, { px, py, playing, a: k });
    const now = placeAt(vz);
    if (playing && now !== place) { place = now; sign(PLACES[now]); }

    // ---- particles
    const dir = s.lane - s.lx;
    if (playing && !s.air && !s.dead) { // snow off his heels, more of it when he cuts across
      emitAcc += dt * (22 + speedK * 40 + (sprayDir ? 60 : 0) + (runner.rolling ? 60 : 0));
      while (emitAcc >= 1) {
        emitAcc -= 1;
        emit(spray, px + (Math.random() - 0.5) * 0.5, py + 0.12, vz - 0.4, (Math.random() - 0.5) * 1.6 - sprayDir * 2.5, 0.8 + Math.random() * 1.6, s.v * 60 * (0.35 + Math.random() * 0.3), 0.3 + Math.random() * 0.3);
      }
    }
    if (Math.abs(dir) < 0.05) sprayDir = 0;
    if (playing) { // sparks off a rail, light off the board, fire from the jetpack, green from the sneakers
      const col = s.jet > 0 ? fireCol : s.grind ? goldCol : s.board > 0 ? iceCol : s.sneak > 0 ? greenCol : null;
      sparkAcc += col ? dt * (s.jet > 0 ? 90 : s.grind ? 60 : 34) : 0;
      while (sparkAcc >= 1) {
        sparkAcc -= 1;
        if (s.jet > 0) emit(spark, px + (Math.random() < 0.5 ? -0.2 : 0.2), py + 0.6, vz - 0.9, (Math.random() - 0.5) * 0.8, -3 - Math.random() * 3, s.v * 60 * 0.75 - 3, 0.3 + Math.random() * 0.25, col);
        else emit(spark, px + (Math.random() - 0.5) * 0.4, py + 0.12, vz - 0.3, (Math.random() - 0.5) * (s.grind ? 3 : 0.8), 0.6 + Math.random() * (s.grind ? 2.4 : 1), s.v * 60 * 0.5, 0.25 + Math.random() * 0.3, col);
      }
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
    const lineOn = playing ? Math.max(0, speedK - 0.25) * 0.5 + Math.max(0, kick) * 0.06 + (s.jet > 0 ? 0.4 : 0) : 0;
    lines.material.opacity += (lineOn - lines.material.opacity) * Math.min(1, dt * 4);
    lines.visible = lines.material.opacity > 0.01;
    if (lines.visible) {
      const len = 1.5 + speedK * 3;
      lines.position.y = camY;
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

    // ---- camera: in front of Lofi on the title, behind him while he runs
    // (after reaching the village it stays behind and cranes up over the square)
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
      if (at(1.45)) { sfx.tone(2200, { dur: 0.5, type: 'square', vol: 0.045, slide: 0.9 }); runner.hop(0.35); }
      if (at(2.15)) { big('RIDE!', 'go'); sfx.whoosh(); puff(s, 14, 2); }
      if (at(3.4)) big('');
    }
    const overVillage = phase === 'result' && s.finished, dead = s.dead;
    blend = Math.max(0, Math.min(1, blend + ((phase === 'play' && !s.done) || overVillage || dead ? dt * 1.4 : -dt * 0.6)));
    crane = overVillage ? Math.min(1, crane + dt * 0.35) : Math.max(0, crane - dt);
    const cr = ease(crane);
    chaseX += (px * 0.72 - chaseX) * Math.min(1, dt * 7);
    camY += ((s.jet > 0 || py > 6 ? py : Math.min(py, s.gh + 1.2) * 0.86 + py * 0.14) - camY) * Math.min(1, dt * 7);
    chasePos.set(chaseX, 3.55 + camY * 0.94 + cr * 4.5, 5.9 + cr * 5 - (dead ? 0.8 : 0));
    chaseLook.set(chaseX * 1.05, 1.35 + camY * (py > 5 ? 0.86 : 0.9), -7.5 - cr * 14);
    // the sun is behind the camera while he runs; at the depot the camera is on the other side, so it is too
    const turned = phase === 'intro' ? 0 : phase === 'opening' ? Math.max(0, Math.min(1, (openT - 2) / 1.6)) : 1;
    sun.position.z = sunZ * (turned * 2 - 1);
    const orb = 0.95 + Math.sin(t * 0.3) * 0.22;
    showPos.set(px + Math.sin(orb) * 4.5, 1.9 + py * 0.6, -Math.cos(orb) * 4.5);
    showLook.set(px, 1.5 + py * 0.6, 0);
    const e = ease(blend);
    camPos.lerpVectors(showPos, chasePos, e);
    camLook.lerpVectors(showLook, chaseLook, e);
    shake = Math.max(0, shake - dt * 1.7);
    const sh = shake * shake * 0.22;
    camera.position.set(camPos.x + Math.sin(t * 71) * sh, camPos.y + Math.sin(t * 83) * sh, camPos.z);
    if (phase === 'opening') {
      // in front of Lofi at the carriage, round to see the conductor, then up and over the pair of them to the chase
      const k1 = (openT - 2.0) / (OPEN - 2.0), e2 = k1 <= 0 ? 0 : ease(Math.min(1, k1));
      const ang = 0.42 + (Math.PI - 0.42) * e2, r = 4.4 + (5.9 - 4.4) * e2;
      camera.position.set(Math.min(3.3, Math.sin(ang) * r), 2.0 + 1.55 * e2 + Math.sin(e2 * Math.PI) * 0.9, -Math.cos(ang) * r); // never out through the tunnel's wall
      const lookC = openT < 0.8 ? 0 : openT < 1.9 ? Math.min(1, (openT - 0.8) / 0.4) : Math.max(0, 1 - (openT - 1.9) / 0.4);
      camLook.set(lerpA(-0.4, 0.4, lookC), 1.4 + 0.1 * lookC, lerpA(0.4, 4.0, lookC));
      camLook.lerp(chaseLook, e2);
    }
    camera.lookAt(camLook);
    roll += ((playing ? -dir * 0.035 + bend.u.value.x * 40 : 0) - roll) * Math.min(1, dt * 6);
    camera.rotateZ(roll);
    kick += (0 - kick) * Math.min(1, dt * 2.5);
    const tall = Math.max(0, 1 - camera.aspect); // a phone held upright sees all three tracks
    camera.fov = 58 + speedK * 9 * e + kick + tall * 26 + (s.jet > 0 ? 4 : 0);
    sky.group.position.copy(camera.position);

    // ---- the HUD
    hud(s);
    progEl.style.visibility = atDepot ? 'hidden' : '';
    setHint(phase === 'intro' ? 'intro' : phase === 'play' && vz < 170 ? 'play' : 'result');
    if (chainT > 0) chainT -= dt;
    if (startT >= 0 && phase === 'play') {
      startT += dt;
      if (startT < 0.8) big('READY?', '');
      else if (startT < 1.5) big(SAY_GO[lastGo], 'go');
      else { big(''); startT = -1; }
    }
    if (phase === 'result') { big(''); startT = -1; missEl.classList.remove('on'); }
  }

  let lastGo = 0, tap = null;
  return {
    scene, camera,
    upright: true, // a phone can be held either way
    doubleTap: true, // on a phone, a tap is not a jump: swipes steer, two taps call the snowboard (src/game/rides/runtime.js)
    onTap(f) { tap = f; },
    preroll() { openT = 0; startT = -1; return OPEN; },
    intro() {
      big('SUI SURFERS', 'title');
      tag('Dodge the trains, run the roofs, outrun the conductor!');
      setHint('intro');
    },
    start(s) {
      tag('');
      big('');
      popsEl.innerHTML = '';
      clearParticles(spray);
      clearParticles(spark);
      clearParticles(steam);
      world.reset();
      runner.reset();
      Object.assign(shown, FRESH);
      for (const b of bars) b.shown = -1;
      shake = 0; kick = 0; chain = 0; blend = 0; crane = 0; chaseX = 0; camY = 0; roll = 0; place = 0;
      showMissions(s, 8);
      lastGo = Math.floor(Math.random() * SAY_GO.length);
      startT = 0;
      hung = 13; // every light is up by the time he's caught
      hud(s);
    },
    event,
    summary(s) {
      const end = s.finished ? `made it to the village with ${'♥'.repeat(s.hearts)}` : `caught at ${Math.floor(s.dist)} m`;
      const done = s.missions.filter((m) => m.done).length;
      return `<p class="rr-line"><b style="color:#7fe8ff">${s.drops}</b> Sui drops · best multiplier <b style="color:#ffd25a">×${s.base}</b> · letters <b style="color:#ffd25a">${s.letters}/${WORD.length}</b><br>${end} · missions ${done}/3</p><ul class="ss-done">${s.missions.map((m) => `<li class="${m.done ? 'done' : ''}">${m.text}</li>`).join('')}</ul>`;
    },
    update,
    dispose() {
      disposed = true;
      el.innerHTML = '';
      style.remove();
      runner.dispose();
      clearTimeout(missTimer);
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
