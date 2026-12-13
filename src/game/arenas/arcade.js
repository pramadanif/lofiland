// The Community Arcade: a round plaza in front of the grandstand with one
// cabinet per community arena (registry.js). A cabinet is a portal: press E
// and Lofi is carried off to that arena's own pocket of snowfield beyond
// the hills, as big as the arena asks for (up to 24 m across each way), and
// the round runs through the same runner as the Den's own minigames
// (countdown, timer, combos, rewards, best scores). Empty slots invite
// players to build the next one.
import { labelSprite, groundRing, instancedFrom } from '../fun/util.js';
import * as audio from '../fun/audio.js';
import arenas from './registry.js';
import { createClaw } from './claw.js';

// center: the plaza; rim: where the cabinets stand; clear: props inside
// this radius are left out of the Den (engine.js)
export const ARCADE = { center: [18.5, 32.6], rim: 4.2, clear: 5.6 };
// pocket arenas: two columns out on the flat snow past the hills (which end
// at x = ±56), 60 m apart, so even the biggest arenas never touch
const pocket = (i) => [i % 2 ? -120 : 120, -60 + Math.floor(i / 2) * 60];
export const sizeOf = (spec) => Math.min(24, Math.max(4, spec.size || 8));
const DOCS = 'https://github.com/pramadanif/lofiglow/blob/main/ARENAS.md';
const SLOTS = 7; // cabinets fit on the arc; more arenas than this wait for a bigger arcade

function screenTexture(THREE, { title, line, color }) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1630';
  g.fillRect(0, 0, 256, 192);
  // scanlines and a frame in the cabinet's colour
  g.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 192; y += 4) g.fillRect(0, y, 256, 2);
  g.strokeStyle = color;
  g.lineWidth = 8;
  g.strokeRect(6, 6, 244, 180);
  g.textAlign = 'center';
  g.fillStyle = '#ffd25a';
  g.font = '700 30px "Pixelify Sans", monospace';
  let size = 30;
  while (g.measureText(title).width > 220 && size > 14) g.font = `700 ${(size -= 2)}px "Pixelify Sans", monospace`;
  g.fillText(title, 128, 84);
  g.fillStyle = '#cfe3ff';
  g.font = '600 18px "Pixelify Sans", monospace';
  g.fillText(line, 128, 136);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function cabinet(THREE, { color, title, line }) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b2336, roughness: 0.7, flatShading: true });
  const box = (w, h, d, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    m.castShadow = true;
    g.add(m);
    return m;
  };
  box(0.9, 1.75, 0.7, body, 0, 0.875, 0);
  box(0.96, 0.08, 0.76, dark, 0, 1.79, 0);
  box(0.78, 0.62, 0.05, dark, 0, 1.3, 0.34);
  // the screen glows (no tone mapping) so it reads at dusk and from afar
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.52), new THREE.MeshBasicMaterial({ map: screenTexture(THREE, { title, line, color: `#${new THREE.Color(color).getHexString()}` }), toneMapped: false }));
  screen.position.set(0, 1.3, 0.37);
  g.add(screen);
  // marquee, control deck, stick and buttons
  const marquee = box(0.9, 0.22, 0.12, new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false }), 0, 1.68, 0.3);
  box(0.9, 0.08, 0.36, dark, 0, 0.92, 0.48, -0.35);
  const stick = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe0283a, roughness: 0.4 }));
  stick.position.set(-0.2, 1.03, 0.5);
  g.add(stick);
  for (const [x, col] of [[0.08, 0xffd25a], [0.2, 0x5fc0f0]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
    b.position.set(x, 0.99, 0.5);
    b.rotation.x = -0.35;
    g.add(b);
  }
  return { group: g, marquee };
}

