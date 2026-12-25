// Checks the Coding Cave's questions with the real Sui compiler (needs the `sui` CLI):
// every right answer must build, every wrong one must not. Answers that build but mean
// something else are listed in MEANING. Also builds the lessons' code.
//   node tools/check-questions.mjs
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { QUESTIONS, LESSONS, TOPICS } from '../src/game/rides/coding-cave/questions.js';

const YETI = 'public struct Yeti has key { id: UID }\n', WELL = 'public struct Well has key { id: UID, lights: u64 }\n', EV = 'public struct ScorePosted has copy, drop { score: u64 }\n';
const C = 'use sui::coin::Coin;\nuse sui::sui::SUI;\n';
const mod = (pre) => (c) => `module lofi::q;\n${pre}\n${c}\n`;
const fn = (pre, sig, post = '') => (c) => `module lofi::q;\n${pre}\npublic fun f(${sig}) {\n${c}\n${post}\n}\n`;
const NEED = 'const ENotEnough: u64 = 0;\n';
const WRAP = {
  module: (c) => c, letmut: fn('', '', 'assert!(snow == 2);'), const: mod(''), assert: fn(NEED, 'flakes: u64'), key: mod(''), uid: mod(''),
  newuid: fn(YETI, 'ctx: &mut TxContext', 'transfer::transfer(yeti, @0x1);'), sender: fn(YETI, 'ctx: &mut TxContext', 'transfer::transfer(Yeti { id: object::new(ctx) }, player);'),
  transfer: fn(YETI, 'yeti: Yeti, ctx: &mut TxContext'), share: fn(WELL, 'ctx: &mut TxContext'), refmut: mod(WELL),
  division: fn('', '', 'assert!(share == 3);'), init: mod('public struct AdminCap has key { id: UID }'), push: fn('', 'score: u64'),
  eventabil: mod('use sui::event;\n'), emit: fn(`use sui::event;\n${EV}`, 'score: u64'), clock: mod('use sui::clock::Clock;\n'),
  random: mod('use sui::event;\nuse sui::random::Random;\npublic struct Won has copy, drop { prize: u8 }\n'), coinsui: mod(`${C}use sui::balance::Balance;\n`),
  coinvalue: fn(C, 'payment: &Coin<SUI>', 'assert!(paid > 0);'), split: fn(C, 'payment: &mut Coin<SUI>, ctx: &mut TxContext', 'transfer::public_transfer(fee, @0x1);'),
  pkgvis: mod('public struct Prize has key { id: UID }'), nodrop: mod(''), moved: mod(YETI), delete: fn(YETI, 'yeti: Yeti'),
  admincap: mod('public struct AdminCap has key { id: UID }\npublic struct Shop has key { id: UID, price: u64 }\n'),
  pubtransfer: (c) => `module lofi::hats;\npublic struct Hat has key, store { id: UID }\n===\nmodule lofi::q;\nuse lofi::hats::Hat;\npublic fun f(hat: Hat, pal: address) { ${c} }\n`,
  freeze: fn('public struct Art has key { id: UID }', 'art: Art'), overflow: (c) => `module lofi::q;\n#[test, expected_failure(arithmetic_error, location = Self)]\nfun t() {\n${c}\nassert!(b == b);\n}\n`,
  match: (c) => `module lofi::q;\npublic enum Weather has drop { Snow, Sun }\npublic fun f(weather: Weather): u64 {\n${c}\n}\n`,
  otw: (c) => c.replace('module lofi::lofi;', 'module lofi::lofi;\nuse sui::package;'), dynfield: mod('public struct Rack has key { id: UID }\npublic struct Hat has key, store { id: UID }\n'),
  potato: mod(''), entryrandom: (c) => `module lofi::q;\nuse sui::random::Random;\n${c} { let mut g = r.new_generator(ctx); g.generate_u8(); }\n`,
  phantom: mod('use sui::balance::Balance;\n'), expectfail: mod(NEED),
};
const MEANING = new Set(['share/freeze_object', 'freeze/share_object', 'init/constructor', 'init/main', 'init/setup', 'expectfail/should_panic', 'expectfail/catch', 'expectfail/fails']); // these build, but do something else
const REFUSED = new Set(['nodrop', 'moved']); // the question is why it doesn't compile
const TESTED = new Set(['letmut', 'overflow', 'expectfail']);

