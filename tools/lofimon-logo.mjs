// The Lofimon logo, drawn here from nothing: fat, wobbly letters of ice, the first O a snow globe (what you catch
// them in), and the M a creature, with pricked ears and Lofi's own sleepy eyes.
//   node tools/lofimon-logo.mjs <path to puppeteer-core's folder>  -> public/lofimon/logo.webp   (needs Chrome)
import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), puppeteer = createRequire(import.meta.url)(path.resolve(process.argv[2])), W = 1600, H = 500;
const poly = (s) => `M${s.trim().split(/\s+/).join('L')}Z`;
const oval = (x, y, a, b) => `M${x - a},${y}a${a},${b} 0 1 0 ${2 * a},0a${a},${b} 0 1 0 ${-2 * a},0Z`;
// the letters' outlines, each in a box about 300 high
const LET = [
  { d: poly('0,0 104,-12 96,196 204,176 214,288 -12,304') },
  { globe: true, d: oval(150, 150, 150, 150) },
  { d: poly('0,2 206,-18 196,78 102,86 102,122 176,114 170,202 102,206 106,302 -8,306') },
  { d: poly('0,2 104,-8 98,300 -8,304') },
  { mon: true, d: poly('-8,302 4,74 -26,-66 92,12 144,104 196,10 314,-72 288,72 300,298 194,304 188,182 144,254 104,184 100,304') },
  { d: oval(138, 150, 138, 156) + oval(140, 152, 40, 58) },
  { d: poly('-6,302 2,0 96,-10 184,136 182,-8 286,-20 292,296 192,304 100,164 102,306') },
];
// seven letters across: lay them out by their own widths
const wide = [206, 300, 200, 104, 300, 276, 290], size = [1.12, 0.98, 0.98, 0.98, 0.94, 0.98, 1.1], tilt = [-7, 0, 3, -3, 1, 4, 6], top = [128, 168, 176, 186, 192, 166, 142], K = 0.79; let x = 0;
LET.forEach((l, i) => { l.at = [x, top[i], tilt[i], size[i]]; x += wide[i] * size[i] + (i === 3 ? 48 : 24); }); const total = x - 24, x0 = (W / K - total) / 2;
const T = (l) => `translate(${l.at[0] + x0} ${l.at[1] + 14}) rotate(${l.at[2]}) scale(${l.at[3]})`, all = (attrs, dy = 0) => `<g transform="translate(0 ${dy})">${LET.map((l) => `<path d="${l.globe ? oval(150, 150, 150, 150) : l.d}" fill-rule="evenodd" transform="${T(l)}" ${attrs}/>`).join('')}</g>`;
const flake = (x, y, r, o = 0.9) => `<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="${r * 0.24}" stroke-linecap="round" opacity="${o}">${[0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0,${-r}V${r}M${-r * 0.3},${-r * 0.8}L0,${-r * 0.5}L${r * 0.3},${-r * 0.8}M${-r * 0.3},${r * 0.8}L0,${r * 0.5}L${r * 0.3},${r * 0.8}" fill="none"/>`).join('')}</g>`;
const face = LET.map((l, i) => {
  if (l.globe) return `<g transform="${T(l)}"><clipPath id="gc"><path d="${oval(150, 150, 146, 146)}"/></clipPath><g clip-path="url(#gc)"><rect width="300" height="300" fill="url(#glass)"/>
    <path d="M-10,176Q60,140 130,166T310,150V230H-10Z" fill="#fff"/><path d="M150,40L186,96H170L204,144H176V172H124V144H96L130,96H114Z" fill="#1fa777"/><path d="M150,40L186,96H160L150,72L140,96H114ZM170,96L204,144H172L150,116L128,144H96L130,96" fill="#eafcff"/><path d="M150,18l7,15 16,2 -12,11 3,16 -14,-8 -14,8 3,-16 -12,-11 16,-2Z" fill="#ffd34f"/>
    ${[[70, 90, 8], [232, 104, 9], [214, 56, 6], [92, 48, 6], [54, 132, 5], [250, 146, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}
    <path d="M-10,196H310V310H-10Z" fill="url(#base)"/><path d="M-10,186H310V222H-10Z" fill="url(#gold)" stroke="#0d1a45" stroke-width="9"/><circle cx="150" cy="212" r="34" fill="url(#gold)" stroke="#0d1a45" stroke-width="10"/><g>${flake(150, 212, 20, 1)}</g>
    <path d="M34,120A124,124 0 0 1 104,34" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" opacity="0.95"/></g></g>`;
  return `<g transform="${T(l)}"><clipPath id="c${i}"><path d="${l.d}" clip-rule="evenodd"/></clipPath><path d="${l.d}" fill-rule="evenodd" fill="url(#ice)"/><g clip-path="url(#c${i})">
    <path d="M-40,206Q60,170 150,200T340,190V330H-40Z" fill="#3f9bff" opacity="0.55"/><path d="M-40,250Q60,226 150,248T340,236V330H-40Z" fill="#7a6cff" opacity="0.6"/>
    <path d="${l.d}" fill="none" stroke="#fff" stroke-width="17" opacity="0.92" transform="translate(4 7)" stroke-linejoin="round" mask="url(#up)"/></g>
    ${l.mon ? [[52, 116, 1], [240, 114, -1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s} 1)"><clipPath id="e${s}"><ellipse rx="37" ry="36"/></clipPath><g clip-path="url(#e${s})"><rect x="-40" y="-40" width="80" height="80" fill="#fff"/><circle cx="8" cy="10" r="18" fill="#0d1a45"/><circle cx="15" cy="4" r="6" fill="#fff"/><path d="M-50,-12L50,2V-50H-50Z" fill="#6cc3fb" stroke="#0d1a45" stroke-width="10"/></g><ellipse rx="37" ry="36" fill="none" stroke="#0d1a45" stroke-width="10"/></g>`).join('') : ''}</g>`; }).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
  <linearGradient id="ice" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#d3f3ff"/><stop offset="0.75" stop-color="#7fd0ff"/><stop offset="1" stop-color="#55b4ff"/></linearGradient>
  <linearGradient id="glass" x2="0" y2="1"><stop offset="0" stop-color="#4f7bff"/><stop offset="0.7" stop-color="#8fe3ff"/></linearGradient><linearGradient id="base" x2="0" y2="1"><stop offset="0.6" stop-color="#2f7dff"/><stop offset="1" stop-color="#1c47c4"/></linearGradient>
  <linearGradient id="gold" x2="0" y2="1"><stop offset="0" stop-color="#ffe88f"/><stop offset="1" stop-color="#ffb020"/></linearGradient><linearGradient id="deep" x2="0" y2="1"><stop offset="0" stop-color="#2b5bdc"/><stop offset="1" stop-color="#3a2f9e"/></linearGradient>
  <linearGradient id="upg" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="0.62" stop-color="#000"/></linearGradient><mask id="up" maskUnits="userSpaceOnUse" x="-60" y="-100" width="420" height="440"><rect x="-60" y="-100" width="420" height="440" fill="url(#upg)"/></mask></defs>
  <g transform="scale(${K})" stroke-linejoin="round">
  ${all('fill="#ffffff" stroke="#ffffff" stroke-width="86"')}${all('fill="#ffffff" stroke="#ffffff" stroke-width="86"', 26)}
  ${all('fill="#0d1a45" stroke="#0d1a45" stroke-width="62"')}${all('fill="#0d1a45" stroke="#0d1a45" stroke-width="62"', 26)}
  ${[20, 15, 10, 5].map((d) => all('fill="#3a2f9e" stroke="url(#deep)" stroke-width="32"', d)).join('')}${all('fill="#2f66ea" stroke="#2f66ea" stroke-width="32"')}
  <g transform="${T(LET[5])}"><ellipse cx="140" cy="152" rx="30" ry="48" fill="#0d1a45"/></g>${all('fill="#0d1a45" stroke="#0d1a45" stroke-width="13"', 2)}${face}
  ${flake(x0 + 262, 58, 34)}${flake(x0 + total - 410, 66, 26)}</g></svg>`;
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true }), p = await b.newPage(); await p.setViewport({ width: W, height: H });
await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`); const out = path.join(root, 'public/lofimon/logo.webp');
await p.screenshot({ path: out, type: 'webp', quality: 92, omitBackground: true }); if (process.argv[3]) { await p.evaluate(() => { document.body.style.background = 'linear-gradient(#8fc6ea 50%, #1b2a60 50%)'; }); await p.screenshot({ path: process.argv[3], type: 'jpeg', quality: 88 }); } await b.close(); console.log(out); process.exit(0);
