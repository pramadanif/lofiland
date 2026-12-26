// The ten experiments. Each draws itself on a canvas from the time and its
// sliders, so the same picture runs on the hall's big board (with the sliders
// moving by themselves) and in the lesson, where the student holds them.
const F = (g, px, w = 800) => { g.font = `${w} ${px}px Nunito, system-ui, sans-serif`; };
const bg = (g, W, H, c = '#17324a') => { g.fillStyle = c; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; };
const line = (g, pts, c, w = 4) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const text = (g, s, x, y, px, c = '#fff', align = 'left') => { F(g, px); g.fillStyle = c; g.textAlign = align; g.fillText(s, x, y); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// 25 mL of 0.1 M strong acid, v mL of 0.1 M strong base added
export const titrationPH = (v) => { const n = (25 - v) * 0.1, V = 25 + v; if (Math.abs(n) < 1e-9) return 7; return n > 0 ? -Math.log10(n / V) : 14 + Math.log10(-n / V); };
const phColor = (ph) => `hsl(${Math.max(0, Math.min(280, ph * 20))} 85% 55%)`; // universal indicator: red, orange, green near 7, blue, violet
export const TIMELINE = [[-3200, 'Writing in Mesopotamia'], [-2560, 'Great Pyramid of Giza'], [-776, 'First recorded Olympics'], [80, 'The Colosseum opens'], [1096, 'Teaching at Oxford'], [1215, 'Magna Carta'], [1450, 'Printing press in Europe'], [1687, 'Newton\'s Principia'], [1796, 'First vaccine'], [1969, 'First steps on the Moon'], [1991, 'The Web opens to all'], [2023, 'Sui mainnet launches']];

export const DEMOS = {
  science: {
    title: 'Titration', ask: 'Drip base into the acid. Where does it turn green?', sliders: [['v', 'Base added', 0, 50, 0.1, 12, 'mL']], auto: (t) => ({ v: 25 + 25 * Math.sin(t * 0.35) }),
    draw(g, W, H, t, { v }) {
      bg(g, W, H); const ph = titrationPH(v), c = phColor(ph);
      const x0 = W * 0.44, y0 = H * 0.86, w = W * 0.5, h = H * 0.7;
      for (let k = 0; k <= 14; k += 7) { line(g, [[x0, y0 - (k / 14) * h], [x0 + w, y0 - (k / 14) * h]], '#ffffff30', 2); text(g, String(k), x0 - 10, y0 - (k / 14) * h + 8, H * 0.05, '#bcd', 'right'); }
      line(g, range(160, (u) => [x0 + u * w, y0 - (titrationPH(u * 50) / 14) * h]), '#9fc4e8', 4);
      dot(g, x0 + (v / 50) * w, y0 - (ph / 14) * h, H * 0.03, c); text(g, 'pH', x0 - 10, y0 - h - H * 0.03, H * 0.055, '#bcd', 'right'); text(g, 'base added', x0 + w, y0 + H * 0.09, H * 0.05, '#bcd', 'right');
      const cx = W * 0.19, by = H * 0.88, r = H * 0.2; // the flask
      g.fillStyle = c; g.beginPath(); g.moveTo(cx - r * 0.62, by - r * 0.85); g.lineTo(cx + r * 0.62, by - r * 0.85); g.lineTo(cx + r, by); g.lineTo(cx - r, by); g.fill();
      line(g, [[cx - r * 0.25, by - r * 2], [cx - r * 0.25, by - r * 1.4], [cx - r, by], [cx + r, by], [cx + r * 0.25, by - r * 1.4], [cx + r * 0.25, by - r * 2]], '#eaf6ff', 5);
      for (let k = 0; k < 5; k++) dot(g, cx + Math.sin(k * 2.4) * r * 0.5, by - ((t * 0.5 + k * 0.23) % 1) * r * 0.75 - 4, 4, '#ffffff88');
      line(g, [[cx, 0], [cx, by - r * 2.6]], '#eaf6ff', 10); const dy = (t * 1.6) % 1; dot(g, cx, by - r * 2.6 + dy * r * 1.6, 6, '#bfe6ff');
      text(g, 'pH', W * 0.03, H * 0.11, H * 0.06, '#c6d4e8'); text(g, ph.toFixed(1), W * 0.03, H * 0.21, H * 0.09, '#ffffff');
    },
    say: ({ v }) => { const p = titrationPH(v); return p < 6 ? `pH ${p.toFixed(1)}: still an acid. Keep dripping.` : p > 8 ? `pH ${p.toFixed(1)}: too far, now it is a base.` : 'Neutral! Near 25 mL a single drop swings the whole colour.'; },
  },
  computing: {
    title: 'Eight bits', ask: 'Build any number from 0 to 255 out of eight switches.', sliders: [['n', 'Number', 0, 255, 1, 42, '']], auto: (t) => ({ n: Math.floor(t * 2) % 256 }),
    draw(g, W, H, t, { n }) {
      bg(g, W, H, '#0d1a38'); const s = W * 0.1;
      for (let k = 0; k < 8; k++) { const on = (n >> (7 - k)) & 1, x = W * 0.05 + k * W * 0.115; g.fillStyle = on ? '#4da2ff' : '#1b2a57'; g.fillRect(x, H * 0.22, s, s * 1.15); text(g, String(on), x + s / 2, H * 0.22 + s * 0.8, s * 0.7, on ? '#fff' : '#5a6fa8', 'center'); text(g, String(128 >> k), x + s / 2, H * 0.17, H * 0.06, on ? '#ffd25a' : '#5a6fa8', 'center'); }
      const parts = [...Array(8)].map((_, k) => 128 >> k).filter((b) => n & b);
      text(g, `${parts.join(' + ') || '0'} = ${n}`, W * 0.05, H * 0.66, Math.min(H * 0.09, W * 0.052), '#ffd25a');
      F(g, H * 0.065); g.font = `600 ${H * 0.065}px ui-monospace, Menlo, monospace`; g.fillStyle = '#7fe8ff'; g.textAlign = 'left'; g.fillText(`let x: u8 = ${n}; // 0x${n.toString(16).padStart(2, '0')}`, W * 0.05, H * 0.86);
    },
    say: ({ n }) => (n === 255 ? 'All eight on: 255, the most a u8 can hold. Add 1 in Move and the transaction aborts instead of wrapping round.' : `${n} uses ${n.toString(2).split('1').length - 1} of the eight switches.`),
  },
  maths: {
    title: 'The circle and the wave', ask: 'Turn the point. Its height is the sine, and it draws the wave.', sliders: [['a', 'Angle', 0, 360, 1, 40, '°']], auto: (t) => ({ a: (t * 40) % 360 }),
    draw(g, W, H, t, { a }) {
      bg(g, W, H, '#1f4a3a'); const r = H * 0.32, cx = W * 0.22, cy = H * 0.52, A = (a * Math.PI) / 180, px = cx + Math.cos(A) * r, py = cy - Math.sin(A) * r;
      g.strokeStyle = '#e8f6ec'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
      line(g, [[cx - r * 1.15, cy], [W * 0.96, cy]], '#ffffff44', 2);
      line(g, [[cx, cy], [px, py]], '#fff', 4); line(g, [[px, cy], [px, py]], '#ffd25a', 6); line(g, [[cx, cy], [px, cy]], '#7fe8ff', 6);
      const x0 = W * 0.46, w = W * 0.5; line(g, range(120, (u) => [x0 + u * w, cy - Math.sin(u * Math.PI * 2) * r]), '#ffffff40', 3); line(g, range(120, (u) => [x0 + u * w * (a / 360), cy - Math.sin(u * A) * r]), '#ffd25a', 5);
      const wx = x0 + (a / 360) * w; line(g, [[px, py], [wx, py]], '#ffffff55', 2); dot(g, px, py, 10, '#ff8a7a'); dot(g, wx, py, 10, '#ff8a7a');
      text(g, `sin ${Math.round(a)}° = ${Math.sin(A).toFixed(2)}`, W * 0.46, H * 0.13, H * 0.08, '#ffd25a'); text(g, `cos = ${Math.cos(A).toFixed(2)}`, W * 0.79, H * 0.13, H * 0.08, '#7fe8ff');
    },
    say: ({ a }) => (Math.abs(a - 90) < 3 ? 'At 90° the point is at the top: the sine is 1, the cosine 0.' : `Check it: sin² + cos² = ${(Math.sin((a * Math.PI) / 180) ** 2 + Math.cos((a * Math.PI) / 180) ** 2).toFixed(2)}, always. That is Pythagoras again.`),
  },
  astronomy: {
    title: 'Kepler\'s planet', ask: 'Stretch the orbit, or move the planet out. When is it fastest?', sliders: [['e', 'Stretch', 0, 0.8, 0.01, 0.5, ''], ['d', 'Distance', 0.5, 4, 0.1, 1, '× Earth']], auto: (t) => ({ e: 0.35 + 0.3 * Math.sin(t * 0.2), d: 1 }),
    draw(g, W, H, t, { e, d }) {
      bg(g, W, H, '#0b1030'); for (let k = 0; k < 60; k++) dot(g, (Math.sin(k * 91.7) * 0.5 + 0.5) * W, (Math.sin(k * 47.3) * 0.5 + 0.5) * H, 1.5, '#ffffff88');
      const a = H * (0.27 + 0.035 * d), b = a * Math.sqrt(1 - e * e), cx = W * 0.5, cy = H * 0.54, sx = cx + a * e, T = d ** 1.5;
      const at = (m) => { let E = m; for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E)); return [cx + a * Math.cos(E), cy - b * Math.sin(E)]; };
      g.strokeStyle = '#7f8fd8'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.stroke();
      const m = ((t * 0.9) / T) % (Math.PI * 2); // equal times sweep equal areas
      for (const [m0, c] of [[m - 0.5, '#ffd25a55'], [Math.PI - 0.25, '#7fe8ff44'], [-0.25, '#7fe8ff44']]) { g.fillStyle = c; g.beginPath(); g.moveTo(sx, cy); range(14, (u) => at(m0 + u * 0.5)).forEach((p) => g.lineTo(...p)); g.fill(); }
      dot(g, sx, cy, H * 0.055, '#ffce4a'); const p = at(m); dot(g, p[0], p[1], H * 0.03, '#6fb8ff');
      text(g, `Year: ${T.toFixed(2)} Earth years`, W * 0.03, H * 0.12, H * 0.075, '#ffd25a'); text(g, 'blue slices: equal time, equal area', W * 0.97, H * 0.95, H * 0.05, '#7fe8ff', 'right');
    },
    say: ({ e, d }) => `Distance ${d} cubed is ${(d ** 3).toFixed(2)}; its square root, ${(d ** 1.5).toFixed(2)}, is the year. ${e > 0.3 ? 'See it race past the Sun and dawdle far away.' : 'Nearly a circle, like Earth\'s own orbit.'}`,
  },
  medicine: {
    title: 'The monitor', ask: 'Change the heart rate. How much blood does it move?', sliders: [['r', 'Heart rate', 40, 180, 1, 70, '/min']], auto: () => ({ r: 72 }),
    draw(g, W, H, t, { r }) {
      bg(g, W, H, '#0a1f1c'); for (let k = 1; k < 16; k++) line(g, [[(k / 16) * W, 0], [(k / 16) * W, H]], '#1b4a40', 1); for (let k = 1; k < 9; k++) line(g, [[0, (k / 9) * H], [W, (k / 9) * H]], '#1b4a40', 1);
      const beat = (p) => { const b = (c, w, h) => h * Math.exp(-(((p - c) / w) ** 2)); return b(0.18, 0.03, 0.12) - b(0.285, 0.01, 0.14) + b(0.31, 0.012, 1) - b(0.335, 0.012, 0.25) + b(0.55, 0.045, 0.24); };
      const span = 3; line(g, range(500, (u) => { const s = (t - (1 - u) * span) * (r / 60); return [u * W, H * 0.68 - beat(((s % 1) + 1) % 1) * H * 0.42]; }), '#5affb0', 4);
      const ph = (((t * r) / 60) % 1 + 1) % 1, k = 1 + 0.22 * Math.exp(-(((ph - 0.36) / 0.09) ** 2)), hx = W * 0.9, hy = H * 0.17, s = H * 0.075 * k; g.fillStyle = '#ff5a72'; g.beginPath(); g.moveTo(hx, hy + s); g.bezierCurveTo(hx - s * 2, hy - s * 0.4, hx - s, hy - s * 1.5, hx, hy - s * 0.5); g.bezierCurveTo(hx + s, hy - s * 1.5, hx + s * 2, hy - s * 0.4, hx, hy + s); g.fill();
      text(g, `${r}`, W * 0.03, H * 0.18, H * 0.15, '#5affb0'); text(g, 'beats a minute', W * 0.2, H * 0.17, H * 0.055, '#5affb0'); text(g, `${((r * 70) / 1000).toFixed(1)} litres a minute`, W * 0.03, H * 0.94, H * 0.075, '#ffd25a');
    },
    say: ({ r }) => `${r} beats × about 70 mL a beat = ${((r * 70) / 1000).toFixed(1)} litres a minute. ${r < 60 ? 'Slow: normal for an athlete or in deep sleep.' : r <= 100 ? 'A normal resting rate.' : 'Exercise, or fear. (A real heart also changes how much each beat moves.)'}`,
  },
  engineering: {
    title: 'The gear train', ask: 'Give the big gear more teeth. What do you gain, what do you lose?', sliders: [['n', 'Teeth on the second gear', 8, 48, 1, 24, '']], auto: (t) => ({ n: 28 + Math.round(16 * Math.sin(t * 0.18)) }),
    draw(g, W, H, t, { n }) {
      bg(g, W, H, '#2b3448'); const u = H * 0.0105, r1 = 12 * u, r2 = n * u, cy = H * 0.5, x1 = W * 0.27, x2 = x1 + r1 + r2;
      const gear = (x, y, N, r, a, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < N * 4; k++) { const A = a + ((k + 0.5) / (N * 4)) * Math.PI * 2, q = k % 4 < 2 ? r + u * 1.1 : r - u * 1.2; g.lineTo(x + Math.cos(A) * q, y + Math.sin(A) * q); } g.fill(); dot(g, x, y, r * 0.3, '#1b2336'); dot(g, x + Math.cos(a) * r * 0.65, y + Math.sin(a) * r * 0.65, r * 0.1, '#fff'); };
      const w = 1.2; gear(x1, cy, 12, r1, t * w, '#f0803a'); gear(x2, cy, n, r2, -(t * w * 12) / n + Math.PI + Math.PI / n, '#8fb8ff');
      text(g, '12 teeth', x1, cy + r1 + H * 0.12, H * 0.06, '#f0a06a', 'center'); text(g, `speed ×${(12 / n).toFixed(2)}`, W * 0.03, H * 0.13, H * 0.085, '#ffd25a'); text(g, `torque ×${(n / 12).toFixed(2)}`, W * 0.03, H * 0.95, H * 0.085, '#7fe8a0');
    },
    say: ({ n }) => `${n} ÷ 12 = ${(n / 12).toFixed(2)}. ${n > 12 ? 'Slower but stronger: a hill gear.' : n < 12 ? 'Faster but weaker: a racing gear.' : 'Same size: only the direction changes.'} (Friction takes a little in a real one.)`,
  },
  economics: {
    title: 'Cocoa at the market', ask: 'Set the price of a cup so nobody queues and nothing is left over.', sliders: [['p', 'Price', 1, 9, 0.1, 3, '❄']], auto: (t) => ({ p: 5 + 3 * Math.sin(t * 0.3) }),
    draw(g, W, H, t, { p }) {
      bg(g, W, H, '#1d3a30'); const x0 = W * 0.09, y0 = H * 0.86, w = W * 0.56, h = H * 0.72, X = (q) => x0 + (q / 100) * w, Y = (v) => y0 - (v / 10) * h, D = 100 - p * 10, S = p * 10;
      line(g, [[x0, y0 - h], [x0, y0], [x0 + w, y0]], '#fff', 3); line(g, [[X(0), Y(10)], [X(100), Y(0)]], '#7fb8ff', 5); line(g, [[X(0), Y(0)], [X(100), Y(10)]], '#ff9a6a', 5);
      line(g, [[x0, Y(p)], [x0 + w, Y(p)]], '#ffd25a', 3); line(g, [[X(D), Y(p)], [X(S), Y(p)]], Math.abs(D - S) < 3 ? '#7ee24a' : '#ff5a72', 10); dot(g, X(D), Y(p), 9, '#7fb8ff'); dot(g, X(S), Y(p), 9, '#ff9a6a');
      text(g, 'demand', X(74), Y(3.6), H * 0.055, '#7fb8ff'); text(g, 'supply', X(74), Y(9.3), H * 0.055, '#ff9a6a'); text(g, 'price', x0 + 8, y0 - h - 6, H * 0.05, '#cde'); text(g, 'cups', x0 + w, y0 + H * 0.08, H * 0.05, '#cde', 'right');
      const sold = Math.round(Math.min(D, S)); text(g, `${sold} sold`, W * 0.7, H * 0.32, H * 0.09, '#ffd25a'); text(g, `buyers ${Math.round(D)}`, W * 0.7, H * 0.48, H * 0.065, '#7fb8ff'); text(g, `cups ${Math.round(S)}`, W * 0.7, H * 0.6, H * 0.065, '#ff9a6a');
      text(g, Math.abs(D - S) < 3 ? 'in balance' : D > S ? 'shortage' : 'surplus', W * 0.7, H * 0.78, H * 0.08, Math.abs(D - S) < 3 ? '#7ee24a' : '#ff8a9a');
    },
    say: ({ p }) => { const d = Math.round(100 - p * 20); return Math.abs(d) < 3 ? 'Equilibrium: everyone who wants a cup at this price gets one.' : d > 0 ? `Too cheap: ${d} yetis go without.` : `Too dear: ${-d} cups go cold.`; },
  },
  law: {
    title: 'The scales', ask: 'How sure is the court? See what that is enough for.', sliders: [['c', 'How convincing the evidence is', 0, 100, 1, 60, '%']], auto: (t) => ({ c: 50 + Math.round(48 * Math.sin(t * 0.3)) }),
    draw(g, W, H, t, { c }) {
      bg(g, W, H, '#3a2028'); const cx = W * 0.28, cy = H * 0.3, L = W * 0.17, a = ((c - 50) / 50) * 0.32;
      line(g, [[cx, H * 0.86], [cx, cy - 20]], '#ffd25a', 10); line(g, [[cx - 50, H * 0.88], [cx + 50, H * 0.88]], '#ffd25a', 12); line(g, [[cx - Math.cos(a) * L, cy - Math.sin(a) * L], [cx + Math.cos(a) * L, cy + Math.sin(a) * L]], '#ffd25a', 8); dot(g, cx, cy, 11, '#fff');
      for (const [s, l, col] of [[-1, 'doubt', '#8fb8ff'], [1, 'evidence', '#ff9a8a']]) { const x = cx + s * Math.cos(a) * L, y = cy + s * Math.sin(a) * L; line(g, [[x - 40, y + H * 0.3], [x, y], [x + 40, y + H * 0.3]], '#ffe6a0', 3); g.fillStyle = col; g.beginPath(); g.arc(x, y + H * 0.3, 44, 0, Math.PI); g.fill(); text(g, l, x, y + H * 0.3 + 74, H * 0.055, col, 'center'); }
      for (const [k, name, need, note] of [[0, 'Civil case', 50, 'more likely than not'], [1, 'Criminal case', 95, 'beyond reasonable doubt']]) { const y = H * (0.2 + k * 0.4), ok = c > need; text(g, name, W * 0.56, y, H * 0.075, '#fff'); text(g, note, W * 0.56, y + H * 0.075, H * 0.05, '#e8c8cc'); g.fillStyle = '#ffffff22'; g.fillRect(W * 0.56, y + H * 0.1, W * 0.38, 16); g.fillStyle = ok ? '#7ee24a' : '#ff8a9a'; g.fillRect(W * 0.56, y + H * 0.1, W * 0.38 * (c / 100), 16); text(g, ok ? 'proved' : 'not proved', W * 0.94, y + H * 0.17 + 16, H * 0.055, ok ? '#7ee24a' : '#ff8a9a', 'right'); }
    },
    say: ({ c }) => `${c <= 50 ? 'Not even likely: neither case is proved.' : c <= 95 ? 'Enough for a civil claim, but a jury must still acquit in a criminal one.' : 'Hardly any doubt left.'} (Real courts put no exact number on "reasonable doubt": the 95 here is only to show the gap.)`,
  },
  arts: {
    title: 'The keyboard', ask: 'Slide along the piano and listen. An octave is twelve steps.', sound: true, sliders: [['k', 'Key', 40, 64, 1, 49, '']], auto: (t) => ({ k: 40 + [0, 4, 7, 12, 16, 12, 7, 4][Math.floor(t * 2) % 8] }),
    draw(g, W, H, t, { k }) {
      bg(g, W, H, '#2e2050'); const f = 440 * 2 ** ((k - 49) / 12), names = ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯'];
      line(g, range(300, (u) => [u * W, H * 0.36 + Math.sin(u * Math.PI * 2 * (f / 110) - t * 6) * H * 0.13]), `hsl(${((k - 40) * 15) % 360} 90% 70%)`, 5);
      const white = (i) => ![1, 4, 6, 9, 11].includes((i - 49 + 48) % 12); let x = W * 0.03; const w = (W * 0.94) / 15, y = H * 0.6, h = H * 0.36, blacks = [];
      for (let i = 40; i <= 64; i++) { if (white(i)) { g.fillStyle = i === k ? '#ffd25a' : '#fbf7ee'; g.fillRect(x + 1, y, w - 2, h); x += w; } else blacks.push([x, i]); }
      for (const [bx, i] of blacks) { g.fillStyle = i === k ? '#ffd25a' : '#1b1730'; g.fillRect(bx - w * 0.3, y, w * 0.6, h * 0.6); }
      text(g, `${names[(k - 49 + 48) % 12]}  ${f.toFixed(1)} Hz`, W * 0.03, H * 0.14, H * 0.1, '#ffd25a');
    },
    freq: ({ k }) => 440 * 2 ** ((k - 49) / 12),
    say: ({ k }) => (k === 49 ? 'This is A at 440 Hz, the note orchestras tune to.' : k === 61 ? 'Twelve steps above A 440, and exactly twice the frequency: 880 Hz.' : `${Math.abs(k - 49)} semitone${Math.abs(k - 49) === 1 ? '' : 's'} ${k > 49 ? 'above' : 'below'} A 440. Each step multiplies the frequency by about 1.06.`),
  },
  history: {
    title: 'The long timeline', ask: 'Travel through 5,000 years. Notice how much of it is ancient.', sliders: [['y', 'Year', -3200, 2026, 1, 1096, '']], auto: (t) => ({ y: Math.round(-3200 + ((t * 160) % 5226)) }),
    draw(g, W, H, t, { y }) {
      bg(g, W, H, '#4a3422'); const X = (v) => W * 0.05 + ((v + 3200) / 5226) * W * 0.9, cy = H * 0.72, name = (v) => (v < 0 ? `${-v} BC` : `AD ${v}`);
      line(g, [[X(-3200), cy], [X(2026), cy]], '#f6ead0', 6); for (const [v] of TIMELINE) dot(g, X(v), cy, 9, v <= y ? '#ffd25a' : '#8a6a4a');
      line(g, [[X(y), cy - H * 0.12], [X(y), cy + H * 0.06]], '#ff8a5a', 6); const past = TIMELINE.filter(([v]) => v <= y), last = past[past.length - 1], next = TIMELINE.find(([v]) => v > y);
      text(g, name(y), W * 0.05, H * 0.2, H * 0.14, '#ffd25a'); if (last) { text(g, last[1], W * 0.05, H * 0.36, H * 0.08, '#fff'); text(g, `${name(last[0])}${y > last[0] ? `, ${y - last[0]} years earlier` : ''}`, W * 0.05, H * 0.46, H * 0.055, '#e8cfa8'); }
      if (next) text(g, `next: ${next[1]}`, W * 0.95, H * 0.93, H * 0.05, '#e8cfa8', 'right');
    },
    say: ({ y }) => (y < -776 ? 'The pyramids were already ancient to the Romans.' : y < 1096 ? 'More time passed between the Great Pyramid and the Colosseum than between the Colosseum and you.' : y < 1687 ? 'Teaching at Oxford is older than the Aztec Empire.' : 'Look how thin this last slice is.'),
  },
};
