// Coding Cave, the ride: an office deep in the ice. Yetis code Move at rows
// of glowing desks, and a professor in a suit and glasses teaches it from the
// big screen. Lofi races them (practice coders when he's alone, friends when
// they're here, ../party.js) through ten questions; every right answer goes
// into the file on his monitor and compiles. F opens the lessons. The rules
// are in rules.js; this draws them and runs the HUD.
import game, { TOTAL, READY, PICK } from './rules.js';
import { LESSONS, TOPICS } from './questions.js';
import { codeHtml, chair, codeLength, desk, drawEditor, drawProfessor, drop, glasses, SEAT } from './art.js';
import { mateYeti, mateColor, mateTag } from '../party.js';
import { labelSprite, bakeStatic } from '../../fun/util.js';

export { game };

const READ = 'lofiland.lessons.v1';
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
const LEVEL = ['', 'WARM-UP', 'BUILDER', 'WIZARD'];
const SAY = {
  intro: 'Welcome to the cave! Ten questions, three minutes. New to Move? Open my lessons first.',
  right: ['It compiles!', 'Lovely.', 'Exactly right.', 'You read the docs!', 'Clean code.', 'Ship it!'],
  streak: ['On fire!', 'Unstoppable!', 'Is that a yeti or a compiler?'],
  wrong: ['Not quite.', 'The compiler says no.', 'Good try. Look here:', 'Everyone gets this one once.'],
};
const any = (a) => a[Math.floor(Math.random() * a.length)];
const IDLE = 'module lofi::yeti;\n\n/// Lofi, on chain.\npublic struct Yeti has key {\n    id: UID,\n    level: u64,\n}\n\npublic fun train(yeti: &mut Yeti) {\n    yeti.level = yeti.level + 1;\n}';
// the practice coders: at the other desks when nobody else is here; they never touch the score
const BOTS = [{ name: 'MINTY', hue: 0.44, pace: 12, skill: 0.72 }, { name: 'ROSIE', hue: 0.93, pace: 14, skill: 0.82 }, { name: 'HONEY', hue: 0.11, pace: 17, skill: 0.9 }];
const SEATS = [[-3.1, -0.9], [3.1, -0.9], [-4.3, 3.1], [0, -0.9], [4.3, 3.1]]; // [x, z] of the other desks; Lofi's is at the back, in the middle
const HOME = [0, 3.1];

