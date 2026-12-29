// Director mode (?director), for recording the demo video: the same game,
// with keys to take the HUD away and fly the camera through the Den.
//   H  hide / show the HUD
//   B  start / stop the tour: a fixed list of eased camera moves over the
//      plaza, the coaster, the Glow Wheel, the ride caves, the Arena District
//      and the Big Top, the same every take so shots can be cut together
//   N  (inside a ride or an arcade cabinet) autopilot: the rules' own demo player plays, so
//      footage is smooth; autopilot runs can't be posted to Sui
// While the tour plays it holds the camera (fun.camHold) and moves the sun's
// shadow box with the shot (fun.camFocus), so far shots keep their shadows.
// The judges' guide (?judge, src/game/judge.js) plays the same tour from a
// button, with the HUD left on; Esc stops it there.

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

// [from, to, look from, look to, seconds]; an orbit is { orbit: centre, r, y, a0, a1, s }
const SHOTS = [
  [[0, 42, -34], [0, 28, 10], [0, 0, 30], [0, 2, 55], 9], // the whole Den, craning in
  { orbit: [0, 2.5, 0], r: 15, y: 6, a0: -0.6, a1: 0.9, s: 8 }, // Santa Plaza and the tree
  [[4, 11, 24], [1, 9, 46], [-15, 5, 40], [-16, 7, 48], 7], // the Devil's Drop coaster, from the boulevard (inside it, the rails fill the frame)
  [[6, 6, 38], [30, 9, 42], [18, 3, 47], [19, 9, 61.5], 8], // over the race track to the Glow Wheel, kept clear of its gondolas
  [[-5, 4, 45], [6, 5, 49], [0, 3, 61], [9, 4, 65], 8], // up the boulevard to the Well of Light and the Foundation's videotron
  [[13, 4.5, 8], [15, 5.5, 22], [27.5, 6.5, 15.5], [27.5, 6.5, 15.5], 6], // Walrus Fishing's cave
  [[18, 4.5, 28], [19, 5.5, 41], [31.5, 6.5, 34.5], [31.5, 6.5, 34.5], 6], // SUI Surfers' cave
  [[-13, 4.5, -20], [-15, 5.5, 8], [-27.5, 6.5, -15], [-27.5, 6.5, 11.5], 7], // the west wall: Mystic Dungeon to Cave Tycoon
  [[-12, 4.5, 15], [-15, 5.5, 25], [-28, 6, 25.5], [-28, 6, 25.5], 6], // Yeti Kart's cave, by Campfire Hill
  [[0, 5, 60], [0, 9, 82], [0, 4, 100], [0, 6, 100], 8], // through the district gate to the Big Top
  { orbit: [0, 6, 100], r: 34, y: 13, a0: -0.5, a1: 1.1, s: 9 }, // round the Big Top
  [[-14.5, 3.5, 68], [14.5, 4, 68], [-14.5, 2.5, 80], [14.5, 3, 81.5], 8], // into the arcade's open front, across to the Giant Claw
  [[20, 6, 74], [20, 7, 110], [33, 2, 82], [33, 2, 104], 7], // the Arena District's community plots
  [[0, 12, 92], [0, 46, -6], [0, 0, 70], [0, 2, 50], 9], // pull up and away over everything, ending on the whole park
];
// the Den's haze is tuned for walking; far tour shots wash out in it, so the tour thins it
const TOUR_FOG = 0.0045;

export function createDirector({ camera, fun, THREE, scene }) {
  if (typeof location === 'undefined') return null;
  const params = new URLSearchParams(location.search), DIRECTOR = params.has('director');
  if (!DIRECTOR && !params.has('judge')) return null;
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const focus = new THREE.Vector3();
  let playing = false, shot = 0, t = 0, fog = 0, onDone = null;

  const toast = (text) => {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99;padding:6px 14px;border-radius:99px;background:rgba(11,16,34,.8);color:#fff;font:700 14px system-ui,sans-serif;pointer-events:none;transition:opacity .4s';
    document.body.append(el);
    setTimeout(() => { el.style.opacity = '0'; }, 1400);
    setTimeout(() => el.remove(), 1900);
  };
  const stop = () => {
    playing = false;
    fun.camHold = null;
    fun.camFocus = null;
    if (scene.fog && fog) scene.fog.density = fog;
    const done = onDone;
    onDone = null;
    done?.();
  };
  const start = () => {
    playing = true;
    shot = 0;
    t = 0;
    fun.camFocus = focus;
    if (scene.fog) { fog = scene.fog.density; scene.fog.density = TOUR_FOG; }
    fun.camHold = (cam) => { cam.position.copy(pos); cam.lookAt(look); };
  };

  if (DIRECTOR) {
    addEventListener('keydown', (e) => {
      if (e.repeat || fun.rideRuntime?.active || fun.university?.active) return;
      if (e.code === 'KeyH') { document.body.classList.toggle('director'); e.stopImmediatePropagation(); }
      if (e.code === 'KeyB') {
        e.stopImmediatePropagation();
        if (playing) { stop(); toast('tour stopped'); } else { document.body.classList.add('director'); start(); }
      }
    }, true);
    toast('director: H hides the HUD · B tour · N autopilot in a ride');
  } else {
    addEventListener('keydown', (e) => { if (playing && e.code === 'Escape') { e.stopImmediatePropagation(); stop(); } }, true);
  }

  return {
    get playing() { return playing; },
    tour(done) { onDone = done || null; start(); }, // from the judges' guide
    stop: () => playing && stop(),
    update(dt) {
      if (!playing) return;
      t += dt;
      const s = SHOTS[shot], dur = s.s ?? s[4], k = ease(Math.min(1, t / dur));
      if (s.orbit) {
        const ang = s.a0 + (s.a1 - s.a0) * k;
        pos.set(s.orbit[0] + Math.sin(ang) * s.r, s.y, s.orbit[2] + Math.cos(ang) * s.r);
        look.fromArray(s.orbit);
      } else {
        pos.lerpVectors(a.fromArray(s[0]), b.fromArray(s[1]), k);
        look.lerpVectors(a.fromArray(s[2]), b.fromArray(s[3]), k);
      }
      focus.set(look.x, 0, look.z);
      camera.position.copy(pos);
      camera.lookAt(look);
      if (t >= dur) {
        t = 0;
        if (++shot >= SHOTS.length) { stop(); toast('tour done'); }
      }
    },
  };
}
