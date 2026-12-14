// Mystic Dungeon's art: the relics and HUD icons as pixel art (flat
// pictures for the HUD, the relic card and the relic panel), and every
// monster, item, chest and Lofi's sword and shield as lists of boxes that
// voxGeo() merges into one vertex-coloured geometry (one draw call each).
//
// A box is [x, y, z, w, h, d, colour, glow?] in voxels: x and z centred, y
// the box's centre height, +z the way the figure faces. Boxes with a glow
// factor go into a separate geometry drawn unlit and bright (they bloom).

// ------------------------------------------------ pixel art
const PAL = {
  n: '#1b2336', y: '#ffd25a', Y: '#c78a00', w: '#eef0f4', s: '#c9d3e0', e: '#ffffff', k: '#141418',
  c: '#7fe8ff', C: '#2fb6e8', b: '#3d8bff', B: '#1f5fc0', p: '#9a5ce0', P: '#5e2fa8', t: '#3fd0b0',
  r: '#e0283a', R: '#9a1430', o: '#ff8a2a', g: '#a8b4c8', G: '#6a7590', m: '#a8703a', M: '#6a4422', l: '#ff7ab8',
};
const CROWN = [
  '............',
  '.n...nn...n.',
  'ncn.nccn.ncn',
  'nccnccccnccn',
  'nccccccccccn',
  'ncCccbbccCcn',
  'nCCCCbbCCCCn',
  'nwwwwwwwwwwn',
  'nssssssssssn',
  '.nnnnnnnnnn.',
  '............',
  '............',
];
const RELIC_ART = {
  'lofi-lantern': [[
    '....nnnn....',
    '...nn..nn...',
    '....nGGn....',
    '..nnnnnnnn..',
    '..nGyyyyGn..',
    '..nyyooyyn..',
    '..nyoeeoyn..',
    '..nyyooyyn..',
    '..nGyyyyGn..',
    '..nnnnnnnn..',
    '...nGGGGn...',
    '....nnnn....',
  ]],
  'walrus-tusk': [[
    '..........n.',
    '.........nwn',
    '........nwsn',
    '.......nwsn.',
    '......nwsn..',
    '.....nwsn...',
    '....nwwsn...',
    '...nwwsn....',
    '..nwwsn.....',
    '.nmmmn......',
    'nMmmMn......',
    '.nnnn.......',
  ]],
  'golden-mitten': [[
    '............',
    '...nnnnn....',
    '..nyyyyyn...',
    '.nyyyyyyn.n.',
    '.nyyyyyyynyn',
    '.nyyyyyyyyyn',
    '.nyyyyyyyyn.',
    '.nyyyyyyyn..',
    '..nwwwwwn...',
    '..nwswswn...',
    '..nnnnnnn...',
    '............',
  ]],
  'mystic-compass': [[
    '....nnnn....',
    '..nnyyyynn..',
    '.nyccccccyn.',
    '.nycccrccyn.',
    'nyccccrrccyn',
    'nycccekcccyn',
    'nyccbbccccyn',
    '.nycbccccyn.',
    '.nyccccccyn.',
    '..nnyyyynn..',
    '....nnnn....',
    '............',
  ]],
  'frost-crown': [CROWN],
  'yeti-heart': [[
    '............',
    '..nnn..nnn..',
    '.ncccnncccn.',
    'nccecccccccn',
    'ncecccccccCn',
    'nccccccccCCn',
    '.ncccccccCn.',
    '..ncccccCn..',
    '...ncccCn...',
    '....ncCn....',
    '.....nn.....',
    '............',
  ]],
  'ember-amulet': [[
    '.n........n.',
    '..n......n..',
    '...n....n...',
    '....nnnn....',
    '...nyyyyn...',
    '..nyooooyn..',
    '..nyoeooyn..',
    '..nyorroyn..',
    '...nyooyn...',
    '....nyyn....',
    '.....nn.....',
    '............',
  ]],
  'snow-globe': [[
    '....nnnn....',
    '..nnccccnn..',
    '.ncceccccCn.',
    '.ncecccwccn.',
    'ncccwccccccn',
    'nccccccwcccn',
    'ncccwwwwcccn',
    '.nccwwwwccn.',
    '..nnnnnnnn..',
    '.nmmmmmmmmn.',
    '.nMMMMMMMMn.',
    '..nnnnnnnn..',
  ]],
  'sui-blade': [[
    '.........nnn',
    '........nbcn',
    '.......nbcn.',
    '......nbcn..',
    '.....nbcn...',
    '.nn.nbcn....',
    '.nyynbn.....',
    '..nyyn......',
    '.nMnyyn.....',
    'nMn..nn.....',
    'nn..........',
    '............',
  ]],
  'aurora-cloak': [[
    '....nnnn....',
    '...nyttyn...',
    '..nttttttn..',
    '..ntpttptn..',
    '.nttpttpttn.',
    '.ntppttpptn.',
    '.nppttttppn.',
    'nptpttttptpn',
    'nppppttppppn',
    'nlppppppppln',
    'nnlnnllnnlnn',
    '............',
  ]],
  'starfire-pouch': [[
    '....n..n....',
    '.....nn.....',
    '....nyyn....',
    '...nmmmmn...',
    '..nmmmmmmn..',
    '.nmmmyymmmn.',
    '.nmmyyyymmn.',
    '.nmmmyymmmn.',
    '.nmmymmymmn.',
    '.nMmmmmmmMn.',
    '..nnnnnnnn..',
    '............',
  ]],
  'yeti-fang': [[
    '...nnnnnn...',
    '..nyyyyyyn..',
    '..nwwwwwsn..',
    '..nwwwwwsn..',
    '...nwwwsn...',
    '...nwwwsn...',
    '....nwwsn...',
    '....nwsn....',
    '.....nsn....',
    '.....nsn....',
    '.....nn.....',
    '............',
  ]],
  'ancient-crown': [CROWN, { c: '#ffd25a', C: '#c78a00', b: '#b06ae0', w: '#ffe9a8', s: '#e0a020' }],
};
// tiny HUD icons, 7x7
export const ICONS = {
  heart: ['.nn.nn.', 'nrrnrrn', 'nrerrrn', 'nrrrrRn', '.nrrRn.', '..nRn..', '...n...'],
  atk: ['.....nn', '....ncn', '...ncn.', 'n.ncn..', 'nyyn...', '.nyyn..', 'nMnnn..'],
  arm: ['nnnnnnn', 'nbbybbn', 'nbyyybn', 'nbbybbn', '.nbbbn.', '..nbn..', '...n...'],
  gold: ['.nnnnn.', 'nyyeyyn', 'nyeyyyn', 'nyyyyYn', 'nyyyYYn', '.nnnnn.', '.......'],
  potion: ['..nnn..', '..nsn..', '.nnsnn.', 'nrrrrrn', 'nrerrrn', 'nrrrrRn', '.nnnnn.'],
  bomb: ['....no.', '...nn..', '.nnnnn.', 'nkGkkkn', 'nGkkkkn', 'nkkkkkn', '.nnnnn.'],
  key: ['.nnn...', 'nynyn..', 'nyyyynn', '.nnnyyn', '....nyn', '...nyyn', '....nn.'],
  skull: ['.nnnnn.', 'nwwwwwn', 'nkwwkwn', 'nkwwkwn', 'nwwnwwn', '.nwwwn.', '.nnnnn.'],
};

