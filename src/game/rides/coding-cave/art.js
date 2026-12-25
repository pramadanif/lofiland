// What the Coding Cave draws: Move source with its colours (on canvases and
// in the HUD), the monitors, the professor (Lofi in the news anchor's suit,
// with glasses), and a coder's desk and chair. The cave's front uses the
// desk and a monitor too (../caves.js).
import { bakeStatic } from '../../fun/util.js';

const KEYWORDS = new Set('module public package entry fun struct enum has let mut const use as phantom if else match return copy drop store key test expected_failure abort_code true false abort'.split(' '));
const TYPES = /^(u8|u16|u32|u64|u128|u256|bool|address|vector|Self|[A-Z]\w*)$/;
export const INK = { k: '#ff8ac6', t: '#7fe8ff', s: '#ffd98a', n: '#ffb46a', c: '#7d8fb8', f: '#8fb8ff', p: '#c3d0ee', a: '#ffd25a' };

/** one line of Move as [[text, kind], ...]; kind 'gap' is the ____ to fill */
export function tokens(line) {
  const out = [], re = /(\/\/.*$)|(____)|(b?"[^"]*")|(#\[|\]$)|(@?0x[0-9a-fA-F]+|\d[\d_]*)|([A-Za-z_]\w*!?)|(\s+)|(.)/g;
  for (let m; (m = re.exec(line));) {
    const w = m[0];
    const kind = m[1] ? 'c' : m[2] ? 'gap' : m[3] ? 's' : m[4] ? 'a' : m[5] ? 'n'
      : m[6] ? (KEYWORDS.has(w) ? 'k' : TYPES.test(w) ? 't' : line[re.lastIndex] === '(' || w.endsWith('!') ? 'f' : 'p') : 'p';
    out.push([w, kind]);
  }
  return out;
}
const esc = (s) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Move source as HTML; the gap shows `fill`, or a blinking blank */
export const codeHtml = (code, fill = null, cls = '') => code.split('\n').map((l) => tokens(l).map(([w, k]) => (k === 'gap' ? `<u class="gap ${cls}">${fill === null ? '&nbsp;?&nbsp;' : esc(fill)}</u>` : `<i class="${k}">${esc(w)}</i>`)).join('') || ' ').join('\n');

/** source on a canvas, `upto` characters of it, with a caret at the end; long lines shrink the type to fit */
export function drawCode(g, code, { x, y, w, h, size = 30, upto = Infinity, fill = null, caret = false }) {
  const lines = code.split('\n').map((l) => (fill === null ? l : l.replaceAll('____', fill)));
  const longest = Math.max(...lines.map((l) => l.length), 1);
  size = Math.min(size, w / ((longest + 3.4) * 0.602), h / (lines.length * 1.42));
  g.font = `600 ${size}px ui-monospace, Menlo, Consolas, monospace`;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const cw = g.measureText('M').width, lh = size * 1.42;
  let left = upto;
  for (let i = 0; i < lines.length; i++) {
    const by = y + size + i * lh;
    g.fillStyle = '#4c5f8f';
    g.fillText(String(i + 1).padStart(2), x, by);
    let cx = x + cw * 3.2; // clear of the line numbers
    for (const [word, k] of tokens(lines[i])) {
      const part = word.slice(0, Math.max(0, left));
      left -= word.length;
      if (k === 'gap') { g.fillStyle = '#ffd25a'; g.fillRect(cx, by - size * 0.82, cw * 4, size * 1.05); g.fillStyle = '#1b2336'; if (part) g.fillText(' ?', cx + cw * 0.4, by); }
      else { g.fillStyle = INK[k]; g.fillText(part, cx, by); }
      cx += cw * part.length;
      if (left <= 0) break;
    }
    if (left <= 0 || i === lines.length - 1) { if (caret) { g.fillStyle = '#7fe8ff'; g.fillRect(cx + 2, by - size * 0.8, cw * 0.55, size); } if (left <= 0) return; }
    left--; // the line break
  }
}
export const codeLength = (code, fill) => (fill === null ? code : code.replaceAll('____', fill)).length;

/** the Sui drop */
export function drop(g, x, y, r, color = '#4da2ff', wave = '#0d1a38') {
  const p = new Path2D(`M${x} ${y - r * 1.35} C${x + r * 0.45} ${y - r * 0.7} ${x + r} ${y - r * 0.1} ${x + r} ${y + r * 0.35} A${r} ${r} 0 0 1 ${x - r} ${y + r * 0.35} C${x - r} ${y - r * 0.1} ${x - r * 0.45} ${y - r * 0.7} ${x} ${y - r * 1.35}Z`);
  g.fillStyle = color;
  g.fill(p);
  g.save();
  g.clip(p);
  g.strokeStyle = wave;
  g.lineWidth = r * 0.2;
  for (const dy of [-0.05, 0.55]) { g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(x - r + (i / 8) * r, y + r * dy + Math.sin((i / 16) * Math.PI * 2) * r * 0.16); g.stroke(); }
  g.restore();
}

