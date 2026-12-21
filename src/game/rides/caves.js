// The ride caves' fronts (the rock itself is in habitat.glb, tools/habitat.mjs):
// over each mouth a lit marquee with the ride's name, a big voxel icon of
// the ride on the rock above it (a fish over Walrus Fishing, a racer in a
// kart over Yeti Kart...), lanterns and queue ropes in the ride's colours, a top-three
// board, string lights down the tunnel, and a swirling portal at its end.
// While Lofi is in a tunnel the camera is kept in it too, so the rock never
// gets between them.
import { RIDES, ICON_PAL, rideById } from './registry.js';
import { bakeStatic, freeze } from '../fun/util.js';
import { fishMesh } from './walrus/art.js';
import { FISH } from './walrus/fishing.js';
import { dressFigure, lookOf } from '../fun/look.js';

const FONT = '"Lilita One", "Arial Rounded MT Bold", system-ui, sans-serif';
const BODY = 'Nunito, system-ui, sans-serif';

function canvasTex(THREE, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { c, g: c.getContext('2d'), tex };
}

function bulb(g, x, y, r = 10) {
  const gl = g.createRadialGradient(x, y, 0, x, y, r);
  gl.addColorStop(0, '#fffbe0');
  gl.addColorStop(0.45, '#ffd25a');
  gl.addColorStop(1, 'rgba(255,210,90,0)');
  g.fillStyle = gl;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
const rounded = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// the marquee over a cave: the ride's name in fat cartoon letters, bulbs all round
export function drawMarquee(g, w, h, ride) {
  g.clearRect(0, 0, w, h);
  rounded(g, 8, 8, w - 16, h - 16, 34);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, ride.color);
  gr.addColorStop(1, '#141c33');
  g.fillStyle = gr;
  g.fill();
  g.lineWidth = 14;
  g.strokeStyle = '#1b2336';
  g.stroke();
  rounded(g, 24, 24, w - 48, h - 48, 24);
  g.lineWidth = 4;
  g.strokeStyle = ride.accent;
  g.stroke();
  for (let x = 44; x < w - 30; x += 46) { bulb(g, x, 24); bulb(g, x, h - 24); }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = 140;
  g.font = `${size}px ${FONT}`;
  while (g.measureText(ride.name).width > w - 120 && size > 60) g.font = `${(size -= 4)}px ${FONT}`;
  g.save();
  g.translate(w / 2, h * 0.43);
  g.rotate(-0.025);
  g.lineJoin = 'round';
  g.lineWidth = 18;
  g.strokeStyle = '#1b2336';
  g.fillStyle = '#1b2336';
  g.fillText(ride.name, 6, 8);
  g.strokeText(ride.name, 0, 0);
  const tg = g.createLinearGradient(0, -size / 2, 0, size / 2);
  tg.addColorStop(0, '#ffffff');
  tg.addColorStop(0.55, '#ffffff');
  tg.addColorStop(0.56, ride.accent);
  tg.addColorStop(1, ride.accent);
  g.fillStyle = tg;
  g.fillText(ride.name, 0, 0);
  g.restore();
  g.font = `800 30px ${BODY}`;
  g.fillStyle = '#ffffff';
  g.fillText(ride.tagline, w / 2, h * 0.79);
}

// the board beside a cave: the ride's top three on Sui, or the day it opens
function drawBoard(g, w, h, ride, top) {
  g.fillStyle = '#0d1630';
  g.fillRect(0, 0, w, h);
  g.fillStyle = ride.color;
  g.fillRect(0, 0, w, 38);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = `24px ${FONT}`;
  g.fillText(ride.open ? 'TOP 3 ON SUI' : 'OPENING SOON', w / 2, 28);
  g.font = `700 20px ${BODY}`;
  if (!ride.open) {
    g.fillStyle = '#cfe3ff';
    g.fillText('Being built for the', w / 2, 86);
    g.fillText('Cave Rides', w / 2, 112);
    g.fillStyle = ride.accent;
    g.fillText('Press G for the Ride Pass', w / 2, 160);
    return;
  }
  if (!top || !top.length) { g.fillStyle = '#cfe3ff'; g.fillText('No scores yet. Be first!', w / 2, 100); return; }
  g.textAlign = 'left';
  top.slice(0, 3).forEach((e, k) => {
    g.fillStyle = ['#ffd25a', '#dfe6f0', '#e8a86a'][k];
    g.fillText(`${k + 1}. ${e.player.slice(0, 6)}…${e.player.slice(-4)}`, 16, 80 + k * 38);
    g.textAlign = 'right';
    g.fillText(String(e.score), w - 16, 80 + k * 38);
    g.textAlign = 'left';
  });
}

