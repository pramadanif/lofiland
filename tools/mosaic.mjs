// Turns parts of a Mystic Yeti's art into voxel mosaics for the oni statue in
// the Devil's Drop (src/game/engine.js): the Hanya mask of #4695 (horns, brows,
// ringed eyes, fangs) and the "I ♥ Greenland" on its shirt, pixel for pixel.
// The art is read from the collection's Walrus Site. Outside the mask, the
// background, the white fur and the blue flames are flood-filled away from the
// crop's edges (the black cartoon outline and the red stop the fill); each
// cell of the grid then takes its most common colour, with the outline winning
// when a good share of the cell is outline, so the lines stay unbroken.
// The art draws the mask turned three-quarters to one side; a statue's mask
// should look straight ahead, so its fuller half (the left: both of that eye,
// horn and fang) is mirrored about the centre line between the eyes.
//   node tools/mosaic.mjs
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const ART = 'https://mysticyetinft.wal.app/images/4695.png';
const img = PNG.sync.read(Buffer.from(await (await fetch(ART)).arrayBuffer()));
const px = (x, y) => { const i = (y * img.width + x) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2]]; };
const luma = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

// crop [x, y, w, h] (in the 2048 px art), what can be filled from the edges, and what stays opaque
function mosaic([X, Y, W, H], cols, { fillable, keep, minPiece = 1 }) {
  const gone = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push([x, 0], [x, H - 1]);
  for (let y = 0; y < H; y++) stack.push([0, y], [W - 1, y]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= W || y >= H || gone[y * W + x] || !fillable(px(X + x, Y + y))) continue;
    gone[y * W + x] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const cell = W / cols, rows = Math.round(H / cell), out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const counts = new Map();
    let n = 0, dark = 0, vis = 0;
    for (let y = Math.floor(r * cell); y < Math.floor((r + 1) * cell); y++) for (let x = Math.floor(c * cell); x < Math.floor((c + 1) * cell); x++) {
      n++;
      if (gone[y * W + x]) continue;
      const p = px(X + x, Y + y);
      if (!keep(p)) continue;
      vis++;
      if (luma(p) < 60) { dark++; continue; }
      const q = p.map((v) => Math.round(v / 24) * 24).join(',');
      counts.set(q, (counts.get(q) || 0) + 1);
    }
    if (vis < n * 0.45) continue;
    let col;
    if (dark > vis * 0.45) col = '1a1416';
    else { const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]; col = best.split(',').map((v) => Math.min(255, +v).toString(16).padStart(2, '0')).join(''); }
    out.push([c, rows - 1 - r, col]);
  }
  // drop stray bits (outline fragments from the fur around it): keep pieces of at least `minPiece` cells
  const at = new Map(out.map((v, i) => [`${v[0]},${v[1]}`, i])), seen = new Set(), keepIdx = new Set();
  for (let i = 0; i < out.length; i++) {
    if (seen.has(i)) continue;
    const piece = [], st = [i];
    seen.add(i);
    while (st.length) {
      const j = st.pop(); piece.push(j);
      const [c, r] = out[j];
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = at.get(`${c + dc},${r + dr}`); if (k !== undefined && !seen.has(k)) { seen.add(k); st.push(k); } }
    }
    if (piece.length >= minPiece) piece.forEach((j) => keepIdx.add(j));
  }
  return { cols, rows, cells: out.filter((_, i) => keepIdx.has(i)) };
}

// the background (orange), the white fur, the blue flames
const bg = ([r, g, b]) => (r > 200 && g > 100 && g < 190 && b < 140) || (r > 165 && g > 165 && b > 165 && Math.max(r, g, b) - Math.min(r, g, b) < 45) || (b > r + 30 && b > 120);
const turned = mosaic([710, 40, 1000, 1280], 64, { fillable: bg, keep: () => true, minPiece: 40 });
const AXIS = 36; // between columns 35 and 36: midway between the eyes (columns ~25.5 and ~46)
const half = turned.cells.filter(([c]) => c < AXIS);
const mask = { cols: AXIS * 2, rows: turned.rows, cells: [...half, ...half.map(([c, r, col]) => [AXIS * 2 - 1 - c, r, col])] };
// the shirt's words: only the ink and the red heart stay
const ink = (p) => luma(p) < 110 || (p[0] > 170 && p[1] < 90 && p[2] < 90);
const shirt = mosaic([860, 1600, 650, 400], 72, { fillable: (p) => !ink(p), keep: ink });
writeFileSync(new URL('../public/models/oni_mosaic.json', import.meta.url), JSON.stringify({ source: ART, mask, shirt }));
console.log('mask', mask.cols, 'x', mask.rows, mask.cells.length, 'voxels · shirt', shirt.cols, 'x', shirt.rows, shirt.cells.length, 'voxels');
