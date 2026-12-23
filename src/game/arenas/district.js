// The Arena District: the walled quarter south of the stage, inside the
// hills, where community arenas live. Eight plots, 16 m square, round the
// Lofi Big Top in the middle; each has an ice wall, a gate onto the nearest
// street, a start pad just inside, and a board at the gate showing its
// top three on Sui. Arenas from registry.js fill the plots in order,
// nearest the district gate first; the rest stand ready as open plots.
// The Giant Claw has its own plaza just inside the gate, on the left.
import { labelSprite, groundRing, instancedFrom, bakeStatic, freeze } from '../fun/util.js';
import * as audio from '../fun/audio.js';
import arenas from './registry.js';
import { createClaw } from './claw.js';
import { STEP, seeded, recorder } from './replay.js';

const DOCS = 'https://github.com/pramadanif/lofiland/blob/main/ARENAS.md';
export const MAX_RADIUS = 7; // the play area inside a plot's wall
export const sizeOf = (spec) => Math.min(MAX_RADIUS, Math.max(3, spec.size || 6));
const GAP = 1.7; // half the gate's opening

// a sign face: the arena's colour, its name and a second line
function signTexture(THREE, { title, line, color }) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(0, 88, 512, 30);
  g.strokeStyle = '#1b2336';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 502, 118);
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  let size = 54;
  g.font = `700 ${size}px "Pixelify Sans", monospace`;
  while (g.measureText(title).width > 470 && size > 24) g.font = `700 ${(size -= 2)}px "Pixelify Sans", monospace`;
  g.fillText(title, 256, 68);
  let small = 21;
  g.font = `600 ${small}px "Pixelify Sans", monospace`;
  while (g.measureText(line).width > 480 && small > 12) g.font = `600 ${(small -= 1)}px "Pixelify Sans", monospace`;
  g.fillStyle = '#ffe9a8';
  g.fillText(line, 256, 110);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// an open plot's floor: a dashed outline and an invitation
