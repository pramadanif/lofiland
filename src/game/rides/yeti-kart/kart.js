// The karts of Yeti Kart, in voxels: a low nose with a wing, side pods, a
// bucket seat, an engine with two exhausts and a rear wing with the kart's
// number on it. Everything that doesn't move is one mesh with its colours in
// the vertices, so a kart this detailed costs fewer draws than a plain one
// made of parts; the wheels turn, and the front two steer.
const INK = 0x1b2336, COAL = 0x2c3650, STEEL = 0x9aa8c0, CHROME = 0xe4edf8, WHITE = 0xffffff, TYRE = 0x20242e, GOLD = 0xffd25a;
// digits 3 wide, 5 high, for the number plates
const GLYPH = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };

// boxes [w, h, d, x, y, z, colour, rx, ry, rz] into one geometry
function merge(THREE, boxes) {
  const pos = [], nor = [], col = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  for (const [w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0] of boxes) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().applyMatrix4(M.compose(at.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), one));
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    c.set(hex);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

export function kartShop(THREE) {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.08 });
  const rubber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const light = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const fire = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, toneMapped: false, transparent: true, opacity: 0.9 });
  const shade = new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.28, depthWrite: false });
  const shadowGeo = new THREE.CircleGeometry(1.6, 20).rotateX(-Math.PI / 2), fireGeo = new THREE.ConeGeometry(0.15, 0.9, 8).rotateX(-Math.PI / 2);

  // a wheel, its axle along x: a tyre of eight sides with a tread, a rim, spokes and a hub nut
  const wheel = (r, w, accent) => {
    const b = [], side = 2 * r * Math.tan(Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      b.push([w, r * 0.42, side, 0, Math.cos(a) * r * 0.79, Math.sin(a) * r * 0.79, TYRE, a]);
      b.push([w * 0.9, 0.05, side * 0.42, 0, Math.cos(a) * (r + 0.005), Math.sin(a) * (r + 0.005), 0x363c4a, a]); // tread
    }
    for (let k = 0; k < 4; k++) b.push([w * 0.7, r * 1.22, 0.075, 0, 0, 0, accent, (k / 4) * Math.PI]);
    b.push([w * 0.5, r * 0.95, r * 0.95, 0, 0, 0, COAL], [w * 1.06, 0.13, 0.13, 0, 0, 0, GOLD, 0.78]);
    return merge(THREE, b);
  };

  return function build(color, number, accent = WHITE) {
    const main = new THREE.Color(color), dark = main.clone().multiplyScalar(0.62).getHex(), pale = main.clone().lerp(new THREE.Color(WHITE), 0.3).getHex(), C = main.getHex();
    const b = [], add = (...a) => b.push(a), both = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => { for (const s of [-1, 1]) b.push([w, h, d, s * x, y, z, c, rx, s * ry, s * rz]); };
    const plate = (x, y, z, px, face, ink) => { // the number, in pixels, on a face looking back (-1) or up (0)
      const str = String(number), W = str.length * 4 - 1;
      [...str].forEach((ch, n) => GLYPH[ch].forEach((row, ry) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) { const u = (n * 4 + i - (W - 1) / 2) * px, v = (2 - ry) * px; add(px, face ? px : 0.03, face ? 0.03 : px, x + (face ? -u * face * -1 : -u), y + (face ? v : 0), z + (face ? 0 : v), ink); } }));
    };
    // the floor and the frame
    add(1.24, 0.1, 3.0, 0, 0.24, 0.1, INK);
    both(0.09, 0.1, 2.1, 0.66, 0.3, 0.1, STEEL);
    // the nose, stepping down to the wing
    add(0.98, 0.26, 0.9, 0, 0.5, 0.95, C); add(0.84, 0.12, 0.84, 0, 0.68, 0.86, C); add(0.86, 0.24, 0.42, 0, 0.44, 1.56, C); add(0.66, 0.18, 0.24, 0, 0.4, 1.86, dark);
    add(0.24, 0.02, 0.84, 0, 0.75, 0.86, accent); add(0.24, 0.02, 0.44, 0, 0.57, 1.56, accent);
    both(0.05, 0.09, 1.3, 0.5, 0.42, 1.1, pale);
    plate(0, 0.765, 0.86, 0.07, 0, INK);
    // the front wing, its end plates and a chrome bumper
    add(1.86, 0.07, 0.36, 0, 0.22, 1.98, accent); add(1.86, 0.05, 0.12, 0, 0.29, 1.83, C); both(0.07, 0.24, 0.46, 0.93, 0.3, 1.97, C);
    add(0.8, 0.08, 0.08, 0, 0.42, 2.12, CHROME); both(0.08, 0.08, 0.2, 0.3, 0.42, 2.02, CHROME);
    // axles and the arms out to the wheels
    add(1.6, 0.08, 0.08, 0, 0.34, 1.12, STEEL); add(1.6, 0.1, 0.1, 0, 0.38, -0.95, STEEL);
    both(0.5, 0.05, 0.06, 0.62, 0.42, 1.0, COAL, 0, 0.35); both(0.07, 0.26, 0.07, 0.56, 0.5, -0.78, GOLD, 0.35);
    // side pods: an intake, a paint line and vents
    both(0.36, 0.34, 1.16, 0.72, 0.46, 0.02, C); both(0.3, 0.08, 0.96, 0.7, 0.67, -0.02, C); both(0.38, 0.1, 1.2, 0.72, 0.27, 0.02, dark);
    both(0.26, 0.22, 0.04, 0.72, 0.47, 0.61, INK); both(0.02, 0.09, 1.0, 0.91, 0.5, 0.02, accent);
    for (const z of [-0.36, -0.24, -0.12]) both(0.18, 0.02, 0.05, 0.7, 0.72, z, INK);
    // the cockpit: a dash, the steering wheel, a bucket seat
    add(0.8, 0.12, 0.1, 0, 0.78, 0.46, INK); add(0.06, 0.06, 0.34, 0, 0.8, 0.32, STEEL, 0.5);
    add(0.44, 0.06, 0.06, 0, 1.0, 0.2, INK); add(0.44, 0.06, 0.06, 0, 0.78, 0.14, INK); both(0.06, 0.26, 0.06, 0.2, 0.89, 0.17, INK, 0.25); add(0.34, 0.05, 0.05, 0, 0.89, 0.17, GOLD);
    add(0.9, 0.12, 0.8, 0, 0.36, -0.3, COAL); add(0.94, 0.62, 0.14, 0, 0.74, -0.78, INK, -0.12); both(0.12, 0.34, 0.6, 0.47, 0.56, -0.5, INK); add(0.7, 0.4, 0.04, 0, 0.8, -0.69, C, -0.12); both(0.06, 0.06, 0.62, 0.47, 0.75, -0.5, accent);
    // the engine: a block with cooling fins, its head, a belt and two exhausts sweeping up
    add(0.72, 0.36, 0.46, 0, 0.5, -1.16, COAL); for (let k = 0; k < 4; k++) add(0.78, 0.035, 0.5, 0, 0.42 + k * 0.08, -1.16, STEEL); add(0.44, 0.14, 0.34, 0, 0.76, -1.14, C); both(0.1, 0.08, 0.1, 0.13, 0.86, -1.14, GOLD);
    both(0.13, 0.13, 0.5, 0.42, 0.44, -1.4, CHROME, 0.25); both(0.17, 0.17, 0.16, 0.42, 0.52, -1.68, CHROME, 0.25); both(0.1, 0.1, 0.03, 0.42, 0.54, -1.77, INK, 0.25);
    // the bumper and the diffuser under it
    add(1.3, 0.12, 0.1, 0, 0.3, -1.62, INK); for (const x of [-0.45, -0.15, 0.15, 0.45]) add(0.04, 0.14, 0.34, x, 0.2, -1.5, COAL, -0.3);
    // the rear wing, with the number for whoever is behind
    both(0.07, 0.5, 0.16, 0.4, 0.92, -1.34, INK, -0.2);
    add(1.72, 0.07, 0.46, 0, 1.16, -1.44, C, 0.1); add(1.72, 0.05, 0.14, 0, 1.23, -1.66, accent, 0.35); both(0.07, 0.34, 0.6, 0.88, 1.14, -1.44, dark); both(0.02, 0.1, 0.5, 0.925, 1.18, -1.44, accent);
    add(0.62, 0.36, 0.05, 0, 0.94, -1.6, WHITE); add(0.68, 0.42, 0.03, 0, 0.94, -1.58, INK);
    plate(0, 0.94, -1.635, 0.052, -1, INK);

    const g = new THREE.Group(), body = new THREE.Group(); // (the body leans over its wheels in a bend)
    const lamps = [];
    for (const s of [-1, 1]) lamps.push([0.2, 0.11, 0.05, s * 0.32, 0.47, 1.79, 0xfff4c0], [0.2, 0.1, 0.04, s * 0.62, 0.42, -1.655, 0xff3a4a]);
    body.add(new THREE.Mesh(merge(THREE, b), paint), new THREE.Mesh(merge(THREE, lamps), light));
    const flame = new THREE.Group();
    for (const s of [-1, 1]) { const f = new THREE.Mesh(fireGeo, fire); f.position.set(s * 0.42, 0, -0.4); flame.add(f); }
    flame.position.set(0, 0.55, -1.75);
    flame.visible = false;
    body.add(flame);
    const shadow = new THREE.Mesh(shadowGeo, shade);
    shadow.scale.set(0.82, 1, 1.35);
    shadow.position.y = 0.03;
    g.add(body, shadow);
    const front = wheel(0.32, 0.3, accent), rear = wheel(0.4, 0.4, accent), wheels = [], steer = [];
    for (const [x, z, geo, r] of [[-0.9, 1.12, front, 0.32], [0.9, 1.12, front, 0.32], [-0.93, -0.95, rear, 0.4], [0.93, -0.95, rear, 0.4]]) {
      const hub = new THREE.Group(), w = new THREE.Mesh(geo, rubber);
      hub.position.set(x, r, z);
      hub.add(w);
      g.add(hub);
      w.userData.r = r;
      wheels.push(w);
      if (z > 0) steer.push(hub);
    }
    g.scale.setScalar(0.84); // as long as the rules' bumps are wide, so noses stay out of the kart in front
    return { g, body, wheels, steer, flame, yaw: null, turn: 0 };
  };
}
