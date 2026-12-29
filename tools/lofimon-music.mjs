// The two tunes of the Frost Colosseum, written and played by this file (nothing sampled, nothing borrowed):
//   node tools/lofimon-music.mjs   (needs ffmpeg) → public/audio/lofimon-{hub,battle}.mp3
// Each is a loop. The file holds a little of the end before it and of the start after it, so the game can loop
// inside it (src/game/lofimon/sound.js: PAD) and no gap is ever heard, whatever the decoder adds.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const SR = 44100, PAD = 0.25, TAU = Math.PI * 2, OUT = new URL('../public/audio/', import.meta.url).pathname;
let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }, hz = (n) => { const [, k, o] = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((N[k] - 9) / 12 + (+o - 4)); };

function song(bpm, bars, compose) {
  const beat = 60 / bpm, len = Math.round(bars * 4 * beat * SR), all = 2 * len + SR, L = new Float32Array(all), R = new Float32Array(all), wetL = new Float32Array(all), wetR = new Float32Array(all);
  // one voice: f(t, d) at time `b` in beats; the song is played twice and the second time kept, so every tail is in the loop
  const put = (b, d, f, { vol = 0.2, pan = 0, wet = 0.2, rel = 0.05 } = {}) => { const l = vol * Math.cos((pan + 1) * Math.PI / 4), r = vol * Math.sin((pan + 1) * Math.PI / 4), n = Math.floor((d * beat + rel) * SR), D = d * beat; for (const pass of [0, 1]) { const at = Math.round(b * beat * SR) + pass * len; for (let i = 0; i < n && at + i < all; i++) { const t = i / SR, e = t > D ? Math.max(0, 1 - (t - D) / rel) : 1, x = f(t, D) * e; L[at + i] += x * l; R[at + i] += x * r; wetL[at + i] += x * l * wet; wetR[at + i] += x * r * wet; } } };
  const lp = (cut, q = 0) => { let a = 0, b = 0; return (x, c = cut) => { const k = Math.min(0.99, 1 - Math.exp(-TAU * c / SR)); a += k * (x - a + q * (a - b)); b += k * (a - b); return b; }; }, saw = (p) => 2 * (p - Math.floor(p + 0.5));
  const I = {
    bell: (b, n, d, o = {}) => { const f = hz(n); put(b, Math.max(d, 1.5), (t) => (Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 9) * Math.sin(TAU * f * 3.01 * t)) * Math.exp(-t * 3.2) + 0.25 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 9)) * Math.min(1, t * 400), { vol: 0.16, wet: 0.5, rel: 0.3, ...o }); },
    pad: (b, notes, d, o = {}) => notes.forEach((n, i) => { const f = hz(n), F = lp(o.cut || 900), h = rnd(); put(b, d, (t, D) => F(saw(f * 1.004 * t + h) + saw(f * 0.996 * t) + saw(f * 2.001 * t) * 0.3, (o.cut || 900) * (0.7 + 0.3 * Math.sin(t * 1.3 + i))) * Math.min(1, t * 3), { vol: 0.05, pan: (i / Math.max(1, notes.length - 1) - 0.5) * 1.3, wet: 0.5, rel: 0.5, ...o }); }),
    bass: (b, n, d, o = {}) => { const f = hz(n), F = lp(500); put(b, d, (t) => F(saw(f * t) * 0.7 + Math.sin(TAU * f * t) * 0.9 + saw(f * 1.006 * t) * 0.3, 260 + 900 * Math.exp(-t * 14)) * Math.min(1, t * 300) * Math.exp(-t * 1.2), { vol: 0.27, wet: 0.02, rel: 0.04, ...o }); },
    brass: (b, n, d, o = {}) => { const f = hz(n), F = lp(1500, 0.2); let p = 0; put(b, d, (t) => { const v = 1 + 0.006 * Math.sin(TAU * 5.4 * t) * Math.min(1, Math.max(0, t - 0.18) * 5) - 0.03 * Math.exp(-t * 40); p += f * v / SR; return F(saw(p) + saw(p * 1.005) * 0.7 + saw(p * 0.5) * 0.35, Math.min(5200, f * 1.4 + 2600 * (1 - Math.exp(-t * 22)) * (0.55 + 0.45 * Math.exp(-t * 3)))) * Math.min(1, t * 90); }, { vol: 0.12, wet: 0.32, rel: 0.09, ...o }); },
    pluck: (b, n, d, o = {}) => { const f = hz(n), F = lp(2000); put(b, d, (t) => F(saw(f * t) + saw(f * 1.007 * t) * 0.6, 500 + 3400 * Math.exp(-t * 18)) * Math.min(1, t * 500) * Math.exp(-t * 7), { vol: 0.09, wet: 0.22, rel: 0.05, ...o }); },
    horn: (b, n, d, o = {}) => { const f = hz(n), F = lp(900); put(b, d, (t) => F(saw(f * t) * 0.6 + Math.sin(TAU * f * t + 0.03 * Math.sin(TAU * 5 * t)), 500 + 700 * Math.min(1, t * 5)) * Math.min(1, t * 14), { vol: 0.12, wet: 0.45, rel: 0.16, ...o }); },
    kick: (b, v = 1) => put(b, 0.5, (t) => Math.sin(TAU * (46 * t + 11 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9) + (t < 0.004 ? 0.4 : 0), { vol: 0.62 * v, wet: 0.02 }),
    taiko: (b, v = 1, f = 68, pan = 0) => { const F = lp(500); put(b, 1, (t) => Math.sin(TAU * (f * t + 7 * (1 - Math.exp(-t * 16)))) * Math.exp(-t * 5) + F(rnd() * 2 - 1) * Math.exp(-t * 22) * 1.6, { vol: 0.42 * v, pan, wet: 0.4 }); },
    snare: (b, v = 1) => { const F = lp(6500); let z = 0; put(b, 0.5, (t) => { const n = rnd() * 2 - 1, h = n - z; z = n; return F(h) * Math.exp(-t * 15) * 1.1 + Math.sin(TAU * (190 * t + 2 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 20) * 0.7; }, { vol: 0.3 * v, wet: 0.25 }); },
    hat: (b, v = 1, open) => { let z = 0; put(b, open ? 0.5 : 0.2, (t) => { const n = rnd() * 2 - 1, h = n - z; z = n; return h * Math.exp(-t * (open ? 14 : 55)); }, { vol: 0.07 * v, pan: 0.3, wet: 0.08 }); },
    sleigh: (b, v = 1) => { const F = [5200, 6700, 8300, 9900].map((f) => [f * (1 + rnd() * 0.01), rnd() * 6]); put(b, 0.5, (t) => F.reduce((s, [f, p]) => s + Math.sin(TAU * f * t + p), 0) * (Math.exp(-t * 20) + 0.6 * Math.exp(-((t - 0.05) ** 2) * 9000)), { vol: 0.022 * v, pan: -0.35, wet: 0.25 }); },
    crash: (b, v = 1) => { let z = 0; put(b, 5, (t) => { const n = rnd() * 2 - 1, h = n - z * 0.7; z = n; return h * Math.exp(-t * 2.2); }, { vol: 0.12 * v, wet: 0.4 }); },
    line: (b, text, play) => { for (const bar of text.split('|')) for (const w of bar.trim().split(/\s+/)) { const [n, d] = w.split(':'); if (n !== 'r') play(b, n, +d); b += +d; } return b; },
  };
  compose(I);
  // a hall of ice: four combs and two all-passes a side
  const hall = (x, k) => { const out = new Float32Array(all); for (const d of [1687, 1601, 2053, 2251]) { const n = d + k, q = new Float32Array(n); let i = 0, z = 0; for (let j = 0; j < all; j++) { const y = q[i]; z = y * 0.65 + z * 0.35; q[i] = x[j] + z * 0.8; out[j] += y * 0.25; i = (i + 1) % n; } } for (const d of [347, 113]) { const n = d + k, q = new Float32Array(n); let i = 0; for (let j = 0; j < all; j++) { const y = q[i], v = out[j] + y * 0.5; q[i] = v; out[j] = y - v * 0.5; i = (i + 1) % n; } } return out; };
  const hL = hall(wetL, 0), hR = hall(wetR, 23), pad = Math.round(PAD * SR), out = [new Float32Array(len + 2 * pad), new Float32Array(len + 2 * pad)]; let sq = 0; const X = [L, R], H = [hL, hR];
  for (let c = 0; c < 2; c++) for (let i = 0; i < len + 2 * pad; i++) { const j = len + ((i - pad + len) % len); out[c][i] = X[c][j] + H[c][j]; sq += out[c][i] ** 2; }
  const g = 0.17 / Math.sqrt(sq / (2 * (len + 2 * pad))); let peak = 0; for (const o of out) for (let i = 0; i < o.length; i++) { o[i] = Math.tanh(o[i] * g * 1.15) / 1.15; peak = Math.max(peak, Math.abs(o[i])); }
  return { out, len: len / SR, peak };
}
function write(name, s) { const n = s.out[0].length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s.out[c][i])) * 32767), 44 + i * 4 + c * 2);
  const w = path.join(os.tmpdir(), `${name}.wav`); fs.writeFileSync(w, b); const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', w, '-codec:a', 'libmp3lame', '-b:a', '112k', `${OUT}${name}.mp3`]); fs.unlinkSync(w); if (r.status) throw new Error(String(r.stderr)); console.log(name, `loop ${s.len.toFixed(4)} s, peak ${s.peak.toFixed(2)}, ${Math.round(fs.statSync(`${OUT}${name}.mp3`).size / 1024)} KB`); }

