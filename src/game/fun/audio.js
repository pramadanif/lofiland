// A tiny WebAudio synth for feedback that has to feel instant: pickup
// chimes that climb a pentatonic scale while you chain them (like rings in
// a platformer), pops, thuds and firework booms. No sound files needed.
let ac = null;
const audio = () => {
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  return ac;
};

export function tone(freq, { dur = 0.12, type = 'sine', vol = 0.15, slide = 0, delay = 0 } = {}) {
  try {
    const a = audio(), t0 = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch {
    // no audio (or not allowed yet): stay silent
  }
}

function noise(dur, vol, delay = 0) {
  try {
    const a = audio(), n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const src = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    src.buffer = buf;
    g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination);
    src.start(a.currentTime + delay);
  } catch {
    // no audio
  }
}

const PENTA = [0, 2, 4, 7, 9];
const note = (step) => 784 * 2 ** ((Math.floor(step / 5) * 12 + PENTA[step % 5]) / 12);

export const chime = (step = 0) => {
  const f = note(Math.min(step, 14));
  tone(f, { dur: 0.16, type: 'triangle', vol: 0.12 });
  tone(f * 2, { dur: 0.09, vol: 0.04 });
};
export const goldChime = () => [0, 4, 7, 12].forEach((s, i) => tone(988 * 2 ** (s / 12), { dur: 0.18, type: 'triangle', vol: 0.11, delay: i * 0.06 }));
export const pop = () => tone(520, { dur: 0.08, type: 'square', vol: 0.05, slide: 2 });
export const thud = () => tone(150, { dur: 0.2, vol: 0.22, slide: 0.45 });
export const buzz = () => tone(110, { dur: 0.25, type: 'sawtooth', vol: 0.07, slide: 0.7 });
export const whoosh = () => noise(0.35, 0.18);
export const boom = (delay = 0) => { noise(0.9, 0.35, delay); tone(70, { dur: 0.6, vol: 0.18, slide: 0.5, delay }); };
export const fanfare = () => [0, 4, 7, 12, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), { dur: 0.22, type: 'triangle', vol: 0.12, delay: i * 0.11 }));
export const tick = (hi) => tone(hi ? 1320 : 880, { dur: 0.1, type: 'square', vol: 0.06 });
