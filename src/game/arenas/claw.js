// THE GIANT CLAW: a four-and-a-half-metre claw machine in the middle of the
// Arena District's plaza, full of plushies. 15 ❄ a go: steer the claw (WASD or
// arrows), drop it (SPACE), and if it grips, watch it carry the prize to
// the chute. Rarer plushies are harder to grip and likelier to slip.
// What you win is yours: the rarest plush you own follows Lofi round the
// Den, and every plush can be claimed on Sui as a collectible you can keep
// or trade (fun.onPrize hands it to the Sui layer).
import { goldChime, fanfare, buzz, pop, thud, tick } from '../fun/audio.js';
import { bakeStatic } from '../fun/util.js';

export const PLUSH = [
  { name: 'Penguin Plush', rarity: 'Common', color: '#8a93a8', grip: 0.95, slip: 0.03, h: 0.55 },
  { name: 'Mini Yeti Plush', rarity: 'Uncommon', color: '#2aa860', grip: 0.85, slip: 0.06, h: 0.62 },
  { name: 'Reindeer Plush', rarity: 'Rare', color: '#1f7fc0', grip: 0.7, slip: 0.1, h: 0.65 },
  { name: 'Santa Lofi Plush', rarity: 'Epic', color: '#9a5ce0', grip: 0.5, slip: 0.15, h: 0.72 },
  { name: 'Golden Lofi Plush', rarity: 'Legendary', color: '#e6a400', grip: 0.32, slip: 0.22, h: 0.78 },
];
const REFILL = [50, 28, 14, 6, 2]; // odds of each kind when a won plush is replaced
const START = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4]; // the first pile: a full machine
const COST = 15, HOLDER_COST = 10; // $LOFI and Mystic Yeti holders (read on mainnet) get a cheaper go
const HALF = 1.05; // the box's inside half-width
const FLOOR = 1.02, REST = 3.5; // the pile's floor and the claw's resting height
const CHUTE = [-0.78, 0.78]; // front-left corner, as you face the machine
const AIM_TIME = 15;
const CLAW = 1.35; // the claw's size: hub to prong tips is 0.32 m at 1
const TIP = 0.32 * CLAW;