// ---------------------------------------------------------------- walking the ice: warm, wide, sleigh bells
write('lofimon-hub', song(92, 16, (I) => {
  const C = [['D3', 'A3', 'C#4', 'F#4'], ['B2', 'F#3', 'A3', 'D4'], ['G2', 'D3', 'B3', 'F#4'], ['A2', 'E3', 'B3', 'E4'], ['D3', 'A3', 'C#4', 'F#4'], ['F#2', 'C#3', 'A3', 'E4'], ['G2', 'D3', 'B3', 'D4'], ['A2', 'E3', 'C#4', 'G4'], ['G2', 'D3', 'B3', 'F#4'], ['A2', 'E3', 'C#4', 'E4'], ['D3', 'A3', 'D4', 'F#4'], ['B2', 'F#3', 'A3', 'D4'], ['G2', 'D3', 'B3', 'F#4'], ['F#2', 'D3', 'A3', 'D4'], ['E2', 'B2', 'G3', 'D4'], ['A2', 'E3', 'C#4', 'G4']];
  C.forEach((c, i) => { const b = i * 4, up = (n) => n.replace(/\d/, (o) => +o + 1); I.pad(b, c, 4, { cut: i < 8 ? 800 : 1050 }); const low = c[0].replace(/\d/, (o) => Math.min(+o, 2)); I.bass(b, low, 1.4, { vol: 0.2 }); I.bass(b + 2.5, low, 1, { vol: 0.16 });
    [0, 1, 2, 3, 2, 1, 3, 2].forEach((k, q) => I.bell(b + q * 0.5, up(c[k]), 0.5, { vol: 0.036, pan: q % 2 ? 0.5 : -0.5 }));
    I.kick(b, 0.62); I.kick(b + 2.5, 0.5); I.snare(b + 1, 0.3); I.snare(b + 3, 0.32); for (let q = 0; q < 8; q++) I.hat(b + q * 0.5 + (q % 2 ? 0.06 : 0), q % 2 ? 0.35 : 0.6); for (let q = 0; q < 4; q++) I.sleigh(b + q, q % 2 ? 1 : 0.6); if (i % 4 === 3) { I.taiko(b + 3, 0.4, 74, -0.4); I.taiko(b + 3.5, 0.5, 62, 0.4); } });
  I.line(0, 'F#5:1.5 E5:.5 D5:1 A4:1 | B4:1 D5:1 F#5:2 | G5:1.5 F#5:.5 E5:1 D5:1 | E5:3 r:1 | F#5:1.5 G5:.5 A5:1 F#5:1 | C#5:1 F#5:1 A5:2 | B5:1.5 A5:.5 G5:1 D5:1 | E5:2 C#5:2', (b, n, d) => I.bell(b, n, d, { vol: 0.17 }));
  I.line(32, 'B4:1 A4:.5 G4:.5 D4:2 | A4:1 G4:.5 E4:.5 C#4:2 | F#4:1 A4:1 D5:2 | B4:2 F#4:2 | G4:1 B4:1 D5:1.5 B4:.5 | A4:1 F#4:1 D4:2 | E4:1 G4:1 B4:1 G4:1 | A4:3 r:1', (b, n, d) => { I.horn(b, n, d * 0.96); I.bell(b, n.replace(/\d/, (o) => +o + 1), d, { vol: 0.07 }); });
}));

