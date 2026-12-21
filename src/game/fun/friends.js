// Lofi's friends from the Mystic Games art, hanging out at the Lofi Arcade's door
// like they do round the cabinets in the poster: a robot with an old monitor for a
// head, a blue axolotl with orange gills, and a pilot in a pink helmet. Built from
// boxes, one instanced mesh each (plus one for the parts that glow), so the three of
// them cost six draw calls. They bob, look about and wave.

// [x, y, z, sx, sy, sz, colour, rx, ry, rz]; they face -z (out of the arcade, toward the avenue)
const ROBOT = [
  [-0.2, 0.32, 0, 0.28, 0.64, 0.3, 0x8a93a8], [0.2, 0.32, 0, 0.28, 0.64, 0.3, 0x8a93a8], // legs
  [-0.2, 0.06, -0.06, 0.34, 0.12, 0.42, 0x3a4050], [0.2, 0.06, -0.06, 0.34, 0.12, 0.42, 0x3a4050],
  [0, 1.02, 0, 0.92, 0.8, 0.62, 0xe8ecf2], // body
  [0, 1.05, -0.32, 0.5, 0.34, 0.04, 0x2a3040],
  [-0.6, 1.0, 0, 0.22, 0.7, 0.22, 0x9aa3b8], [0.6, 1.0, 0, 0.22, 0.7, 0.22, 0x9aa3b8], // arms
  [0, 1.47, 0, 0.22, 0.14, 0.22, 0x5a6278], // neck
  [0, 1.98, 0, 1.12, 0.86, 0.82, 0xd6dbe4], // the monitor
  [0, 1.98, 0.48, 0.8, 0.6, 0.2, 0xbfc6d4],
  [-0.64, 1.98, 0, 0.16, 0.38, 0.38, 0x9aa3b8], [0.64, 1.98, 0, 0.16, 0.38, 0.38, 0x9aa3b8], // its knobs
  [0, 1.98, -0.42, 0.88, 0.64, 0.04, 0x0c1018], // the screen
  [0, 2.5, 0.1, 0.04, 0.24, 0.04, 0x5a6278], // antenna
];
const ROBOT_GLOW = [
  [-0.18, 1.98, -0.45, 0.1, 0.17, 0.03, 0xeaffff], [0.18, 1.98, -0.45, 0.1, 0.17, 0.03, 0xeaffff], // eyes
  [-0.2, 2.1, -0.45, 0.16, 0.035, 0.03, 0xeaffff, 0, 0, -0.35], [0.2, 2.1, -0.45, 0.16, 0.035, 0.03, 0xeaffff, 0, 0, 0.35], // a frown of brows
  [0, 1.05, -0.35, 0.12, 0.12, 0.03, 0x4fe3ff], [0, 2.66, 0.1, 0.12, 0.12, 0.12, 0xff4a6a],
];
const AXO = [
  [0, 0.62, 0, 1.0, 0.9, 0.72, 0x3f9ae0], // body
  [0, 0.6, -0.37, 0.66, 0.6, 0.04, 0xbfe4f8], // belly
  ...[[-0.36, -0.22], [0.36, -0.22], [-0.36, 0.22], [0.36, 0.22]].map(([x, z]) => [x, 0.12, z, 0.24, 0.24, 0.28, 0x3a86c8]), // feet
  [0, 0.48, 0.55, 0.3, 0.3, 0.6, 0x3f9ae0], // tail
  [0, 1.62, 0, 1.32, 1.02, 1.0, 0x4fb0ec], // head
  [0, 1.62, 0, 1.46, 0.8, 0.86, 0x4fb0ec],
  [0, 1.62, -0.48, 1.06, 0.82, 0.08, 0x5fbdf2], // face
  [-0.27, 1.7, -0.53, 0.32, 0.38, 0.05, 0xffffff], [0.27, 1.7, -0.53, 0.32, 0.38, 0.05, 0xffffff], // eyes
  [-0.25, 1.68, -0.56, 0.2, 0.26, 0.04, 0x10141c], [0.29, 1.68, -0.56, 0.2, 0.26, 0.04, 0x10141c],
  [0, 1.34, -0.53, 0.44, 0.14, 0.05, 0x7a1a2a], // a big smile
  [0, 1.29, -0.54, 0.22, 0.06, 0.04, 0xff8a6a],
  // gills: three orange fronds each side, fanning out
  ...[-1, 1].flatMap((s) => [[2.0, 0.55], [1.78, 0.12], [1.56, -0.3]].map(([y, rz]) => [s * 0.86, y, 0.05, 0.56, 0.13, 0.13, 0xf08a3a, 0, 0, s * rz])),
  ...[-1, 1].flatMap((s) => [[2.0, 0.55], [1.78, 0.12], [1.56, -0.3]].map(([y, rz]) => [s * 1.1, y + Math.sin(rz) * 0.12, 0.05, 0.16, 0.2, 0.2, 0xffb070, 0, 0, s * rz])),
];
const AXO_GLOW = [[-0.2, 1.76, -0.58, 0.07, 0.07, 0.03, 0xffffff], [0.34, 1.76, -0.58, 0.07, 0.07, 0.03, 0xffffff]];
const PILOT = [
  [-0.15, 0.36, 0, 0.25, 0.72, 0.28, 0xd85a98], [0.15, 0.36, 0, 0.25, 0.72, 0.28, 0xd85a98], // legs
  [-0.15, 0.05, -0.05, 0.28, 0.1, 0.36, 0xfff0f6], [0.15, 0.05, -0.05, 0.28, 0.1, 0.36, 0xfff0f6],
  [0, 1.12, 0, 0.76, 0.82, 0.46, 0xf28cc0], // jacket
  [0, 1.42, -0.04, 0.5, 0.16, 0.42, 0xffc8e0], // collar
  [-0.5, 1.08, 0, 0.2, 0.7, 0.22, 0xf28cc0], // the arm down
  [0, 1.86, 0, 0.62, 0.6, 0.56, 0xffdcc8], // face
  [0, 1.98, 0.12, 0.7, 0.62, 0.42, 0xe8783a], // hair
  [-0.33, 1.72, 0.0, 0.1, 0.5, 0.4, 0xe8783a], [0.33, 1.72, 0.0, 0.1, 0.5, 0.4, 0xe8783a],
  [0, 2.07, -0.27, 0.62, 0.14, 0.06, 0xe8783a], // fringe
  [-0.14, 1.86, -0.29, 0.12, 0.17, 0.03, 0x6a2a3a], [0.14, 1.86, -0.29, 0.12, 0.17, 0.03, 0x6a2a3a], // eyes
  [-0.12, 1.9, -0.31, 0.05, 0.05, 0.02, 0xffffff], [0.16, 1.9, -0.31, 0.05, 0.05, 0.02, 0xffffff],
  [0, 1.71, -0.29, 0.12, 0.04, 0.03, 0xd8506a], // a smile
  [0, 2.25, 0.02, 0.8, 0.44, 0.74, 0xf06ab0], // the helmet
  [0, 2.06, 0.3, 0.8, 0.4, 0.2, 0xf06ab0],
  [-0.44, 1.96, 0.02, 0.12, 0.34, 0.34, 0xc04a8a], [0.44, 1.96, 0.02, 0.12, 0.34, 0.34, 0xc04a8a], // ear cups
];
const PILOT_GLOW = [
  [-0.07, 2.36, -0.38, 0.1, 0.16, 0.03, 0xffd25a, 0, 0, 0.5], [0.04, 2.22, -0.38, 0.1, 0.16, 0.03, 0xffd25a, 0, 0, 0.5], // a lightning bolt
  [-0.5, 1.96, 0.02, 0.03, 0.24, 0.24, 0xff9ad8], [0.5, 1.96, 0.02, 0.03, 0.24, 0.24, 0xff9ad8],
];

