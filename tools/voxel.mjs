// Minimal voxel toolkit: sparse grid, value noise, AO-aware face mesher, and a
// dependency-free GLB writer. Coordinates are integer voxel positions; colors
// are sRGB [r, g, b] in 0..255.

export class VoxelGrid {
  constructor() {
    this.cells = new Map();
  }
  // packed into one number (each axis in -4096..4095) so big grids stay small
  static key(x, y, z) {
    return ((x + 4096) * 8192 + (y + 4096)) * 8192 + (z + 4096);
  }
  set(x, y, z, color) {
    this.cells.set(VoxelGrid.key(x, y, z), color);
  }
  get(x, y, z) {
    return this.cells.get(VoxelGrid.key(x, y, z));
  }
  has(x, y, z) {
    return this.cells.has(VoxelGrid.key(x, y, z));
  }
  delete(x, y, z) {
    this.cells.delete(VoxelGrid.key(x, y, z));
  }
  *entries() {
    for (const [k, c] of this.cells) {
      const z = (k % 8192) - 4096, xy = Math.floor(k / 8192);
      yield [Math.floor(xy / 8192) - 4096, (xy % 8192) - 4096, z, c];
    }
  }
  get size() {
    return this.cells.size;
  }
}

// ---------------------------------------------------------------- noise

function hash3(x, y, z, seed) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144269504) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const smooth = (t) => t * t * (3 - 2 * t);

// Trilinear value noise in [-1, 1].
export function noise3(x, y, z, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
  const lerp = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, seed);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), xf);
  const x10 = lerp(c(0, 1, 0), c(1, 1, 0), xf);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), xf);
  const x11 = lerp(c(0, 1, 1), c(1, 1, 1), xf);
  return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf) * 2 - 1;
}

export function rand3(x, y, z, seed = 0) {
  return hash3(x, y, z, seed);
}

// ---------------------------------------------------------------- mesher

const FACES = [
  // normal, 4 corners (counter-clockwise seen from outside)
  { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
];

const AO_LEVELS = [0.5, 0.7, 0.87, 1.0];

const srgbToLinear = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

// Roughly uniform directions on the unit sphere (Fibonacci lattice).
const SPHERE_DIRS = Array.from({ length: 48 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 48;
  const r = Math.sqrt(1 - y * y);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});

// Dense occupancy over the bounding box of one or more grids.
function occupancy(grids) {
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const g of grids)
    for (const [x, y, z] of g.entries()) {
      min = [Math.min(min[0], x), Math.min(min[1], y), Math.min(min[2], z)];
      max = [Math.max(max[0], x), Math.max(max[1], y), Math.max(max[2], z)];
    }
  const dim = [max[0] - min[0] + 1, max[1] - min[1] + 1, max[2] - min[2] + 1];
  const cells = new Uint8Array(dim[0] * dim[1] * dim[2]);
  for (const g of grids)
    for (const [x, y, z] of g.entries())
      cells[(x - min[0]) + dim[0] * ((y - min[1]) + dim[1] * (z - min[2]))] = 1;
  return (x, y, z) => {
    x -= min[0]; y -= min[1]; z -= min[2];
    if (x < 0 || y < 0 || z < 0 || x >= dim[0] || y >= dim[1] || z >= dim[2]) return false;
    return cells[x + dim[0] * (y + dim[1] * z)] === 1;
  };
}

