// Life in the ten departments: who is there and what they are doing, the
// things that move (flasks, gears, planets, a beating heart), the lit boards
// and screens, and each hall's name in gold over its door.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DEPTS } from './lessons.js';
import { DEMOS } from './demos.js';
import { hallAt, hallPoint, LIB, DAIS_Z } from './campus.js';
import { loop } from './crowd.js';

const S = (x, z, act, o) => ({ x, z, act, ...o }); // z runs out of the door; facing: 0 = the door, PI = the board
const PI = Math.PI;
// the class of each hall, in its own axes; the first is the professor
const CLASS = [
  [S(0, -10.2, 'teach', { yaw: 0 }), S(3.6, -7.2, 'mix', { yaw: 0, kind: 'lab', book: 0 }), S(6, -7.2, 'mix', { yaw: 0, kind: 'lab' }), S(-3.6, -7.2, 'mix', { yaw: 0, kind: 'lab' }), S(-6, -7.2, 'look', { yaw: 0, kind: 'lab' }), S(-4.8, -4.2, 'mix', { yaw: PI, kind: 'lab' }), S(5, -4.2, 'chat', { yaw: PI, kind: 'casual' }), S(-6.4, -10.6, 'look', { yaw: PI, kind: 'lab' })],
  [S(0, -10.2, 'teach', { yaw: 0 }), ...[-6.3, -4.5, -0.9, 0.9, 4.5, 6.3].map((x, i) => S(x, -5.75, 'type', { yaw: 0, stool: 1, kind: i % 3 ? 'casual' : 'grad' })), ...[-6.3, 4.5, 6.3].map((x, i) => S(x, -9.55, 'type', { yaw: 0, stool: 1, kind: i ? 'grad' : 'casual' })), S(3, -3, 'chat', { yaw: -PI / 2 - 0.4, kind: 'casual' })],
  [S(-2.8, -10.4, 'teach', { yaw: 0.35 }), ...[[-5.4, -2.9], [-2.3, -2.9], [2.3, -2.9], [5.4, -2.9], [-5.4, -5.7], [2.3, -5.7], [5.4, -5.7]].map(([x, z], i) => S(x, z, i % 3 === 1 ? 'hand' : 'study', { yaw: PI, kind: i % 2 ? 'grad' : 'casual' }))],
  [S(2.6, -10.4, 'teach', { yaw: -0.3 }), S(-6.4, -5.3, 'look', { yaw: 0 }), S(6.4, -5.3, 'look', { yaw: 0, kind: 'casual' }), S(-5.6, -9.3, 'read', { yaw: PI }), S(5.4, -9.2, 'chat', { yaw: PI }), S(-3.4, -8.6, 'idle', { yaw: 0.8, kind: 'casual' }), S(4.6, -3, 'chat', { yaw: -2.2 })],
  [S(0, -8.3, 'teach', { yaw: 0, kind: 'lab' }), S(-4.3, -5.2, 'mix', { yaw: -PI / 2, kind: 'lab' }), S(4.3, -5.2, 'mix', { yaw: PI / 2, kind: 'lab' }), S(-2.3, -3.6, 'read', { yaw: PI - 0.6 }), S(2.3, -3.6, 'idle', { yaw: PI + 0.6 }), S(-5.8, -10.6, 'chat', { yaw: -PI / 2 }), S(6.6, -10, 'look', { yaw: PI / 2, kind: 'lab' })],
  [S(0, -10.2, 'teach', { yaw: 0 }), S(-4.8, -5, 'look', { yaw: -PI / 2, kind: 'casual' }), S(-4.8, -7.2, 'mix', { yaw: -PI / 2, kind: 'casual' }), S(4.8, -7.8, 'mix', { yaw: PI / 2, kind: 'casual' }), S(4.8, -4.6, 'mix', { yaw: PI / 2 }), S(-1.8, -3.6, 'idle', { yaw: PI - 0.5 }), S(2, -3.4, 'chat', { yaw: PI + 0.5, kind: 'casual' })],
  [S(0, -10.2, 'teach', { yaw: 0 }), S(-5.1, -4.8, 'type', { yaw: PI / 2 + PI, stool: 1 }), S(-5.1, -6.4, 'type', { yaw: -PI / 2, stool: 1, kind: 'casual' }), S(5.1, -6.4, 'type', { yaw: PI / 2, stool: 1 }), S(5.1, -8, 'type', { yaw: PI / 2, stool: 1, kind: 'casual' }), S(-2.6, -4.3, 'chat', { yaw: 2.3 }), S(2.7, -4.5, 'chat', { yaw: -2.2, kind: 'casual' }), S(0, -3.2, 'idle', { yaw: PI })],
  [S(0, -10.4, 'teach', { yaw: 0, y: 0.6 }), S(4.8, -8.9, 'idle', { yaw: -0.5, y: 0.3, kind: 'casual' }), S(-1.6, -3.4, 'read', { yaw: PI }), S(3.6, -3.4, 'chat', { yaw: PI + 0.3 }), ...[-3.6, -5.3, -7].map((z, i) => S(-5.9, z, i === 1 ? 'chat' : 'idle', { yaw: PI / 2, y: 0.2, kind: i & 1 ? 'grad' : 'casual' })), ...[-4.4, -6.1].map((z, i) => S(-7.3, z, 'idle', { yaw: PI / 2, y: 0.6, kind: i ? 'casual' : 'grad' }))],
  [S(0, -10.2, 'teach', { yaw: 0 }), S(4, -3.5, 'piano', { yaw: PI }), S(-6.4, -3.1, 'paint', { yaw: PI, kind: 'casual' }), S(-3.8, -3.1, 'paint', { yaw: PI }), S(-6.4, -6.7, 'paint', { yaw: PI, kind: 'casual' }), S(-3.8, -6.7, 'paint', { yaw: PI }), S(6.4, -5.2, 'clap', { yaw: -1.9 }), S(6.6, -7.2, 'idle', { yaw: -1.3, kind: 'casual' })],
  [S(0, -10.2, 'teach', { yaw: 0 }), S(-3, -7.6, 'dig', { yaw: PI * 0.92, y: 0.25, kind: 'casual' }), S(0.4, -5.2, 'dig', { yaw: PI, y: 0.25, kind: 'casual' }), S(3.2, -3.6, 'dig', { yaw: PI + 0.5, y: 0.25, kind: 'casual' }), S(-5.7, -5.6, 'read', { yaw: PI / 2 }), S(6, -6, 'look', { yaw: PI / 2 }), S(-1.6, -2, 'chat', { yaw: 0.4 })],
];
const PROF_COL = [0x1f7a72, 0x1f4a8a, 0x2f6a40, 0x2b2f6a, 0x8a2438, 0x8a4a1c, 0x7a5a14, 0xa82430, 0x5a3490, 0x7a4a24]; // doctors' robes, in the subject's colour

