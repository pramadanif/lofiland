// Replayable rounds. An arena that sets `verify: true` runs on a fixed step
// with a seeded random (kit.random), and the game records which tick each
// press landed on and when keys were held. The score server (src/app/api/
// attest) runs the same arena code again from that seed and those inputs,
// and signs the score only if the replay comes to exactly the same number.
// The same file runs in the browser and on the server, so they can't drift.
export const STEP = 1 / 60;

// a small, fast, seeded random (mulberry32)
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// scoring exactly as the minigame runner does it (src/game/fun/games/index.js):
// every 5 in a row adds x1, up to x4; bad loses points and the combo; drop the combo
export function scorer() {
  let score = 0, combo = 0;
  return {
    add(n) { combo++; score += n * Math.min(4, 1 + Math.floor(combo / 5)); },
    bad(n) { combo = 0; score = Math.max(0, score - n); },
    drop() { combo = 0; },
    get score() { return score; },
  };
}

// the recorder the game uses during a verified round
export function recorder(input) {
  const rec = { ticks: 0, presses: [], held: [] };
  let lastHeld = '';
  return {
    rec,
    // the arena's input, noting every press it sees and on which tick
    input: {
      pressed(code) {
        const p = input.pressed(code);
        if (p) rec.presses.push([rec.ticks, code || null]);
        return p;
      },
      held: (code) => input.held(code),
    },
    beforeTick(heldCodes) {
      const h = [...heldCodes].sort().join(',');
      if (h !== lastHeld) { rec.held.push([rec.ticks, h]); lastHeld = h; }
    },
    afterTick() { rec.ticks++; },
  };
}

// run a recorded round again and return its score
export function replay(THREE, spec, { seed, ticks, presses, held }, { radius = 6 } = {}) {
  const random = seeded(seed);
  let tick = 0;
  const pending = presses.map(([at, code]) => ({ at, code, used: false }));
  const input = {
    pressed(code) {
      const p = pending.find((q) => !q.used && q.at === tick && (q.code || null) === (code || null));
      if (p) { p.used = true; return true; }
      return false;
    },
    held(code) {
      let h = '';
      for (const [at, codes] of held) { if (at > tick) break; h = codes; }
      return h.split(',').includes(code);
    },
  };
  const noop = () => {};
  const stage = new THREE.Group();
  const player = { pos: new THREE.Vector3(), yaw: 0 };
  const round = spec.setup({
    THREE, stage, radius, center: [0, 0], player, models: {}, random,
    util: { instancedFrom: () => ({ set: noop, hide: noop, flush: noop }), groundRing: () => new THREE.Object3D(), labelSprite: () => new THREE.Object3D() },
    sfx: new Proxy({}, { get: () => noop }), input,
  });
  const s = scorer();
  const api = { playing: true, add: (n) => s.add(n), bad: (n) => s.bad(n), drop: () => s.drop(), status: noop, camera: noop, clamp: noop };
  round.begin(api);
  for (tick = 0; tick < ticks; tick++) if (round.tick(tick * STEP, STEP, api) === 'done') break;
  return s.score;
}