export function mount(ctx, { el, sfx, fun, party }) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1430);
  scene.fog = new THREE.Fog(0x0d1b3e, 16, 42);
  const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 80);
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o });
  const lit = (color, k = 1.6, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, ...o });
  const box = (w, h, d, m, x, y, z, to = scene) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); to.add(b); return b; };
  const rand = (() => { let a = 11; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
  const M = new THREE.Matrix4(), QT = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
  const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { g: c.getContext('2d'), tex, w, h };
  };
  const instanced = (geo, mat, list, color) => { // list of [x, y, z, sx, sy, sz, rx, ry, rz]
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0], i) => { M.compose(V.set(x, y, z), QT.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); m.setMatrixAt(i, M); if (color) m.setColorAt(i, color(i, list[i])); });
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const cube = new THREE.BoxGeometry(1, 1, 1);

  // ------------------------------------------------ light
  scene.add(new THREE.HemisphereLight(0xd3e4ff, 0x5a4a6a, 1.7));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.1);
  key.position.set(5, 8, 12);
  scene.add(key);
  const stageLight = new THREE.PointLight(0x6fb8ff, 26, 14, 1.5);
  stageLight.position.set(0, 4.2, -4.6);
  const warm = new THREE.PointLight(0xffa24a, 16, 11, 1.6);
  warm.position.set(7.4, 1.8, 2.4);
  const glow = new THREE.PointLight(0x7fc4ff, 3.6, 4, 1.6); // off Lofi's monitor, onto his face
  glow.position.set(0, 2.1, 3.4);
  scene.add(stageLight, warm, glow);

  // ------------------------------------------------ the cave: ice blocks all round, a vault of them overhead
  {
    const floor = canvas(512, 512);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      floor.g.fillStyle = ['#7a5236', '#855b3d', '#714a30', '#8c6243'][Math.floor(rand() * 4)];
      floor.g.fillRect(x * 64 + (y % 2 ? 32 : 0), y * 32, 64, 32);
      if (y % 2 && x === 0) floor.g.fillRect(0, y * 32, 32, 32);
      floor.g.fillStyle = 'rgba(30,16,10,0.45)';
      floor.g.fillRect(0, y * 32 + 30, 512, 2);
      floor.g.fillRect(x * 64 + (y % 2 ? 32 : 0), y * 32, 2, 32);
    }
    floor.tex.wrapS = floor.tex.wrapT = THREE.RepeatWrapping;
    floor.tex.repeat.set(5, 5);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floor.tex, roughness: 0.7 }));
    scene.add(f);
    // the Sui-blue rug under the desks, with the drop woven in
    const rug = canvas(1024, 768), g = rug.g;
    g.fillStyle = '#24417c'; g.fillRect(0, 0, 1024, 768);
    g.lineWidth = 14; g.strokeStyle = '#4da2ff'; g.strokeRect(30, 30, 964, 708);
    g.lineWidth = 5; g.strokeStyle = '#ffd25a'; g.strokeRect(56, 56, 912, 656);
    drop(g, 512, 400, 150, '#3a62a8', '#24417c');
    const r = new THREE.Mesh(new THREE.PlaneGeometry(13, 9.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rug.tex, roughness: 1 }));
    r.position.set(0, 0.012, 1.3);
    scene.add(r);

    const blocks = [];
    const wall = (x, y, z, s) => blocks.push([x + (rand() - 0.5) * 0.35, y, z + (rand() - 0.5) * 0.35, s, s, s]);
    for (let y = 0.45; y < 7.4; y += 0.9) {
      const lean = y > 4 ? (y - 4) * 0.45 : 0;
      for (let x = -10.4; x <= 10.4; x += 0.9) wall(x, y, -8.8 + lean * 0.3 - rand() * 0.3, 0.92);
      for (let z = -8; z <= 10; z += 0.9) for (const s of [-1, 1]) wall(s * (10.2 - lean + rand() * 0.4), y, z, 0.92);
      for (let x = -10.4; x <= 10.4; x += 0.9) if (y > 3.6 || Math.abs(x) > 1.6) wall(x, y, 10.6 - lean * 0.4, 0.92);
    }
    for (let x = -9.6; x <= 9.6; x += 1.2) for (let z = -8.4; z <= 10.2; z += 1.2) blocks.push([x, 8.1 - (x / 9.6) ** 2 * 1.7 + rand() * 0.6, z, 1.24, 1.24, 1.24]);
    instanced(cube, flat(0xffffff, { roughness: 0.7 }), blocks, (i, b) => col.setHSL(0.6 + rand() * 0.02, 0.42, 0.3 + Math.min(1, b[1] / 9) * 0.08 + rand() * 0.08 - 0.06));
    // snow lying along the foot of the walls
    const snow = [];
    for (let k = 0; k < 70; k++) { const s = k % 2 ? 1 : -1, z = -7.6 + rand() * 17; snow.push([s * (9.5 + rand() * 0.4), 0.12, z, 0.7 + rand() * 0.6, 0.24 + rand() * 0.35, 0.7 + rand() * 0.6]); }
    instanced(cube, flat(0xf2f8ff, { roughness: 1 }), snow);
    // icicles, and crystals that light the rock
    const ice = [];
    for (let k = 0; k < 60; k++) { const x = (rand() - 0.5) * 17, len = 0.4 + rand() * 1.1; ice.push([x, 7.6 - (x / 9.6) ** 2 * 1.7 - len / 2, -8 + rand() * 17, 0.12, len, 0.12, Math.PI]); }
    instanced(new THREE.ConeGeometry(1, 1, 5), flat(0xd6efff, { roughness: 0.2, emissive: 0x204a80 }), ice);
    const gems = [], hues = [0x4da2ff, 0x7fe8ff, 0xb48aff, 0xff8ac6];
    for (let k = 0; k < 44; k++) { const s = k % 2 ? 1 : -1, big = 0.16 + rand() * 0.3; gems.push([s * (9.3 - rand() * 0.4), 0.3 + rand() * 5.2, -7.6 + rand() * 17, big * 0.6, big * 1.8, big * 0.6, rand() * 0.7, rand() * 3, -s * (0.5 + rand() * 0.6)]); }
    instanced(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ toneMapped: false }), gems, (i) => col.set(hues[i % 4]).multiplyScalar(1.35));
  }

  // ------------------------------------------------ the stage: the big screen, neon, the lectern
  const big = canvas(1280, 640);
  box(11, 0.3, 2.8, flat(0x2a3760), 0, 0.15, -6.9);
  box(11.04, 0.06, 0.06, lit(0x4da2ff, 1.7), 0, 0.27, -5.49);
  box(7.9, 4.1, 0.16, flat(0x141c33), 0, 3.3, -8.02);
  const bigScreen = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.8), new THREE.MeshBasicMaterial({ map: big.tex, toneMapped: false, color: 0xe4e9f2 }));
  bigScreen.position.set(0, 3.3, -7.93);
  scene.add(bigScreen);
  for (const s of [-1, 1]) { box(0.07, 4.1, 0.07, lit(0x4da2ff, 1.8), s * 4.0, 3.3, -7.9); box(0.07, 3.2, 0.07, lit(0xff7ab8, 1.6), s * 5.2, 2.4, -8.1); }
  const neon = canvas(1024, 176);
  const drawNeon = () => {
    const g = neon.g;
    g.clearRect(0, 0, 1024, 176);
    g.font = '400 118px "Lilita One", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#4da2ff'; g.shadowBlur = 34;
    g.lineWidth = 9; g.strokeStyle = '#7fd0ff'; g.strokeText('CODING CAVE', 512, 92);
    g.shadowBlur = 0; g.fillStyle = '#eaf6ff'; g.fillText('CODING CAVE', 512, 92);
    neon.tex.needsUpdate = true;
  };
  drawNeon();
  const neonSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.1), new THREE.MeshBasicMaterial({ map: neon.tex, transparent: true, toneMapped: false, color: new THREE.Color(1, 1, 1) }));
  neonSign.position.set(0, 6.0, -7.7);
  scene.add(neonSign);

  const prof = new THREE.Group();
  prof.position.set(-4.45, 0.3, -6.1);
  prof.rotation.y = 0.42;
  scene.add(prof);
  const profSwing = { value: new THREE.Vector3() }, profSide = { value: new THREE.Vector2(0.14, 0.14) };
  // the yetis' own arms: a rig of their own each, so everyone types to their own beat
  const seated = { value: SEAT.legs };
  const rigged = (root, swing, side, tint, legs) => root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color) return;
    o.geometry = o.geometry.clone();
    o.material = new THREE.MeshStandardMaterial({ vertexColors: true, color: tint || 0xffffff, roughness: 0.82 });
    ctx.rigLofi(o, swing, side, legs);
  });
  ctx.loadGLB('lofi_anchor.glb').then((gl) => { const b = gl.scene; rigged(b, profSwing, profSide); b.add(glasses(THREE)); b.scale.setScalar(1.16); prof.add(b); }).catch(() => {});
  const pointer = new THREE.Group(); // in his raised hand, at the screen
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 1.5, 6), flat(0xc89a5a));
  stick.position.y = 0.6;
  const tipM = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lit(0xff4a5a, 1.8));
  tipM.position.y = 1.36;
  pointer.add(stick, tipM);
  pointer.position.set(0.72, 1.25, 0.32);
  prof.add(pointer);
  box(0.9, 1.0, 0.5, flat(0x8a5a34), -2.75, 0.8, -5.95).rotation.y = 0.2; // the lectern, with the Sui drop on it
  const crest = canvas(128, 128);
  drop(crest.g, 64, 70, 36, '#8fd0ff', '#8a5a34');
  const cr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: crest.tex, transparent: true }));
  cr.position.set(-2.7, 0.85, -5.69); cr.rotation.y = 0.2;
  scene.add(cr);

  // ------------------------------------------------ the walls: servers on the left, books and a fire on the right
  const leds = [];
  for (let r = 0; r < 4; r++) {
    const z = -3.8 + r * 1.75;
    box(0.9, 3.0, 1.45, flat(0x1a2340), -9.0, 1.5, z);
    for (let y = 0; y < 9; y++) { box(0.04, 0.24, 1.25, flat(0x2c3a66), -8.54, 0.4 + y * 0.3, z); for (let k = 0; k < 7; k++) leds.push([-8.51, 0.4 + y * 0.3, z - 0.5 + k * 0.13, 0.02, 0.06, 0.06]); }
  }
  const ledMesh = instanced(cube, new THREE.MeshBasicMaterial({ toneMapped: false }), leds, (i) => col.set([0x7ee24a, 0x4da2ff, 0x7fe8ff, 0xffd25a][i % 4]));
  {
    const books = [];
    for (const z of [-3.6, -1.2]) {
      box(0.6, 3.3, 2.2, flat(0x5a3820), 9.15, 1.65, z);
      for (let y = 0; y < 4; y++) { box(0.62, 0.07, 2.1, flat(0x8a5a34), 8.98, 0.18 + y * 0.8, z); for (let k = 0; k < 15; k++) if (rand() > 0.12) { const h = 0.42 + rand() * 0.2; books.push([8.86, 0.22 + y * 0.8 + h / 2, z - 0.94 + k * 0.133, 0.34, h, 0.11]); } }
    }
    const spines = [0x4da2ff, 0xe0283a, 0xffd25a, 0x2aa860, 0x7a4fd0, 0xff8ac6, 0xeef4ff, 0x3fd0b0];
    instanced(cube, flat(0xffffff), books, () => col.set(spines[Math.floor(rand() * 8)]));
  }
  const place = (name, s, x, y, z, ry = 0) => { const src = ctx.sources?.[name]; if (!src) return; const o = src.clone(); o.scale.multiplyScalar(s); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); };
  place('fireplace_stone', 1.7, 9.0, 0, 2.4, -Math.PI / 2);
  place('xmas_tree_small', 2.4, 8.3, 0, -6.6);
  place('presents_pile_small', 1.6, 7.3, 0, -6.2, 0.6);
  place('xmas_tree_small', 1.8, -8.4, 0, 6.4);
  for (const x of [-7.4, 7.4]) place('garland_lit', 2, x, 5.2, -7.9);
  // a poster each side of the screen
  const poster = (x, a, b, tone) => {
    const p = canvas(256, 340), g = p.g;
    const paint = () => {
      g.fillStyle = tone; g.fillRect(0, 0, 256, 340);
      g.lineWidth = 12; g.strokeStyle = '#fffdf6'; g.strokeRect(12, 12, 232, 316);
      drop(g, 128, 116, 44, '#ffffff', tone);
      g.fillStyle = '#fffdf6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 42px "Lilita One", system-ui, sans-serif';
      g.fillText(a, 128, 222); g.fillText(b, 128, 270);
      p.tex.needsUpdate = true;
    };
    paint();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), new THREE.MeshBasicMaterial({ map: p.tex, color: 0xd0d6e0 }));
    m.position.set(x, 3.4, -8.0);
    scene.add(m);
    return paint;
  };
  const posters = [poster(-6.9, 'OWN YOUR', 'OBJECTS', '#2c64c0'), poster(6.9, 'TEST', 'THEN SHIP', '#c23a6a')];
  // strings of warm bulbs across the vault
  {
    const bulbs = [];
    for (const z of [-5, -1.4, 2.2, 5.8]) for (let k = 0; k <= 26; k++) { const x = -8.3 + (k / 26) * 16.6; bulbs.push([x, 6.1 - (1 - (((k % 13) - 6.5) / 6.5) ** 2) * 0.75, z, 0.085, 0.1, 0.085]); }
    instanced(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs, (i) => col.set([0xffd27a, 0x8fd8ff, 0xffb0d8, 0xffe9b0][i % 4]).multiplyScalar(1.5));
  }

  // ------------------------------------------------ Lofi at his desk
  const mine = canvas(960, 576);
  const home = desk(THREE, mine.tex, { color: 0x4da2ff });
  home.g.position.set(HOME[0], 0, HOME[1]);
  scene.add(home.g);
  const seatAt = (x, z, color) => { const c = chair(THREE, { color }); c.position.set(x, 0, z + SEAT.z); scene.add(c); return c; };
  seatAt(...HOME, 0x2f7fe0);
  const lofi = new THREE.Group(), swing = { value: new THREE.Vector3(0, 0, SEAT.arms) }, side = { value: new THREE.Vector2(0.14, 0.14) };
  lofi.position.set(HOME[0], SEAT.y, HOME[1] + SEAT.z);
  lofi.rotation.y = Math.PI;
  scene.add(lofi);
  ctx.loadGLB('lofi.glb').then((gl) => { rigged(gl.scene, swing, side, undefined, seated); lofi.add(gl.scene); ctx.dressLofi?.(gl.scene); }).catch(() => {});

  // ------------------------------------------------ the others: practice coders, or whoever is here
  const seats = SEATS.map(([x, z], i) => {
    const c = canvas(320, 192), d = desk(THREE, c.tex, { color: [0x3fd0b0, 0xff7ab8, 0xffb43a, 0xb48aff, 0x7ee24a][i], seed: i + 1 });
    d.g.position.set(x, 0, z);
    scene.add(d.g);
    const seat = seatAt(x, z, [0x2fa890, 0xe0609a, 0xe09a2a, 0x8a62d8, 0x5cb83a][i]);
    const body = new THREE.Group();
    body.position.set(x, SEAT.y, z + SEAT.z);
    body.rotation.y = Math.PI;
    scene.add(body);
    return { c, d, seat, body, who: null, swing: { value: new THREE.Vector3() }, side: { value: new THREE.Vector2(0.14, 0.14) }, pop: null, popT: 0, drawn: '', phase: rand() * 9 };
  });
  // everything that stays put is baked; whoever moves, or comes and goes, is not
  for (const o of [prof, lofi, ...seats.flatMap((s) => [s.body, s.d.g, s.seat])]) o.userData.dynamic = true;
  bakeStatic(THREE, scene, scene);
  const farYeti = ctx.loadGLB('lofi_far.glb').then((gl) => gl.scene);
  const bots = BOTS.map((b) => ({ ...b, n: 0, right: 0, score: 0, streak: 0, wait: b.pace }));
  const okPop = labelSprite(THREE, '✓ compiled', { w: 1.5, color: '#a8ffb8' }), noPop = labelSprite(THREE, '✗ error', { w: 1.3, color: '#ffb3bd' });
  const popOver = (seat, ok) => { seat.pop?.removeFromParent(); seat.pop = (ok ? okPop : noPop).clone(); seat.popT = 1.4; seat.body.add(seat.pop); };
  function screenOf(seat, s) { // what's on another coder's monitor: their run so far
    const k = s ? `${s.n}|${s.right}|${s.score}` : 'idle';
    if (seat.drawn === k) return;
    seat.drawn = k;
    drawEditor(seat.c.g, 320, 192, { file: `${(seat.who?.name || 'open').toLowerCase()}.move`, code: LESSONS[(s?.n || 0) % LESSONS.length].code.split('\n').slice(0, 7).join('\n'), caret: false, term: s ? `${s.right}/${TOTAL} passed` : 'free desk' });
    seat.c.tex.needsUpdate = true;
  }
  const sit = (seat, who, build) => {
    if (seat.who?.key === who?.key) return;
    seat.body.clear();
    seat.pop = null;
    seat.who = who;
    seat.drawn = '';
    if (who) build(seat);
  };
  function seatEveryone() {
    const mates = [...party.mates.values()].slice(0, SEATS.length);
    seats.forEach((seat, i) => {
      const m = mates[i], b = mates.length ? null : bots[i];
      if (m) sit(seat, { key: m.id, name: m.name, mate: m, n: -1 }, () => { const y = mateYeti(ctx, m, { swing: seat.swing, side: seat.side, sit: seated }), t = mateTag(ctx, m, 1.7); t.position.y = 2.35; seat.body.add(y, t); seat.who.tick = y.userData; seat.d.light.color.copy(mateColor(THREE, m)).multiplyScalar(1.6); });
      else if (b) sit(seat, { key: b.name, name: b.name, bot: b }, () => {
        const holder = new THREE.Group(), t = labelSprite(THREE, b.name, { w: 1.25, color: '#ffffff' });
        t.position.y = 2.35;
        seat.body.add(holder, t);
        farYeti.then((src) => { const y = src.clone(true); rigged(y, seat.swing, seat.side, new THREE.Color().setHSL(b.hue, 0.55, 0.78), seated); holder.add(y); }).catch(() => {});
      });
      else sit(seat, null);
    });
  }
  function runBots(dt) {
    if (party.mates.size) return;
    bots.forEach((b, i) => {
      if (b.n >= TOTAL || (b.wait -= dt) > 0) return;
      const ok = Math.random() < b.skill;
      b.n++;
      if (ok) { b.score += 115 + Math.floor(Math.random() * 25) + Math.min(50, 10 * b.streak); b.streak++; b.right++; } else b.streak = 0;
      b.wait = b.pace * (0.65 + Math.random() * 0.7) + (ok ? 0 : 4);
      popOver(seats[i], ok);
    });
  }
  const field = (s) => { // everyone's place, best first
    const list = party.mates.size
      ? [...party.mates].filter(([, m]) => m.d).map(([id, m]) => ({ id, name: m.name, hue: m.hue, n: m.d[0], score: m.d[2] }))
      : bots.map((b) => ({ id: b.name, name: b.name, hue: b.hue, n: b.n, score: b.score }));
    list.push({ id: null, name: 'You', hue: fun.presence?.me?.().hue ?? 0.58, n: s.log.length, score: s.score });
    return list.sort((a, b) => b.score - a.score || (a.id === null ? -1 : 1));
  };

  // ------------------------------------------------ confetti and sparks
  const BITS = 90, bits = Array.from({ length: BITS }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: 0, life: 0 }));
  const bitMesh = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ toneMapped: false }), BITS);
  bitMesh.frustumCulled = false;
  bits.forEach((_, i) => { bitMesh.setColorAt(i, col.set([0x4da2ff, 0xffd25a, 0xff7ab8, 0x7ee24a, 0xffffff][i % 5]).multiplyScalar(1.3)); bitMesh.setMatrixAt(i, M.makeScale(0, 0, 0)); });
  scene.add(bitMesh);
  let bitAt = 0;
  const burst = (x, y, z, n, up = 3.4) => { for (let k = 0; k < n; k++) { const b = bits[bitAt++ % BITS]; b.p.set(x, y, z); b.v.set((Math.random() - 0.5) * 3.4, up * (0.5 + Math.random() * 0.7), (Math.random() - 0.5) * 3); b.life = 1.5; } };

  // ------------------------------------------------ the HUD
  el.innerHTML = `
    <div class="cc-title"><small>THE</small>CODING CAVE<span>Learn Move. Race yetis. Ship code.</span></div>
    <div class="cc-race hidden"><h5>THE RACE <small>practice coders</small></h5><ul></ul></div>
    <div class="cc-card hidden"><header><b class="cc-topic"></b><em class="cc-lv"></em><span class="cc-pips"></span></header>
      <h3></h3><pre></pre><div class="cc-fast"><i></i></div><div class="cc-answers"></div></div>
    <div class="cc-prof"><canvas width="96" height="88"></canvas><p></p></div>
    <button type="button" class="cc-lessons"><kbd>F</kbd> Lessons <span></span></button>
    <div class="cc-flash"></div>
    <div class="cc-hint"></div>
    <div class="ride-panel cc-book hidden"></div>`;
  const q = (s) => el.querySelector(s);
  const card = q('.cc-card'), answers = q('.cc-answers'), book = q('.cc-book'), flash = q('.cc-flash'), hint = q('.cc-hint'), profBox = q('.cc-prof'), face = q('.cc-prof canvas').getContext('2d'), race = q('.cc-race');
  let talk = 0;
  const speak = (html, secs = 6) => { profBox.querySelector('p').innerHTML = html; profBox.classList.remove('say'); void profBox.offsetWidth; profBox.classList.add('say'); talk = Math.min(secs, 4); };
  drawProfessor(face, 4);

  let read = new Set();
  try { read = new Set(JSON.parse(localStorage.getItem(READ) || '[]')); } catch {}
  const lessonsBtn = () => { q('.cc-lessons span').textContent = `${read.size}/${LESSONS.length}`; };
  lessonsBtn();
  let page = 0;
  function openLesson(i) {
    page = (i + LESSONS.length) % LESSONS.length;
    const l = LESSONS[page];
    read.add(page);
    try { localStorage.setItem(READ, JSON.stringify([...read])); } catch {}
    lessonsBtn();
    book.innerHTML = `<nav>${LESSONS.map((x, k) => `<button type="button" data-l="${k}" class="${k === page ? 'on' : ''}">${read.has(k) ? '✓' : k + 1} ${x.t}</button>`).join('')}</nav>
      <section><h3>${l.t}</h3><p>${l.text}</p><pre>${codeHtml(l.code)}</pre>
      <footer><button type="button" data-l="${page + 1}">${page + 1 < LESSONS.length ? 'Next lesson ▸' : 'Back to the first ▸'}</button><a href="https://move-book.com" target="_blank" rel="noopener">The Move Book ↗</a><button type="button" class="x" data-close>✕ Close <kbd>F</kbd></button></footer></section>`;
    paintBig(null);
  }
  function togglePanel(on = book.classList.contains('hidden')) {
    book.classList.toggle('hidden', !on);
    el.dataset.book = on ? 1 : '';
    if (on) { const next = LESSONS.findIndex((_, k) => !read.has(k)); openLesson(next < 0 ? page : next); } else if (last.s) paintBig(last.phase === 'play' ? last.s : null);
    return true;
  }
  book.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) return void togglePanel(false); const b = e.target.closest('[data-l]'); if (b) { openLesson(+b.dataset.l); sfx.pop(); } });
  q('.cc-lessons').addEventListener('click', () => togglePanel());

  let send = () => {}; // the runtime takes the buttons an answer stands for
  answers.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) send(PICK[+b.dataset.k]); });
  profBox.addEventListener('click', () => { if (last.s && last.phase === 'play' && last.s.phase !== 'ask') send(16); });

  const last = { s: null, phase: '' };
  const item = (s) => s.list[s.n];
  function ask(s) {
    const { q: Q, a } = item(s);
    card.className = 'cc-card in';
    q('.cc-topic').textContent = TOPICS[Q.t];
    q('.cc-lv').textContent = `${'★'.repeat(Q.lv)} ${LEVEL[Q.lv]}`;
    q('.cc-pips').innerHTML = Array.from({ length: TOTAL }, (_, i) => `<i class="${i < s.log.length ? (s.log[i] ? 'ok' : 'no') : i === s.n ? 'now' : ''}"></i>`).join('');
    q('.cc-card h3').textContent = Q.q;
    const pre = q('.cc-card pre');
    pre.innerHTML = Q.code ? codeHtml(Q.code) : '';
    pre.classList.toggle('hidden', !Q.code);
    const code = Q.code?.includes('____');
    answers.className = `cc-answers${code ? ' code' : ''}`;
    answers.innerHTML = a.map((t, k) => `<button type="button" data-k="${k}"><kbd>${k + 1}</kbd><span></span></button>`).join('');
    [...answers.children].forEach((b, k) => { b.lastChild.textContent = a[k]; });
    typed = 0;
    paintBig(s);
  }
  const mark = (s) => [...answers.children].forEach((b, k) => { b.className = s.phase === 'ask' ? (k === s.cur ? 'cur' : '') : k === item(s).right ? 'ok' : k === s.pick ? 'no' : 'dim'; });

  // the big screen: the title between rounds, a lesson when one is open, the question's subject while playing
  function paintBig(s) {
    const { g, w, h } = big, gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#17408f'); gr.addColorStop(1, '#0c1c48');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(127,208,255,0.09)';
    for (let i = 0; i < 9; i++) g.fillRect(i * 160 - 30, 0, 60, h);
    const head = (a, b) => { g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffd25a'; g.font = '400 58px "Lilita One", system-ui, sans-serif'; g.fillText(a, 56, 92); g.fillStyle = '#cfe3ff'; g.font = '800 34px Nunito, system-ui, sans-serif'; g.fillText(b, 56, 142); };
    drop(g, w - 96, 84, 34, '#8fd0ff', '#123272');
    if (!book.classList.contains('hidden')) {
      head(LESSONS[page].t, `Lesson ${page + 1} of ${LESSONS.length}`);
      drawSlide(g, LESSONS[page].code, null);
    } else if (s) {
      const { q: Q } = item(s), done = s.phase !== 'ask';
      head(TOPICS[Q.t], `Question ${s.n + 1} of ${TOTAL}`);
      if (Q.code) drawSlide(g, Q.code, done && Q.code.includes('____') ? Q.a[0] : null);
      else { g.fillStyle = '#ffffff'; g.font = '800 48px Nunito, system-ui, sans-serif'; wrap(g, done ? Q.a[0] : Q.q, 56, 270, w - 130, 62); }
    } else {
      head('Move on Sui', 'with your professor, live from the ice');
      drawSlide(g, IDLE, null);
    }
    big.tex.needsUpdate = true;
  }
  const drawSlide = (g, code, fill) => { const sub = { g }; g.save(); g.translate(56, 176); drawEditor(sub.g, 1168, 420, { code, fill, caret: false, file: 'lesson.move', term: '$ sui move test' }); g.restore(); };
  const wrap = (g, text, x, y, w, lh) => { let line = ''; for (const word of text.split(' ')) { const t = line ? `${line} ${word}` : word; if (g.measureText(t).width > w) { g.fillText(line, x, y); y += lh; line = word; } else line = t; } g.fillText(line, x, y); };

  // Lofi's own monitor: the question's code, typed in as it comes up; the answer lands in the gap
  let typed = 0, mineKey = '';
  function paintMine(s, playing) {
    const Q = playing ? item(s).q : null, src = Q ? Q.code || `/// ${TOPICS[Q.t]}\n/// question ${s.n + 1}\n\n${LESSONS[s.n % LESSONS.length].code}` : IDLE;
    const state = playing && s.phase !== 'ask' ? s.phase : '', fill = state && src.includes('____') ? item(s).a[s.pick] : null;
    const len = codeLength(src, fill), upto = playing ? Math.min(len, Math.floor(typed)) : Math.floor(typed) % (len + 60);
    const k = `${playing ? s.n : 'x'}|${upto}|${state}|${Math.floor(last.t * 2) % 2}`;
    if (k === mineKey) return;
    mineKey = k;
    drawEditor(mine.g, mine.w, mine.h, { file: 'yeti.move', code: src, upto, fill, caret: Math.floor(last.t * 2) % 2 === 0, state, term: state === 'right' ? '✓ build passed' : state === 'wrong' ? '✗ error: try again' : '$ sui move build' });
    mine.tex.needsUpdate = true;
  }

  document.fonts?.load('100px "Lilita One"').then(() => document.fonts.load('800 30px Nunito')).then(() => { drawNeon(); posters.forEach((p) => p()); paintBig(last.phase === 'play' ? last.s : null); }).catch(() => {});

  // ------------------------------------------------ the camera
  const shot = { p: new THREE.Vector3(), l: new THREE.Vector3(), off: 0 }, now = { p: new THREE.Vector3(3.9, 2.6, 6.4), l: new THREE.Vector3(0, 1.7, 3.5), off: 0 };
  let opening = 0, punch = 0, resultT = 0;
  const aim = (px, py, pz, lx, ly, lz, off) => { shot.p.set(px, py, pz); shot.l.set(lx, ly, lz); shot.off = off; };
  const wide = () => innerWidth / innerHeight > 1.15;

  paintBig(null);
  return {
    scene, camera,
    buttonsOnly: true, // a tap is for the answers, not for A
    keys: { Digit1: PICK[0], Digit2: PICK[1], Digit3: PICK[2], Digit4: PICK[3], Numpad1: PICK[0], Numpad2: PICK[1], Numpad3: PICK[2], Numpad4: PICK[3] },
    onButtons(fn) { send = fn; },
    intro() { speak(SAY.intro, 5); },
    preroll() { opening = 3.2; card.classList.add('hidden'); sfx.whoosh(); return 3.2; },
    start(s) {
      togglePanel(false);
      bots.forEach((b) => Object.assign(b, { n: 0, right: 0, score: 0, streak: 0, wait: b.pace * (0.8 + Math.random() * 0.5) }));
      Object.assign(last, { s, phase: 'play' });
      resultT = 0;
      speak('Read the code, pick the answer. Quick ones score more!', 3);
      ask(s);
      card.classList.add('hidden');
    },
    event(e, s) {
      if (e === 'move') sfx.pop();
      if (e === 'next') { ask(s); sfx.tick(false); profBox.classList.remove('ok', 'no', 'tell'); }
      if (e === 'right' || e === 'wrong') {
        const ok = e === 'right', Q = item(s).q;
        mark(s);
        if (Q.code?.includes('____')) q('.cc-card pre').innerHTML = codeHtml(Q.code, Q.a[0], 'done');
        q('.cc-pips').children[s.n].className = ok ? 'ok' : 'no';
        flash.textContent = ok ? `+${s.gain}${s.streak > 1 ? `  ·  ${s.streak} IN A ROW` : ''}` : 'NOT THIS TIME';
        flash.className = 'cc-flash';
        void flash.offsetWidth;
        flash.className = `cc-flash on ${e}`;
        card.classList.add(ok ? 'yes' : 'shake');
        speak(`<b>${ok ? any(s.streak >= 3 ? SAY.streak : SAY.right) : any(SAY.wrong)}</b> ${Q.why}`, ok ? 2.4 : 5);
        profBox.classList.add('tell', ok ? 'ok' : 'no');
        paintBig(s);
        if (ok) { typed = 1e6; burst(HOME[0], 2.3, HOME[1], 16 + Math.min(4, s.streak) * 6); punch = 1; s.streak >= 3 ? sfx.goldChime() : sfx.chime(s.streak); } else { typed = 1e6; sfx.buzz(); }
      }
      if (e === 'finish' || e === 'timeup') { card.classList.add('hidden'); profBox.classList.remove('ok', 'no', 'tell'); }
    },
    pack(s, phase) { return { every: 4000, key: `${phase}${s.log.length}`, d: [s.log.length, s.right, s.score, s.streak, phase === 'result' ? 1 : 0] }; },
    standings(s, phase) {
      if (phase === 'intro' || ![...party.mates.values()].some((m) => m.d)) return null;
      return field(s).map((r) => ({ id: r.id, text: `${r.score} · ${r.n}/${TOTAL}` }));
    },
    summary(s) {
      const list = field(s), at = list.findIndex((r) => r.id === null), missed = s.list.filter((_, i) => s.log[i] === false);
      setTimeout(() => speak(s.right === TOTAL ? '<b>Ten out of ten.</b> I have nothing left to teach you.' : missed.length ? 'Have a look at what you missed, then go again.' : 'Time! Go again and beat the clock.', 4), 60);
      if (at === 0) for (const x of [-1.6, 0, 1.6]) burst(x, 2.2, 3.6, 30, 5);
      return `<p class="rr-line"><b>${ORD[at]} of ${list.length}</b>${party.mates.size ? '' : ' against the practice coders'} · ${s.right}/${TOTAL} right · best run ${s.best}</p>
        ${missed.length ? `<div class="cc-missed">${missed.map(({ q: Q }) => `<div><b></b><span></span></div>`).join('')}</div>` : ''}`;
    },
    // (the missed questions hold code and brackets, so they go in as text)
    afterResult(s) {
      const missed = s.list.filter((_, i) => s.log[i] === false);
      document.querySelectorAll('#rideResult .cc-missed > div').forEach((d, i) => { d.firstChild.textContent = `${missed[i].q.q} → ${missed[i].q.a[0]}`; d.lastChild.textContent = missed[i].q.why; });
    },
    togglePanel: () => togglePanel(),
    closePanel: () => { if (book.classList.contains('hidden')) return false; togglePanel(false); return true; },
    update(dt, t, s, phase) {
      const playing = phase === 'play', opened = phase === 'opening';
      Object.assign(last, { s, phase, t });
      seatEveryone();
      if (playing) runBots(dt);
      el.dataset.phase = phase;
      if (playing && card.classList.contains('hidden') && !s.done) card.className = 'cc-card in';
      if (playing) {
        mark(s);
        q('.cc-fast i').style.width = `${s.phase === 'ask' ? Math.max(0, 1 - (s.t - READY) / (24 * 50)) * 100 : 0}%`;
      }
      hint.innerHTML = phase === 'intro' ? '<kbd>SPACE</kbd> start the race · <kbd>F</kbd> lessons first · <kbd>ESC</kbd> leave'
        : playing ? (s.phase === 'ask' ? '<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> or tap an answer' : '<kbd>SPACE</kbd> next question') : '';
      // the race, when it's against the practice coders (friends have the party's own board)
      const mates = party.mates.size > 0;
      race.classList.toggle('hidden', !playing || mates);
      if (playing && !mates) {
        const html = field(s).map((r) => `<li class="${r.id === null ? 'me' : ''}"><i style="background:hsl(${Math.round(r.hue * 360)} 70% 60%)"></i><b>${r.name}</b><span>${r.score}</span><u style="width:${(r.n / TOTAL) * 100}%"></u></li>`).join('');
        if (race.dataset.k !== html) { race.dataset.k = html; race.lastChild.innerHTML = html; }
      }

      // typing: Lofi's paws go while there's code to type, and rest while he thinks
      const Q = playing ? item(s).q : null, len = Q?.code ? codeLength(Q.code, null) : 90;
      const busy = !playing || (s.phase === 'ask' && typed < len);
      typed += dt * (playing ? 85 : 16);
      if (typed > 1e5 && !playing) typed = 0;
      const cheer = playing && s.phase === 'right' && s.t < 70;
      const goal = cheer ? 0.4 : 0.14;
      swing.value.y += ((busy ? Math.sin(t * 22) * 0.09 : Math.sin(t * 3) * 0.02) - swing.value.y) * Math.min(1, dt * 30);
      swing.value.z += ((cheer ? -2.7 : SEAT.arms + (busy ? Math.sin(t * 11) * 0.05 : 0)) - swing.value.z) * Math.min(1, dt * 12);
      side.value.x += (goal - side.value.x) * Math.min(1, dt * 12);
      side.value.y = side.value.x;
      lofi.position.y = SEAT.y + (cheer ? Math.abs(Math.sin(s.t * 0.13)) * 0.22 : Math.sin(t * 2.2) * 0.012);
      lofi.rotation.z = playing && s.phase === 'wrong' ? Math.sin(t * 5) * 0.03 : 0;
      paintMine(s, playing || opened);

      seats.forEach((seat, i) => {
        const b = seat.who?.bot, m = seat.who?.mate, w = seat.who;
        seat.d.g.visible = seat.seat.visible = !!w; // no empty desks in the way
        const go = t * (1 + i * 0.07) + seat.phase;
        seat.swing.value.set(0, Math.sin(go * 20) * 0.09, SEAT.arms + Math.sin(go * 9) * 0.05);
        seat.body.position.y = SEAT.y + Math.sin(go * 2.1) * 0.014;
        if (b) screenOf(seat, b);
        if (m) {
          w.tick?.tick?.(t);
          const d = m.d;
          if (d) { if (w.n >= 0 && d[0] > w.n) popOver(seat, d[1] > w.r); w.n = d[0]; w.r = d[1]; }
          screenOf(seat, d ? { n: d[0], right: d[1], score: d[2] } : null);
        }
        if (seat.pop) { seat.popT -= dt; seat.pop.position.y = 2.75 + (1.4 - seat.popT) * 0.35; if (seat.popT <= 0) { seat.pop.removeFromParent(); seat.pop = null; } }
      });

      // the professor: a hand to the screen while he teaches
      talk = Math.max(0, talk - dt);
      const pt = talk > 0 ? 1 : 0.35;
      profSide.value.y += ((talk > 0 ? 1.35 : 0.9) + Math.sin(t * 2.6) * 0.12 * pt - profSide.value.y) * Math.min(1, dt * 6);
      profSwing.value.z = -0.12 + Math.sin(t * 1.7) * 0.05;
      pointer.position.set(0.5 + Math.sin(profSide.value.y) * 0.6, 1.5 - Math.cos(profSide.value.y) * 0.75, 0.22);
      pointer.rotation.z = -0.95 + Math.sin(t * 2.6) * 0.1 * pt;
      prof.rotation.y = 0.42 + Math.sin(t * 0.7) * 0.14;
      prof.position.y = 0.3 + (talk > 0 ? Math.abs(Math.sin(t * 7)) * 0.035 : 0);
      const mouth = talk > 0 && Math.sin(t * 18) > 0 ? 1 : 0;
      if (profBox.dataset.m !== String(mouth)) { profBox.dataset.m = mouth; drawProfessor(face, 4, mouth); }

      // lights that live: the servers blink, the fire flickers, the neon hums
      if (Math.floor(t * 8) !== last.led) { last.led = Math.floor(t * 8); for (let k = 0; k < 22; k++) { const i = Math.floor(Math.random() * leds.length); ledMesh.setColorAt(i, col.set([0x7ee24a, 0x4da2ff, 0x7fe8ff, 0xffd25a, 0x101a34][Math.floor(Math.random() * 5)])); } ledMesh.instanceColor.needsUpdate = true; }
      warm.intensity = 15 + Math.sin(t * 11) * 1.6 + Math.sin(t * 7.3) * 1.4;
      neonSign.material.color.setScalar(1 + Math.sin(t * 2) * 0.06);
      const mood = playing ? (s.phase === 'right' ? 0x5affa0 : s.phase === 'wrong' ? 0xff5a78 : 0x7fc4ff) : 0x7fc4ff;
      glow.color.lerp(col.set(mood), Math.min(1, dt * 8));

      bits.forEach((b, i) => {
        if (b.life <= 0) return;
        b.life -= dt; b.v.y -= 7.5 * dt; b.p.addScaledVector(b.v, dt); b.r += dt * 9;
        if (b.p.y < 0.04) { b.p.y = 0.04; b.v.multiplyScalar(0.5); }
        const k = Math.max(0, Math.min(1, b.life * 2)) * 0.085;
        bitMesh.setMatrixAt(i, M.compose(b.p, QT.setFromEuler(E.set(b.r, b.r * 0.7, 0)), S.set(k, k * 0.35, k)));
      });
      bitMesh.instanceMatrix.needsUpdate = true;

      // the camera: a slow turn round the office; over Lofi's shoulder in the race; a look at the professor when he has to explain
      const W = wide();
      if (phase === 'intro') {
        const a = 0.42 + Math.sin(t * 0.22 - 0.6) * 0.55; // from his face at the keys, round to what's on his screen
        aim(Math.cos(a) * 4.1, 2.25 + Math.sin(t * 0.21) * 0.2, 3.9 + Math.sin(a) * 4.1, 0.1, 1.75, 3.5, 0);
      } else if (opened) {
        opening -= dt;
        const k = 1 - Math.max(0, opening) / 3.2; // from the big screen, back over the coders' heads, down behind Lofi
        k < 0.42 ? aim(-1.4 + k * 2, 3.3, -2.6 + k * 2, -1.2, 2.6, -8, 0) : aim(1.9, 2.75, 7.4, -0.15, 1.75, 1.2, W ? 0.2 : 0);
      } else if (playing) {
        if (s.phase === 'wrong' && s.t > 25) aim(-0.7, 2.5, -1.7, W ? -4 : -4.3, W ? 2 : 1.4, -7, W ? 0.2 : 0);
        else aim(1.75 + Math.sin(t * 0.3) * 0.12, 2.75 + Math.sin(t * 0.4) * 0.05, 7.3, -0.15, 1.72, 1.2, W ? 0.2 : 0);
      } else {
        resultT += dt;
        const a = 0.2 + Math.sin(resultT * 0.25) * 0.4;
        aim(Math.cos(a) * 4, 2.1, 3.9 + Math.sin(a) * 4, 0, 1.5, 3.7, W ? 0.24 : 0);
      }
      const ease = 1 - Math.exp(-dt * (opened ? 2.6 : phase === 'intro' ? 1.4 : 3.2));
      now.p.lerp(shot.p, ease); now.l.lerp(shot.l, ease); now.off += (shot.off - now.off) * ease;
      punch = Math.max(0, punch - dt * 2.4);
      camera.position.copy(now.p);
      camera.lookAt(now.l);
      camera.fov = (W ? 46 : 62) - punch * punch * 3;
      camera.setViewOffset(innerWidth, innerHeight, innerWidth * now.off, W || phase !== 'play' ? 0 : innerHeight * 0.22, innerWidth, innerHeight);
    },
    dispose() {
      el.innerHTML = '';
      delete el.dataset.phase;
      delete el.dataset.book;
      scene.traverse((o) => {
        if (!o.isMesh && !o.isSprite) return;
        if (o.isMesh) o.geometry?.dispose();
        for (const m of [o.material].flat()) { if (m?.map?.isCanvasTexture) m.map.dispose(); }
      });
    },
  };
}