// what stands on each floor, so nobody walks through it: x, z, width, depth
const pair = (x, ...r) => [[-x, ...r], [x, ...r]];
export const FURNITURE = [
  [...pair(4.9, -5.8, 4.8, 1.6), ...pair(7.9, -9.2, 0.7, 4.4), ...pair(6.2, -11.8, 3, 1)],
  [...pair(5.4, -4.6, 3.6, 1.2), [0, -4.6, 3.6, 1.2], ...pair(5.4, -8.4, 3.6, 1.2), ...pair(7.9, -10.6, 0.8, 2.4)],
  [...[-4, -6.8].flatMap((z) => [...pair(5.4, z + 0.45, 2.2, 1.8), ...pair(2.3, z + 0.45, 2.2, 1.8)]), [-8, -9, 0.6, 4.5], [7.2, -9.5, 1, 2.7]],
  [[0, -5.4, 1, 1], ...pair(6.4, -4.2, 1.2, 1.8), ...pair(8, -9.4, 0.6, 4), ...pair(5.6, -10.8, 2.4, 1.2)],
  [...pair(5.8, -5.2, 1.6, 3), [0, -5.6, 1.4, 1.4], [-7.4, -10.4, 1, 1], [8, -10.2, 0.6, 3.4], [7.4, -2, 0.9, 0.9]],
  [...pair(6.6, -6, 2.4, 5), [0.5, -6, 4, 0.9], [0, -5.8, 1.6, 1.6], ...pair(4.4, -11.4, 1, 1)],
  [[0, -5.6, 4.2, 3.4], ...pair(6.4, -6.4, 1.3, 5), ...pair(5.6, -12, 2.8, 1)],
  [[0, -10.4, 6.4, 2.6], [4.8, -8.8, 1.6, 1.6], [-6.6, -5.6, 2.8, 5.4], [-1.6, -4.6, 2.2, 1], [3.6, -4.6, 2.2, 1], [8, -5.4, 0.6, 5.4], ...pair(5.6, -12, 3.4, 0.6)],
  [[4, -6.1, 2.9, 3], [4, -3.6, 1.2, 0.6], ...[-4.1, -7.7].flatMap((z) => [[-6.4, z, 1.4, 0.5], [-3.8, z, 1.4, 0.5]]), [-7.6, -11.4, 1, 1], [7.6, -10.2, 0.6, 2.2]],
  [[0, -5.6, 8.4, 5.2], ...pair(7.4, -6, 1.2, 4.6), ...pair(5.2, -11.4, 1, 1)],
];

