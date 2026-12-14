// The Den Pass (Tab): everything you are and own in the Den, and what the
// whole Den has done together, read live from Sui where it lives there.
// ME: wallet, Glow Level, $LOFI holder perk, plushies and keepsakes.
// BOARDS: each on-chain arena's top ten. DISTRICT: the district's plots, who
// built what and how often it's played. WELL: the Den's lights and
// donations to Lofi Foundation, and a way to give.
import { PLUSH } from '../arenas/claw.js';
import { MILESTONES, tierOf } from './milestones.js';
import D from '../../sui/deployment.json';

const TABS = ['me', 'boards', 'district', 'well'];
// the same pixel art the plush NFTs show in wallets (move/lofiglow/art), served by the app
const LOCAL_ART = ['penguin', 'mini-yeti', 'reindeer', 'santa-lofi', 'golden-lofi'].map((n, k) => `/plush/plush-${k}-${n}.png`);
const DOCS = 'https://github.com/pramadanif/lofiglow/blob/main/ARENAS.md';
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createPass(ctx, fun) {
  const el = document.getElementById('pass'), body = el.querySelector('.body');
  document.getElementById('passBtn')?.addEventListener('click', () => toggle(true));
  let open = false, tab = 'me', board = Object.keys(D.arenas)[0], token = 0;
  const st = fun.economy.st;
  const chain = () => fun.onchain;

  const ME = () => {
    const addr = chain()?.address();
    const plush = st.plush || [0, 0, 0, 0, 0];
    const unclaimed = (() => { try { return JSON.parse(localStorage.getItem('lofiglow.plush.claims.v1') || '[]'); } catch { return []; } })();
    const cards = PLUSH.map((p, k) => `<div class="card ${plush[k] ? '' : 'none'}" style="--c:${p.color}">
        <img src="${LOCAL_ART[k]}" alt=""><b>${p.name.replace(' Plush', '')}</b>
        <span>${p.rarity}</span><em>× ${plush[k]}${unclaimed.filter((u) => u === k).length ? ` · ${unclaimed.filter((u) => u === k).length} to claim` : ''}</em></div>`).join('');
    return `<div class="grid2">
      <div><h4>WALLET</h4>${addr ? `<p class="mono">${short(addr)} <small>${D.network}</small></p>` : '<p>Not connected. Use the Sui panel (top right); Slush signs in with Google.</p>'}
        <p>${chain()?.holder ? '<span class="gold">✦ $LOFI holder</span> · gold aura · Golden Flurry Beanie · +15 ❄ daily gift · Giant Claw 10 ❄' : '<small>Hold $LOFI on mainnet for a gold aura, the Golden Flurry Beanie, a bigger daily gift and a cheaper Giant Claw.</small> <a href="https://dexscreener.com/sui/0xd6918afa64d432b84b48088d165b0dda0b7459463a7d66365f7ff890cae22d2d" target="_blank" rel="noopener">$LOFI ↗</a>'}</p></div>
      <div><h4>GLOW</h4><p>Level <b>${st.level}</b> · <b>${st.flakes}</b> ❄</p><p>${st.played.length} games played · ${st.hats.length} hats</p></div>
    </div>
    <h4>PLUSHIES <small>won at the Giant Claw · claim them on Sui with P</small></h4><div class="cards">${cards}</div>`;
  };

  const BOARDS = async (my) => {
    const names = { 'snowball-smash': 'Snowball Smash', 'gift-catch': 'Gift Catch' };
    for (const p of fun.district?.plots || []) if (p.arena) names[p.arena.id] = p.arena.name;
    for (const g of fun.arcade?.games || []) names[g.id] = `🕹 ${g.name}`;
    const pick = Object.keys(D.arenas).map((s) => `<button type="button" data-board="${s}" class="${s === board ? 'sel' : ''}">${esc(names[s] || s)}</button>`).join('');
    const head = `<div class="pick">${pick}</div>`;
    body.innerHTML = `${head}<p class="dim">Reading the leaderboard from Sui…</p>`;
    let r = null;
    try { r = await chain()?.board(board); } catch {}
    if (my !== token) return null;
    const me = chain()?.address();
    if (!r) return `${head}<p class="dim">Couldn't reach Sui just now. Try again in a moment.</p>`;
    const rows = r.top.length
      ? r.top.map((e, i) => `<tr class="${me && e.player === me ? 'you' : ''}"><td>${i + 1}</td><td class="mono">${short(e.player)}${me && e.player === me ? ' (you)' : ''}</td><td>${e.score}</td></tr>`).join('')
      : '<tr><td colspan="3" class="dim">No scores yet. Be the first!</td></tr>';
    return `${head}<table><thead><tr><th>#</th><th>player</th><th>score</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="dim">${r.plays} plays on chain · scores are signed by the game server and checked by the Move contract</p>`;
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
      <div><h4>DONATIONS</h4><p class="big">${donations ?? '–'}</p><p class="dim">sent straight to Lofi Foundation's address in the same transaction; the game never holds them</p></div>
    </div>
    <p>Lofi Foundation builds clean-water wells with Tayaba in Sindh and Balochistan. Light the well at the cave, then press E there again to give.</p>
    <p><a href="https://donate.lofifoundation.com/" target="_blank" rel="noopener">donate.lofifoundation.com ↗</a></p>`;
  };

  const render = async () => {
    const my = ++token;
    for (const b of el.querySelectorAll('[data-tab]')) b.classList.toggle('sel', b.dataset.tab === tab);
    const html = tab === 'me' ? ME() : tab === 'district' ? DISTRICT() : tab === 'boards' ? await BOARDS(my) : await WELL(my);
    if (html !== null && my === token) body.innerHTML = html;
  };

  const toggle = (on = !open) => {
    if (on && (fun.games.active || fun.shop.open || fun.rides?.open || !ctx.isStarted())) return;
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
  });

  return { get open() { return open; }, toggle };
}
