// How a Lofimon battle works, and nothing else: no screen, no clock, no Math.random. The same seed and the same
// choices always give the same battle, so it can be tested by the thousand (tools/check-lofimon.mjs) and replayed.
//
// A turn: both sides choose, the faster goes first. Attacks cost breath (0, 1 or 2); everyone gains one a turn.
// A choice carries `timing` 0..2: how well the player hit the ring (0 missed, 1 good, 2 perfect).
import { BY, CLANS, GLOBES, HELP, OTHER, RARITY } from './dex.js';

export const MAX_LV = 12, MAX_BREATH = 4, TIMING = [1, 1.12, 1.25];
export const rngOf = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const against = (a, b) => (CLANS[a].beats === b ? 1.6 : CLANS[b].beats === a ? 0.65 : 1);

export function movesOf(id) {
  const d = BY[id], c = CLANS[d.clan];
  return [
    { kind: 'hit', name: c.quick, clan: d.clan, power: 40, cost: 0, text: 'Costs nothing' },
    { kind: 'hit', name: OTHER[d.other], clan: d.other, power: 58, cost: 1, text: `Hits as ${CLANS[d.other].name}` },
    { kind: 'help', name: HELP[d.help][0], help: d.help, clan: d.clan, cost: 1, text: HELP[d.help][1] },
    { kind: 'hit', sig: true, name: d.sig, clan: d.clan, power: 84, cost: 2, text: { frost: 'May freeze them for a turn', tide: 'Heals you by a quarter of the hit', stone: 'Hardens your skin', storm: 'Often a critical hit', aurora: 'Dazzles: their attacks weaken' }[d.clan] },
  ];
}
export function fighter(id, lv = 1) {
  const d = BY[id], g = 0.78 + lv * 0.04, max = Math.round((d.hp * 1.5 + 66) * g);
  return { id, lv, max, hp: max, atk: d.atk * g, def: d.def * g, spd: d.spd * (0.9 + lv * 0.02), up: { atk: 0, def: 0, spd: 0 }, breath: 2, frozen: false, guard: false, mends: 0, helps: 0 };
}
const lift = (n) => (n >= 0 ? 1 + n * 0.25 : 1 / (1 - n * 0.25)), stat = (f, k) => f[k] * lift(f.up[k]);
const nudge = (f, k, by) => { const was = f.up[k]; f.up[k] = Math.max(-2, Math.min(2, was + by)); return f.up[k] !== was; };
export const xpFor = (lv) => 30 + lv * 22;

export function newBattle({ seed, mine, theirs, wild = false, wit = 0.6, pvp = false, flip = false }) {
  return { rng: rngOf(seed), sides: [{ team: mine, at: Math.max(0, mine.findIndex((f) => f.hp > 0)) }, { team: theirs, at: 0 }], wild, wit, turn: 0, over: null, needSend: false, foeSend: false, throws: 0, pvp, flip };
}
export const active = (b, s) => b.sides[s].team[b.sides[s].at];
const reset = (f) => { f.up = { atk: 0, def: 0, spd: 0 }; f.breath = 2; f.frozen = false; f.guard = false; };
export const damage = (a, d, m, { roll = 0.95, timing = 1, crit = false } = {}) => Math.max(1, Math.round(m.power * 0.5 * (stat(a, 'atk') / stat(d, 'def')) * against(m.clan, BY[d.id].clan) * (BY[a.id].clan === m.clan ? 1.1 : 1) * roll * timing * (crit ? 1.5 : 1) * (d.guard ? 0.5 : 1) * (1 + (a.lv - d.lv) * 0.03)));

// what the other side does: mostly sensible, less so the smaller its wit
function think(b, s) {
  const me = active(b, s), you = active(b, 1 - s), list = movesOf(me.id).map((m, i) => ({ m, i })).filter(({ m }) => m.cost <= me.breath);
  if (b.rng() > b.wit) return { type: 'move', i: list[Math.floor(b.rng() * list.length)].i };
  let best = list[0], top = -1;
  for (const o of list) {
    let v;
    if (o.m.kind === 'hit') { const d = damage(me, you, o.m); v = d >= you.hp ? 200 - o.m.cost : (d / you.hp) * 100 - o.m.cost * 6; }
    else v = { mend: me.hp < me.max * 0.45 && me.mends < 3 ? 62 / (1 + me.mends * 0.6) : 0, guard: me.up.def < 1 ? 20 : 4, howl: me.up.atk < 1 && me.hp > me.max * 0.6 ? 34 : 4, chill: you.up.atk > -1 ? 26 : 4, rush: me.up.spd < 1 && me.hp > me.max * 0.6 ? 24 : 4 }[o.m.help] / (o.m.help === 'mend' ? 1 : 1 + me.helps);
    v *= 0.85 + b.rng() * 0.3; if (v > top) { top = v; best = o; }
  }
  return { type: 'move', i: best.i };
}

