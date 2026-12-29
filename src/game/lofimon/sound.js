// What the Frost Colosseum sounds like: two tunes of its own (tools/lofimon-music.mjs), a voice for each of the
// thirty, a sound for each clan's attacks, and a crowd that roars. It answers to the same names as fun/audio.js,
// so the arena's files simply import this instead. Everything runs through one limiter and one small icy echo.
import { BY } from './dex.js';
import { sizeOf } from './mons.js';

const PAD = 0.25, LOOPS = { hub: 41.7391, battle: 36 }, LEVEL = { hub: 0.42, battle: 0.5 };
let ac = null, out = null, wet = null, hiss = null;
const audio = () => {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.connect(ac.destination); out = ac.createGain(); out.gain.value = 1.5; out.connect(c);
    wet = ac.createDelay(0.5); wet.delayTime.value = 0.13; const back = ac.createGain(), soft = ac.createBiquadFilter(), send = ac.createGain(); back.gain.value = 0.42; soft.frequency.value = 2600; send.gain.value = 0.5; wet.connect(soft).connect(back).connect(wet); soft.connect(send).connect(out);
    hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume(); return ac;
};
const quiet = (f) => (...a) => { try { return f(...a); } catch { /* no audio, or not allowed yet */ } };
const join = (g, echo) => { g.connect(out); if (echo) { const s = ac.createGain(); s.gain.value = echo; g.connect(s).connect(wet); } };

export const tone = quiet((f, { dur = 0.12, type = 'sine', vol = 0.15, slide = 0, delay = 0, attack = 0.004, echo = 0.25, wob = 0, rate = 6 } = {}) => {
  const a = audio(), t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(28, f * slide), t + dur);
  if (wob) { const l = a.createOscillator(), k = a.createGain(); l.frequency.value = rate; k.gain.value = f * wob; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); join(g, echo); o.start(t); o.stop(t + dur + 0.03);
});
// a breath of filtered noise, sweeping from one pitch to another
export const air = quiet((from, to, { dur = 0.4, vol = 0.2, q = 0.8, type = 'bandpass', delay = 0, attack = 0.01, echo = 0.2 } = {}) => {
  const a = audio(), t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g); join(g, echo); s.start(t, Math.random()); s.stop(t + dur + 0.03);
});
const glass = (f, delay = 0, vol = 0.09) => { tone(f, { dur: 0.5, vol, delay, echo: 0.6 }); tone(f * 2.76, { dur: 0.22, vol: vol * 0.45, delay, echo: 0.5 }); };

// ---------------------------------------------------------------- the small ones
export const pop = () => { glass(1175, 0, 0.05); air(2600, 1400, { dur: 0.05, vol: 0.05 }); };
export const chime = (n = 0) => { const s = [0, 2, 4, 7, 9][n % 5] + 12 * Math.floor(n / 5); glass(587 * 2 ** (s / 12), 0, 0.09); };
export const goldChime = () => [0, 7, 12, 19].forEach((s, i) => glass(784 * 2 ** (s / 12), i * 0.05, 0.09));
export const tick = (hi) => { tone(hi ? 1480 : 1110, { dur: 0.09, type: 'triangle', vol: 0.12 }); air(3000, 1800, { dur: 0.04, vol: 0.08 }); };
export const buzz = () => { tone(196, { dur: 0.2, type: 'triangle', vol: 0.12, slide: 0.75 }); tone(147, { dur: 0.3, type: 'triangle', vol: 0.12, slide: 0.75, delay: 0.09 }); };
export const whoosh = () => air(400, 2600, { dur: 0.34, vol: 0.42, attack: 0.12, q: 1.1 });
export const thud = () => { tone(130, { dur: 0.24, vol: 0.42, slide: 0.35, echo: 0.1 }); air(1100, 250, { dur: 0.14, vol: 0.3, type: 'lowpass' }); };
export const boom = (delay = 0) => { tone(92, { dur: 0.75, vol: 0.45, slide: 0.36, delay, echo: 0.3 }); air(900, 90, { dur: 0.95, vol: 0.4, type: 'lowpass', delay, echo: 0.35 }); };
const brass = (f, d, dur, vol = 0.09) => { tone(f, { type: 'sawtooth', dur, vol, delay: d, attack: 0.03, wob: 0.005 }); tone(f * 1.005, { type: 'triangle', dur, vol, delay: d, attack: 0.03 }); };
export const fanfare = () => { [[587, 0, 0.16], [587, 0.14, 0.16], [784, 0.28, 0.3], [740, 0.5, 0.16], [784, 0.62, 0.16], [1175, 0.76, 0.8]].forEach(([f, d, l]) => { brass(f, d, l + 0.12, 0.07); brass(f * 0.75, d, l + 0.12, 0.045); }); [1175, 1480, 1760, 2349].forEach((f, i) => glass(f, 0.8 + i * 0.07, 0.05)); boom(0.76); };

