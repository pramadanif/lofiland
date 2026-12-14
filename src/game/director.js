// Director mode (?director), for recording the demo video: the same game,
// with keys to take the HUD away and fly the camera through the Den.
//   H  hide / show the HUD
//   B  start / stop the tour: a fixed list of eased camera moves over the
//      plaza, the coaster, the Glow Wheel, the ride caves, the Arena District
//      and the Big Top, the same every take so shots can be cut together
//   N  (inside a ride) autopilot: the rules' own demo player rides, so ride
//      footage is smooth; autopilot runs can't be posted to Sui
// While the tour plays it holds the camera (fun.camHold) and moves the sun's
// shadow box with the shot (fun.camFocus), so far shots keep their shadows.

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

// [from, to, look from, look to, seconds]; an orbit is { orbit: centre, r, y, a0, a1, s }
const SHOTS = [
  [[0, 42, -34], [0, 30, 14], [0, 0, 30], [0, 0, 62], 9], // the whole Den, craning in
  { orbit: [0, 2.5, 0], r: 15, y: 6, a0: -0.6, a1: 0.9, s: 8 }, // Santa Plaza and the tree
  [[-27, 9, 20], [-9, 6, 41], [-14, 3, 31], [-11, 3, 33], 7], // the Avalanche coaster
  [[6, 7, 49], [27, 13, 55], [19, 9, 61.5], [19, 9, 61.5], 7], // the Glow Wheel
  [[5, 5, 39], [29, 6, 43], [16, 1, 47], [20, 1, 47], 6], // the race track and grandstand
  [[13, 4.5, 8], [15, 5.5, 22], [27.5, 6.5, 15.5], [27.5, 6.5, 15.5], 6], // Walrus Fishing's cave
  [[18, 4.5, 28], [19, 5.5, 41], [31.5, 6.5, 34.5], [31.5, 6.5, 34.5], 6], // SUI Surfers' cave
  [[0, 5, 60], [0, 9, 82], [0, 4, 100], [0, 6, 100], 8], // through the district gate to the Big Top
  { orbit: [0, 6, 100], r: 34, y: 13, a0: -0.5, a1: 1.1, s: 9 }, // round the Big Top
  [[-9, 4, 73], [9, 4, 73], [-14.5, 3, 81.5], [14.5, 3, 81.5], 7], // the arcade to the Giant Claw
  [[0, 12, 92], [0, 58, 28], [0, 0, 70], [0, 0, 55], 9], // pull up and away over everything
];

export function createDirector({ camera, fun, THREE }) {
  if (typeof location === 'undefined' || !new URLSearchParams(location.search).has('director')) return null;
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const focus = new THREE.Vector3();
  let playing = false, shot = 0, t = 0;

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
  };
  const start = () => {
    playing = true;
    shot = 0;
    t = 0;
    fun.camFocus = focus;
    fun.camHold = (cam) => { cam.position.copy(pos); cam.lookAt(look); };
  };

  addEventListener('keydown', (e) => {
    if (e.repeat || fun.rideRuntime?.active) return;
    if (e.code === 'KeyH') { document.body.classList.toggle('director'); e.stopImmediatePropagation(); }
    if (e.code === 'KeyB') {
      e.stopImmediatePropagation();
      if (playing) { stop(); toast('tour stopped'); } else { document.body.classList.add('director'); start(); }
    }
  }, true);
  toast('director: H hides the HUD · B tour · N autopilot in a ride');

  return {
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
