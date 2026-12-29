// The game side of Lofiglow on Sui (src/sui/chain.js): the Sui panel, the
// Well of Light on chain, posting scores after a round, claiming Giant Claw
// plushies, and donating at the well. Everything is on testnet (free to play)
// except a gift, which is real SUI sent to Lofi Foundation on mainnet and
// then recorded, with a PatronLantern, on testnet. Nothing here is needed to play: a
// player without a wallet never sees more than the panel and a hint.
import { createChain, explorer, objectUrl } from '../../sui/chain.js';
import { goldChime, buzz } from './audio.js';
import D from '../../sui/deployment.json';
import { lookOf } from './look.js';

const SLUG = { smash: 'snowball-smash', catch: 'gift-catch' }; // the Den's own games
const CLAIMS = 'lofiglow.plush.claims.v1';
const GIFTS = 'lofiglow.gifts.pending.v1'; // mainnet gift digests whose PatronLantern isn't lit yet
const WEAR = 'lofiglow.mystic.wear.v1'; // { [address]: yeti id, or 'none' for plain Lofi }

export function createOnchain(ctx, fun) {
  const $ = (id) => document.getElementById(id);
  const panel = $('sui'), lightsEl = $('suiLights'), nextEl = $('suiNext'), holderEl = $('suiHolder'), lastEl = $('suiLast'), donateEl = $('donate');
  const chain = createChain();
  const button = document.createElement('mysten-dapp-kit-connect-button');
  button.instance = chain.kit;
  button.textContent = 'Connect wallet';
  $('suiConnect').append(button);
  // the same list of wallets, for the places where the Sui panel is not on screen (the Frost Colosseum)
  const picker = document.createElement('mysten-dapp-kit-connect-modal');
  picker.instance = chain.kit;
  document.body.append(picker);
  // the Guest Pass (src/sui/guest.js): one click, no wallet
  const guestBtn = $('guestBtn'), guestNote = $('guestNote');
  const renderGuest = () => {
    const who = chain.address(), idle = chain.kit.stores.$connection.get().status === 'disconnected';
    guestBtn.classList.toggle('hidden', !!who || !idle);
    guestNote.classList.toggle('hidden', !chain.isGuest() && (!!who || !idle));
    guestNote.textContent = chain.isGuest() ? 'Guest Pass · this browser only' : 'no wallet · or use your own:';
  };
  guestBtn.addEventListener('click', () => {
    guestBtn.blur(); // or Space would press it again
    chain.guest()
      .then(() => ctx.toast('GUEST PASS', 'You\'re on Sui! Scores, plushies and your Glow Lantern are yours on testnet, gas on us. The pass lives in this browser only.', 5))
      .catch((e) => ctx.toast('GUEST PASS', `That didn't work: ${String(e?.message || e).slice(0, 140)}`, 5));
  });
  // something to do on chain, for a player with no wallet connected too: they get a Guest Pass first
  const asGuest = (o) => ({ ...o, get label() { return o.label + (chain.address() ? '' : ' as a guest'); }, run: async () => { await chain.guest(); return o.run(); } });

  let claims = [];
  try { claims = JSON.parse(localStorage.getItem(CLAIMS) || '[]'); } catch {}
  const saveClaims = () => { try { localStorage.setItem(CLAIMS, JSON.stringify(claims)); } catch {} };
  let gifts = [];
  try { gifts = JSON.parse(localStorage.getItem(GIFTS) || '[]'); } catch {}
  const saveGifts = () => { try { localStorage.setItem(GIFTS, JSON.stringify(gifts)); } catch {} };
  const lightGift = (digest) => chain.recordGift(digest).then((d) => { gifts = gifts.filter((g) => g !== digest); saveGifts(); return d; });
  const st = { holder: false, lit: false, offer: null, busy: false, hinted: false, yetis: [], wearing: null };
  const wearPrefs = () => { try { return JSON.parse(localStorage.getItem(WEAR) || '{}'); } catch { return {}; } };
  // put a Mystic Yeti on Lofi (null: plain Lofi), and remember it for this wallet
  const wear = (id, remember = true) => {
    const y = st.yetis.find((v) => v.id === id) || null;
    st.wearing = y;
    if (remember) fun.wardrobe?.forget(); // a choice of their own ends the demo outfit
    fun.look?.set(y ? lookOf(y) : fun.wardrobe?.triedLook() || null); // (connecting a wallet leaves it on)
    const who = chain.address();
    if (remember && who) { const w = wearPrefs(); w[who] = y ? y.id : 'none'; try { localStorage.setItem(WEAR, JSON.stringify(w)); } catch {} }
  };

  chain.gasFree().then((on) => $('suiGas').classList.toggle('hidden', !on));
  const refreshLights = () => chain.lights().then((n) => (lightsEl.textContent = n)).catch(() => {});
  refreshLights();
  setInterval(refreshLights, 30_000);
  // Lofiland's own numbers on Sui (src/app/api/stats): wallets that have played on chain, scores posted, gifts made
  // from inside the park
  const refreshStats = () => fetch('/api/stats').then((r) => (r.ok ? r.json() : null)).then((s) => {
    if (!s) return;
    $('suiPlayers').textContent = s.players;
    $('suiScores').textContent = s.scores;
    $('suiGiven').textContent = s.gifts ? `${s.giftSui} SUI` : 'be the first';
  }).catch(() => {});
  refreshStats();
  setInterval(refreshStats, 60_000);

  const hint = () => {
    if (st.hinted) return;
    st.hinted = true;
    ctx.toast('ON SUI', `${document.body.classList.contains('touch') ? 'Post it from the result card, or open SUI below,' : 'Press P'} to keep it on Sui as a guest: free, no wallet. Any Sui wallet works too, in the Sui panel.`, 5);
  };

  // what P does right now: the latest offer, else the oldest unclaimed plush
  const claimNext = () => chain.claimPlush(claims[0]).then((d) => { claims.shift(); saveClaims(); return d; });
  const current = () => st.offer
    || (chain.address() && gifts.length ? { label: 'light the Patron Lantern for your gift', run: () => lightGift(gifts[0]), done: 'Your gift is recorded and your Patron Lantern is in your wallet. Thank you!' } : null)
    || (chain.address() && claims.length ? { label: `claim ${claims.length === 1 ? 'your plush' : `${claims.length} plushies`} on Sui`, run: claimNext, done: 'The plush is in your wallet: a Sui object you own.' } : null);
  const render = () => {
    const o = current();
    nextEl.classList.toggle('hidden', !o);
    if (o) nextEl.innerHTML = `<kbd>P</kbd> ${st.busy ? (chain.isGuest() ? 'sending…' : 'check your wallet…') : o.label}`;
    holderEl.classList.toggle('hidden', !st.holder);
  };
  const runAction = async (o) => {
    if (st.busy || !o) return;
    st.busy = true;
    render();
    try {
      const digest = await o.run();
      if (st.offer === o) st.offer = null;
      lastEl.href = explorer(digest, o.network);
      lastEl.classList.remove('hidden');
      goldChime();
      ctx.toast('ON SUI', o.done, 4);
    } catch (e) {
      buzz();
      const msg = String(e?.message || e);
      ctx.toast('ON SUI', /reject|cancel|denied/i.test(msg) ? 'Cancelled in the wallet.' : `That didn't go through: ${msg.slice(0, 140)}`, 5);
    }
    st.busy = false;
    render();
  };
  addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat && ctx.isStarted() && !fun.games.active) runAction(current()); });
  nextEl.addEventListener('click', () => runAction(current())); // tap it on a phone

  let known; // the store also reports steps that don't change who is connected
  chain.onChange(async () => {
    renderGuest();
    const who = chain.address();
    if (who === known) return;
    known = who;
    st.holder = false;
    st.lit = false;
    st.yetis = [];
    wear(null, false);
    render();
    if (!who) return;
    const [bal, lit, yetis] = await Promise.all([chain.lofiBalance(who), chain.hasLit(who), chain.mysticYetis(who).catch(() => [])]);
    if (chain.address() !== who) return;
    st.holder = bal > 0n;
    st.lit = lit;
    st.yetis = yetis;
    if (yetis.length) {
      // the one they wore last time with this wallet, else the rarest
      const pref = wearPrefs()[who];
      wear(pref === 'none' ? null : (yetis.find((y) => y.id === pref) || yetis[0]).id, false);
      if (pref !== 'none') ctx.toast('MYSTIC YETI', `${yetis.length === 1 ? 'Your' : `You hold ${yetis.length} Mystic Yetis. Your`} ${st.wearing.name} is on Lofi now: its fur, face, gear and outfit. Press Y for the Mystic Wardrobe.`, 6);
      fun.wardrobe?.found(who, yetis.length);
    }
    render();
  });

  // the Glow Lantern, shown the moment it lands: its art, its number and where it lives on Sui
  const lanternEl = document.createElement('div');
  lanternEl.id = 'lantern';
  lanternEl.className = 'hidden';
  document.body.append(lanternEl);
  let lanternTimer = 0;
  const hideLantern = () => { clearTimeout(lanternTimer); lanternEl.classList.add('hidden'); };
  lanternEl.addEventListener('click', (e) => { if (e.target.closest('.close')) hideLantern(); });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyE') hideLantern(); });
  const showLantern = async () => {
    const l = await chain.keepsakes().then((k) => k.lantern).catch(() => null);
    if (!l) return; // not indexed yet: the toast has said it, and the Pass shows it
    lanternEl.innerHTML = `<img src="/nft/lantern.png" alt=""><div><small>YOURS ON SUI</small><b>Glow Lantern #${l.number}</b>
      <p>You are light number ${l.number} in the Well of Light. Soulbound: it can't be sold or passed on.</p>
      <p><a href="${objectUrl(l.id)}" target="_blank" rel="noopener">see it on Suiscan ↗</a> <button type="button" class="close">close</button></p></div>`;
    lanternEl.classList.remove('hidden');
    clearTimeout(lanternTimer);
    lanternTimer = setTimeout(hideLantern, 12_000);
  };

  // after a round: offer to post the score to the arena's on-chain board
  fun.onScore = ({ id, name, score }) => {
    const slug = SLUG[id] || id;
    if (D.arenas[slug] === undefined) return;
    if (!chain.address()) hint();
    // a verified arena's replayable round is stored when the round wraps up, after this: read it on P
    st.offer = asGuest({ label: `post ${score} to the ${name.toLowerCase()} board`, run: () => chain.postScore(slug, score, fun.arcade?.runOf(slug) || fun.rideRuntime?.runOf(slug) || fun.district?.runOf(slug) || undefined).then((d) => { fun.district?.refreshBoard(slug); return d; }), done: `Your ${score} is on the ${name} board on Sui.` });
    render();
  };
  // after a claw win: the plush waits to be claimed (now, or whenever a wallet is connected)
  fun.onPrize = ({ kind, name }) => {
    claims.push(kind);
    saveClaims();
    if (!chain.address()) hint();
    st.offer = asGuest({ label: `claim your ${name} on Sui`, run: claimNext, done: `Your ${name} is in your wallet: a Sui object you own and can trade.` });
    render();
  };

  // the donation card at the well: pick 1, 5 or 10 SUI, or type any amount from 0.01 up; nothing is sent until GIVE.
  // It shows what the gift is worth in dollars, at DeepBook's SUI/USDC price
  const MIN_GIFT = 0.01;
  const amountEl = $('giftAmount'), giveEl = donateEl.querySelector('.give');
  let price = 0;
  const giftAmount = () => { // null while the box doesn't hold an amount we can send
    const t = amountEl.value.trim().replace(',', '.');
    return /^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(t) && Number(t) >= MIN_GIFT ? Number(t) : null;
  };
  const dollars = (sui) => (price ? ` <small>≈ $${(sui * price).toFixed(2)}</small>` : '');
  const showGift = () => {
    const sui = giftAmount();
    giveEl.disabled = sui === null;
    giveEl.innerHTML = sui === null ? `from ${MIN_GIFT} SUI, two decimals` : `GIVE ${sui} SUI${dollars(sui)}`;
    for (const b of donateEl.querySelectorAll('[data-sui]')) b.classList.toggle('on', Number(b.dataset.sui) === sui);
  };
  const setGift = (sui) => { amountEl.value = String(Math.max(MIN_GIFT, Math.round(sui * 100) / 100)); showGift(); };
  const step = (dir) => { // whole SUI from 1 up, tenths below it
    const now = giftAmount() ?? 1, by = now > 1 || (now === 1 && dir > 0) ? 1 : 0.1;
    setGift(by === 1 ? Math.max(1, now + dir) : Math.min(1, now + dir * by));
  };
  const openDonate = (title = 'LOFI FOUNDATION') => {
    donateEl.querySelector('.who').textContent = title;
    donateEl.classList.remove('hidden');
    showGift();
    chain.suiPrice().then((p) => {
      if (!p) return;
      price = p;
      for (const b of donateEl.querySelectorAll('[data-sui]')) b.innerHTML = `${b.dataset.sui} SUI${dollars(b.dataset.sui)}`;
      const line = donateEl.querySelector('.price');
      if (line) line.textContent = `1 SUI ≈ $${p.toFixed(2)}, the last trade on DeepBook's SUI/USDC pool`;
      showGift();
    });
  };
  const closeDonate = () => { amountEl.blur(); donateEl.classList.add('hidden'); };
  const sendGift = () => {
    const sui = giftAmount();
    if (sui === null) return;
    closeDonate();
    if (!chain.address() || chain.isGuest()) { ctx.toast('WELL OF LIGHT', chain.isGuest() ? 'A gift is real SUI, so it needs your own wallet. Disconnect the Guest Pass in the Sui panel, then connect yours.' : 'Connect your own wallet in the Sui panel first.', 5); return; }
    give(sui);
  };
  donateEl.querySelector('.close').addEventListener('click', closeDonate);
  donateEl.querySelector('.less').addEventListener('click', () => step(-1));
  donateEl.querySelector('.more').addEventListener('click', () => step(1));
  giveEl.addEventListener('click', sendGift);
  amountEl.addEventListener('input', showGift);
  amountEl.addEventListener('focus', () => amountEl.select());
  amountEl.addEventListener('keydown', (e) => { // typing an amount is not walking, jumping or opening the pass
    e.stopPropagation();
    if (e.code === 'Escape') closeDonate();
  });
  for (const b of donateEl.querySelectorAll('[data-sui]')) b.addEventListener('click', () => setGift(Number(b.dataset.sui)));
  // A real gift: checked against the wallet's mainnet SUI first, sent on mainnet (the wallet asks),
  // then recorded on testnet with a PatronLantern. If that last step fails, the gift is safe with
  // the Foundation and P lights the lantern later.
  const give = async (sui) => {
    const have = await chain.mainnetSui();
    if (have < sui + 0.01) {
      buzz();
      ctx.toast('REAL SUI ON MAINNET', `A gift is real SUI on Sui mainnet. This wallet has ${have.toFixed(2)} SUI there; ${sui} SUI plus a little gas is needed. Playing stays free on testnet.`, 7);
      return;
    }
    runAction({
      network: 'mainnet',
      run: async () => {
        const digest = await chain.giveOnMainnet(sui);
        gifts.push(digest);
        saveGifts();
        ctx.toast('WELL OF LIGHT', `${sui} SUI reached Lofi Foundation on mainnet. Lighting your Patron Lantern…`, 4);
        fun.foundation?.refresh?.();
        await lightGift(digest);
        return digest;
      },
      done: `Thank you! ${sui} SUI went straight to Lofi Foundation on mainnet, and your Patron Lantern is in your wallet.`,
    });
  };

  return {
    get holder() { return st.holder; },
    get yetis() { return st.yetis; }, // Mystic Yetis in the wallet (mainnet), rarest first
    get mystic() { return st.yetis.length > 0; },
    get wearing() { return st.wearing; },
    get mysticTier() { return st.yetis[0]?.tier || 0; },
    wear: (id) => wear(id),
    board: (slug) => chain.board(slug),
    chain, // the rides talk to their own contracts through it (Cave Tycoon's mine)
    run: (o) => runAction(o), // a transaction with the usual wallet prompts, toasts and sounds
    donate: () => openDonate(), // the donation card, from anywhere (the Foundation tablets in the Big Top and by the well)
    lights: () => chain.lights(),
    donations: () => chain.mainnetGifts(), // real gifts made through the game: { gifts, sui }
    address: () => chain.address(),
    guest: () => chain.guest(), // connect the Guest Pass (nothing happens if a wallet is connected)
    get isGuest() { return chain.isGuest(); },
    connect: () => picker.show(), // choose a wallet, or Google
    closePicker: () => picker.close('cancel'),
    get choosing() { return !!picker.shadowRoot?.querySelector('dialog')?.open; },
    // do what P would (the arcade's result screen has its own button): true if it went through
    post: async () => { const o = current(); if (!o) return false; await runAction(o); return !st.offer || st.offer !== o; },
    show(on) { panel.classList.toggle('hidden', !on); if (!on) donateEl.classList.add('hidden'); },
    // what pressing E at the (already lit) Well of Light does
    well() {
      const wallet = !!chain.address();
      if (!wallet || !st.lit)
        return { label: `Light it on Sui${wallet ? '' : ' as a guest'} · mint your Glow Lantern`, act: () => runAction({ run: () => chain.guest().then(async () => {
          if (!wallet && await chain.hasLit()) throw new Error('your Guest Pass has lit it already');
          return chain.lightWell();
        }).then((d) => { st.lit = true; refreshLights(); fun.milestones?.refresh(); fun.fireworks.show([ctx.world.well[0], ctx.world.well[1] - 6], 4); showLantern(); return d; }), done: 'The Well of Light counts your light on Sui. Your Glow Lantern is in your wallet.' }) };
      return { label: 'Donate to Lofi Foundation', act: () => openDonate('WELL OF LIGHT') };
    },
  };
}