// Builds an indexed triangle mesh of all exposed faces with AO baked into
// vertex colors: per-vertex corner AO plus, when `cavity` > 0, a per-face
// hemisphere occlusion term (rays of `cavity` voxels) that darkens creases
// the way a path-traced render does.
//   occluders  another grid whose voxels hide faces and cast AO
//   skipFace   (x, y, z, normal) => true drops a face nobody will see
//   greedy     merge coplanar neighbours whose four vertex colours match
//   faceShade  per-direction brightness [+x, -x, +y, -y, +z, -z], baked in
//              like a voxel-art render (undersides darker, sides a little)
export function meshGrid(grid, {
  scale = 1, offset = [0, 0, 0], ao = true, cavity = 0, cavityStrength = 0.75,
  occluders = null, skipFace = null, greedy = false, faceShade = null,
} = {}) {
  const solid = occupancy(occluders ? [grid, occluders] : [grid]);
  const faces = []; // { f, x, y, z, rgb: [4][3] as 0..255 ints }

  for (const [x, y, z, col] of grid.entries()) {
    // an optional 4th colour component is a raw 0..255 tag written to the
    // vertex alpha (e.g. which body part a voxel belongs to), not a colour
    const lin = col.slice(0, 3).map(srgbToLinear);
    const tag = col[3] ?? 255;
    for (let fi = 0; fi < 6; fi++) {
      const f = FACES[fi];
      const [nx, ny, nz] = f.n;
      if (solid(x + nx, y + ny, z + nz)) continue;
      if (skipFace && skipFace(x, y, z, f.n)) continue;
      let open = 1;
      if (cavity > 0) {
        let hit = 0, total = 0;
        for (const d of SPHERE_DIRS) {
          const w = d[0] * nx + d[1] * ny + d[2] * nz;
          if (w <= 0.1) continue;
          total += w;
          for (let k = 1; k <= cavity; k++) {
            const sx = Math.round(x + nx * 0.5 + d[0] * k), sy = Math.round(y + ny * 0.5 + d[1] * k), sz = Math.round(z + nz * 0.5 + d[2] * k);
            if ((sx !== x || sy !== y || sz !== z) && solid(sx, sy, sz)) {
              hit += w * (1 - (k - 1) / (cavity + 1));
              break;
            }
          }
        }
        // quantised so flat areas end up identical and can merge
        open = 1 - cavityStrength * Math.round((hit / total) * 16) / 16;
      }
      const rgb = [];
      for (const corner of f.c) {
        let level = 3;
        if (ao) {
          // the two tangent axes of this face
          const t = [0, 1, 2].filter((i) => f.n[i] === 0);
          const d = [0, 0, 0];
          d[t[0]] = corner[t[0]] ? 1 : -1;
          const e = [0, 0, 0];
          e[t[1]] = corner[t[1]] ? 1 : -1;
          const bx = x + nx, by = y + ny, bz = z + nz;
          const s1 = solid(bx + d[0], by + d[1], bz + d[2]) ? 1 : 0;
          const s2 = solid(bx + e[0], by + e[1], bz + e[2]) ? 1 : 0;
          const cc = solid(bx + d[0] + e[0], by + d[1] + e[1], bz + d[2] + e[2]) ? 1 : 0;
          level = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
        }
        const a = AO_LEVELS[level] * open * (faceShade ? faceShade[fi] : 1);
        rgb.push([...lin.map((c) => Math.round(Math.min(1, c * a) * 255)), tag]);
      }
      faces.push({ fi, x, y, z, rgb });
    }
  }

  const positions = [], normals = [], colors = [], alphas = [], indices = [];
  let v = 0;
  // emit one quad spanning w x h voxels along the face's two tangent axes
  const emit = ({ fi, x, y, z, rgb }, w = 1, h = 1) => {
    const f = FACES[fi];
    const t = [0, 1, 2].filter((i) => f.n[i] === 0);
    for (let i = 0; i < 4; i++) {
      const c = [...f.c[i]];
      c[t[0]] *= w;
      c[t[1]] *= h;
      positions.push(x + c[0] + offset[0], y + c[1] + offset[1], z + c[2] + offset[2]);
      normals.push(...f.n);
      colors.push(...rgb[i].slice(0, 3).map((k) => k / 255));
      alphas.push(rgb[i][3]);
    }
    const lum = (k) => rgb[k][0] + rgb[k][1] + rgb[k][2];
    // flip the quad diagonal to avoid anisotropic AO artifacts
    if (lum(0) + lum(2) > lum(1) + lum(3)) indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
    else indices.push(v + 1, v + 2, v + 3, v + 1, v + 3, v);
    v += 4;
  };

  if (!greedy) {
    for (const face of faces) emit(face);
    return { positions, normals, colors, alphas, indices, scale };
  }

  // Greedy merge per (direction, slice): only faces whose four corners share
  // one colour are merged, so baked AO gradients are preserved.
  const slices = new Map();
  for (const face of faces) {
    const [a, b, c, d] = face.rgb.map((k) => k.join(','));
    if (a !== b || a !== c || a !== d) {
      emit(face);
      continue;
    }
    const f = FACES[face.fi];
    const axis = f.n.findIndex((k) => k !== 0);
    const p = [face.x, face.y, face.z];
    const key = `${face.fi}:${p[axis]}`;
    if (!slices.has(key)) slices.set(key, new Map());
    const t = [0, 1, 2].filter((i) => i !== axis);
    slices.get(key).set(`${p[t[0]]},${p[t[1]]}`, { face, u: p[t[0]], v: p[t[1]], sig: a });
  }
  for (const cells of slices.values()) {
    const sorted = [...cells.values()].sort((m, n) => m.v - n.v || m.u - n.u);
    const used = new Set();
    for (const cell of sorted) {
      const id = `${cell.u},${cell.v}`;
      if (used.has(id)) continue;
      const same = (u, vv) => {
        const o = cells.get(`${u},${vv}`);
        return o && o.sig === cell.sig && !used.has(`${u},${vv}`);
      };
      let w = 1;
      while (same(cell.u + w, cell.v)) w++;
      let h = 1;
      grow: for (;;) {
        for (let k = 0; k < w; k++) if (!same(cell.u + k, cell.v + h)) break grow;
        h++;
      }
      for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) used.add(`${cell.u + k},${cell.v + j}`);
      emit(cell.face, w, h);
    }
  }
  // positions stay in integer voxel units; `scale` goes on the glTF node
  return { positions, normals, colors, alphas, indices, scale };
}

// ---------------------------------------------------------------- GLB

