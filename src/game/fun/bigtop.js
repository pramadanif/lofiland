// The Lofi Big Top: a circus tent in the middle of the Arena District, and
// the home of everything Lofi. Outside: red and cream stripes, a scalloped
// valance, Lofi's flag on the peak and strings of lights down to the
// promenade lamps. Inside, under a ceiling of stripes and lights, a guardian
// Lofi stands in the circus ring, and round the wall hangs a gallery of
// lit posters like a cinema lobby, one for each part of the Lofi world,
// each showing the real thing (public/showcase/). Below every poster a
// tablet takes you there: swap for $LOFI (with the live price), give to
// Lofi Foundation on chain, the Mystic Yetis, the merch shop, the
// ambassadors, the CLAY hackathon, the main site.
//
// The tent is solid from outside and in: while Lofi is inside, the camera
// is kept under the canvas rather than the tent turning see-through.
import { labelSprite, bakeStatic } from './util.js';

const PAIR = '0xd6918afa64d432b84b48088d165b0dda0b7459463a7d66365f7ff890cae22d2d';
export const SHOWS = [
  { key: 'swap', title: '$LOFI', line: 'Swap SUI for $LOFI', tag: 'Fair-launched on Sui. 1% of every trade funds clean water.', color: '#ffc83a', host: 'aftermath.finance',
    label: 'Swap SUI → $LOFI on Aftermath ↗', url: 'https://aftermath.finance/trade?from=SUI&to=LOFI' },
  { key: 'chart', title: 'THE CHART', line: 'LOFI / SUI, live', tag: 'Price, volume and holders of the Lofi pool on Cetus.', color: '#5fc0f0', host: 'geckoterminal.com',
    label: 'See $LOFI on GeckoTerminal ↗', url: `https://www.geckoterminal.com/sui-network/pools/${PAIR}` },
  // FrostFi went live on Sui mainnet on 31 Dec 2026; the picture is its own front page
  { key: 'frostfi', title: 'FROSTFI', line: 'Now live, from the Lofi team', tag: 'A DEX on Sui whose fees follow the market. Audited.', color: '#7fd6ff', host: 'frostfi.io',
    label: 'Open FrostFi ↗', url: 'https://frostfi.io', say: 'The Yeti\'s own DEX is live on Sui mainnet. It trades real coins, so read before you sign.' },
  { key: 'foundation', title: 'LOFI FOUNDATION', line: 'Clean water for everyone', tag: '12 wells and counting; Indonesia\'s is almost ready.', color: '#2c9be0', host: 'lofifoundation.com',
    label: 'Give to Lofi Foundation (on chain)', donate: true, say: 'Your gift goes straight to Lofi Foundation\'s address in the same transaction.' },
  { key: 'yetis', title: 'MYSTIC YETIS', line: 'The Lofi NFT collection', tag: 'Hand-drawn yetis from every corner of the world, on Sui.', color: '#9a5ce0', host: 'mysticyetissui.lofitheyeti.com',
    label: 'See the Mystic Yetis ↗', url: 'https://mysticyetissui.lofitheyeti.com' },
  { key: 'merch', title: 'LOFI MERCH', line: 'Hoodies, caps, plushies', tag: 'Wear the yeti. Every order spreads the Flurry.', color: '#e0283a', host: 'shop.lofitheyeti.com',
    label: 'Visit the Lofi shop ↗', url: 'https://shop.lofitheyeti.com/' },
  { key: 'ambassadors', title: 'AMBASSADORS', line: 'Carry the Lofi flag', tag: 'Lead the Flurry in your city and get rewarded for it.', color: '#2aa860', host: 'ambassadors.lofitheyeti.com',
    label: 'Become a Lofi Ambassador ↗', url: 'https://ambassadors.lofitheyeti.com' },
  { key: 'clay', title: 'CLAY HACKATHON', line: 'Code like a yeti', tag: 'Build on Sui for Lofi. This park was made for it.', color: '#f08a24', host: 'hackathon.lofitheyeti.com',
    label: 'CLAY Hackathon ↗', url: 'https://hackathon.lofitheyeti.com' },
  { key: 'home', title: 'LOFI THE YETI', line: 'Your favourite yeti on Sui', tag: 'The home of Lofi. Join the Flurry on X and Telegram.', color: '#1b2336', host: 'lofitheyeti.com',
    label: 'Visit lofitheyeti.com ↗', url: 'https://lofitheyeti.com', say: 'X and Instagram: @lofitheyeti · Telegram: t.me/LofiOnSui' },
];
// the pixel font joins "fi" into one glyph; a zero-width non-joiner keeps "Lofi" spelt out
const noLig = (s) => s.replace(/fi/g, 'f‌i');
const FONT = '"Pixelify Sans", monospace';

