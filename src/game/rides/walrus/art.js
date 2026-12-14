// Walrus Fishing's art: every fish drawn as pixel art from one template in
// its own colours (a boot and a can get their own shapes), as flat pictures
// for the HUD and the Fishdex, and extruded into voxels for the one that
// leaps out of the water. And the Walrus's face for his speech bubble.
const FISH_ROWS = [
  '.....nnnnnn.....',
  '...nnffffffn..nn',
  '.nnbbbbbbbbbnnfn',
  'nbbekbbbbbbbbbfn',
  'nbbbbbbbbbbbbffn',
  'nlllbbbbbbbbbbfn',
  '.nnllllllllbnnfn',
  '...nnfllllnn..nn',
  '.....nnnnn......',
];
const EEL_ROWS = [
  '...nnnnnnnnnnnnnnnnn....',
  '.nnbbbbbbbbbbbbbbbbbnnnn',
  'nbekbbbbbbbbbbbbbbbbbbfn',
  'nlllllllllllllllllllllfn',
  '.nnlllllllllllllllllnnnn',
  '...nnnnnnnnnnnnnnnnn....',
];
const NARWHAL_ROWS = [
  'ff..............',
  '.fff..nnnnnn....',
  '...ffnbbbbbbnn.n',
  '....nbekbbbbbbnf',
  '...nbbbbbbbbbbbf',
  '...nllllbbbbbbnf',
  '....nnllllllnn.n',
  '......nnnnnn....',
];
const BOOT_ROWS = [
  '..nnnnnn....',
  '..nbbbbn....',
  '..nbffbn....',
  '..nbbbbn....',
  '..nbffbn....',
  '..nbbbbnnnn.',
  '.nbbbbbbbbbn',
  'nllllllllllln',
  '.nnnnnnnnnnn.',
];
const CAN_ROWS = [
  '.nnnnnn.',
  'nffffffn',
  'nbbbbbbn',
  'nblllbbn',
  'nblllbbn',
  'nbbbbbbn',
  'nffffffn',
  '.nnnnnn.',
];
export function rowsOf(fish) {
  if (fish.id === 'boot') return BOOT_ROWS;
  if (fish.id === 'can') return CAN_ROWS;
  if (fish.id === 'eel') return EEL_ROWS;
  if (fish.id === 'narwhal') return NARWHAL_ROWS;
  return FISH_ROWS;
}
export const palOf = (fish) => ({ n: '#1b2336', b: fish.col[0], l: fish.col[1], f: fish.col[2], e: '#ffffff', k: '#141418' });

/** draw a fish's picture with its top-left at (x, y), s px per pixel; a silhouette if unknown */
export function drawFish(g, fish, x, y, s, { silhouette = false } = {}) {
  const rows = rowsOf(fish), pal = palOf(fish);
  rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (ch === '.' || !pal[ch]) return;
    g.fillStyle = silhouette ? (ch === 'n' ? '#0d1630' : '#2a3a5c') : pal[ch];
    g.fillRect(x + rx * s, y + ry * s, s, s);
  }));
}
/** a fish centred in a canvas of w x h */
export function fishCanvas(fish, w, h, opts) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const rows = rowsOf(fish), cols = Math.max(...rows.map((r) => r.length));
  const s = Math.max(1, Math.floor(Math.min(w / cols, h / rows.length)));
  drawFish(g, fish, Math.floor((w - cols * s) / 2), Math.floor((h - rows.length * s) / 2), s, opts);
  return c;
}

/** the fish as voxels: its picture extruded, one InstancedMesh, about len metres long */
export function fishMesh(THREE, fish, len) {
  const rows = rowsOf(fish), pal = palOf(fish), cols = Math.max(...rows.map((r) => r.length)), V = len / cols, D = 3;
  const cells = [];
  rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (ch === '.' || !pal[ch]) return;
    // the outline only on the edges; the body is thicker in the middle
    const thick = ch === 'n' ? 1 : D;
    for (let d = 0; d < thick; d++) cells.push([rx, rows.length - 1 - ry, d - (thick - 1) / 2, pal[ch]]);
  }));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(V, V, V), new THREE.MeshStandardMaterial({ roughness: 0.45, flatShading: true }), cells.length);
  const M = new THREE.Matrix4(), col = new THREE.Color();
  cells.forEach(([x, y, z, hex], i) => {
    M.makeTranslation((x - cols / 2 + 0.5) * V, (y - rows.length / 2 + 0.5) * V, z * V);
    mesh.setMatrixAt(i, M);
    mesh.setColorAt(i, col.set(hex));
  });
  return mesh;
}

// the Walrus's face for his speech bubble
const FACE = [
  '....nnnnnnnn....',
  '..nnkkkkkkkknn..',
  '.nkkkKkkKkkkkkn.',
  '.nccccccccccccn.',
  'nppppppppppppppn',
  'npkkkkpppkkkkkpn',
  'npkwkkpnpkwkkkpn',
  'nppppppcppppppcn',
  'nccccccnnccccccn',
  'nmmmmmcnncmmmmmn',
  'nmdmdmmccmmdmdmn',
  '.nmmmmwmmwmmmmn.',
  '..nnnnwnnwnnnn..',
  '......w..w......',
  '......n..n......',
];
const FACE_PAL = { n: '#1b2336', k: '#22222c', K: '#34344a', c: '#4ecfe6', p: '#b05ce0', w: '#faf8ee', m: '#96ecf4', d: '#20789c' };
export function drawWalrusFace(g, x, y, s) {
  FACE.forEach((row, ry) => [...row].forEach((ch, rx) => { if (ch !== '.' && FACE_PAL[ch]) { g.fillStyle = FACE_PAL[ch]; g.fillRect(x + rx * s, y + ry * s, s, s); } }));
}
