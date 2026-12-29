// The Lofidex: all thirty, the ones you have not met as shadows, your team of three, and the ring of clans.
import { BY, CLANS, DEX, GLOBES, RARITY } from './dex.js';
import { movesOf, xpFor, MAX_LV } from './rules.js';
import { rec, owned, toggle } from './save.js';
import { chip } from './battle.js';
import * as sfx from './sound.js';
import { objectUrl } from '../../sui/chain.js';

export const icon = (id, cls = '') => { const i = BY[id].n - 1; return `<i class="mon ${cls}" style="background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%"></i>`; };
const ago = (ms) => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
// where the collection lives: a line under the title, with the one thing to do about it
const home = (c, chain) => {
  if (!c || c.state === 'off') return ''; const b = (k, l, main) => `<button type="button" data-sui="${k}" class="${main ? 'main' : ''}" ${c.busy ? 'disabled' : ''}>${l}</button>`, guest = chain.isGuest(), err = c.error ? ` <em>${c.error}.</em>` : '';
  const T = c.busy ? [c.busy, ''] : { local: ['<b>Only in this browser.</b> Keep your Lofimon on Sui, and they are there on any device. Free, gas is on us.', b('connect', 'Wallet or Google', 1) + b('guest', 'Guest Pass')], looking: ['Looking for your Lofimon on Sui…', ''],
    new: [`<b>${c.id ? 'New since your last save' : 'Not on Sui yet'}.</b>${c.at ? ` Last saved ${ago(c.at)}.` : ''}`, b('save', 'Save to Sui', 1)], safe: [owned() ? `<b>Safe on Sui.</b> Saved ${ago(c.at)}.` : 'Your first Lofimon will be kept on Sui.', c.id ? `<a href="${objectUrl(c.id)}" target="_blank" rel="noreferrer">See it on chain</a>` : ''] }[c.state];
  return `<div class="home ${c.busy ? 'busy' : c.state}"><i></i><p>${T[0]}${err}${guest && !c.busy ? ' <span>Your Guest Pass lives in this browser; a wallet or Google opens them anywhere.</span>' : ''}</p>${T[1]}${guest && !c.busy ? b('connect', 'Wallet or Google') : ''}</div>`;
};
export function createBook(page, onClose, sui = {}) {
  const el = document.createElement('div'); el.id = 'lmBook'; el.className = 'hidden'; page.appendChild(el); let on = false, pick = null, asking = null;
  const bar = (k, v) => `<div class="st"><span>${k}</span><i><u style="width:${Math.min(100, (v / 120) * 100)}%"></u></i></div>`;
  const draw = () => {
    const d = BY[pick] || DEX[0], have = rec.mons[d.id], met = rec.seen[d.id];
    el.innerHTML = `<div class="bk"><header><img class="logo" src="/lofimon/logo.webp" alt="Lofimon"><b>LOFIDEX</b><span>${owned()} of 30 found</span><span class="gs">${Object.entries(GLOBES).map(([k, g]) => `<q style="--c:${g.color}"></q>${rec.globes[k]}`).join(' ')}</span><button type="button" data-x>Close <kbd>B</kbd></button></header>${home(sui.cloud?.(), sui.chain)}
      <main><div class="grid">${DEX.map((m) => `<button type="button" data-id="${m.id}" style="--c:${CLANS[m.clan].color}" class="${rec.mons[m.id] ? 'have' : rec.seen[m.id] ? 'met' : 'new'} ${m.id === d.id ? 'on' : ''}">${icon(m.id)}<small>${rec.seen[m.id] ? m.name : `#${String(m.n).padStart(2, '0')}`}</small>${rec.team.includes(m.id) ? '<em>TEAM</em>' : ''}</button>`).join('')}</div>
      <aside style="--c:${CLANS[d.clan].color}">${icon(d.id, `big ${have ? '' : met ? 'met' : 'new'}`)}<h3>${met ? d.name : '???'} <span>${'★'.repeat(RARITY[d.rarity].stars)}</span></h3><p class="cl">${met ? chip(d.clan) : ''} ${have ? `Lv ${have.lv}${have.lv < MAX_LV ? ` · ${have.xp} / ${xpFor(have.lv)} xp` : ' · top level'}` : met ? 'Met, not caught yet' : `${RARITY[d.rarity].name}. Still out there somewhere.`}</p>
        ${met ? `<p>${d.note}</p>${bar('Health', d.hp)}${bar('Attack', d.atk)}${bar('Defence', d.def)}${bar('Speed', d.spd)}<ul>${movesOf(d.id).map((m) => `<li style="--c:${CLANS[m.clan].color}"><b>${m.name}</b> ${m.text}</li>`).join('')}</ul>` : ''}
        ${have ? `<button type="button" class="go" data-team>${rec.team.includes(d.id) ? (rec.team.length > 1 ? 'Rest it' : 'Your only teammate') : 'Put it in the team'}</button>` : ''}
        <p class="ring">${Object.values(CLANS).map((c) => c.why).join(' · ')}</p></aside></main></div>`;
  };
  const show = (html) => { el.innerHTML = html; el.classList.remove('hidden'); on = true; };
  const api = {
    get open() { return on; }, get asking() { return !!asking; },
    show(id) { pick = id || pick || rec.team[0] || DEX[0].id; asking = null; el.classList.remove('hidden'); on = true; draw(); sfx.pop(); },
    refresh() { if (!on || asking) return; const y = el.querySelector('.grid')?.scrollTop || 0; draw(); el.querySelector('.grid').scrollTop = y; },
    close() { if (!on) return false; if (asking) { const a = asking; asking = null; on = false; el.classList.add('hidden'); a.res(a.esc); return true; } on = false; el.classList.add('hidden'); onClose?.(); return true; },
    // a card with a few buttons: resolves to the value of the one pressed (Escape: the last)
    ask(title, body, buttons) { return new Promise((res) => { asking = { res, esc: buttons.at(-1)[0], first: buttons[0][0] }; show(`<div class="bk ask"><h2>${title}</h2>${body}<div class="bs">${buttons.map(([v, l], i) => `<button type="button" class="${i ? '' : 'go'}" data-v="${v}">${l}${i ? '' : ' <kbd>E</kbd>'}</button>`).join('')}</div></div>`); }); },
    press(code) { if (code === 'Escape' || (code === 'KeyB' && !asking)) { api.close(); return; } if (asking && (code === 'KeyE' || code === 'Enter' || code === 'Space')) { answer(asking.first); return; } if (asking) return; const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 6, ArrowUp: -6 }[code]; if (k) { const i = DEX.findIndex((d) => d.id === pick); pick = DEX[(i + k + 30) % 30].id; draw(); } else if (code === 'KeyE' && rec.mons[pick]) { toggle(pick); draw(); } },
  };
  const answer = (v) => { const a = asking; asking = null; on = false; el.classList.add('hidden'); sfx.pop(); a.res(v); };
  el.addEventListener('click', (e) => { const s = e.target.closest('[data-sui]'); if (s) { sfx.pop(); sui.act?.(s.dataset.sui); return; } const v = e.target.closest('[data-v]'); if (v) { answer(v.dataset.v); return; } if (e.target.closest('[data-x]') || (e.target === el && !asking)) { api.close(); return; } const b = e.target.closest('[data-id]'); if (b) { const y = el.querySelector('.grid').scrollTop; pick = b.dataset.id; sfx.pop(); draw(); el.querySelector('.grid').scrollTop = y; return; } if (e.target.closest('[data-team]')) { toggle(pick); sfx.chime(5); draw(); } });
  return api;
}
