// The two on the line: Lofi on his snowboard, side-on, carving from track to
// track (the Den's rig swings his arms and legs), with an ollie, a kickflip,
// a 360 or a full flip when he's in the air, lying right back over the board
// to get under a barrier; and the Walrus, the conductor, who waddles after
// him with a lantern.
import { V0, V1, TRAIN_H } from './rules.js';

const TAU = Math.PI * 2, SIDE_ON = Math.PI - 1.05, AHEAD = Math.PI; // how he stands on the board, and the way down the line
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);

export function makeRunner(ctx, { scene, box, flat, glow, track, isDisposed }) {
  const { THREE } = ctx, UP = new THREE.Vector3(0, 1, 0);
  const mesh = (parent, mat, x, y, z, sx, sy, sz) => { const b = new THREE.Mesh(box, mat); b.position.set(x, y, z); b.scale.set(sx, sy, sz); parent.add(b); return b; };

  // rider: where he is · lean: into turns · spin: which way he faces · tumble: flips and rolls about his middle
  const rider = new THREE.Group(), lean = new THREE.Group(), spin = new THREE.Group(), tumble = new THREE.Group(), body = new THREE.Group();
  const MID = 0.74;
  scene.add(rider); rider.add(lean); lean.add(spin); spin.add(tumble);
  tumble.position.y = MID;
  body.position.y = -MID;
  tumble.add(body);
  const swing = { value: new THREE.Vector3() }, side = { value: new THREE.Vector2(0.12, 0.12) };
  let lofi = null;
  ctx.loadGLB('lofi.glb').then((g) => {
    if (isDisposed()) { g.scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach((x) => x.dispose()); } }); return; }
    lofi = g.scene;
    lofi.updateMatrixWorld(true);
    lofi.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); ctx.rigLofi(o, swing, side); } }); // (a material each: the rig patches it once)
    // before the look, which keeps it
    lofi.scale.setScalar(0.9);
    body.add(lofi);
    ctx.dressLofi?.(lofi); // the player's Mystic Yeti, if they wear one (src/game/fun/look.js)
  }).catch(() => {});

  const springM = flat(0x2ae08a, { roughness: 0.35, emissive: 0x0a8a4a, emissiveIntensity: 0.6 });
  // the jetpack on his back
  const pack = new THREE.Group(), steel = flat(0xdfe8f4, { metalness: 0.3, roughness: 0.35 }), suiB = flat(0x2f8fe8, { roughness: 0.35 }), flameA = glow(0xffc040, 2), flameB = glow(0x7fd8ff, 2);
  const flames = [];
  for (const s of [-1, 1]) {
    mesh(pack, suiB, s * 0.2, 0.1, 0, 0.28, 0.6, 0.28); mesh(pack, steel, s * 0.2, 0.46, 0, 0.2, 0.14, 0.2); mesh(pack, steel, s * 0.2, -0.26, 0, 0.2, 0.14, 0.2);
    flames.push(mesh(pack, flameA, s * 0.2, -0.6, 0, 0.17, 0.5, 0.17), mesh(pack, flameB, s * 0.2, -0.45, 0, 0.1, 0.3, 0.2));
  }
  mesh(pack, steel, 0, 0.12, 0, 0.16, 0.22, 0.2);
  pack.position.set(0, 0.86, -0.46);
  pack.visible = false;
  body.add(pack);

  // the board: a Sui-blue deck with upturned ends, floating on its own light; gold while it guards him
  const board = new THREE.Group(), blue = flat(0x2f8fe8, { roughness: 0.3 }), gold = flat(0xffc52e, { roughness: 0.25, metalness: 0.3, emissive: 0xa06000, emissiveIntensity: 0.6 }), trim = flat(0xffffff, { roughness: 0.4 }), bind = flat(0x1b2336), light = glow(0x7fe8ff, 1.9), lightG = glow(0xffd25a, 2.1);
  const decks = [], lights = [];
  for (const [y, z, sz, rx] of [[0, 0, 1.4, 0], [0.06, -0.83, 0.36, 0.42], [0.06, 0.83, 0.36, -0.42]]) { const d = mesh(board, blue, 0, y, z, 0.58, 0.09, sz); d.rotation.x = rx; decks.push(d); }
  mesh(board, trim, 0, 0.05, 0, 0.16, 0.02, 1.38);
  for (const z of [-0.27, 0.27]) mesh(board, bind, 0, 0.08, z, 0.44, 0.08, 0.16);
  lights.push(mesh(board, light, 0, -0.06, 0, 0.62, 0.03, 1.5));
  for (const z of [-0.5, 0.5]) lights.push(mesh(board, light, 0, -0.1, z, 0.34, 0.06, 0.3));
  tumble.add(board);
  // super springs, coiled under it
  const springs = [-0.48, 0.48].map((z) => {
    const g = new THREE.Group();
    g.position.set(0, -0.06, z);
    for (let k = 0; k < 4; k++) mesh(g, k % 2 ? trim : springM, 0, -0.05 - k * 0.09, 0, 0.36 - (k % 2) * 0.1, 0.06, 0.36 - (k % 2) * 0.1);
    board.add(g);
    return g;
  });

  // the magnet's ring of pull, and the soft shadow under him
  const field = new THREE.Mesh(track(new THREE.TorusGeometry(1.0, 0.035, 6, 36).rotateX(Math.PI / 2)), glow(0xff5a7a, 1.7));
  field.visible = false;
  rider.add(field);
  const shadow = new THREE.Mesh(track(new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2)), track(new THREE.MeshBasicMaterial({ color: 0x0a1030, transparent: true, opacity: 0.4, depthWrite: false })));
  scene.add(shadow);

  // ------------------------------------------------ the conductor
  const guard = new THREE.Group(), gBody = new THREE.Group();
  guard.visible = false;
  guard.add(gBody);
  gBody.scale.setScalar(0.82);
  scene.add(guard);
  const lamp = glow(0xffd25a, 2);
  ctx.loadGLB('walrus.glb').then((g) => {
    if (isDisposed()) return;
    const w = g.scene.clone(true);
    w.scale.setScalar(0.95);
    w.rotation.y = Math.PI; // facing down the line, at Lofi
    gBody.add(w);
    const top = new THREE.Box3().setFromObject(w).max.y, navy = flat(0x1f2a5a), brass = flat(0xffc23a, { metalness: 0.4, roughness: 0.4 });
    mesh(gBody, navy, 0, top + 0.06, 0, 0.62, 0.22, 0.62); mesh(gBody, navy, 0, top - 0.04, -0.36, 0.5, 0.05, 0.3); mesh(gBody, brass, 0, top - 0.02, 0, 0.64, 0.06, 0.64);
    mesh(gBody, navy, 0.62, 0.95, -0.2, 0.08, 0.5, 0.08); mesh(gBody, lamp, 0.62, 0.66, -0.2, 0.2, 0.26, 0.2); // his lantern
  }).catch(() => {});

  // ------------------------------------------------ how he moves
  let yaw = SIDE_ON, leanZ = 0, pitch = 0, squash = 0, wobble = 0, trick = 0, tricks = 0, duckT = -1, layK = 0, carve = 0, kickT = -1, crashT = -1, guardK = 0, gx = 0, gy = 0, gs = 1, jetK = 0, springK = 0;
  const armS = new THREE.Vector2(0.12, 0.12), sw = new THREE.Vector3(), axis = new THREE.Vector3();
  const RISE = 0.2; // the board floats clear of the rails

  return {
    rider, shadow, guard, body,
    get rolling() { return layK > 0.5; },
    reset() { yaw = SIDE_ON; leanZ = pitch = squash = wobble = layK = carve = guardK = jetK = springK = 0; trick = 0; duckT = crashT = kickT = -1; board.position.set(0, -MID, 0); },
    // in the air: off a ramp a full flip or a 360; from the ground an ollie, a kickflip, a 180 and back, a grab
    jump(launched) { tricks++; trick = launched ? 1 + (tricks % 2) : 3 + (tricks % 4); squash = -0.28; duckT = -1; },
    land() { squash = 0.42; trick = 0; },
    roll() { duckT = 0; },
    flick() { kickT = 0; }, // the board turns over under him as it goes gold
    knock(k) { wobble = Math.max(wobble, k); },
    crash() { crashT = 0; },
    hop(v) { squash = v; },

    // the depot, before the run: ot is seconds into the opening, or 0 on the title
    pose(dt, t, ot) {
      const k1 = clamp((ot - 1.3) / 0.35), k2 = clamp((ot - 1.95) / 0.4), off = ot > 2.3;
      yaw = -Math.PI / 2 - 0.55 + (Math.PI / 2 + 0.55) * ease(k1) + (SIDE_ON - TAU) * ease(k2); // at the carriage, round to the conductor, then side-on on the board
      const reach = ot < 1.3 ? 0.5 + Math.sin(t * 3) * 0.18 : 0;
      swing.value.set(off ? 0.4 : 0, 0, off ? 0 : -reach * 1.7); // hanging the lights, arms up
      side.value.setScalar(off ? 0.95 + Math.sin(t * 7) * 0.15 : 0.18 + reach * 0.2 + (ot > 1.3 && ot < 2 ? 0.6 : 0)); // caught: arms out
      squash += (0 - squash) * Math.min(1, dt * 9);
      rider.position.set(0, RISE - 0.1 * (1 - k2), 0);
      tumble.position.y = MID;
      spin.rotation.y = yaw;
      lean.rotation.set(off ? -0.08 : 0, 0, off ? Math.sin(t * 6) * 0.06 : 0);
      tumble.rotation.set(0, 0, 0);
      body.quaternion.identity();
      body.position.set(0, -MID + 0.16 * k2 + (ot > 1.3 && ot < 1.75 ? Math.sin(((ot - 1.3) / 0.45) * Math.PI) * 0.45 : 0) + Math.sin(k2 * Math.PI) * 0.55, 0); // a start, then a leap onto the board
      body.scale.set(1 + squash * 0.25, 1 - squash * 0.4, 1 + squash * 0.25);
      // the board lies in the snow beside him till he jumps on it
      board.visible = true;
      const wait = 1 - ease(k2);
      axis.set(-1.15 * wait, 0, -0.5 * wait).applyAxisAngle(UP, -yaw);
      board.position.set(axis.x, -MID, axis.z);
      board.rotation.set(0, -yaw, 0);
      decks.forEach((d) => { d.material = blue; }); lights.forEach((l) => { l.material = light; });
      for (const g of springs) g.visible = false;
      field.visible = pack.visible = false;
      rider.visible = shadow.visible = true;
      shadow.position.set(0, 0.17, 0); shadow.scale.set(1, 1, 1 + k2 * 0.5); shadow.material.opacity = 0.4;
      // and the Walrus: in he walks, whistles, gives chase
      guard.visible = ot > 0;
      const walking = ot < 1.2 || ot > 2, d = ot < 1.2 ? 10 - 5.4 * clamp(ot / 1.2) : ot < 2 ? 4.6 : 4.6 - 3.2 * clamp((ot - 2) / 1.6);
      guard.position.set(0.95 + 0.1 * clamp((ot - 2) / 1.5), RISE + (walking ? Math.abs(Math.sin(t * 11)) * 0.14 : 0), d);
      gBody.rotation.set(walking ? -0.1 : 0, 0, walking ? Math.sin(t * 11) * 0.12 : Math.sin(t * 24) * 0.05);
      guardK = 1; gx = 0; gs = 1; gy = 0;
    },

    update(dt, t, s, { px, py, playing }) {
      const speedK = clamp((s.v - V0) / (V1 - V0)), flying = s.jet > 0, k10 = Math.min(1, dt * 10), k16 = Math.min(1, dt * 16);
      const moving = playing || s.dead || s.finished, dir = s.lane - s.lx;
      jetK += ((flying ? 1 : 0) - jetK) * Math.min(1, dt * 6);
      wobble = Math.max(0, wobble - dt * 1.6);
      squash += (0 - squash) * Math.min(1, dt * 9);
      if (kickT >= 0 && (kickT += dt) > 0.45) kickT = -1;
      // under a barrier he lies right back over the board
      const down = s.duckT > 0 && !s.air && !s.dead;
      layK += ((down ? 1 : 0) - layK) * Math.min(1, dt * (down ? 20 : 11));
      carve += (dir - carve) * Math.min(1, dt * 11);

      // knees and arms: balancing, reaching into a turn, up in the air
      const sway = Math.sin(t * 3.1), pump = Math.sin(t * 6.2);
      let legs = 0.42, arms = sway * 0.22, lift = 0, outL = 0.85 + sway * 0.26 + carve * 0.75, outR = 0.85 - sway * 0.26 - carve * 0.75;
      if (flying) { lift = 0.25; outL = outR = 1.15 + Math.sin(t * 4) * 0.12; } else if (s.air) {
        const grab = trick === 5 || trick === 6;
        legs = 0.62; outL = grab ? 0.1 : 1.3; outR = 1.35; lift = grab ? -0.5 : -0.2;
      } else if (s.grind) { outL = outR = 1.25 + pump * 0.18; }
      if (layK > 0.3) { outL = outR = 0.12; lift = 0; arms = 0; } // arms in, or a hand would hit the barrier
      if (s.finished && !s.air) { legs = 0.2; lift = -0.5; outL = outR = 1.25 + Math.sin(t * 9) * 0.3; }
      if (s.dead) { legs = 0.5; arms = 0.3; outL = outR = 1.3; }
      sw.set(legs, arms, lift);
      swing.value.lerp(sw, k16);
      side.value.lerp(armS.set(Math.max(0.05, outL), Math.max(0.05, outR)), k16);

      // side-on, opening his shoulders toward the turn; at the camera once he's home
      let goal = SIDE_ON - dir * 0.5 + Math.sin(t * 1.55) * 0.09;
      if (s.grind) goal = SIDE_ON - 0.45;
      if (s.finished) goal = 0.5;
      yaw += (goal - yaw) * Math.min(1, dt * 12);

      // tricks run the length of the air
      const airK = s.air && !flying && !s.dead ? clamp(s.airT / (s.launched ? 58 : s.sneak > 0 ? 48 : 36)) : 0, e = ease(airK), arc = Math.sin(airK * Math.PI);
      const flip = trick === 1 ? e * TAU : 0, turn = trick === 2 ? e * TAU : trick === 5 ? arc * Math.PI * 0.5 : 0;
      let kickflip = trick === 4 ? ease(clamp(airK * 1.35)) * TAU : 0;
      if (kickT >= 0) kickflip = ease(kickT / 0.45) * TAU;
      spin.rotation.y = yaw + turn;
      axis.set(-1, 0, 0).applyAxisAngle(UP, -(yaw + turn)); // the flip is over the nose, whichever way he stands
      tumble.quaternion.setFromAxisAngle(axis, flip);

      leanZ += (-clamp(Math.abs(dir) * 1.3) * Math.sign(dir) * 0.62 + sway * 0.06 - leanZ) * k16;
      const tilt = flying ? -0.34 + Math.sin(t * 3) * 0.05 : s.air ? clamp(s.vy * 2.1, -0.32, 0.42) - (s.slam ? 0.35 : 0) : s.gk === 1 ? 0.24 : -0.05 - speedK * 0.05; // nose up off the lip, down to land
      pitch += (tilt - pitch) * k10;
      if (s.dead) { // off he comes; the board goes on without him
        crashT += dt;
        const f = clamp(crashT * 2.6);
        lean.rotation.set(-1.42 * ease(f), 0, 0);
        rider.position.set(px, py + 0.1 + Math.sin(f * Math.PI) * 0.8 + 0.3 * ease(f), 0.9 * f);
      } else {
        lean.rotation.set(pitch, 0, leanZ + Math.sin(t * 28) * 0.26 * wobble);
        rider.position.set(px, py + RISE + Math.sin(t * 4.6) * 0.025 + (s.finished && !s.air ? Math.abs(Math.sin(t * 6)) * 0.4 : 0) + springK * 0.2, 0);
      }
      const crouch = s.grind ? 0.16 : s.air ? 0.1 * arc + 0.02 : 0.07 + pump * 0.022 + Math.abs(carve) * 0.16;
      const sy = Math.max(0.5, 1 - squash * 0.42 - crouch - layK * 0.1), sx = 1 + squash * 0.24 + crouch * 0.3;
      body.scale.set(sx, sy, sx);
      tumble.position.y = MID * sy;
      body.position.set(0, -MID * sy + 0.12, 0);
      axis.set(1, 0, 0).applyAxisAngle(UP, -(yaw + turn));
      body.quaternion.setFromAxisAngle(axis, layK * 1.22);

      board.visible = true;
      if (s.dead) { board.position.set(0.5 * crashT, -MID * sy + 0.5 * Math.sin(clamp(crashT) * Math.PI), 0); board.rotation.set(crashT * 7, -yaw + crashT * 5, 0); board.visible = crashT < 1.1; } else {
        board.position.set(0, -MID * sy + (trick === 4 && airK > 0 ? -0.12 * arc : 0), 0);
        board.rotation.set(0, -yaw + (s.grind ? Math.PI / 2 : -carve * 0.5) + (trick === 6 ? arc * 0.6 : 0), kickflip, 'YXZ'); // down the line, nose into the turn; across a rail
      }
      const guarded = s.board > 0 && (s.board > 150 || Math.floor(t * 10) % 2 === 0); // blinks when it's about to run out
      decks.forEach((d) => { d.material = guarded ? gold : blue; });
      lights.forEach((l) => { l.material = guarded ? lightG : light; });
      const sprung = s.sneak > 0 && (s.sneak > 150 || Math.floor(t * 10) % 2 === 0);
      springK += ((s.sneak > 0 && !flying ? 1 : 0) - springK) * k10;
      for (const g of springs) { g.visible = sprung; g.scale.y = s.air ? 1.5 : 0.75 + squash * -0.6 + Math.sin(t * 12) * 0.06; }
      pack.visible = jetK > 0.05;
      pack.scale.setScalar(Math.max(0.01, Math.min(1, jetK * 1.4)));
      flames.forEach((f, i) => { const k = 0.8 + Math.sin(t * 47 + i * 2) * 0.25; f.scale.y = (i % 2 ? 0.42 : 0.7) * k; f.position.y = -0.33 - f.scale.y / 2; });
      field.visible = s.magnet > 0;
      field.position.y = 0.5 + Math.sin(t * 7) * 0.3;
      field.scale.setScalar(1 + Math.sin(t * 8) * 0.08);
      rider.visible = !(s.inv > 0 && !s.dead && Math.floor(t * 18) % 2 === 0 && !flying);

      const gh = s.air ? s.gh : py;
      shadow.visible = !flying || py < 8;
      shadow.position.set(px, gh + (gh > 0.05 ? 0.09 : 0.17), rider.position.z);
      const h = Math.max(0, py - gh);
      shadow.scale.set(1.1 / (1 + h * 0.3), 1, 1.7 / (1 + h * 0.3));
      shadow.material.opacity = 0.42 / (1 + h * 0.6);

      // the conductor: close behind for a while after a stumble, then he falls back out of sight
      const near = !s.finished && (s.dead || (s.guard > 0 && !flying));
      guardK += ((near ? 1 : 0) - guardK) * Math.min(1, dt * (near ? 5 : 2.2));
      guard.visible = guardK > 0.03 && moving;
      if (guard.visible) {
        gx += (px - gx) * Math.min(1, dt * 5);
        gy += ((s.gk === 4 ? TRAIN_H : 0) - gy) * Math.min(1, dt * 8);
        const g = Math.sin(t * 13), back = s.dead ? 1.45 - clamp(crashT * 1.5) * 1.2 : 1.45;
        gs += ((px > 0.8 ? -1 : 1) - gs) * Math.min(1, dt * 4); // at his shoulder, on the side with room, so the way ahead stays clear
        guard.position.set(gx + gs * (1.05 + (1 - guardK) * 1.4), gy + RISE + Math.abs(g) * 0.16, 8.5 + (back - 8.5) * guardK);
        gBody.rotation.set(-0.14, 0, g * 0.13);
      }
    },
    dispose() { lofi?.traverse((m) => { if (m.isMesh) [].concat(m.material).forEach((x) => x.dispose()); }); },
  };
}
