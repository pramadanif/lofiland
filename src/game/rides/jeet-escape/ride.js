// Jeet Escape, the ride: the mountain prison as a voxel diorama, seen from
// above at an angle. Stone-and-ice rooms with torches and moonlit windows,
// penguin guards waddling their rounds with their torch cones lit on the
// floor, crates, keys, doors, gates, levers, vents, searchlights, and the
// big FREEDOM door. The rules are in rules.js; this draws them and runs the
// HUD. One room's static geometry is built when Jeet walks in and thrown
// away when he leaves; the characters and props are built once per ride.
import game, { LEVELS, ENTER, CLEAR, END, lit, nearest, BASE, TIME_MAX, CLEAN, CATCH } from './rules.js';
import { jeetParts, penguinParts, crateGeo, keyGeo, doorGeo, gateGeo, leverParts, ventGeo, searchlightParts, bubbleCanvas, signCanvas, drawJeetFace } from './art.js';

export { game };

const TILE = 2;
const KEY_HEX = { a: 0xff4a5a, b: 0x3d8bff, c: 0xffd25a };
const KEY_CSS = { a: '#ff4a5a', b: '#3d8bff', c: '#ffd25a' };
const KEY_NAME = { a: 'red', b: 'blue', c: 'gold' };
const SAY = {
  intro: ['Psst. Get me out of here.', 'I only sold a little bit early...'],
  go: ['Okay. Act natural.', 'Nobody saw nothing.', 'Sell high, sneak low.', 'Just a humble jeet, passing through.', 'Shhh. Stealth mode.'],
  key: ['Shiny! Mine now.', 'A key! Bullish.', 'Into the pocket it goes.'],
  door: ['Open sesame!', 'Door: unlocked.', 'After you. No, after me.'],
  lever: ['*clunk*', 'Pulled it. Like a rug.', 'Ooh, what did that do?'],
  power: ['Lights out, disco over.', 'Who turned off the lights? Me.'],
  vent: ['Wheee!', 'Vent-ure capital!', 'Cozy in here.'],
  push: ['Hnngh!', 'Heavy bags...', 'Crate expectations.'],
  seen: ['UH OH.', 'I was just leaving!', 'Not financial advice!', 'Paper hands...'],
  sleeper: ['Oops. Loud feet.', 'Sorry! Go back to sleep?'],
  caught: ['Back to square one.', 'Again. From the top.', 'Okay okay, sneakier.', 'Diamond hands this time.'],
  room: ['Next!', 'Easy money.', 'We are so back.', 'Too easy.'],
  escape: ['FREEDOM! WAGMI!', 'Smell that fresh air!'],
  sneak: ['Shhh... tiptoe...', 'Tiny steps. Tiny steps.'],
  time: ["Time's up! Back to the cell..."],
};
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const say = (k) => { const a = SAY[k]; return a[Math.floor(Math.random() * a.length)]; };

const CSS = `
#ride .je-wipe { position: absolute; inset: 0; z-index: -1; background: #070b18; opacity: 0; pointer-events: none; }
#ride .je-top { position: absolute; left: 18px; top: 18px; display: flex; flex-direction: column; gap: 7px; min-width: 214px; padding: 10px 12px; background: rgba(11, 16, 34, 0.82); border: 2px solid #0b1022; border-radius: 14px; box-shadow: 0 0 0 2px var(--rc), 0 8px 18px rgba(0, 0, 0, 0.35); }
#ride .je-room { display: flex; align-items: baseline; gap: 8px; white-space: nowrap; }
#ride .je-room .no { font-family: 'Lilita One', sans-serif; font-size: 14px; letter-spacing: 0.06em; padding: 2px 9px; border-radius: 8px; background: var(--rc); color: #fff; -webkit-text-stroke: 3px #0b1022; paint-order: stroke fill; }
#ride .je-room b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 20px; color: #fff; -webkit-text-stroke: 4px #0b1022; paint-order: stroke fill; }
#ride .je-pips { display: flex; gap: 4px; }
#ride .je-pips i { width: 22px; height: 10px; border-radius: 99px; background: #22305a; border: 2px solid #0b1022; }
#ride .je-pips i.done { background: var(--ra); }
#ride .je-pips i.cur { background: var(--rc); animation: jePulse 0.9s infinite alternate; }
#ride .je-inv { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-weight: 800; font-size: 13px; color: #a9b8d8; }
#ride .je-keys { display: flex; align-items: center; gap: 4px; min-height: 18px; }
#ride .je-keys em { font-style: normal; color: #6a7898; }
#ride .je-keys svg { width: 30px; height: 16px; filter: drop-shadow(0 2px 0 #0b1022); animation: jePop 0.35s cubic-bezier(0.2, 1.6, 0.4, 1); }
#ride .je-inv .ct b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: 18px; color: #fff; margin-left: 4px; }
#ride .je-inv .ct.hot b { color: #ff7a8a; }
#ride .je-buddy { position: absolute; left: 18px; top: 150px; display: flex; align-items: flex-start; gap: 10px; pointer-events: none; }
#ride .je-buddy canvas { width: 72px; height: 72px; image-rendering: pixelated; background: radial-gradient(circle, #e07a1a, #3a1c08 78%); border: 3px solid #0b1022; border-radius: 16px; box-shadow: 0 0 0 2px var(--ra); }
#ride .je-buddy.sweat canvas { animation: jeShake 0.12s infinite; }
#ride .je-say { position: relative; max-width: 230px; margin-top: 8px; padding: 8px 12px; font-weight: 800; font-size: 14px; line-height: 1.3; color: #1b2336; background: #fff; border: 3px solid #0b1022; border-radius: 14px; box-shadow: 0 4px 0 #0b1022; opacity: 0; transform: scale(0.8); transform-origin: left center; transition: opacity 0.2s, transform 0.2s; }
#ride .je-say::before { content: ''; position: absolute; left: -12px; top: 12px; border: 8px solid transparent; border-right-color: #0b1022; }
#ride .je-say.pop { opacity: 1; transform: scale(1); }
#ride .je-map { position: absolute; right: 16px; top: 64px; padding: 8px; background: rgba(11, 16, 34, 0.82); border: 2px solid #0b1022; border-radius: 14px; box-shadow: 0 0 0 2px #6a4a2a; }
#ride .je-map canvas { display: block; width: 182px; image-rendering: pixelated; border-radius: 6px; }
#ride .je-map small { display: flex; justify-content: space-between; margin-top: 5px; font-weight: 800; font-size: 11px; color: #a9b8d8; }
#ride .je-map small i { font-style: normal; color: var(--ra); }
#ride .je-center { position: absolute; left: 50%; top: 32%; transform: translate(-50%, -50%); display: grid; place-items: center; pointer-events: none; text-align: center; }
#ride .je-bang { grid-area: 1 / 1; font-family: 'Lilita One', sans-serif; font-size: 130px; line-height: 1; color: #ffd25a; -webkit-text-stroke: 10px #0b1022; paint-order: stroke fill; text-shadow: 6px 6px 0 #0b1022; opacity: 0; transform: scale(0.4); }
#ride .je-bang.on { opacity: 1; animation: jeBang 0.18s ease-out infinite alternate; }
#ride .je-msg { grid-area: 1 / 1; display: flex; flex-direction: column; align-items: center; opacity: 0; white-space: nowrap; }
#ride .je-msg.on { opacity: 1; animation: jeIn 0.35s cubic-bezier(0.2, 1.4, 0.4, 1); }
#ride .je-msg b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: clamp(40px, 7vw, 70px); color: #fff; -webkit-text-stroke: 8px #0b1022; paint-order: stroke fill; text-shadow: 5px 5px 0 #0b1022; }
#ride .je-msg span { font-family: 'Lilita One', sans-serif; font-size: 18px; letter-spacing: 0.08em; color: var(--ra); -webkit-text-stroke: 4px #0b1022; paint-order: stroke fill; }
#ride .je-msg em { font-style: normal; margin-top: 6px; padding: 5px 14px; font-weight: 800; font-size: 15px; color: #fff; background: rgba(11, 16, 34, 0.8); border-radius: 99px; }
#ride .je-msg.title b { font-size: clamp(48px, 9vw, 92px); color: var(--rc); }
#ride .je-caught { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; opacity: 0; background: repeating-conic-gradient(from 0deg at 50% 42%, rgba(255, 210, 90, 0.2) 0deg 5deg, transparent 5deg 13deg), radial-gradient(circle at 50% 42%, rgba(255, 80, 100, 0.3), rgba(11, 16, 34, 0.7) 72%); }
#ride .je-caught.on { animation: jeCaught 1.3s ease-out forwards; }
#ride .je-caught div { display: flex; flex-direction: column; align-items: center; transform: translateY(-8vh) rotate(-5deg); }
#ride .je-caught b { font-family: 'Lilita One', sans-serif; font-weight: 400; font-size: clamp(58px, 11vw, 124px); line-height: 1; color: #ff5a6a; -webkit-text-stroke: 10px #0b1022; paint-order: stroke fill; text-shadow: 7px 7px 0 #0b1022; }
#ride .je-caught span { margin-top: 10px; padding: 6px 16px; font-weight: 800; font-size: 16px; color: #1b2336; background: #fff; border: 3px solid #0b1022; border-radius: 12px; box-shadow: 0 4px 0 #0b1022; }
#ride .je-card { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%); width: 300px; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 16px 16px; background: #141c33; border: 3px solid #0b1022; border-radius: 18px; box-shadow: 0 0 0 3px var(--ra), 0 0 40px rgba(255, 210, 90, 0.35); text-align: center; pointer-events: none; }
#ride .je-card.hidden { display: none; }
#ride .je-card.in { animation: jeCard 0.45s cubic-bezier(0.2, 1.6, 0.4, 1); }
#ride .je-card .t { font-family: 'Lilita One', sans-serif; font-size: 26px; color: #fff; -webkit-text-stroke: 5px #0b1022; paint-order: stroke fill; }
#ride .je-card .nm { font-weight: 800; font-size: 13px; color: #a9b8d8; }
#ride .je-card .stars { display: flex; gap: 6px; font-size: 38px; line-height: 1; }
#ride .je-card .stars i { font-style: normal; color: #2a3658; -webkit-text-stroke: 3px #0b1022; paint-order: stroke fill; }
#ride .je-card .stars i.on { color: #ffd25a; animation: jePop 0.4s cubic-bezier(0.2, 1.8, 0.4, 1) backwards; }
#ride .je-card .stars i:nth-child(2) { animation-delay: 0.12s; } #ride .je-card .stars i:nth-child(3) { animation-delay: 0.24s; }
#ride .je-card .pts { font-family: 'Lilita One', sans-serif; font-size: 30px; color: #ffd25a; }
#ride .je-card .br { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 10px; font-weight: 800; font-size: 12px; color: #a9b8d8; }
#ride .je-card .br b { color: #fff; }
#ride .je-card.big { width: 340px; box-shadow: 0 0 0 3px #7dffb0, 0 0 60px rgba(125, 255, 176, 0.45); }
#ride .je-card.big .t { font-size: 38px; color: #7dffb0; }
#ride .je-hint { position: absolute; left: 50%; bottom: 46px; transform: translateX(-50%); max-width: calc(100% - 32px); padding: 7px 16px; font-weight: 800; font-size: 15px; color: #fff; background: rgba(11, 16, 34, 0.78); border: 2px solid #0b1022; border-radius: 99px; box-shadow: 0 0 0 2px rgba(224, 122, 26, 0.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#ride .je-hint:empty { display: none; }
#ride .je-hint.warn { box-shadow: 0 0 0 2px #ff7a8a; color: #ffd8dc; }
#ride .je-ctrl { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); font-weight: 800; font-size: 12px; color: #a9b8d8; white-space: nowrap; text-shadow: 0 1px 0 #0b1022; }
#ride .je-hint kbd, #ride .je-ctrl kbd, #ride .je-msg kbd { font-family: var(--pix); font-size: 10px; padding: 1px 5px; background: #fff; color: #1b2336; border-radius: 3px; margin: 0 3px 0 0; }
@keyframes jePulse { from { opacity: 0.55; } to { opacity: 1; } }
@keyframes jePop { from { transform: scale(0.2); } }
@keyframes jeShake { 0% { transform: translate(1px, 0) rotate(1deg); } 50% { transform: translate(-1px, 1px) rotate(-1deg); } 100% { transform: translate(0, -1px); } }
@keyframes jeBang { from { transform: scale(0.95) rotate(-7deg); } to { transform: scale(1.12) rotate(7deg); } }
@keyframes jeIn { from { transform: scale(0.5); opacity: 0; } }
@keyframes jeCard { from { transform: translate(-50%, -50%) scale(0.3) rotate(-8deg); opacity: 0; } }
@keyframes jeCaught { 0% { opacity: 0; transform: scale(1.25); } 10% { opacity: 1; transform: scale(1); } 78% { opacity: 1; } 100% { opacity: 0; } }
@media (max-width: 640px) {
  #ride .je-map, #ride .je-ctrl { display: none; }
  #ride .je-top { left: 10px; top: 10px; min-width: 0; padding: 7px 9px; }
  #ride .je-room b { font-size: 16px; }
  #ride .je-buddy { left: 10px; top: 112px; } #ride .je-buddy canvas { width: 52px; height: 52px; } #ride .je-say { max-width: 170px; font-size: 12px; }
  #ride .je-hint { bottom: 64px; font-size: 13px; white-space: normal; text-align: center; border-radius: 14px; }
}`;

