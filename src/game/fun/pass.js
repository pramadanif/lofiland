// The Den Pass (Tab): everything you are and own in the Den, and what the
// whole Den has done together, read live from Sui where it lives there.
// ME: wallet, Glow Level, $LOFI holder perk, the Mystic Yetis Lofi can
// wear, plushies and keepsakes.
// BOARDS: each on-chain arena's top ten. DISTRICT: the district's plots, who
// built what and how often it's played. WELL: the Den's lights and
// donations to Lofi Foundation, and a way to give.
import { PLUSH } from '../arenas/claw.js';
import { MILESTONES, tierOf } from './milestones.js';
import D from '../../sui/deployment.json';
import { TIER_GIFT } from './look.js';
import { objectUrl } from '../../sui/chain.js';
import { RIDES } from '../rides/registry.js';

const TABS = ['me', 'boards', 'district', 'well'];
// the same pixel art the plush NFTs show in wallets (move/lofiglow/art), served by the app
const LOCAL_ART = ['penguin', 'mini-yeti', 'reindeer', 'santa-lofi', 'golden-lofi'].map((n, k) => `/plush/plush-${k}-${n}.png`);
const DOCS = 'https://github.com/pramadanif/lofiland/blob/main/ARENAS.md';
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// a player's face on the boards: five by five pixels, mirrored, drawn from their address
const face = (a) => {
  const n = [...a.slice(2, 26)].map((c) => parseInt(c, 16) || 0), hue = (n[0] * 16 + n[1]) * 1.41;
  let px = '';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (n[2 + y * 3 + x] % 2) for (const k of x < 2 ? [x, 4 - x] : [2]) px += `<rect x="${k + 1}" y="${y + 1}" width="1" height="1"/>`;
  return `<svg class="face" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><rect width="7" height="7" fill="hsl(${hue} 60% 90%)"/><g fill="hsl(${hue} 55% 45%)">${px}</g></svg>`;
};

