// Checks Lofi University's lessons and experiments: node tools/check-university.mjs
import { DEPTS, DRAW } from '../src/game/university/lessons.js';
import { DEMOS, TIMELINE, titrationPH } from '../src/game/university/demos.js';
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
ok(DEPTS.length === 10, 'ten departments');
for (const d of DEPTS) {
  ok(d.lessons.length === 3 && DEMOS[d.id] && d.quiz.length > DRAW, `${d.id}: 3 lessons, a demo, more questions than a quiz draws`);
  for (const [q, a, why] of d.quiz) ok(q && why && a.length === 4 && new Set(a).size === 4, `${d.id}: "${q}" needs four different answers and a reason`);
  ok(new Set(d.quiz.map((q) => q[0])).size === d.quiz.length, `${d.id}: a question twice`);
  // every demo must draw and speak across its sliders' whole range
  const g = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 1 }) : (...a) => a.forEach((v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${d.id}: ${String(k)} got ${v}`); })), set: () => true });
  const D = DEMOS[d.id], S = D.sliders;
  for (let i = 0; i <= 40; i++) { const v = Object.fromEntries(S.map(([k, , a, b, st]) => [k, Math.round((a + ((b - a) * i) / 40) / st) * st])); D.draw(g, 768, 444, i, v); ok(D.say(v).length > 5, `${d.id} says nothing`); D.draw(g, 768, 444, i * 3, D.auto(i * 3)); }
}
ok(Math.abs(titrationPH(0) - 1) < 0.01 && titrationPH(25) === 7 && titrationPH(50) > 12.4 && titrationPH(50) < 12.6, 'titration');
ok(TIMELINE.every((e, i) => !i || e[0] > TIMELINE[i - 1][0]), 'the timeline runs forward');
ok((80 + 2560) > (2026 - 80), 'pyramid, Colosseum, you');
console.log(bad.length ? [...new Set(bad)].join('\n') : `${DEPTS.length} departments, ${DEPTS.length * 3} lessons, ${DEPTS.reduce((n, d) => n + d.quiz.length, 0)} questions: all good`);
process.exit(bad.length ? 1 : 0);