export function createFriends(ctx) {
  const { THREE, scene, world } = ctx;
  const A = world.district?.arcade;
  if (!A) return { update() {} };
  const box = new THREE.BoxGeometry(1, 1, 1);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const solid = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, flatShading: true });
  const lit = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const inst = (list, mat, glowK = 1) => {
    const m = new THREE.InstancedMesh(box, mat, list.length);
    list.forEach(([x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0], i) => {
      m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));
      m.setColorAt(i, C.set(col).multiplyScalar(glowK));
    });
    m.castShadow = mat === solid;
    return m;
  };
  const build = (parts, glow, x, z, scale) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const body = new THREE.Group();
    body.add(inst(parts, solid), inst(glow, lit, 1.6));
    g.add(body);
    scene.add(g);
    ctx.addCollider?.(x, z, 0.55 * scale);
    return { g, body };
  };
  // either side of the arcade's open front, facing the avenue
  const [CX, CZ] = A.center, ZF = CZ - 6;
  const robot = build(ROBOT, ROBOT_GLOW, CX - 5.2, ZF - 1.6, 1.15);
  const axo = build(AXO, AXO_GLOW, CX + 5.2, ZF - 1.6, 1.1);
  const pilot = build(PILOT, PILOT_GLOW, CX - 8.2, ZF - 1.2, 1.12);
  // the pilot's waving arm
  const arm = new THREE.Group();
  arm.position.set(0.5, 1.4, 0);
  arm.add(inst([[0, 0.34, 0, 0.2, 0.68, 0.22, 0xf28cc0], [0, 0.74, 0, 0.24, 0.2, 0.24, 0xfff0f6]], solid));
  pilot.body.add(arm);

  return {
    update(t) {
      const p = ctx.player.pos;
      if (Math.hypot(p.x - CX, p.z - CZ) > 70) return; // nobody near enough to see them
      robot.body.position.y = Math.abs(Math.sin(t * 2)) * 0.05;
      robot.body.rotation.y = Math.sin(t * 0.7) * 0.25; // looking about
      axo.body.position.y = Math.abs(Math.sin(t * 2.6 + 1)) * 0.12; // a happy bounce
      axo.body.rotation.z = Math.sin(t * 1.3) * 0.05;
      pilot.body.position.y = Math.sin(t * 1.6) * 0.03;
      arm.rotation.z = -0.35 + Math.sin(t * 6) * 0.35; // raised, waving
    },
  };
}
