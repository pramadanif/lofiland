// The Lofidex on Sui (move/lofiglow/sources/lofimon.move): one object in the player's wallet that holds everything in
// save.js, so the collection is not tied to one browser. The browser keeps its own copy and the game never waits for
// the chain. A wallet asks before every save, so that is a button; the Guest Pass signs by itself, so that saves as you go.
import { DEX, BY } from './dex.js';
import { MAX_LV } from './rules.js';

const kind = (id) => BY[id].n - 1, GLOBE = ['snow', 'gold', 'aurora'], int = (v, max = 0xffffffff) => Math.min(max, Math.max(0, Math.floor(Number(v) || 0)));
export const blank = () => ({ mons: {}, seen: {}, team: [], globes: { snow: 10, gold: 1, aurora: 0 }, cup: { best: 0, wins: 0 }, duel: { played: 0, won: 0 } });

// the save as the contract takes it
export function pack(r) {
  const ids = Object.keys(r.mons).filter((id) => BY[id]).sort((a, b) => BY[a].n - BY[b].n), won = int(r.duel?.won); let seen = 0;
  for (const id of [...ids, ...Object.keys(r.seen).filter((k) => BY[k] && r.seen[k])]) seen |= 1 << kind(id);
  return { kinds: ids.map(kind), levels: ids.map((id) => Math.max(1, int(r.mons[id].lv, MAX_LV))), xps: ids.map((id) => int(r.mons[id].xp, 0xffff)), caught: ids.map((id) => Math.max(1, int(r.mons[id].n))),
    seen, team: [...new Set(r.team)].filter((id) => ids.includes(id)).slice(0, 3).map(kind), globes: GLOBE.map((k) => Math.max(k === 'snow' ? 10 : 0, int(r.globes[k]))), // (every visit starts with ten snow globes)
    cupBest: int(r.cup.best, 8), cupWins: int(r.cup.wins), duels: Math.max(won, int(r.duel?.played)), duelsWon: won };
}
export function unpack(p) {
  const r = blank(); p.kinds.forEach((k, i) => { if (DEX[k]) r.mons[DEX[k].id] = { lv: p.levels[i], xp: p.xps[i], n: p.caught[i] }; }); DEX.forEach((d, k) => { if ((p.seen >> k) & 1) r.seen[d.id] = 1; });
  r.team = p.team.map((k) => DEX[k]?.id).filter((id) => r.mons[id]); GLOBE.forEach((k, i) => { r.globes[k] = p.globes[i] ?? 0; }); r.cup = { best: p.cupBest, wins: p.cupWins }; r.duel = { played: p.duels, won: p.duelsWon }; return r;
}
// two copies that went their own ways: the best of both, so nobody loses a friend
export function merge(a, b) {
  const r = blank(), most = (x, y) => Math.max(x || 0, y || 0);
  for (const id of new Set([...Object.keys(a.mons), ...Object.keys(b.mons)])) { const x = a.mons[id], y = b.mons[id], top = !y || (x && (x.lv > y.lv || (x.lv === y.lv && x.xp >= y.xp))) ? x : y; r.mons[id] = { lv: top.lv, xp: top.xp, n: most(x?.n, y?.n) }; }
  r.seen = { ...a.seen, ...b.seen }; r.team = (a.team.length ? a : b).team.filter((id) => r.mons[id]); for (const k of GLOBE) r.globes[k] = most(a.globes[k], b.globes[k]);
  r.cup = { best: most(a.cup.best, b.cup.best), wins: most(a.cup.wins, b.cup.wins) }; r.duel = { played: most(a.duel?.played, b.duel?.played), won: most(a.duel?.won, b.duel?.won) }; return r;
}
export const sum = (r) => JSON.stringify(pack(r));

