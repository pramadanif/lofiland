// Forgot a key? "?" (or H, or the ? button by the music button) shows them all: walking, what each letter opens, and
// what changes on a ride, at Lofi University and in the Frost Colosseum. Every row that opens something is a button
// too, so it works as a menu, and on a phone.
const OPEN = [ // [key, code, name, what it is]
  ['M', 'KeyM', 'Park map', 'every ride and place, and the way there'],
  ['Y', 'KeyY', 'Mystic Wardrobe', 'dress Lofi as a Mystic Yeti'],
  ['G', 'KeyG', 'Ride Pass', 'the seven cave rides'],
  ['TAB', 'Tab', 'Lofiland Pass', 'boards, badges, keepsakes'],
  ['T', 'KeyT', 'Quick chat', 'say something, invite a friend'],
  ['K', 'KeyK', 'Share', 'a picture for X'],
  ['V', 'KeyV', 'Camera', 'first or third person'],
];
const MOVE = [['W A S D', 'walk (arrow keys too)'], ['SHIFT', 'run'], ['SPACE', 'jump'], ['E', 'use what is in front of you'], ['DRAG', 'look around'], ['SCROLL', 'zoom'], ['P', 'keep it on Sui, when offered'], ['ESC', 'leave a ride, a game or a panel']];
const ELSE = [
  ['On a ride', 'Each ride shows its own keys as it starts. <kbd>ESC</kbd> leaves.'],
  ['Lofi University', '<kbd>M</kbd> departments · <kbd>G</kbd> gown on or off · <kbd>E</kbd> study'],
  ['Lofimon', '<kbd>E</kbd> battle · <kbd>SPACE</kbd> as the ring closes · <kbd>B</kbd> Lofidex'],
];

export function createKeys(ctx, fun) {
  let open = false;
  const btn = document.createElement('button');
  btn.id = 'keysBtn'; btn.type = 'button'; btn.className = 'hidden'; btn.title = 'All the keys (?)'; btn.innerHTML = '<kbd>?</kbd> Keys';
  const el = document.createElement('div');
  el.id = 'keys'; el.className = 'hidden';
  el.innerHTML = `<div class="k-win pxbox"><button type="button" class="k-x" aria-label="Close">✕</button>
    <h3>ALL THE KEYS <small><kbd>?</kbd> opens and closes this</small></h3>
    <div class="k-cols">
      <section class="k-open"><h4>OPEN</h4>${OPEN.map(([k, c, n, t]) => `<button type="button" data-code="${c}"><kbd>${k}</kbd><span><b>${n}</b><small>${t}</small></span></button>`).join('')}</section>
      <section class="k-move"><h4>MOVE AND DO</h4>${MOVE.map(([k, t]) => `<p><kbd>${k}</kbd><span>${t}</span></p>`).join('')}</section>
      <section class="k-else"><h4>INSIDE</h4>${ELSE.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</section>
    </div></div>`;
  document.body.append(btn, el);

  const toggle = (on = !open) => {
    if (on === open) return;
    if (on && (!ctx.isStarted() || fun.rideRuntime?.active || fun.games.active || fun.arcade?.open || fun.wardrobe?.isOpen)) return; // those show their own keys
    open = on;
    el.classList.toggle('hidden', !on);
  };
  btn.addEventListener('click', () => { btn.blur(); toggle(); });
  el.addEventListener('click', (e) => {
    const code = e.target.closest('[data-code]')?.dataset.code;
    if (code) { toggle(false); dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'Tab' ? 'Tab' : code.slice(3).toLowerCase(), bubbles: true, cancelable: true })); dispatchEvent(new KeyboardEvent('keyup', { code })); }
    else if (e.target === el || e.target.closest('.k-x')) toggle(false);
  });
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    const help = e.key === '?' || e.code === 'Slash' || (e.code === 'KeyH' && !document.body.classList.contains('director'));
    if (help && !e.repeat) { toggle(); if (open) e.preventDefault(); return; }
    if (!open) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); toggle(false); } else if (!/^(Key[WASD]|Arrow|Shift)/.test(e.code)) toggle(false); // any other key does its own thing
  }, true);
  return { toggle, get open() { return open; }, show: (on) => { btn.classList.toggle('hidden', !on); if (!on) toggle(false); } };
}
