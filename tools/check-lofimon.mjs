// Checks the Lofimon and their battles: node tools/check-lofimon.mjs
import fs from 'node:fs';
import { BY, CLANS, CUP, DEX, HELP, OTHER, STARTERS } from '../src/game/lofimon/dex.js';
import { active, against, best, catchOdds, fighter, health, movesOf, newBattle, rngOf, turn, wildOne } from '../src/game/lofimon/rules.js';
const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, bodies = JSON.parse(fs.readFileSync(new URL('../src/game/lofimon/bodies.json', import.meta.url)));
ok(DEX.length === 30 && new Set(DEX.map((d) => d.name)).size === 30 && new Set(DEX.map((d) => d.sig)).size === 30, 'thirty, each with its own name and signature');
for (const c of Object.keys(CLANS)) { ok(DEX.filter((d) => d.clan === c).length === 6, `${c}: six of them`); ok(DEX.filter((d) => d.clan === c && d.rarity === 'legend').length === 1, `${c}: one legend`); ok(against(c, CLANS[c].beats) > 1 && against(CLANS[c].beats, c) < 1, `${c}: the ring holds`); }
for (const d of DEX) { ok(bodies[d.id]?.parts.body && fs.existsSync(new URL(`../public/models/lofimon/${d.id}.glbz`, import.meta.url)), `${d.id}: a body`); ok(HELP[d.help] && OTHER[d.other] && d.other !== d.clan && movesOf(d.id).length === 4, `${d.id}: four moves`); }
for (const c of CUP) ok(c.team.every((id) => BY[id]), `${c.name}: a real team`); ok(STARTERS.every((s) => BY[s]), 'starters');
const play = (seed, A, B, wit = 1) => { const b = newBattle({ seed, mine: A, theirs: B, wit }); let n = 0; while (!b.over && n++ < 300) { if (b.needSend) turn(b, { type: 'send', to: b.sides[0].team.findIndex((f) => f.hp > 0) }); else turn(b, { ...best(b), timing: 1 }); } ok(b.over, `battle ${seed} ends`); for (const s of b.sides) for (const f of s.team) ok(f.hp >= 0 && f.hp <= f.max && Number.isInteger(f.hp), 'health stays whole'); return b; };
// the same seed twice is the same battle
{ const f = () => { const b = play(7, [fighter('howlrime', 5)], [fighter('ninelume', 5)]); return `${b.turn} ${b.over} ${active(b, 0).hp}`; }; ok(f() === f(), 'replays the same'); }
// everyone against everyone in their own class
const win = {}, len = []; for (const a of DEX) { let w = 0, n = 0; for (const c of DEX) { if (c.id === a.id || c.rarity !== a.rarity) continue; for (let k = 0; k < 40; k++) { const flip = k & 1, b = play(k * 977 + a.n * 31 + c.n, [fighter(flip ? c.id : a.id, 5)], [fighter(flip ? a.id : c.id, 5)]); w += (b.over === 'win') !== !!flip; n++; len.push(b.turn); } } win[a.id] = w / n; }
const T = DEX.map((d) => [d.name, d.rarity, Math.round(win[d.id] * 100)]).sort((a, b) => b[2] - a[2]); len.sort((a, b) => a - b);
for (const [n, , w] of T) ok(w > 25 && w < 75, `${n} wins ${w}% in its class`);
const cup = CUP.map((c, i) => { let w = 0; for (let k = 0; k < 200; k++) w += play(k + i * 1000, ['howlrime', 'jellumi', 'auristag'].map((id) => fighter(id, Math.min(12, i + 2))), c.team.map((id) => fighter(id, c.lv)), 0.55 + i * 0.05).over === 'win'; return Math.round(w / 2); });
if (process.argv.includes('-v')) { console.log(T.map((t) => `${t[0]} ${t[2]}%`).join(', ')); }
// two players: each screen works the match out for itself, and both must come to the same end
{ let turns = 0, first = 0; const N = 600; for (let k = 0; k < N; k++) { const q = rngOf(k + 5), pick = () => [0, 1, 2].map(() => DEX[Math.floor(q() * 30)].id), A = pick(), B = k % 9 ? pick() : [...A], T = (x) => x.map((id) => fighter(id, 8)), a = newBattle({ seed: k, mine: T(A), theirs: T(B), pvp: true }), b = newBattle({ seed: k, mine: T(B), theirs: T(A), pvp: true, flip: true }); let n = 0;
  while (!a.over && !b.over && n++ < 400) { const any = () => ({ type: ['move', 'move', 'move', 'swap', 'send', 'junk'][Math.floor(q() * 6)], i: Math.floor(q() * 5), to: Math.floor(q() * 4), timing: Math.floor(q() * 4) }), x = any(), y = any(), ea = turn(a, x, y), eb = turn(b, y, x); if (health(a) !== health(b) || ea.length !== eb.length || a.needSend !== b.foeSend || a.foeSend !== b.needSend) { bad.push(`duel ${k}: the two screens disagree at step ${n}`); break; } }
  ok(a.over && b.over && a.over !== b.over, `duel ${k}: no end (${a.over}, ${b.over})`); turns += a.turn; first += a.over === 'win'; } ok(first / N > 0.42 && first / N < 0.58, `duels: the first player wins ${first} of ${N}`); console.log(`duels: ${N} played on two screens each, ${Math.round(turns / N)} turns on average, first player won ${Math.round((first / N) * 100)}%`); }
const r = rngOf(3), seen = {}; for (let i = 0; i < 4000; i++) { const w = wildOne(r, 4); seen[w.id] = (seen[w.id] || 0) + 1; } ok(Object.keys(seen).length === 30, 'all thirty turn up in the wild');
const f = fighter('boreadrake', 5), g = fighter('erminip', 5); const odds = (x, hp) => ['snow', 'gold', 'aurora'].map((k) => { x.hp = Math.round(x.max * hp); return `${Math.round(catchOdds(x, k, 1) * 100)}%`; }).join('/');
console.log(`turns: median ${len[len.length >> 1]}, longest ${len.at(-1)} · Cup win rate, a rare team one level up to level: ${cup.join(' ')}`);
console.log(`catching (snow/gold/aurora): common full ${odds(g, 1)}, weak ${odds(g, 0.2)}; legend full ${odds(f, 1)}, weak ${odds(f, 0.2)}`);
console.log(bad.length ? [...new Set(bad)].join('\n') : 'thirty Lofimon: all good'); process.exit(bad.length ? 1 : 0);
