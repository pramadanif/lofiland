// The prologue cinematic, in Lofi's room (its own little set, rendered in
// place of the Den while it plays):
//   1. Lofi is writing a Move module at his standing desk.
//   2. The TV on the wall cuts to BREAKING NEWS on LOFI NEWS 24: a Lofi anchor
//      reports on families in Sindh walking for hours for water, with real
//      photos from Lofi Foundation × Tayaba. Lofi turns to watch.
//   3. He turns back to his computer and draws a park: Lofiland, with the
//      Well of Light in the middle and every ride round it (the coaster, the
//      Glow Wheel, the Big Top, the arcade and the six Mystic Games caves),
//      then how it runs on Sui (free to play, scores replayed and put on
//      chain, real gifts to Lofi Foundation on mainnet, your Mystic Yeti worn
//      by Lofi), then calls the Flurry in a group chat to build it. The camera pushes into the grand-opening invite and
//      the prologue whites out onto Lofiland.
// The news is a second small set, rendered into the TV every frame.
import { tone } from './fun/audio.js';

const CODE = `module lofi::well {
    use sui::coin::Coin;
    use sui::sui::SUI;

    /// every light in Lofiland stands for clean water
    public struct WellOfLight has key {
        id: UID,
        lights: u64,
    }

    public fun light(well: &mut WellOfLight, gift: Coin<SUI>) {
        well.lights = well.lights + 1;
        transfer::public_transfer(gift, FOUNDATION);
    }
}`;

// Lofi Foundation × Tayaba photos (the news backdrops and the frame on the wall)
const GALLERY = [
  ['building', 'Building a solar facility · Jacobabad'],
  ['facility', 'Lofi × Tayaba H2O Solar Facility'],
  ['taps', 'Dhak Mandhal · 1,400 people a day'],
  ['wheels', 'H2O Wheels · Umerkot, Sindh'],
  ['kharan', 'Killi Shaheedabad · Kharan'],
  ['wheel-man', 'H2O in action · Umerkot'],
];
// the park Lofi draws: [label, icon, x, y] on the 1024 x 582 screen, in the order he adds them
const PLAN = [
  ['WELL OF LIGHT', '💧', 512, 330],
  ['Santa Plaza', '🎄', 512, 430],
  ['Devil\'s Drop coaster', '🎢', 300, 400],
  ['Glow Wheel', '🎡', 700, 250],
  ['Lofi Big Top', '🎪', 512, 165],
  ['Lofi Arcade', '🕹️', 370, 200],
  ['Giant Claw', '🧸', 655, 160],
  ['Walrus Fishing', '🐟', 880, 330],
  ['SUI Surfers', '🚂', 880, 450],
  ['Cave Tycoon', '⛏️', 140, 300],
  ['Mystic Dungeon', '🏰', 140, 420],
  ['Jeet Escape', '🗝️', 160, 180],
  ['Yeti Kart', '🏎️', 860, 160],
];
const CHAT = [
  [0.0, 'LOFI', 'gm Flurry ☀️ Families in Sindh still walk hours every day just for water.'],
  [1.5, 'LOFI', "So we're building Lofiland: a theme park on Sui where every light on the Well stands for clean water 💧"],
  [3.1, 'MINTY', "a WHOLE theme park?? 🥶 I'm in"],
  [4.1, 'ROSIE', 'can my Mystic Yeti come? 👀'],
  [5.1, 'LOFI', 'Your yeti becomes your Lofi in there. Fur, hat, the lot 😎'],
  [6.3, 'HONEY', 'and gifts go straight to Lofi Foundation. Real SUI, nobody holds it 🙏'],
  [7.4, 'LILAC', 'free to play, no wallet, gas on us? say less 🏃'],
  [8.4, 'MINTY', 'I call the Devil’s Drop 😈🎢'],
  [9.4, 'LOFI', 'See you at the Well. We are all Lofi ❄️'],
];
const FRIEND = { MINTY: '#46c2b4', ROSIE: '#e486b0', HONEY: '#e0a050', LILAC: '#9a7ae0' };
// pixel portraits for the chat: fur, face, background, hat?
const AVATAR = {
  LOFI: ['#f4f6fa', '#76b6e2', '#2c5ea8', false], MINTY: ['#d6fff0', '#46c2b4', '#1d7f74', true], ROSIE: ['#ffd9e8', '#e486b0', '#a23a6a', false],
  HONEY: ['#ffe3a3', '#e0a050', '#9a6420', true], LILAC: ['#e8dcff', '#9a7ae0', '#5a3aa0', false],
};
const avatarCache = {};
// a 16x16 pixel yeti face, drawn once per friend and scaled up crisply
function avatar(who) {
  if (avatarCache[who]) return avatarCache[who];
  const [fur, face, bg, hat] = AVATAR[who], c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d'), px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, bg);
  px(3, 3, 10, 12, fur); px(2, 5, 12, 9, fur); px(4, 2, 8, 2, fur); // head of fur
  px(1, 7, 2, 3, face); px(13, 7, 2, 3, face); // ears
  px(4, 7, 8, 7, face); px(5, 6, 6, 1, face); // face
  px(5, 8, 2, 2, '#ffffff'); px(9, 8, 2, 2, '#ffffff'); px(6, 9, 1, 1, '#14161c'); px(10, 9, 1, 1, '#14161c'); // eyes
  px(6, 12, 4, 1, '#3e6ea0'); // smile
  if (hat) { px(3, 1, 10, 3, '#d8283a'); px(3, 3, 10, 1, '#ffffff'); px(12, 0, 2, 2, '#ffffff'); }
  return (avatarCache[who] = c);
}
function drawAvatar(g, who, cx, cy, r) {
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  g.imageSmoothingEnabled = false;
  g.drawImage(avatar(who), cx - r, cy - r, r * 2, r * 2);
  g.restore();
}

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a, b, f) => a + (b - a) * f;