// meshes: [{ name, mesh: {positions, normals, colors, indices, scale}, material: {...} }]
// material: { roughness, metallic, unlit, emissive: [r,g,b] }
// Geometry is written with KHR_mesh_quantization: int16 voxel-corner
// positions (scaled by the node), int8 normals, uint8 colours.
export function writeGLB(meshes) {
  const chunks = [];
  let byteLength = 0;
  const bufferViews = [], accessors = [], gltfMeshes = [], nodes = [], materials = [];

  const pushView = (typed, target, byteStride) => {
    const pad = (4 - (byteLength % 4)) % 4;
    if (pad) {
      chunks.push(new Uint8Array(pad));
      byteLength += pad;
    }
    const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
    chunks.push(bytes);
    bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: bytes.byteLength, target, ...(byteStride ? { byteStride } : {}) });
    byteLength += bytes.byteLength;
    return bufferViews.length - 1;
  };

  const minMax = (arr) => {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < arr.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], arr[i + k]);
        max[k] = Math.max(max[k], arr[i + k]);
      }
    return { min, max };
  };

  for (const { name, mesh, material = {} } of meshes) {
    if (!mesh.indices.length) continue;
    const mat = {
      name: `${name}_mat`,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: material.metallic ?? 0,
        roughnessFactor: material.roughness ?? 0.85,
      },
    };
    if (material.emissive) mat.emissiveFactor = material.emissive;
    if (material.unlit) mat.extensions = { KHR_materials_unlit: {} };
    materials.push(mat);

    // quads never share vertices, so cut at quad boundaries into chunks
    // small enough for uint16 indices
    const primitives = [];
    const total = mesh.positions.length / 3;
    const CHUNK = 65532;
    for (let first = 0; first < total; first += CHUNK) {
      const count = Math.min(CHUNK, total - first);
      // vertex attributes must be 4-byte aligned: int16x3 -> 8 bytes, int8x3 -> 4
      const pos = new Int16Array(count * 4);
      const nor = new Int8Array(count * 4);
      const col = new Uint8Array(count * 4);
      const chunkPos = [];
      for (let i = 0; i < count; i++) {
        const src = first + i;
        for (let k = 0; k < 3; k++) {
          pos[i * 4 + k] = mesh.positions[src * 3 + k];
          chunkPos.push(mesh.positions[src * 3 + k]);
          nor[i * 4 + k] = mesh.normals[src * 3 + k] * 127;
          col[i * 4 + k] = Math.round(Math.min(1, mesh.colors[src * 3 + k]) * 255);
        }
        col[i * 4 + 3] = mesh.alphas ? mesh.alphas[src] : 255;
      }
      // indices for this chunk: 6 per quad, 4 vertices per quad
      const firstQuad = first / 4, quads = count / 4;
      const idx = new Uint16Array(quads * 6);
      for (let q = 0; q < quads * 6; q++) idx[q] = mesh.indices[firstQuad * 6 + q] - first;

      const pv = pushView(pos, 34962, 8);
      accessors.push({ bufferView: pv, componentType: 5122, count, type: 'VEC3', ...minMax(chunkPos) });
      const pa = accessors.length - 1;
      const nv = pushView(nor, 34962, 4);
      accessors.push({ bufferView: nv, componentType: 5120, normalized: true, count, type: 'VEC3' });
      const na = accessors.length - 1;
      const cv = pushView(col, 34962);
      accessors.push({ bufferView: cv, componentType: 5121, normalized: true, count, type: 'VEC4' });
      const ca = accessors.length - 1;
      const iv = pushView(idx, 34963);
      accessors.push({ bufferView: iv, componentType: 5123, count: idx.length, type: 'SCALAR' });
      primitives.push({ attributes: { POSITION: pa, NORMAL: na, COLOR_0: ca }, indices: accessors.length - 1, material: materials.length - 1 });
    }

    gltfMeshes.push({ name, primitives });
    const sc = mesh.scale ?? 1;
    nodes.push({ name, mesh: gltfMeshes.length - 1, scale: [sc, sc, sc] });
  }

  const usesUnlit = materials.some((m) => m.extensions?.KHR_materials_unlit);
  const json = {
    asset: { version: '2.0', generator: 'lofiyeti voxel tools' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes: gltfMeshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength }],
    extensionsUsed: ['KHR_mesh_quantization', ...(usesUnlit ? ['KHR_materials_unlit'] : [])],
    extensionsRequired: ['KHR_mesh_quantization'],
  };

  const bin = new Uint8Array(Math.ceil(byteLength / 4) * 4);
  let o = 0;
  for (const c of chunks) {
    bin.set(c, o);
    o += c.byteLength;
  }
  let jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonPadded = new Uint8Array(Math.ceil(jsonBytes.length / 4) * 4).fill(0x20);
  jsonPadded.set(jsonBytes);

  const total = 12 + 8 + jsonPadded.length + 8 + bin.length;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); // 'glTF'
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, jsonPadded.length, true);
  dv.setUint32(16, 0x4e4f534a, true); // 'JSON'
  out.set(jsonPadded, 20);
  const binStart = 20 + jsonPadded.length;
  dv.setUint32(binStart, bin.length, true);
  dv.setUint32(binStart + 4, 0x004e4942, true); // 'BIN\0'
  out.set(bin, binStart + 8);
  return out;
}