// ---------------------------------------------------------------- the crowd: many small voices, not a hiss
export const cheer = quiet((v = 1) => { const n = performance.now(); if (v < 0.4 || n - (cheer.last || 0) < 700) return; cheer.last = n; const k = Math.min(1, v), d = 0.9 + k * 0.9; air(700, 1150, { dur: d, vol: 0.13 * k, attack: 0.22, q: 0.9, echo: 0.4 }); air(1500, 2100, { dur: d * 0.8, vol: 0.055 * k, attack: 0.3, q: 1.4, echo: 0.4 }); for (let i = 0; i < 5; i++) tone(330 + Math.random() * 330, { type: 'triangle', dur: 0.45 + Math.random() * 0.4, vol: 0.018 * k, slide: 1.25, delay: Math.random() * 0.35, attack: 0.09, wob: 0.03, echo: 0.6 }); });

// ---------------------------------------------------------------- the clans
export const clan = {
  frost: (big) => { [1568, 2093, 2637, 3136, 3951].slice(0, big ? 5 : 3).forEach((f, i) => glass(f * (0.99 + Math.random() * 0.02), i * 0.045, 0.06)); air(6500, 2400, { dur: big ? 0.6 : 0.3, vol: 0.13, q: 0.6, type: 'highpass' }); if (big) tone(110, { dur: 0.6, vol: 0.2, slide: 0.6 }); },
  tide: (big) => { air(350, 1500, { dur: big ? 0.9 : 0.5, vol: 0.55, attack: 0.16, q: 0.7 }); air(2200, 500, { dur: 0.7, vol: 0.16, delay: big ? 0.35 : 0.18, type: 'lowpass' }); for (let i = 0; i < (big ? 8 : 4); i++) tone(320 + Math.random() * 520, { dur: 0.09, vol: 0.06, slide: 1.9, delay: 0.15 + Math.random() * 0.5 }); },
  stone: (big) => { boom(); for (let i = 0; i < (big ? 9 : 4); i++) { const d = 0.05 + i * 0.06 + Math.random() * 0.04; tone(120 + Math.random() * 150, { type: 'triangle', dur: 0.1, vol: 0.13, slide: 0.55, delay: d }); air(1500, 500, { dur: 0.06, vol: 0.12, delay: d }); } },
  storm: (big) => { for (let i = 0; i < (big ? 4 : 2); i++) { const d = i * 0.07; air(7000, 900, { dur: 0.1, vol: 0.22, type: 'highpass', delay: d, attack: 0.002 }); tone(1700, { type: 'sawtooth', dur: 0.08, vol: 0.06, slide: 0.12, delay: d }); } air(420, 70, { dur: big ? 1.6 : 0.9, vol: 0.5, type: 'lowpass', delay: 0.07, echo: 0.5 }); },
  aurora: (big) => { [440, 554, 659, 880, 1109].slice(0, big ? 5 : 3).forEach((f, i) => { tone(f, { dur: big ? 1.1 : 0.7, vol: 0.055, attack: 0.12, delay: i * 0.05, wob: 0.008, echo: 0.8 }); tone(f * 1.007, { dur: big ? 1.1 : 0.7, vol: 0.045, attack: 0.16, delay: i * 0.05, echo: 0.8 }); }); air(1800, 5200, { dur: 0.7, vol: 0.05, q: 3, attack: 0.3 }); },
};

