// Touch controls for phones and tablets. The joystick and buttons send the
// same keyboard events the game already listens for (WASD, E, Space, P,
// Tab, K), so walking, the minigames, the Giant Claw and every community
// arena work on a phone with no changes of their own.
export function setupTouch() {
  const el = document.getElementById('touch');
  if (!el) return;
  const coarse = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
  if (!coarse) return;
  document.body.classList.add('touch');
  el.classList.remove('hidden');

  const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  const held = new Set();
  const want = (codes) => {
    for (const c of held) if (!codes.has(c)) { send('keyup', c); held.delete(c); }
    for (const c of codes) if (!held.has(c)) { send('keydown', c); held.add(c); }
  };

  // the joystick: eight ways, from how far the knob is pushed
  const stick = el.querySelector('.stick'), knob = stick.querySelector('i');
  let id = null;
  const move = (e) => {
    const r = stick.getBoundingClientRect(), R = r.width / 2;
    let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const codes = new Set();
    if (dy < -R * 0.35) codes.add('KeyW');
    if (dy > R * 0.35) codes.add('KeyS');
    if (dx < -R * 0.35) codes.add('KeyA');
    if (dx > R * 0.35) codes.add('KeyD');
    if (d > R * 0.92) codes.add('ShiftLeft'); // pushed right to the edge: run
    want(codes);
  };
  const end = () => { id = null; knob.style.transform = ''; want(new Set()); };
  stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); move(e); e.preventDefault(); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  stick.addEventListener('pointerup', end);
  stick.addEventListener('pointercancel', end);

  // SUI opens and closes the Sui panel (its next action can be tapped there)
  el.querySelector('[data-act=sui]')?.addEventListener('pointerdown', (e) => { e.preventDefault(); document.body.classList.toggle('sui-open'); });

  // buttons: a press is a key down, a release a key up
  for (const b of el.querySelectorAll('[data-key]')) {
    const code = b.dataset.key;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); send('keydown', code); });
    const up = () => { if (!b.classList.contains('down')) return; b.classList.remove('down'); send('keyup', code); };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
  }
}