function canvas(THREE, w, h, pixel) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (pixel) tex.magFilter = THREE.NearestFilter;
  return { c, g: c.getContext('2d'), tex };
}
const loadImage = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function cover(g, im, x, y, w, h) {
  if (!im) { g.fillStyle = '#9fb4d6'; g.fillRect(x, y, w, h); return; }
  const s = Math.max(w / im.width, h / im.height);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2.4, im.width * s, im.height * s);
  g.restore();
}
function wrapText(g, text, maxW) {
  const words = text.split(' '), lines = [];
  let cur = '';
  for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}

export function createCinematic(ctx) {
  const { THREE, renderer, renderPass, lofiGltf, sources, lofiSwing, lofiSide, loadGLB } = ctx;
  const photos = {};
  let built = null, active = false, t0 = -1, resolve = null, say = () => {}, cue = 0, story = '';

  // a "photo" of Lofi on a mountain summit above the clouds, holding a navy
  // Sui flag: his model in a little scene of its own, rendered once into a
  // texture for the frame on the wall
  function suiFlag() {
    const f = canvas(THREE, 384, 240), g = f.g;
    g.fillStyle = '#0f2c66'; g.fillRect(0, 0, 384, 240);
    g.fillStyle = '#1a3d82'; g.fillRect(0, 0, 384, 10); g.fillRect(0, 230, 384, 10);
    // the Sui droplet: a white drop with two waves running through it
    const cx = 192, top = 46, by = 140, r = 52;
    const drop = () => {
      g.beginPath();
      g.moveTo(cx, top);
      g.bezierCurveTo(cx + 18, top + 26, cx + r, by - 40, cx + r, by);
      g.arc(cx, by, r, 0, Math.PI);
      g.bezierCurveTo(cx - r, by - 40, cx - 18, top + 26, cx, top);
      g.closePath();
    };
    drop(); g.fillStyle = '#ffffff'; g.fill();
    g.save(); drop(); g.clip();
    g.strokeStyle = '#0f2c66'; g.lineWidth = 11; g.lineCap = 'round';
    for (const y of [118, 150]) {
      g.beginPath();
      for (let x = cx - r - 10; x <= cx + r + 10; x += 2) g.lineTo(x, y + Math.sin((x - cx) * 0.075) * 9);
      g.stroke();
    }
    g.restore();
    return f.tex;
  }
  function lofiPhoto() {
    const s = new THREE.Scene();
    // backdrop: deep blue sky, a sea of clouds and far peaks poking through it
    const W = 320, H = 210, sky = canvas(THREE, W, H, true), g = sky.g;
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#163a7c'); grad.addColorStop(0.45, '#3b7fd0'); grad.addColorStop(0.72, '#a6d0f2'); grad.addColorStop(1, '#fdeedb');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255, 246, 216, 0.35)'; g.beginPath(); g.arc(70, 52, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(70, 52, 13, 0, Math.PI * 2); g.fill();
    for (const [x, h, w, col] of [[28, 62, 54, '#7d93b4'], [118, 44, 40, '#8aa1c0'], [214, 78, 66, '#6f87ab'], [300, 52, 46, '#8aa1c0']]) {
      const b = 150;
      g.fillStyle = col;
      g.beginPath(); g.moveTo(x - w, b); g.lineTo(x, b - h); g.lineTo(x + w, b); g.fill();
      g.fillStyle = '#f4f8fd';
      g.beginPath(); g.moveTo(x - w * 0.34, b - h * 0.66); g.lineTo(x, b - h); g.lineTo(x + w * 0.34, b - h * 0.66);
      g.lineTo(x + w * 0.16, b - h * 0.6); g.lineTo(x, b - h * 0.7); g.lineTo(x - w * 0.14, b - h * 0.58); g.fill();
    }
    for (let i = 0; i < 46; i++) {
      const x = (i * 37) % (W + 40) - 20, y = 150 + (i % 5) * 9 + Math.sin(i * 1.7) * 4;
      g.fillStyle = i % 3 ? '#ffffff' : '#e6eef9';
      g.beginPath(); g.arc(x, y, 16 + (i % 4) * 5, 0, Math.PI * 2); g.fill();
    }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 15.75), new THREE.MeshBasicMaterial({ map: sky.tex }));
    back.position.set(0, 2.2, -9);
    s.add(back);
    // the summit: blocky rock stepping down and away, capped with snow
    const mottled = (cols) => {
      const t = canvas(THREE, 16, 16, true);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { t.g.fillStyle = cols[(((Math.imul(x + 1, 374761393) ^ Math.imul(y + 7, 668265263)) >>> 16) & 0xff) % cols.length]; t.g.fillRect(x, y, 1, 1); }
      return t.tex;
    };
    const rock = new THREE.MeshStandardMaterial({ map: mottled(['#6c7b92', '#5f6e85', '#76869c', '#66758c', '#58667c']), roughness: 1 });
    const rockDark = new THREE.MeshStandardMaterial({ map: mottled(['#4f5d73', '#46536a', '#57657b', '#4b586e']), roughness: 1 });
    const snow = new THREE.MeshStandardMaterial({ map: mottled(['#f6f9fd', '#eef4fb', '#f9fbfe', '#e8f0f9']), roughness: 1 });
    const block = (w, h, d, x, y, z, m, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; s.add(b); };
    // [w, h, d, x, top, z, turn]: a rock with a snow cap a little wider than it
    for (const [w, h, d, x, top, z, ry] of [
      [1.7, 0.6, 1.5, 0.1, 0, 0, 0.1], [1.0, 0.7, 0.9, -0.9, -0.3, 0.9, -0.25], [1.2, 0.8, 1.0, 1.2, -0.38, 0.75, 0.3],
      [0.6, 0.5, 0.6, 0.25, -0.55, 1.3, 0.5], [1.0, 0.9, 0.9, -2.0, -0.7, 0.3, 0.2], [1.3, 0.9, 1.0, 2.4, -0.8, 0.2, -0.2],
      [0.8, 0.6, 0.7, -1.4, -0.95, 1.6, 0.4], [0.9, 0.6, 0.8, 1.9, -1.0, 1.5, -0.4], [1.4, 0.9, 1.2, -3.1, -1.2, -0.4, 0.3], [1.5, 1.0, 1.2, 3.4, -1.3, -0.5, -0.3],
    ]) {
      block(w, h, d, x, top - h / 2, z, rock, ry);
      block(w + 0.1, 0.12, d + 0.1, x, top - 0.05, z, snow, ry);
    }
    // a few bare rocks poking through and a drift against his feet
    block(0.3, 0.32, 0.3, -0.55, 0.12, -0.35, rock, 0.6);
    block(0.22, 0.2, 0.22, 0.62, 0.08, 0.5, rock, 0.2);
    block(0.9, 0.14, 0.5, -0.1, 0.05, 0.45, snow, 0.1);
    block(8, 1.6, 5, 0, -2.0, -0.6, rockDark);
    // the flag: a pole planted beside him, the navy cloth waving out
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.5, 8), new THREE.MeshStandardMaterial({ color: 0xd9dee6, metalness: 0.4, roughness: 0.4 }));
    pole.position.set(0.78, 1.25, 0.2);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd25a, metalness: 0.5, roughness: 0.35 }));
    knob.position.set(0.78, 2.53, 0.2);
    const cloth = new THREE.PlaneGeometry(1.5, 0.94, 24, 1).translate(0.75, 0, 0);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), k = x / 1.5;
      p.setZ(i, Math.sin(x * 4.2 - 0.4) * 0.11 * k);
      p.setY(i, p.getY(i) - k * k * 0.08);
    }
    cloth.computeVertexNormals();
    const flag = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ map: suiFlag(), side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(0.8, 2.02, 0.2);
    flag.rotation.y = -0.25;
    s.add(pole, knob, flag);
    // Lofi, his right arm out holding the pole
    const yeti = lofiGltf.scene.clone();
    yeti.rotation.y = 0.3;
    s.add(yeti, new THREE.HemisphereLight(0xdfefff, 0x7d8ea8, 1.15));
    const sun = new THREE.DirectionalLight(0xfff0dc, 1.8);
    sun.position.set(-3, 4, 4);
    s.add(sun);
    const cam = new THREE.PerspectiveCamera(36, 1.1 / 0.72, 0.1, 60);
    cam.position.set(-0.7, 0.35, 5.3);
    cam.lookAt(0.45, 1.05, 0);
    const swing = lofiSwing.value.clone(), side = lofiSide.value.clone();
    lofiSwing.value.set(0, 0, 0.05);
    lofiSide.value.set(0.12, 0.42);
    const rt = new THREE.WebGLRenderTarget(768, 502);
    renderer.setRenderTarget(rt);
    renderer.render(s, cam);
    renderer.setRenderTarget(null);
    lofiSwing.value.copy(swing); lofiSide.value.copy(side);
    photoRT = rt;
    return rt.texture;
  }
  let photoRT = null;

  // ------------------------------------------------ Lofi's room
  function build() {
    for (const [k] of GALLERY) loadImage(`/prologue/${k}.jpg`).then((im) => (photos[k] = im));
    const room = new THREE.Scene();
    room.background = new THREE.Color(0x0e1526);
    const box = (w, h, d, mat, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'number' ? new THREE.MeshStandardMaterial({ color: mat, roughness: 0.85, flatShading: true }) : mat);
      m.position.set(x, y, z);
      room.add(m);
      return m;
    };
    const planks = canvas(THREE, 64, 64, true);
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 32) {
      const ox = (x + (y % 16 ? 16 : 0)) % 64;
      planks.g.fillStyle = ['#8a5a36', '#7a4f2e', '#94623b'][((x + y) / 8) % 3]; planks.g.fillRect(ox, y, 32, 8);
      planks.g.fillStyle = '#5c3a20'; planks.g.fillRect(ox, y + 7, 32, 1);
    }
    planks.tex.wrapS = planks.tex.wrapT = THREE.RepeatWrapping;
    planks.tex.repeat.set(4, 4);
    const stone = canvas(THREE, 64, 64, true);
    stone.g.fillStyle = '#5d7590'; stone.g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 24) { stone.g.fillStyle = ['#6f87a3', '#64809c', '#7891ad'][(x + y) % 3]; stone.g.fillRect(x + (y % 32 ? 12 : 0) - 12, y + 1, 22, 14); }
    stone.tex.wrapS = stone.tex.wrapT = THREE.RepeatWrapping;
    stone.tex.repeat.set(3, 1.5);
    room.add(new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: planks.tex, roughness: 0.9 })));
    const wallMat = new THREE.MeshStandardMaterial({ map: stone.tex, roughness: 0.95 });
    const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.4), wallMat); m.position.set(x, 1.7, z); m.rotation.y = ry; room.add(m); };
    wall(8, 0, -2.5, 0);
    wall(6, -3.2, 0.5, Math.PI / 2);
    wall(6, 3.2, 0.5, -Math.PI / 2);
    // framed photos: Lofi out on a snowy peak (rendered from his model), and
    // a real Lofi Foundation × Tayaba facility
    box(1.3, 0.92, 0.06, 0x6b4a2e, 1.3, 2.0, -2.47);
    box(1.2, 0.82, 0.02, 0xfffdf6, 1.3, 2.0, -2.445);
    const snap = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.72), new THREE.MeshBasicMaterial({ map: lofiPhoto() }));
    snap.position.set(1.3, 2.0, -2.43);
    room.add(snap);
    box(0.62, 0.48, 0.05, 0x6b4a2e, -2.1, 2.05, -2.47);
    const facility = new THREE.TextureLoader().load('/prologue/facility.jpg');
    facility.colorSpace = THREE.SRGBColorSpace;
    const fac = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.4), new THREE.MeshBasicMaterial({ map: facility }));
    fac.position.set(-2.1, 2.05, -2.44);
    room.add(fac);
    // the standing desk, monitor, keyboard
    const wood = new THREE.MeshStandardMaterial({ color: 0xa06a3c, roughness: 0.8, flatShading: true });
    box(1.7, 0.06, 0.72, wood, -0.6, 1.02, -1.95);
    for (const x of [-1.38, 0.18]) for (const z of [-2.24, -1.66]) box(0.06, 1.0, 0.06, wood, x, 0.5, z);
    box(0.1, 0.32, 0.06, 0x2a2f3a, -0.6, 1.2, -2.08);
    box(0.96, 0.58, 0.05, 0x1b1d24, -0.6, 1.58, -2.06);
    const screen = canvas(THREE, 1024, 582);
    // a touch under full white so bright web pages don't bloom into glare
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.5), new THREE.MeshBasicMaterial({ map: screen.tex, color: 0xc4ccd8 }));
    scr.position.set(-0.6, 1.58, -2.03);
    room.add(scr);
    box(0.62, 0.03, 0.2, 0x2a2f3a, -0.6, 1.065, -1.78);
    // Christmas bits from the winter pack
    const prop = (name, s, x, y, z, ry = 0) => { if (!sources[name]) return; const o = sources[name].clone(); o.scale.multiplyScalar(s); o.position.set(x, y, z); o.rotation.y = ry; room.add(o); };
    prop('hot_cocoa_mug', 2, 0.0, 1.05, -1.9, 0.5);
    prop('candle_trio', 1.6, -1.25, 1.05, -2.05);
    prop('wreath_classic', 1.0, -0.6, 2.35, -2.45);
    prop('xmas_tree_small', 1.4, 2.4, 0, -1.9);
    prop('presents_pile_small', 1.3, 1.9, 0, -1.2, 0.8);
    prop('fireplace_stone', 1.2, -2.7, 0, 0.4, Math.PI / 2);
    for (const x of [-2.4, 0, 2.4]) prop('garland_lit', 1.2, x, 2.95, -2.45);
    // the TV on the right wall; its screen shows the studio render (tone-mapped: it's linear)
    box(0.08, 1.04, 1.78, 0x14161c, 3.15, 1.8, -0.55);
    const tvRT = new THREE.WebGLRenderTarget(1024, 576);
    const tvMat = new THREE.MeshBasicMaterial({ color: 0x05070c });
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.93), tvMat);
    tv.position.set(3.1, 1.8, -0.55);
    tv.rotation.y = -Math.PI / 2;
    room.add(tv);
    // light
    room.add(new THREE.HemisphereLight(0xbcd3f2, 0x3a2a1c, 0.9));
    const lamp = new THREE.PointLight(0xffc27a, 5, 5, 1.6);
    lamp.position.set(-1.5, 2.3, -1.6);
    const glow = new THREE.PointLight(0x7fb8ff, 1.2, 3, 1.8);
    glow.position.set(-0.6, 1.6, -1.85);
    const fire = new THREE.PointLight(0xff8a3a, 10, 5, 1.6);
    fire.position.set(-2.4, 0.7, 0.4);
    const tvGlow = new THREE.PointLight(0xa8d0ff, 0, 6, 1.4); // the TV lights Lofi's face
    tvGlow.position.set(2.6, 1.8, -0.55);
    room.add(lamp, glow, fire, tvGlow);
    // Lofi himself
    const lofi = lofiGltf.scene.clone();
    lofi.position.set(-0.6, 0, -0.95);
    lofi.rotation.y = Math.PI;
    room.add(lofi);
    const cam = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.05, 50);
    return { room, cam, lofi, screen, tvRT, tvMat, tvGlow, glow, fire, studio: buildStudio() };
  }

  // ------------------------------------------------ the LOFI NEWS 24 studio
  function buildStudio() {
    const s = new THREE.Scene();
    // framed so the anchor's face sits above the lower third and the photo
    // panel on the right never touches his shoulder
    const cam = new THREE.PerspectiveCamera(26, 16 / 9, 0.05, 30);
    cam.position.set(0, 1.38, 3.4);
    cam.lookAt(0, 1.3, 0);
    s.add(cam);
    const bg = canvas(THREE, 1024, 576);
    const bgH = 2 * Math.tan((13 * Math.PI) / 180) * 5;
    const bgPlane = new THREE.Mesh(new THREE.PlaneGeometry(bgH * (16 / 9), bgH), new THREE.MeshBasicMaterial({ map: bg.tex, depthWrite: false }));
    bgPlane.position.z = -5;
    bgPlane.renderOrder = -1;
    cam.add(bgPlane);
    // the anchor: Lofi in his suit (tools/lofi.mjs buildAnchor), standing tall
    // behind the desk in the left third; plain Lofi until the suit has loaded
    const anchor = new THREE.Group();
    anchor.position.set(-0.72, 0, -0.1);
    anchor.add(lofiGltf.scene.clone());
    s.add(anchor);
    loadGLB('lofi_anchor.glb').then((g) => { anchor.clear(); anchor.add(g.scene); });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.86, 0.55), new THREE.MeshStandardMaterial({ color: 0x10244a, roughness: 0.35, metalness: 0.2 }));
    desk.position.set(-0.72, 0.43, 0.42);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.04, 0.56), new THREE.MeshStandardMaterial({ color: 0x1f3f7a }));
    stripe.position.set(-0.72, 0.84, 0.42);
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x15171d }));
    mic.position.set(-0.36, 0.96, 0.5);
    mic.rotation.z = 0.3;
    s.add(desk, stripe, mic, new THREE.HemisphereLight(0xffffff, 0x3a4660, 0.7));
    const key = new THREE.DirectionalLight(0xfff4e6, 0.9);
    key.position.set(1.5, 3, 4);
    const rim = new THREE.DirectionalLight(0x7fb8ff, 0.6);
    rim.position.set(-3, 2, -2);
    s.add(key, rim);
    const ov = canvas(THREE, 1024, 576);
    const ovH = 2 * Math.tan((13 * Math.PI) / 180) * 0.5;
    const ovPlane = new THREE.Mesh(new THREE.PlaneGeometry(ovH * (16 / 9), ovH), new THREE.MeshBasicMaterial({ map: ov.tex, transparent: true, depthTest: false }));
    ovPlane.position.z = -0.5;
    ovPlane.renderOrder = 10;
    cam.add(ovPlane);
    return { s, cam, bg, ov, anchor, drawn: '' };
  }

  function drawBackdrop(st, key, place) {
    const { g, tex } = st.bg, W = 1024, H = 576;
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0b2552'); grad.addColorStop(1, '#16397a');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(120,180,255,${0.05 + (k % 2) * 0.03})`; g.fillRect(40 + k * 90, 0, 46, H); }
    g.strokeStyle = 'rgba(160,210,255,0.08)'; g.lineWidth = 2;
    for (const r of [170, 260]) { g.beginPath(); g.arc(250, 240, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#e0283a'; rr(g, 28, 24, 92, 40, 6); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 26px "Pixelify Sans", system-ui';
    g.fillText('LOFI', 40, 53); g.fillText('NEWS', 130, 53);
    g.fillStyle = '#ffd25a'; g.fillText('24', 210, 53);
    // the story panel: photo, place underneath, credit on its own line
    const px = 590, py = 78, pw = 390, ph = 250;
    g.fillStyle = '#fff'; rr(g, px - 6, py - 6, pw + 12, ph + 66, 10); g.fill();
    cover(g, photos[key], px, py, pw, ph);
    g.fillStyle = '#1b2336'; g.font = 'bold 18px system-ui, sans-serif'; g.fillText(place, px + 6, py + ph + 26);
    g.fillStyle = '#8a93a8'; g.font = '13px system-ui, sans-serif'; g.fillText('Photo: Lofi Foundation × Tayaba Organisation', px + 6, py + ph + 48);
    tex.needsUpdate = true;
  }
  function drawOverlay(st, t, headline) {
    const { g, tex } = st.ov;
    g.clearRect(0, 0, 1024, 576);
    g.fillStyle = 'rgba(11,37,82,0.85)'; rr(g, 846, 24, 150, 40, 6); g.fill();
    g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(868, 44, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 20px system-ui, sans-serif'; g.fillText('LIVE  09:41', 884, 51);
    g.fillStyle = '#e0283a'; g.fillRect(40, 408, 232, 40);
    g.fillStyle = '#fff'; g.font = 'bold 22px system-ui, sans-serif'; g.fillText('BREAKING NEWS', 56, 436);
    g.fillStyle = '#fffdf6'; g.fillRect(40, 448, 944, 62);
    g.fillStyle = '#e0283a'; g.fillRect(40, 448, 8, 62);
    g.fillStyle = '#0b2552'; g.font = 'bold 30px system-ui, sans-serif'; g.fillText(headline, 64, 490);
    g.fillStyle = '#0b2552'; g.fillRect(40, 510, 944, 36);
    g.fillStyle = '#ffd25a'; g.fillRect(40, 510, 118, 36);
    g.fillStyle = '#0b2552'; g.font = 'bold 18px system-ui, sans-serif'; g.fillText('WATER', 64, 535);
    g.save(); g.beginPath(); g.rect(160, 510, 824, 36); g.clip();
    g.fillStyle = '#fff'; g.font = '18px system-ui, sans-serif';
    const msg = 'Umerkot, Sindh: women and children carry water for hours every day   •   Lofi Foundation × Tayaba: solar water facilities in Umerkot, Jacobabad and Kharan   •   12 water wells so far   •   ';
    const w = g.measureText(msg).width;
    g.fillText(msg + msg, 170 - ((t * 80) % w), 534);
    g.restore();
    tex.needsUpdate = true;
  }

  // ------------------------------------------------ Lofi's screen
  // a browser window: tab, address bar, then the page
  function browser(g, url, tab) {
    g.fillStyle = '#e9edf3'; g.fillRect(0, 0, 1024, 582);
    g.fillStyle = '#d4dae4'; g.fillRect(0, 0, 1024, 38);
    g.fillStyle = '#fff'; rr(g, 12, 6, 280, 32, 8); g.fill();
    g.fillStyle = '#1b2336'; g.font = '16px system-ui, sans-serif'; g.fillText(tab, 28, 28);
    g.fillStyle = '#fff'; g.fillRect(0, 38, 1024, 40);
    g.fillStyle = '#eef1f6'; rr(g, 60, 45, 900, 26, 13); g.fill();
    g.fillStyle = '#2aa860'; g.fillText('🔒', 72, 64);
    g.fillStyle = '#3a4660'; g.fillText(url, 96, 64);
    g.fillStyle = '#fff'; g.fillRect(0, 78, 1024, 504);
  }
  function drawScreen(mode, k) {
    const { g, tex } = built.screen;
    if (mode === 'code') {
      g.fillStyle = '#0f1420'; g.fillRect(0, 0, 1024, 582);
      g.fillStyle = '#1b2336'; g.fillRect(0, 0, 1024, 36);
      g.fillStyle = '#9fb4d6'; g.font = '22px "VT323", monospace'; g.fillText('well.move  —  lofi::well', 20, 25);
      g.font = '28px "VT323", monospace';
      const rows = CODE.slice(0, k).split('\n'), top = Math.max(0, rows.length - 15);
      rows.slice(top).forEach((row, i) => {
        const y = 72 + i * 33;
        g.fillStyle = '#3a4a66'; g.fillText(String(top + i + 1).padStart(2, ' '), 16, y);
        let x = 66;
        for (const tok of row.split(/(\s+|[{}();:,<>&]|\/\/\/.*$)/)) {
          if (!tok) continue;
          g.fillStyle = /^\/\/\//.test(tok) ? '#6f8a6a' : /^(module|use|public|struct|fun|has|mut)$/.test(tok) ? '#ff8fc8' : /^(key|u64|UID|SUI|Coin)$/.test(tok) ? '#5fd0ff' : /^[{}();:,<>&]$/.test(tok) ? '#9fb4d6' : '#e8f1ff';
          g.fillText(tok, x, y);
          x += g.measureText(tok).width;
        }
      });
    } else if (mode === 'plan') {
      // a blueprint: the grid, then the rides popping in one by one with dotted paths to the Well
      g.fillStyle = '#16407a'; g.fillRect(0, 0, 1024, 582);
      g.strokeStyle = 'rgba(160,200,255,0.16)'; g.lineWidth = 1;
      for (let x = 0; x <= 1024; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 582); g.stroke(); }
      for (let y = 0; y <= 582; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
      g.fillStyle = '#dff1ff'; g.font = 'bold 30px "Pixelify Sans", system-ui'; g.fillText('LOFILAND', 28, 46);
      g.fillStyle = '#9fc4f0'; g.font = '18px system-ui, sans-serif'; g.fillText('park plan · v1 · every ride lights the Well', 186, 44);
      g.strokeStyle = 'rgba(223,241,255,0.55)'; g.lineWidth = 3; rr(g, 70, 96, 884, 440, 40); g.stroke(); // the hills round the park
      const shown = Math.max(0, Math.min(PLAN.length, Math.floor(k)));
      const [, , wx, wy] = PLAN[0];
      g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,210,90,0.7)'; g.lineWidth = 3;
      for (let i = 1; i < shown; i++) { const [, , x, y] = PLAN[i]; g.beginPath(); g.moveTo(wx, wy); g.lineTo(x, y); g.stroke(); }
      g.setLineDash([]);
      g.textAlign = 'center';
      for (let i = 0; i < shown; i++) {
        const [label, icon, x, y] = PLAN[i], pop = Math.min(1, (k - i) * 3), well = i === 0;
        const r = (well ? 46 : 32) * (0.6 + 0.4 * pop);
        g.fillStyle = well ? '#ffd25a' : '#f4f8ff'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#0b1022'; g.lineWidth = 3; g.stroke();
        g.font = `${Math.round(r * 1.05)}px system-ui, sans-serif`; g.fillText(icon, x, y + r * 0.38);
        g.font = `bold ${well ? 20 : 16}px system-ui, sans-serif`;
        g.lineWidth = 5; g.strokeStyle = '#16407a'; g.strokeText(label, x, y + r + 22);
        g.fillStyle = well ? '#ffd25a' : '#e8f4ff'; g.fillText(label, x, y + r + 22);
      }
      g.textAlign = 'left';
      // his pen moving to the next spot
      const next = PLAN[Math.min(PLAN.length - 1, shown)], prev = PLAN[Math.max(0, shown - 1)], f = Math.min(1, k - Math.floor(k) + (shown >= PLAN.length ? 1 : 0));
      const mx = lerp(prev[2], next[2], f) + 18, my = lerp(prev[3], next[3], f) + 18;
      g.fillStyle = '#ffd25a'; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + 8, my + 22); g.lineTo(mx - 2, my + 18); g.closePath(); g.fill();
    } else if (mode === 'sui') {
      browser(g, 'lofiland · how it works', 'Lofiland on Sui');
      g.fillStyle = '#1f5fc0'; g.fillRect(0, 78, 1024, 104);
      g.fillStyle = '#fff'; g.font = 'bold 34px system-ui, sans-serif'; g.fillText('Lofiland on Sui', 40, 130);
      g.font = '20px system-ui, sans-serif'; g.fillText('A theme park where every light stands for clean water', 40, 162);
      const cards = [
        ['🎟️', 'Free to play', 'No wallet needed. Sign in with Google when you want to; gas is on us.'],
        ['🏆', 'Scores on Sui', 'Every run is replayed by the server, then posted to its board on chain.'],
        ['💧', 'Real gifts', 'Real SUI on mainnet, straight to Lofi Foundation.'],
        ['🐾', 'Your Mystic Yeti', 'Hold one and Lofi wears it, all over the park.'],
      ];
      cards.forEach(([icon, title, line], i) => {
        if (i > k * 1.6) return;
        const x = 40 + i * 240;
        g.fillStyle = '#f2f6fb'; rr(g, x, 206, 224, 186, 14); g.fill();
        g.font = '40px system-ui, sans-serif'; g.fillText(icon, x + 20, 260);
        g.fillStyle = '#1b2336'; g.font = 'bold 22px system-ui, sans-serif'; g.fillText(title, x + 20, 302);
        g.fillStyle = '#5b6884'; g.font = '16px system-ui, sans-serif';
        wrapText(g, line, 186).forEach((l, j) => g.fillText(l, x + 20, 330 + j * 22));
      });
      // the Well of Light filling up as the plan comes together
      const fill = Math.min(1, Math.max(0, (k - 1.2) / 2.4));
      g.fillStyle = '#5b6884'; g.font = '18px system-ui, sans-serif'; g.fillText('Lights on the Well, shared by everyone in the park', 40, 438);
      g.fillStyle = '#e3e9f2'; rr(g, 40, 452, 944, 30, 15); g.fill();
      g.fillStyle = '#ffc23a'; rr(g, 40, 452, Math.max(30, 944 * fill), 30, 15); g.fill();
      g.fillStyle = '#1b2336'; g.font = 'bold 18px system-ui, sans-serif'; g.fillText(`✦ ${Math.round(fill * 100)} lights`, 56, 474);
    } else if (mode === 'chat') {
      g.fillStyle = '#eef3fa'; g.fillRect(0, 0, 1024, 582);
      // the messages shown so far, plus "typing…" just before each friend's reply
      const items = [];
      for (const [at, who, text] of CHAT) {
        if (k >= at) items.push({ who, text });
        else { if (who !== 'LOFI' && k > at - 0.7) items.push({ who, typing: true }); break; }
      }
      g.font = '21px system-ui, sans-serif';
      for (const it of items) {
        it.lofi = it.who === 'LOFI';
        it.lines = it.typing ? [''] : wrapText(g, it.text, 470);
        it.w = it.typing ? 92 : Math.max(...it.lines.map((l) => g.measureText(l).width)) + 44;
        it.h = it.typing ? 48 : 30 + it.lines.length * 28 + (it.lofi ? 0 : 20);
      }
      const total = items.reduce((a, it) => a + it.h + 12, 0);
      let y = Math.min(94, 508 - total);
      items.forEach((it, i) => {
        const x = it.lofi ? 1024 - 86 - it.w : 86;
        drawAvatar(g, it.who, it.lofi ? 1024 - 44 : 44, y + it.h - 22, 22);
        g.fillStyle = it.lofi ? '#1f7fc0' : '#fff'; rr(g, x, y, it.w, it.h, 16); g.fill();
        if (it.typing) {
          for (let d = 0; d < 3; d++) { g.fillStyle = (k * 3 + d) % 3 < 1 ? '#5b6884' : '#b8c2d4'; g.beginPath(); g.arc(x + 28 + d * 18, y + 24, 6, 0, Math.PI * 2); g.fill(); }
        } else {
          if (!it.lofi) { g.fillStyle = FRIEND[it.who]; g.font = 'bold 15px system-ui, sans-serif'; g.fillText(it.who[0] + it.who.slice(1).toLowerCase(), x + 22, y + 22); }
          g.fillStyle = it.lofi ? '#fff' : '#1b2336'; g.font = '21px system-ui, sans-serif';
          it.lines.forEach((l, j) => g.fillText(l, x + 22, y + (it.lofi ? 32 : 50) + j * 28));
          g.fillStyle = it.lofi ? '#cfe4f7' : '#9aa4b8'; g.font = '13px system-ui, sans-serif';
          g.fillText(`09:${44 + i}${it.lofi ? '  ✓✓' : ''}`, x + it.w - (it.lofi ? 74 : 50), y + it.h - 8);
        }
        y += it.h + 12;
      });
      g.fillStyle = '#fff'; g.fillRect(0, 522, 1024, 60);
      g.fillStyle = '#8a93a8'; g.font = '20px system-ui, sans-serif'; g.fillText('Message the Flurry…', 30, 559);
      // the group's header, over the messages as they scroll up under it
      g.fillStyle = '#1f7fc0'; g.fillRect(0, 0, 1024, 76);
      drawAvatar(g, 'LOFI', 52, 38, 26);
      g.fillStyle = '#fff'; g.font = 'bold 26px system-ui, sans-serif'; g.fillText('The Flurry 🥶', 92, 34);
      g.font = '17px system-ui, sans-serif'; g.fillStyle = '#d6e8fb'; g.fillText('Lofi, Minty, Rosie, Honey, Lilac', 92, 60);
    } else if (mode === 'poster') {
      const grad = g.createLinearGradient(0, 0, 0, 582); grad.addColorStop(0, '#2c5ea8'); grad.addColorStop(1, '#0f2448');
      g.fillStyle = grad; g.fillRect(0, 0, 1024, 582);
      g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 60; i++) g.fillRect((i * 151) % 1024, (i * 97 + k * 40) % 582, 4, 4);
      g.textAlign = 'center';
      g.fillStyle = '#e0283a'; rr(g, 362, 50, 300, 44, 8); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 22px system-ui, sans-serif'; g.fillText("YOU'RE INVITED", 512, 80);
      g.fillStyle = '#ffd25a'; g.font = 'bold 84px "Pixelify Sans", system-ui'; g.fillText('LOFILAND', 512, 190);
      g.fillStyle = '#fff'; g.font = 'bold 34px "Pixelify Sans", system-ui'; g.fillText('Grand opening · now open to everyone', 512, 248);
      g.fillStyle = '#bfefff'; g.font = '28px system-ui, sans-serif'; g.fillText('🎢 Rides, games and a Big Top, free to play on Sui', 512, 312);
      g.fillStyle = '#e8f1ff'; g.font = '24px system-ui, sans-serif'; g.fillText('💧 Every light on the Well stands for clean water', 512, 356);
      g.fillStyle = '#2aa860'; rr(g, 312, 420, 400, 62, 31); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 26px system-ui, sans-serif'; g.fillText('✓ Park opening · 5 going', 512, 461);
      g.textAlign = 'left';
    }
    tex.needsUpdate = true;
  }

  // ------------------------------------------------ the timeline
  // camera shots: [start, from, to, look from, look to]
  const SCREEN = [-0.6, 1.58, -2.03];
  const SHOTS = [
    [0, [-2.4, 2.15, 1.0], [-1.95, 1.95, 0.35], [-0.6, 1.45, -2.0], [-0.6, 1.5, -2.0]],
    [5.5, [-0.3, 2.35, 3.5], [0.15, 2.2, 3.05], [0.8, 1.3, -1.2], [0.9, 1.35, -1.1]],
    [8.8, [-1.35, 1.85, -0.2], [0.7, 1.8, -0.55], [3.1, 1.8, -0.55], [3.1, 1.8, -0.55]],
    [16.8, [2.5, 1.78, -0.55], [1.6, 1.72, -0.78], [-0.6, 1.55, -0.95], [-0.6, 1.6, -0.95]],
    [21.5, [-1.95, 1.95, 0.35], [-1.55, 1.85, -0.15], [-0.6, 1.5, -2.0], [-0.6, 1.52, -2.0]],
    [23.2, [-0.6, 1.6, -0.8], [-0.6, 1.59, -0.88], SCREEN, SCREEN], // over his shoulder: his POV
    [33.0, [0.62, 1.72, -1.9], [0.48, 1.7, -1.78], [-0.6, 1.62, -0.95], [-0.6, 1.62, -0.95]],
    [35.0, [-0.6, 1.6, -0.84], [-0.6, 1.58, -1.0], SCREEN, SCREEN], // a gentle push in: the whole screen stays in frame
  ];
  const END = 49.6;
  const CUES = [
    [0.4, "Lofi's Den · a few days before the Flurry"],
    [6.1, ''],
    [9.4, 'LOFI NEWS 24: In Sindh, Pakistan, families walk for hours every day to carry water home.'],
    [13.4, 'Lofi Foundation and Tayaba have built solar water facilities. More villages are still waiting.'],
    [17.4, 'Lofi stopped typing.'],
    [21.8, ''],
    [23.4, 'He opened a blank page and started drawing a park.'],
    [28.8, 'Every ride, every game, every light: all of it for clean water.'],
    [33.2, 'Then he called the Flurry.'],
    [45.4, 'Lofiland was opening.'],
  ];
  const TURN_BACK = 21.5;
  const v = new THREE.Vector3(), la = new THREE.Vector3(), lb = new THREE.Vector3();

  return {
    get active() { return active; },
    // the wall photo's render target (?debug reads it back for checking)
    photo: () => (lofiPhoto(), photoRT),
    play(sayLine) {
      built ??= build();
      say = sayLine;
      active = true;
      t0 = -1;
      cue = 0;
      story = '';
      built.tvMat.map = null;
      built.tvMat.color.set(0x05070c);
      built.tvMat.needsUpdate = true;
      return new Promise((r) => (resolve = r));
    },
    stop() {
      if (!active) return;
      active = false;
      renderPass.scene = ctx.scene;
      renderPass.camera = ctx.camera;
      resolve?.();
    },
    // every frame while active, before the composer renders
    render(time) {
      if (!active) return;
      if (t0 < 0) t0 = time - (window.__dbg?.cineSeek || 0); // ?debug: __dbg.cineSeek starts it that many seconds in
      const t = time - t0, b = built;

      // camera
      let s = 0;
      while (s + 1 < SHOTS.length && t >= SHOTS[s + 1][0]) s++;
      const [st, pa, pb, qa, qb] = SHOTS[s], len = (SHOTS[s + 1]?.[0] ?? END) - st, f = ease((t - st) / len);
      b.cam.position.set(...pa).lerp(v.set(...pb), f);
      b.cam.lookAt(la.set(...qa).lerp(lb.set(...qb), f));
      b.cam.aspect = innerWidth / innerHeight;
      b.cam.updateProjectionMatrix();
      b.lofi.visible = SHOTS[s][3] !== SCREEN; // the screen shots are Lofi's point of view

      // Lofi: types, turns to the TV, nods, turns back and gets to work
      const typing = t < 6.6 || (t > TURN_BACK + 0.9 && !(t > 33 && t < 35));
      const toTV = ease((t - 6.8) / 0.9) * (1 - ease((t - TURN_BACK) / 0.9));
      b.lofi.rotation.y = Math.PI + (1.47 - Math.PI) * toTV;
      lofiSwing.value.set(0, typing ? Math.sin(t * 22) * 0.06 : 0, typing ? -1.05 + Math.sin(t * 11) * 0.04 : -0.1);
      lofiSide.value.set(0.14, 0.14);
      let hop = 0;
      if (t > 19.4 && t < 20) hop = Math.sin(((t - 19.4) / 0.6) * Math.PI) * 0.06; // a nod: let's do this
      if (t > 41.6 && t < 42.2) hop = Math.sin(((t - 41.6) / 0.6) * Math.PI) * 0.12; // a happy hop at the replies
      b.lofi.position.y = hop;
      if (typing && Math.random() < 0.35) tone(1700 + Math.random() * 500, { dur: 0.015, type: 'square', vol: 0.01 });

      // the screen
      let mode = 'code', k = Math.min(CODE.length, Math.floor(Math.min(t, 6.6) * 70));
      if (t >= 23) { mode = 'plan'; k = (t - 23.4) / 0.38; }
      if (t >= 28.5) { mode = 'sui'; k = t - 28.7; }
      if (t >= 33) { mode = 'chat'; k = t - 33.4; }
      if (t >= 45) { mode = 'poster'; k = t - 45; }
      drawScreen(mode, k);
      if (mode === 'chat') {
        const n = CHAT.filter(([at]) => k >= at).length;
        if (n !== story) { if (story !== '' && n > story) tone(880 + n * 60, { dur: 0.08, type: 'triangle', vol: 0.06 }); story = n; }
      }
      if (mode === 'poster' && story !== 'poster') { story = 'poster'; [523, 659, 784, 1046].forEach((fq, i) => tone(fq, { dur: 0.2, type: 'triangle', vol: 0.08, delay: i * 0.09 })); }

      // the TV: off, a flash, then the studio
      const on = t >= 6.0;
      if (on && !b.tvMat.map) {
        b.tvMat.map = b.tvRT.texture;
        b.tvMat.color.set(0xffffff);
        b.tvMat.needsUpdate = true;
        [392, 523, 659, 784].forEach((fq, i) => tone(fq, { dur: 0.26, type: 'sawtooth', vol: 0.05, delay: i * 0.1 }));
      }
      // lights change slowly, never in flickers: the TV fades up, the fire breathes
      b.tvGlow.intensity = on ? 4 * Math.min(1, (t - 6) / 0.6) : 0;
      b.glow.intensity = 1.4;
      b.fire.intensity = 9 + Math.sin(time * 1.7) * 0.5 + Math.sin(time * 2.9) * 0.3;
      if (on && t < 22) {
        const st2 = b.studio, key = t < 13.4 ? 'wheels' : 'taps';
        if (st2.drawn !== key + !!photos[key]) {
          drawBackdrop(st2, key, key === 'wheels' ? 'UMERKOT, SINDH, PAKISTAN' : 'DHAK MANDHAL · 1,400 PEOPLE A DAY');
          st2.drawn = key + !!photos[key];
        }
        drawOverlay(st2, t, t < 13.4 ? 'Families in Sindh walk hours a day for water' : 'More villages are still waiting for clean water');
        st2.anchor.rotation.set(Math.sin(t * 2.1) * 0.02, 0.18 + Math.sin(t * 0.8) * 0.08, 0); // turned a little toward the camera
        renderer.setRenderTarget(b.tvRT);
        renderer.render(st2.s, st2.cam);
        renderer.setRenderTarget(null);
      }

      // subtitles
      while (cue < CUES.length && t >= CUES[cue][0]) say(CUES[cue++][1]);
      renderPass.scene = b.room;
      renderPass.camera = b.cam;
      if (t >= END) this.stop();
    },
  };
}
