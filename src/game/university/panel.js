// What a professor opens: their three lessons, the experiment, and the quiz
// that earns the department's seal; the directory of all ten; the diploma.
// Plain DOM over the campus, so it reads well on a phone as well.
import { DEPTS, PASS, DRAW } from './lessons.js';
import { DEMOS } from './demos.js';

const KEY = 'lofi-university';
export const record = { seals: {}, grad: false, name: '' };
try { Object.assign(record, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(record)); } catch {} };
export const sealCount = () => DEPTS.filter((d) => record.seals[d.id]).length;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };

export function createPanel(root, { sfx, tone, onSeal, onClose, goTo, face }) {
  const el = document.createElement('div'); el.id = 'uniPanel'; el.className = 'hidden'; root.appendChild(el);
  let d = null, tab = 0, q = null, vals = {}, raf = 0, ctx2d = null, mode = '';
  const demo = () => DEMOS[d.id];
  const show = (html, cls = '') => { el.className = cls; el.innerHTML = html; };
  function close() { if (el.classList.contains('hidden')) return false; cancelAnimationFrame(raf); el.className = 'hidden'; el.innerHTML = ''; mode = ''; d = null; onClose(); return true; }

  // ------------------------------------------------ a department
  const TABS = () => [...d.lessons.map((l, i) => `${i + 1}. ${l[0]}`), 'Experiment', record.seals[d.id] ? 'Quiz ✓' : 'Quiz'];
  function open(dept) { d = dept; tab = 0; q = null; mode = 'dept'; vals = Object.fromEntries(demo().sliders.map(([k, , , , , v]) => [k, v])); render(); sfx.chime(); }
  function render() {
    cancelAnimationFrame(raf); ctx2d = null;
    const side = tab === 4 && q ? quizHtml() : tab === 3 ? `<h3>${demo().title}</h3><p class="ask">${demo().ask}</p>${sliders()}<p class="say" id="uniSay"></p>${next('Take the quiz')}`
      : tab === 4 ? `<h3>The quiz</h3><p>${DRAW} questions, drawn fresh each time. Get <b>${PASS}</b> right and Professor signs your record with the <b>${esc(d.name)}</b> seal.</p>${record.seals[d.id] ? `<p class="say">You hold this seal. Your best: ${record.seals[d.id]}/${DRAW}.</p>` : ''}<button type="button" class="go" data-a="quiz">Start the quiz</button>`
        : `<h3>${d.lessons[tab][0]}</h3><p class="lesson">${d.lessons[tab][1]}</p>${next(tab < 2 ? 'Next lesson' : 'Try the experiment')}`;
    show(`<div class="book" style="--dc:${d.color}">
      <header><canvas id="uniFace" width="96" height="96"></canvas><div><b>${esc(d.prof)}</b><span>${esc(d.name)}</span></div><p>“${d.hi}”</p><button type="button" class="x" data-a="close" aria-label="Close">ESC ✕</button></header>
      <nav>${TABS().map((t, i) => `<button type="button" data-tab="${i}" class="${i === tab ? 'on' : ''}">${t}</button>`).join('')}</nav>
      <main><section class="text">${side}</section><section class="demo"><canvas id="uniDemo" width="768" height="444"></canvas>${tab === 3 ? '' : `<small>${demo().title}: open <b>Experiment</b> to take the controls</small>`}</section></main></div>`);
    const c = el.querySelector('#uniDemo'); ctx2d = c.getContext('2d'); face(el.querySelector('#uniFace'), DEPTS.indexOf(d));
    const t0 = performance.now(); let said = '';
    const paint = () => { const t = (performance.now() - t0) / 1000 + 2, v = tab === 3 ? vals : demo().auto(t); demo().draw(ctx2d, 768, 444, t, v); if (tab === 3) { const s = demo().say(v), e = el.querySelector('#uniSay'); if (e && s !== said) { said = s; e.textContent = s; } } raf = requestAnimationFrame(paint); };
    paint();
  }
  const next = (label) => `<button type="button" class="go" data-tab="${tab + 1}">${label} →</button>`;
  const fmt = (k, v) => (k === 'y' ? (v < 0 ? `${-v} BC` : `AD ${v}`) : `${v}`);
  const sliders = () => demo().sliders.map(([k, label, a, b, st, , unit]) => `<label>${label} <b data-v="${k}">${fmt(k, vals[k])}</b> ${unit}<input type="range" data-s="${k}" min="${a}" max="${b}" step="${st}" value="${vals[k]}"></label>`).join('');

  // ------------------------------------------------ the quiz
  const startQuiz = () => { q = { list: shuffle(d.quiz).slice(0, DRAW).map(([ask, a, why]) => { const opts = shuffle(a); return { ask, opts, right: opts.indexOf(a[0]), why }; }), n: 0, ok: 0, pick: -1, done: false }; tab = 4; render(); };
  const quizHtml = () => {
    if (q.done) { const pass = q.ok >= PASS; return `<div class="score ${pass ? 'pass' : ''}"><div class="big">${q.ok}/${DRAW}</div><h3>${pass ? 'Passed!' : 'Not yet'}</h3><p>${pass ? `The seal of ${esc(d.name)} is on your record. ${sealCount()} of ${DEPTS.length} so far${sealCount() === DEPTS.length ? ': go to the graduation hall, the chancellor is waiting!' : '.'}` : `You need ${PASS}. Read the lessons again, or try the experiment: the answers are in there.`}</p><button type="button" class="go" data-a="${pass ? 'close' : 'quiz'}">${pass ? 'Back to campus' : 'Try again'}</button></div>`; }
    const it = q.list[q.n], said = q.pick >= 0;
    return `<div class="count">Question ${q.n + 1} of ${DRAW}<i>${q.list.map((_, i) => `<b class="${i < q.n || (i === q.n && said) ? (q.marks?.[i] ? 'y' : 'n') : ''}"></b>`).join('')}</i></div><h3 class="q">${it.ask}</h3><div class="opts">${it.opts.map((o, i) => `<button type="button" data-o="${i}" ${said ? 'disabled' : ''} class="${said ? (i === it.right ? 'right' : i === q.pick ? 'wrong' : '') : ''}"><kbd>${i + 1}</kbd>${o}</button>`).join('')}</div>${said ? `<p class="say">${q.pick === it.right ? 'Right.' : 'Not quite.'} ${it.why}</p><button type="button" class="go" data-a="next">${q.n + 1 < DRAW ? 'Next question' : 'See the result'} →</button>` : ''}`;
  };
  const answer = (i) => { const it = q?.list[q.n]; if (!it || q.done || q.pick >= 0 || i >= it.opts.length) return; q.pick = i; const ok = i === it.right; (q.marks ||= [])[q.n] = ok; if (ok) { q.ok++; sfx.chime(2); } else sfx.buzz(); render(); };
  const advance = () => { if (!q || q.pick < 0) return; q.pick = -1; if (++q.n >= DRAW) { q.done = true; if (q.ok >= PASS) { const first = !record.seals[d.id]; record.seals[d.id] = Math.max(record.seals[d.id] || 0, q.ok); save(); onSeal(d, first); } } render(); };

  // ------------------------------------------------ the directory and the diploma
  function directory() {
    mode = 'map'; sfx.pop();
    show(`<div class="book map"><header><div><b>Lofi University</b><span>Ten departments · ${sealCount()} of 10 seals</span></div><p>Learn a subject, pass its quiz, collect its seal. All ten, and you graduate.</p><button type="button" class="x" data-a="close" aria-label="Close">ESC ✕</button></header>
      <div class="grid">${DEPTS.map((x, i) => `<button type="button" data-go="${i}" style="--dc:${x.color}"><canvas width="96" height="96" data-face="${i}"></canvas><span><b>${esc(x.name)}</b><small>${x.watch}</small></span><i>${record.seals[x.id] ? '★' : '☆'}</i></button>`).join('')}
      <button type="button" data-go="lib" style="--dc:#b8323c" class="wide"><span><b>The round library</b><small>Your record, and a quiet place to read</small></span></button><button type="button" data-go="grad" style="--dc:#c02434" class="wide"><span><b>The graduation hall</b><small>${record.grad ? 'Collect your diploma again' : `Open to anyone with all ten seals (${sealCount()}/10)`}</small></span></button></div></div>`);
    el.querySelectorAll('[data-face]').forEach((c) => face(c, +c.dataset.face));
  }
  function drawDiploma(c) {
    const g = c.getContext('2d'), W = c.width, H = c.height; g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b98a2e'; g.lineWidth = 14; g.strokeRect(28, 28, W - 56, H - 56); g.lineWidth = 3; g.strokeRect(48, 48, W - 96, H - 96);
    const T = (s, y, f, col = '#1b2336') => { g.font = f; g.fillStyle = col; g.textAlign = 'center'; g.fillText(s, W / 2, y); };
    T('LOFI UNIVERSITY', 150, '400 72px "Lilita One", serif', '#232c44'); T('LOFILAND', 192, '800 22px Nunito, sans-serif', '#b98a2e'); T('This is to say that', 262, 'italic 600 28px Georgia, serif');
    let px = 76; const name = record.name || 'Lofi'; do g.font = `700 ${px}px Georgia, serif`; while (g.measureText(name).width > W - 240 && --px > 24); T(name, 350, `700 ${px}px Georgia, serif`, '#a82430');
    T('has earned the seal of all ten departments', 415, 'italic 600 28px Georgia, serif'); T('and may wear the cap with the gold tassel.', 452, 'italic 600 28px Georgia, serif');
    DEPTS.forEach((x, i) => { const X = W / 2 + (i - 4.5) * 98, Y = 560; g.fillStyle = x.color; g.beginPath(); for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, r = k & 1 ? 40 : 35; g.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } g.fill(); g.fillStyle = '#fff'; g.font = '400 30px "Lilita One", sans-serif'; g.textBaseline = 'middle'; g.fillText(x.name[0], X, Y + 2); g.textBaseline = 'alphabetic'; });
    g.font = 'italic 600 24px Georgia, serif'; g.fillStyle = '#1b2336'; g.textAlign = 'left'; g.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), 120, 700); g.textAlign = 'right'; g.fillText('The Chancellor of Lofi University', W - 120, 700); g.font = '600 17px Nunito, sans-serif'; g.fillStyle = '#8a7a5a'; g.textAlign = 'center'; g.fillText('A diploma from a game: made for learning, not a real degree.', W / 2, 748);
  }
  function diploma() {
    mode = 'diploma'; record.grad = true; save();
    show(`<div class="book diploma"><button type="button" class="x" data-a="close" aria-label="Close">ESC ✕</button><canvas width="1200" height="820"></canvas><div class="row"><label>Name on it <input type="text" maxlength="28" value="${esc(record.name)}" placeholder="Lofi"></label><button type="button" class="go" data-a="save">Save as a picture</button></div></div>`);
    const c = el.querySelector('canvas'); drawDiploma(c); document.fonts?.load('40px "Lilita One"').then(() => drawDiploma(c)).catch(() => {});
    el.querySelector('input').addEventListener('input', (e) => { record.name = e.target.value; save(); drawDiploma(c); });
  }

  let noted = 0;
  el.addEventListener('input', (e) => { const k = e.target.dataset?.s; if (!k) return; vals[k] = +e.target.value; el.querySelector(`[data-v="${k}"]`).textContent = fmt(k, vals[k]); if (demo().sound && noted !== vals[k]) { noted = vals[k]; tone(demo().freq(vals), { dur: 0.5, type: 'triangle', vol: 0.14 }); } });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const { a, tab: t, o, go } = b.dataset;
    if (t !== undefined) { tab = +t; if (tab === 4 && q?.done) q = null; sfx.pop(); render(); } else if (o !== undefined) answer(+o); else if (go !== undefined) { close(); goTo(go); }
    else if (a === 'close') close(); else if (a === 'quiz') startQuiz(); else if (a === 'next') advance();
    else if (a === 'save') { const l = document.createElement('a'); l.download = 'lofi-university-diploma.png'; l.href = el.querySelector('canvas').toDataURL('image/png'); l.click(); }
  });
  return {
    open, directory, diploma, close, get mode() { return mode; }, get isOpen() { return !el.classList.contains('hidden'); },
    key(code) { // the panel's own keys
      const n = /^(?:Digit|Numpad)([1-4])$/.exec(code);
      if (mode !== 'dept') return;
      if (tab === 4 && q && !q.done) { if (n && q.pick < 0) answer(+n[1] - 1); else if ((code === 'Enter' || code === 'Space' || code === 'KeyE') && q.pick >= 0) advance(); return; }
      if (code === 'ArrowRight' && tab < 4 && tab !== 3) { tab++; render(); } else if (code === 'ArrowLeft' && tab > 0 && tab !== 3) { tab--; render(); }
    },
  };
}