function canvasTex(THREE, w, h, { pixel = true, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (pixel) { tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; }
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...repeat); }
  return { c, g: c.getContext('2d'), tex };
}

// a lightbox poster: the product's screenshot under its title, bulbs all round
function drawPoster(g, w, h, s, img) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0d1630');
  gr.addColorStop(1, s.color);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.fillStyle = '#ffd25a';
  g.font = `600 22px ${FONT}`;
  g.fillText('★ NOW SHOWING AT THE BIG TOP ★', w / 2, 52);
  let size = 64;
  g.font = `700 ${size}px ${FONT}`;
  while (g.measureText(s.title).width > w - 70 && size > 30) g.font = `700 ${(size -= 2)}px ${FONT}`;
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillText(noLig(s.title), w / 2 + 4, 118 + 4);
  g.fillStyle = '#ffffff';
  g.fillText(noLig(s.title), w / 2, 118);
  g.font = `600 26px ${FONT}`;
  g.fillStyle = '#cfe3ff';
  g.fillText(noLig(s.line), w / 2, 156);
  // the screenshot, in a white frame
  const fx = 34, fy = 180, fw = w - 68, fh = 340;
  g.fillStyle = '#ffffff';
  g.fillRect(fx - 6, fy - 6, fw + 12, fh + 12);
  if (img && img.width / img.height > 1.5) {
    // a wide banner shows whole, on white
    g.fillStyle = '#ffffff';
    g.fillRect(fx, fy, fw, fh);
    const k = fw / img.width;
    g.drawImage(img, fx, fy + (fh - img.height * k) / 2, fw, img.height * k);
  } else if (img) {
    const k = Math.max(fw / img.width, fh / img.height), sw = fw / k, sh = fh / k;
    g.drawImage(img, (img.width - sw) / 2, 0, sw, sh, fx, fy, fw, fh);
  } else {
    g.fillStyle = '#1b2336';
    g.fillRect(fx, fy, fw, fh);
  }
  // the tagline, wrapped
  g.font = `500 24px ${FONT}`;
  g.fillStyle = '#ffffff';
  const words = noLig(s.tag).split(' ');
  let line = '', y = 572;
  for (const wd of words) {
    if (g.measureText(`${line} ${wd}`).width > w - 70 && line) { g.fillText(line, w / 2, y); line = wd; y += 30; } else line = line ? `${line} ${wd}` : wd;
  }
  g.fillText(line, w / 2, y);
  g.fillStyle = 'rgba(13,22,48,0.85)';
  g.fillRect(0, h - 74, w, 44);
  g.font = `600 22px ${FONT}`;
  g.fillStyle = '#ffd25a';
  g.fillText(`▼ ${noLig(s.host)} · press E at the tablet`, w / 2, h - 45);
  // marquee bulbs round the edge
  for (let x = 16; x < w; x += 30) for (const yy of [14, h - 14]) bulb(g, x, yy);
  for (let yy = 44; yy < h - 30; yy += 30) for (const xx of [14, w - 14]) bulb(g, xx, yy);
}
function bulb(g, x, y) {
  const gl = g.createRadialGradient(x, y, 0, x, y, 9);
  gl.addColorStop(0, '#fffbe0');
  gl.addColorStop(0.5, '#ffd25a');
  gl.addColorStop(1, 'rgba(255,210,90,0)');
  g.fillStyle = gl;
  g.beginPath();
  g.arc(x, y, 9, 0, Math.PI * 2);
  g.fill();
}