function useMove(b, s, i, timing, out) {
  const me = active(b, s), you = active(b, 1 - s), m = movesOf(me.id)[i];
  if (me.frozen) { me.frozen = false; out.push({ k: 'thaw', side: s }); return; }
  me.breath -= m.cost; out.push({ k: 'use', side: s, i, move: m, timing, breath: me.breath });
  if (m.kind === 'help') {
    me.helps++;
    if (m.help === 'mend') { const n = Math.min(me.max - me.hp, Math.round(me.max * 0.33 / (1 + me.mends++))); me.hp += n; out.push({ k: 'heal', side: s, n, hp: me.hp }); }
    if (m.help === 'guard') { me.guard = true; nudge(me, 'def', 1); out.push({ k: 'up', side: s, stat: 'def', by: 1 }); }
    if (m.help === 'howl') out.push({ k: 'up', side: s, stat: 'atk', by: nudge(me, 'atk', 1) ? 1 : 0 });
    if (m.help === 'rush') { me.breath = Math.min(MAX_BREATH, me.breath + 1); out.push({ k: 'up', side: s, stat: 'spd', by: nudge(me, 'spd', 1) ? 1 : 0 }); }
    if (m.help === 'chill') out.push({ k: 'up', side: 1 - s, stat: 'atk', by: nudge(you, 'atk', -1) ? -1 : 0 });
    return;
  }
  const crit = b.rng() < (m.sig && m.clan === 'storm' ? 0.35 : 0.06), n = Math.min(you.hp, damage(me, you, m, { roll: 0.9 + b.rng() * 0.1, timing: TIMING[timing] || 1, crit }));
  you.hp -= n; out.push({ k: 'hit', side: 1 - s, n, hp: you.hp, eff: against(m.clan, BY[you.id].clan), crit, guard: you.guard, clan: m.clan, sig: !!m.sig });
  if (m.sig && you.hp > 0) {
    if (m.clan === 'frost' && b.rng() < 0.3) { you.frozen = true; out.push({ k: 'freeze', side: 1 - s }); }
    if (m.clan === 'aurora' && nudge(you, 'atk', -1)) out.push({ k: 'up', side: 1 - s, stat: 'atk', by: -1 });
  }
  if (m.sig && m.clan === 'tide') { const h = Math.min(me.max - me.hp, Math.round(n * 0.25)); if (h > 0) { me.hp += h; out.push({ k: 'heal', side: s, n: h, hp: me.hp }); } }
  if (m.sig && m.clan === 'stone' && nudge(me, 'def', 1)) out.push({ k: 'up', side: s, stat: 'def', by: 1 });
}
function fallen(b, s, out) {
  if (active(b, s).hp > 0) return false;
  out.push({ k: 'faint', side: s });
  const next = b.sides[s].team.findIndex((f) => f.hp > 0);
  if (next < 0) { b.over = s === 1 ? 'win' : 'loss'; out.push({ k: 'end', how: b.over }); } else if (s === 1 && b.pvp) b.foeSend = true; else if (s === 1) { b.sides[1].at = next; reset(active(b, 1)); out.push({ k: 'send', side: 1, to: next }); } else b.needSend = true;
  return true;
}
// how likely a throw is to hold: the weaker it is, the better the globe, the truer the throw
export const catchOdds = (f, globe, timing) => Math.max(0.02, Math.min(0.98, RARITY[BY[f.id].rarity].catch * GLOBES[globe].power * (1.15 - (f.hp / f.max) * 0.95) * [0.8, 1, 1.25][timing] * (f.frozen ? 1.3 : 1)));