export function createArcade(ctx, games) {
  const { THREE, scene, player, sources, fun } = ctx;
  const [cx, cz] = ARCADE.center;
  // the minimap and the area tag only know the Den; hide them in a pocket
  const denOnly = ['mapWrap', 'areaTag'].map((id) => document.getElementById(id)).filter(Boolean);
  const inPocket = (on) => {
    fun.pocket = on;
    for (const el of denOnly) el.style.visibility = on ? 'hidden' : '';
  };

  // the plaza: packed snow, a gold ring round it, the sign high over the Giant Claw
  const floor = new THREE.Mesh(new THREE.CircleGeometry(ARCADE.rim + 1.1, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfd9e6, roughness: 1 }));
  floor.position.set(cx, 0.025, cz);
  floor.receiveShadow = true;
  const ring = groundRing(THREE, ARCADE.rim + 1.1, 0xffd25a, 0.12);
  ring.position.set(cx, 0.045, cz);
  const sign = labelSprite(THREE, 'COMMUNITY ARCADE', { w: 4.6 });
  sign.position.set(cx, 5.8, cz);
  scene.add(floor, ring, sign);

  // a pocket arena's set: a floor of packed snow, a ring of ice blocks at
  // its edge, pines beyond, and the arena's name over the far side
  const ice = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, roughness: 0.3, transparent: true, opacity: 0.85, flatShading: true });
  const pines = ['snow_pine_large', 'snow_pine_medium', 'snow_pine_small'].filter((k) => sources[k]);
  const buildPocket = (spec, [px, pz]) => {
    const R = sizeOf(spec), set = new THREE.Group();
    set.position.set(px, 0, pz);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(R + 2.5, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.ground || '#dfe8f3'), roughness: 1 }));
    pad.position.y = 0.02;
    pad.receiveShadow = true;
    const edge = groundRing(THREE, R, new THREE.Color(spec.color).getHex(), 0.14);
    set.add(pad, edge);
    const n = Math.round((R + 1.4) * 2 * Math.PI / 1.6), block = new THREE.BoxGeometry(0.9, 1, 0.9);
    const blocks = new THREE.InstancedMesh(block, ice, n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, h = 0.6 + ((k * 7) % 5) * 0.18;
      M.compose(new THREE.Vector3(Math.cos(a) * (R + 1.4), h / 2, Math.sin(a) * (R + 1.4)), Q.setFromAxisAngle(Y, -a), new THREE.Vector3(1, h, 1));
      blocks.setMatrixAt(k, M);
    }
    blocks.castShadow = true;
    set.add(blocks);
    for (let k = 0; k < 14 && pines.length; k++) {
      const a = (k / 14) * Math.PI * 2 + 0.2, d = R + 5 + (k % 3) * 2.5;
      const p = sources[pines[k % pines.length]].clone();
      p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      set.add(p);
    }
    const title = labelSprite(THREE, spec.name, { w: 5 });
    title.position.set(0, 4.5, -R - 1);
    set.add(title);
    set.visible = false;
    scene.add(set);
    return set;
  };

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

  // the Giant Claw stands in the middle of the plaza
  const claw = createClaw(ctx, games, { center: ARCADE.center, input, enter: () => { active = { id: 'giant-claw' }; clearInput(); }, leave: () => { active = null; } });
  const sfx = { tick: audio.tick, pop: audio.pop, thud: audio.thud, buzz: audio.buzz, chime: audio.chime, goldChime: audio.goldChime, fanfare: audio.fanfare, whoosh: audio.whoosh };

  // cabinets on the east arc, facing the middle; empty slots ask for a new arena
  const shown = arenas.slice(0, SLOTS);
  const slots = Math.max(shown.length + 1, 3);
  const cabinets = [];
  for (let i = 0; i < Math.min(slots, SLOTS); i++) {
    const a = (i - (Math.min(slots, SLOTS) - 1) / 2) * 0.42;
    const x = cx + Math.cos(a) * ARCADE.rim, z = cz + Math.sin(a) * ARCADE.rim;
    const spec = shown[i];
    const cab = cabinet(THREE, spec
      ? { color: spec.color, title: spec.name, line: `by ${spec.author}` }
      : { color: '#7a8699', title: 'YOUR ARENA HERE', line: 'build one: ARENAS.md' });
    cab.group.position.set(x, 0, z);
    cab.group.rotation.y = Math.atan2(cx - x, cz - z); // its front (+z) faces the middle
    scene.add(cab.group);
    const front = [x + (cx - x) / ARCADE.rim * 0.9, z + (cz - z) / ARCADE.rim * 0.9];
    cabinets.push({ ...cab, spec, front });

    if (!spec) {
      ctx.interact({ pos: front, r: 1.2, label: () => (games.active ? null : 'Build your own arena ↗'), act: () => {
        ctx.toast('COMMUNITY ARCADE', 'Anyone can add an arena to the Den: one file, one line in the registry, and it gets a cabinet here and a leaderboard on Sui. Opening the guide…', 5);
        window.open(DOCS, '_blank', 'noopener');
      } });
      continue;
    }

    // the arena itself, in its own pocket, wrapped as a runner game
    const at = pocket(i), R = sizeOf(spec);
    const set = buildPocket(spec, at);
    const stage = new THREE.Group();
    stage.position.set(at[0], 0, at[1]);
    stage.visible = false;
    scene.add(stage);
    const round = spec.setup({ THREE, stage, radius: R, center: at, player, models: sources, util: { instancedFrom, groundRing, labelSprite }, sfx, input });
    games.register({
      id: spec.id, name: spec.name, hint: spec.hint, duration: spec.duration, lockMove: spec.lockMove, maxScore: spec.maxScore,
      reward: spec.reward,
      resultText: () => spec.name,
      begin(api) {
        stage.visible = set.visible = true;
        active = spec;
        inPocket(true);
        clearInput();
        player.pos.set(at[0], 0, at[1] + Math.min(3, R - 1));
        player.yaw = Math.PI;
        if (!spec.lockMove) api.clamp({ center: at, r: R - 0.3 });
        round.begin(api);
        ctx.cameraBehind();
      },
      tick(t, dt, api) {
        const r = round.tick(t, dt, api);
        clearInput();
        return r;
      },
      finish() {
        round.finish();
        stage.visible = set.visible = false;
        active = null;
        inPocket(false);
        player.pos.set(front[0], 0, front[1]);
      },
    }, { pos: front, r: 1.2 });
  }

  return {
    claw,
    update(t, dt) {
      claw.update(t, dt);
      ring.material.opacity = 0.35 + Math.sin(t * 2) * 0.15;
      sign.position.y = 5.8 + Math.sin(t * 1.5) * 0.08;
      for (const [i, c] of cabinets.entries()) c.marquee.material.color.setHSL(0.12, 1, 0.55 + Math.sin(t * 3 + i) * 0.12);
    },
  };
}