/** an editor window: a title bar with a file name, room for code, and the terminal's last line */
export function drawEditor(g, W, H, { file = 'yeti.move', code = '', upto, fill = null, caret = true, term = '$ sui move build', state = '', accent = '#4da2ff' }) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#111c3d');
  gr.addColorStop(1, '#0a1128');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  const bar = Math.round(H * 0.1);
  g.fillStyle = '#1b2a57';
  g.fillRect(0, 0, W, bar);
  ['#ff6a7a', '#ffd25a', '#7ee24a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(bar * 0.6 + i * bar * 0.55, bar / 2, bar * 0.17, 0, 7); g.fill(); });
  g.fillStyle = '#dbe7ff';
  g.font = `800 ${bar * 0.5}px Nunito, system-ui, sans-serif`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(file, bar * 2.5, bar / 2 + 1);
  drop(g, W - bar * 0.7, bar * 0.52, bar * 0.24, accent, '#1b2a57');
  const th = Math.round(H * 0.13);
  drawCode(g, code, { x: W * 0.025, y: bar + H * 0.04, w: W * 0.95, h: H - bar - th - H * 0.08, size: H * 0.066, upto, fill, caret });
  g.fillStyle = state === 'right' ? '#1d5a35' : state === 'wrong' ? '#6a2036' : '#070d20';
  g.fillRect(0, H - th, W, th);
  g.fillStyle = state === 'right' ? '#a8ffb8' : state === 'wrong' ? '#ffb3bd' : '#8fd8ff';
  g.font = `700 ${th * 0.46}px ui-monospace, Menlo, Consolas, monospace`;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillText(term, W * 0.03, H - th / 2 + 1);
}

/** the professor's face for the HUD: white fur, blue face, round glasses, shirt and red tie; 24x22 cells of `s` px */
export function drawProfessor(g, s, mouth = 0) {
  const px = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x * s, y * s, w * s, h * s); };
  g.clearRect(0, 0, 24 * s, 22 * s);
  px('#1b2336', 4, 1, 16, 17); px('#1b2336', 3, 3, 18, 13);
  px('#eef0f4', 5, 2, 14, 15); px('#eef0f4', 4, 4, 16, 11);
  px('#c9d3e0', 4, 13, 2, 2); px('#c9d3e0', 18, 13, 2, 2);
  px('#86c0e6', 7, 6, 10, 9); px('#5d9fd0', 7, 14, 10, 1);
  px('#ffffff', 8, 7, 3, 3); px('#ffffff', 13, 7, 3, 3); px('#141418', 9, 8, 2, 2); px('#141418', 13, 8, 2, 2);
  for (const x of [7, 12]) { px('#1b2336', x, 6, 5, 1); px('#1b2336', x, 10, 5, 1); px('#1b2336', x, 6, 1, 5); px('#1b2336', x + 4, 6, 1, 5); } // the glasses
  px('#1b2336', 5, 7, 2, 1); px('#1b2336', 17, 7, 2, 1);
  px('#3e6ea0', 10, 12, 4, mouth ? 2 : 1);
  px('#1b2336', 2, 17, 20, 5); px('#223059', 3, 17, 18, 5); // the suit
  px('#f4f6fa', 9, 17, 6, 5); px('#c8202e', 11, 17, 2, 5); px('#161e3e', 8, 17, 1, 5); px('#161e3e', 15, 17, 1, 5);
}

/** round glasses for a full-size Lofi (eyes at 1.42 m, 0.15 either side, face front at 0.39) */
export function glasses(THREE, color = 0x1b2336) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.3 }), rim = new THREE.TorusGeometry(0.135, 0.019, 8, 26);
  const lens = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });
  const bar = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); };
  for (const s of [-1, 1]) {
    const x = s * 0.16;
    const r = new THREE.Mesh(rim, m), l = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), lens);
    r.position.set(x, 1.425, 0.455); l.position.set(x, 1.425, 0.452);
    g.add(r, l);
    bar(0.022, 0.026, 0.48, s * 0.305, 1.45, 0.22);
  }
  bar(0.07, 0.026, 0.03, 0, 1.45, 0.455);
  return g;
}

/** where a coder sits: this far up and out from the desk's middle, legs forward, paws on the keys */
export const SEAT = { y: 0.16, z: 0.94, arms: -1.36, legs: 1.45 };
/** the chair they sit in, facing -z, its middle under theirs: a cushion, a winged back, a stem on five castors */
export function chair(THREE, { color = 0x4da2ff } = {}) {
  const g = new THREE.Group();
  const flat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true });
  const dark = flat(0x232c44), main = flat(color), white = flat(0xf2f6fc);
  const box = (w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; g.add(b); };
  box(0.86, 0.12, 0.8, main, 0, 0.3, 0); box(0.9, 0.05, 0.84, dark, 0, 0.225, 0);
  box(0.12, 0.6, 0.06, dark, 0, 0.5, 0.52); // the back's post
  box(0.84, 0.86, 0.11, main, 0, 0.86, 0.47); box(0.3, 0.88, 0.13, white, 0, 0.86, 0.47); // a white stripe up the back
  for (const s of [-1, 1]) box(0.09, 0.66, 0.2, dark, s * 0.44, 0.88, 0.42);
  box(0.46, 0.14, 0.14, dark, 0, 1.33, 0.47);
  box(0.1, 0.16, 0.1, dark, 0, 0.14, 0);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; box(0.09, 0.05, 0.42, dark, Math.sin(a) * 0.2, 0.09, Math.cos(a) * 0.2, a); box(0.09, 0.08, 0.09, white, Math.sin(a) * 0.4, 0.04, Math.cos(a) * 0.4, a); }
  bakeStatic(THREE, g, g);
  g.matrixAutoUpdate = true;
  return g;
}