// Two players: both have chosen, and each of them works the same battle out on their own screen with themselves as
// side 0. `flip` is true on exactly one of the two, so a toss of the coin falls the same way for both.
export const health = (b) => { const [m, t] = b.sides.map((s) => s.team.reduce((n, f) => n + f.hp, 0)); return b.flip ? t * 10000 + m : m * 10000 + t; };
function fit(b, s, a) { // anything that isn't allowed becomes the free attack
  const S = b.sides[s], ready = (i) => S.team[i]?.hp > 0; if (s ? b.foeSend : b.needSend) return { type: 'send', to: ready(a?.to) ? a.to : S.team.findIndex((f) => f.hp > 0) };
  if (a?.type === 'swap' && a.to !== S.at && ready(a.to)) return a; const f = active(b, s), ok = a?.type === 'move' && movesOf(f.id)[a.i]?.cost <= f.breath; return { type: 'move', i: ok ? a.i : 0, timing: ok && [1, 2].includes(a.timing) ? a.timing : 0 };
}
function both(b, mine, theirs) {
  const out = [], go = (s, to, swap) => { b.sides[s].at = to; reset(active(b, s)); out.push({ k: 'send', side: s, to, swap }); };
  if (b.needSend || b.foeSend) { const s = b.needSend ? 0 : 1; go(s, fit(b, s, s ? theirs : mine).to); b.needSend = b.foeSend = false; return out; }
  b.turn++; const acts = [fit(b, 0, mine), fit(b, 1, theirs)], sides = b.flip ? [1, 0] : [0, 1]; for (const s of sides) if (acts[s].type === 'swap') go(s, acts[s].to, true);
  const coin = b.rng() < 0.5 ? 0 : 1, rank = (s) => (movesOf(active(b, s).id)[acts[s].i].help === 'guard' ? 1e6 : 0) + stat(active(b, s), 'spd'), order = sides.filter((s) => acts[s].type === 'move'); if (order.length > 1) { const [x, y] = order.map(rank); if (y > x || (x === y && coin)) order.reverse(); }
  for (const s of order) { useMove(b, s, acts[s].i, acts[s].timing, out); if (fallen(b, 1 - s, out)) break; }
  if (!b.over) for (const s of [0, 1]) { const f = active(b, s); f.guard = false; if (f.hp > 0) f.breath = Math.min(MAX_BREATH, f.breath + 1); }
  return out;
}

// one whole turn; returns what happened, in order, for the arena to act out
export function turn(b, a, c) {
  const out = []; if (b.over) return out; if (b.pvp) return both(b, a, c);
  const me = b.sides[0];
  if (b.needSend) { if (a.type !== 'send' || !(me.team[a.to]?.hp > 0)) return out; me.at = a.to; reset(active(b, 0)); b.needSend = false; out.push({ k: 'send', side: 0, to: a.to }); return out; }
  if (a.type === 'move' && !(movesOf(active(b, 0).id)[a.i]?.cost <= active(b, 0).breath)) return out;
  if (a.type === 'swap' && (a.to === me.at || !(me.team[a.to]?.hp > 0))) return out;
  if (a.type === 'globe' && !b.wild) return out;
  b.turn++;
  const foe = think(b, 1); let order = [1];
  if (a.type === 'run') { b.over = 'left'; out.push({ k: 'end', how: 'left' }); return out; }
  if (a.type === 'swap') { me.at = a.to; reset(active(b, 0)); out.push({ k: 'send', side: 0, to: a.to, swap: true }); }
  if (a.type === 'globe') {
    const f = active(b, 1), p = catchOdds(f, a.globe, a.timing || 0); b.throws++; let shakes = 0; const each = Math.cbrt(p); while (shakes < 3 && b.rng() < each) shakes++;
    out.push({ k: 'globe', globe: a.globe, shakes, caught: shakes === 3 }); if (shakes === 3) { b.over = 'caught'; out.push({ k: 'end', how: 'caught' }); return out; }
  }
  if (a.type === 'move') { const x = stat(active(b, 0), 'spd'), y = stat(active(b, 1), 'spd'); order = x > y || (x === y && b.rng() < 0.5) ? [0, 1] : [1, 0]; if (movesOf(active(b, 0).id)[a.i].help === 'guard') order = [0, 1]; }
  for (const s of order) { useMove(b, s, s ? foe.i : a.i, s ? 0 : a.timing || 0, out); if (fallen(b, 1 - s, out)) break; }
  if (!b.over) for (const s of [0, 1]) { const f = active(b, s); f.guard = false; if (f.hp > 0) f.breath = Math.min(MAX_BREATH, f.breath + 1); }
  return out;
}

// who wanders the arena: commoner ones more often, and a little weaker or stronger than your best
export function wildOne(rng, best, avoid = []) {
  const r = rng(), rare = r < 0.6 ? 'common' : r < 0.92 ? 'rare' : 'legend', pool = Object.values(BY).filter((d) => d.rarity === rare && !avoid.includes(d.id)), d = pool[Math.floor(rng() * pool.length)];
  return { id: d.id, lv: Math.max(1, Math.min(MAX_LV, best - 1 + Math.floor(rng() * 3) + (rare === 'legend' ? 1 : 0))) };
}
export const best = (b) => think(b, 0); // the same head for the other chair: used by the checks