// ---------------------------------------------------------------- a voice each: the bigger, the deeper; the clan gives the timbre, the number the tune
const VOICE = { frost: ['triangle', 0.02], tide: ['sine', 0.05], stone: ['square', 0.015], storm: ['sawtooth', 0.03], aurora: ['triangle', 0.045] };
export const cry = quiet((id, mood = 'hello') => {
  const d = BY[id], h = sizeOf(id).h, [type, wob] = VOICE[d.clan], base = Math.max(95, Math.min(900, 1150 / h ** 1.35)) * (0.92 + (d.n % 5) * 0.045), legend = d.rarity === 'legend', turns = [[1, 1.35], [1.25, 0.85], [0.9, 1.5], [1.3, 1.1], [1, 0.75], [1.5, 1.2]][d.n % 6], sad = mood === 'nap', hurt = mood === 'hurt', len = (legend ? 0.42 : 0.17 + h * 0.025) * (sad ? 1.6 : 1), loud = (type === 'square' ? 0.05 : type === 'sawtooth' ? 0.06 : 0.12) * (legend ? 1.4 : 1);
  const say = (f, slide, delay, dur) => { tone(f, { type, dur, vol: loud, slide, delay, attack: 0.02, wob, rate: 9 + (d.n % 4) * 4, echo: 0.45 }); tone(f * 2.01, { type: 'sine', dur: dur * 0.8, vol: loud * 0.4, slide, delay, attack: 0.02, wob, rate: 11, echo: 0.3 }); if (h > 2.1) { tone(f * 0.5, { type: 'sawtooth', dur, vol: loud * 0.5, slide, delay, attack: 0.03, wob: 0.05, rate: 27, echo: 0.3 }); air(500, 260, { dur, vol: 0.09, delay, q: 1.5 }); } };
  if (hurt) say(base * 1.5, 0.6, 0, len * 0.7); else if (sad) say(base * 1.1, 0.5, 0, len); else { say(base * turns[0], turns[1], 0, len); say(base * turns[1], turns[0] * 0.9, len * 0.85, len * (legend ? 2.2 : 1.2)); if (d.n % 3 === 0) say(base * turns[1] * 1.12, 0.9, len * 2.1, len * 0.7); }
});

// ---------------------------------------------------------------- the tunes: one playing at a time, the change a cross-fade
const tapes = {}; let now = null, want = null;
const tape = (k) => (tapes[k] ||= fetch(`/audio/lofimon-${k}.mp3`).then((r) => { if (!r.ok) throw new Error(`${k}: ${r.status}`); return r.arrayBuffer(); }).then((b) => audio().decodeAudioData(b)).catch((e) => { delete tapes[k]; throw e; }));
const fade = (p, to, s) => { const t = ac.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(to, t + s); };
export async function music(kind) { // 'hub' | 'battle' | null
  if (kind === want) return; want = kind; if (!kind) { if (now) { const p = now; now = null; fade(p, 0, 0.5); p.s.stop(ac.currentTime + 0.6); } return; }
  try { const b = await tape(kind); if (want !== kind) return; const a = audio(), s = a.createBufferSource(), g = a.createGain(), old = now; s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LOOPS[kind]; g.gain.value = 0; s.connect(g).connect(a.destination); s.start(0, PAD); now = { s, g, kind }; fade(now, LEVEL[kind], kind === 'battle' ? 0.25 : 1.2); if (old) { fade(old, 0, 0.5); old.s.stop(a.currentTime + 0.6); } } catch (e) { console.warn('lofimon music:', e); }
}
export const ready = (k) => tape(k).catch(() => {});
export const state = () => ({ playing: now?.kind || null, ctx: ac?.state, level: now?.g.gain.value });
