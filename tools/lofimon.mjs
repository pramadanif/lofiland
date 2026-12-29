// Builds the Lofimon: node tools/lofimon.mjs [id ...]  (all of them without a name)
// -> public/models/lofimon/<id>.glbz (gzip) and src/game/lofimon/bodies.json (joints and sizes)
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { writeGLB } from './voxel.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'public/models/lofimon'), infoFile = path.join(root, 'src/game/lofimon/bodies.json');
const all = {}; for (const f of ['frost', 'tide', 'stone', 'storm', 'aurora']) if (fs.existsSync(path.join(root, `tools/lofimon/${f}.mjs`))) Object.assign(all, (await import(`./lofimon/${f}.mjs`)).default);
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(path.dirname(infoFile), { recursive: true });
const info = fs.existsSync(infoFile) ? JSON.parse(fs.readFileSync(infoFile)) : {};
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(all)) {
  const t = Date.now(), b = all[id]().build(), glb = writeGLB(b.meshes), z = gzipSync(glb, { level: 9 });
  fs.writeFileSync(path.join(out, `${id}.glbz`), z); info[id] = b.info;
  console.log(id.padEnd(12), `${b.meshes.reduce((s, m) => s + m.mesh.indices.length / 3, 0)} tris`, `${(z.length / 1024) | 0} KB`, `${b.info.hi.map((v, i) => (v - b.info.lo[i]).toFixed(1)).join('×')} m`, `${Date.now() - t} ms`);
}
fs.writeFileSync(infoFile, JSON.stringify(Object.fromEntries(Object.keys(all).filter((k) => info[k]).map((k) => [k, info[k]]))));