/**
 * a coder's desk, `across` metres wide (its monitor `wide` by `high`) with its top at 1.02 m, high enough for a yeti's knees. The coder sits at SEAT and looks
 * to -z; the monitor (its face towards the coder) shows `map`.
 */
export function desk(THREE, map, { color = 0x4da2ff, seed = 0, wide = 1.9, high = wide * 0.6, across = 2.3 } = {}) {
  const g = new THREE.Group();
  const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true, ...o });
  const wood = flat(0xb9824c), dark = flat(0x232c44), edge = flat(0x8a5a30);
  const box = (w, h, d, m, x, y, z, to = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); to.add(b); return b; };
  const hx = across / 2;
  box(across, 0.09, 0.95, wood, 0, 1.0, 0);
  box(across + 0.02, 0.05, 0.05, edge, 0, 0.98, 0.48);
  const white = flat(0xe9eef8);
  for (const z of [-0.38, 0.38]) box(0.09, 0.96, 0.09, white, 0.1 - hx, 0.48, z);
  box(0.09, 0.07, 0.7, white, 0.1 - hx, 0.12, 0);
  box(0.52, 0.94, 0.84, white, hx - 0.29, 0.48, -0.01); // drawers on the right, room for his knees on the left
  for (const y of [0.24, 0.52, 0.8]) { box(0.46, 0.24, 0.02, flat(0xd5deee), hx - 0.29, y, 0.42); box(0.18, 0.04, 0.03, edge, hx - 0.29, y + 0.03, 0.44); }
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7), toneMapped: false });
  box(across - 0.1, 0.035, 0.03, lit, 0, 0.93, -0.46); // a strip of light under the desk
  box(0.5, 0.04, 0.3, dark, 0, 1.065, -0.3);
  box(0.1, 0.4, 0.08, dark, 0, 1.25, -0.32);
  box(wide + 0.1, high + 0.1, 0.07, dark, 0, 1.38 + high / 2, -0.23);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  screen.position.set(0, 1.38 + high / 2, -0.19);
  g.add(screen);
  const logo = document.createElement('canvas'); // the drop glows on the monitor's back
  logo.width = logo.height = 128;
  drop(logo.getContext('2d'), 64, 72, 40, '#8fd0ff', '#232c44');
  const lt = new THREE.CanvasTexture(logo);
  lt.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: lt, transparent: true, toneMapped: false }));
  badge.position.set(0, 1.38 + high * 0.5, -0.268);
  g.add(badge);
  // the keyboard: four rows of keys in rainbow
  box(0.98, 0.04, 0.34, dark, 0, 1.065, 0.22);
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.058, 0.03, 0.058), new THREE.MeshBasicMaterial({ toneMapped: false }), 48);
  const M = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < 48; i++) { const c = i % 12, r = Math.floor(i / 12); M.makeTranslation(-0.42 + c * 0.0765, 1.095, 0.105 + r * 0.076); keys.setMatrixAt(i, M); keys.setColorAt(i, col.setHSL((c / 12 + r * 0.05 + seed * 0.13) % 1, 0.75, 0.6)); }
  g.add(keys);
  box(0.1, 0.05, 0.15, flat(0xeef4ff), 0.68, 1.07, 0.26); // the mouse
  // a mug of cocoa, a rubber duck to explain bugs to, sticky notes on the monitor
  box(0.15, 0.18, 0.15, flat([0xe0283a, 0x2aa860, 0xffd25a, 0x7a4fd0][seed % 4]), -0.86, 1.135, 0.16);
  box(0.11, 0.02, 0.11, flat(0x5a3420), -0.86, 1.226, 0.16);
  const duck = flat(0xffd23a);
  box(0.17, 0.11, 0.2, duck, 0.92, 1.1, -0.06); box(0.12, 0.12, 0.12, duck, 0.92, 1.21, 0.02); box(0.06, 0.035, 0.06, flat(0xff8a2a), 0.92, 1.195, 0.1);
  for (const [i, c] of [0xffe27a, 0xff9ac8, 0x9affc8].entries()) box(0.15, 0.15, 0.012, flat(c), wide / 2 + 0.02 - (i % 2) * 0.03, 1.55 + i * 0.22, -0.185).rotation.z = (i - 1) * 0.12;
  bakeStatic(THREE, g, g); // forty boxes, a dozen draws
  g.matrixAutoUpdate = true;
  return { g, light: lit };
}
