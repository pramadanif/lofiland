// Theme-park shows on a schedule: the Flurry Parade comes out of Main Street,
// does a lap of the Flurry Loop and goes back, then fireworks go up behind
// the ice mountain. The HUD counts down to the next show, so there's always
// something to come back for. The marching band and penguin troupe are
// ordinary crowd/penguin instances that ask slot() where to be.
import { fanfare } from './audio.js';

const FIRST = 35, PERIOD = 160, SPEED = 1.7, FIREWORKS = 16;
// order of march: [kind, slot, metres behind the leader, lane offset]
const ORDER = [
  ['npc', 0, 0, -0.6], ['npc', 1, 0, 0.6],
  ['penguin', 0, 2.2, -0.5], ['penguin', 1, 2.2, 0.5], ['penguin', 2, 3.1, -0.5], ['penguin', 3, 3.1, 0.5],
  ['float', 'santa', 7.6, 0],
  ['npc', 2, 12.2, -0.65], ['npc', 3, 12.2, 0.65], ['npc', 4, 13.3, -0.65], ['npc', 5, 13.3, 0.65],
  ['float', 'tree', 18.2, 0],
  ['penguin', 4, 22.6, -0.5], ['penguin', 5, 22.6, 0.5], ['penguin', 6, 23.5, -0.5], ['penguin', 7, 23.5, 0.5],
  ['float', 'snow', 28.3, 0],
  ['npc', 6, 32.6, -0.6], ['npc', 7, 32.6, 0.6],
];
const TAIL = 34;

export function createShows(ctx, fireworks) {
  const { THREE, scene, world, sources, santaGltf } = ctx;
  const R = world.ring.radius, GATE = 25.5;
  // the route: up Main Street, a lap of the loop (east first), back down
  const legA = GATE - R, lap = 2 * Math.PI * R, L = legA * 2 + lap;
  const at = (s) => {
    if (s < legA) return { x: 0, z: GATE - s, yaw: Math.PI };
    s -= legA;
    if (s < lap) { const a = Math.PI / 2 - s / R; return { x: Math.cos(a) * R, z: Math.sin(a) * R, yaw: Math.atan2(Math.sin(a), -Math.cos(a)) }; }
    s -= lap;
    return { x: 0, z: R + s, yaw: 0 };
  };

  // ------------------------------------------------ floats
  const solid = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true });
  const makeFloat = (dress) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 4.2), solid(0xc8303c));
    base.position.y = 0.3;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 4.3), solid(0xf2b632));
    trim.position.y = 0.58;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.14, 4.26), solid(0xf6f7fb));
    skirt.position.y = 0.1;
    g.add(base, trim, skirt);
    const add = (src, s, x, y, z, ry = 0) => {
      if (!src) return null;
      const o = src.clone();
      o.scale.multiplyScalar(s);
      o.position.set(x, y, z);
      o.rotation.y = ry;
      g.add(o);
      return o;
    };
    dress(add);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.visible = false;
    scene.add(g);
    return g;
  };
  const deer = [];
  const floats = {
    santa: makeFloat((add) => {
      const K = 1.15;
      add(sources.sleigh, K * 0.95, 0, 0.62, -0.5);
      add(santaGltf.scene, K, 0, 0.62 + 0.32 * K, -0.8);
      add(sources.presents_pile_small, 1.1, 0.5, 0.62, -1.7, 1);
      for (const x of [-0.55, 0.55]) deer.push(add(sources.reindeer_fawn, 1, x, 0, 3.1));
    }),
    tree: makeFloat((add) => {
      add(sources.xmas_tree_medium, 1.25, 0, 0.62, 0);
      add(sources.gift_round_red, 1.3, -0.8, 0.62, 1.4, 0.4);
      add(sources.gift_purple_tall, 1.3, 0.8, 0.62, 1.3, 1.2);
      add(sources.presents_pile_small, 1.2, 0.6, 0.62, -1.5, 2);
    }),
    snow: makeFloat((add) => {
      add(sources.snowman_top_hat, 0.62, -0.5, 0.62, 0.4, 0.3);
      add(sources.snowman_earmuffs, 0.55, 0.55, 0.62, -0.7, -0.3);
      add(sources.snowball_pile, 1.2, 0.6, 0.62, 1.4);
      for (const z of [-1.9, 1.9]) for (const x of [-1.05, 1.05]) add(sources.candy_cane_yard, 1.4, x, 0.62, z, x > 0 ? Math.PI : 0);
    }),
  };

  // ------------------------------------------------ schedule
  const chip = document.getElementById('showChip');
  let clock = 0, startAt = FIRST, running = false, fwUntil = -1, lastConfetti = 0;
  const lead = () => (clock - startAt) * SPEED;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  return {
    // where a band member or penguin should be right now, or null when it's off stage
    slot(kind, i) {
      if (!running) return null;
      const u = ORDER.find(([k, s]) => k === kind && s === i);
      if (!u) return null;
      const d = lead() - u[2];
      if (d < 0 || d > L) return null;
      const p = at(d);
      return { x: p.x + Math.cos(p.yaw) * u[3], z: p.z - Math.sin(p.yaw) * u[3], yaw: p.yaw, d };
    },
    get running() { return running; },
    update(t, dt, playing) {
      if (playing) clock += dt;
      if (!running && clock >= startAt) {
        running = true;
        fanfare();
        ctx.music.parade(true);
        ctx.toast('THE FLURRY PARADE IS STARTING!', 'Head to the <b>Flurry Loop</b>: floats, the marching band and the penguin troupe are coming out of Main Street.', 5);
      }
      if (running) {
        const d0 = lead();
        for (const [kind, name, back] of ORDER) {
          if (kind !== 'float') continue;
          const g = floats[name], d = d0 - back;
          g.visible = d >= 0 && d <= L;
          if (!g.visible) continue;
          const p = at(d);
          g.position.set(p.x, Math.abs(Math.sin(t * 3 + back)) * 0.04, p.z);
          g.rotation.y = p.yaw;
          if (t - lastConfetti > 0.25) fireworks.confetti(p.x, 3.2, p.z, 6);
        }
        if (t - lastConfetti > 0.25) lastConfetti = t;
        for (const [k, d] of deer.entries()) if (d) d.position.y = Math.abs(Math.sin(t * 6 + k)) * 0.15;
        if (d0 - TAIL > L) {
          running = false;
          ctx.music.parade(false);
          startAt = clock + PERIOD;
          fwUntil = clock + FIREWORKS;
          fireworks.show([0, world.cliffZ - 6], FIREWORKS);
          ctx.toast('FIREWORKS!', 'Look up over the ice mountain ✦', 3.5);
        }
      }
      // the countdown chip
      const left = startAt - clock;
      chip.textContent = running ? '🎉 PARADE NOW · Flurry Loop' : clock < fwUntil ? '🎆 FIREWORKS NOW · look north' : `🎉 Flurry Parade in ${fmt(Math.max(0, left))}`;
      chip.classList.toggle('live', running || clock < fwUntil);
    },
  };
}