// ---------------------------------------------------------------- a battle: fast, minor, brass over running strings
write('lofimon-battle', song(160, 24, (I) => {
  const T = { Em: ['E', 'G', 'B'], C: ['C', 'E', 'G'], D: ['D', 'F#', 'A'], B: ['B', 'D#', 'F#'], G: ['G', 'B', 'D'], Am: ['A', 'C', 'E'] }, seq = 'Em Em C D Em Em C B C D Em G Am Em Am B C G D Em C G Am B'.split(' '), root = { Em: 'E2', C: 'C2', D: 'D2', B: 'B1', G: 'G2', Am: 'A1' };
  seq.forEach((k, i) => { const b = i * 4, soft = i >= 16, c = T[k], lo = root[k], hi = lo.replace(/\d/, (o) => +o + 1);
    const arp = [`${c[0]}4`, `${c[1]}4`, `${c[2]}4`, `${c[1]}4`, `${c[0]}5`, `${c[1]}4`, `${c[2]}4`, `${c[1]}4`]; for (let q = 0; q < 16; q++) I.pluck(b + q * 0.25, arp[q % 8], 0.24, { vol: (q % 4 ? 0.055 : 0.085) * (soft ? 0.75 : 1), pan: q % 2 ? 0.45 : -0.45 });
    if (soft && i < 20) { I.bass(b, lo, 3.6, { vol: 0.24 }); I.pad(b, c.map((n) => `${n}4`), 4, { cut: 1300, vol: 0.05 }); I.taiko(b, 0.9, 58); I.taiko(b + 2.5, 0.5, 74, 0.5); I.taiko(b + 3, 0.6, 66, -0.5); I.sleigh(b + 1); I.sleigh(b + 3); }
    else { for (let q = 0; q < 8; q++) I.bass(b + q * 0.5, q % 4 === 3 ? hi : lo, 0.42, { vol: q % 2 ? 0.2 : 0.27 }); I.pad(b, c.map((n) => `${n}3`), 4, { cut: 700, vol: 0.035 }); I.kick(b); I.kick(b + 1.5, 0.75); I.kick(b + 2); if (i % 2) I.kick(b + 3.5, 0.8); I.snare(b + 1); I.snare(b + 3); for (let q = 0; q < 8; q++) I.hat(b + q * 0.5, q % 2 ? 1 : 0.6, q === 7); I.taiko(b, 0.45, 60); }
    if (i % 8 === 0) I.crash(b, soft ? 0.7 : 1); if (i % 8 === 7) for (let q = 0; q < 8; q++) { I.taiko(b + 2 + q * 0.25, 0.35 + q * 0.07, 60 + (q % 3) * 9, q % 2 ? 0.5 : -0.5); if (q > 3) I.snare(b + 2 + q * 0.25, 0.4 + q * 0.06); } });
  const br = (b, n, d) => { I.brass(b, n, d * 0.93); I.brass(b, n.replace(/\d/, (o) => +o - 1), d * 0.93, { vol: 0.07, pan: -0.3 }); };
  I.line(0, 'E5:1.5 B4:.5 E5:1 G5:1 | F#5:.5 G5:.5 F#5:.5 D5:.5 B4:2 | C5:1.5 G4:.5 C5:1 E5:1 | D5:.5 E5:.5 F#5:1 A5:2 | E5:1.5 B4:.5 E5:1 G5:1 | B5:1.5 A5:.5 G5:1 F#5:1 | E5:1 C5:1 G5:1 E5:1 | D#5:1.5 F#5:.5 B5:2', br);
  I.line(32, 'G5:1 E5:.5 G5:.5 C6:2 | A5:1 F#5:.5 A5:.5 D6:2 | B5:1 G5:.5 B5:.5 E6:1.5 D6:.5 | D6:1 B5:1 G5:2 | C6:1 A5:.5 C6:.5 E6:1 C6:1 | B5:1.5 G5:.5 E5:2 | A5:.5 B5:.5 C6:1 A5:1 F#5:1 | B5:1 D#6:1 F#5:1 B5:1', br);
  I.line(64, 'E5:2 G5:2 | D5:3 B4:1 | F#5:2 A5:2 | G5:3 E5:1', (b, n, d) => { I.bell(b, n, d, { vol: 0.2 }); I.horn(b, n.replace(/\d/, (o) => +o - 1), d * 0.95, { vol: 0.09 }); });
  I.line(80, 'E5:2 G5:2 | B5:3 G5:1 | A5:1 B5:1 C6:1 E6:1 | D#6:2 B5:2', (b, n, d) => { br(b, n, d); I.bell(b, n, d, { vol: 0.1 }); });
}));