export const relicRows = (id) => (RELIC_ART[id] || [CROWN])[0];
const relicPal = (id) => ({ ...PAL, ...((RELIC_ART[id] || [])[1] || {}) });

function paint(g, rows, pal, x, y, s, silhouette) {
  rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (ch === '.' || !pal[ch]) return;
    g.fillStyle = silhouette ? (ch === 'n' ? '#0d1630' : '#2a3a5c') : pal[ch];
    g.fillRect(x + rx * s, y + ry * s, s, s);
  }));
}
function centred(rows, pal, w, h, silhouette) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const cols = Math.max(...rows.map((r) => r.length));
  const s = Math.max(1, Math.floor(Math.min(w / cols, h / rows.length)));
  paint(g, rows, pal, Math.floor((w - cols * s) / 2), Math.floor((h - rows.length * s) / 2), s, silhouette);
  return c;
}
/** a relic's picture centred in a w x h canvas; a silhouette if not found yet */
export const relicCanvas = (id, w, h, { silhouette = false } = {}) => centred(relicRows(id), relicPal(id), w, h, silhouette);
/** a HUD icon in a size x size canvas */
export const iconCanvas = (name, size = 21) => centred(ICONS[name], PAL, size, size, false);

// ------------------------------------------------ voxel models
const BONE = '#e8e4d8', BONE_D = '#b8b2a0', HORN = '#3a2a5a';
const mirror = (boxes) => boxes.flatMap((b) => (b[0] ? [b, [-b[0], ...b.slice(1)]] : [b]));
export const MODELS = {
  slime: [
    [0, 2, 0, 14, 4, 13, '#bfe6fa'],
    [0, 5.5, 0, 12, 3, 11, '#d8f0ff'],
    [0, 8, 0, 9, 2, 8, '#ecf8ff'],
    [0, 9.5, 0, 5, 1, 4, '#ffffff'],
    ...mirror([[2.5, 5.6, 5.6, 2, 2.4, 0.6, '#141418'], [2.9, 6.3, 5.95, 0.8, 0.8, 0.3, '#ffffff'], [4.6, 3.2, 6.6, 2, 1, 0.4, '#ff9ad0']]),
    [0, 4.4, 5.6, 2, 0.6, 0.4, '#3a3f7a'],
    [0, 0.4, 0, 10, 0.8, 9, '#7fe8ff', 1.4],
  ],
  bat: [
    [0, 0, 0, 6, 6, 5, '#4a3f9a'],
    [0, -0.5, 2.6, 4, 4, 0.4, '#6a5fc8'],
    ...mirror([
      [2, 4, 0, 1.6, 2.4, 1.6, '#4a3f9a'],
      [5.5, 1, 0, 5, 1.2, 4, '#6a4fd0'],
      [9.5, 2, 0, 3, 1.2, 3.5, '#6a4fd0'],
      [12, 3, -0.5, 2, 1, 2, '#8a6ae0'],
      [1, -2.4, 2.6, 0.6, 1, 0.4, '#ffffff'],
      [1.4, 1, 2.65, 1.4, 1.2, 0.4, '#7fe8ff', 2.6],
    ]),
  ],
  skeleton: [
    ...mirror([
      [3, 3, 0, 3, 6, 3, BONE],
      [3, 0.5, 0.8, 4, 1, 5, BONE_D],
      [7.5, 11.5, 0, 2.4, 7, 2.4, BONE],
      [7.5, 7.5, 0.6, 3, 2, 3, BONE_D],
      [2, 20, 4.05, 2.2, 2, 0.4, '#141418'],
      [2, 20, 4.3, 1.2, 1.2, 0.4, '#ff5a7a', 2.8],
      [4.5, 23, 0, 1.6, 3, 1.6, HORN],
      [5.5, 25, 0, 1.4, 1.6, 1.4, HORN],
    ]),
    [0, 7, 0, 9, 2, 4, BONE_D],
    [0, 10.5, -1, 2, 6, 2, BONE_D],
    [0, 9.5, 0.3, 9, 1, 4, BONE],
    [0, 11.5, 0.3, 10, 1, 4.5, BONE],
    [0, 13.5, 0.3, 10, 1, 4.5, BONE],
    [0, 15.5, 0, 13, 2, 5, BONE],
    [0, 19.5, 0.5, 8, 6, 7, BONE],
    [0, 17.6, 4.4, 5, 2.6, 2, BONE],
    [0, 16.6, 5.5, 4, 0.8, 0.4, '#ffffff'],
    [-7.5, 7.5, 5, 2, 2, 7, '#9fd8f0'], // the ice club
    [-7.5, 7.5, 8.2, 2.6, 2.6, 2.4, '#bfe8ff', 1.3],
  ],
  mage: [
    [0, 3, 0, 10, 6, 9, '#3a2a8a'],
    [0, 8, 0, 8.5, 4, 7.5, '#46349e'],
    [0, 12, 0, 7, 4, 6, '#5240b8'],
    [0, 0.5, 0, 10.4, 1, 9.4, '#7fe8ff', 1.3],
    [0, 10, 0, 8.7, 1, 7.7, '#ffd25a'],
    ...mirror([[4.5, 11, 1, 2.6, 5, 2.6, '#46349e'], [4.5, 8, 1.6, 1.6, 1.4, 1.6, '#a8b4ff'], [1.1, 16.4, 3.3, 1, 0.8, 0.3, '#7fe8ff', 2.8]]),
    [0, 16.5, 0, 7, 5, 6.4, '#2a1f6a'],
    [0, 16, 3.05, 4.6, 3, 0.4, '#0b0b18'],
    [0, 20, -0.5, 5, 3, 5, '#3a2a8a'],
    [0, 22.5, -1.2, 3, 2.4, 3, '#3a2a8a'],
    [0, 24.5, -2, 1.6, 1.8, 1.6, '#3a2a8a'],
    [0, 20.5, 2.1, 1.4, 1.4, 0.4, '#ffd25a', 2],
    [5.5, 11, 2.5, 1, 20, 1, '#8a6a4a'],
    [5.5, 22, 2.5, 3, 3, 3, '#9af0ff', 3],
  ],
  boss: [
    ...mirror([
      [6, 4, 0, 7, 8, 8, '#a8a8d0'],
      [6, 1, 1.5, 8, 2, 10, HORN],
      [14, 17, 1, 6, 14, 7, '#dcdcf2'],
      [14, 8, 2, 8, 6, 8, '#5a6ab8'],
      [14, 24.5, 1, 7.5, 2, 8.5, '#bfe8ff'],
      [3, 30.2, 8.6, 3, 1.6, 0.4, '#ff5a8a', 3],
      [2.6, 25.8, 8.7, 1.2, 2.4, 0.6, '#ffffff'],
      [9, 37, 0, 3, 6, 3, HORN],
      [11, 40.5, 0, 3, 3, 3, HORN],
      [6, 21, -8.8, 3, 6, 3, '#7fe8ff', 2.4],
    ]),
    [0, 16, 0, 22, 16, 16, '#dcdcf2'],
    [0, 14, 8.2, 14, 10, 0.6, '#a8a8d0'],
    [0, 30, 1, 16, 12, 14, '#e8e8ff'],
    [0, 29, 8.1, 12, 7, 0.6, '#5a6ab8'],
    [0, 31.8, 8.6, 12, 1.4, 0.6, HORN],
    [0, 26.6, 8.6, 6, 1.2, 0.4, '#141418'],
    [0, 36.2, 1, 16.6, 1.4, 14.6, '#ffd25a'],
    [0, 24, -9, 4, 9, 3, '#b06ae0', 2.4],
    [0, 31, -7.6, 3, 5, 2, '#b06ae0', 2.4],
  ],
  gold: [
    [0, 1, 0, 6, 2, 6, '#ffd25a'],
    [1, 3, -0.5, 5, 2, 5, '#ffe27a'],
    [-0.5, 5, 0.5, 4, 2, 4, '#ffd25a'],
    [1.5, 6.4, 1.5, 1, 1, 1, '#fff4c8', 2.4],
  ],
  potion: [
    [0, 0.3, 0, 6, 0.6, 6, '#cfeaff'],
    [0, 3.4, 0, 5.6, 5.6, 5.6, '#ff3a6a', 1.7],
    [0, 6.6, 0, 3, 1, 3, '#cfeaff'],
    [0, 7.8, 0, 2, 1.6, 2, '#cfeaff'],
    [0, 9.2, 0, 2.4, 1.2, 2.4, '#a8703a'],
  ],
  bomb: [
    [0, 4, 0, 8, 8, 8, '#2a2a3e'],
    [0, 4, 0, 9, 6, 6, '#2a2a3e'],
    [0, 4, 0, 6, 9, 6, '#2a2a3e'],
    [0, 4, 0, 6, 6, 9, '#2a2a3e'],
    [-1.8, 6, 3.6, 1.6, 1.6, 1.4, '#6a6a8a'],
    [0, 8.8, 0, 3, 1.4, 3, '#6a6a7a'],
    [0.5, 10.2, 0, 1, 2, 1, '#a8703a'],
    [1, 11.8, 0, 1.6, 1.6, 1.6, '#ffb03a', 3],
  ],
  key: [
    [-3, 7, 0, 4, 1.2, 1.4, '#ffd25a'],
    [-3, 3, 0, 4, 1.2, 1.4, '#ffd25a'],
    [-4.6, 5, 0, 1.2, 3, 1.4, '#ffd25a'],
    [-1.4, 5, 0, 1.2, 3, 1.4, '#ffd25a'],
    [2.6, 5, 0, 7, 1.4, 1.4, '#ffd25a'],
    [5.2, 3.5, 0, 1.2, 2, 1.4, '#c78a00'],
    [3.2, 3.5, 0, 1.2, 2, 1.4, '#c78a00'],
    [-3, 5, 0, 1.4, 1.4, 0.8, '#ffe27a', 2.2],
  ],
  atk: [
    [0, 1, 0, 4, 2, 4, '#ffd25a'],
    [0, 6, 0, 2, 8, 2, '#ff7a5a', 2.2],
    [0, 10.5, 0, 1, 1.4, 1, '#ffc0a0', 2.2],
  ],
  arm: [
    [0, 1, 0, 4, 2, 4, '#ffd25a'],
    [0, 6, 0, 6, 6, 1.6, '#5ab0ff', 2.2],
    [0, 3, 0, 3, 1.4, 1.4, '#5ab0ff', 2.2],
  ],
  sword: [
    [0, 0, 0, 1.2, 3.4, 1.2, '#6a4422'],
    [0, -2, 0, 1.8, 1.2, 1.8, '#ffd25a'],
    [0, 2.2, 0, 5, 1.2, 1.6, '#ffd25a'],
    [0, 8.8, 0, 1.8, 12, 0.7, '#bfe8ff', 1.25],
    [0, 15.3, 0, 1, 1.2, 0.6, '#bfe8ff', 1.25],
  ],
  shield: [
    [0, 0, 0, 8, 9, 1.2, '#3e76b6'],
    [0, 4.8, -0.1, 8.8, 1, 1.3, '#c9d3e0'],
    [0, -4.8, -0.1, 8.8, 1, 1.3, '#c9d3e0'],
    ...mirror([[4.4, 0, -0.1, 1, 10.6, 1.3, '#c9d3e0']]),
    [0, 0, 0.8, 3, 3, 0.6, '#ffd25a'],
    [0, 0, 1.15, 1, 1, 0.3, '#ffffff', 1.8],
  ],
  crown: [
    [0, 0, 0, 9, 1.6, 9, '#bfe8ff', 1.6],
    ...mirror([[3.5, 1.8, 3.5, 1.4, 2, 1.4, '#bfe8ff', 1.6], [3.5, 1.8, -3.5, 1.4, 2, 1.4, '#bfe8ff', 1.6]]),
    [0, 2.2, 4, 1.6, 2.8, 1, '#7fe8ff', 2.4],
  ],
};
/** a chest's base and lid (the lid's origin is its back hinge), in plain or locked colours */
export function chestModel(locked) {
  const wood = locked ? '#5e3a9e' : '#9a6234', dark = locked ? '#3e2470' : '#6a4422', band = '#ffd25a';
  return {
    base: [
      [0, 3, 0, 14, 6, 10, wood],
      [0, 0.5, 0, 14.4, 1, 10.4, dark],
      ...mirror([[5, 3, 0, 1.6, 6.2, 10.3, band]]),
    ],
    inner: [[0, 5.7, 0, 12, 0.4, 8, locked ? '#c88aff' : '#ffd25a', 2.2]],
    lid: [
      [0, 1.6, 5, 14, 3.2, 10, wood],
      ...mirror([[5, 1.6, 5, 1.6, 3.4, 10.3, band]]),
      [0, 0.2, 10.2, 3, 3, 0.6, band],
      ...(locked ? [[0, 0, 10.55, 0.9, 1.4, 0.3, '#ffe27a', 2.6]] : []),
    ],
  };
}

// the six faces of a unit box, each a normal and four corners (counter-clockwise from outside)
const FACES = [
  [[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]],
  [[-1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]]],
  [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
  [[0, -1, 0], [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]]],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
  [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
];
/**
 * merge a model's boxes into one BufferGeometry with vertex colours, V metres
 * per voxel; glow picks the glowing boxes (their colours scaled up so they
 * bloom) instead of the plain ones. Returns null if there are none.
 */
export function voxGeo(THREE, boxes, V, glow = false) {
  const list = boxes.filter((b) => !!b[7] === glow);
  if (!list.length) return null;
  const n = list.length * 36;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color();
  let o = 0;
  for (const [x, y, z, w, h, d, hex, g] of list) {
    c.set(hex);
    if (g) c.multiplyScalar(g);
    for (const [nm, q] of FACES) {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const p = q[k];
        pos[o] = (x + (p[0] * w) / 2) * V;
        pos[o + 1] = (y + (p[1] * h) / 2) * V;
        pos[o + 2] = (z + (p[2] * d) / 2) * V;
        nor[o] = nm[0]; nor[o + 1] = nm[1]; nor[o + 2] = nm[2];
        col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
        o += 3;
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  return geo;
}
