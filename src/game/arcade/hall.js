// The Lofi Arcade: an open-fronted hall just inside the Arena District's
// gate, on the right, with a row of real cabinets, each running its own 2D
// game (registry.js). Every cabinet has its own shape and control deck, a
// marquee, a poster on the wall above it and a live screen playing its
// attract mode. Walk up and press E
// to sit down: the cabinet's screen fills the view, the 3D Den pauses, and
// the round runs on a fixed step with its buttons recorded, so the score
// server can replay it before signing a score for the board on Sui.
import games from './registry.js';
import { W, H, BTN, PAL, text, textWidth, seeded, recorder, attractLine } from './kit.js';
import { labelSprite, bakeStatic } from '../fun/util.js';
import * as sfx from '../fun/audio.js';
import D from '../../sui/deployment.json';

const STEP = 1 / 60;
const DIRECTOR = typeof location !== 'undefined' && new URLSearchParams(location.search).has('director'); // N: autopilot for recording
const KEYS = {
  ArrowLeft: BTN.LEFT, KeyA: BTN.LEFT, ArrowRight: BTN.RIGHT, KeyD: BTN.RIGHT, ArrowUp: BTN.UP, KeyW: BTN.UP, ArrowDown: BTN.DOWN, KeyS: BTN.DOWN,
  Space: BTN.A, KeyZ: BTN.A, KeyJ: BTN.A, KeyX: BTN.B, KeyK: BTN.B, ShiftLeft: BTN.B, ShiftRight: BTN.B,
};
const fit = (str, w, max) => { let k = max; while (k > 1 && textWidth(str, k) > w) k--; return k; };

// a canvas and the texture that shows it
function canvasTex(THREE, w, h, { pixel = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (pixel) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; }
  return { c, g: c.getContext('2d'), tex };
}

// a game's marquee: its title in pixel letters on its colours
function drawMarquee(g, game, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, game.color);
  gr.addColorStop(1, PAL.night);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = game.accent;
  g.fillRect(0, 0, w, Math.max(2, h / 16));
  g.fillRect(0, h - Math.max(2, h / 16), w, Math.max(2, h / 16));
  const k = fit(game.name, w * 0.9, Math.floor(h / 8));
  text(g, game.name, w / 2 + k / 2, (h - 5 * k) / 2 + k / 2, { align: 'center', scale: k, color: 'rgba(0,0,0,0.55)' });
  text(g, game.name, w / 2, (h - 5 * k) / 2, { align: 'center', scale: k, color: game.accent });
}