export function createPass(ctx, fun) {
  const el = document.getElementById('pass'), body = el.querySelector('.body');
  document.getElementById('passBtn')?.addEventListener('click', () => toggle(true));
  let open = false, tab = 'me', board = Object.keys(D.arenas)[0], token = 0, kept = null;
  const st = fun.economy.st;
  const chain = () => fun.onchain;

  const ME = (kept) => {
    const addr = chain()?.address();
    const plush = st.plush || [0, 0, 0, 0, 0];
    const unclaimed = (() => { try { return JSON.parse(localStorage.getItem('lofiglow.plush.claims.v1') || '[]'); } catch { return []; } })();
    const cards = PLUSH.map((p, k) => `<div class="card ${plush[k] ? '' : 'none'}" style="--c:${p.color}">
        <img src="${LOCAL_ART[k]}" alt=""><b>${p.name.replace(' Plush', '')}</b>
        <span>${p.rarity}</span><em>× ${plush[k]}${unclaimed.filter((u) => u === k).length ? ` · ${unclaimed.filter((u) => u === k).length} to claim` : ''}</em></div>`).join('');
    return `<div class="grid2">
      <div><h4>WALLET</h4>${addr ? `<p class="mono">${short(addr)} <small>${D.network}</small></p>${chain().isGuest ? '<p><small>Guest Pass: kept in this browser only.</small></p>' : ''}` : '<p>Not connected. In the Sui panel (top right): play as a guest in one click, or connect any Sui wallet.</p>'}
        <p>${chain()?.holder ? '<span class="gold">✦ $LOFI holder</span> · gold aura · Golden Flurry Beanie · +15 ❄ daily gift · Giant Claw 10 ❄' : '<small>Hold $LOFI on mainnet for a gold aura, the Golden Flurry Beanie, a bigger daily gift and a cheaper Giant Claw.</small> <a href="https://dexscreener.com/sui/0xd6918afa64d432b84b48088d165b0dda0b7459463a7d66365f7ff890cae22d2d" target="_blank" rel="noopener">$LOFI ↗</a>'}</p></div>
      <div><h4>GLOW</h4><p>Level <b>${st.level}</b> · <b>${st.flakes}</b> ❄</p><p>${st.played.length} games played · ${st.hats.length} hats</p></div>
    </div>
    ${addr ? KEEPSAKES(kept) : ''}
    ${MYSTIC(addr)}
    <h4>PLUSHIES <small>won at the Giant Claw · claim them on Sui with P</small></h4><div class="cards">${cards}</div>`;
  };

  // soulbound, from the wallet on Sui: the Glow Lantern, a badge per arena with a first score, a Patron Lantern per gift
  const KEEPSAKES = (k) => {
    const card = (img, name, line, id) => `<a class="card keep" href="${objectUrl(id)}" target="_blank" rel="noopener"><img src="/nft/${img}.png" alt=""><b>${esc(name)}</b><em>${esc(line)}</em></a>`;
    const cards = k ? [
      ...(k.lantern ? [card('lantern', `Glow Lantern #${k.lantern.number}`, 'lit the well', k.lantern.id)] : []),
      ...k.patrons.map((p) => card('patron', 'Patron Lantern', `gave ${p.sui} SUI`, p.id)),
      ...k.badges.map((b) => card('badge', `${b.name} Badge`, `first score ${b.score}`, b.id)),
    ] : [];
    return `<h4>KEEPSAKES <small>soulbound on Sui: earned, never sold</small></h4>${cards.length ? `<div class="cards keeps">${cards.join('')}</div>`
      : `<p class="dim">${k ? 'Light the Well of Light on Sui for your Glow Lantern; a first score in an arena earns its badge.' : "Couldn't read your wallet just now."}</p>`}`;
  };

  // the wallet's Mystic Yetis (mainnet, kiosks included): pick the one Lofi wears
  const MYSTIC = (addr) => {
    const yetis = chain()?.yetis || [], worn = chain()?.wearing;
    if (!addr) return '';
    if (!yetis.length) return `<h4>MYSTIC YETIS</h4><p class="dim">No Mystic Yeti in this wallet. Hold one (in the wallet or a kiosk) and Lofi wears it: its fur, face pads, head gear, eyes and outfit, seen by everyone in the Den. Holders also get up to +30 ❄ in the daily gift and the Giant Claw for 10 ❄.</p>`;
    const tier = yetis[0].tier;
    const cards = yetis.map((y) => `<button type="button" class="card yeti ${worn?.id === y.id ? 'worn' : ''}" data-wear="${esc(y.id)}">
        <img src="${esc(y.image)}" alt="" loading="lazy"><b>${esc(y.name.replace('Mystic Yeti ', ''))}</b><span>Tier ${y.tier}</span><em>${worn?.id === y.id ? 'WEARING' : 'WEAR'}</em></button>`).join('');
    const plain = `<button type="button" class="card yeti ${worn ? '' : 'worn'}" data-wear=""><img src="${LOCAL_ART[1]}" alt=""><b>Plain Lofi</b><span>no yeti</span><em>${worn ? 'WEAR' : 'WEARING'}</em></button>`;
    return `<h4>MYSTIC YETIS <small>${yetis.length} in your wallet, read on mainnet · Lofi wears the one you pick · +${TIER_GIFT[tier] || 0} ❄ daily gift (Tier ${tier}) · Giant Claw 10 ❄</small></h4>
      <button type="button" class="pxbtn wardrobeBtn" data-wardrobe>👕 OPEN THE MYSTIC WARDROBE <kbd>Y</kbd></button>
      <div class="cards yetis">${cards}${plain}</div>`;
  };

  const BOARDS = async (my) => {
    // every board by where it's played, under its own name and colour
    const games = { 'snowball-smash': { name: 'Snowball Smash', color: '#2f8fe8' }, 'gift-catch': { name: 'Gift Catch', color: '#e0283a' } };
    for (const p of fun.district?.plots || []) if (p.arena) games[p.arena.id] = p.arena;
    for (const g of [...(fun.arcade?.games || []), ...RIDES]) games[g.id] = g;
    const cabinets = (fun.arcade?.games || []).map((g) => g.id), caves = RIDES.map((g) => g.id), all = Object.keys(D.arenas);
    const groups = [['CAVE RIDES', all.filter((s) => caves.includes(s))], ['ARCADE', all.filter((s) => cabinets.includes(s))], ['ARENAS', all.filter((s) => !caves.includes(s) && !cabinets.includes(s))]];
    const title = (s) => esc((games[s]?.name || s.replace(/-/g, ' ')).toUpperCase()), color = (s) => esc(games[s]?.color || '#2c5ea8');
    const pick = groups.filter(([, ids]) => ids.length).map(([label, ids]) => `<div class="row"><span>${label}</span><div>${ids.map((s) => `<button type="button" data-board="${s}" style="--c:${color(s)}" class="${s === board ? 'sel' : ''}">${title(s)}</button>`).join('')}</div></div>`).join('');
    const head = `<div class="pick boards">${pick}</div>`;
    body.innerHTML = `${head}<p class="dim">Reading the leaderboard from Sui…</p>`;
    let r = null;
    try { r = await chain()?.board(board); } catch {}
    if (my !== token) return null;
    const me = chain()?.address();
    const ns = r ? (await chain()?.chain?.suinsNames(r.top.map((e) => e.player)).catch(() => ({}))) || {} : {};
    if (my !== token) return null;
    if (!r) return `${head}<p class="dim">Couldn't reach Sui just now. Try again in a moment.</p>`;
    const best = Math.max(1, ...r.top.map((e) => Number(e.score)));
    const rows = r.top.map((e, i) => {
      const you = me && e.player === me;
      return `<tr class="${you ? 'you' : ''}"><td><b class="rank r${i + 1}">${i + 1}</b></td>
        <td class="mono"><div class="who2">${face(e.player)}${ns[e.player] ? `<b class="suins">${esc(ns[e.player])}</b>` : short(e.player)}${you ? '<i>YOU</i>' : ''}</div></td>
        <td class="bar"><i style="width:${Math.max(3, (Number(e.score) / best) * 100)}%"></i></td><td>${Number(e.score).toLocaleString('en-US')}</td></tr>`;
    }).join('');
    const open = r.top.length < 10 ? `<tr class="free"><td><b class="rank">${r.top.length + 1}</b></td><td colspan="3" class="dim">${r.top.length ? 'This spot is open. Play a round and take it.' : 'No scores yet. Be the first!'}</td></tr>` : '';
    return `${head}<div class="board" style="--c:${color(board)}"><header><b>${title(board)}</b><span>${r.plays} ${r.plays == 1 ? 'play' : 'plays'} on chain</span></header>
      <table><tbody>${rows}${open}</tbody></table></div>
      <p class="proof"><span>✓ replayed by the server</span><span>✓ signed</span><span>✓ checked by Move</span><span>✓ .sui names from SuiNS</span></p>`;
  };

  const DISTRICT = () => {
    const plots = fun.district?.plots || [];
    const items = plots.map((p) => p.arena
      ? `<li><b>${String(p.n).padStart(2, '0')}</b><span style="color:${p.arena.color}">■</span> ${esc(p.arena.name)} <small>by ${esc(p.arena.author)}</small></li>`
      : `<li class="open"><b>${String(p.n).padStart(2, '0')}</b><span>□</span> open plot</li>`).join('');
    const used = plots.filter((p) => p.arena).length;
    return `<p>${used} of ${plots.length} plots built. Each community arena gets a walled plot, a gate sign and a leaderboard on Sui.</p>
      <ul class="plots">${items}</ul>
      <p>Next to the Lofi Igloo, the <b>Lofi Arcade</b> has ${(fun.arcade?.games || []).length} cabinets of 2D games: ${(fun.arcade?.games || []).map((g) => `<span style="color:${g.color}">${esc(g.name)}</span>`).join(', ')}. Every round is replayed on the server before its score goes on chain.</p>
      <p><a href="${DOCS}" target="_blank" rel="noopener">Build an arena ↗</a> <small>one file plus one line in the registry</small></p>`;
  };

  const WELL = async (my) => {
    body.innerHTML = '<p class="dim">Reading the Well of Light from Sui…</p>';
    const [lights, donations] = await Promise.all([chain()?.lights().catch(() => null), chain()?.donations().catch(() => null)]);
    if (my !== token) return null;
    const tier = lights === null ? 0 : tierOf(lights), next = MILESTONES[tier], prev = MILESTONES[tier - 1]?.at ?? 0;
    const pct = next && lights !== null ? Math.round(((lights - prev) / (next.at - prev)) * 100) : 100;
    const steps = MILESTONES.map((m, i) => `<li class="${i < tier ? 'done' : i === tier ? 'next' : ''}"><b>${m.at}</b> ${m.name} <small>${m.what}</small></li>`).join('');
    return `<h4>LOFILAND GLOWS TOGETHER <small>every light on Sui moves everyone closer</small></h4>
    <div class="meter"><i style="width:${pct}%"></i><span>${next ? `${lights ?? '–'} / ${next.at} · next: ${next.name}` : 'every milestone reached'}</span></div>
    <ul class="steps">${steps}</ul>
    <div class="grid2">
      <div><h4>LIGHTS ON CHAIN</h4><p class="big">${lights ?? '–'}</p><p class="dim">players who lit the Well of Light on Sui, each holding a Glow Lantern</p></div>
      <div><h4>REAL GIFTS FROM LOFILAND</h4><p class="big num">${donations ? `${donations.sui.toLocaleString('en-US', { maximumFractionDigits: 2 })} SUI` : '–'}</p><p class="dim">${donations ? `${donations.gifts} gift${donations.gifts === 1 ? '' : 's'} · ` : ''}real SUI on Sui mainnet, straight from the player's wallet to Lofi Foundation; the game never holds it. Playing stays free on testnet.</p></div>
    </div>
    ${FOUNDATION()}
    <p>Lofi Foundation builds clean-water wells with Tayaba in Sindh and Balochistan. Light the Well of Light, then press E there again to give.</p>
    <p><a href="https://donate.lofifoundation.com/" target="_blank" rel="noopener">donate.lofifoundation.com ↗</a></p>`;
  };

  // everything Lofi Foundation's donation address has received, live from mainnet (src/app/api/foundation)
  const FOUNDATION = () => {
    const f = fun.foundation?.data;
    if (!f) return '';
    const n = (v) => Math.round(v).toLocaleString('en-US');
    const ago = (at) => { const m = Math.max(1, Math.round((Date.now() - Date.parse(at)) / 60000)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
    const rows = f.latest.slice(0, 5).map((x) => `<li><a href="https://suiscan.xyz/mainnet/tx/${esc(x.digest)}" target="_blank" rel="noopener">${x.amount < 10 ? x.amount.toFixed(2) : n(x.amount)} ${x.coin}</a> <small>${ago(x.at)}</small></li>`).join('');
    return `<h4>LOFI FOUNDATION, LIVE ON MAINNET <small>everything its official donation address has received, from everyone</small></h4>
      <div class="grid2"><div><p class="big num">${n(f.sui)} SUI</p><p class="dim">+ $${n(f.usdc)} in USDC · ${n(f.gifts)} gifts</p></div>
      <div><p class="dim">latest gifts</p><ul class="steps">${rows}</ul></div></div>`;
  };

  const render = async () => {
    const my = ++token;
    for (const b of el.querySelectorAll('[data-tab]')) b.classList.toggle('sel', b.dataset.tab === tab);
    if (tab === 'me') {
      // at once from what's known here, then with the keepsakes read from Sui
      body.innerHTML = ME({ lantern: null, badges: [], patrons: [], ...kept });
      if (chain()?.address()) kept = await chain().chain.keepsakes().catch(() => null);
      if (my !== token) return;
    }
    const html = tab === 'me' ? ME(kept) : tab === 'district' ? DISTRICT() : tab === 'boards' ? await BOARDS(my) : await WELL(my);
    if (html !== null && my === token) body.innerHTML = html;
  };

  const toggle = (on = !open) => {
    if (on && (fun.shop.open || fun.rides?.open || fun.map?.open || !ctx.isStarted())) return;
    if (on && fun.busy?.()) { ctx.toast('LOFILAND PASS', fun.busy(), 3); return; }
    open = on;
    fun.lock.move = on;
    el.classList.toggle('hidden', !on);
    if (on) render();
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'Tab') { e.preventDefault(); toggle(); return; }
    if (!open) return;
    if (e.code === 'Escape') toggle(false);
    if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
      tab = TABS[(TABS.indexOf(tab) + (e.code === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
      render();
    }
  });
  el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('close')) toggle(false);
    else if (t.dataset.tab) { tab = t.dataset.tab; render(); }
    else if (t.dataset.board) { board = t.dataset.board; render(); }
    else if (t.dataset.wear !== undefined) { chain()?.wear(t.dataset.wear || null); render(); }
    else if (t.dataset.wardrobe !== undefined) { toggle(false); fun.wardrobe?.open(); }
  });

  return { get open() { return open; }, toggle };
}
