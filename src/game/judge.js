// The judges' guide (?judge): the game opens straight into the Den, no
// prologue and no menu, with a card of one-click stops that show what
// Lofiland is in a few minutes: the fly-over tour, a ride, scores on Sui,
// Lofi Foundation's live gifts and the Mystic Yeti look. Nothing here needs
// a wallet. The card folds away to a small tab and comes back from it.
import { lookOf } from './fun/look.js';

const REPO = 'https://github.com/pramadanif/lofiglow';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createJudge({ ctx, fun, director, deployment }) {
  if (typeof location === 'undefined' || !new URLSearchParams(location.search).has('judge')) return null;
  const { player, world } = ctx;
  let demo = false;

  const STOPS = [
    ['tour', '🎥', 'Fly over Lofiland', 'A 2-minute camera tour of the whole park. Esc stops it.', 'Watch'],
    ['ride', '🏂', 'Ride SUI Surfers', 'One of six cave rides; every run is replayed on our server before its score can go on chain.', 'Play'],
    ['boards', '⛓️', 'Scores on Sui', 'The on-chain leaderboards (testnet). Connect a wallet, or Google through Slush, to post yours: gas is on us.', 'Open'],
    ['well', '💧', 'Lofi Foundation, live', 'The videotron by the Well of Light reads every gift to the Foundation on mainnet. In-game gifts are real SUI on mainnet.', 'Go there'],
    ['yeti', '🐾', 'Mystic Yeti holders', 'Connect a wallet holding a Mystic Yeti and Lofi wears it. Try a demo look here.', 'Try it'],
  ];

  const el = document.createElement('div');
  el.id = 'judge';
  el.innerHTML = `
    <div class="jhead"><b>FOR JUDGES</b><span>Lofiland in a few minutes · no wallet needed</span><button type="button" class="jfold" aria-label="fold">–</button></div>
    <ol>${STOPS.map(([id, icon, title, text, btn]) => `<li><span class="ji">${icon}</span><div><b>${esc(title)}</b><small>${esc(text)}</small></div><button type="button" data-stop="${id}">${esc(btn)}</button></li>`).join('')}</ol>
    <div class="jfoot">WASD to walk · G for the Ride Pass · Tab for the Lofiland Pass ·
      <a href="${REPO}" target="_blank" rel="noopener">GitHub ↗</a> ·
      <a href="https://suiscan.xyz/testnet/object/${deployment.packageId}" target="_blank" rel="noopener">Move package ↗</a></div>`;
  const tab = document.createElement('button');
  tab.id = 'judgeTab';
  tab.type = 'button';
  tab.className = 'hidden';
  tab.textContent = 'Judges’ guide';
  document.body.append(el, tab);

  const fold = (on) => { el.classList.toggle('hidden', on); tab.classList.toggle('hidden', !on); };
  el.querySelector('.jfold').addEventListener('click', () => fold(true));
  tab.addEventListener('click', () => fold(false));

  const go = {
    tour() {
      if (!director) return;
      fold(true);
      director.tour(() => fold(false));
    },
    ride() {
      fold(true);
      fun.rideRuntime?.enter('sui-surfers');
    },
    boards() {
      fun.pass?.toggle(true);
      document.querySelector('#pass [data-tab="boards"]')?.click();
    },
    well() {
      // in the middle of the boulevard (clear of its lamp posts), facing the well with the videotron to the right
      const [wx, wz] = world.well;
      player.pos.x = wx;
      player.pos.z = wz - 15;
      player.yaw = Math.atan2(5, 17);
      ctx.cameraBehind?.();
      fold(true);
      // a held shot of the well and the videotron for a few seconds, then the usual camera
      const hold = (cam) => { cam.position.set(wx - 2, 4.6, wz - 19); cam.lookAt(wx + 4.5, 4, wz + 3); };
      fun.camHold = hold;
      setTimeout(() => { if (fun.camHold === hold) { fun.camHold = null; ctx.cameraBehind?.(); } }, 5000);
    },
    yeti(btn) {
      if (fun.onchain?.wearing) { ctx.toast('MYSTIC YETI', 'Lofi is already wearing your own Mystic Yeti.', 4); return; }
      demo = !demo;
      fun.look?.set(demo ? lookOf({ name: 'Sui Legend Yeti', traits: { 'Mystic  Yeti': 'Sui Legend Yeti' } }) : null);
      btn.textContent = demo ? 'Undo' : 'Try it';
      if (demo) ctx.toast('MYSTIC YETI', 'A demo look (the one-of-one Sui Legend Yeti). A holder sees their own yeti: fur, face, head gear, eyes and outfit, read on mainnet.', 6);
    },
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-stop]');
    if (b) go[b.dataset.stop](b);
  });

  return { el };
}