export function buildHalls(THREE, scene, crowd) {
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g: c.getContext('2d'), t }; };
  const std = (h, o) => new THREE.MeshStandardMaterial({ color: h, roughness: 0.6, ...o }), lit = (h, k = 1.4) => new THREE.MeshBasicMaterial({ color: new THREE.Color(h).multiplyScalar(k), toneMapped: false });
  const glass = new THREE.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
  const bx = new THREE.BoxGeometry(1, 1, 1), sph = new THREE.SphereGeometry(1, 20, 14);
  const halls = DEPTS.map((d, k) => {
    const h = hallAt(k), grp = new THREE.Group(); grp.position.set(h.x, 0, h.z); grp.rotation.y = h.yaw; scene.add(grp);
    const box = (w, hh, dd, x, y, z, m, to = grp) => { const b = new THREE.Mesh(bx, m); b.scale.set(w, hh, dd); b.position.set(x, y, z); to.add(b); return b; };
    const ball = (r, x, y, z, m, to = grp) => { const b = new THREE.Mesh(sph, m); b.scale.setScalar(r); b.position.set(x, y, z); to.add(b); return b; };
    // the name over the door
    const nm = canvas(1024, 256), sign = () => { const g = nm.g; g.fillStyle = '#232c44'; g.fillRect(0, 0, 1024, 256); let px = 150; do g.font = `400 ${px}px "Lilita One", "Pixelify Sans", serif`; while (g.measureText(d.name.toUpperCase()).width > 940 && --px > 40); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd25a'; g.fillText(d.name.toUpperCase(), 512, 136); nm.t.needsUpdate = true; };
    sign(); document.fonts?.load('40px "Lilita One"').then(sign).catch(() => {});
    const name = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 1.36), new THREE.MeshBasicMaterial({ map: nm.t, toneMapped: false })); name.position.set(...(([x, z]) => [x, 8, z])(hallPoint(k, 0, 0.3))); name.rotation.y = h.yaw; scene.add(name); // (always there: the rest of the hall sleeps when it's far)
    // the big board runs the hall's experiment by itself
    const bd = canvas(768, 444), low = k === 7, board = new THREE.Mesh(new THREE.PlaneGeometry(low ? 5.7 : 6.4, low ? 3.3 : 3.7), new THREE.MeshBasicMaterial({ map: bd.t, toneMapped: false, color: 0xe4e4e4 }));
    board.position.set(0, low ? 4.25 : 3.95, -11.9); grp.add(board);
    const demo = DEMOS[d.id], draw = (t) => { bd.g.setTransform(1, 0, 0, 1, 0, 0); demo.draw(bd.g, 768, 444, t, demo.auto(t)); bd.t.needsUpdate = true; };
    draw(3 + k);
    // chandeliers
    for (const z of [-3.4, -8.4]) { box(1.5, 0.1, 1.5, 0, 5.6, z, std(0xd8a13a, { metalness: 0.4 })); box(0.05, 0.7, 0.05, 0, 6, z, std(0x3a2a1a)); for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(0.16, 0.24, 0.16, a, 5.78, z + b, lit(0xffd890)); }
    // the class
    const people = CLASS[k].map((o, i) => {
      const { x, z, yaw = 0, stool, ...rest } = o, [X, Z] = hallPoint(k, x, z);
      if (stool) { box(0.7, 0.1, 0.7, x, 0.36, z, std(parseInt(d.color.slice(1), 16))); box(0.12, 0.3, 0.12, x, 0.16, z, std(0x3a4260)); }
      return crowd.add({ ...rest, x: X, z: Z, yaw: yaw + h.yaw, hall: k, floor: o.y ? o.y : 0, accent: parseInt(d.color.slice(1), 16), ...(i === 0 ? { cloth: rest.kind === 'lab' ? 0xffffff : PROF_COL[k], fur: [0xffffff, 0xd8dce6, 0xf0d8b0][k % 3], prof: true } : {}) });
    });
    return { k, d, grp, box, ball, board, draw, people, prof: people[0], tick: () => {}, at: 0 };
  });
  const H = (k, f) => f(halls[k]);

  H(0, (h) => { // flasks: liquid that climbs the rainbow, bubbles, burners
    const liq = [], bub = [], fl = [];
    for (const [x, i] of [[4.4, 0], [5.6, 1], [-4.4, 2], [-5.6, 3]]) {
      const m = new THREE.MeshStandardMaterial({ roughness: 0.25, emissiveIntensity: 0.35 }), cone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.42, 14), m); cone.position.set(x, 1.36, -5.8); h.grp.add(cone); liq.push([m, i]);
      const g = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.4, 0.75, 14, 1, true), glass); g.position.set(x, 1.5, -5.8); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.35, 12, 1, true), glass); n.position.set(x, 2.02, -5.8); h.grp.add(g, n);
      h.box(0.16, 0.1, 0.16, x, 1.05, -5.8, std(0x262e42)); for (let q = 0; q < 4; q++) bub.push([h.ball(0.05, x, 1.5, -5.8, lit(0xffffff, 1.1)), x, i, q]);
    }
    for (const x of [6.4, -6.4]) { h.box(0.12, 0.35, 0.12, x, 1.18, -5.6, std(0x7c879a)); const f = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 8), lit(0x5ac8ff, 1.8)); f.position.set(x, 1.55, -5.6); h.grp.add(f); fl.push(f); }
    h.tick = (t) => { for (const [m, i] of liq) { m.color.setHSL(((t * 0.05 + i * 0.22) % 1), 0.85, 0.5); m.emissive.copy(m.color); } for (const [b, x, i, q] of bub) { const u = (t * 0.5 + q * 0.25 + i * 0.13) % 1; b.position.set(x + Math.sin(t * 3 + q * 2) * 0.08, 1.3 + u * 1.3, -5.8 + Math.cos(q * 2.3) * 0.08); b.scale.setScalar(0.02 + u * 0.03); } for (const f of fl) f.scale.set(1, 0.9 + Math.sin(t * 23) * 0.12, 1); };
  });
  H(1, (h) => { // ten monitors of Move, typed as you watch; servers blinking
    const src = ['module lofi::yeti {', '  public struct Yeti has key {', '    id: UID,', '    level: u64,', '  }', '  public fun train(y: &mut Yeti) {', '    y.level = y.level + 1;', '  }', '}'];
    const scr = [0, 1, 2].map(() => canvas(256, 176)), M = scr.map((s) => new THREE.MeshBasicMaterial({ map: s.t, toneMapped: false }));
    // the coders sit behind their desks facing the door, so their screens face the board
    [[-6.3, -4.6], [-4.5, -4.6], [-0.9, -4.6], [0.9, -4.6], [4.5, -4.6], [6.3, -4.6], [-6.3, -8.4], [-4.5, -8.4], [4.5, -8.4], [6.3, -8.4]].forEach(([x, z], i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), M[i % 3]); p.position.set(x, 1.75, z + 0.29); p.rotation.y = Math.PI; h.grp.add(p); const b = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), lit(0x4da2ff, 1.3)); b.rotation.z = Math.PI / 4; b.position.set(x, 1.75, z + 0.42); h.grp.add(b); });
    const leds = []; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (const z of [-11.2, -10]) { const l = h.box(0.04, 0.08, 0.3, s * 7.48, 0.6 + i * 0.4, z, lit([0x5affb0, 0x4da2ff, 0xffd25a][i % 3])); leds.push(l); }
    let n = -1; h.tick = (t) => { const q = Math.floor(t * 9); if (q === n) return; n = q; scr.forEach(({ g, t: tx }, i) => { let left = (q + i * 60) % 260; g.fillStyle = '#0d1a38'; g.fillRect(0, 0, 256, 176); g.font = '700 14px ui-monospace, Menlo, monospace'; src.forEach((l, r) => { const s = l.slice(0, Math.max(0, left)); left -= l.length; g.fillStyle = ['#ff8ac6', '#7fe8ff', '#c3d0ee', '#ffd98a'][r % 4]; g.fillText(s, 8, 22 + r * 18); }); tx.needsUpdate = true; }); leds.forEach((l, i) => { l.visible = Math.sin(q * 0.7 + i * 2.1) > -0.4; }); };
  });
  H(2, (h) => { // the five solids, turning over the class
    const s = [new THREE.TetrahedronGeometry(0.5), new THREE.BoxGeometry(0.66, 0.66, 0.66), new THREE.OctahedronGeometry(0.5), new THREE.DodecahedronGeometry(0.5), new THREE.IcosahedronGeometry(0.5)].map((g, i) => { const m = new THREE.Mesh(g, std([0xff7a6a, 0xffd25a, 0x5fd08a, 0x5ab0ff, 0xb48aff][i], { flatShading: true, emissive: [0xff7a6a, 0xffd25a, 0x5fd08a, 0x5ab0ff, 0xb48aff][i], emissiveIntensity: 0.18 })); m.position.set((i - 2) * 1.7, 4.1, -5.6); h.grp.add(m); return m; });
    h.tick = (t) => s.forEach((m, i) => { m.rotation.set(t * 0.4 + i, t * 0.6, 0); m.position.y = 4.1 + Math.sin(t + i) * 0.14; });
  });
  H(3, (h) => { // the orrery: eight planets at their true order of speed
    const P = [[0.9, 0.08, 0xb0a498, 0.24], [1.25, 0.12, 0xf0c878, 0.62], [1.65, 0.13, 0x4a9af0, 1], [2.05, 0.1, 0xe0623a, 1.88], [2.65, 0.34, 0xd8a878, 11.9], [3.25, 0.28, 0xecd08a, 29.5], [3.75, 0.19, 0x8fe0e0, 84], [4.15, 0.19, 0x4a6af0, 165]];
    h.ball(0.45, 0, 2.5, -5.4, lit(0xffc84a, 1.5)); const arm = std(0xd8a13a, { metalness: 0.5, roughness: 0.4 });
    const pl = P.map(([r, s, c, y], i) => { const g = new THREE.Group(); g.position.set(0, 2.5, -5.4); h.grp.add(g); h.box(r, 0.035, 0.035, r / 2, -0.5 + i * 0.06, 0, arm, g); h.box(0.035, 0.5 - i * 0.06, 0.035, r, -0.25 + i * 0.03, 0, arm, g); h.ball(s, r, 0, 0, std(c, { emissive: c, emissiveIntensity: 0.15 }), g); if (i === 5) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.56, 24), std(0xf0dca8, { side: THREE.DoubleSide })); ring.rotation.x = 1.2; ring.position.x = r; g.add(ring); } if (i === 2) h.ball(0.045, r + 0.22, 0.05, 0, std(0xe8e8e8), g); return [g, y, i]; });
    h.tick = (t) => pl.forEach(([g, y, i]) => { g.rotation.y = i * 1.9 + (t * 1.3) / y ** 0.62; }); // (slowed towards each other so Neptune is seen to move at all)
  });
  H(4, (h) => { // a heart as big as a yeti, beating 72 times a minute, and a trace on each bed's monitor
    const g = new THREE.Group(); g.position.set(0, 2.1, -5.6); h.grp.add(g); const red = std(0xe03a52, { flatShading: true, roughness: 0.4 }), dark = std(0xa82440, { roughness: 0.5 }), blue = std(0x4a7ae0, { roughness: 0.5 });
    const v = 0.16; for (let x = -5; x <= 5; x++) for (let y = -6; y <= 5; y++) for (let z = -4; z <= 4; z++) { const X = x / 4.3, Y = y / 4.6 + 0.1, Z = z / 4.2, a = X * X + Y * Y + Z * Z * 0.9 - 1; if (a * a * a - X * X * Y * Y * Y * 1.1 >= 0 && a > 0) continue; const e = Math.max(Math.abs(X), Math.abs(Z)); if (e < 0.45 && Math.abs(Y) < 0.55 && a < -0.6) continue; h.box(v, v, v, x * v, y * v, z * v, (x + y + z) % 4 === 0 ? dark : red, g); }
    h.box(0.3, 0.7, 0.3, -0.25, 1.05, 0, red, g); h.box(0.7, 0.28, 0.28, 0.05, 1.3, 0, red, g); h.box(0.26, 0.6, 0.26, 0.4, 0.95, 0.1, blue, g);
    merge(THREE, g);
    const mon = canvas(256, 128), mm = new THREE.MeshBasicMaterial({ map: mon.t, toneMapped: false });
    for (const s of [-1, 1]) { h.box(0.1, 1.6, 0.1, s * 7.3, 0.8, -6.6, std(0x7c879a)); h.box(0.12, 0.9, 1.5, s * 7.4, 2, -6.4, std(0x262e42)); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.76), mm); p.position.set(s * 7.32, 2, -6.4); p.rotation.y = -s * PI / 2; h.grp.add(p); const pt = crowd.add({ kind: 'casual', act: 'idle', scale: 0.8, hall: 4, fur: s < 0 ? 0xffb4d2 : 0xb6ecff, cloth: 0xf4f4f4, accent: 0xf4f4f4 }); const [X, Z] = hallPoint(4, s * 5.8, -4.6); Object.assign(pt, { x: X, z: Z, y: 1.18, yaw: hallAt(4).yaw, lie: true, floor: 0.92 }); h.people.push(pt); }
    let n = -1; h.tick = (t) => { const p = (t * 1.2) % 1, k = 1 + 0.1 * Math.exp(-(((p - 0.15) / 0.07) ** 2)) + 0.06 * Math.exp(-(((p - 0.4) / 0.08) ** 2)); g.scale.setScalar(k); g.rotation.y = Math.sin(t * 0.4) * 0.45; const q = Math.floor(t * 20); if (q !== n) { n = q; DEMOS.medicine.draw(mon.g, 256, 128, t, { r: 72 }); mon.t.needsUpdate = true; } };
  });
  H(5, (h) => { // a wall of gears that really mesh, and a robot arm at work
    const gear = (N, x, y, c, ph) => { const r = N * 0.052, s = new THREE.Shape(); for (let i = 0; i < N * 4; i++) { const a = ((i + 0.5) / (N * 4)) * PI * 2, q = i % 4 < 2 ? r + 0.055 : r - 0.06; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.3, 0, PI * 2, true); s.holes.push(hole); for (let i = 0; i < 5; i++) { const p = new THREE.Path(), a = (i / 5) * PI * 2; p.absarc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.17, 0, PI * 2, true); s.holes.push(p); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 8 }), std(c, { metalness: 0.35, roughness: 0.45 })); m.position.set(x, y, -5.9); h.grp.add(m); return [m, N, ph]; };
    const y0 = 2.1, g = [gear(12, -1.05, y0, 0xf0803a, 0)]; let x = -1.05; for (const [N, c] of [[20, 0xffd25a], [10, 0x5ab0ff]]) { const prev = g[g.length - 1][1]; x += (prev + N) * 0.052; g.push(gear(N, x, y0, c, 0)); }
    h.box(0.2, 1.7, 0.2, -1.05, 1.2, -6.1, std(0x3a4260)); h.box(0.2, 1.7, 0.2, 0.61, 1.2, -6.1, std(0x3a4260)); h.box(0.2, 1.7, 0.2, 2.17, 1.2, -6.1, std(0x3a4260)); h.box(3.9, 0.12, 0.5, 0.55, 0.45, -6.1, std(0x3a4260));
    const base = new THREE.Group(); base.position.set(6.6, 1, -6.2); h.grp.add(base); const or = std(0xf0a03a), dk = std(0x262e42); h.box(0.6, 0.25, 0.6, 0, 0.12, 0, dk, base); const a1 = new THREE.Group(); a1.position.y = 0.25; base.add(a1); h.box(0.22, 0.95, 0.22, 0, 0.47, 0, or, a1); const a2 = new THREE.Group(); a2.position.y = 0.95; a1.add(a2); h.box(0.18, 0.8, 0.18, 0, 0.4, 0, or, a2); h.box(0.34, 0.1, 0.12, 0, 0.82, 0, dk, a2); for (const s of [-1, 1]) h.box(0.06, 0.22, 0.12, s * 0.14, 0.95, 0, dk, a2);
    h.tick = (t) => { let sp = 1; g.forEach(([m, N], i) => { if (i) sp *= -g[i - 1][1] / N; m.rotation.z = t * 0.7 * sp + (i ? PI + PI / N : 0) * (i & 1); }); base.rotation.y = Math.sin(t * 0.7) * 1.3; a1.rotation.x = 0.35 + Math.sin(t * 1.4) * 0.25; a2.rotation.x = 1.2 + Math.cos(t * 1.4) * 0.35; };
  });
  H(6, (h) => { // screens of candles and an order book that breathes
    const s = canvas(256, 176), m = new THREE.MeshBasicMaterial({ map: s.t, toneMapped: false }), s2 = canvas(256, 176), m2 = new THREE.MeshBasicMaterial({ map: s2.t, toneMapped: false });
    for (const sx of [-1, 1]) [-4.8, -6.4, -8].forEach((z, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.82), i & 1 ? m2 : m); p.position.set(sx * 6.63, 1.75, z); p.rotation.y = -sx * PI / 2; h.grp.add(p); });
    let n = -1; h.tick = (t) => { const q = Math.floor(t * 3); if (q === n) return; n = q; const f = (i) => 88 + Math.sin(i * 0.31) * 34 + Math.sin(i * 1.7) * 13; let g = s.g; g.fillStyle = '#0c1626'; g.fillRect(0, 0, 256, 176); for (let i = 0; i < 20; i++) { const a = f(q + i), b = f(q + i + 1), up = b < a; g.fillStyle = up ? '#5affb0' : '#ff6a7a'; g.fillRect(8 + i * 12, Math.min(a, b), 8, Math.max(3, Math.abs(a - b))); g.fillRect(11 + i * 12, Math.min(a, b) - 8, 2, Math.abs(a - b) + 16); } s.t.needsUpdate = true;
      g = s2.g; g.fillStyle = '#0c1626'; g.fillRect(0, 0, 256, 176); for (let i = 0; i < 7; i++) { const w = 40 + 90 * Math.abs(Math.sin(q * 0.4 + i * 1.3)), w2 = 40 + 90 * Math.abs(Math.cos(q * 0.33 + i * 1.7)); g.fillStyle = '#ff6a7a55'; g.fillRect(256 - w, 6 + i * 11, w, 9); g.fillStyle = '#5affb055'; g.fillRect(256 - w2, 94 + i * 11, w2, 9); g.font = '700 10px ui-monospace, monospace'; g.fillStyle = '#ff9aa6'; g.fillText((3.57 - i * 0.01).toFixed(2), 8, 14 + i * 11); g.fillStyle = '#8affc8'; g.fillText((3.49 - i * 0.01).toFixed(2), 8, 102 + i * 11); } s2.t.needsUpdate = true; };
  });
  H(7, (h) => { // the scales of justice on the judge's bench, still undecided
    const gold = std(0xeab23a, { metalness: 0.5, roughness: 0.35 }); h.box(0.6, 0.1, 0.4, 2.3, 1.95, -9.4, gold); h.box(0.08, 1.3, 0.08, 2.3, 2.6, -9.4, gold); const b = new THREE.Group(); b.position.set(2.3, 3.2, -9.4); h.grp.add(b); h.box(1.5, 0.07, 0.07, 0, 0, 0, gold, b);
    const pans = [-1, 1].map((s) => { const p = new THREE.Group(); h.grp.add(p); for (const q of [-0.16, 0.16]) h.box(0.025, 0.5, 0.025, q, -0.25, 0, gold, p); h.box(0.5, 0.06, 0.4, 0, -0.52, 0, gold, p); return [p, s]; });
    h.tick = (t) => { const a = Math.sin(t * 0.8) * 0.2; b.rotation.z = a; for (const [p, s] of pans) p.position.set(2.3 + Math.cos(a) * 0.72 * s, 3.2 + Math.sin(a) * 0.72 * s, -9.4); };
  });
  H(8, (h) => { // four canvases, painted stroke by stroke; notes rising from the piano
    const art = [0, 1, 2, 3].map((i) => { const c = canvas(120, 104); c.g.fillStyle = '#fdfaf2'; c.g.fillRect(0, 0, 120, 104); const [x, z] = [[-6.4, -4.2], [-3.8, -4.2], [-6.4, -7.8], [-3.8, -7.8]][i]; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), new THREE.MeshBasicMaterial({ map: c.t, toneMapped: false, color: 0xe8e8e8 })); p.position.set(x, 1.65, z + 0.12); h.grp.add(p); return c; });
    const pic = [(x, y) => (Math.hypot(x - 80, y - 30) < 14 ? '#ffce4a' : y < 58 + Math.sin(x * 0.09) * 9 ? '#ffb08a' : y < 74 ? '#7a6ac8' : '#4a8ae0'), (x, y) => (Math.hypot(x - 60, y - 48) < 28 ? (Math.hypot(Math.abs(x - 60) - 9, y - 44) < 4 ? '#1b2336' : Math.hypot(x - 60, y - 52) < 19 ? '#86c0e6' : '#f4f6fa') : y > 76 ? '#e0525a' : '#ffd25a'), (x, y) => (y > 82 ? '#5fae52' : Math.abs(x - 60) < 26 - Math.max(0, 40 - y) && y > 18 ? (y < 40 ? '#8fa6b8' : (x >> 3) & 1 ? '#e6c990' : '#d8b678') : '#9ccaf0'), (x, y) => `hsl(${(Math.atan2(y - 52, x - 60) * 57 + Math.hypot(x - 60, y - 52) * 4 + 720) % 360} 80% 62%)`];
    const note = [0, 1, 2, 3, 4].map((i) => { const g = new THREE.Group(), m = lit([0xffd25a, 0xff8ac6, 0x7fe8ff, 0xb48aff, 0x8affa0][i], 1.2); h.box(0.16, 0.12, 0.05, 0, 0, 0, m, g); h.box(0.04, 0.36, 0.04, 0.07, 0.18, 0, m, g); h.box(0.13, 0.05, 0.04, 0.13, 0.34, 0, m, g); h.grp.add(g); return g; });
    const dab = (c, i, q) => { const x = (q % 30) * 4, y = Math.floor(q / 30) * 4; c.g.fillStyle = pic[i](x + 2, y + 2); c.g.fillRect(x, y, 4, 4); }; // each easel fills from the top; a finished one is shown a while, then a new sheet
    const at = art.map((c, i) => { const n0 = 420 + ((i * 230) % 360); for (let q = 0; q < n0; q++) dab(c, i, q); c.t.needsUpdate = true; return n0; });
    let n = 0; h.tick = (t) => { if ((n = (n + 1) % 3) === 0) art.forEach((c, i) => { const q = at[i]++; if (q < 780) dab(c, i, q); else if (q > 1100) { at[i] = 0; c.g.fillStyle = '#fdfaf2'; c.g.fillRect(0, 0, c.c.width, c.c.height); } else return; c.t.needsUpdate = true; }); note.forEach((g, i) => { const u = (t * 0.22 + i / 5) % 1; g.position.set(4 + Math.sin(u * 7 + i) * 0.7, 1.6 + u * 3.2, -5.9); g.rotation.z = Math.sin(t * 2 + i) * 0.2; g.scale.setScalar(Math.sin(u * PI) * 1.5); }); };
  });
  H(9, (h) => { // brushes throwing up a little dust; a find that glints
    const dust = [...Array(12)].map((_, i) => h.box(0.06, 0.06, 0.06, 0, 0, 0, std(0xd8b27a))); const glint = h.box(0.12, 0.12, 0.12, 1.9, 0.62, -4.5, lit(0xffe27a, 2)); glint.rotation.set(0.6, 0.6, 0);
    h.tick = (t) => { dust.forEach((d, i) => { const u = (t * 0.9 + i / 12) % 1, [x, z] = [[-3, -8.3], [0.4, -5.9], [2.9, -4.3]][i % 3]; d.position.set(x + Math.sin(i * 4.1) * u * 0.7, 0.35 + Math.sin(u * PI) * 0.45, z + Math.cos(i * 2.7) * u * 0.6); }); glint.scale.setScalar(0.06 + 0.1 * Math.max(0, Math.sin(t * 2.4))); };
  });

  // ------------------------------------------------ out of doors: the walks, the lawns, the library, the ceremony
  const W = [[-3, 50], [-3, 21], [-14.5, 16], [-14.5, -8], [-3, -13], [-3, -44], [3, -44], [3, -13], [14.5, -8], [14.5, 16], [3, 21], [3, 50]], long = loop(W);
  const west = loop([[-23.4, 47], [-23.4, -43.5], [-21.9, -43.5], [-21.9, 47]]), east = loop([[23.4, -43.5], [23.4, 47], [21.9, 47], [21.9, -43.5]]), cross = loop([[-20, 48.6], [20, 48.6], [20, 46.2], [-20, 46.2]]);
  let i = 0; const gowned = [1, 0, 1, 1, 0]; // three in five in their gowns
  for (const [path, n] of [[long, 12], [west, 8], [east, 8], [cross, 4]]) for (let q = 0; q < n; q++, i++) { const pair = q % 4 === 1; crowd.add({ kind: gowned[i % 5] ? 'grad' : 'casual', act: 'walk', path, s: ((q - (pair ? 1 : 0)) / n) * path.total + (pair ? 0.4 : 0), v: 1.25 + ((q - (pair ? 1 : 0)) % 3) * 0.12, lane: pair ? 0.85 : -0.35, accent: parseInt(DEPTS[i % 10].color.slice(1), 16), out: true, book: q % 7 === 5 }); }
  const put = (o) => crowd.add({ out: true, accent: parseInt(DEPTS[(i++) % 10].color.slice(1), 16), ...o });
  // in twos and threes on the lawns
  for (const [x, z, n, r] of [[-10, 32, 3, 1.3], [11, 29, 2, 0.9], [-12, -22, 2, 0.9], [11.5, -26, 3, 1.3], [9, 14.6, 2, 0.9]]) for (let q = 0; q < n; q++) { const a = (q / n) * PI * 2 + x; put({ x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, yaw: a + PI, act: q % 3 === 1 ? 'idle' : 'chat', kind: (i + q) % 2 ? 'grad' : 'casual' }); }
  for (const [x, z, s] of [[-4.6, 35, 1], [4.6, 34, -1], [4.6, 26.1, -1], [-4.6, -18, 1], [4.6, -28, -1]]) put({ x: x + s * 0.12, z, yaw: s * PI / 2, act: 'study', book: true, kind: i % 2 ? 'casual' : 'grad', y: 0.06 });
  for (const [x, z, k] of [[-6.5, 19.5, 'casual'], [7.4, 41, 'grad'], [-13, 41, 'grad']]) put({ x, z, yaw: x, act: 'read', kind: k });
  // the porters at the gate
  const porter = put({ x: -2.9, z: 50.6, yaw: PI * 0.8, act: 'wave', cloth: 0x2b3a78, accent: 0xffd25a, fur: 0xffffff }); put({ x: 3, z: 50.4, yaw: -PI * 0.8, act: 'wave', kind: 'casual' });
  // in the library
  const [lx, lz] = LIB, inLib = (o) => crowd.add({ lib: true, accent: 0xb8323c, ...o, x: lx + o.x, z: lz + o.z });
  const librarian = inLib({ x: 0, z: 0.3, yaw: 0, act: 'teach', cloth: 0x5a2f6a, fur: 0xd8dce6, prof: true });
  for (const [x, z, yaw, act] of [[-6.2, 0.4, PI / 2, 'read'], [-3.8, -0.6, -PI / 2, 'read'], [6.2, -0.4, -PI / 2, 'read'], [0.7, -6.6, 0, 'read'], [-0.6, -4.2, PI, 'chat'], [5.6, 6.2, 0.75, 'look']]) inLib({ x, z, yaw, act, kind: (x * 10) % 3 ? 'grad' : 'casual' });
  // the ceremony: the chancellor and two doctors on the dais, rows of graduates before them
  const chancellor = put({ x: 0, z: DAIS_Z - 0.9, y: 0.62, floor: 0.6, yaw: 0, act: 'teach', cloth: 0xc02434, accent: 0xffd25a, fur: 0xffffff, prof: true });
  for (const [x, c] of [[-4.2, 0xa82430], [2.6, 0x7a1f5a], [4.3, 0xa82430]]) put({ x, z: DAIS_Z - 1.4, y: 0.62, floor: 0.6, yaw: 0, act: 'clap', cloth: c, prof: true });
  const grads = []; for (let r = 0; r < 3; r++) for (const s of [-1, 1]) for (let q = 0; q < 4; q++) grads.push(put({ x: s * (2.6 + q * 1.9), z: DAIS_Z + 5.4 + r * 1.9, yaw: PI, act: (q + r) % 3 ? 'idle' : 'clap' }));

  return { halls, librarian, chancellor, porter, grads };
}

// the boxes under a group, as one mesh a material
function merge(THREE, g) {
  const by = new Map(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert();
  for (const m of [...g.children]) { if (!by.has(m.material)) by.set(m.material, []); const q = m.geometry.clone(); q.applyMatrix4(inv.clone().multiply(m.matrixWorld)); by.get(m.material).push(q); g.remove(m); }
  for (const [mat, l] of by) g.add(new THREE.Mesh(mergeGeometries(l), mat));
}
