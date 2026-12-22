// The two on the line: Lofi, who runs on his own legs (the Den's rig swings
// his arms and legs), flips off a jump, rolls under a barrier and flies a
// jetpack; his snowboard, which he rides side-on while it lasts, with ollies,
// kickflips, grabs and a lie-back under barriers; and the Walrus, the
// conductor, who waddles after him with a lantern.
import { V0, V1, TRAIN_H } from './rules.js';

const TAU = Math.PI * 2, SIDE_ON = Math.PI - 1.05, AHEAD = Math.PI; // how he stands on the board, and facing down the line
const RES = 0.025 * 0.9; // metres per design unit, at the size he is here
const HIP = 16 * RES, FOOT_X = 7.5 * RES;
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

  // super sneakers, one on each foot, swinging with the legs
  const shoeR = flat(0xff3a52, { roughness: 0.4, emissive: 0xa01020, emissiveIntensity: 0.4 }), white = flat(0xffffff), shoeG = glow(0x7fffd0, 1.7);
  const shoes = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * FOOT_X, HIP, 0);
    mesh(g, shoeR, 0, -HIP + 0.12, 0.05, 0.27, 0.2, 0.42); mesh(g, white, 0, -HIP + 0.03, 0.05, 0.3, 0.07, 0.46); mesh(g, white, 0, -HIP + 0.17, 0.2, 0.28, 0.07, 0.1); mesh(g, shoeG, 0, -HIP + 0.0, 0.05, 0.2, 0.03, 0.4);
    g.visible = false;
    body.add(g);
    return g;
  });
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

  // the board: a Sui-blue deck with upturned ends, floating on its own light
  const board = new THREE.Group(), blue = flat(0x2f8fe8, { roughness: 0.3 }), trim = flat(0xffffff, { roughness: 0.4 }), bind = flat(0x1b2336), light = glow(0x7fe8ff, 1.9);
  for (const [y, z, sz, rx] of [[0, 0, 1.4, 0], [0.06, -0.83, 0.36, 0.42], [0.06, 0.83, 0.36, -0.42]]) { const d = mesh(board, blue, 0, y, z, 0.58, 0.09, sz); d.rotation.x = rx; }
  mesh(board, trim, 0, 0.05, 0, 0.16, 0.02, 1.38);
  for (const z of [-0.27, 0.27]) mesh(board, bind, 0, 0.08, z, 0.44, 0.08, 0.16);
  mesh(board, light, 0, -0.06, 0, 0.62, 0.03, 1.5);
  for (const z of [-0.5, 0.5]) mesh(board, light, 0, -0.1, z, 0.34, 0.06, 0.3);
  tumble.add(board);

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
  let phase = 0, yaw = AHEAD, leanZ = 0, pitch = 0, squash = 0, wobble = 0, trick = 0, tricks = 0, flipX = 0, flipY = 0, rollT = -1, boardK = 0, crashT = -1, guardK = 0, gx = 0, gy = 0, gs = 1, jetK = 0, layK = 0, carve = 0, kickT = -1, lostT = -1;
  const armS = new THREE.Vector2(0.12, 0.12), sw = new THREE.Vector3(), axis = new THREE.Vector3();
  const RISE = 0.09; // his feet clear the rails

  return {
    rider, shadow, guard, body,
    get yaw() { return yaw; },
    get rolling() { return rollT >= 0 || layK > 0.5; },
    reset() { phase = 0; yaw = SIDE_ON; leanZ = pitch = squash = wobble = flipX = flipY = guardK = jetK = layK = carve = 0; boardK = 1; trick = 0; rollT = crashT = kickT = lostT = -1; }, // (he leaves the depot on the board)
    // off a ramp a flip or a spin; from the ground on the board an ollie, a kickflip, a 180 and back or a grab, and on foot every fourth jump a star
    jump(launched) { tricks++; trick = launched ? 1 + (tricks % 2) : boardK > 0.5 ? 4 + (tricks % 3) : tricks % 4 === 3 ? 3 : 0; squash = -0.28; rollT = -1; },
    land() { squash = 0.36; trick = 0; },
    roll() { if (boardK < 0.5) rollT = 0; },
    mount() { kickT = 0; lostT = -1; squash = -0.3; }, // the board flips in under him
    lose() { lostT = 0; }, // it took the crash: off it goes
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
      rider.position.set(0, RISE + 0.11 * k2, 0);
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
      board.scale.setScalar(1);
      shoes[0].visible = shoes[1].visible = false;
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

    update(dt, t, s, { px, py, playing, a }) {
      const speedK = clamp((s.v - V0) / (V1 - V0)), flying = s.jet > 0, boarding = (s.board > 0 || s.grind) && !flying && !s.dead && !s.finished, k10 = Math.min(1, dt * 10), k16 = Math.min(1, dt * 16);
      const moving = playing || s.dead || s.finished;
      phase += moving ? dt * (16.5 + speedK * 7) * (s.air ? 0.35 : 1) : 0;
      const sn = Math.sin(phase), dir = s.lane - s.lx;
      boardK += ((boarding ? 1 : 0) - boardK) * Math.min(1, dt * 14);
      jetK += ((flying ? 1 : 0) - jetK) * Math.min(1, dt * 6);
      wobble = Math.max(0, wobble - dt * 1.6);
      squash += (0 - squash) * Math.min(1, dt * 9);
      if (rollT >= 0) { rollT += dt; if (rollT > 0.6) rollT = -1; }
      if (kickT >= 0 && (kickT += dt) > 0.45) kickT = -1;
      if (lostT >= 0 && (lostT += dt) > 0.9) lostT = -1;
      const on = boardK > 0.5, down = boarding && s.duckT > 0 && !s.air; // on the board he lies right back under a barrier
      layK += ((down ? 1 : 0) - layK) * Math.min(1, dt * (down ? 20 : 11));
      carve += ((boarding ? dir : 0) - carve) * Math.min(1, dt * 11);

      // the legs and arms ease to a pose
      let legs, arms, lift, out, tip = 0; // tip: one arm up, the other down
      const sway = Math.sin(t * 3.1), pump = Math.sin(t * 6.2);
      if (flying) { legs = Math.sin(t * 5) * 0.18; arms = 0; lift = 0.5; out = 0.55 + Math.sin(t * 4) * 0.1; } else if (on) {
        const grab = s.air && trick > 4;
        legs = s.air ? 0.62 : 0.42; arms = sway * 0.22; lift = grab ? -0.5 : s.air ? -0.2 : 0;
        out = grab ? 0.75 : s.air ? 1.3 : s.grind ? 1.25 + pump * 0.18 : 0.85; tip = grab ? -0.6 : s.air || s.grind ? 0 : sway * 0.26 + carve * 0.75;
        if (layK > 0.3) { arms = lift = tip = 0; out = 0.12; } // arms in, or a hand would hit the barrier
      } else if (s.air) {
        legs = trick === 3 ? 0.95 : 0.7; arms = 0.5; lift = -0.5 * clamp(s.vy * 6, -1, 1); out = trick === 3 ? 1.35 : 0.65;
      } else { legs = sn * 1.0; arms = sn * 0.95; lift = 0; out = 0.2 + speedK * 0.12; }
      if (rollT >= 0) { legs = 0.2; arms = 0; lift = -1.1; out = 0.1; }
      if (s.finished && !s.air) { legs = 0; arms = 0; lift = -0.6; out = 1.2 + Math.sin(t * 9) * 0.3; }
      if (s.dead) { legs = 0.5; arms = 0.3; lift = 0; out = 1.2; }
      sw.set(legs, arms, lift);
      const running = !s.air && !boarding && rollT < 0 && !flying && !s.finished && !s.dead;
      swing.value.lerp(sw, running ? Math.min(1, dt * 40) : k16);
      armS.set(Math.max(0.05, out + tip), Math.max(0.05, out - tip));
      side.value.lerp(armS, k16);

      // where he faces: ahead, side-on on the board, at the camera once he's home
      let goal = AHEAD + (SIDE_ON - AHEAD) * boardK - dir * 0.5 + Math.sin(t * 1.55) * 0.09 * boardK;
      if (s.grind) goal = SIDE_ON - 0.5;
      if (s.finished) goal = 0.4;
      yaw += (goal - yaw) * Math.min(1, dt * 12);

      // flips and spins run the length of the air; a roll is one quick turn
      const airK = s.air && !flying ? clamp(s.airT / (s.launched ? 58 : s.sneak > 0 ? 48 : 36)) : 0;
      flipX = 0; flipY = 0;
      if (airK > 0 && trick === 1) flipX = ease(airK) * TAU;
      if (airK > 0 && trick === 2) flipY = ease(airK) * TAU;
      if (airK > 0 && trick === 5) flipY = Math.sin(airK * Math.PI) * Math.PI * 0.5;
      if (rollT >= 0) flipX = ease(clamp(rollT / 0.58)) * TAU;
      spin.rotation.y = yaw + flipY + (running ? sn * 0.07 : 0);

      leanZ += ((boarding ? -clamp(Math.abs(dir) * 1.3) * Math.sign(dir) * 0.62 + sway * 0.06 : -dir * 0.42) - leanZ) * (boarding ? k16 : k10);
      const tilt = flying ? -1.05 : boarding && s.air ? clamp(s.vy * 2.1, -0.32, 0.42) - (s.slam ? 0.35 : 0) : boarding && s.gk === 1 ? 0.24 : s.air ? clamp(-s.vy * 0.9, -0.2, 0.2) - (s.slam ? 0.4 : 0) : boarding ? -0.04 : -0.17 - speedK * 0.08;
      pitch += (tilt - pitch) * k10;
      if (s.dead) {
        crashT += dt;
        const f = clamp(crashT * 2.6);
        lean.rotation.set(-1.42 * ease(f), 0, 0); // flat on his face in the snow
        rider.position.set(px, py + RISE + Math.sin(f * Math.PI) * 0.8 + 0.3 * ease(f), 0.9 * f);
      } else {
        lean.rotation.set(s.finished ? 0 : pitch, 0, leanZ + Math.sin(t * 28) * 0.26 * wobble);
        rider.position.set(px, py + RISE + boardK * (0.11 + Math.sin(t * 4.6) * 0.025) + (s.finished && !s.air ? Math.abs(Math.sin(t * 6)) * 0.4 : 0), 0);
      }
      // a flip goes over his nose on foot, and over the board's nose on the board, whichever way he stands
      const face = spin.rotation.y;
      if (on) tumble.quaternion.setFromAxisAngle(axis.set(-1, 0, 0).applyAxisAngle(UP, -face), flipX); else tumble.rotation.set(flipX, 0, 0);
      const curl = rollT >= 0 ? Math.sin(clamp(rollT / 0.58) * Math.PI) : 0, low = s.duckT > 0 && rollT < 0 && !s.air && !boarding ? 0.42 : 0, bend = boardK * (s.grind ? 0.16 : 0.07 + pump * 0.022 + Math.abs(carve) * 0.16), sq = squash;
      const sy = Math.max(0.45, 1 - sq * 0.42 - curl * 0.34 - low - bend - layK * 0.1), sx = 1 + sq * 0.26 + curl * 0.1 + low * 0.3 + bend * 0.3;
      body.scale.set(sx, sy, sx);
      tumble.position.y = MID * sy;
      body.position.y = -MID * sy + (running ? Math.abs(sn) * 0.11 : boardK * 0.12);
      body.quaternion.setFromAxisAngle(axis.set(1, 0, 0).applyAxisAngle(UP, -face), layK * 1.22);

      const kick = kickT >= 0 ? ease(kickT / 0.45) * TAU : trick === 4 && airK > 0 ? ease(clamp(airK * 1.35)) * TAU : 0;
      board.scale.setScalar(lostT >= 0 ? 1 : Math.max(0.01, boardK));
      if (lostT >= 0) { // tumbling away over the wall
        board.visible = true;
        board.position.set(0, -MID + Math.sin(clamp(lostT / 0.9) * Math.PI) * 1.8, 0).add(axis.set(lostT * 5 * (px > 0 ? 1 : -1), 0, lostT * 2).applyAxisAngle(UP, -face));
        board.rotation.set(lostT * 9, -face + lostT * 6, lostT * 4, 'YXZ');
      } else {
        board.visible = boardK > 0.05 && (s.board <= 0 || s.board >= 150 || Math.floor(t * 10) % 2 === 0); // blinks when it's about to go
        board.position.set(0, -MID * sy + (trick === 4 && airK > 0 ? -0.12 * Math.sin(airK * Math.PI) : 0), 0);
        board.rotation.set(0, -yaw + (s.grind ? Math.PI / 2 : -carve * 0.5) + (trick === 6 ? Math.sin(airK * Math.PI) * 0.6 : 0), kick, 'YXZ'); // down the line, nose into the turn; across a rail
      }
      const sneak = s.sneak > 0 && (s.sneak > 150 || Math.floor(t * 10) % 2 === 0);
      shoes.forEach((g, i) => { g.visible = sneak; g.rotation.x = (i ? -1 : 1) * swing.value.x; });
      pack.visible = jetK > 0.05;
      pack.scale.setScalar(Math.min(1, jetK * 1.4));
      flames.forEach((f, i) => { const k = 0.8 + Math.sin(t * 47 + i * 2) * 0.25; f.scale.y = (i % 2 ? 0.42 : 0.7) * k; f.position.y = -0.33 - f.scale.y / 2; });
      field.visible = s.magnet > 0;
      field.position.y = 0.5 + Math.sin(t * 7) * 0.3;
      field.scale.setScalar(1 + Math.sin(t * 8) * 0.08);
      rider.visible = !(s.inv > 0 && !s.dead && Math.floor(t * 18) % 2 === 0 && !flying);

      const gh = s.air ? s.gh : py;
      shadow.visible = !flying || py < 8;
      shadow.position.set(px, gh + (gh > 0.05 ? 0.09 : 0.17), rider.position.z);
      const h = Math.max(0, py - gh);
      shadow.scale.set(1 / (1 + h * 0.3) + boardK * 0.2, 1, 1 / (1 + h * 0.3) + boardK * 0.7);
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