export function createArcade(ctx, fun) {
  const { THREE, scene, world } = ctx;
  const A = world.district?.arcade;
  if (!A) return { open: false, update() {}, runOf: () => null, games };
  // its open front faces the gate, so the neon sign and the cabinets are the first thing you see
  const [CX, CZ] = A.center;
  const X0 = CX - 6.7, X1 = CX + 6.7, ZF = CZ - 6, ZB = CZ + 6;
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, ...o });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const root = new THREE.Group(); // the whole hall, baked into a few meshes once it's built
  scene.add(root);
  const box = (w, h, d, m, x, y, z, parent = root) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    parent.add(b);
    return b;
  };
  const plane = (w, h, map, x, y, z, ry = 0, parent = root) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    p.position.set(x, y, z);
    p.rotation.y = ry;
    parent.add(p);
    return p;
  };

  // ------------------------------------------------ the hall
  {
    const fl = canvasTex(THREE, 64, 64, { pixel: true });
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { fl.g.fillStyle = (x + y) % 2 ? '#2a1d5c' : '#3b2a7a'; fl.g.fillRect(x * 32, y * 32, 32, 32); }
    fl.g.fillStyle = '#ff7ab8';
    fl.g.fillRect(31, 31, 2, 2);
    fl.tex.wrapS = fl.tex.wrapT = THREE.RepeatWrapping;
    fl.tex.repeat.set((X1 - X0) / 2, (ZB - ZF) / 2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ZB - ZF).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fl.tex, roughness: 0.5 }));
    floor.position.set(CX, 0.035, CZ);
    floor.receiveShadow = true;
    root.add(floor);
  }
  const wallM = flat(0x3a2a7a), trimM = flat(0x1b2336);
  box(X1 - X0 + 0.4, 4.8, 0.4, wallM, CX, 2.4, ZB);
  for (const x of [X0, X1]) box(0.4, 4.8, ZB - ZF - 3.2, wallM, x, 2.4, (ZB + ZF + 3.2) / 2);
  // neon strips along the walls (they bloom)
  const pink = glow(0xff4fa3), cyan = glow(0x4fe3ff);
  box(X1 - X0, 0.08, 0.06, pink, CX, 4.6, ZB - 0.23);
  box(X1 - X0, 0.06, 0.06, cyan, CX, 0.25, ZB - 0.23);
  for (const [x, s] of [[X0, 1], [X1, -1]]) { box(0.06, 0.08, ZB - ZF - 3.2, pink, x + s * 0.23, 4.6, (ZB + ZF + 3.2) / 2); box(0.06, 0.06, ZB - ZF - 3.2, cyan, x + s * 0.23, 0.25, (ZB + ZF + 3.2) / 2); }
  // the front: two pillars and the neon sign between them
  for (const x of [X0, X1]) { box(0.7, 5.8, 0.7, trimM, x, 2.9, ZF + 0.3); box(0.8, 0.2, 0.8, glow(0xffd25a), x, 5.9, ZF + 0.3); }
  box(X1 - X0, 1.5, 0.35, trimM, CX, 5.2, ZF + 0.3);
  {
    const sg = canvasTex(THREE, 1024, 192);
    const g = sg.g;
    g.fillStyle = '#0d1630';
    g.fillRect(0, 0, 1024, 192);
    g.shadowColor = '#ff4fa3';
    g.shadowBlur = 24;
    for (let i = 0; i < 2; i++) text(g, 'LOFI ARCADE', 512, 30, { align: 'center', scale: 18, color: i ? '#ffe0f0' : '#ff4fa3' });
    g.shadowColor = '#4fe3ff';
    g.shadowBlur = 12;
    text(g, 'FREE PLAY * HIGH SCORES ON SUI', 512, 140, { align: 'center', scale: 5, color: '#bff6ff' });
    g.shadowBlur = 0;
    for (const s of [-1, 1]) plane(X1 - X0 - 0.4, 1.35, sg.tex, CX, 5.2, ZF + 0.3 + s * 0.18, s < 0 ? Math.PI : 0);
  }
  // Sui banners on the pillars, as in every good arcade on Sui
  {
    const bn = canvasTex(THREE, 128, 256);
    const g = bn.g;
    g.fillStyle = '#2c5ea8';
    g.fillRect(0, 0, 128, 220);
    g.beginPath(); g.moveTo(0, 220); g.lineTo(64, 256); g.lineTo(128, 220); g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(64, 50);
    g.bezierCurveTo(30, 100, 26, 130, 34, 150);
    g.arc(64, 146, 31, Math.PI * 0.92, Math.PI * 0.08, true);
    g.bezierCurveTo(102, 130, 98, 100, 64, 50);
    g.stroke();
    g.fillStyle = '#ffd25a';
    g.fillRect(0, 0, 128, 10);
    for (const x of [X0, X1]) for (const s of [-1, 1]) plane(0.9, 1.8, bn.tex, x, 3.6, ZF + 0.3 + s * 0.37, s < 0 ? Math.PI : 0);
  }
  // the roof: a slab over the whole hall reaching out over the front, neon along its edges
  {
    const RZ0 = ZF + 0.55, RZ1 = ZB + 0.45, RY = 4.95;
    box(X1 - X0 + 1.2, 0.32, RZ1 - RZ0, trimM, CX, RY, (RZ0 + RZ1) / 2);
    box(X1 - X0 + 0.8, 0.14, RZ1 - RZ0 - 0.4, flat(0x2a1d5c), CX, RY + 0.22, (RZ0 + RZ1) / 2); // a raised deck
    box(X1 - X0 + 1.24, 0.07, 0.07, pink, CX, RY - 0.12, RZ1 + 0.02);
    for (const x of [X0 - 0.62, X1 + 0.62]) box(0.07, 0.07, RZ1 - RZ0, cyan, x, RY - 0.12, (RZ0 + RZ1) / 2);
    box(X1 - X0 + 0.4, 0.4, 0.14, trimM, CX, RY - 0.5, ZF + 0.62); // the fascia behind the sign, so the front reads closed
    // a ceiling lit from inside: a soft panel the cabinets glow under
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 - 0.4, ZB - ZF - 1.4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1d1440 }));
    ceil.position.set(CX, RY - 0.17, (ZF + 1.2 + ZB) / 2);
    root.add(ceil);
    for (let k = 0; k < 4; k++) box(0.18, 0.05, ZB - ZF - 2.4, k % 2 ? cyan : pink, X0 + 1.6 + k * ((X1 - X0 - 3.2) / 3), RY - 0.2, (ZF + 1.2 + ZB) / 2);
  }

  // colliders: the back wall, the side walls, the pillars
  ctx.addCollider?.(X0, ZB, 0.4, X1, ZB);
  ctx.addCollider?.(X0, ZF + 3.2, 0.4, X0, ZB);
  ctx.addCollider?.(X1, ZF + 3.2, 0.4, X1, ZB);
  for (const x of [X0, X1]) ctx.addCollider?.(x, ZF + 0.3, 0.55);

  // ------------------------------------------------ the cabinets
  const SHAPES = {
    upright: { w: 1.0, h: 1.95, screen: [0.78, 0.46], tilt: 0.14 },
    tall: { w: 0.95, h: 2.25, screen: [0.74, 0.5], tilt: 0.1 },
    wide: { w: 1.35, h: 1.9, screen: [1.06, 0.6], tilt: 0.16 },
    slant: { w: 1.05, h: 1.7, screen: [0.82, 0.48], tilt: 0.42 },
  };
  const ZC = ZB - 0.65; // the cabinets' middle, backs to the wall
  const span = 3.05, n = games.length;
  const cabs = games.map((game, i) => {
    const x = X1 - 1.9 - i * span - (4 - n) * span / 2;
    const S = SHAPES[game.cabinet?.shape] || SHAPES.upright;
    const grp = new THREE.Group();
    grp.position.set(x, 0, ZC);
    grp.rotation.y = Math.PI; // faces the door
    root.add(grp);
    const bodyM = flat(new THREE.Color(game.color).getHex()), acc = new THREE.Color(game.accent).getHex(), dark = flat(0x141a2a);
    // the body, its side panels and a kick plate
    box(S.w, S.h, 0.8, bodyM, 0, S.h / 2, 0, grp);
    for (const s of [-1, 1]) {
      box(0.05, S.h + 0.1, 0.86, dark, s * (S.w / 2 + 0.025), (S.h + 0.1) / 2, 0, grp);
      box(0.02, S.h * 0.55, 0.1, glow(acc), s * (S.w / 2 + 0.055), S.h * 0.55, 0.15, grp);
    }
    box(S.w + 0.02, 0.18, 0.82, dark, 0, 0.09, 0, grp);
    // the coin door with its two glowing slots (free play, but it's tradition)
    box(0.42, 0.42, 0.04, dark, 0, 0.55, 0.41, grp);
    for (const s of [-1, 1]) box(0.05, 0.12, 0.02, glow(0xff9a3a), s * 0.1, 0.6, 0.435, grp);
    // the control deck, angled towards the player
    const deck = new THREE.Group();
    deck.position.set(0, S.h * 0.52, 0.48);
    deck.rotation.x = 0.32;
    grp.add(deck);
    box(S.w + 0.04, 0.08, 0.36, dark, 0, 0, 0, deck);
    const knob = (r, color, px, pz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 14), glow(color)); m.position.set(px, 0.06, pz); deck.add(m); return m; };
    const stick = (px) => {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), dark);
      shaft.position.set(px, 0.12, 0);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), flat(0xd8283a, { roughness: 0.3 }));
      ball.position.set(px, 0.21, 0);
      deck.add(shaft, ball);
    };
    const kind = game.cabinet?.deck || 'stick2';
    if (kind === 'stick2') { stick(-0.22); knob(0.045, acc, 0.12, 0.02); knob(0.045, 0xffffff, 0.26, -0.03); }
    if (kind === 'stick1') { stick(-0.18); knob(0.08, acc, 0.2, 0); }
    if (kind === 'buttons2') { knob(0.11, acc, -0.25, 0); knob(0.11, 0xffffff, 0.25, 0); }
    if (kind === 'trackball') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 10), flat(0xffffff, { roughness: 0.2, metalness: 0.1 }));
      ball.position.set(-0.15, 0.04, 0);
      deck.add(ball);
      knob(0.06, acc, 0.22, 0);
    }
    // the screen in its bezel
    const [sw, sh] = S.screen, sy = S.h * 0.52 + 0.12 + sh / 2 + 0.06;
    const bez = new THREE.Group();
    bez.position.set(0, sy, 0.38);
    bez.rotation.x = -S.tilt;
    grp.add(bez);
    box(sw + 0.1, sh + 0.1, 0.06, flat(0x05070d), 0, 0, 0, bez);
    const scr = canvasTex(THREE, W, H, { pixel: true });
    plane(sw, sh, scr.tex, 0, 0, 0.035, 0, bez);
    // the marquee, lit, on top
    const mq = canvasTex(THREE, 256, 64, { pixel: true });
    drawMarquee(mq.g, game, 256, 64);
    box(S.w + 0.06, 0.34, 0.5, dark, 0, S.h + 0.12, 0.18, grp);
    plane(S.w, 0.3, mq.tex, 0, S.h + 0.12, 0.435, 0, grp);
    if (game.cabinet?.shape === 'slant') {
      // a sit-down cabinet gets a stool
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), flat(0xd8283a));
      stool.position.set(0, 0.62, 1.15);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 8), dark);
      leg.position.set(0, 0.3, 1.15);
      grp.add(stool, leg);
    }
    // the poster on the wall above
    const po = canvasTex(THREE, 300, 400, { pixel: true });
    try { game.poster(po.g, 300, 400); } catch (e) { console.warn(`poster for ${game.id}:`, e); }
    box(1.62, 2.12, 0.05, trimM, x, 3.5, ZB - 0.22);
    plane(1.5, 2.0, po.tex, x, 3.5, ZB - 0.25, Math.PI);
    ctx.addCollider?.(x - S.w / 2, ZC, 0.5, x + S.w / 2, ZC);
    // the attract mode: the game playing itself
    const seed = 7 + i * 101;
    const cab = { game, x, scr, poster: po.c, at: [x, ZC - 1.35], demo: { s: game.create(seeded(seed)), seed, prev: 0, wait: 0, acc: 0, ticks: 0 } };
    ctx.interact({
      pos: cab.at, r: 1.25,
      label: () => (st.open || fun.games.active ? null : `Play ${game.name.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase())}${fun.economy.st.best[game.id] ? ` · best ${fun.economy.st.best[game.id]}` : ''}`),
      act: () => open(cab),
    });
    return cab;
  });

  // the high-score board on the west wall: every cabinet's top three on Sui
  const hs = canvasTex(THREE, 384, 512, { pixel: true });
  box(0.06, 2.75, 2.1, trimM, X0 + 0.23, 2.6, CZ + 1.2);
  plane(2.0, 2.66, hs.tex, X0 + 0.27, 2.6, CZ + 1.2, Math.PI / 2);
  const tops = {};
  const drawBoard = () => {
    const g = hs.g;
    g.fillStyle = PAL.night;
    g.fillRect(0, 0, 384, 512);
    text(g, 'HIGH SCORES', 192, 14, { align: 'center', scale: 5, color: PAL.gold, shadow: '#7a1020' });
    text(g, 'ON SUI', 192, 46, { align: 'center', scale: 3, color: '#8fd8ff' });
    games.forEach((game, i) => {
      const y = 82 + i * 106;
      g.fillStyle = game.color;
      g.fillRect(14, y, 356, 20);
      text(g, game.name, 192, y + 3, { align: 'center', scale: 3, color: '#ffffff' });
      const top = tops[game.id];
      if (!top) text(g, D.arenas[game.id] === undefined ? 'COMING TO SUI' : 'LOADING...', 192, y + 40, { align: 'center', scale: 2, color: '#8a93a8' });
      else if (!top.length) text(g, 'NO SCORES YET. BE FIRST!', 192, y + 40, { align: 'center', scale: 2, color: '#cfe3ff' });
      else top.slice(0, 3).forEach((e, k) => {
        const c = ['#ffd25a', '#dfe6f0', '#e8a86a'][k];
        text(g, `${k + 1} ${e.player.slice(2, 6)}..${e.player.slice(-3)}`, 24, y + 30 + k * 22, { scale: 2, color: c });
        text(g, String(e.score), 360, y + 30 + k * 22, { scale: 2, color: c, align: 'right' });
      });
    });
    hs.tex.needsUpdate = true;
  };
  drawBoard();
  let boardNext = 0;

  bakeStatic(THREE, root, scene);

  // ------------------------------------------------ Cabby, the arcade's mascot, on the roof
  // a giant living arcade cabinet: a pixel face on its screen that blinks and looks about,
  // PLAY! lit on its marquee, a joystick and buttons on its deck, one arm waving a big
  // spinning coin. Animated, so it stays out of the bake.
  const cabby = new THREE.Group();
  cabby.position.set(CX, 5.25, (ZF + ZB) / 2 - 0.6);
  scene.add(cabby);
  const body = new THREE.Group();
  cabby.add(body);
  const purple = flat(0x5a3ab0), dark = flat(0x1b1640), gold = flat(0xffc23a, { metalness: 0.5, roughness: 0.35 });
  const cb = (w, h, d, m, x, y, z, parent = body) => box(w, h, d, m, x, y, z, parent);
  for (const sx of [-0.6, 0.6]) cb(0.6, 0.7, 0.8, dark, sx, 0.35, 0); // feet
  cb(2.3, 2.6, 1.6, purple, 0, 2.0, 0); // the cabinet
  for (const sx of [-1, 1]) {
    cb(0.06, 2.3, 1.2, glow(0xff4fa3), sx * 1.16, 2.0, 0.05); // side art, lit
    cb(0.07, 0.8, 0.5, glow(0x4fe3ff), sx * 1.17, 2.5, -0.25);
  }
  cb(2.36, 0.12, 1.66, dark, 0, 3.32, 0);
  const marq = canvasTex(THREE, 128, 32, { pixel: true });
  marq.g.fillStyle = '#ff4fa3'; marq.g.fillRect(0, 0, 128, 32);
  marq.g.fillStyle = '#2a0a2a'; marq.g.fillRect(3, 3, 122, 26);
  text(marq.g, 'PLAY!', 64, 8, { align: 'center', scale: 4, color: '#ffd25a' });
  cb(2.4, 0.72, 1.2, dark, 0, 3.74, 0.1); // the marquee box
  plane(2.2, 0.56, marq.tex, 0, 3.74, -0.51, Math.PI, body);
  // the screen: a pixel face
  const face = canvasTex(THREE, 64, 48, { pixel: true });
  const screenM = plane(1.7, 1.28, face.tex, 0, 2.55, -0.84, Math.PI, body); // just in front of its bezel
  cb(1.9, 1.45, 0.08, dark, 0, 2.55, -0.78); // its bezel
  // the control deck: a slope with a joystick and three buttons
  const deck = cb(2.2, 0.3, 0.75, dark, 0, 1.55, -0.95);
  deck.rotation.x = -0.35;
  const stick = new THREE.Group();
  stick.position.set(-0.55, 1.75, -1.0);
  body.add(stick);
  cb(0.08, 0.36, 0.08, flat(0x8a93a8, { metalness: 0.6 }), 0, 0.18, 0, stick);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glow(0xff3a4a));
  ball.position.y = 0.4;
  stick.add(ball);
  [[0.15, 0xffd25a], [0.45, 0x4fe3ff], [0.75, 0x7dffb0]].forEach(([x, c]) => cb(0.22, 0.1, 0.22, glow(c), x, 1.74, -1.02));
  // arms: one on its hip, one waving a giant coin
  cb(0.36, 0.95, 0.36, purple, 1.35, 1.9, 0).rotation.z = 0.5;
  const arm = new THREE.Group();
  arm.position.set(-1.25, 2.6, 0);
  body.add(arm);
  cb(0.36, 1.2, 0.36, purple, 0, 0.6, 0, arm);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 20), gold);
  coin.rotation.x = Math.PI / 2;
  coin.position.y = 1.45;
  arm.add(coin);
  const coinMark = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.14), flat(0xd89a10));
  coin.add(coinMark);
  coinMark.rotation.x = -Math.PI / 2;
  let faceKey = '';
  const drawFace = (t) => {
    const blink = (t % 3.4) < 0.14, look = Math.round(Math.sin(t * 0.7) * 3), key = `${blink}${look}`;
    if (key === faceKey) return;
    faceKey = key;
    const g = face.g;
    g.fillStyle = '#0a1a2a'; g.fillRect(0, 0, 64, 48);
    g.fillStyle = 'rgba(79,227,255,0.12)'; for (let y = 0; y < 48; y += 3) g.fillRect(0, y, 64, 1); // scanlines
    for (const ex of [18, 46]) {
      if (blink) { g.fillStyle = '#7fe8ff'; g.fillRect(ex - 6, 18, 12, 2); continue; }
      g.fillStyle = '#e8fbff'; g.fillRect(ex - 6, 11, 12, 13);
      g.fillStyle = '#0a1a2a'; g.fillRect(ex - 2 + look, 15, 5, 6);
    }
    g.fillStyle = '#ff7ab8'; g.fillRect(8, 28, 6, 3); g.fillRect(50, 28, 6, 3); // cheeks
    g.fillStyle = '#ffd25a'; g.fillRect(22, 33, 20, 3); g.fillRect(19, 30, 3, 3); g.fillRect(42, 30, 3, 3); // a grin
    face.tex.needsUpdate = true;
  };
  drawFace(0);
  void screenM;

  // a sign at the street pointing in
  const sign = labelSprite(THREE, '🕹 LOFI ARCADE', { w: 3.4 });
  sign.position.set(X1 - 0.2, 6.6, ZF + 0.3);
  scene.add(sign);

  // ------------------------------------------------ playing at a cabinet
  const $ = (id) => document.getElementById(id);
  const el = $('arcade'), screen = $('arcScreen'), sg = screen?.getContext('2d'), marquee = $('arcMarquee'), deckEl = $('arcDeck'), resultEl = $('arcResult');
  const st = { open: false, cab: null, phase: 'title', s: null, t: 0, acc: 0, down: 0, latch: 0, prev: 0, rec: null, seed: null, fetching: false, result: null };
  const runs = {};

  const fetchSeed = (game) => {
    if (st.fetching || (st.seed && st.seed.arena === game.id && st.seed.expires - Date.now() > 60_000)) return;
    st.fetching = true;
    fetch('/api/round', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ arena: game.id }) })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) st.seed = { ...j, arena: game.id }; }).catch(() => {}).finally(() => { st.fetching = false; });
  };

  const renderDeck = (game) => {
    const kind = game.cabinet?.deck || 'stick2';
    const art = { stick2: '<i class="stick"></i><i class="btn a"></i><i class="btn b"></i>', stick1: '<i class="stick"></i><i class="btn big a"></i>', buttons2: '<i class="btn big a"></i><i class="btn big b"></i>', trackball: '<i class="ball"></i><i class="btn a"></i>' }[kind];
    deckEl.innerHTML = `<div class="art">${art}</div><div class="ctl">${game.controls.map((c) => `<span><kbd>${c.keys}</kbd>${c.label}</span>`).join('')}<span><kbd>ESC</kbd>LEAVE</span></div>`;
    el.style.setProperty('--cab', game.color);
    el.style.setProperty('--acc', game.accent);
    const g = marquee.getContext('2d');
    g.imageSmoothingEnabled = false;
    drawMarquee(g, game, marquee.width, marquee.height);
  };

  function open(cab) {
    if (st.open || !el) return;
    Object.assign(st, { open: true, cab, phase: 'title', s: cab.demo.s, t: 0, acc: 0, down: 0, latch: 0, prev: 0, rec: null, result: null });
    renderDeck(cab.game);
    resultEl.classList.add('hidden');
    el.classList.remove('hidden');
    document.body.classList.add('arcade');
    fun.lock.move = true;
    ctx.controls.enabled = false;
    fetchSeed(cab.game);
    sfx.chime();
    last = performance.now();
    requestAnimationFrame(loop);
  }
  function close() {
    if (!st.open) return;
    st.open = false;
    el.classList.add('hidden');
    document.body.classList.remove('arcade');
    fun.lock.move = false;
    ctx.controls.enabled = true;
    ctx.cameraBehind();
  }
  function start() {
    const game = st.cab.game;
    const fresh = st.seed && st.seed.arena === game.id && st.seed.expires - Date.now() > 5000;
    const seed = fresh ? st.seed.seed : (Math.random() * 2 ** 32) >>> 0;
    st.run = fresh && !st.autopilot ? { seed: st.seed.seed, expires: st.seed.expires, token: st.seed.token } : null; // no server seed (or autopilot): still plays, can't be posted
    st.seed = null;
    st.s = game.create(seeded(seed));
    st.rec = recorder();
    st.ticks = 0;
    st.prev = 0;
    st.latch = 0;
    st.phase = 'ready';
    st.t = 0;
    resultEl.classList.add('hidden');
    sfx.tick(true);
  }
  function finish() {
    const { game } = st.cab;
    const score = game.score(st.s);
    const prev = fun.economy.st.best[game.id] || 0, record = score > prev;
    fun.economy.st.best[game.id] = Math.max(prev, score);
    if (!fun.economy.st.played.includes(game.id)) fun.economy.st.played.push(game.id);
    const reward = Math.max(1, Math.min(60, Math.round((score / game.maxScore) * 120)));
    fun.economy.earn(reward, null, true);
    if (st.run) runs[game.id] = { ...st.run, held: st.rec.held };
    else delete runs[game.id];
    st.result = { score, record, reward, best: Math.max(prev, score) };
    if (score > 0) fun.onScore?.({ id: game.id, name: game.name, score, record });
    if (record && score > 0) fun.share?.remember(`New best: ${score} at ${game.name}`, `New best of ${score} at ${game.name} in the Lofi Arcade, Lofiland`);
    fetchSeed(game); // ready for another go
    renderResult();
    record ? sfx.fanfare() : sfx.thud();
  }
  const renderResult = () => {
    const { game } = st.cab, r = st.result;
    const onChain = D.arenas[game.id] !== undefined, wallet = !!fun.onchain?.address();
    let sui = '';
    if (r.score > 0 && onChain) {
      if (!runs[game.id]) sui = '<div class="sui off">This round ran offline, so it can\'t go on the board.</div>';
      else if (!wallet) sui = '<div class="sui">Connect a wallet in the Sui panel to post scores on chain.</div>';
      else sui = '<button class="sui go" data-a="post"><kbd>P</kbd> POST TO THE SUI BOARD · replay-checked</button>';
    }
    resultEl.innerHTML = `<div class="t">${r.record ? 'NEW BEST!' : 'GAME OVER'}</div><div class="big">${r.score}</div><div class="sub">best ${r.best} · +${r.reward} ❄</div>${sui}<div class="btns"><button data-a="again"><kbd>SPACE</kbd> PLAY AGAIN</button><button data-a="leave"><kbd>ESC</kbd> LEAVE</button></div>`;
    resultEl.classList.remove('hidden');
  };
  resultEl?.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'again') start();
    if (a === 'leave') close();
    if (a === 'post') post();
  });
  const post = () => {
    if (!fun.onchain?.post) return;
    const b = resultEl.querySelector('[data-a=post]');
    if (b) { b.disabled = true; b.innerHTML = 'Check your wallet…'; }
    fun.onchain.post().then((ok) => { if (b) b.outerHTML = ok ? '<div class="sui done">On the board! ✓</div>' : '<div class="sui off">That didn\'t go through. Try again from the Sui panel.</div>'; });
  };
  $('arcLeave')?.addEventListener('click', close);

  // keys go to the cabinet, and nowhere else, while it's open
  addEventListener('keydown', (e) => {
    if (!st.open) return;
    if (e.code === 'Escape') { close(); e.stopImmediatePropagation(); return; }
    if (e.code === 'KeyP' && st.phase === 'result') { e.stopImmediatePropagation(); if (!e.repeat) post(); return; }
    if (e.code === 'KeyN' && DIRECTOR && !e.repeat) { st.autopilot = !st.autopilot; st.run = null; ctx.toast(st.cab.game.name, st.autopilot ? 'Autopilot on (this run can\'t be posted).' : 'Autopilot off.', 2); e.stopImmediatePropagation(); return; }
    const b = KEYS[e.code];
    if (b) { st.down |= b; if (!e.repeat) st.latch |= b; }
    if (!e.repeat && (e.code === 'Enter' || b === BTN.A) && (st.phase === 'title' || (st.phase === 'result' && st.t > 0.6))) start();
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', (e) => { if (st.open && KEYS[e.code]) st.down &= ~KEYS[e.code]; }, true);
  addEventListener('blur', () => { st.down = 0; });
  // the touch deck: the same buttons, for phones
  for (const b of document.querySelectorAll('#arcTouch [data-b]')) {
    const bit = BTN[b.dataset.b];
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      st.down |= bit;
      st.latch |= bit;
      if (bit === BTN.A && (st.phase === 'title' || (st.phase === 'result' && st.t > 0.6))) start();
    });
    const up = () => { st.down &= ~bit; };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
  }

  let last = 0;
  function loop(now) {
    if (!st.open) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    st.t += dt;
    const { game } = st.cab;
    if (st.phase === 'title') {
      stepDemo(st.cab, dt);
      game.draw(st.cab.demo.s, sg, now / 1000);
      sg.fillStyle = 'rgba(13,22,48,0.55)';
      sg.fillRect(0, 0, W, H);
      const k = fit(game.name, W - 20, 4);
      text(sg, game.name, W / 2, 46, { align: 'center', scale: k, color: '#ffffff', shadow: PAL.ink });
      text(sg, game.tagline, W / 2, 56 + 5 * k, { align: 'center', color: '#cfe3ff' });
      const best = fun.economy.st.best[game.id];
      if (best) text(sg, `YOUR BEST ${best}`, W / 2, 70 + 5 * k, { align: 'center', color: PAL.gold });
      attractLine(sg, now / 1000, 'PRESS START');
      text(sg, 'FREE PLAY', W / 2, H - 9, { align: 'center', color: '#8a93a8' });
    } else if (st.phase === 'ready') {
      game.draw(st.s, sg, now / 1000);
      text(sg, st.t < 0.9 ? 'READY?' : 'GO!', W / 2, H / 2 - 10, { align: 'center', scale: 4, color: PAL.gold, shadow: PAL.ink });
      if (st.t > 1.2) { st.phase = 'play'; st.acc = 0; st.latch = 0; }
    } else if (st.phase === 'play') {
      st.acc += dt;
      let n = 0;
      while (st.acc >= STEP && n++ < 6) {
        st.acc -= STEP;
        let held = st.down | st.latch;
        if (st.autopilot) { try { held = game.demo(st.s); } catch { held = 0; } } // the attract mode's player, for footage
        st.latch = 0;
        st.rec.push(held);
        st.ticks++;
        game.step(st.s, { held, pressed: held & ~st.prev });
        st.prev = held;
        if (game.over(st.s) || st.ticks >= game.maxTicks) { st.phase = 'over'; st.t = 0; break; }
      }
      game.draw(st.s, sg, now / 1000);
    } else if (st.phase === 'over') {
      game.draw(st.s, sg, now / 1000);
      sg.fillStyle = 'rgba(13,22,48,0.5)';
      sg.fillRect(0, H / 2 - 18, W, 36);
      text(sg, 'GAME OVER', W / 2, H / 2 - 10, { align: 'center', scale: 4, color: '#ffffff', shadow: PAL.red });
      if (st.t > 1.3) { st.phase = 'result'; st.t = 0; finish(); }
    } else {
      game.draw(st.s, sg, now / 1000);
      sg.fillStyle = 'rgba(13,22,48,0.6)';
      sg.fillRect(0, 0, W, H);
    }
    requestAnimationFrame(loop);
  }

  // the attract mode: a cabinet plays its own game, starting over when it's done
  function stepDemo(cab, dt) {
    const d = cab.demo, game = cab.game;
    d.acc = Math.min(d.acc + dt, 0.2);
    while (d.acc >= STEP) {
      d.acc -= STEP;
      if (game.over(d.s)) {
        if ((d.wait += STEP) > 2.5) { d.seed++; d.s = game.create(seeded(d.seed)); d.wait = 0; d.prev = 0; d.ticks = 0; }
        continue;
      }
      let m = 0;
      try { m = game.demo(d.s); } catch { m = 0; }
      game.step(d.s, { held: m, pressed: m & ~d.prev });
      d.prev = m;
      if (++d.ticks > 60 * 75) { d.seed++; d.s = game.create(seeded(d.seed)); d.ticks = 0; } // keep the show moving
    }
  }

  let screenT = 0;
  const _dir = new THREE.Vector3();
  return {
    get open() { return st.open; },
    play: (i) => cabs[i] && open(cabs[i]), // (tests and the director sit at cabinet i)
    runOf: (slug) => runs[slug] || null,
    games,
    update(t, dt) {
      // Cabby bounces, waves its coin and looks about
      body.position.y = Math.abs(Math.sin(t * 2.2)) * 0.12;
      body.rotation.y = Math.sin(t * 0.6) * 0.18;
      arm.rotation.z = -0.5 + Math.sin(t * 3.2) * 0.35;
      coin.rotation.z = t * 3;
      stick.rotation.set(Math.sin(t * 2.7) * 0.35, 0, Math.cos(t * 2.1) * 0.35);
      drawFace(t);
      if (st.open) return;
      const p = ctx.player.pos, cam = ctx.camera.position, dx = CX - cam.x, dz = CZ - cam.z;
      const fw = ctx.camera.getWorldDirection(_dir);
      const near = Math.hypot(p.x - CX, p.z - CZ) < 32 && dx * fw.x + dz * fw.z > -6; // close, and not behind the camera
      for (const c of cabs) if (near) stepDemo(c, dt);
      // the screens repaint ~12 times a second (plenty for an attract mode), only when someone is near enough to see them
      if (near && (screenT += dt) > 0.08) {
        screenT = 0;
        for (const c of cabs) {
          c.game.draw(c.demo.s, c.scr.g, t);
          if (Math.floor(t * 1.5) % 2 === 0) text(c.scr.g, 'PRESS E', W / 2, H - 16, { align: 'center', scale: 2, color: PAL.gold, shadow: PAL.ink });
          c.scr.tex.needsUpdate = true;
        }
      }
      const now = performance.now();
      if (near && now > boardNext && fun.onchain) {
        boardNext = now + 60_000;
        Promise.all(games.map((g) => (D.arenas[g.id] === undefined ? null : fun.onchain.board(g.id).then((r) => (r ? r.top : [])).catch(() => null))))
          .then((all) => { games.forEach((g, i) => { if (all[i]) tops[g.id] = all[i]; }); drawBoard(); });
      }
    },
  };
}
