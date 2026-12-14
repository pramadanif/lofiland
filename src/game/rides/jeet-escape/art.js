// Jeet Escape's art: everything is voxels, built at runtime into merged
// BufferGeometries (only the faces that touch air), with vertex colours so
// one material draws a whole character part. Jeet (a pale round head with a
// big nervous toothy grin, in an orange jumpsuit), the penguin guards with
// their caps and torches, crates, keys, doors, gates, levers, vents and the
// searchlights. And the little canvases for bubbles, the sign and the HUD.

// ------------------------------------------------ the voxel mesher
// faces: normal, then the four corners of a unit cube's face, counter-clockwise
const FACES = [
  [[1, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]],
  [[-1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]],
  [[0, -1, 0], [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
  [[0, 0, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  [[0, 0, -1], [0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]],
];
const hash3 = (x, y, z) => {
  let h = Math.imul(x * 374761393 + y * 668265263 + z * 2147483647, 1274126177);
  h ^= h >>> 13;
  return ((h >>> 0) % 1000) / 1000;
};

/**
 * A merged geometry from a fill function over integer cells: fill(x, y, z)
 * returns a 0xRRGGBB colour or null. size: metres per voxel; pivot: the
 * point (in voxel units) that lands at the origin; jitter: colour noise.
 */
export function voxels(THREE, { min, max, size, pivot = [0, 0, 0], fill, jitter = 0.05 }) {
  const map = new Map();
  const k = (x, y, z) => `${x},${y},${z}`;
  for (let x = min[0]; x <= max[0]; x++) {
    for (let y = min[1]; y <= max[1]; y++) {
      for (let z = min[2]; z <= max[2]; z++) {
        const c = fill(x, y, z);
        if (c !== null && c !== undefined) map.set(k(x, y, z), c);
      }
    }
  }
  const pos = [], nor = [], col = [];
  const c3 = new THREE.Color();
  for (const [key, hex] of map) {
    const [x, y, z] = key.split(',').map(Number);
    c3.setHex(hex);
    const j = 1 + (hash3(x, y, z) - 0.5) * jitter * 2;
    const r = c3.r * j, g = c3.g * j, b = c3.b * j;
    for (const [n, a, b2, c, d] of FACES) {
      if (map.has(k(x + n[0], y + n[1], z + n[2]))) continue;
      for (const v of [a, b2, c, a, c, d]) {
        pos.push((x + v[0] - pivot[0]) * size, (y + v[1] - pivot[1]) * size, (z + v[2] - pivot[2]) * size);
        nor.push(n[0], n[1], n[2]);
        col.push(r, g, b);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  return geo;
}

const inEll = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz;
  return dx * dx + dy * dy + dz * dz <= 1;
};

// ------------------------------------------------ Jeet (0.1 m voxels, about 1.65 m tall, facing +z)
export const JEET = { skin: 0xf4e6d6, cheek: 0xf2a49a, ink: 0x15151c, tooth: 0xffffff, tooth2: 0xcfd3dc, suit: 0xff7a1a, suitDark: 0xd2580c, patch: 0xf4f4f0, shoe: 0x2a2c36 };
// the face, painted on the front of the head: columns x = -5..4, rows y = 16 (top) .. 8
const FACE = [
  '..........',
  '..kk..kk..',
  '.k......k.',
  '...k..k...',
  '.r......r.',
  '.kkkkkkkk.',
  '.kwWwWwWk.',
  '.kWwWwWwk.',
  '..kkkkkk..',
];
const FACE_COL = { k: JEET.ink, w: JEET.tooth, W: JEET.tooth2, r: JEET.cheek };

export function jeetParts(THREE) {
  const V = 0.1;
  const HC = [0, 12.3, 0], HR = [4.75, 4.35, 4.45];
  const front = (x, y) => {
    for (let z = 6; z >= -6; z--) if (inEll(x, y, z, HC[0], HC[1], HC[2], HR[0], HR[1], HR[2])) return z;
    return null;
  };
  const head = voxels(THREE, {
    min: [-6, 7, -5], max: [5, 17, 5], size: V, pivot: [0, 8, 0],
    fill: (x, y, z) => {
      // little ears
      if ((x === -6 || x === 5) && (y === 11 || y === 12) && (z === 0 || z === -1)) return JEET.skin;
      if (!inEll(x, y, z, HC[0], HC[1], HC[2], HR[0], HR[1], HR[2])) return null;
      const fz = front(x, y), row = 16 - y, colI = x + 5;
      if (fz !== null && z >= fz - 1 && row >= 0 && row < FACE.length && colI >= 0 && colI < 10) {
        const ch = FACE[row][colI];
        if (FACE_COL[ch] !== undefined) return FACE_COL[ch];
      }
      return JEET.skin;
    },
  });
  const body = voxels(THREE, {
    min: [-3, 3, -2], max: [2, 7, 1], size: V, pivot: [0, 3, 0],
    fill: (x, y, z) => {
      if ((x === -3 || x === 2) && (z === -2 || z === 1)) return y >= 6 ? null : JEET.suitDark;
      if (z === 1 && y === 7 && (x === -1 || x === 0)) return JEET.skin; // the neck of the jumpsuit
      if (z === 1 && x === 1 && y === 6) return JEET.patch; // the number tag
      if (z === -2 && (x === -1 || x === 0) && (y === 5 || y === 6)) return JEET.patch; // and on the back
      if (z === 1 && x === 0 && y < 7) return JEET.suitDark; // the zip
      return y === 3 ? JEET.suitDark : JEET.suit;
    },
  });
  const leg = (x0) => voxels(THREE, {
    min: [x0, 0, -1], max: [x0 + 1, 2, 1], size: V, pivot: [x0 + 1, 3, 0],
    fill: (x, y, z) => (y === 0 ? JEET.shoe : z === 1 ? null : y === 1 ? JEET.suitDark : JEET.suit),
  });
  const arm = (x0) => voxels(THREE, {
    min: [x0, 3, -1], max: [x0, 7, 0], size: V, pivot: [x0 + 0.5, 7.5, -0.5],
    fill: (x, y) => (y <= 3 ? JEET.skin : y === 4 ? JEET.suitDark : JEET.suit),
  });
  return {
    head, body, legL: leg(-3), legR: leg(1), armL: arm(-4), armR: arm(3),
    // where each part's pivot sits on Jeet, in metres (y up from the floor)
    at: { body: [0, 0.3, 0], legL: [-0.2, 0.3, 0], legR: [0.2, 0.3, 0] },
  };
}

// ------------------------------------------------ the penguin guard (0.1 m voxels, 1.4 m with the cap, facing +z)
export const PENGUIN = { back: 0x232a3d, belly: 0xf4f6fa, beak: 0xffa21f, eye: 0x101018, cap: 0x2c4aa0, brim: 0x1c3274, badge: 0xffd25a, stick: 0x7a4a24, cup: 0x3a3a46 };
export function penguinParts(THREE) {
  const V = 0.1;
  const C = [0, 6.5, 0], R = [3.9, 6.1, 3.5];
  const body = voxels(THREE, {
    min: [-4, 0, -4], max: [3, 14, 6], size: V, pivot: [0, 0, 0],
    fill: (x, y, z) => {
      // the cap: a crown, a peak out front, a badge
      if (y >= 11 && y <= 13) {
        const dx = x + 0.5, dz = z + 0.5, rr = dx * dx + dz * dz;
        if (y <= 12 && rr <= (y === 11 ? 12.5 : 11)) return z >= 2 && (x === -1 || x === 0) && y === 12 ? PENGUIN.badge : PENGUIN.cap;
        if (y === 13 && rr <= 6.5) return PENGUIN.cap;
        if (y === 11 && z >= 2 && z <= 4 && x >= -2 && x <= 1) return PENGUIN.brim;
      }
      // the beak
      if ((x === -1 || x === 0) && y === 8 && z >= 3 && z <= 5) return PENGUIN.beak;
      if ((x === -1 || x === 0) && y === 7 && z === 3) return PENGUIN.beak;
      if (y > 12 || !inEll(x, y, z, C[0], C[1], C[2], R[0], R[1], R[2])) return null;
      // stern little eyes (with brows) and the white belly
      if (z >= 2 && y === 9 && (x === -2 || x === 1)) return PENGUIN.eye;
      if (z >= 2 && y === 10 && (x === -3 || x === -2 || x === 1 || x === 2)) return x === -3 || x === 2 ? PENGUIN.back : PENGUIN.eye;
      if (z >= 1 && y <= 9 && x >= -2 && x <= 1) return y >= 9 ? PENGUIN.back : PENGUIN.belly;
      if (z >= 2 && y <= 8 && (x === -3 || x === 2) && y >= 2) return PENGUIN.belly;
      return PENGUIN.back;
    },
  });
  const feet = voxels(THREE, {
    min: [-3, 0, -1], max: [2, 0, 3], size: V, pivot: [0, 0, 0],
    fill: (x) => (x === -1 || x === 0 ? null : PENGUIN.beak),
  });
  const flipper = (x0) => voxels(THREE, {
    min: [x0, 3, -1], max: [x0, 8, 1], size: V, pivot: [x0 + 0.5, 8.5, 0],
    fill: (x, y, z) => (y < 5 && z !== 0 ? null : PENGUIN.back),
  });
  // the torch, held out front in the right flipper
  const torch = voxels(THREE, {
    min: [0, 0, 0], max: [0, 5, 0], size: V, pivot: [0.5, 0, 0.5],
    fill: (x, y) => (y >= 4 ? PENGUIN.cup : PENGUIN.stick),
  });
  return { body, feet, flipL: flipper(-5), flipR: flipper(4), torch };
}

// ------------------------------------------------ props
export function crateGeo(THREE) {
  const N = 11, V = 1.5 / N;
  return voxels(THREE, {
    min: [0, 0, 0], max: [N - 1, N - 1, N - 1], size: V, pivot: [N / 2, 0, N / 2], jitter: 0.08,
    fill: (x, y, z) => {
      const ex = x === 0 || x === N - 1, ey = y === 0 || y === N - 1, ez = z === 0 || z === N - 1;
      if ((ex ? 1 : 0) + (ey ? 1 : 0) + (ez ? 1 : 0) >= 2) return 0x6a4222; // the frame
      // a cross brace on every face
      if ((ex && (y === z || y === N - 1 - z)) || (ez && (y === x || y === N - 1 - x)) || (ey && (x === z || x === N - 1 - z))) return 0x7a4c26;
      return (ex ? z : ez ? x : x) % 3 === 0 ? 0xa8703a : 0xc08848;
    },
  });
}

// a key, flat, about 0.7 m long (white: the material gives it its colour)
const KEY_ROWS = [
  '.xxx.........',
  'x...x........',
  'x...xxxxxxxxx',
  'x...x....x.x.',
  '.xxx.....x.x.',
];
export function keyGeo(THREE) {
  return voxels(THREE, {
    min: [0, 0, 0], max: [12, 4, 1], size: 0.055, pivot: [6.5, 2.5, 1], jitter: 0,
    fill: (x, y) => (KEY_ROWS[4 - y][x] === 'x' ? 0xffffff : null),
  });
}

// a door: planks and iron bands, 1.9 m wide (along x), greyscale so each door is tinted by its key colour
export function doorGeo(THREE) {
  const V = 0.1;
  return voxels(THREE, {
    min: [0, 0, 0], max: [18, 19, 2], size: V, pivot: [9.5, 0, 1.5], jitter: 0.06,
    fill: (x, y, z) => {
      if (z === 0 || z === 2) {
        if ((x >= 8 && x <= 10) && (y >= 8 && y <= 11)) return z === 2 ? 0x1a1a22 : 0x888888; // the keyhole plate
        if (y === 3 || y === 15) return 0x4a4a55; // iron bands
      }
      return x % 4 === 0 ? 0xb8b8b8 : 0xffffff;
    },
  });
}

// gate bars, 1.9 m wide (along x), 1.9 m tall
export function gateGeo(THREE) {
  const V = 0.1;
  return voxels(THREE, {
    min: [0, 0, 0], max: [18, 18, 0], size: V, pivot: [9.5, 0, 0.5], jitter: 0.04,
    fill: (x, y) => (y === 1 || y === 17 || x % 4 === 1 ? 0x8a94a8 : null),
  });
}

export function leverParts(THREE) {
  const base = voxels(THREE, {
    min: [0, 0, 0], max: [5, 4, 3], size: 0.1, pivot: [3, 0, 2], jitter: 0.06,
    fill: (x, y) => (y === 4 ? ((x % 2 === 0) ? 0x222230 : 0xffffff) : 0x5a6274),
  });
  const handle = voxels(THREE, {
    min: [0, 0, 0], max: [1, 9, 1], size: 0.08, pivot: [1, 0, 1], jitter: 0,
    fill: (x, y) => (y >= 8 ? 0xffffff : 0x9aa3b8),
  });
  return { base, handle };
}

export function ventGeo(THREE) {
  const N = 14, V = 1.4 / N;
  return voxels(THREE, {
    min: [0, 0, 0], max: [N - 1, 0, N - 1], size: V, pivot: [N / 2, 0, N / 2], jitter: 0.03,
    fill: (x, y, z) => (x === 0 || z === 0 || x === N - 1 || z === N - 1 ? 0xb0b8c8 : z % 3 === 1 ? 0x404858 : null),
  });
}

export function searchlightParts(THREE) {
  const post = voxels(THREE, {
    min: [0, 0, 0], max: [3, 11, 3], size: 0.1, pivot: [2, 0, 2], jitter: 0.06,
    fill: (x, y) => (y < 2 ? 0x3a4050 : (x === 1 || x === 2) ? 0x5a6274 : null),
  });
  const head = voxels(THREE, {
    min: [0, 0, 0], max: [5, 4, 5], size: 0.1, pivot: [3, 2.5, 3], jitter: 0.04,
    fill: (x, y, z) => (z === 5 && x >= 1 && x <= 4 && y >= 1 && y <= 3 ? null : 0x6a7286),
  });
  return { post, head };
}

// ------------------------------------------------ canvases
const cnv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const roundRect = (g, x, y, w, h, r) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

/** a speech bubble with a big character in it ('!' or '?'), or 'Zzz' */
export function bubbleCanvas(text, color) {
  const c = cnv(128, 128), g = c.getContext('2d');
  if (text === 'Zzz') {
    g.font = '900 44px "Lilita One", Nunito, sans-serif';
    g.lineJoin = 'round';
    g.lineWidth = 10;
    g.strokeStyle = '#0b1022';
    g.fillStyle = '#cfe3ff';
    [['Z', 18, 104, 1], ['z', 54, 72, 0.8], ['z', 84, 44, 0.6]].forEach(([ch, x, y, s]) => {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.strokeText(ch, 0, 0);
      g.fillText(ch, 0, 0);
      g.restore();
    });
    return c;
  }
  g.fillStyle = '#0b1022';
  roundRect(g, 14, 8, 100, 92, 30);
  g.fill();
  g.beginPath();
  g.moveTo(50, 96); g.lineTo(64, 124); g.lineTo(78, 96);
  g.fill();
  g.fillStyle = '#ffffff';
  roundRect(g, 20, 14, 88, 80, 26);
  g.fill();
  g.beginPath();
  g.moveTo(54, 90); g.lineTo(64, 112); g.lineTo(74, 90);
  g.fill();
  g.font = '900 72px "Lilita One", Nunito, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 64, 58);
  return c;
}

/** the FREEDOM → sign over the exit */
export function signCanvas() {
  const c = cnv(512, 160), g = c.getContext('2d');
  g.fillStyle = '#0b1022';
  roundRect(g, 4, 18, 504, 124, 26);
  g.fill();
  const gr = g.createLinearGradient(0, 24, 0, 136);
  gr.addColorStop(0, '#9a6232');
  gr.addColorStop(1, '#6a3c18');
  g.fillStyle = gr;
  roundRect(g, 12, 26, 488, 108, 20);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 3;
  for (const y of [62, 98]) { g.beginPath(); g.moveTo(20, y); g.lineTo(492, y); g.stroke(); }
  g.font = '400 76px "Lilita One", Nunito, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 12;
  g.strokeStyle = '#0b1022';
  g.strokeText('FREEDOM →', 256, 84);
  g.fillStyle = '#7dffb0';
  g.fillText('FREEDOM →', 256, 84);
  return c;
}

/** Jeet's face for the HUD, drawn from the same pixel map as his voxel head */
export function drawJeetFace(g, x, y, s) {
  const skin = '#f4e6d6';
  const shape = [
    '...xxxxxx...',
    '..xxxxxxxx..',
    '.xxxxxxxxxx.',
    'xxxxxxxxxxxx',
    'xxxxxxxxxxxx',
    'xxxxxxxxxxxx',
    'xxxxxxxxxxxx',
    'xxxxxxxxxxxx',
    'xxxxxxxxxxxx',
    '.xxxxxxxxxx.',
    '..xxxxxxxx..',
    '...xxxxxx...',
  ];
  const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
  shape.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (ch !== 'x') return;
    g.fillStyle = skin;
    g.fillRect(x + rx * s, y + ry * s, s, s);
  }));
  FACE.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (!FACE_COL[ch]) return;
    g.fillStyle = hex(FACE_COL[ch]);
    g.fillRect(x + (rx + 1) * s, y + (ry + 2) * s, s, s);
  }));
}