// What this browser should hold, given what is on Sui. `was` is what it knew the last time: { owner, id, saves, sum }.
export function settle(local, dexes, was, who) {
  const top = dexes[0]; if (!top) return local; const far = dexes.map((d) => unpack(d)).reduce(merge), same = was?.owner === who;
  if (same && was.id === top.id && was.saves === top.saves && dexes.length === 1) return local; // nobody else has saved: ours is the newer
  if (!Object.keys(local.mons).length || (same && was.sum === sum(local))) return far; // nothing new here: theirs is
  return merge(local, far);
}

const AUTO_MS = 5 * 60_000, AUTO_MAX = 8; // a guest's own saves: spaced out, so the free gas lasts the day
export function createCloud({ chain, rec, save, stash, onChange }) {
  const on = !!chain?.lofimon, st = { busy: '', error: '', at: 0, ready: false }; let line = Promise.resolve(), auto = 0, autos = 0;
  const who = () => (on ? chain.address() : null), owned = () => Object.keys(rec.mons).length, tell = () => onChange?.();
  const hold = (r) => { for (const k of ['mons', 'seen', 'team', 'globes', 'cup', 'duel']) rec[k] = r[k]; };
  const queue = (fn) => { const p = line.then(fn); line = p.catch(() => {}); return p; };
  async function pull() {
    const me = who(); if (!me) { st.ready = false; tell(); return; }
    const dexes = await chain.lofidexes(me); if (who() !== me) return; const guest = chain.isGuest(); let was = rec.sync;
    // another wallet on this computer has its own collection; a guest's moves along into the wallet
    if (was && was.owner !== me && !was.guest && !guest) { stash.put(was.owner, rec); hold(blank()); const old = stash.get(me); if (old) hold(old); was = old?.sync || null; }
    hold(settle(rec, dexes, was, me)); const top = dexes[0]; rec.sync = { owner: me, guest, id: top?.id || null, saves: top?.saves || 0, sum: top ? sum(unpack(top)) : '' };
    st.at = top?.savedMs || 0; st.ready = true; st.error = ''; save(); tell();
  }
  const api = {
    on, get busy() { return st.busy; }, get error() { return st.error; }, get at() { return st.at; }, get id() { return rec.sync?.owner === who() ? rec.sync.id : null; },
    // 'off' (no contract), 'local' (no wallet), 'looking', 'new' (something to save) or 'safe'
    get state() { if (!on) return 'off'; if (!who()) return 'local'; if (!st.ready || rec.sync?.owner !== who()) return st.error ? 'new' : 'looking'; return !owned() || sum(rec) === rec.sync.sum ? 'safe' : 'new'; },
    pull: () => (on ? queue(pull).catch((e) => { st.error = 'Sui can’t be reached right now'; console.warn('lofidex:', e); tell(); }) : Promise.resolve()),
    // true once everything is on Sui
    save: () => queue(async () => {
      if (!who() || !owned()) return false; st.busy = chain.isGuest() ? 'Saving…' : 'Check your wallet…'; st.error = ''; tell();
      try {
        await pull(); if (api.state === 'safe') return true;
        const me = who(), sent = pack(rec); await chain.saveLofidex(rec.sync.id, sent); const top = (await chain.lofidexes(me))[0]; if (who() !== me) return true;
        rec.sync = { owner: me, guest: chain.isGuest(), id: top?.id || rec.sync.id, saves: top?.saves || rec.sync.saves + 1, sum: JSON.stringify(sent) }; st.at = top?.savedMs || Date.now(); save(); return true;
      } catch (e) { const m = String(e?.message || e); console.warn('lofidex:', m); st.error = /reject|cancel|denied/i.test(m) ? 'Cancelled in the wallet' : /free gas/.test(m) ? 'Today’s free gas is used up. It is safe here until tomorrow' : 'That didn’t go through. Try again in a moment'; return false; } finally { st.busy = ''; tell(); }
    }),
    // the Guest Pass needs no asking
    glide(soon = false) { if (!on || !chain.isGuest() || st.busy || autos >= AUTO_MAX || api.state !== 'new' || Date.now() - auto < (soon ? 60_000 : AUTO_MS)) return; auto = Date.now(); autos++; void api.save(); },
  };
  return api;
}