export function createCaves(ctx, fun, pass) {
  const { THREE, scene, world, player, camera } = ctx;
  const caves = (world.caves || []).map((c) => ({ ...c, ride: rideById(c.id) })).filter((c) => c.ride);
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, ...o });
  const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const dark = flat(0x1b2336), gold = flat(0xffc83a, { metalness: 0.4, roughness: 0.4 });
  // local (across, up, out of the hill) to world, for a cave
  const toWorld = (c, xl, zl) => { const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); return [c.pos[0] + xl * cs + zl * sn, c.pos[1] - xl * sn + zl * cs]; };
  const toLocal = (c, x, z) => { const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), dx = x - c.pos[0], dz = z - c.pos[1]; return [dx * cs - dz * sn, dx * sn + dz * cs]; };
  const marquees = [];
  const bulbs = [], bulbCols = [];
  const portalMats = [];
  const icons = [];
  const walrusTops = [], surferTops = [], nftTops = [], kartTops = [];
  const root = new THREE.Group();
  scene.add(root);

  const portalShader = (color) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT; uniform vec3 uC;
      void main() {
        vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
        float s = sin(a * 4.0 + r * 9.0 - uT * 2.6) * 0.5 + 0.5;
        float core = 1.0 - smoothstep(0.0, 0.55, r);
        vec3 col = mix(uC * 0.6, mix(uC, vec3(1.0), 0.55), s) + core * 0.9;
        float alpha = (1.0 - smoothstep(0.88, 1.0, r)) * (0.75 + 0.25 * s);
        gl_FragColor = vec4(col, alpha);
      }`,
  });

  for (const c of caves) {
    const { ride } = c, { half, depth } = c.tunnel;
    const grp = new THREE.Group();
    grp.position.set(c.pos[0], 0, c.pos[1]);
    grp.rotation.y = c.yaw;
    root.add(grp);

    // the marquee, on a dark board, over the arch
    const mq = canvasTex(THREE, 1024, 288);
    drawMarquee(mq.g, 1024, 288, ride);
    marquees.push({ mq, ride });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.86), new THREE.MeshBasicMaterial({ map: mq.tex, transparent: true, toneMapped: false }));
    sign.position.set(0, 5.3, 1.22);
    grp.add(sign);
    for (const s of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), dark);
      strut.position.set(s * 2.9, 5.3, 1.05);
      grp.add(strut);
    }

    const M = new THREE.Matrix4(), col = new THREE.Color();
    // over Walrus Fishing, the Walrus himself sits on the rock with his rod out and a fish on the line
    if (ride.id === 'walrus-fishing') {
      const top = new THREE.Group();
      top.userData.dynamic = true;
      top.position.set(-0.4, 8.15, -1.1);
      grp.add(top);
      ctx.loadGLB('walrus.glb').then((g) => {
        const w = g.scene.clone(true);
        w.scale.setScalar(1.55);
        w.rotation.y = 0.25;
        top.add(w);
      }).catch(() => {});
      const rod = new THREE.Group();
      rod.position.set(0.5, 0.95, 0.95); // in his paws
      rod.rotation.set(0.95, 0, -0.32);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 4.6, 6), flat(0x5a3a1e));
      pole.position.y = 2.3;
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), flat(0xd8283a));
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0.12, 0.6, 0);
      rod.add(pole, reel);
      top.add(rod);
      const koi = fishMesh(THREE, FISH.find((f) => f.id === 'koi'), 1.7);
      const fish = new THREE.Group();
      koi.rotation.z = -Math.PI / 2; // hanging by its mouth, head up
      koi.position.y = -0.85;
      fish.add(koi);
      top.add(fish);
      const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xeaf6ff }));
      line.frustumCulled = false;
      top.add(line);
      walrusTops.push({ top, rod, fish, koi, lineGeo, tip: new THREE.Vector3(0, 4.6, 0) });
    } else if (ride.id === 'sui-surfers') {
      // over SUI Surfers, a Mystic Yeti boardslides a rail on a Sui-blue LOFI board: #3565, as the
      // art draws it, black fur full of glitchy pixels, the MF Doom mask and iced-out grillz
      const top = new THREE.Group();
      top.userData.dynamic = true;
      top.position.set(0, 7.85, 0.35);
      grp.add(top);
      const steel = flat(0xc8d0e0, { metalness: 0.7, roughness: 0.3 });
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 0.14), steel);
      railBar.position.y = 0.15;
      top.add(railBar);
      for (const x of [-1.8, 1.8]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.14), steel);
        post.position.set(x, -0.2, 0);
        top.add(post);
      }
      const board = new THREE.Group(); // the board and Lofi: they rock as one
      board.position.y = 0.3;
      top.add(board);
      const deckM = flat(0x2f8fe8, { roughness: 0.4 });
      for (const [x, y, sx, rz] of [[0, 0.08, 1.9, 0], [-1.12, 0.16, 0.45, -0.45], [1.12, 0.16, 0.45, 0.45]]) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.1, 0.72), deckM);
        d.position.set(x, y, 0);
        d.rotation.z = rz;
        board.add(d);
      }
      const under = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.03, 0.76), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7fe8ff).multiplyScalar(2.4), toneMapped: false }));
      under.position.y = 0.02;
      board.add(under);
      // LOFI along the deck, in white, as on the board in the art
      {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 128;
        const g = c.getContext('2d');
        g.font = '900 104px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
        g.fillText('LOFI', 256, 68);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const word = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
        word.rotation.x = -Math.PI / 2;
        word.position.y = 0.137;
        board.add(word);
      }
      ctx.loadGLB('lofi.glb').then((g) => {
        const l = g.scene.clone(true);
        dressFigure(THREE, l, { ...lookOf({ name: 'Mystic Yeti #3565', traits: { Fur: 'RGB', 'Head Gear': 'MF Doom Mask', Eyes: 'Normal', Mouth: 'Pink Grillz' } }), face: 'Sage' }, 'surfer');
        l.scale.setScalar(1.25);
        l.position.y = 0.13;
        l.rotation.y = 0.35; // sideways on the board, turned a little toward the path
        board.add(l);
      }).catch(() => {});
      const sparks = new THREE.Group(); // grind sparks where the board meets the rail
      for (let k = 0; k < 6; k++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: new THREE.Color(k % 2 ? 0xffd25a : 0x7fe8ff).multiplyScalar(2.6), toneMapped: false }));
        sparks.add(sp);
      }
      top.add(sparks);
      surferTops.push({ top, board, sparks });
    } else if (ride.id === 'yeti-kart') {
      // over Yeti Kart, a real kart. No Mystic Yeti races, so the closest is #2086, dressed like a driver already
      // (the 80s snow suit for overalls, Lofi snow goggles, headphones for a headset), at the wheel of the ride's red
      // kart (src/game/rides/yeti-kart/ride.js) with more to it: bumpers, side pods, a roll hoop, the number 1, a
      // wing, boost flames; revving on a chequered podium under a waving flag
      const top = new THREE.Group();
      top.userData.dynamic = true;
      top.position.set(0, 7.85, 0.35);
      grp.add(top);
      const lit = (c, k = 1.8, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, ...o });
      const checker = (n) => {
        const ct = canvasTex(THREE, 8 * n, 8 * n);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { ct.g.fillStyle = (i + j) % 2 ? '#1b2336' : '#ffffff'; ct.g.fillRect(i * 8, j * 8, 8, 8); }
        ct.tex.magFilter = THREE.NearestFilter;
        return ct.tex;
      };
      const padSide = flat(0x2a3344);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 3.9), [padSide, padSide, new THREE.MeshStandardMaterial({ map: checker(8), roughness: 0.7 }), padSide, padSide, padSide]);
      pad.position.y = -0.11;
      top.add(pad);

      const kart = new THREE.Group();
      kart.position.y = 0.02;
      kart.rotation.y = -0.62; // nose out toward the path
      kart.scale.setScalar(1.55);
      top.add(kart);
      const RED = 0xe0283a, RED2 = 0xb81e2e, INK = 0x1b2336, STEEL = flat(0x9aa4b8, { metalness: 0.5, roughness: 0.3 });
      const kbox = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? flat(m, { roughness: 0.5 }) : m); b.position.set(x, y, z); kart.add(b); return b; };
      kbox(1.25, 0.1, 2.5, INK, 0, 0.3, 0.1); // floor pan
      kbox(1.0, 0.38, 1.9, RED, 0, 0.55, 0.05); // tub
      kbox(0.22, 0.39, 1.92, 0xffffff, 0, 0.555, 0.05); // racing stripe
      kbox(0.8, 0.26, 0.7, RED, 0, 0.48, 1.25); // nose
      kbox(0.6, 0.18, 0.25, 0xffffff, 0, 0.46, 1.66); // nose tip
      for (const sd of [-1, 1]) {
        kbox(0.28, 0.3, 1.0, RED2, sd * 0.62, 0.5, -0.1); // side pod
        kbox(0.29, 0.12, 0.05, 0x2ad0c0, sd * 0.62, 0.55, 0.41); // its air intake, in the suit's teal
      }
      kbox(1.5, 0.1, 0.12, STEEL, 0, 0.33, 1.86); // bumpers
      kbox(1.4, 0.1, 0.12, STEEL, 0, 0.33, -1.25);
      kbox(0.7, 0.55, 0.16, INK, 0, 0.92, -0.62); // seat back
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 12, Math.PI), STEEL); // roll hoop over his shoulders
      hoop.position.set(0, 0.95, -0.74);
      kart.add(hoop);
      for (const sd of [-1, 1]) kbox(0.06, 0.42, 0.06, INK, sd * 0.45, 0.98, -1.12); // wing struts
      kbox(1.6, 0.08, 0.42, RED, 0, 1.22, -1.16); // wing
      for (const sd of [-1, 1]) kbox(0.05, 0.3, 0.5, 0xffffff, sd * 0.8, 1.2, -1.16);
      for (const x of [-0.2, 0.2]) kbox(0.2, 0.1, 0.03, lit(0xfff4c0, 2), x, 0.46, 1.79); // headlights
      // the number 1, on the nose and both pods
      const num = canvasTex(THREE, 128, 128);
      num.g.fillStyle = '#ffffff'; num.g.beginPath(); num.g.arc(64, 64, 60, 0, Math.PI * 2); num.g.fill();
      num.g.fillStyle = '#1b2336'; num.g.font = `900 96px ${FONT}`; num.g.textAlign = 'center'; num.g.textBaseline = 'middle'; num.g.fillText('1', 64, 70);
      const numM = new THREE.MeshBasicMaterial({ map: num.tex, transparent: true });
      const roundel = (size, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), numM); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); kart.add(m); };
      roundel(0.36, 0, 0.615, 1.2, -Math.PI / 2, 0);
      roundel(0.26, 0.767, 0.5, -0.1, 0, Math.PI / 2);
      roundel(0.26, -0.767, 0.5, -0.1, 0, -Math.PI / 2);
      // the steering wheel on its column, with a spoke so you can see it turn
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), STEEL);
      column.rotation.x = 0.9;
      column.position.set(0, 0.82, 0.32);
      kart.add(column);
      const sw = new THREE.Group();
      sw.position.set(0, 0.97, 0.16);
      sw.rotation.x = -0.9;
      const swheel = new THREE.Group();
      swheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 14), flat(INK)), new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.03), flat(INK)));
      sw.add(swheel);
      kart.add(sw);
      // the exhausts, and their boost flames
      const flames = [];
      for (const x of [-0.25, 0.25]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 8), STEEL);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(x, 0.52, -1.38);
        kart.add(pipe);
        for (const [r, h, c, k] of [[0.11, 0.6, 0x3aa8ff, 1.6], [0.06, 0.36, 0xd8f6ff, 2.2]]) {
          const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), lit(c, k, { transparent: true, opacity: 0.85, depthWrite: false }));
          f.geometry.translate(0, h / 2, 0);
          f.rotation.x = -Math.PI / 2;
          f.position.set(x, 0.52, -1.58);
          kart.add(f);
          flames.push(f);
        }
      }
      // fat tyres with gold rims, the front ones on pivots to steer
      const tyreM = flat(0x141418), rimM = flat(0xffd25a, { metalness: 0.4, roughness: 0.35 });
      const spinning = [], steer = [];
      for (const [x, z, r, w, front] of [[-0.74, 1.05, 0.27, 0.26, 1], [0.74, 1.05, 0.27, 0.26, 1], [-0.76, -0.85, 0.33, 0.34, 0], [0.76, -0.85, 0.33, 0.34, 0]]) {
        const pivot = new THREE.Group();
        pivot.position.set(x, r, z);
        const wheel = new THREE.Group();
        const tyre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 12), tyreM);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 6), rimM);
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.3, w + 0.04, 0.07), flat(INK));
        for (const m of [tyre, rim, spoke]) m.rotation.z = Math.PI / 2;
        wheel.add(tyre, rim, spoke);
        pivot.add(wheel);
        kart.add(pivot);
        spinning.push({ wheel, rate: front ? 6 : 14 });
        if (front) steer.push(pivot);
      }
      // the driver
      let driver = null;
      ctx.loadGLB('lofi.glb').then((g) => {
        const l = g.scene.clone(true);
        dressFigure(THREE, l, lookOf({ name: 'Mystic Yeti #2086', traits: { Fur: 'White', 'Face Pads': 'Pink', 'Head Gear': 'Headphones', Eyes: 'Lofi Snow Goggles', Mouth: 'Blue Smirk', Accessories: 'Vintage 80s Snow Suit' } }), 'kart');
        l.scale.setScalar(0.64);
        l.position.set(0, 0.42, -0.4);
        kart.add(l);
        driver = l;
      }).catch(() => {});
      // the chequered flag on a pole at the podium's corner
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 6), STEEL);
      pole.position.set(1.75, 1.3, 0.55);
      top.add(pole);
      const flagGeo = new THREE.PlaneGeometry(1.0, 0.66, 10, 1);
      flagGeo.translate(0.5, 0, 0);
      const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: checker(6), side: THREE.DoubleSide, roughness: 0.8 }));
      flag.position.set(1.75, 2.26, 0.55);
      flag.rotation.y = Math.PI * 0.75;
      top.add(flag);
      kartTops.push({ kart, flames, spinning, steer, swheel, flag, flagX: Float32Array.from({ length: flagGeo.attributes.position.count }, (_, i) => flagGeo.attributes.position.getX(i)), get driver() { return driver; } });
    } else if (ride.id === 'mystic-dungeon' || ride.id === 'jeet-escape' || ride.id === 'cave-tycoon') {
      // over three more caves, a Mystic Yeti that fits the ride, dressed from its own traits (src/game/fun/look.js):
      //   Mystic Dungeon: the one-of-one Mummy Yeti #4197, on a stone dais between torches, by a treasure chest
      //   Jeet Escape: #2873 in the orange jumpsuit, bandana and cigar, locked in a cell with a ball and chain at
      //     his foot and a guard's searchlight sweeping
      //   Cave Tycoon: no Mystic Yeti wears a miner's helmet, so it's Lofi himself in the hard hat and headlamp he
      //     wears in the ride, swinging a pickaxe by a pile of crystals and a mine cart full of gold
      const NFT = {
        'mystic-dungeon': [4197, { 'Mystic  Yeti': 'Mummy Yeti' }],
        'jeet-escape': [2873, { Fur: 'Gray', 'Face Pads': 'Blue', 'Head Gear': 'Tie Dye Bandana', Eyes: 'Squinting', Mouth: 'Purple Cigar', Accessories: 'Prison Jumpsuit' }],
        'cave-tycoon': null, // Lofi as he is
      }[ride.id];
      const top = new THREE.Group();
      top.userData.dynamic = true;
      top.position.set(0, 7.85, 0.35);
      grp.add(top);
      const fig = new THREE.Group();
      top.add(fig);
      ctx.loadGLB('lofi.glb').then((g) => {
        const l = g.scene.clone(true);
        if (NFT) dressFigure(THREE, l, lookOf({ name: `Mystic Yeti #${NFT[0]}`, traits: NFT[1] }), `cave-${ride.id}`);
        l.scale.setScalar(1.35);
        fig.add(l);
      }).catch(() => {});
      const box = (w, h, d, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(c, o)); m.position.set(x, y, z); top.add(m); return m; };
      const lit = (c, k = 1.8) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
      const flames = [];
      const torch = (x, z, col) => {
        box(0.12, 1.1, 0.12, 0x3a3440, x, 0.55, z);
        box(0.26, 0.14, 0.26, 0x5a5060, x, 1.12, z);
        for (const [r, h, k] of [[0.16, 0.5, 1], [0.09, 0.32, 1.6]]) {
          const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k * 1.3), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
          f.position.set(x, 1.2 + h / 2, z);
          flames.push(f);
          top.add(f);
        }
      };
      const t = { kind: ride.id, top, fig, flames };
      if (ride.id === 'mystic-dungeon') {
        box(2.8, 0.3, 2.0, 0x5a5468, 0, -0.15, 0);
        box(2.2, 0.16, 1.6, 0x6e6880, 0, 0.08, 0);
        const rune = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.9, 6).rotateX(-Math.PI / 2), lit(0xb48aff, 1.4));
        rune.position.y = 0.17;
        top.add(rune);
        torch(-1.45, -0.4, 0xff9a2a); torch(1.45, -0.4, 0xff9a2a);
        // the treasure chest, its lid open a crack on gold
        box(0.7, 0.42, 0.46, 0x7a4a26, 1.05, 0.37, 0.55);
        for (const x of [0.8, 1.3]) box(0.06, 0.44, 0.48, 0xd8a030, x, 0.37, 0.55);
        const lid = box(0.72, 0.12, 0.48, 0x8a5a30, 1.05, 0.62, 0.48);
        lid.rotation.x = -0.45;
        const gold = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.36), lit(0xffd25a, 1.5));
        gold.position.set(1.05, 0.6, 0.58);
        top.add(gold);
        t.rune = rune;
      } else if (ride.id === 'jeet-escape') {
        // locked in a cell: a stone floor, iron bars all round under a riveted roof, a padlocked door at the front,
        // a JEET JAIL plank on top, the ball and chain at his foot and the guard's searchlight sweeping over it all
        const CW = 2.5, CD = 2.1, CH = 3.0, iron = { metalness: 0.5, roughness: 0.45 };
        box(CW + 0.3, 0.2, CD + 0.3, 0x6e7380, 0, -0.1, 0);
        box(CW + 0.3, 0.16, CD + 0.3, 0x2e323c, 0, CH + 0.08, 0, iron);
        for (const y of [0.06, 1.55, CH - 0.06]) {
          for (const z of [-CD / 2, CD / 2]) box(CW + 0.08, 0.08, 0.08, 0x2e323c, 0, y, z, iron);
          for (const x of [-CW / 2, CW / 2]) box(0.08, 0.08, CD, 0x2e323c, x, y, 0, iron);
        }
        const pts = [];
        for (let n = 0; n <= 10; n++) pts.push([-CW / 2 + (n * CW) / 10, CD / 2], [-CW / 2 + (n * CW) / 10, -CD / 2]);
        for (let n = 1; n < 8; n++) pts.push([CW / 2, -CD / 2 + (n * CD) / 8], [-CW / 2, -CD / 2 + (n * CD) / 8]);
        const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, CH, 6), flat(0x3a3e48, iron), pts.length);
        const BM = new THREE.Matrix4();
        pts.forEach(([x, z], n) => { BM.makeTranslation(x, CH / 2, z); bars.setMatrixAt(n, BM); });
        top.add(bars);
        // the door: thicker stiles, and a gold padlock on its latch
        for (const x of [-0.5, 0.5]) box(0.1, CH, 0.1, 0x2e323c, x, CH / 2, CD / 2 + 0.02, iron);
        box(0.24, 0.26, 0.1, 0xffc83a, 0.5, 1.32, CD / 2 + 0.1, { metalness: 0.6, roughness: 0.35 });
        const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 6, 10, Math.PI), flat(0xc8ccd4, iron));
        shackle.position.set(0.5, 1.45, CD / 2 + 0.1);
        top.add(shackle);
        // JEET JAIL, on a plank over the door
        box(1.8, 0.48, 0.08, 0x7a4a2a, 0, CH + 0.44, CD / 2 - 0.12);
        const sc = document.createElement('canvas');
        sc.width = 512; sc.height = 128;
        const sg = sc.getContext('2d'), stex = new THREE.CanvasTexture(sc);
        stex.colorSpace = THREE.SRGBColorSpace;
        const drawSign = () => {
          sg.clearRect(0, 0, 512, 128);
          sg.font = `400 92px ${FONT}`; sg.textAlign = 'center'; sg.textBaseline = 'middle';
          sg.lineWidth = 10; sg.strokeStyle = '#1b2336'; sg.strokeText('JEET JAIL', 256, 70);
          sg.fillStyle = '#ffb02a'; sg.fillText('JEET JAIL', 256, 70);
          stex.needsUpdate = true;
        };
        drawSign();
        document.fonts?.load(`400 92px ${FONT}`).catch(() => {}).then(drawSign);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.425), new THREE.MeshBasicMaterial({ map: stex, transparent: true }));
        sign.position.set(0, CH + 0.44, CD / 2 - 0.075);
        top.add(sign);
        // ball and chain
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), flat(0x2a2a30, { metalness: 0.4, roughness: 0.5 }));
        ball.position.set(0.75, 0.2, 0.55);
        top.add(ball);
        for (let n = 0; n < 4; n++) box(0.07, 0.07, 0.07, 0x5a5e68, 0.55 - n * 0.12, 0.12, 0.45 - n * 0.06);
        // the guard's searchlight on its post, sweeping
        box(0.12, CH + 0.6, 0.12, 0x2a2e38, -CW / 2 - 0.35, (CH + 0.6) / 2, -0.6);
        box(0.34, 0.3, 0.34, 0x2a2e38, -CW / 2 - 0.35, CH + 0.7, -0.6);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
        beam.geometry.translate(0, -1.6, 0);
        const pivot = new THREE.Group();
        pivot.position.set(-CW / 2 - 0.35, CH + 0.7, -0.6);
        pivot.add(beam);
        top.add(pivot);
        t.beam = pivot;
      } else {
        // crystals and gold
        for (const [x, z, s, c] of [[-1.2, 0.2, 0.34, 0x5fe0ff], [-1.5, -0.2, 0.26, 0xb48aff], [-0.95, -0.25, 0.22, 0x5fe0ff], [-1.35, 0.55, 0.2, 0xffd25a]]) {
          const cr = new THREE.Mesh(new THREE.OctahedronGeometry(s), lit(c, 1.3));
          cr.position.set(x, s * 0.9, z);
          cr.scale.y = 1.5;
          top.add(cr);
        }
        // the mine cart, full of gold nuggets
        box(0.9, 0.45, 0.6, 0x6a4a2a, 1.3, 0.38, 0.1);
        for (const [x, z] of [[1.0, -0.2], [1.6, -0.2], [1.0, 0.4], [1.6, 0.4]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), flat(0x2a2a30)); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.14, z); top.add(wh); }
        for (let k = 0; k < 6; k++) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), lit(0xffc83a, 1.2)); n.position.set(1.08 + (k % 3) * 0.22, 0.64, -0.08 + Math.floor(k / 3) * 0.3); top.add(n); }
        // his miner's hard hat, as in the ride (there sized for a 0.4-scale Lofi, so ×3.375 here): a yellow dome with
        // a ridge and a brim, and a headlamp with its beam
        const helmet = new THREE.Group();
        helmet.position.set(0, 2.16, 0.034);
        helmet.scale.setScalar(3.375);
        const hatM = flat(0xffc21a, { roughness: 0.45 }), hatDark = flat(0xd89a10, { roughness: 0.5 });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), hatM);
        dome.scale.set(1, 0.82, 1.04);
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.44), hatDark);
        ridge.position.y = 0.185;
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.3, 0.035, 14), hatM);
        brim.scale.set(1, 1, 1.08);
        brim.position.set(0, 0.005, 0.02);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.05, 14, 1, true), flat(0x3a2a1a));
        band.position.y = 0.04;
        const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.09, 10), flat(0x9aa3b0, { metalness: 0.5, roughness: 0.4 }));
        housing.rotation.x = Math.PI / 2;
        housing.position.set(0, 0.11, 0.235);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.058, 12), lit(0xfff4c0, 2));
        lens.position.set(0, 0.11, 0.282);
        const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.4, 1.2, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        ray.geometry.translate(0, -0.6, 0);
        ray.rotation.x = -Math.PI / 2 + 0.35;
        ray.position.set(0, 0.11, 0.29);
        helmet.add(dome, ridge, brim, band, housing, lens, ray);
        fig.add(helmet);
        // the pickaxe in his paw: it pivots at his hand (and bobs with him), the handle up from his grip and the
        // pointed head in the swing, so he lifts it over his head and brings it down on the rock beside him (side on, so the
        // swing reads from the path)
        const pick = new THREE.Group();
        pick.position.set(0.74, 0.62, 0.12);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.0, 0.075), flat(0x7a4a26));
        handle.position.y = 0.38;
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.1), flat(0x3a2414));
        grip.position.y = 0.02;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.11, 0.11), flat(0x9aa3b0, { metalness: 0.5, roughness: 0.4 }));
        head.position.y = 0.86;
        const tips = [-1, 1].map((sd) => { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), flat(0xc8ccd4, { metalness: 0.6, roughness: 0.3 })); tip.rotation.z = -sd * Math.PI / 2; tip.position.set(sd * 0.32, 0.86, 0); return tip; });
        pick.add(handle, grip, head, ...tips);
        fig.add(pick);
        t.pick = pick;
      }
      nftTops.push(t);
    } else {
    // the big voxel icon on the rock above, with a glow behind it
    const rows = ride.icon, ih = rows.length, iw = Math.max(...rows.map((r) => r.length)), V = 0.22, DEPTH = 3;
    const cells = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && ICON_PAL[ch]) for (let d = 0; d < DEPTH; d++) cells.push([x, ih - 1 - y, d, ICON_PAL[ch]]); }));
    const iconMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(V, V, V), new THREE.MeshStandardMaterial({ roughness: 0.55, flatShading: true }), cells.length);
    cells.forEach(([x, y, d, hex], i) => {
      M.makeTranslation((x - iw / 2 + 0.5) * V, y * V, (d - (DEPTH - 1) / 2) * V);
      iconMesh.setMatrixAt(i, M);
      iconMesh.setColorAt(i, col.set(hex));
    });
    iconMesh.castShadow = true;
    const icon = new THREE.Group();
    icon.userData.dynamic = true; // it bobs and sways
    icon.add(iconMesh);
    icon.position.set(0, 8.7, -1.4);
    grp.add(icon);
    const halo = canvasTex(THREE, 128, 128);
    const hg = halo.g.createRadialGradient(64, 64, 0, 64, 64, 64);
    hg.addColorStop(0, ride.accent);
    hg.addColorStop(0.35, `${ride.accent}88`);
    hg.addColorStop(1, `${ride.accent}00`);
    halo.g.fillStyle = hg;
    halo.g.fillRect(0, 0, 128, 128);
    const glowDisc = new THREE.Mesh(new THREE.PlaneGeometry(iw * V * 1.9, iw * V * 1.9), new THREE.MeshBasicMaterial({ map: halo.tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.55, blending: THREE.AdditiveBlending }));
    glowDisc.position.set(0, 8.7 + ih * V / 2, -1.8);
    grp.add(glowDisc);
    icons.push({ icon, id: ride.id, base: 8.7, phase: icons.length * 1.3 });
    }

    // lanterns either side of the mouth, and queue ropes in the ride's colour
    const ropeM = flat(new THREE.Color(ride.color).getHex());
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.8, 8), dark);
      post.position.set(s * 3.2, 1.4, 1.9);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), glow(new THREE.Color(ride.accent).getHex()));
      lamp.position.set(s * 3.2, 2.95, 1.9);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 4), dark);
      cap.position.set(s * 3.2, 3.4, 1.9);
      cap.rotation.y = Math.PI / 4;
      grp.add(post, lamp, cap);
      for (let k = 0; k < 3; k++) {
        const z = 2.0 + k * 1.7;
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 8), gold);
        st.position.set(s * 1.55, 0.47, z);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), gold);
        knob.position.set(s * 1.55, 0.98, z);
        grp.add(st, knob);
        if (k < 2) {
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.7, 6), ropeM);
          rope.rotation.x = Math.PI / 2;
          rope.position.set(s * 1.55, 0.82, z + 0.85);
          grp.add(rope);
        }
      }
    }
    // a carpet from the queue to the portal
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, depth + 6.4).rotateX(-Math.PI / 2), flat(new THREE.Color(ride.color).multiplyScalar(0.7).getHex(), { roughness: 0.95 }));
    carpet.position.set(0, 0.06, (6.4 - depth) / 2 - 0.2);
    carpet.receiveShadow = true;
    grp.add(carpet);

    // the board: top three on Sui, or opening soon
    const bd = canvasTex(THREE, 256, 192);
    drawBoard(bd.g, 256, 192, ride, null);
    const boardPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), dark);
    boardPost.position.set(3.7, 0.75, 3.6);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: bd.tex, toneMapped: false }));
    board.position.set(3.7, 1.85, 3.66);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.32, 0.08), dark);
    back.position.set(3.7, 1.85, 3.6);
    grp.add(boardPost, board, back);
    c.board = { bd, ride };

    // string lights down the tunnel's walls
    for (let z = 0.4; z > -depth + 0.6; z -= 0.55)
      for (const s of [-1, 1]) {
        const [wx, wz] = toWorld(c, s * (half - 0.15), z);
        bulbs.push([wx, 3.05 + Math.sin(z * 2.1) * 0.12, wz]);
        bulbCols.push([ride.accent, '#ffd25a', '#ffffff', ride.color][Math.abs(Math.round(z / 0.55)) % 4]);
      }

    // the portal at the far end: a ring of glowing blocks round a swirl
    const pz = -depth + 0.25;
    const ringN = 28, ring = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), glow(new THREE.Color(ride.accent).getHex()), ringN);
    for (let k = 0; k < ringN; k++) {
      const a = (k / ringN) * Math.PI * 2;
      M.makeTranslation(Math.cos(a) * 1.65, 1.95 + Math.sin(a) * 1.65, pz);
      ring.setMatrixAt(k, M);
    }
    grp.add(ring);
    const pm = portalShader(ride.accent);
    portalMats.push(pm);
    const portal = new THREE.Mesh(new THREE.CircleGeometry(1.55, 40), pm);
    portal.position.set(0, 1.95, pz + 0.02);
    grp.add(portal);

    // the way in
    const at = toWorld(c, 0, -depth + 1.9);
    ctx.interact({
      pos: at, r: 1.8,
      label: () => (pass?.open ? null : ride.open ? `Ride ${ride.title}` : `${ride.title} · opening soon (see the Ride Pass)`),
      act: () => (ride.open ? fun.rideRuntime?.enter(ride.id) : pass?.show(ride.id)),
    });
    c.front = toWorld(c, 0, 3.6);
  }

  // every tunnel's bulbs in one draw
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 6, 4), new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, bulbs.length));
  {
    const M = new THREE.Matrix4(), col = new THREE.Color();
    bulbs.forEach((p, i) => { M.makeTranslation(...p); bulbMesh.setMatrixAt(i, M); bulbMesh.setColorAt(i, col.set(bulbCols[i])); });
    bulbMesh.count = bulbs.length;
    scene.add(bulbMesh);
    freeze(bulbMesh);
  }
  bakeStatic(THREE, root, scene);
  // the marquee's letters need their font; redraw once it has loaded
  document.fonts?.load(`100px ${FONT}`).then(() => document.fonts.load(`800 30px ${BODY}`)).then(() => {
    for (const { mq, ride } of marquees) { drawMarquee(mq.g, 1024, 288, ride); mq.tex.needsUpdate = true; }
    for (const c of caves) { drawBoard(c.board.bd.g, 256, 192, c.ride, null); c.board.bd.tex.needsUpdate = true; }
  }).catch(() => {});

  // ------------------------------------------------ the camera stays in the tunnel
  const solidAt = (x, y, z) => {
    for (const c of caves) {
      const [xl, zl] = toLocal(c, x, z);
      if (Math.abs(xl) > 5.2 || zl > 0.9 || zl < -10.6) continue;
      const { half, depth, height } = c.tunnel;
      const arch = height - 1 + Math.sqrt(Math.max(0, 1 - (xl / half) ** 2));
      return !(Math.abs(xl) < half - 0.3 && y < arch - 0.35 && zl > -depth + 0.2);
    }
    return false;
  };
  const near = () => caves.some((c) => { const [xl, zl] = toLocal(c, player.pos.x, player.pos.z); return zl < 4 && zl > -11 && Math.abs(xl) < 6; });
  const T = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3();
  const prevFix = fun.afterCamera;
  fun.afterCamera = () => {
    prevFix?.();
    const target = ctx.controls?.target;
    if (!target || !near()) return;
    T.copy(target);
    D.subVectors(camera.position, T);
    const N = 24;
    for (let i = 1; i <= N; i++) {
      P.copy(T).addScaledVector(D, i / N);
      if (solidAt(P.x, P.y, P.z)) { camera.position.copy(T).addScaledVector(D, Math.max(0.12, (i - 1.2) / N)); break; }
    }
  };

  let boardNext = 0;
  return {
    caves,
    frontOf: (id) => caves.find((c) => c.id === id),
    update(t) {
      for (const pm of portalMats) pm.uniforms.uT.value = t;
      for (const w of walrusTops) {
        w.top.position.y = 8.15 + Math.sin(t * 1.4) * 0.05;
        w.rod.rotation.x = 0.95 + Math.sin(t * 1.1) * 0.05;
        // the line hangs from the rod's tip; the fish swings and wriggles on it
        w.rod.updateMatrix();
        const tip = w.tip.clone().applyMatrix4(w.rod.matrix);
        w.fish.position.set(tip.x + Math.sin(t * 1.3) * 0.25, tip.y - 2.6, tip.z);
        w.koi.rotation.y = Math.sin(t * 6) * 0.5;
        w.koi.rotation.x = Math.sin(t * 9) * 0.15;
        const a = w.lineGeo.attributes.position.array;
        a[0] = tip.x; a[1] = tip.y; a[2] = tip.z;
        a[3] = w.fish.position.x; a[4] = w.fish.position.y; a[5] = w.fish.position.z;
        w.lineGeo.attributes.position.needsUpdate = true;
      }
      for (const w of nftTops) {
        w.flames.forEach((f, i) => { f.scale.set(1, 1 + Math.sin(t * 7 + i) * 0.12, 1); f.rotation.y = t + i; });
        if (w.kind === 'mystic-dungeon') {
          w.fig.rotation.y = Math.sin(t * 0.5) * 0.35; // the mummy turns his head to the path, and away
          w.fig.position.y = Math.sin(t * 1.1) * 0.03;
          w.rune.rotation.y = t * 0.4;
        } else if (w.kind === 'jeet-escape') {
          w.fig.position.y = Math.abs(Math.sin(t * 1.4)) * 0.06; // pacing his cell
          w.fig.rotation.y = 0.3 + Math.sin(t * 0.7) * 0.25; // looking over his shoulder
          w.beam.rotation.set(0.9, 0, Math.sin(t * 0.6) * 0.7); // the searchlight sweeps the yard
        } else {
          // lift it up over his head slowly, bring it down fast onto the rock beside him, a beat at the bottom
          const ph = (t * 0.8) % 1;
          w.pick.rotation.z = ph < 0.62 ? -1.25 + (ph / 0.62) * 2.15 : ph < 0.78 ? 0.9 - ((ph - 0.62) / 0.16) * 2.15 : -1.25;
          w.fig.position.y = ph > 0.76 && ph < 0.84 ? 0.035 : 0;
        }
      }
      for (const w of kartTops) {
        // revving on the line: the engine shakes it, the back wheels spin, the front ones steer, the flag waves
        const rev = 0.5 + 0.5 * Math.sin(t * 1.3);
        w.kart.position.y = 0.02 + Math.abs(Math.sin(t * 22)) * 0.012 * (1 + rev);
        w.kart.rotation.z = Math.sin(t * 19) * 0.006 * (1 + rev);
        w.spinning.forEach((s) => { s.wheel.rotation.x = t * s.rate * (0.6 + rev); });
        const a = Math.sin(t * 0.7) * 0.32;
        w.steer.forEach((p) => { p.rotation.y = a; });
        w.swheel.rotation.z = -a * 2.2;
        w.flames.forEach((f, i) => { f.scale.set(1, 0.4 + rev * 0.9 + Math.sin(t * 31 + i) * 0.15, 1); });
        if (w.driver) w.driver.rotation.z = -a * 0.25; // leaning into the turn
        const pos = w.flag.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = w.flagX[i]; pos.setZ(i, Math.sin(x * 5 - t * 6) * 0.09 * x); }
        pos.needsUpdate = true;
      }
      for (const w of surferTops) {
        // sliding to and fro along the rail, rocking on the board, sparks flying off the back
        const x = Math.sin(t * 0.9) * 1.2;
        w.board.position.x = x;
        w.board.rotation.z = Math.sin(t * 1.8) * 0.08;
        w.board.rotation.x = Math.sin(t * 1.3) * 0.06;
        w.top.position.y = 7.85 + Math.sin(t * 1.6) * 0.04;
        w.sparks.children.forEach((sp, i) => {
          const f = (t * 2.2 + i / 6) % 1, dir = Math.cos(t * 0.9) >= 0 ? -1 : 1;
          sp.position.set(x + dir * (0.6 + f * 1.4), 0.25 + f * 0.6 - f * f * 1.1, ((i % 3) - 1) * 0.25 * f);
          sp.scale.setScalar(1 - f);
        });
      }
      for (const it of icons) {
        const k = t * 1.1 + it.phase;
        it.icon.position.y = it.base + Math.sin(k) * 0.18;
        it.icon.rotation.y = Math.sin(k * 0.6) * 0.35;
        if (it.id === 'walrus-fishing') it.icon.rotation.z = Math.sin(k * 2) * 0.12; // the fish wriggles on the line
        if (it.id === 'jeet-escape') it.icon.rotation.z = Math.sin(k * 1.4) * 0.18; // the key swings
      }
      // keep the open rides' boards fresh when someone's nearby
      const now = performance.now();
      if (now > boardNext && fun.onchain) {
        boardNext = now + 60_000;
        for (const c of caves) {
          if (!c.ride.open || Math.hypot(player.pos.x - c.pos[0], player.pos.z - c.pos[1]) > 40) continue;
          fun.onchain.board(c.id).then((r) => { drawBoard(c.board.bd.g, 256, 192, c.ride, r ? r.top : []); c.board.bd.tex.needsUpdate = true; }).catch(() => {});
        }
      }
    },
  };
}

export { RIDES };