function openFloorTexture(THREE, n) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#dcebfa';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#3f8fe0';
  g.lineWidth = 12;
  g.setLineDash([30, 20]);
  g.strokeRect(26, 26, 460, 460);
  g.setLineDash([]);
  g.fillStyle = '#ffc23a'; // a plus to build on
  g.fillRect(238, 96, 36, 120);
  g.fillRect(196, 138, 120, 36);
  g.textAlign = 'center';
  g.fillStyle = '#1f5fb8';
  g.font = '700 62px "Pixelify Sans", monospace';
  g.fillText('YOUR GAME', 256, 296);
  g.fillText('HERE', 256, 356);
  g.fillStyle = '#6f8fb4';
  g.font = '600 30px "Pixelify Sans", monospace';
  g.fillText(`PLOT ${String(n).padStart(2, '0')}`, 256, 420);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDistrict(ctx, games) {
  const { THREE, scene, player, sources, world } = ctx;
  const D = world.district, H = D.plotHalf;

  // arena input: presses are queued between frames and cleared after each tick
  const held = new Set(), pressedKeys = new Set();
  let action = false, active = null;
  addEventListener('keydown', (e) => {
    if (!active) return;
    held.add(e.code);
    if (!e.repeat) pressedKeys.add(e.code);
    if (!e.repeat && (e.code === 'Space' || e.code === 'Enter')) action = true;
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('pointerdown', (e) => { if (active && e.button === 0 && e.target.tagName === 'CANVAS') action = true; });
  const input = {
    pressed(code) {
      if (!code) { const a = action; action = false; return a; }
      const p = pressedKeys.has(code);
      pressedKeys.delete(code);
      return p;
    },
    held: (code) => held.has(code),
  };
  const clearInput = () => { action = false; pressedKeys.clear(); };
  const sfx = { tick: audio.tick, pop: audio.pop, thud: audio.thud, buzz: audio.buzz, chime: audio.chime, goldChime: audio.goldChime, fanfare: audio.fanfare, whoosh: audio.whoosh };
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...o });
  const root = new THREE.Group(); // the district's walls, gates, signs and boards, baked once built
  scene.add(root);
  const box = (w, h, d, m, x, y, z, parent = root) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    parent.add(b);
    return b;
  };
  const red = mat(0xd8283a), gold = mat(0xffc83a, { metalness: 0.4, roughness: 0.4 }), dark = mat(0x1b2336);

  // ------------------------------------------------ the district gate
  {
    const [gx, gz] = D.gate;
    for (const s of [-1, 1]) {
      box(0.9, 4.2, 0.9, red, gx + s * 3.4, 2.1, gz);
      box(1.1, 0.3, 1.1, gold, gx + s * 3.4, 4.35, gz);
    }
    box(7.9, 1.1, 0.5, dark, gx, 4.6, gz);
    const face = new THREE.MeshBasicMaterial({ map: signTexture(THREE, { title: 'ARENA DISTRICT', line: 'community games · scores on Sui', color: '#2c5ea8' }), toneMapped: false });
    for (const s of [-1, 1]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.85), face);
      sign.position.set(gx, 4.6, gz + s * 0.27);
      if (s < 0) sign.rotation.y = Math.PI; // each faces away from the board
      root.add(sign);
    }
    for (const s of [-1, 1]) ctx.addCollider?.(gx + s * 3.4, gz, 0.6);
  }

  // ------------------------------------------------ the Giant Claw's plaza
  const [px, pz] = D.claw.center;
  const plazaRing = groundRing(THREE, D.claw.r, 0xffd25a, 0.14);
  plazaRing.position.set(px, 0.045, pz);
  scene.add(plazaRing);
  const claw = createClaw(ctx, games, { center: D.claw.center, yaw: Math.PI, input, enter: () => { active = { id: 'giant-claw' }; clearInput(); }, leave: () => { active = null; } });

  // ------------------------------------------------ the plots
  const order = [...D.plots].sort((a, b) => a.center[1] - b.center[1] || Math.abs(a.center[0]) - Math.abs(b.center[0]) || b.center[0] - a.center[0]);
  const rows = [...new Set(D.plots.map((p) => p.center[1]))].sort((a, b) => a - b);
  const ice = new THREE.MeshStandardMaterial({ color: 0xcfeaff, roughness: 0.3, flatShading: true });
  const wallBlocks = [];
  const boards = [];
  const runs = {}; // the last verified round per arena, for the score server to replay

  order.forEach((plot, i) => {
    const [cx, cz] = plot.center, n = i + 1, spec = arenas[i];
    // the gate faces the nearest street: the first row's south side, the others' north side
    const dir = plot.center[1] === rows[0] ? 1 : -1;
    const ez = cz + dir * H; // the gate's edge
    const color = spec ? spec.color : '#d8860f';

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * H - 0.6, 2 * H - 0.6).rotateX(-Math.PI / 2).rotateY(dir > 0 ? 0 : Math.PI), // reads from its gate
      spec ? new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.ground || '#e9f0f8'), roughness: 1 }) : new THREE.MeshStandardMaterial({ map: openFloorTexture(THREE, n), roughness: 1 }));
    floor.position.set(cx, 0.022, cz);
    floor.receiveShadow = true;
    root.add(floor);

    // the wall: ice blocks round the edge, open at the gate
    for (let k = -H + 0.5; k <= H - 0.5; k += 1) {
      for (const z of [cz - H, cz + H]) if (Math.abs(z - ez) > 0.01 || Math.abs(k) > GAP) wallBlocks.push([cx + k, z]);
      wallBlocks.push([cx - H, cz + k], [cx + H, cz + k]);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wallBlocks.push([cx + sx * H, cz + sz * H]); // corners
    // colliders: the far side and both flanks whole, the gate side in two halves
    const far = cz - dir * H;
    ctx.addCollider?.(cx - H, far, 0.4, cx + H, far);
    ctx.addCollider?.(cx - H, cz - H, 0.4, cx - H, cz + H);
    ctx.addCollider?.(cx + H, cz - H, 0.4, cx + H, cz + H);
    ctx.addCollider?.(cx - H, ez, 0.4, cx - GAP, ez);
    ctx.addCollider?.(cx + GAP, ez, 0.4, cx + H, ez);

    // gate posts and the sign
    const c = new THREE.Color(color).getHex();
    for (const s of [-1, 1]) {
      box(0.5, 2.9, 0.5, mat(c), cx + s * (GAP + 0.25), 1.45, ez);
      box(0.6, 0.3, 0.6, gold, cx + s * (GAP + 0.25), 3.0, ez);
    }
    const face = new THREE.MeshBasicMaterial({ map: signTexture(THREE, spec ? { title: spec.name, line: `by ${spec.author} · plot ${String(n).padStart(2, '0')}`, color } : { title: `PLOT ${String(n).padStart(2, '0')} · OPEN`, line: 'your game, your sign, your board', color }), toneMapped: false });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), face);
    sign.position.set(cx, 3.4, ez + dir * 0.02);
    sign.rotation.y = dir > 0 ? 0 : Math.PI; // readable from the street
    root.add(sign);
    box(4.4, 1.15, 0.12, dark, cx, 3.4, ez - dir * 0.05);

    const pad = [cx, ez - dir * 1.8]; // just inside the gate
    if (!spec) {
      ctx.interact({ pos: [cx, ez + dir * 0.8], r: 1.6, label: () => (games.active ? null : `Plot ${String(n).padStart(2, '0')} is open · build an arena ↗`), act: () => {
        ctx.toast('ARENA DISTRICT', `Plot ${String(n).padStart(2, '0')} is waiting for an arena. One file and one line in the registry, and yours stands here with a leaderboard on Sui. Opening the guide…`, 5);
        window.open(DOCS, '_blank', 'noopener');
      } });
      return;
    }

    // the start pad, and the arena's stage in the middle of the plot
    const ring = groundRing(THREE, 0.9, 0xffd25a, 0.16);
    ring.position.set(pad[0], 0.05, pad[1]);
    scene.add(ring);
    const stage = new THREE.Group();
    stage.position.set(cx, 0, cz);
    scene.add(stage);
    const R = sizeOf(spec);
    // a community arena that throws never takes the Den down with it: its
    // plot shows OUT OF ORDER and everything else plays on
    let round;
    // a verified arena gets a seed from the score server before its round (fetched as
    // Lofi nears the start pad), runs on a fixed step and has its inputs recorded
    let rng = seeded(Date.now()), seed = null, fetching = false, rec = null, acc = 0, live = input;
    const arenaInput = { pressed: (c) => live.pressed(c), held: (c) => live.held(c) };
    const fetchSeed = () => {
      if (!spec.verify || fetching || (seed && seed.expires - Date.now() > 60_000)) return;
      fetching = true;
      fetch('/api/round', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ arena: spec.id }) })
        .then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) seed = j; }).catch(() => {}).finally(() => { fetching = false; });
    };
    const outOfOrder = (e) => {
      console.error(`Arena "${spec.id}" is out of order:`, e);
      round = null;
      stage.clear();
      const note = labelSprite(THREE, `${spec.name}: OUT OF ORDER`, { w: 5, color: '#ffb3b3' });
      note.position.set(0, 2.2, 0);
      stage.add(note);
    };
    try { round = spec.setup({ THREE, stage, radius: R, center: [cx, cz], player, models: sources, util: { instancedFrom, groundRing, labelSprite }, sfx, input: arenaInput, random: () => rng() }); } catch (e) { outOfOrder(e); }

    // the board at the gate: this arena's top three on Sui
    const bc = document.createElement('canvas');
    bc.width = 256;
    bc.height = 192;
    const btex = new THREE.CanvasTexture(bc);
    btex.colorSpace = THREE.SRGBColorSpace;
    const bx = cx + GAP + 2.2, bz = ez + dir * 0.9;
    box(0.14, 1.4, 0.14, dark, bx, 0.7, bz);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: btex, toneMapped: false }));
    board.position.set(bx, 1.75, bz + dir * 0.03);
    board.rotation.y = dir > 0 ? 0 : Math.PI;
    root.add(board);
    box(1.7, 1.3, 0.08, dark, bx, 1.75, bz - dir * 0.02);
    const drawBoard = (top) => {
      const g = bc.getContext('2d');
      g.fillStyle = '#0d1630';
      g.fillRect(0, 0, 256, 192);
      g.fillStyle = color;
      g.fillRect(0, 0, 256, 34);
      g.fillStyle = '#fff';
      g.font = '700 18px "Pixelify Sans", monospace';
      g.textAlign = 'center';
      g.fillText('TOP 3 ON SUI', 128, 24);
      g.textAlign = 'left';
      g.font = '600 19px "Pixelify Sans", monospace';
      if (!top) { g.fillStyle = '#8a93a8'; g.fillText('loading…', 18, 80); }
      else if (!top.length) { g.fillStyle = '#cfe3ff'; g.fillText('No scores yet.', 18, 76); g.fillText('Be the first!', 18, 104); }
      else top.slice(0, 3).forEach((e, k) => {
        g.fillStyle = ['#ffd25a', '#dfe6f0', '#e8a86a'][k];
        g.fillText(`${k + 1}. ${e.player.slice(0, 6)}…${e.player.slice(-4)}`, 14, 72 + k * 40);
        g.textAlign = 'right';
        g.fillText(String(e.score), 242, 72 + k * 40);
        g.textAlign = 'left';
      });
      btex.needsUpdate = true;
    };
    drawBoard(null);
    boards.push({ slug: spec.id, at: [cx, cz], draw: drawBoard, next: 0, pad, fetchSeed });

    games.register({
      id: spec.id, name: spec.name, hint: spec.hint, duration: spec.duration, lockMove: spec.lockMove, maxScore: spec.maxScore,
      reward: spec.reward,
      resultText: () => spec.name,
      canStart() {
        if (round) return true;
        ctx.toast('ARENA DISTRICT', `${spec.name} is out of order for now. Its builder has been told in the console.`, 4);
        return false;
      },
      begin(api) {
        if (!round) return;
        active = spec;
        clearInput();
        player.pos.set(cx, 0, cz + dir * Math.min(3, R - 1));
        player.yaw = dir > 0 ? Math.PI : 0;
        if (!spec.lockMove) api.clamp({ center: [cx, cz], r: R - 0.3 });
        rec = null;
        live = input;
        if (spec.verify) {
          const fresh = seed && seed.expires - Date.now() > 5000;
          const s = fresh ? seed : { seed: (Math.random() * 2 ** 32) >>> 0 };
          rng = seeded(s.seed);
          rec = recorder(input);
          rec.run = fresh ? { arena: spec.id, seed: s.seed, expires: s.expires, token: s.token } : null; // no server seed: still plays, can't be verified
          seed = null;
          live = rec.input;
          acc = 0;
        }
        try { round.begin(api); } catch (e) { outOfOrder(e); }
        ctx.cameraBehind();
        // a free-walking arena that leaves the camera alone: straight behind Lofi would sit just
        // outside the gate, under the plot's sign, so look down over the gate from inside the wall
        if (!spec.lockMove && !ctx.fun.camHold) {
          ctx.camera.position.set(player.pos.x, player.y + 6.4, player.pos.z + dir * 3.5);
          ctx.controls.update();
        }
      },
      tick(t, dt, api) {
        if (!round) return 'done';
        let r;
        try {
          if (!rec) r = round.tick(t, dt, api);
          else if (!api.playing) r = round.tick(t, 0, api); // the countdown: drawn, but nothing moves
          else {
            // fixed steps, each with its tick number on every press, so the server can replay it
            acc += Math.min(dt, 0.25);
            while (acc >= STEP && r !== 'done') {
              acc -= STEP;
              rec.beforeTick(held);
              r = round.tick(rec.rec.ticks * STEP, STEP, api);
              rec.afterTick();
            }
          }
        } catch (e) { outOfOrder(e); r = 'done'; }
        clearInput();
        return r;
      },
      finish() {
        try { round?.finish(); } catch (e) { outOfOrder(e); }
        if (rec?.run) runs[spec.id] = { ...rec.run, ticks: rec.rec.ticks, presses: rec.rec.presses, held: rec.rec.held };
        else if (spec.verify) delete runs[spec.id];
        rec = null;
        live = input;
        active = null;
        player.pos.set(pad[0], 0, pad[1]);
        for (const b of boards) if (b.slug === spec.id) b.next = performance.now() + 4000; // the board catches up with a new score
      },
    }, { pos: pad, r: 1.2 });
  });

  // all the walls as one instanced mesh
  const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.1, 0.6), ice, wallBlocks.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  wallBlocks.forEach(([x, z], k) => {
    const alongX = order.some((p) => Math.abs(Math.abs(z - p.center[1]) - H) < 0.01 && Math.abs(x - p.center[0]) <= H);
    M.compose(new THREE.Vector3(x, 0.55, z), Q.setFromAxisAngle(Y, alongX ? 0 : Math.PI / 2), new THREE.Vector3(1, 0.9 + ((k * 7) % 4) * 0.06, 1));
    wall.setMatrixAt(k, M);
  });
  wall.castShadow = wall.receiveShadow = true;
  scene.add(wall);
  freeze(wall);
  bakeStatic(THREE, root, scene);

  return {
    claw,
    plots: order.map((p, i) => ({ n: i + 1, center: p.center, arena: arenas[i] || null })),
    refreshBoard(slug) { for (const b of boards) if (!slug || b.slug === slug) b.next = 0; },
    runOf: (slug) => runs[slug] || null,
    update(t, dt) {
      claw.update(t, dt);
      plazaRing.material.opacity = 0.35 + Math.sin(t * 2) * 0.15;
      // keep the boards near Lofi fresh (every 45 s) without asking the chain for all of them
      const now = performance.now();
      for (const b of boards) if (Math.hypot(player.pos.x - b.pad[0], player.pos.z - b.pad[1]) < 7) b.fetchSeed();
      for (const b of boards) {
        if (now < b.next || Math.hypot(player.pos.x - b.at[0], player.pos.z - b.at[1]) > 40 || !ctx.fun.onchain) continue;
        b.next = now + 45_000;
        ctx.fun.onchain.board(b.slug).then((r) => b.draw(r ? r.top : [])).catch(() => {});
      }
    },
  };
}

