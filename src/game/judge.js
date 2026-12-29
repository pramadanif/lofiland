// The judges' guide (?judge): the game opens straight into the Den, no
// prologue and no menu, with a card of one-click stops that show what
// Lofiland is in a few minutes: the fly-over tour, a ride, Lofi University,
// scores on Sui, Lofi Foundation's live gifts, the Water Express to its wells, the Big Top
// and the Mystic Yeti look. Nothing here needs
// a wallet. The card folds away to a small tab and comes back from it.

const REPO = 'https://github.com/pramadanif/lofiland';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createJudge({ ctx, fun, director, deployment }) {
  if (typeof location === 'undefined' || !new URLSearchParams(location.search).has('judge')) return null;
  const { player, world } = ctx;

  // one line each (the longer word is the button's tooltip), so the card stays small beside the HUD
  const STOPS = [
    ['tour', '🎥', 'Fly over Lofiland', 'A 2-minute camera tour of the whole park. Esc stops it.', 'Watch'],
    ['caves', '🏔️', 'Seven cave rides', 'Walrus Fishing, Cave Tycoon, Yeti Kart, SUI Surfers, Mystic Dungeon, Jeet Escape and the Coding Cave: pick one in the Ride Pass. Each run is replayed on our server before its score can go on chain; Esc leaves a ride.', 'Pick'],
    ['mon', '🐉', 'Lofimon', 'The Frost Colosseum: thirty snow creatures to battle and to catch in snow globes, a Frost Cup of eight challengers, and duels against another player. Esc brings you back.', 'Enter'],
    ['uni', '🎓', 'Lofi University', 'A campus after Oxford with ten departments: lessons, an experiment you control, and a quiz for each. Esc brings you back to the park.', 'Enter'],
    ['train', '🚂', 'Water Express', 'A steam train through the cliff to the wells Lofi Foundation builds, from its own photos. About 2 minutes.', 'Board'],
    ['well', '💧', 'Foundation, live', 'The videotron by the Well of Light reads every gift to the Foundation on mainnet. In-game gifts are real SUI on mainnet.', 'Go'],
    ['bigtop', '🎪', 'Lofi Big Top', 'All of Lofi under one tent: $LOFI priced on chain, the Foundation, Mystic Yetis, merch, ambassadors, CLAY and FrostFi.', 'Go'],
    ['yeti', '🐾', 'Mystic Yeti wardrobe', 'Lofi wears the Mystic Yeti you hold, read on mainnet. Try it with a demo wallet of five real yetis.', 'Try'],
    ['boards', '⛓️', 'Scores on Sui', 'The on-chain leaderboards (testnet). Post yours as a guest in one click, or with any Sui wallet: gas is on us.', 'Open'],
  ];
  const el = document.createElement('div');
  el.id = 'judge';
  el.innerHTML = `
    <div class="jhead"><b>FOR JUDGES</b><span>no wallet needed</span><button type="button" class="jfold" aria-label="fold">–</button></div>
    <ol>${STOPS.map(([id, icon, title, text, btn]) => `<li title="${esc(text)}"><span class="ji">${icon}</span><b>${esc(title)}</b><button type="button" data-stop="${id}">${esc(btn)}</button></li>`).join('')}</ol>
    <div class="jfoot"><a href="${REPO}" target="_blank" rel="noopener">GitHub ↗</a> · <a href="https://suiscan.xyz/testnet/object/${deployment.packageId}" target="_blank" rel="noopener">Move package ↗</a> · G rides · Tab pass</div>`;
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
    train() {
      // onto the platform, then aboard (the desert loads behind a progress bar if it isn't in yet)
      const P = world.rail?.platform;
      if (!P) return;
      player.pos.x = P.x0 + 2.5;
      player.pos.z = (P.z0 + P.z1) / 2;
      fold(true);
      setTimeout(() => fun.waterExpress?.board(), 300);
    },
    bigtop() {
      // just inside its door, facing the posters
      const B = world.district?.bigTop;
      if (!B) return;
      player.pos.x = B.center[0];
      player.pos.z = B.center[1] - B.r + 3;
      player.yaw = 0;
      ctx.cameraBehind?.();
      fold(true);
    },
    caves() {
      fold(true);
      fun.rides?.toggle(true); // the Ride Pass: all seven cave rides, each with a Play button
    },
    mon() {
      fold(true);
      fun.lofimon?.enter(); // into the Frost Colosseum
    },
    uni() {
      fold(true);
      fun.university?.enter(); // straight through the gate, onto the campus
    },
    yeti() {
      fold(true);
      fun.wardrobe?.demo(); // the Mystic Wardrobe, with a demo wallet of five real yetis
    },
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-stop]');
    if (b) go[b.dataset.stop](b);
  });

  return { el };
}