export function createClaw(ctx, games, { center, yaw = Math.PI, input, enter, leave }) {
  const { THREE, scene, player, sources, economy } = { ...ctx, economy: ctx.fun.economy };
  const st = economy.st;
  st.plush ??= [0, 0, 0, 0, 0];
  const cost = () => (ctx.fun.onchain?.holder || ctx.fun.onchain?.mystic ? HOLDER_COST : COST); // $LOFI or Mystic Yeti holders

  // ------------------------------------------------ the machine
  const machine = new THREE.Group();
  machine.position.set(center[0], 0, center[1]);
  machine.rotation.y = yaw; // its front (+z) faces this way (north, towards the gate, by default)
  scene.add(machine);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, flatShading: true, ...o });
  const red = mat(0xd8283a), gold = mat(0xffc83a, { metalness: 0.5, roughness: 0.35 }), dark = mat(0x1b2336);
  const box = (w, h, d, m, x, y, z, parent = machine) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    parent.add(b);
    return b;
  };
  box(3, 1, 3, red, 0, 0.5, 0);
  box(3.08, 0.1, 3.08, gold, 0, 1.02, 0);
  box(0.62, 0.5, 0.06, dark, CHUTE[0], 0.42, 1.51); // the prize door
  box(2.62, 0.04, 2.62, mat(0x7a2a8a), 0, 1.0, 0); // velvet floor
  for (const [x, z] of [[-1.38, -1.38], [1.38, -1.38], [-1.38, 1.38], [1.38, 1.38]]) box(0.16, 2.9, 0.16, gold, x, 2.5, z);
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false });
  for (const [w, x, z, ry] of [[2.76, 0, 1.38, 0], [2.76, 0, -1.38, 0], [2.76, 1.38, 0, Math.PI / 2], [2.76, -1.38, 0, Math.PI / 2]]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.9), glass);
    pane.position.set(x, 2.5, z);
    pane.rotation.y = ry;
    machine.add(pane);
  }
  // behind the pile, a starry night panel, so you look at the prizes and not through the machine at the plaza
  const back = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#1a2c6e'); sky.addColorStop(1, '#5a2a8a');
    g.fillStyle = sky; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 60; k++) { g.fillStyle = k % 5 ? '#cfe3ff' : '#ffd25a'; const r = k % 7 ? 1.5 : 3; g.fillRect((k * 97) % 256, 40 + ((k * 61) % 216), r, r); }
    g.font = '700 30px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.fillStyle = '#ffd25a';
    g.fillText('❄ WIN A PLUSH ❄', 128, 30); // up top: the pile hides the bottom
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(2.72, 2.86), new THREE.MeshBasicMaterial({ map: t, color: 0xb8b8b8 }));
  })();
  back.position.set(0, 2.48, -1.34);
  machine.add(back);
  // light strips along the top inside, front and back
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false });
  for (const z of [1.22, -1.22]) box(2.6, 0.05, 0.08, glow, 0, 3.9, z).castShadow = false;
  // the console out front: a joystick and a big red button that move as you play
  box(1.7, 0.3, 0.7, dark, 0.22, 0.85, 1.82);
  box(1.76, 0.05, 0.76, gold, 0.22, 1.02, 1.82);
  const stick = new THREE.Group();
  stick.position.set(-0.22, 1.05, 1.86);
  stick.userData.dynamic = true;
  machine.add(stick);
  box(0.035, 0.3, 0.035, mat(0xd8dde6, { metalness: 0.6, roughness: 0.3 }), 0, 0.15, 0, stick);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), mat(0xe0283a, { flatShading: false, roughness: 0.3 }));
  ball.position.y = 0.32;
  ball.castShadow = true;
  stick.add(ball);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 20), new THREE.MeshStandardMaterial({ color: 0xff3a4e, emissive: 0x7a0010, roughness: 0.4 }));
  button.position.set(0.62, 1.07, 1.86);
  button.userData.dynamic = true;
  machine.add(button);
  // the chute: a clear box in the corner the prizes drop into
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.7, 0.62), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false }));
  chute.position.set(CHUTE[0], FLOOR + 0.35, CHUTE[1]);
  machine.add(chute);
  // the header: a lit sign and a row of bulbs that chase round it
  box(3.1, 0.7, 3.1, red, 0, 4.3, 0);
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 112;
  const sg = signCanvas.getContext('2d');
  sg.fillStyle = '#1b2336';
  sg.fillRect(0, 0, 512, 112);
  sg.font = '700 64px "Pixelify Sans", monospace';
  sg.textAlign = 'center';
  sg.textBaseline = 'middle';
  sg.fillStyle = '#ffd25a';
  sg.fillText('GIANT CLAW', 256, 50);
  sg.font = '600 24px "Pixelify Sans", monospace';
  sg.fillStyle = '#cfe3ff';
  sg.fillText(`${COST} ❄ A GO · WIN A PLUSH`, 256, 94);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.57), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
  sign.position.set(0, 4.3, 1.56);
  machine.add(sign);
  const bulbs = [];
  for (let k = 0; k < 24; k++) {
    const side = Math.floor(k / 6), u = ((k % 6) + 0.5) / 6 * 3 - 1.5;
    const pos = [[u, 1.56], [1.56, -u], [-u, -1.56], [-1.56, u]][side];
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false }));
    b.position.set(pos[0], 4.68, pos[1]);
    b.userData.dynamic = true; // they chase round the top
    machine.add(b);
    bulbs.push(b);
  }
  ctx.addCollider?.(center[0], center[1], 1.7);

  // the gantry and the claw: a hub on a cable with three hinged prongs
  const rail = box(2.7, 0.06, 0.08, dark, 0, 3.86, 0);
  const claw = new THREE.Group();
  machine.add(claw);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), dark);
  machine.add(cable);
  rail.userData.dynamic = claw.userData.dynamic = cable.userData.dynamic = true;
  claw.scale.setScalar(CLAW);
  box(0.24, 0.14, 0.24, gold, 0, 0, 0, claw);
  const prongs = [0, 1, 2].map((k) => {
    const hinge = new THREE.Group();
    hinge.rotation.y = (k / 3) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.position.set(0.1, -0.05, 0);
    const finger = box(0.05, 0.42, 0.05, gold, 0, -0.21, 0, arm);
    box(0.05, 0.05, 0.14, gold, 0, -0.42, -0.05, arm).rotation.y = Math.PI / 2;
    finger.castShadow = false;
    hinge.add(arm);
    claw.add(hinge);
    return arm;
  });
  const setOpen = (k) => prongs.forEach((a) => (a.rotation.z = 0.15 + k * 0.55));

  // ------------------------------------------------ the plushies
  const protos = [];
  const fit = (src, h) => {
    const g = new THREE.Group(), o = src.clone();
    g.add(o);
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o), size = b.getSize(new THREE.Vector3());
    const k = h / Math.max(size.y, 1e-3);
    o.scale.multiplyScalar(k);
    g.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(o);
    o.position.sub(new THREE.Vector3((b2.min.x + b2.max.x) / 2, b2.min.y, (b2.min.z + b2.max.z) / 2));
    o.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return g;
  };
  // the yetis are Lofi's own model with a plush-coloured (or gold) material
  const repaint = (src, opts) => {
    const o = src.clone(true);
    o.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ vertexColors: !!m.geometry.attributes.color, roughness: 0.85, ...opts }); });
    return o;
  };
  const fallback = (color) => new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat(color));
  const ready = Promise.all([
    ctx.loadGLB('animals/penguin.glb').then((g) => g.scene).catch(() => fallback(0x2b2f3a)),
    ctx.loadGLB('lofi.glb').then((g) => repaint(g.scene, { color: 0xffc6e8 })).catch(() => fallback(0xffc6e8)),
    Promise.resolve(sources.reindeer_fawn || fallback(0xa0703a)),
    Promise.resolve(ctx.santaGltf ? repaint(ctx.santaGltf.scene, {}) : fallback(0xd8283a)),
    ctx.loadGLB('lofi.glb').then((g) => repaint(g.scene, { vertexColors: false, color: 0xffcf40, metalness: 0.25, roughness: 0.32, emissive: 0x8a5a00 })).catch(() => fallback(0xffc83a)),
  ]).then((srcs) => srcs.forEach((s, k) => (protos[k] = fit(s, PLUSH[k].h))));

  const pile = [];
  const freeSpot = () => {
    for (let tries = 0; tries < 40; tries++) {
      const x = (Math.random() * 2 - 1) * (HALF - 0.2), z = (Math.random() * 2 - 1) * (HALF - 0.2);
      if (Math.hypot(x - CHUTE[0], z - CHUTE[1]) < 0.62) continue;
      if (pile.every((p) => Math.hypot(p.x - x, p.z - z) > 0.4 || tries > 30)) return [x, z];
    }
    return [0.3, -0.3];
  };
  const addPlush = (kind, at) => {
    const [x, z] = at || freeSpot();
    const obj = protos[kind].clone();
    obj.position.set(x, FLOOR, z);
    obj.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.4);
    obj.userData.dynamic = true; // the claw picks it up
    machine.add(obj);
    const p = { kind, obj, x, z };
    pile.push(p);
    return p;
  };
  ready.then(() => START.forEach((k) => addPlush(k, k === 4 ? [0.82, -0.82] : null))); // the legendary sits in the far corner
  const rollKind = () => {
    let r = Math.random() * REFILL.reduce((a, b) => a + b, 0);
    for (let k = 0; k < REFILL.length; k++) if ((r -= REFILL[k]) < 0) return k;
    return 0;
  };

  // ------------------------------------------------ your plush pet
  let pet = null, petKind = -1;
  const petPos = new THREE.Vector3();
  const choosePet = () => {
    const best = st.plush.reduce((b, n, k) => (n > 0 ? k : b), -1);
    if (best === petKind || !protos[best]) return;
    if (pet) scene.remove(pet);
    petKind = best;
    pet = protos[best].clone();
    pet.scale.multiplyScalar(1.15);
    petPos.copy(player.pos);
    scene.add(pet);
  };
  ready.then(choosePet);

  // ------------------------------------------------ a go on the claw
  let state = 'idle', t0 = 0, shotT = 0, cx = CHUTE[0], cz = CHUTE[1], cy = REST, held = null, plan = null, prize = -1;
  const fx = Math.sin(yaw), fz = Math.cos(yaw); // the way the front faces
  const front = [center[0] + fx * 2.4, center[1] + fz * 2.4];
  const eyeV = new THREE.Vector3(), lookV = new THREE.Vector3();

  games.register({
    id: 'giant-claw', name: 'GIANT CLAW', hint: 'WASD or arrows to move · SPACE to drop',
    duration: 0, countdown: false, lockMove: true,
    reward: () => 0,
    canStart() {
      if (!protos.length || !pile.length) { ctx.toast('GIANT CLAW', 'The plushies are still being stocked. Try again in a moment.', 3); return false; } // never a silent no
      if (economy.spend(cost())) return true;
      ctx.toast('GIANT CLAW', `A go costs <b>${cost()} ❄</b>. Collect snowflakes on the paths and in the minigames, then come back!`, 4);
      buzz();
      return false;
    },
    begin() {
      enter();
      state = 'aim';
      t0 = 0;
      shotT = 0;
      cx = CHUTE[0]; cz = CHUTE[1]; cy = REST;
      held = null;
      prize = -1;
      setOpen(1);
      player.pos.set(front[0] + fz * 2.3 + fx * 0.3, 0, front[1] - fx * 2.3 + fz * 0.3); // beside the camera, not in front of it
      player.yaw = Math.atan2(-fx, -fz);
      economy.popup(`-${cost()} ❄`, [center[0] - 1.5, 2.4, center[1]], 'bad');
    },
    tick(t, dt, api) {
      t0 += dt;
      shotT += dt;
      if (state === 'aim') {
        // facing the machine, A/D slide the claw across and W/S push it in and out
        const sp = 0.9 * dt;
        if (input.held('KeyA') || input.held('ArrowLeft')) cx -= sp;
        if (input.held('KeyD') || input.held('ArrowRight')) cx += sp;
        if (input.held('KeyW') || input.held('ArrowUp')) cz -= sp;
        if (input.held('KeyS') || input.held('ArrowDown')) cz += sp;
        const jx = (input.held('KeyD') || input.held('ArrowRight') ? 1 : 0) - (input.held('KeyA') || input.held('ArrowLeft') ? 1 : 0);
        const jz = (input.held('KeyS') || input.held('ArrowDown') ? 1 : 0) - (input.held('KeyW') || input.held('ArrowUp') ? 1 : 0);
        stick.rotation.set(jz * 0.35, 0, -jx * 0.35);
        cx = Math.max(-HALF + 0.15, Math.min(HALF - 0.15, cx));
        cz = Math.max(-HALF + 0.15, Math.min(HALF - 0.15, cz));
        const left = Math.max(0, AIM_TIME - t0);
        api.status(`⏱ ${Math.ceil(left)} · aim, then SPACE`);
        if (input.pressed('Space') || input.pressed('Enter') || left <= 0) { state = 'drop'; tick(true); }
      } else if (state === 'drop') {
        // down until the prongs meet a plush or the floor
        const under = pile.filter((p) => Math.hypot(p.x - cx, p.z - cz) < 0.32).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0];
        const stop = FLOOR + (under ? PLUSH[under.kind].h + TIP : TIP + 0.1);
        cy -= 1.4 * dt;
        api.status('down it goes…');
        if (cy <= stop) {
          cy = stop;
          state = 'grab';
          t0 = 0;
          thud();
          // will it grip? closer to the middle is better; rarer plushies are slippery
          if (under) {
            const d = Math.hypot(under.x - cx, under.z - cz);
            const p = (1 - (d / 0.32) * 0.7) * PLUSH[under.kind].grip;
            plan = Math.random() < p ? { p: under, slipAt: Math.random() < PLUSH[under.kind].slip ? 0.25 + Math.random() * 0.5 : 2 } : null;
          } else plan = null;
        }
      } else if (state === 'grab') {
        setOpen(Math.max(0, 1 - t0 / 0.4));
        if (t0 > 0.5) {
          if (plan) { held = plan.p; pile.splice(pile.indexOf(held), 1); }
          state = 'lift';
          api.status(held ? 'got one!' : 'nothing…');
        }
      } else if (state === 'lift') {
        cy = Math.min(REST, cy + 1.2 * dt);
        if (cy >= REST) { state = 'carry'; t0 = 0; plan && (plan.from = [cx, cz]); }
      } else if (state === 'carry') {
        // back to the chute; a slippery prize may drop on the way
        const from = plan?.from || [cx, cz];
        const L = Math.hypot(CHUTE[0] - from[0], CHUTE[1] - from[1]) || 1e-3, k = Math.min(1, (t0 * 0.9) / L);
        cx = from[0] + (CHUTE[0] - from[0]) * k;
        cz = from[1] + (CHUTE[1] - from[1]) * k;
        if (held && k >= plan.slipAt) {
          held.fall = { vy: 0 };
          pile.push(held);
          held.x = cx; held.z = cz;
          held = null;
          buzz();
          api.status('oh no, it slipped!');
        }
        if (k >= 1) { state = 'release'; t0 = 0; }
      } else if (state === 'release') {
        setOpen(Math.min(1, t0 / 0.3));
        if (held && !held.fall) { held.fall = { vy: 0, chute: true }; prize = held.kind; }
        if (t0 > 1.1) return 'done';
      }

      // plushies falling (back into the pile, or down the chute)
      for (const p of [...pile, held].filter((q) => q?.fall)) {
        p.fall.vy += 9 * dt;
        p.obj.position.y -= p.fall.vy * dt;
        const floor = p.fall.chute ? 0.2 : FLOOR;
        if (p.obj.position.y <= floor) {
          p.obj.position.y = floor;
          if (p.fall.chute) { machine.remove(p.obj); held = null; }
          p.fall = null;
          pop();
        }
      }
      // draw the claw, its cable and the gantry; a held plush hangs in the prongs
      claw.position.set(cx, cy, cz);
      cable.position.set(cx, (cy + 3.86) / 2, cz);
      cable.scale.y = Math.max(0.01, 3.86 - cy);
      rail.position.z = cz;
      if (held && !held.fall) held.obj.position.set(cx, cy - TIP + 0.02 - PLUSH[held.kind].h, cz);
      for (const p of pile) if (!p.fall) { p.x = p.obj.position.x; p.z = p.obj.position.z; }

      if (state !== 'aim') stick.rotation.set(0, 0, 0);
      button.position.y = state === 'drop' || state === 'grab' ? 1.04 : 1.07;

      api.camera((cam) => {
        // open wide on the whole lit machine, then dolly in to play; the eye drifts after the claw and leans in as it drops
        const k = Math.min(1, shotT / 1.6), e = k * k * (3 - 2 * k);
        const dip = Math.max(0, REST - cy) * 0.18;
        const near = [cx * 0.35, 3.15 - dip, 5.2 - dip * 1.5], far = [0, 3.3, 11.5];
        eyeV.set(far[0] + (near[0] - far[0]) * e, far[1] + (near[1] - far[1]) * e, far[2] + (near[2] - far[2]) * e);
        lookV.set(cx * 0.5 * e, 2.0 + (0.15 - dip) * e, cz * 0.4 * e);
        cam.position.copy(machine.localToWorld(eyeV));
        cam.lookAt(machine.localToWorld(lookV));
      });
    },
    card() {
      if (prize < 0) return { who: 'SO CLOSE!', body: `<div class="big">🫳</div>The claw came up empty. One more go?<div class="earn">${cost()} ❄ a go</div>`, fireworks: false };
      const P = PLUSH[prize];
      return { who: 'YOU WON!', body: `<div class="big">🧸</div><b>${P.name}</b><br><span style="color:${P.color}">${P.rarity.toUpperCase()}</span><div class="earn">${prize === petKind || prize > petKind ? 'It follows you now!' : 'Added to your collection'}</div>` };
    },
    finish() {
      if (prize >= 0) {
        st.plush[prize]++;
        economy.save();
        (prize >= 3 ? goldChime : fanfare)();
        choosePet();
        ctx.fun.onPrize?.({ kind: prize, ...PLUSH[prize] });
        ctx.fun.share?.remember(`I won a ${PLUSH[prize].name}!`, `Just won a ${PLUSH[prize].rarity} ${PLUSH[prize].name} at the Giant Claw in Lofiland`);
        addPlush(rollKind());
      }
      setOpen(1);
      claw.position.set(CHUTE[0], REST, CHUTE[1]);
      leave();
      player.pos.set(front[0], 0, front[1]);
    },
  }, { pos: front, r: 1.5, label: () => `Giant Claw · ${cost()} ❄ a go${cost() < COST ? ' (holder price)' : ''}` });
  bakeStatic(THREE, machine, scene); // the cabinet itself never moves

  return {
    collection: () => st.plush.slice(),
    // ?debug: park the claw over a plush of this kind (to test a win)
    aimAt(kind) { const p = pile.find((q) => q.kind === kind); if (p) { cx = p.x; cz = p.z; } return !!p; },
    update(t, dt) {
      for (const [k, b] of bulbs.entries()) b.material.color.setHex((Math.floor(t * 8) + k) % 4 === 0 ? 0xffffff : k % 2 ? 0xffd25a : 0xff5a6e);
      if (state === 'idle' || state === 'aim') {
        // idle: the claw drifts about as if someone's thinking about it
        if (!games.active) { cx = CHUTE[0] + Math.sin(t * 0.4) * 0.3; cz = CHUTE[1] - 0.4 + Math.cos(t * 0.33) * 0.3; claw.position.set(cx, REST, cz); cable.position.set(cx, (REST + 3.86) / 2, cz); cable.scale.y = 3.86 - REST; rail.position.z = cz; }
      }
      // the pet trots after Lofi and hops when he moves
      if (pet) {
        const behind = new THREE.Vector3(player.pos.x - Math.sin(player.yaw) * 1.1 + Math.cos(player.yaw) * 0.5, 0, player.pos.z - Math.cos(player.yaw) * 1.1 - Math.sin(player.yaw) * 0.5);
        const far = petPos.distanceTo(behind);
        if (far > 25) petPos.copy(behind); // after a teleport, just appear
        petPos.lerp(behind, 1 - Math.exp(-dt * 4));
        pet.position.set(petPos.x, Math.abs(Math.sin(t * 9)) * Math.min(0.18, far * 0.2), petPos.z);
        pet.rotation.y = Math.atan2(player.pos.x - petPos.x, player.pos.z - petPos.z);
      }
      if (state !== 'idle' && !games.active) state = 'idle';
    },
  };
}
