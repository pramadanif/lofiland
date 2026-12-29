// Quick chat and invites, the safe way: no typing, only a set of friendly
// lines (Club Penguin style), so nothing needs moderating. T (or the 💬
// button) opens the list; a line pops up in a bubble over your yeti and goes
// out with your presence (src/game/fun/presence.js) as its number, so the
// others in the Den see it over yours. The same panel makes an invite link:
// whoever opens it lands next to you (?join=<your presence id>).
import { labelSprite } from './util.js';
import { pop } from './audio.js';

export const LINES = [
  'Hi! 👋',
  'Follow me!',
  'Race me at Yeti Kart! 🏎️',
  'Ride SUI Surfers with me 🏂',
  'Let’s light the Well of Light 💧',
  'Meet me at the Big Top 🎪',
  'Nice score! ⭐',
  'GG! 🙌',
  'Thank you! 💙',
  'Merry Christmas! 🎄',
];
const SHOW_S = 5;

// a speech bubble sprite over a yeti (the label board, in white)
export function chatBubble(THREE, text) {
  const s = labelSprite(THREE, text, { w: 2.6, color: '#1b2336', bg: 'rgba(255,253,246,0.96)' });
  s.position.y = 2.95;
  s.renderOrder = 20;
  return s;
}

export function createQuickChat(ctx, fun) {
  const { THREE } = ctx;
  let open = false, said = -1, saidAt = 0, bubble = null, bubbleUntil = 0;

  const btn = document.createElement('button');
  btn.id = 'chatBtn';
  btn.type = 'button';
  btn.className = 'hidden';
  btn.innerHTML = '💬 <kbd>T</kbd>';
  const panel = document.createElement('div');
  panel.id = 'quickchat';
  panel.className = 'pxbox hidden';
  panel.innerHTML = `<div class="who">SAY SOMETHING</div>
    <div class="lines">${LINES.map((l, i) => `<button type="button" data-line="${i}"><kbd>${(i + 1) % 10}</kbd>${l}</button>`).join('')}</div>
    <button type="button" class="invite">🔗 Invite a friend to the Den</button>
    <small>Everyone in the Den sees your line over your yeti.</small>`;
  document.body.append(btn, panel);

  const toggle = (on = !open) => {
    if (on && (!ctx.isStarted() || fun.games.active || fun.rideRuntime?.active || fun.university?.active || fun.lofimon?.active || fun.shop.open || fun.pass?.open)) return;
    open = on;
    panel.classList.toggle('hidden', !on);
  };
  const say = (i) => {
    said = i;
    saidAt = Date.now();
    bubble?.removeFromParent();
    bubble = chatBubble(THREE, LINES[i]);
    ctx.lofi.add(bubble);
    bubbleUntil = performance.now() + SHOW_S * 1000;
    pop();
    toggle(false);
  };
  const invite = async () => {
    const url = `${location.origin}${location.pathname}?join=${fun.presence.id}`;
    const text = 'Come find me in Lofiland, Lofi the Yeti’s theme park on Sui ❄️';
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Lofiland', text, url });
      else { await navigator.clipboard.writeText(url); ctx.toast('INVITE', `Link copied: ${url} · whoever opens it lands right next to you.`, 6); }
    } catch { ctx.toast('INVITE', `Send this link: ${url}`, 8); }
    toggle(false);
  };

  btn.addEventListener('click', () => toggle());
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-line]');
    if (b) say(Number(b.dataset.line));
    else if (e.target.closest('.invite')) invite();
  });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.target.closest?.('input, textarea')) return;
    if (e.code === 'KeyT' && !open) { toggle(true); return; }
    if (!open) return;
    if (e.code === 'Escape' || e.code === 'KeyT') { e.stopImmediatePropagation(); toggle(false); return; }
    const n = /^Digit(\d)$/.exec(e.code)?.[1];
    if (n !== undefined) { e.preventDefault(); e.stopImmediatePropagation(); say((Number(n) + 9) % 10); }
  }, true);

  return {
    get open() { return open; },
    // what goes out with presence: the last line and when it was said
    get outgoing() { return said < 0 ? null : { say: said, sayAt: saidAt }; },
    show(on) { btn.classList.toggle('hidden', !on); if (!on) toggle(false); },
    update() {
      if (bubble && performance.now() > bubbleUntil) { bubble.removeFromParent(); bubble = null; }
      if (bubble) bubble.visible = !ctx.isFpp();
    },
  };
}