// a tablet's screen: what it opens, and how (the Well of Light has one too, src/game/fun/foundation.js)
export function drawTablet(g, w, h, s, extra) {
  g.fillStyle = '#0d1630';
  g.fillRect(0, 0, w, h);
  g.fillStyle = s.color;
  g.fillRect(0, 0, w, 10);
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  let size = 30;
  g.font = `700 ${size}px ${FONT}`;
  while (g.measureText(s.title).width > w - 24 && size > 16) g.font = `700 ${(size -= 2)}px ${FONT}`;
  g.fillText(noLig(s.title), w / 2, 52);
  g.font = `500 16px ${FONT}`;
  g.fillStyle = '#8fb8e8';
  g.fillText(noLig(s.host), w / 2, 78);
  if (extra) { g.font = `600 20px ${FONT}`; g.fillStyle = extra.color; g.fillText(extra.text, w / 2, 108); }
  g.fillStyle = s.donate ? '#2aa860' : '#2c7be0';
  g.fillRect(24, h - 50, w - 48, 34);
  g.fillStyle = '#ffffff';
  g.font = `700 17px ${FONT}`;
  g.fillText(s.donate ? 'E · GIVE ON SUI' : 'E · OPEN ↗', w / 2, h - 27);
}

export function createBigTop(ctx, fun) {
  const { THREE, scene, world, player, camera } = ctx;
  const B = world.district?.bigTop;
  if (!B) return { update() {} };
  const [cx, cz] = B.center, R = B.r;
  const WALL = 5.6, PEAK = 15.5, DOOR = Math.PI, GAP = 0.44; // the door faces north (-z), up the avenue
  const roofY = (r) => WALL - 0.2 + (PEAK - WALL + 0.2) * Math.max(0, 1 - r / (R + 0.6)); // the canvas over a point r from the pole
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, ...o });
  const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const gold = flat(0xffc83a, { metalness: 0.45, roughness: 0.35 });
  // everything that stays put goes in root, baked into a few meshes at the end
  const root = new THREE.Group();
  scene.add(root);
  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); root.add(mesh); return mesh; };

  // ------------------------------------------------ canvas
  const stripes = (a, b, n) => {
    const t = canvasTex(THREE, 64, 8, { repeat: [n, 1] });
    t.g.fillStyle = a; t.g.fillRect(0, 0, 32, 8);
    t.g.fillStyle = b; t.g.fillRect(32, 0, 32, 8);
    return t.tex;
  };
  const wallArc = Math.PI * 2 - GAP;
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(R, R, WALL, 64, 1, true, DOOR + GAP / 2, wallArc),
    new THREE.MeshStandardMaterial({ map: stripes('#d8283a', '#fff3dc', Math.round(26 * wallArc / (Math.PI * 2))), roughness: 0.85, side: THREE.FrontSide }));
  outer.castShadow = true;
  add(outer, cx, WALL / 2, cz);
  // inside, crimson drapes with gold piping
  {
    const t = canvasTex(THREE, 128, 64, { repeat: [Math.round(20 * wallArc / (Math.PI * 2)), 1], pixel: false });
    const g = t.g, gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, '#5e0f22'); gr.addColorStop(0.5, '#a3183a'); gr.addColorStop(1, '#5e0f22');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#ffc83a'; g.fillRect(0, 0, 3, 64); g.fillRect(0, 0, 128, 3); g.fillRect(0, 61, 128, 3);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.12, R - 0.12, WALL, 64, 1, true, DOOR + GAP / 2, wallArc), new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.9, side: THREE.BackSide, emissive: 0x2a0610 }));
    add(inner, cx, WALL / 2, cz);
  }
  // the roof: a striped cone, the same both sides, on a centre pole
  const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 0.6, PEAK - WALL + 0.2, 64, 1, true), new THREE.MeshStandardMaterial({ map: stripes('#d8283a', '#fff3dc', 24), roughness: 0.85, side: THREE.DoubleSide }));
  add(roof, cx, WALL - 0.2 + (PEAK - WALL + 0.2) / 2, cz);
  roof.castShadow = false; // the canvas lets the daylight in, so inside isn't in the dark
  {
    // the scalloped valance round the roof's edge
    const t = canvasTex(THREE, 64, 32, { repeat: [28, 1] });
    const g = t.g;
    for (const [x, c] of [[0, '#ffc83a'], [32, '#d8283a']]) {
      g.fillStyle = c;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 32, 14); g.arc(x + 16, 14, 16, 0, Math.PI); g.closePath(); g.fill();
    }
    const val = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.62, R + 0.62, 1.1, 64, 1, true), new THREE.MeshStandardMaterial({ map: t.tex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.8 }));
    add(val, cx, WALL - 0.7, cz);
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.25, 64, 1, true, DOOR + GAP / 2, wallArc), gold), cx, 0.12, cz);
  // the peak: a little drum, a flagpole and Lofi's flag
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.0, 16), gold), cx, PEAK, cz);
  add(new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.0, 16), flat(0xd8283a)), cx, PEAK + 1.0, cz);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), flat(0x1b2336)), cx, PEAK + 2.4, cz);
  const flagT = canvasTex(THREE, 128, 80, { pixel: false });
  {
    const g = flagT.g;
    g.fillStyle = '#2c5ea8'; g.fillRect(0, 0, 128, 80);
    g.fillStyle = '#ffd25a'; g.fillRect(0, 0, 128, 6); g.fillRect(0, 74, 128, 6);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(40, 16); g.bezierCurveTo(24, 36, 22, 46, 26, 54); g.arc(40, 52, 14, Math.PI * 0.95, Math.PI * 0.05, true); g.bezierCurveTo(58, 46, 56, 36, 40, 16); g.stroke();
    g.fillStyle = '#ffffff'; g.font = `700 26px ${FONT}`; g.textAlign = 'left'; g.fillText(noLig('LOFI'), 62, 50);
  }
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5, 8, 1), new THREE.MeshStandardMaterial({ map: flagT.tex, side: THREE.DoubleSide, roughness: 0.8 }));
  flag.geometry.translate(1.2, 0, 0);
  flag.userData.dynamic = true; // it ripples
  add(flag, cx + 0.06, PEAK + 3.4, cz);
  const flagPos = flag.geometry.attributes.position, flagX = Float32Array.from({ length: flagPos.count }, (_, i) => flagPos.getX(i));
  // pennants round the roof's edge
  for (let k = 0; k < 6; k++) {
    const a = DOOR + Math.PI / 6 + (k * Math.PI) / 3, px = cx + Math.sin(a) * (R + 0.5), pz = cz + Math.cos(a) * (R + 0.5);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6), flat(0x1b2336)), px, WALL + 0.9, pz);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.0, 3), flat(k % 2 ? 0xffc83a : 0x2c5ea8));
    p.rotation.z = -Math.PI / 2;
    p.rotation.y = a;
    add(p, px, WALL + 1.6, pz);
  }

  // ------------------------------------------------ the entrance
  const dz = cz - R; // the doorway's line
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.2, 12), gold), cx + s * 3.3, 2.6, dz - 0.5);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), glow(0xffe08a)), cx + s * 3.3, 5.4, dz - 0.5);
    // the curtains, drawn back and tied
    const cur = new THREE.Mesh(new THREE.BoxGeometry(1.3, WALL - 0.2, 0.12), flat(0x9a1430));
    cur.rotation.y = s * 0.9;
    add(cur, cx + s * 2.05, (WALL - 0.2) / 2, dz + 0.35);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 12), gold), cx + s * 2.0, 2.0, dz + 0.1);
  }
  add(new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.16, 8, 32, Math.PI), gold), cx, 5.2, dz - 0.5);
  const sgn = canvasTex(THREE, 1024, 256, { pixel: false });
  {
    const g = sgn.g;
    g.fillStyle = '#7a0f22'; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = '#ffc83a'; g.lineWidth = 14; g.strokeRect(10, 10, 1004, 236);
    g.textAlign = 'center';
    g.shadowColor = '#ffd25a'; g.shadowBlur = 20;
    g.fillStyle = '#fff6d8'; g.font = `700 112px ${FONT}`; g.fillText(noLig('LOFI BIG TOP'), 512, 140);
    g.shadowBlur = 0;
    g.fillStyle = '#ffd25a'; g.font = `600 38px ${FONT}`; g.fillText(noLig('★ THE WORLD OF LOFI · COME IN ★'), 512, 206);
    for (let x = 30; x < 1024; x += 44) for (const y of [26, 230]) bulb(g, x, y);
  }
  const signM = new THREE.MeshBasicMaterial({ map: sgn.tex, toneMapped: false });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 1.32), signM);
    p.rotation.y = s < 0 ? Math.PI : 0;
    add(p, cx, 6.2, dz - 0.5 + s * 0.08);
  }
  add(new THREE.Mesh(new THREE.BoxGeometry(5.45, 1.46, 0.12), flat(0x1b2336)), cx, 6.2, dz - 0.5);
  // the red carpet from the promenade to the ring, between velvet ropes
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, R + 1.2).rotateX(-Math.PI / 2), flat(0xa3183a, { roughness: 0.95 }));
  add(carpet, cx, 0.05, dz + (R + 1.2) / 2 - 2.9);
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, R + 1.2), gold), cx + s * 1.2, 0.06, dz + (R + 1.2) / 2 - 2.9);
    for (let k = 0; k < 3; k++) {
      const z = dz + 1.4 + k * 1.6;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 8), gold), cx + s * 1.55, 0.45, z);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), gold), cx + s * 1.55, 0.92, z);
      if (k < 2) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), flat(0x9a1430)); rope.rotation.x = Math.PI / 2; add(rope, cx + s * 1.55, 0.8, z + 0.8); }
    }
  }

  // ------------------------------------------------ inside: the floor and the ring
  {
    const t = canvasTex(THREE, 64, 64, { repeat: [10, 10] });
    const g = t.g;
    for (let k = 0; k < 4; k++) { g.fillStyle = ['#8a5a36', '#7a4e2e', '#946240', '#83552f'][k]; g.fillRect(0, k * 16, 64, 16); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, k * 16 + 15, 64, 1); g.fillRect((k * 23) % 64, k * 16, 1, 16); }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 0.1, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.75 }));
    floor.receiveShadow = true;
    add(floor, cx, 0.04, cz);
  }
  const ringCurb = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.4, 48, 1, true), new THREE.MeshStandardMaterial({ map: stripes('#d8283a', '#ffc83a', 16), side: THREE.DoubleSide, roughness: 0.6 }));
  add(ringCurb, cx, 0.2, cz);
  add(new THREE.Mesh(new THREE.RingGeometry(3.75, 4.05, 48).rotateX(-Math.PI / 2), gold), cx, 0.41, cz);
  {
    const t = canvasTex(THREE, 256, 256, { pixel: false });
    const g = t.g;
    g.fillStyle = '#e9cf9c'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${150 + (i % 60)},${110 + (i % 40)},60,0.35)`; g.fillRect((i * 97) % 256, (i * 61) % 256, 2, 1); }
    g.fillStyle = '#ffc83a'; g.translate(128, 128); g.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 46 : 110, a = (k / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.globalAlpha = 0.55; g.fill();
    const sand = new THREE.Mesh(new THREE.CircleGeometry(3.75, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t.tex, roughness: 1 }));
    add(sand, cx, 0.07, cz);
  }
  // the Guardian Lofi on a circus drum: Lofi in a gold crown-mask, armour and a white cape (tools/lofi.mjs, buildGuardian)
  add(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 1.0, 24), new THREE.MeshStandardMaterial({ map: stripes('#2c5ea8', '#fff3dc', 12), roughness: 0.6 })), cx, 0.5, cz);
  add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 24), gold), cx, 1.04, cz);
  add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 24), gold), cx, 0.06, cz);
  ctx.loadGLB('lofi_guardian.glb').then((g) => {
    const m = g.scene;
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.metalness = 0; o.material.roughness = 0.45; o.material.emissive?.set(0x2a2010); } }); // a touch of glow: the tent is dim
    // glowing eyes, like the art: two lit slits over his own (eyes at ±0.15 m, 1.42 m up, on the face)
    const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4c0).multiplyScalar(1.8), toneMapped: false });
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.065, 0.02), eyeMat);
      eye.position.set(sx * 0.15, 1.418, 0.392);
      eye.rotation.z = sx * -0.12;
      m.add(eye);
    }
    m.scale.setScalar(1.6);
    m.position.set(cx, 1.1, cz);
    m.rotation.y = DOOR; // greeting you at the door
    scene.add(m);
  }).catch(() => {});
  const motto = labelSprite(THREE, 'WE ARE ALL LOFI', { w: 4.2 });
  motto.position.set(cx, 5.6, cz);
  motto.userData.dynamic = true; // it bobs
  scene.add(motto);
  ctx.addCollider?.(cx, cz, 1.6);

  // ------------------------------------------------ lights: strands from the peak, inside and out
  const bulbs = [];
  const strand = (a, b, n, sag) => { for (let i = 1; i < n; i++) { const t = i / n; bulbs.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); } };
  // outside: from the peak down to the promenade's lamps
  const lampR = (B.ring ?? 12.5) + 1.9;
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) < 0) continue; // the lamps leave the door clear
    strand([cx, PEAK + 0.3, cz], [cx + Math.sin(a) * lampR, 3.1, cz + Math.cos(a) * lampR], 30, 0);
  }
  // inside: from under the peak out to the top of the wall, and a chandelier
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    strand([cx, PEAK - 1.6, cz], [cx + Math.sin(a) * (R - 0.4), WALL - 0.3, cz + Math.cos(a) * (R - 0.4)], 18, 0.5);
  }
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; bulbs.push([cx + Math.sin(a) * 2.6, 9.2, cz + Math.cos(a) * 2.6]); }
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), glow(0xffffff), bulbs.length);
  const palette = [0xffd25a, 0xff7ab8, 0x7fe0ff, 0xfff3c0];
  const Mx = new THREE.Matrix4(), col = new THREE.Color();
  bulbs.forEach((p, i) => { Mx.makeTranslation(p[0], p[1], p[2]); bulbMesh.setMatrixAt(i, Mx); bulbMesh.setColorAt(i, col.setHex(palette[i % 4])); });
  root.add(bulbMesh);
  for (let k = 0; k < 4; k++) { // the chandelier's chains
    const a = (k / 4) * Math.PI * 2, chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, PEAK - 1.6 - 9.2, 4), gold);
    add(chain, cx + Math.sin(a) * 1.3, (PEAK - 1.6 + 9.2) / 2, cz + Math.cos(a) * 1.3);
  }
  add(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.06, 6, 40).rotateX(Math.PI / 2), gold), cx, 9.2, cz);

  // ------------------------------------------------ the gallery: lit posters, tablets below
  const shows = SHOWS.map((s, i) => {
    const a = DOOR + 0.66 + (i / (SHOWS.length - 1)) * (Math.PI * 2 - 1.32);
    const sin = Math.sin(a), cos = Math.cos(a), facing = a + Math.PI;
    const at = (r) => [cx + sin * r, cz + cos * r];
    // the poster, framed in gold, with a spotlight on it
    const po = canvasTex(THREE, 512, 736, { pixel: false });
    drawPoster(po.g, 512, 736, s, null);
    const img = new Image();
    img.onload = () => { drawPoster(po.g, 512, 736, s, img); po.tex.needsUpdate = true; };
    img.src = `/showcase/${s.key}.jpg`;
    const [px, pz] = at(R - 0.45);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.5, 0.12), gold);
    frame.rotation.y = facing;
    add(frame, px, 2.85, pz);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.3), new THREE.MeshBasicMaterial({ map: po.tex, toneMapped: false, transparent: true }));
    poster.renderOrder = 1; // after the spotlight's beam, which would grey a dark picture
    poster.rotation.y = facing;
    const [qx, qz] = at(R - 0.53);
    add(poster, qx, 2.85, qz);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5.2, 20, 1, true), glow(0xfff0c0, { transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const [bx, bz] = at(R - 2.2);
    beam.position.set(bx, 6.0, bz);
    beam.lookAt(px, 2.85, pz);
    beam.rotateX(-Math.PI / 2);
    beam.translateY(-0.6);
    root.add(beam);
    // the tablet on its stand, tilted towards whoever walks up
    const [tx, tz] = at(R - 1.9);
    const stand = new THREE.Group();
    stand.position.set(tx, 0, tz);
    stand.rotation.y = facing;
    root.add(stand);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), flat(0x1b2336));
    pole.position.y = 0.5;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 16), gold);
    foot.position.y = 0.03;
    const slab = new THREE.Group();
    slab.position.y = 1.08;
    slab.rotation.x = -0.75;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.05), flat(0x141a2a));
    const tb = canvasTex(THREE, 256, 172, { pixel: false });
    drawTablet(tb.g, 256, 172, s);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.5), new THREE.MeshBasicMaterial({ map: tb.tex, toneMapped: false }));
    screen.position.z = 0.03;
    slab.add(body, screen);
    stand.add(pole, foot, slab);
    ctx.addCollider?.(tx, tz, 0.3);
    ctx.interact({
      pos: at(R - 2.9), r: 1.2,
      label: () => s.label,
      act: () => {
        if (s.donate) {
          if (fun.onchain) fun.onchain.donate();
          else window.open('https://donate.lofifoundation.com/', '_blank', 'noopener');
        } else if (s.url) window.open(s.url, '_blank', 'noopener');
        if (s.say) ctx.toast(s.title, s.say, 4);
      },
    });
    return { ...s, tb };
  });

  // the wall stops you, except at the door
  const N = 32;
  for (let k = 0; k < N; k++) {
    const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2, mid = (a0 + a1) / 2;
    if (Math.abs(Math.atan2(Math.sin(mid - DOOR), Math.cos(mid - DOOR))) < GAP / 2 + 0.05) continue;
    ctx.addCollider?.(cx + Math.sin(a0) * (R + 0.15), cz + Math.cos(a0) * (R + 0.15), 0.4, cx + Math.sin(a1) * (R + 0.15), cz + Math.cos(a1) * (R + 0.15));
  }
  for (const s of [-1, 1]) ctx.addCollider?.(cx + s * 3.3, dz - 0.5, 0.4);
  bakeStatic(THREE, root, scene);

  // ------------------------------------------------ the camera stays under the canvas
  // with Lofi inside, a camera swung out behind him would end up outside the
  // tent looking at its wall: pull it in along its line to Lofi instead, and
  // give it its old distance back once he walks out
  const T = new THREE.Vector3(), D = new THREE.Vector3();
  let inside = false, keep = 0, greeted = false;
  fun.afterCamera = () => {
    const now = Math.hypot(player.pos.x - cx, player.pos.z - cz) < R - 0.2;
    const target = ctx.controls?.target;
    if (!target) return;
    if (now && !inside) { keep = camera.position.distanceTo(target); if (!greeted) { greeted = true; ctx.toast('LOFI BIG TOP', 'The world of Lofi, under one roof. Walk up to a tablet below any poster and press <b>E</b>.', 5); } }
    if (!now && inside && keep) { D.subVectors(camera.position, target); if (D.length() < keep) camera.position.copy(target).addScaledVector(D.normalize(), keep); }
    inside = now;
    if (!inside) return;
    T.copy(target);
    D.subVectors(camera.position, T);
    const len = D.length();
    if (len < 0.01) return;
    // the furthest point along the line that's still inside the wall and under the roof
    let t = 1;
    const ox = T.x - cx, oz = T.z - cz, lim = R - 0.9;
    const a = D.x * D.x + D.z * D.z, b = 2 * (ox * D.x + oz * D.z), c = ox * ox + oz * oz - lim * lim;
    if (a > 1e-6) { const disc = b * b - 4 * a * c; if (disc > 0) t = Math.min(t, (-b + Math.sqrt(disc)) / (2 * a)); }
    for (let i = 0; i < 6; i++) { // and below the sloping roof
      const px = T.x + D.x * t, pz = T.z + D.z * t, py = T.y + D.y * t;
      if (py < roofY(Math.hypot(px - cx, pz - cz)) - 0.6) break;
      t *= 0.8;
    }
    t = Math.max(Math.min(t, 1), 1.2 / len);
    if (t < 1) camera.position.copy(T).addScaledVector(D, t);
  };

  // the live $LOFI price on the swap tablet
  const swap = shows.find((s) => s.key === 'swap');
  let nextPrice = 0;
  return {
    update(t) {
      motto.position.y = 5.6 + Math.sin(t * 1.3) * 0.08;
      // Lofi's flag ripples in the wind
      for (let i = 0; i < flagPos.count; i++) flagPos.setZ(i, Math.sin(flagX[i] * 2.2 - t * 4) * 0.12 * (flagX[i] / 2.4));
      flagPos.needsUpdate = true;
      const d = Math.hypot(player.pos.x - cx, player.pos.z - cz);
      if (d < 40 && performance.now() > nextPrice) {
        nextPrice = performance.now() + 60_000;
        // read on chain: the Cetus pool's own price, in dollars at DeepBook's SUI/USDC (src/sui/chain.js)
        Promise.resolve(fun.onchain?.chain?.lofiPrice()).then((p) => {
          if (!p?.usd) return;
          drawTablet(swap.tb.g, 256, 172, swap, { text: `$${p.usd.toPrecision(3)} · ${p.sui.toPrecision(3)} SUI`, color: '#5fd08a' });
          swap.tb.tex.needsUpdate = true;
        }).catch(() => {});
      }
    },
  };
}