const keySvg = (ch) => `<svg viewBox="0 0 30 16" aria-label="${KEY_NAME[ch]} key"><circle cx="7" cy="8" r="5" fill="none" stroke="${KEY_CSS[ch]}" stroke-width="3.2"/><path d="M12 8h16M23 8v5M27 8v4" stroke="${KEY_CSS[ch]}" stroke-width="3.2" fill="none" stroke-linecap="square"/></svg>`;

export function mount(ctx, { el, sfx }) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b18);
  scene.fog = new THREE.Fog(0x070b18, 36, 90);
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 160);
  const shared = []; // geometries, materials and textures built once per ride
  const keep = (o) => { shared.push(o); return o; };
  const flat = (o = {}) => keep(new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true, ...o }));
  const glow = (hex, k = 1, o = {}) => keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false, ...o }));
  const vcol = flat({ vertexColors: true });
  const vcolShiny = flat({ vertexColors: true, roughness: 0.5 });

  // ------------------------------------------------ light: moonlight and a cold sky; torches only glow
  scene.add(new THREE.HemisphereLight(0xa8c4ff, 0x2a1e30, 1.15));
  const moon = new THREE.DirectionalLight(0xdde8ff, 1.45);
  moon.position.set(-9, 22, 13);
  scene.add(moon);
  const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2)), flat({ color: 0x0b1022 }));
  ground.position.y = -0.32;
  scene.add(ground);

  // ------------------------------------------------ shared geometry
  const box = keep(new THREE.BoxGeometry(1, 1, 1));
  const JP = jeetParts(THREE), PP = penguinParts(THREE);
  for (const g of [JP.head, JP.body, JP.legL, JP.legR, JP.armL, JP.armR, PP.body, PP.feet, PP.flipL, PP.flipR, PP.torch]) keep(g);
  const G = {
    crate: keep(crateGeo(THREE)), key: keep(keyGeo(THREE)), door: keep(doorGeo(THREE)), gate: keep(gateGeo(THREE)), vent: keep(ventGeo(THREE)),
    lever: leverParts(THREE), light: searchlightParts(THREE),
    blob: keep(new THREE.CircleGeometry(0.5, 18).rotateX(-Math.PI / 2)),
    flame: keep(new THREE.BoxGeometry(0.16, 0.24, 0.16)),
  };
  for (const g of [G.lever.base, G.lever.handle, G.light.post, G.light.head]) keep(g);
  const M = {
    floor: flat({ color: 0xffffff }), wall: flat({ color: 0xffffff, roughness: 0.95 }), snow: flat({ color: 0xffffff, roughness: 0.6 }),
    dark: flat({ color: 0x2a2f3c }), flame: glow(0xffa040, 3.2), pane: glow(0x5f8fff, 1.25), bars: flat({ color: 0x3a4250, metalness: 0.4, roughness: 0.5 }),
    beam: keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })),
    blob: keep(new THREE.MeshBasicMaterial({ color: 0x02040a, transparent: true, opacity: 0.38, depthWrite: false })),
    cone: keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
    exitGlow: glow(0xc8ffe0, 2.4, { side: THREE.DoubleSide }), stone: flat({ color: 0x8a96aa }), wood: flat({ color: 0x8a5a2e }),
    leverL: flat({ vertexColors: true, color: 0xffd25a }), leverP: flat({ vertexColors: true, color: 0xff6a5a }),
    knobL: flat({ color: 0xffd25a, emissive: 0x553300 }), knobP: flat({ color: 0xff3a3a, emissive: 0x440000 }),
    lens: glow(0xf4f8ff, 2.6), lensOff: flat({ color: 0x1a1e28 }), sweat: flat({ color: 0x9fdcff, roughness: 0.2, emissive: 0x1a4a66 }),
  };
  const tex = (c) => { const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const sprite = (t) => keep(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  const SPR = { bang: sprite(tex(bubbleCanvas('!', '#e0283a'))), what: sprite(tex(bubbleCanvas('?', '#3d8bff'))), zzz: sprite(tex(bubbleCanvas('Zzz'))), sign: sprite(tex(signCanvas())) };

  // ------------------------------------------------ Jeet
  const jeet = new THREE.Group();
  const jHips = new THREE.Group();
  jeet.add(jHips);
  const part = (geo, at, parent, mat = vcol) => { const m = new THREE.Mesh(geo, mat); m.position.set(at[0], at[1], at[2]); parent.add(m); return m; };
  const jBody = part(JP.body, JP.at.body, jHips);
  const jHead = part(JP.head, [0, 0.5, 0], jBody);
  const jArmL = part(JP.armL, [-0.35, 0.45, -0.05], jBody);
  const jArmR = part(JP.armR, [0.35, 0.45, -0.05], jBody);
  const jLegL = part(JP.legL, JP.at.legL, jHips);
  const jLegR = part(JP.legR, JP.at.legR, jHips);
  scene.add(jeet);
  // sweat drops, flicked off his head when a guard is close
  const SWEAT = 6;
  const sweat = new THREE.InstancedMesh(G.flame, M.sweat, SWEAT);
  sweat.frustumCulled = false;
  scene.add(sweat);
  const drops = Array.from({ length: SWEAT }, (_, i) => ({ t: i / SWEAT, side: i % 2 ? 1 : -1 }));

  // ------------------------------------------------ penguins (four on patrol, two asleep) and their bubbles
  const penguin = (sleeping) => {
    const root = new THREE.Group();
    const bodyG = new THREE.Group();
    root.add(bodyG);
    const body = new THREE.Mesh(PP.body, vcol);
    bodyG.add(body);
    const flipL = part(PP.flipL, [-0.45, 0.85, 0], bodyG);
    const flipR = part(PP.flipR, [0.45, 0.85, 0], bodyG);
    const feet = new THREE.Mesh(PP.feet, vcol);
    root.add(feet);
    const torch = part(PP.torch, [0.06, -0.42, 0.12], flipR);
    torch.rotation.x = 1.1;
    const flame = new THREE.Mesh(G.flame, M.flame);
    flame.position.set(0, 0.62, 0);
    torch.add(flame);
    if (sleeping) { flame.visible = false; torch.visible = false; }
    const bubble = new THREE.Sprite(SPR.bang);
    bubble.scale.set(1.1, 1.1, 1);
    bubble.visible = false;
    bubble.renderOrder = 10;
    scene.add(bubble);
    scene.add(root);
    root.visible = false;
    return { root, bodyG, flipL, flipR, feet, flame, bubble, yaw: 0, ph: Math.random() * 6 };
  };
  const pens = [penguin(false), penguin(false), penguin(false), penguin(false)];
  const naps = [penguin(true), penguin(true)];
  const lightBubbles = [0, 1].map(() => { const b = new THREE.Sprite(SPR.bang); b.scale.set(1.1, 1.1, 1); b.visible = false; b.renderOrder = 10; scene.add(b); return b; });

  // fake blob shadows: Jeet, four guards, two sleepers
  const blobs = new THREE.InstancedMesh(G.blob, M.blob, 7);
  blobs.frustumCulled = false;
  blobs.renderOrder = 1;
  scene.add(blobs);

  // the torch cones, every lit tile as one additive quad, rebuilt when a cone changes
  const CONE_MAX = 220;
  const coneGeo = keep(new THREE.BufferGeometry());
  const conePos = new Float32Array(CONE_MAX * 18), coneCol = new Float32Array(CONE_MAX * 18);
  coneGeo.setAttribute('position', new THREE.BufferAttribute(conePos, 3));
  coneGeo.setAttribute('color', new THREE.BufferAttribute(coneCol, 3));
  coneGeo.setDrawRange(0, 0);
  const cones = new THREE.Mesh(coneGeo, M.cone);
  cones.frustumCulled = false;
  cones.renderOrder = 2;
  scene.add(cones);

  // drifting snow and dust in the moonlight
  const MOTES = 140;
  const moteGeo = keep(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3)));
  const motes = new THREE.Points(moteGeo, keep(new THREE.PointsMaterial({ color: 0xdfeaff, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false })));
  motes.frustumCulled = false;
  scene.add(motes);
  const mote = Array.from({ length: MOTES }, () => [Math.random(), Math.random() * 6, Math.random(), 0.2 + Math.random() * 0.5, Math.random() * 6]);

  // ------------------------------------------------ the room: built on entry, thrown away on exit
  let room = null; // { group, trash, W, H, L, crates, doors, gates, keys, levers, lights, torches, exit, ... }
  let builtFor = null, builtRoom = -1;
  const rand = (() => { let a = 1; return { seed(n) { a = n * 9301 + 49297; }, next() { a = (a * 16807) % 2147483647; return a / 2147483647; } }; })();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const setInst = (mesh, i, x, y, z, sx, sy, sz, ry = 0) => {
    _q.setFromEuler(_e.set(0, ry, 0));
    _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
    mesh.setMatrixAt(i, _m);
  };

  function teardown() {
    if (!room) return;
    scene.remove(room.group);
    for (const o of room.trash) o.dispose();
    room = null;
  }

  function buildRoom(k) {
    teardown();
    const L = LEVELS[k];
    const W = L.map[0].length, H = L.map.length;
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : L.map[y][x]);
    const wx = (x) => (x - (W - 1) / 2) * TILE, wz = (y) => (y - (H - 1) / 2) * TILE;
    const group = new THREE.Group();
    const trash = [];
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.frustumCulled = false; trash.push(m); group.add(m); return m; };
    rand.seed(k + 3);
    const r = { group, trash, W, H, L, wx, wz, crates: [], doors: [], gates: [], keys: [], levers: [], lights: [], torches: [], exit: null };

    // where the torches go: on the tall back walls that face open floor
    const MARGIN = 2;
    const isWall = (x, y) => at(x, y) === '#';
    const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !isWall(x, y);
    // a wall is cut down low when it would hide the floor behind it (north of it, from the camera)
    const low = (x, y) => y >= H || open(x, y - 1);
    const torchAt = new Set(), windowAt = new Set();
    let n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!isWall(x, y) || low(x, y) || !open(x, y + 1)) continue;
      if (y === 0 && x % 4 === 2 && windowAt.size < 3) windowAt.add(y * W + x);
      else if ((n++ % 3) === 0 && torchAt.size < 8) torchAt.add(y * W + x);
    }

    // the floor: stone flags with ice, warmer near the torches, darker under the vents
    const floorTiles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!isWall(x, y)) floorTiles.push([x, y]);
    const floor = inst(box, M.floor, floorTiles.length);
    floorTiles.forEach(([x, y], i) => {
      setInst(floor, i, wx(x), -0.15, wz(y), TILE * 0.97, 0.3, TILE * 0.97);
      const ch = at(x, y);
      const ice = rand.next() < 0.18;
      _c.setHSL(ice ? 0.55 : 0.61, ice ? 0.35 : 0.12, ice ? 0.66 : 0.36 + ((x + y) % 2) * 0.05 + rand.next() * 0.05);
      let warm = 0;
      for (const ti of torchAt) { const tx = ti % W, ty = (ti - tx) / W; const d = Math.abs(tx - x) + Math.abs(ty + 0.5 - y); warm = Math.max(warm, 1 - d / 3.2); }
      if (warm > 0) { _c.r += warm * 0.18; _c.g += warm * 0.08; }
      if (ch === 'v' || ch === 'w') _c.setHex(0x0c1018);
      if (ch === 'E') _c.setHex(0x3a5a48);
      floor.setColorAt(i, _c);
    });

    // the walls: each tile is four stone columns of two blocks, with snow on top; a ring of rock outside
    const cols = [];
    for (let y = -MARGIN; y < H + MARGIN; y++) for (let x = -MARGIN; x < W + MARGIN; x++) {
      if (!isWall(x, y)) continue;
      const out = x < 0 || y < 0 || x >= W || y >= H;
      const h = low(x, y) ? 0.7 : 2.1;
      for (let c = 0; c < 4; c++) cols.push([wx(x) + ((c & 1) - 0.5) * TILE * 0.5, wz(y) + ((c >> 1) - 0.5) * TILE * 0.5, h + (out ? 0.3 : 0) + rand.next() * 0.12, out]);
    }
    const blocks = inst(box, M.wall, cols.length * 2);
    const caps = inst(box, M.snow, cols.length);
    cols.forEach(([x, z, h, out], i) => {
      const h1 = h * 0.5;
      setInst(blocks, i * 2, x, h1 / 2, z, 0.98, h1, 0.98);
      setInst(blocks, i * 2 + 1, x, h1 + h1 / 2, z, 0.96, h1, 0.96);
      const l = out ? 0.2 : 0.31;
      blocks.setColorAt(i * 2, _c.setHSL(0.6 + rand.next() * 0.03, 0.14, l + rand.next() * 0.06));
      blocks.setColorAt(i * 2 + 1, _c.setHSL(0.6 + rand.next() * 0.03, 0.12, l + 0.05 + rand.next() * 0.06));
      setInst(caps, i, x, h + 0.08, z, 1, 0.16 + rand.next() * 0.1, 1);
      caps.setColorAt(i, _c.setHSL(0.58, 0.3, 0.86 + rand.next() * 0.1));
    });

    // torches on the back walls: a bracket and a flame that flickers (and blooms)
    const brackets = inst(box, M.dark, torchAt.size);
    const flames = inst(G.flame, M.flame, torchAt.size);
    let ti = 0;
    for (const t of torchAt) {
      const x = t % W, y = (t - x) / W;
      const px = wx(x), pz = wz(y) + TILE / 2 + 0.12;
      setInst(brackets, ti, px, 1.3, pz, 0.14, 0.4, 0.2);
      r.torches.push([px, 1.62, pz + 0.04, rand.next() * 6]);
      ti++;
    }
    r.flames = flames;

    // moonlit windows in the back wall, with bars, a snowy sill and a beam of moonlight on the floor
    const panes = inst(box, M.pane, windowAt.size);
    const wbars = inst(box, M.bars, windowAt.size * 3);
    const sills = inst(box, M.snow, windowAt.size);
    const beamPos = [], beamCol = [];
    let wi = 0;
    for (const w of windowAt) {
      const x = w % W, y = (w - x) / W;
      const px = wx(x), pz = wz(y) + TILE / 2 + 0.03;
      setInst(panes, wi, px, 1.3, pz, 0.95, 0.8, 0.06);
      for (let b = 0; b < 3; b++) setInst(wbars, wi * 3 + b, px + (b - 1) * 0.3, 1.3, pz + 0.05, 0.07, 0.86, 0.07);
      setInst(sills, wi, px, 0.86, pz + 0.08, 1.15, 0.1, 0.22);
      sills.setColorAt(wi, _c.setHex(0xeef4ff));
      // a slanted quad from the window down to the floor, fading out (additive, so black is nothing)
      const z0 = pz + 0.05, z1 = pz + 3.4, top = [0.2, 0.28, 0.48], bot = [0.05, 0.065, 0.11];
      const quad = [[-0.48, 1.7, z0, top], [0.48, 1.7, z0, top], [0.85, 0.02, z1, bot], [-0.48, 1.7, z0, top], [0.85, 0.02, z1, bot], [-0.85, 0.02, z1, bot]];
      for (const [qx, qy, qz, c] of quad) { beamPos.push(px + qx - 0.35 * (qy - 0.02), qy, qz); beamCol.push(c[0], c[1], c[2]); }
      // and a soft square of moonlight on the floor where it lands
      const fc = [0.09, 0.12, 0.2], fz = pz + 2.9;
      const fl = [[-0.95, fz - 0.75], [0.95, fz - 0.75], [0.95, fz + 0.75], [-0.95, fz - 0.75], [0.95, fz + 0.75], [-0.95, fz + 0.75]];
      for (const [qx, qz] of fl) { beamPos.push(px + qx, 0.025, qz); beamCol.push(fc[0], fc[1], fc[2]); }
      wi++;
    }
    if (beamPos.length) {
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(beamPos, 3));
      bg.setAttribute('color', new THREE.Float32BufferAttribute(beamCol, 3));
      trash.push(bg);
      const beams = new THREE.Mesh(bg, M.beam);
      beams.renderOrder = 3;
      group.add(beams);
    }

    // the props, from the level map (their state comes from the rules every frame)
    const barrier = (ch) => ch === '#' || ch === '=' || ch === 'A' || ch === 'B' || ch === 'C';
    const facingX = (x, y) => barrier(at(x - 1, y)) || barrier(at(x + 1, y)); // does it span along x?
    const crateTiles = [], doorTiles = [], gateTiles = [], ventTiles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = at(x, y), i = y * W + x;
      if (ch === 'o') crateTiles.push(i);
      else if (ch === 'A' || ch === 'B' || ch === 'C') doorTiles.push(i);
      else if (ch === '=') gateTiles.push(i);
      else if (ch === 'v' || ch === 'w') ventTiles.push(i);
      else if (ch === 'a' || ch === 'b' || ch === 'c') {
        const mat = new THREE.MeshStandardMaterial({ color: KEY_HEX[ch], emissive: KEY_HEX[ch], emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.3, flatShading: true });
        trash.push(mat);
        const m = new THREE.Mesh(G.key, mat);
        group.add(m);
        r.keys.push({ i, ch, x, y, mesh: m, gone: 0 });
      } else if (ch === 'L' || ch === 'P') {
        const base = new THREE.Mesh(G.lever.base, ch === 'L' ? M.leverL : M.leverP);
        base.position.set(wx(x), 0, wz(y));
        const handle = new THREE.Mesh(G.lever.handle, ch === 'L' ? M.knobL : M.knobP);
        handle.position.set(0, 0.45, 0);
        base.add(handle);
        group.add(base);
        r.levers.push({ i, ch, handle, k: 0 });
      } else if (ch === '@') {
        const post = new THREE.Mesh(G.light.post, vcol);
        post.position.set(wx(x), 0, wz(y));
        const head = new THREE.Mesh(G.light.head, vcolShiny);
        head.rotation.order = 'YXZ'; // turn, then tip down
        head.position.set(0, 1.25, 0);
        post.add(head);
        const lens = new THREE.Mesh(box, M.lens);
        lens.scale.set(0.38, 0.28, 0.05);
        lens.position.set(0, 0, 0.27);
        head.add(lens);
        group.add(post);
        r.lights.push({ i, head, lens, yaw: 0 });
      } else if (ch === 'E') {
        // the way out: an arch, a big door ajar, light pouring in, and the sign
        let dx = 0, dy = 1;
        for (const [ax, ay] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (open(x + ax, y + ay) && at(x + ax, y + ay) !== 'E') { dx = ax; dy = ay; break; }
        const eg = new THREE.Group();
        eg.position.set(wx(x), 0, wz(y));
        eg.rotation.y = Math.atan2(dx, dy);
        const piece = (geo, mat, px, py, pz, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); eg.add(m); return m; };
        piece(box, M.stone, -1.05, 1.25, -0.2, 0.4, 2.5, 0.9);
        piece(box, M.stone, 1.05, 1.25, -0.2, 0.4, 2.5, 0.9);
        piece(box, M.stone, 0, 2.6, -0.2, 2.5, 0.4, 0.9);
        piece(box, M.snow, 0, 2.86, -0.2, 2.6, 0.14, 1.0);
        piece(box, M.exitGlow, 0, 1.2, -0.62, 1.8, 2.4, 0.04);
        // two doors on hinges at the sides of the arch
        const hinge = (hx, dir) => {
          const h = new THREE.Group();
          h.position.set(hx, 0, -0.3);
          eg.add(h);
          const d = new THREE.Mesh(box, M.wood);
          d.position.set(dir * 0.43, 1.15, 0);
          d.scale.set(0.86, 2.3, 0.12);
          h.add(d);
          const band = new THREE.Mesh(box, M.dark);
          band.position.set(dir * 0.43, 1.7, 0.07);
          band.scale.set(0.8, 0.12, 0.04);
          h.add(band);
          return h;
        };
        const doorL = hinge(-0.86, 1), doorR = hinge(0.86, -1);
        const sign = new THREE.Sprite(SPR.sign);
        sign.scale.set(3.2, 1.0, 1);
        sign.position.set(0, 3.7, 0);
        eg.add(sign);
        group.add(eg);
        r.exit = { x, y, doorL, doorR, sign, open: 0 };
      }
    }
    // crates
    r.crateMesh = inst(G.crate, vcol, crateTiles.length);
    r.crateCount = crateTiles.length;
    // doors (tinted by their key) and gates; both open by sliding (doors down, gates up)
    r.doorMesh = inst(G.door, vcol, doorTiles.length);
    doorTiles.forEach((i, d) => {
      const x = i % W, y = (i - x) / W;
      r.doors.push({ i, ch: at(x, y), x: wx(x), z: wz(y), ry: facingX(x, y) ? 0 : Math.PI / 2, k: 0 });
      r.doorMesh.setColorAt(d, _c.setHex(KEY_HEX[at(x, y).toLowerCase()]));
    });
    r.gateMesh = inst(G.gate, M.bars, gateTiles.length);
    gateTiles.forEach((i) => { const x = i % W, y = (i - x) / W; r.gates.push({ i, x: wx(x), z: wz(y), ry: facingX(x, y) ? 0 : Math.PI / 2, k: 0 }); });
    const vents = inst(G.vent, vcol, ventTiles.length);
    ventTiles.forEach((i, v) => {
      const x = i % W, y = (i - x) / W;
      setInst(vents, v, wx(x), 0.02, wz(y), 1, 1, 1);
      vents.setColorAt(v, _c.setHex(at(x, y) === 'v' ? 0x5fe8d8 : 0xc08aff));
    });
    for (const m of [floor, blocks, caps, sills, vents, r.doorMesh]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    scene.add(group);
    room = r;
  }

  // ------------------------------------------------ syncing the props with the rules
  function snapProps(s) {
    const r = room;
    r.crates.length = 0;
    for (let i = 0; i < s.g.length; i++) if (s.g[i] === 'o') r.crates.push({ x: i % s.W, y: Math.floor(i / s.W), fx: 0, fy: 0, k: 1 });
    for (const d of r.doors) d.k = s.g[d.i] === d.ch ? 0 : 1;
    for (const q of r.gates) q.k = s.g[q.i] === '=' ? 0 : 1;
    for (const key of r.keys) { key.gone = s.g[key.i] === key.ch ? 0 : 1; key.mesh.visible = !key.gone; }
    for (const l of r.levers) l.k = s.g[l.i] === l.ch ? 0 : 1;
    if (r.exit) r.exit.open = 0;
    coneSig = -1;
  }

  // ------------------------------------------------ the HUD
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  el.innerHTML = `
    <div class="je-wipe"></div>
    <div class="je-top">
      <div class="je-room"><span class="no">ROOM 1/8</span><b>${LEVELS[0].name}</b></div>
      <div class="je-pips">${LEVELS.map(() => '<i></i>').join('')}</div>
      <div class="je-inv"><span class="je-keys"><em>no keys</em></span><span class="ct">CAUGHT<b>0</b></span></div>
    </div>
    <div class="je-buddy"><canvas width="84" height="84"></canvas><div class="je-say"></div></div>
    <div class="je-map"><canvas></canvas><small><span>JAIL MAP</span><i></i></small></div>
    <div class="je-caught"><div><b>CAUGHT!</b><span>Back to the start of the room</span></div></div>
    <div class="je-center"><div class="je-bang">!</div><div class="je-msg"></div></div>
    <div class="je-card hidden"></div>
    <div class="je-hint"></div>
    <div class="je-ctrl"><kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> move · tap a step = tiptoe (or hold <kbd>X</kbd>) · <kbd>SPACE</kbd> pull levers</div>`;
  const q = (sel) => el.querySelector(sel);
  const wipe = q('.je-wipe'), roomNo = q('.je-room .no'), roomNm = q('.je-room b'), pips = [...el.querySelectorAll('.je-pips i')];
  const keysEl = q('.je-keys'), ctEl = q('.je-inv .ct'), ctB = q('.je-inv .ct b'), buddy = q('.je-buddy'), sayEl = q('.je-say');
  const mapC = q('.je-map canvas'), mapG = mapC.getContext('2d'), mapInfo = q('.je-map small i');
  const caughtEl = q('.je-caught'), bang = q('.je-bang'), msg = q('.je-msg'), card = q('.je-card'), hint = q('.je-hint');
  drawJeetFace(q('.je-buddy canvas').getContext('2d'), 0, 0, 7);
  let sayTimer = 0, msgTimer = 0;
  const speak = (text) => { sayEl.textContent = text; sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop'); sayTimer = 3.6; };
  const showMsg = (html, cls = '', secs = 1.6) => { msg.innerHTML = html; msg.className = `je-msg ${cls} on`; msgTimer = secs; };
  const hud = { room: -1, keys: null, caught: -1, pips: '', hint: '', hintCls: '', mapTick: -1, hintTick: -1, sweat: false };
  const setHint = (html, cls = '') => { if (html !== hud.hint || cls !== hud.hintCls) { hud.hint = html; hud.hintCls = cls; hint.innerHTML = html; hint.className = `je-hint ${cls}`; } };

  function renderHud(s, phase) {
    if (s.room !== hud.room) {
      hud.room = s.room;
      roomNo.textContent = `ROOM ${s.room + 1}/${LEVELS.length}`;
      roomNm.textContent = LEVELS[s.room].name;
      mapC.width = s.W * 8;
      mapC.height = s.H * 8;
      hud.mapTick = -1;
    }
    const pk = `${s.room}:${s.rooms.length}`;
    if (pk !== hud.pips) {
      hud.pips = pk;
      pips.forEach((p, i) => { p.className = i < s.rooms.length ? 'done' : i === s.room ? 'cur' : ''; });
      mapInfo.textContent = `${s.rooms.reduce((a, b) => a + b.stars, 0)} ★`;
    }
    if (s.keys !== hud.keys) {
      hud.keys = s.keys;
      keysEl.innerHTML = s.keys ? [...s.keys].map(keySvg).join('') : '<em>no keys</em>';
    }
    if (s.caught !== hud.caught) { hud.caught = s.caught; ctB.textContent = s.caught; ctEl.classList.toggle('hot', s.caught > 0); }
    // the hint line: what to do right here, else the room's own hint
    if (phase === 'intro') setHint('<kbd>SPACE</kbd> start the breakout · <kbd>ESC</kbd> leave');
    else if (phase === 'result') setHint('');
    else if (s.phase === 'seen') setHint(s.who?.kind === 'sleeper' ? 'You woke him up! Tiptoe next time: tap one step at a time.' : 'Spotted! Stay out of the torchlight.', 'warn');
    else if ((s.phase === 'play' || s.phase === 'reset' || s.phase === 'enter') && s.tick !== hud.hintTick) { hud.hintTick = s.tick; setHint(contextHint(s)); }
    // the jail map, a few times a second
    if (s.tick !== hud.mapTick && (s.tick % 4 === 0 || hud.mapTick < 0)) { hud.mapTick = s.tick; drawMap(s); }
  }

  function contextHint(s) {
    const { W, g, j } = s;
    for (let n = 0; n < 4; n++) {
      const ch = g[(j.y + N4[n][1]) * W + j.x + N4[n][0]];
      if (ch === 'L') return '<kbd>SPACE</kbd> Pull the lever to lift the gates!';
      if (ch === 'P') return '<kbd>SPACE</kbd> Pull the power lever: lights out!';
    }
    for (const z of s.sleepers) if (Math.abs(z.x - j.x) <= 2 && Math.abs(z.y - j.y) <= 2) return 'Shhh! Tap one step at a time (or hold <kbd>X</kbd>) to tiptoe past.';
    const ahead = g[(j.y + j.fy) * W + j.x + j.fx];
    if ((ahead === 'A' || ahead === 'B' || ahead === 'C') && s.keys.indexOf(ahead.toLowerCase()) < 0) return `Locked! Find the <b style="color:${KEY_CSS[ahead.toLowerCase()]}">${KEY_NAME[ahead.toLowerCase()]} key</b>.`;
    if (ahead === 'o') return 'Push crates to block a torch. (Stuck? Getting caught resets the room.)';
    if (ahead === '=') return 'Bars! Somewhere there’s a lever.';
    return LEVELS[s.room].hint;
  }

  const MAPC = { '#': '#2a3658', '.': '#0f1730', '_': '#0f1730', E: '#5fe8a0', o: '#a8703a', '=': '#8a94a8', L: '#ffd25a', l: '#7a6a3a', P: '#ff6a5a', p: '#7a3a3a', '@': '#f4f8ff', '%': '#3a4050', v: '#5fe8d8', w: '#c08aff', A: KEY_CSS.a, B: KEY_CSS.b, C: KEY_CSS.c };
  function drawMap(s) {
    const { W, H, g } = s, T = 8;
    mapG.fillStyle = '#0b1022';
    mapG.fillRect(0, 0, W * T, H * T);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = g[y * W + x];
      if (ch === 'a' || ch === 'b' || ch === 'c') {
        mapG.fillStyle = MAPC['.'];
        mapG.fillRect(x * T, y * T, T, T);
        mapG.fillStyle = KEY_CSS[ch];
        mapG.fillRect(x * T + 2, y * T + 2, 4, 4);
        continue;
      }
      mapG.fillStyle = MAPC[ch] || '#0f1730';
      mapG.fillRect(x * T, y * T, T, T);
    }
    mapG.fillStyle = 'rgba(255, 200, 90, 0.38)';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let on = false;
      for (const qd of s.guards) if (lit(g, W, qd.x, qd.y, qd.fx, qd.fy, qd.r, x, y)) { on = true; break; }
      if (!on) for (const l of s.lights) if (g[l.y * W + l.x] === '@' && lit(g, W, l.x, l.y, l.fx, l.fy, l.r, x, y)) { on = true; break; }
      if (on) mapG.fillRect(x * T, y * T, T, T);
    }
    for (const qd of s.guards) { mapG.fillStyle = '#ffffff'; mapG.fillRect(qd.x * T + 1, qd.y * T + 1, T - 2, T - 2); mapG.fillStyle = '#e0283a'; mapG.fillRect(qd.x * T + 3 + qd.fx * 2, qd.y * T + 3 + qd.fy * 2, 2, 2); }
    for (const z of s.sleepers) { mapG.fillStyle = '#8a94a8'; mapG.fillRect(z.x * T + 1, z.y * T + 2, T - 2, T - 4); }
    mapG.fillStyle = '#ff7a1a';
    mapG.fillRect(s.j.x * T + 1, s.j.y * T + 1, T - 2, T - 2);
    mapG.fillStyle = '#fff4c8';
    mapG.fillRect(s.j.x * T + 3, s.j.y * T + 3, 2, 2);
  }

  function roomCard(s, big) {
    const r = s.rooms[s.rooms.length - 1], L = LEVELS[s.room];
    if (!r) return;
    const tb = Math.floor((TIME_MAX * Math.max(0, L.par - r.ticks)) / L.par);
    const stars = [0, 1, 2].map((i) => `<i class="${i < r.stars ? 'on' : ''}">★</i>`).join('');
    const total = s.rooms.reduce((a, b) => a + b.stars, 0);
    card.innerHTML = big
      ? `<span class="t">YOU ESCAPED!</span><span class="nm">${L.name} · ${(r.ticks / 60).toFixed(1)} s</span><div class="stars">${stars}</div><div class="pts">+${r.points + s.bonus}</div>
         <div class="br"><span>room <b>+${r.points}</b></span><span>breakout bonus <b>+${s.bonus}</b></span><span>stars <b>${total}/${LEVELS.length * 3}</b></span><span>caught <b>${s.caught}×</b></span></div>`
      : `<span class="t">ROOM CLEARED!</span><span class="nm">${L.name} · ${(r.ticks / 60).toFixed(1)} s</span><div class="stars">${stars}</div><div class="pts">+${r.points}</div>
         <div class="br"><span>escape <b>+${BASE}</b></span><span>speed <b>+${tb}</b></span>${r.caught ? `<span>caught <b>−${CATCH * r.caught}</b></span>` : `<span>sneaky <b>+${CLEAN}</b></span>`}</div>`;
    card.className = `je-card${big ? ' big' : ''}`;
    void card.offsetWidth;
    card.classList.add('in');
  }

  // ------------------------------------------------ events from the rules
  let shake = 0, pop = 0, coneSig = -1, caughtFlash = 0;
  const step = (hi) => sfx.tone?.(hi ? 300 + Math.random() * 60 : 150 + Math.random() * 40, { dur: 0.05, type: 'triangle', vol: hi ? 0.018 : 0.035 });
  function event(e, s) {
    switch (e) {
      case 'step': step(false); break;
      case 'tiptoe': step(true); break;
      case 'bump': sfx.tone?.(90, { dur: 0.06, type: 'square', vol: 0.03 }); break;
      case 'nope': sfx.tone?.(240, { dur: 0.05, type: 'square', vol: 0.025 }); break;
      case 'push': sfx.thud(); if (Math.random() < 0.3) speak(say('push')); break;
      case 'key': sfx.goldChime(); speak(say('key')); pop = 1; break;
      case 'door': sfx.thud(); sfx.pop(); speak(say('door')); break;
      case 'lever': {
        sfx.thud(); sfx.tick(true);
        const power = room && room.levers.some((l) => l.ch === 'P' && s.g[l.i] === 'p' && l.k === 0);
        speak(say(power ? 'power' : 'lever'));
        shake = 0.25;
        break;
      }
      case 'vent': sfx.whoosh(); speak(say('vent')); break;
      case 'seen':
        sfx.buzz();
        bang.classList.add('on');
        speak(say(s.who?.kind === 'sleeper' ? 'sleeper' : 'seen'));
        shake = 0.35;
        break;
      case 'caught':
        sfx.boom?.();
        bang.classList.remove('on');
        caughtEl.querySelector('span').textContent = `Back to the start of the room · −${CATCH}`;
        caughtEl.classList.remove('on');
        void caughtEl.offsetWidth;
        caughtEl.classList.add('on');
        caughtFlash = 1.3;
        setTimeout(() => speak(say('caught')), 500);
        if (room) snapProps(s);
        break;
      case 'go': sfx.tick(true); if (s.rc === 0) speak(say('go')); break;
      case 'room': sfx.fanfare(); speak(say('room')); roomCard(s, false); break;
      case 'escape': sfx.fanfare(); setTimeout(() => sfx.goldChime(), 500); speak(say('escape')); roomCard(s, true); break;
      case 'time': sfx.buzz(); speak(say('time')); showMsg('<b>TIME’S UP!</b>', '', 3); break;
    }
  }

  // ------------------------------------------------ per-frame animation helpers (no allocations)
  const wx = (x) => (x - (room.W - 1) / 2) * TILE, wz = (y) => (y - (room.H - 1) / 2) * TILE;
  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const turn = (from, to, k) => { let d = to - from; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return from + d * k; };
  const jPos = new THREE.Vector3(), jDraw = new THREE.Vector3();
  let jYaw = 0, walkPh = 0, blobN = 0;
  const blob = (x, z, r) => { setInst(blobs, blobN++, x, 0.02, z, r, 1, r); };

  function animateJeet(s, dt, t, phase) {
    const j = s.j;
    const moving = phase === 'play' && j.mv > 0 && s.phase === 'play';
    const k = j.mv > 0 ? 1 - j.mv / j.dur : 1;
    jPos.set(wx(j.px + (j.x - j.px) * k), 0, wz(j.py + (j.y - j.py) * k));
    if (jDraw.distanceToSquared(jPos) > 9) jDraw.copy(jPos); // a vent or a reset: no sliding
    else jDraw.lerp(jPos, 1 - Math.exp(-dt * 28));
    jeet.position.copy(jDraw);
    jYaw = turn(jYaw, Math.atan2(j.fx, j.fy), 1 - Math.exp(-dt * 16));
    jeet.rotation.y = jYaw;
    const sneak = moving && j.sneak, push = moving && j.push;
    if (moving) walkPh += dt * (sneak ? 8 : 15);
    const sw = moving ? Math.sin(walkPh) : 0;
    // reset the pose, then lay on the moment's
    jHips.position.set(0, 0, 0);
    jHips.rotation.set(0, 0, 0);
    jBody.rotation.set(0, 0, 0);
    jHead.rotation.set(0, 0, 0);
    jHead.position.y = 0.5;
    const breathe = Math.sin(t * 2.2) * 0.012;
    jBody.scale.set(1, 1 + breathe, 1);
    let armX = sw * 0.6, armZ = 0.08, legA = sw * 0.6;
    if (moving) {
      jHips.position.y = Math.abs(sw) * 0.07;
      jHips.rotation.z = sw * 0.13; // the waddle
      if (sneak) { jHips.position.y = -0.06 + Math.abs(sw) * 0.1; legA = sw * 0.95; armX = -1.25 + sw * 0.1; armZ = 0.35; jBody.rotation.x = 0.18; }
      if (push) { armX = -1.45; armZ = 0.1; jBody.rotation.x = 0.28; legA = sw * 0.7; }
    } else if (s.phase === 'seen') {
      const st = s.t / 60;
      jHips.position.y = st < 0.3 ? Math.sin((st / 0.3) * Math.PI) * 0.45 : 0;
      armX = -2.9;
      armZ = 0.5 + Math.sin(t * 30) * 0.1;
      jHead.rotation.z = Math.sin(t * 40) * 0.12;
    } else if (s.phase === 'clear' || s.phase === 'end') {
      jHips.position.y = Math.abs(Math.sin(t * 9)) * 0.3;
      armX = -2.8 + Math.sin(t * 14) * 0.3;
      armZ = 0.4;
      jYaw = turn(jYaw, 0, 1 - Math.exp(-dt * 6)); // turn to the camera to celebrate
    } else if (s.phase === 'reset') {
      jHips.rotation.z = Math.sin(t * 7) * 0.12; // dizzy
      jHead.rotation.y = Math.sin(t * 5) * 0.4;
    } else {
      // idle: nervous glances left and right
      jHead.rotation.y = Math.sin(t * 0.9) * 0.45 * Math.max(0, Math.sin(t * 0.37));
    }
    jLegL.rotation.x = legA;
    jLegR.rotation.x = -legA;
    jArmL.rotation.set(sneak || push || s.phase === 'seen' || s.phase === 'clear' || s.phase === 'end' ? armX : -armX, 0, -armZ);
    jArmR.rotation.set(armX, 0, armZ);
    if (pop > 0) { pop = Math.max(0, pop - dt * 2.5); jHead.position.y = 0.5 + Math.sin(pop * Math.PI) * 0.12; }
    blob(jDraw.x, jDraw.z, 1.1);
    // sweat when a guard is close, or when caught
    const nervous = phase === 'play' && ((s.phase === 'play' && nearest(s) <= 3) || s.phase === 'seen');
    if (nervous !== hud.sweat) { hud.sweat = nervous; buddy.classList.toggle('sweat', nervous); }
    for (let i = 0; i < SWEAT; i++) {
      const d = drops[i];
      d.t += dt * 1.6;
      if (d.t >= 1) d.t -= 1;
      const a = d.t;
      if (!nervous) { setInst(sweat, i, 0, -9, 0, 0.01, 0.01, 0.01); continue; }
      const ox = d.side * (0.45 + a * 0.5), oy = 1.55 + a * 0.35 - a * a * 0.9;
      const c = Math.cos(jYaw), sn = Math.sin(jYaw);
      setInst(sweat, i, jDraw.x + ox * c, jHips.position.y + oy, jDraw.z - ox * sn, 0.55 * (1 - a), 0.55 * (1 - a), 0.55 * (1 - a));
    }
    sweat.instanceMatrix.needsUpdate = true;
  }

  function animateGuards(s, dt, t, phase) {
    const live = phase !== 'intro' && (s.phase === 'play');
    for (let i = 0; i < pens.length; i++) {
      const p = pens[i], qd = s.guards[i];
      p.root.visible = !!qd;
      if (!qd) { p.bubble.visible = false; continue; }
      const k = live ? Math.min(1, ((qd.v - qd.t) / qd.v) * 1.25) : 1;
      const moved = qd.px !== qd.x || qd.py !== qd.y;
      p.root.position.set(wx(qd.px + (qd.x - qd.px) * k), 0, wz(qd.py + (qd.y - qd.py) * k));
      p.yaw = turn(p.yaw, Math.atan2(qd.fx, qd.fy), 1 - Math.exp(-dt * 12));
      p.root.rotation.y = p.yaw;
      const walking = live && moved && k < 1;
      p.ph += dt * (walking ? 14 : 2);
      p.bodyG.rotation.z = walking ? Math.sin(p.ph) * 0.2 : Math.sin(p.ph) * 0.03;
      p.bodyG.position.y = walking ? Math.abs(Math.sin(p.ph)) * 0.05 : 0;
      p.feet.rotation.z = p.bodyG.rotation.z * 0.5;
      p.flipL.rotation.z = -0.15 - (walking ? Math.abs(Math.sin(p.ph)) * 0.35 : 0);
      p.flipR.rotation.x = -0.9;
      p.flame.scale.setScalar(0.85 + Math.sin(t * 23 + i) * 0.12 + Math.sin(t * 37 + i * 2) * 0.08);
      // ! when he's the one who saw Jeet, ? when a crate blocks his round
      const saw = s.phase === 'seen' && s.who && (s.who.kind === 'guard' || s.who.kind === 'bump') && s.who.i === i;
      p.bubble.visible = saw || (live && qd.stuck === 1);
      if (p.bubble.visible) {
        p.bubble.material = saw ? SPR.bang : SPR.what;
        p.bubble.position.set(p.root.position.x, 2.2 + Math.abs(Math.sin(t * 8)) * 0.15, p.root.position.z);
      }
      if (saw) p.bodyG.position.y = Math.abs(Math.sin(t * 20)) * 0.12;
      blob(p.root.position.x, p.root.position.z, 1.0);
    }
    for (let i = 0; i < naps.length; i++) {
      const p = naps[i], z = s.sleepers[i];
      p.root.visible = !!z;
      if (!z) { p.bubble.visible = false; continue; }
      const woke = s.phase === 'seen' && s.who?.kind === 'sleeper' && s.who.i === i;
      if (woke) {
        // up on his feet in a flash
        p.root.rotation.set(0, Math.atan2(s.j.x - z.x, s.j.y - z.y), 0);
        p.root.position.set(wx(z.x), Math.abs(Math.sin(t * 18)) * 0.15, wz(z.y));
        p.bubble.material = SPR.bang;
      } else {
        p.root.rotation.set(-Math.PI / 2, 0.4, 0);
        p.root.position.set(wx(z.x) - 0.25, 0.36, wz(z.y) + 0.6);
        p.bodyG.scale.set(1, 1, 1 + Math.sin(t * 1.6 + i) * 0.04); // snoring
        p.bubble.material = SPR.zzz;
      }
      p.bubble.visible = true;
      p.bubble.position.set(wx(z.x) + 0.5, 1.7 + Math.sin(t * 1.6) * 0.15, wz(z.y) - 0.3);
      blob(wx(z.x), wz(z.y), 1.2);
    }
    for (let i = 0; i < lightBubbles.length; i++) {
      const b = lightBubbles[i], L = s.lights[i];
      const saw = !!L && s.phase === 'seen' && s.who?.kind === 'light' && s.who.i === i;
      b.visible = saw;
      if (saw) b.position.set(wx(L.x), 2.9, wz(L.y));
    }
  }

  function animateProps(s, dt, t) {
    const r = room, W = s.W;
    // crates: find the one the rules moved and slide it over
    for (let c = 0; c < r.crates.length; c++) {
      const cr = r.crates[c];
      if (s.g[cr.y * W + cr.x] !== 'o') {
        for (let n = 0; n < 4; n++) {
          const nx = cr.x + N4[n][0], ny = cr.y + N4[n][1];
          if (s.g[ny * W + nx] !== 'o') continue;
          let taken = false;
          for (let o = 0; o < r.crates.length; o++) if (o !== c && r.crates[o].x === nx && r.crates[o].y === ny) taken = true;
          if (taken) continue;
          cr.fx = cr.x; cr.fy = cr.y; cr.x = nx; cr.y = ny; cr.k = 0;
          break;
        }
      }
      cr.k = Math.min(1, cr.k + dt * 5);
      const e = ease(cr.k);
      setInst(r.crateMesh, c, wx(cr.fx + (cr.x - cr.fx) * e), 0, wz(cr.fy + (cr.y - cr.fy) * e), 1, 1, 1, 0);
    }
    if (r.crateCount) r.crateMesh.instanceMatrix.needsUpdate = true;
    // doors sink into the floor, gates rise
    for (let d = 0; d < r.doors.length; d++) {
      const dr = r.doors[d];
      dr.k += ((s.g[dr.i] === dr.ch ? 0 : 1) - dr.k) * Math.min(1, dt * 6);
      setInst(r.doorMesh, d, dr.x, -dr.k * 2.05, dr.z, 1, 1, 1, dr.ry);
    }
    if (r.doors.length) r.doorMesh.instanceMatrix.needsUpdate = true;
    for (let g = 0; g < r.gates.length; g++) {
      const gt = r.gates[g];
      gt.k += ((s.g[gt.i] === '=' ? 0 : 1) - gt.k) * Math.min(1, dt * 4);
      setInst(r.gateMesh, g, gt.x, gt.k * 1.85, gt.z, 1, 1, 1, gt.ry);
    }
    if (r.gates.length) r.gateMesh.instanceMatrix.needsUpdate = true;
    // keys float and spin; once taken they zip to Jeet and vanish
    for (const key of r.keys) {
      const taken = s.g[key.i] !== key.ch;
      if (!taken) {
        key.gone = 0;
        key.mesh.visible = true;
        key.mesh.position.set(wx(key.x), 0.9 + Math.sin(t * 2.5 + key.x) * 0.12, wz(key.y));
        key.mesh.rotation.set(0, t * 1.8, 0);
        key.mesh.scale.setScalar(1);
      } else if (key.gone < 1) {
        key.gone = Math.min(1, key.gone + dt * 3);
        key.mesh.position.lerp(_v.set(jDraw.x, 1.8, jDraw.z), 0.25);
        key.mesh.scale.setScalar(1 - key.gone * 0.8);
        key.mesh.rotation.y += dt * 14;
        if (key.gone >= 1) key.mesh.visible = false;
      }
    }
    for (const l of r.levers) {
      l.k += ((s.g[l.i] === l.ch ? 0 : 1) - l.k) * Math.min(1, dt * 8);
      l.handle.rotation.x = -0.7 + l.k * 1.4;
    }
    for (let i = 0; i < r.lights.length; i++) {
      const lt = r.lights[i], L = s.lights[i];
      if (!L) continue;
      const on = s.g[L.y * W + L.x] === '@';
      lt.yaw = turn(lt.yaw, Math.atan2(L.fx, L.fy), 1 - Math.exp(-dt * 5));
      lt.head.rotation.y = lt.yaw;
      lt.head.rotation.x = on ? 0.35 : 0.9; // droops when the power goes
      lt.lens.material = on ? M.lens : M.lensOff;
    }
    // torch flames flicker
    for (let i = 0; i < r.torches.length; i++) {
      const tc = r.torches[i], x = tc[0], y = tc[1], z = tc[2], ph = tc[3];
      const f = 0.9 + Math.sin(t * 19 + ph) * 0.1 + Math.sin(t * 31 + ph * 2) * 0.07;
      setInst(r.flames, i, x, y + (f - 1) * 0.1, z, f, f * 1.2, f, t * 2 + ph);
    }
    if (r.torches.length) r.flames.instanceMatrix.needsUpdate = true;
    // the exit doors swing open when Jeet gets there
    if (r.exit) {
      const target = s.phase === 'clear' || s.phase === 'end' ? 1 : 0.12;
      r.exit.open += (target - r.exit.open) * Math.min(1, dt * 4);
      r.exit.doorL.rotation.y = r.exit.open * 1.5; // swinging out, away from the room
      r.exit.doorR.rotation.y = -r.exit.open * 1.5;
      r.exit.sign.position.y = 3.7 + Math.sin(t * 2) * 0.08;
    }
  }

  // the cones: one additive quad per lit tile, rebuilt only when a guard or light moves or the room changes
  function updateCones(s) {
    let sig = s.g.length + s.room * 7919;
    for (const qd of s.guards) sig = (sig * 31 + qd.x * 101 + qd.y * 131 + (qd.fx + 2) * 7 + (qd.fy + 2) * 3) % 1000000007;
    for (const L of s.lights) sig = (sig * 31 + L.i * 17 + (s.g[L.y * s.W + L.x] === '@' ? 1 : 2)) % 1000000007;
    for (let i = 0; i < s.g.length; i++) if (s.g[i] === 'o') sig = (sig * 7 + i) % 1000000007;
    if (sig === coneSig) return;
    coneSig = sig;
    let n = 0;
    const add = (x, y, d, r, warm) => {
      if (n >= CONE_MAX) return;
      const cx = wx(x), cz = wz(y), h = TILE * 0.46, a = 1 - (d - 1) / (r + 1) * 0.65;
      const cr = warm ? 1.0 * a : 0.7 * a, cg = warm ? 0.72 * a : 0.85 * a, cb = warm ? 0.32 * a : 1.0 * a;
      const o = n * 18;
      const P = [cx - h, cz - h, cx + h, cz - h, cx + h, cz + h, cx - h, cz - h, cx + h, cz + h, cx - h, cz + h];
      for (let v = 0; v < 6; v++) {
        conePos[o + v * 3] = P[v * 2];
        conePos[o + v * 3 + 1] = 0.035;
        conePos[o + v * 3 + 2] = P[v * 2 + 1];
        coneCol[o + v * 3] = cr;
        coneCol[o + v * 3 + 1] = cg;
        coneCol[o + v * 3 + 2] = cb;
      }
      n++;
    };
    const cast = (ox, oy, fx, fy, r, warm) => {
      for (let d = 1; d <= r; d++) {
        const w = d >= 2 ? 1 : 0;
        for (let o = -w; o <= w; o++) {
          const x = ox + fx * d + -fy * o, y = oy + fy * d + fx * o;
          if (x < 0 || y < 0 || x >= s.W || y >= s.H) continue;
          if (lit(s.g, s.W, ox, oy, fx, fy, r, x, y)) add(x, y, d, r, warm);
        }
      }
    };
    for (const qd of s.guards) cast(qd.x, qd.y, qd.fx, qd.fy, qd.r, true);
    for (const L of s.lights) if (s.g[L.y * s.W + L.x] === '@') cast(L.x, L.y, L.fx, L.fy, L.r, false);
    coneGeo.attributes.position.needsUpdate = true;
    coneGeo.attributes.color.needsUpdate = true;
    coneGeo.setDrawRange(0, n * 6);
  }

  // ------------------------------------------------ the camera: angled top-down, following Jeet within the room
  const camPos = new THREE.Vector3(0, 30, 24), camLook = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3(), focus = new THREE.Vector3();
  function updateCamera(s, dt, t, phase) {
    const asp = camera.aspect || 1.6;
    const zoom = asp < 0.8 ? 1.5 : asp < 1.25 ? 1.22 : 1;
    let offY = 15.5 * zoom, offZ = 10.5 * zoom;
    const dist = Math.sqrt(offY * offY + offZ * offZ);
    const halfH = dist * Math.tan((camera.fov * Math.PI) / 360), halfW = halfH * asp;
    const roomW = room.W * TILE, roomH = room.H * TILE;
    const bx = Math.max(0, roomW / 2 - halfW * 0.9 + 1.5), bz = Math.max(0, roomH / 2 - halfH * 1.05 + 1.5);
    focus.set(Math.max(-bx, Math.min(bx, jDraw.x)), 0, Math.max(-bz, Math.min(bz, jDraw.z)));
    let side = 0;
    if (phase === 'intro') {
      focus.set(0, 0, 0);
      offY *= 1.15; offZ *= 1.15;
      side = Math.sin(t * 0.25) * 6;
    } else if (s.phase === 'enter') {
      // swoop down from high over the room's middle onto Jeet
      const k = ease(s.t / ENTER);
      focus.multiplyScalar(k);
      offY *= 1.9 - 0.9 * k; offZ *= 1.5 - 0.5 * k;
    } else if (s.phase === 'seen') {
      focus.set(jDraw.x, 0, jDraw.z);
      offY *= 0.62; offZ *= 0.62; // the punch-in
    } else if ((s.phase === 'clear' || s.phase === 'end') && room.exit) {
      const k = ease(s.t / (s.phase === 'end' ? END : CLEAR));
      focus.set(jDraw.x, 0, jDraw.z);
      offY *= 0.75 + k * 0.7; offZ *= 0.75 + k * 0.35;
      side = k * 3;
    }
    wantLook.set(focus.x, 0.6, focus.z - 0.6);
    wantPos.set(focus.x + side, offY, focus.z + offZ);
    const f = s.phase === 'seen' ? 1 - Math.exp(-dt * 10) : 1 - Math.exp(-dt * 4.5);
    camPos.lerp(wantPos, f);
    camLook.lerp(wantLook, f);
    shake = Math.max(0, shake - dt);
    const sh = shake * 0.5;
    camera.position.set(camPos.x + (Math.random() - 0.5) * sh, camPos.y + (Math.random() - 0.5) * sh, camPos.z);
    camera.lookAt(camLook);
  }

  function updateMotes(dt, t) {
    const arr = moteGeo.attributes.position.array, rw = room.W * TILE, rh = room.H * TILE;
    for (let i = 0; i < MOTES; i++) {
      const m = mote[i];
      m[1] -= dt * m[3];
      if (m[1] < 0) { m[1] = 5 + Math.random(); m[0] = Math.random(); m[2] = Math.random(); }
      arr[i * 3] = (m[0] - 0.5) * rw + Math.sin(t * 0.6 + m[4]) * 0.4;
      arr[i * 3 + 1] = m[1];
      arr[i * 3 + 2] = (m[2] - 0.5) * rh;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  function ensureRoom(s) {
    if (s === builtFor && s.room === builtRoom && room) return;
    const fresh = s !== builtFor;
    builtFor = s;
    if (s.room !== builtRoom || !room || fresh) {
      builtRoom = s.room;
      buildRoom(s.room);
      jDraw.set(wx(s.j.x), 0, wz(s.j.y));
    }
    snapProps(s);
  }

  return {
    scene, camera,
    intro() {
      setHint('<kbd>SPACE</kbd> start the breakout · <kbd>ESC</kbd> leave');
      showMsg('<b>JEET ESCAPE</b><span>EIGHT ROOMS · ONE JEET · ZERO CHILL</span>', 'title', 1e9);
      speak(say('intro'));
    },
    start(s) {
      card.className = 'je-card hidden';
      msg.className = 'je-msg';
      msgTimer = 0;
      bang.classList.remove('on');
      caughtEl.classList.remove('on');
      hud.room = -1; hud.keys = null; hud.caught = -1; hud.pips = '';
      ensureRoom(s);
      camPos.set(0, 34, 26);
    },
    event,
    summary(s) {
      const stars = s.rooms.reduce((a, b) => a + b.stars, 0);
      const head = s.escaped ? '<b style="color:#7dffb0">ESCAPED!</b>' : `Got through <b>${s.rooms.length}/${LEVELS.length}</b> rooms`;
      return `<p class="rr-line">${head} · caught ${s.caught}× · <b style="color:#ffd25a">★ ${stars}/${LEVELS.length * 3}</b></p>`;
    },
    update(dt, t, s, phase) {
      ensureRoom(s);
      blobN = 0;
      animateJeet(s, dt, t, phase);
      animateGuards(s, dt, t, phase);
      animateProps(s, dt, t);
      while (blobN < 7) blob(0, -99, 0.01);
      blobs.instanceMatrix.needsUpdate = true;
      updateCones(s);
      cones.material.opacity = 0.5 + Math.sin(t * 5) * 0.06;
      updateMotes(dt, t);
      updateCamera(s, dt, t, phase);
      // the HUD
      renderHud(s, phase);
      if (phase === 'play') {
        // the room name as Jeet walks in
        if (s.phase === 'enter' && s.t < 4 && msgTimer < 1.2) showMsg(`<span>ROOM ${s.room + 1} OF ${LEVELS.length}</span><b>${LEVELS[s.room].name}</b><em>${LEVELS[s.room].hint}</em>`, '', 1.9);
        if (s.phase !== 'seen') bang.classList.remove('on');
        if (s.phase !== 'clear' && s.phase !== 'end' && !card.classList.contains('hidden')) card.className = 'je-card hidden';
        let wipeK = 0;
        if (s.phase === 'clear' && s.t > CLEAR - 24) wipeK = (s.t - (CLEAR - 24)) / 24;
        else if (s.phase === 'enter' && s.t < 18 && s.room > 0) wipeK = 1 - s.t / 18;
        wipe.style.opacity = wipeK.toFixed(2);
      } else if (phase === 'result') {
        bang.classList.remove('on');
        card.className = 'je-card hidden';
        wipe.style.opacity = '0';
      }
      if (msgTimer > 0 && (msgTimer -= dt) <= 0) msg.className = 'je-msg';
      if (sayTimer > 0 && (sayTimer -= dt) <= 0) sayEl.classList.remove('pop');
      if (caughtFlash > 0) caughtFlash -= dt;
    },
    dispose() {
      teardown();
      el.innerHTML = '';
      style.remove();
      for (const o of shared) o.dispose?.();
      blobs.dispose();
      sweat.dispose();
      scene.clear();
    },
  };
}