const jobs = [], bad = [];
const job = (name, want, src, test) => jobs.push({ name, want, test, src: src.replaceAll('lofi::', `0x${(0x1000 + jobs.length).toString(16)}::`).replace(/::(q|hats|yeti|well)\b(?=;|::Hat)/g, `::$1${jobs.length}`) }); // an address and a name each, so they can share a package
const ids = new Set();
for (const q of QUESTIONS) {
  if (ids.has(q.id)) bad.push(`${q.id} twice`);
  ids.add(q.id);
  if (q.a.length !== 4 || new Set(q.a).size !== 4 || !TOPICS[q.t] || !q.why) bad.push(`${q.id}: malformed`);
  if (!q.code) continue;
  const wrap = WRAP[q.id];
  if (!wrap) { bad.push(`${q.id}: no wrapper`); continue; }
  if (!q.code.includes('____')) { job(q.id, !REFUSED.has(q.id), wrap(q.code), TESTED.has(q.id)); continue; }
  q.a.forEach((a, i) => job(`${q.id} [${a}]`, i === 0 || MEANING.has(`${q.id}/${a}`), wrap(q.code.replaceAll('____', () => a)), i === 0 && TESTED.has(q.id)));
}
LESSONS.forEach((l) => job(`lesson ${l.t}`, true, l.code, true));

const sui = (set, cmd) => {
  const dir = mkdtempSync(join(tmpdir(), 'cave-'));
  mkdirSync(join(dir, 'sources'));
  writeFileSync(join(dir, 'Move.toml'), '[package]\nname = "lofi"\nedition = "2024"\n');
  for (const j of set) j.src.split('===\n').forEach((src, i) => writeFileSync(join(dir, 'sources', `j${jobs.indexOf(j)}_${i}.move`), src));
  return new Promise((ok) => execFile('sui', ['move', cmd, '--path', dir, ...(cmd === 'build' ? ['--test'] : [])], { timeout: 170000, maxBuffer: 1e8 }, (e, out, err) => {
    rmSync(dir, { recursive: true, force: true });
    ok({ ok: !e, text: `${out}\n${err}`.replace(/\x1b\[[0-9;]*m/g, '') });
  }));
};
// everything in one package: the files with an error are taken out, and the rest built again, until what's left builds
let left = [...jobs], rounds = 0;
const errors = new Map();
for (;;) {
  const r = await sui(left, 'build');
  rounds++;
  if (r.ok) break;
  const hit = new Map();
  for (const m of r.text.matchAll(/error\[[^\n]*\n[^\n]*sources\/j(\d+)_/g)) hit.set(+m[1], m[0].split('\n')[0]);
  if (!hit.size) { console.log(r.text.split("\n").filter((l) => !/warning|│|^\s*=|┌/.test(l) && l.trim()).join("\n").slice(0, 2500)); process.exit(1); } // the compiler itself couldn't run
  for (const [i, e] of hit) errors.set(jobs[i], e);
  left = left.filter((j) => !errors.has(j));
}
for (const j of jobs) if (errors.has(j) === j.want) bad.push(`${j.name}: ${j.want ? `should build: ${errors.get(j)}` : 'should not build and does'}`);
const t = await sui(jobs.filter((j) => j.want && j.test && !errors.has(j)), 'test');
if (!t.ok) bad.push(t.text.slice(0, 2000));
console.log(`${QUESTIONS.length} questions, ${LESSONS.length} lessons: ${jobs.length} pieces of Move in ${rounds} builds, ${/Total tests: \d+/.exec(t.text)?.[0] || 'no tests'}`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('all good');
