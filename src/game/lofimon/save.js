// What you have found, raised and won: the browser's copy (cloud.js keeps it on Sui as well, once there is a wallet).
import { BY } from './dex.js';
import { MAX_LV, fighter, xpFor } from './rules.js';
const KEY = 'lofiland.lofimon.v1';
export const rec = { mons: {}, seen: {}, team: [], globes: { snow: 10, gold: 1, aurora: 0 }, cup: { best: 0, wins: 0 }, duel: { played: 0, won: 0 }, welcomed: false };
try { Object.assign(rec, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
for (const id of Object.keys(rec.mons)) if (!BY[id]) delete rec.mons[id];
rec.team = rec.team.filter((id) => rec.mons[id]).slice(0, 3);
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch {} };
// one browser, several wallets: each one's own collection
export const stash = { put: (who, r) => { try { localStorage.setItem(`${KEY}.${who}`, JSON.stringify(r)); } catch {} }, get: (who) => { try { const r = JSON.parse(localStorage.getItem(`${KEY}.${who}`) || 'null'); return r?.mons ? r : null; } catch { return null; } } };
export const owned = () => Object.keys(rec.mons).length;
export const topLevel = () => Math.max(1, ...Object.values(rec.mons).map((m) => m.lv));
export const team = () => rec.team.map((id) => fighter(id, rec.mons[id].lv));
export const see = (id) => { if (!rec.seen[id]) { rec.seen[id] = 1; save(); } };
// a new friend, or more practice for the one you have; true if it is new
export function keep(id, lv) { rec.seen[id] = 1; const old = rec.mons[id]; if (old) { old.n++; gain(id, 40 + lv * 8); save(); return false; } rec.mons[id] = { lv, xp: 0, n: 1 }; if (rec.team.length < 3) rec.team.push(id); save(); return true; }
export function gain(id, xp) { const m = rec.mons[id]; if (!m || m.lv >= MAX_LV) return 0; let up = 0; m.xp += xp; while (m.lv < MAX_LV && m.xp >= xpFor(m.lv)) { m.xp -= xpFor(m.lv); m.lv++; up++; } save(); return up; }
export function toggle(id) { const i = rec.team.indexOf(id); if (i >= 0) { if (rec.team.length > 1) rec.team.splice(i, 1); } else { if (rec.team.length >= 3) rec.team.shift(); rec.team.push(id); } save(); }
