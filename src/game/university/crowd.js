// The students and professors of Lofi University. Three outfits (gown and
// mortarboard, jacket and backpack, lab coat; tools/lofi.mjs, buildStudent),
// each one instanced mesh near and one far, so a hundred yetis cost six draw
// calls: every one has its own fur, face, gown and hood colours and its own
// pose, set in the vertex shader. Only those the camera sees are drawn.
import { Color } from 'three';

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const _c = new Color();
const KINDS = ['grad', 'casual', 'lab'];
export const FURS = [0xffffff, 0xffb4d2, 0xc9b2ff, 0xffb066, 0x8fbcff, 0xf0d8b0, 0xb6ecff, 0x7fe0ae, 0xffe07a, 0xa9b0bc, 0xff8f8f, 0x8a6a52, 0x5b5f78, 0xb8e86a, 0xff7ac0, 0x6fd8d8];
export const FACES = [0x4a8fe0, 0xe07ab0, 0x8a6ae0, 0xc87a4a, 0x2f5fb8, 0xb08a5a, 0x4aa0c8, 0x2f9a78, 0xd08a2a, 0x5a6478, 0xb8485a, 0xe0b48a, 0x9aa0d0, 0x5a9a3a, 0x9a3a9a, 0x2a8a9a];

export function createCrowd(THREE, scene, gltfs, MAX = 72) {
  // limb and weight per vertex, as the park's rig has them (engine.js), with one more: 5 is the gown's skirt, which
  // sways with the legs instead of splitting, and folds with them in a chair
  const rig = (geo, S, kind) => {
    const p = geo.attributes.position, c = geo.attributes.color, out = new Float32Array(p.count * 3), tint = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / S, y = p.getY(i) / S, z = p.getZ(i) / S, ax = Math.abs(x), tag = c.getW(i);
      tint[i] = tag > 0.9 ? 0 : tag > 0.7 ? 1 : tag > 0.48 ? 2 : tag > 0.32 ? 3 : 4;
      const cloth = kind !== 'casual' && tag < 0.7 && y < 37, bag = kind === 'casual' && z < -14;
      const from = cloth ? (y > 30 ? 19 : 21.6) : y > 20 ? 15.5 : 20;
      let limb = 0, w = 0;
      if (!bag && y < 46 && ax > from) { limb = x < 0 ? 3 : 4; w = y < 20 ? 1 : smooth(from, from + 4.5, ax); }
      else if (y < 20 && !bag) { limb = cloth ? 5 : x < 0 ? 1 : 2; w = smooth(19, 12, y) * (cloth ? 1 : smooth(0.5, 3, ax)); }
      out.set([limb, w, Math.max(-1, Math.min(1, x / 9))], i * 3);
    }
    geo.setAttribute('aRig', new THREE.BufferAttribute(out, 3));
    geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));
  };
  const material = (S) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uS = { value: S };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 aRig; attribute float aTint; attribute vec4 aPose; attribute vec2 aSide;
        attribute vec3 aFur; attribute vec3 aSkin; attribute vec3 aCloth; attribute vec3 aAccent;
        uniform float uS;
        vec3 rx(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
        vec3 rz(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
        // aPose: legs, left arm, right arm, sit; aSide: each arm outwards
        vec3 posed(vec3 v, float at) {
          if (aRig.x < 0.5) return v;
          if (aRig.x > 2.5 && aRig.x < 4.5) {
            bool l = aRig.x < 3.5; vec3 pv = vec3((l ? -15.5 : 15.5) * uS, 41.0 * uS, 0.0) * at;
            v = rz(v - pv, (l ? -aSide.x : aSide.y) * aRig.y); return rx(v, (l ? aPose.y : aPose.z) * aRig.y) + pv;
          }
          float side = aRig.x > 4.5 ? -aRig.z * 0.55 : aRig.x < 1.5 ? 1.0 : -1.0;
          vec3 pv = vec3(0.0, 16.0 * uS, 0.0) * at;
          return rx(v - pv, (side * aPose.x - aPose.w) * aRig.y) + pv;
        }`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = posed(objectNormal, 0.0);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = posed(transformed, 1.0);')
        .replace('#include <color_vertex>', `#include <color_vertex>
          if (aTint < 0.5) vColor.rgb *= aFur; else if (aTint < 1.5) vColor.rgb = aSkin * dot(vColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 2.1; else if (aTint < 2.5) vColor.rgb *= aCloth; else if (aTint < 3.5) vColor.rgb *= aAccent;
          vColor.a = 1.0;`);
    };
    m.customProgramCacheKey = () => 'uni-crowd';
    return m;
  };
  const sets = {};
  for (const kind of KINDS) for (const far of [false, true]) {
    const gltf = gltfs[`${kind}${far ? '_far' : ''}`]; if (!gltf) continue; // (the park's gate loads only the outfits it needs)
    let src; const root = gltf.scene; root.updateMatrixWorld(true); root.traverse((o) => { if (o.isMesh) src = src ? src : o; });
    // (a model of more than 65k vertices arrives in two pieces)
    const parts = []; root.traverse((o) => { if (o.isMesh) parts.push(o); });
    const scale = src.matrixWorld.getMaxScaleOnAxis(), S = 0.025 / scale, mat = material(S);
    const shared = { aPose: new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aSide: new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2) };
    for (const k of ['aFur', 'aSkin', 'aCloth', 'aAccent']) shared[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    for (const a of Object.values(shared)) a.setUsage(THREE.DynamicDrawUsage);
    const meshes = parts.map((o) => {
      const geo = o.geometry; rig(geo, S, kind);
      for (const [k, a] of Object.entries(shared)) geo.setAttribute(k, a);
      const im = new THREE.InstancedMesh(geo, mat, MAX); im.frustumCulled = false; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.receiveShadow = true;
      scene.add(im); return im;
    });
    sets[`${kind}${far ? 1 : 0}`] = { meshes, shared, scale, n: 0 };
  }
  // a soft shadow under each, and a book in the paws of those who read
  const blob = document.createElement('canvas'); blob.width = blob.height = 64;
  { const g = blob.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(30,24,50,.55)'); gr.addColorStop(1, 'rgba(30,24,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false }), MAX * 2);
  const bookGeo = new THREE.BoxGeometry(0.62, 0.05, 0.42), books = new THREE.InstancedMesh(bookGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAX);
  const pages = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.06, 0.38), new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.9 }), MAX);
  for (const m of [shadows, books, pages]) { m.frustumCulled = false; m.renderOrder = 1; scene.add(m); }

  const people = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), Z = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const fr = new THREE.Frustum(), PV = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.6), col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const add = (o) => {
    const n = people.length, p = { kind: 'grad', x: 0, y: 0, z: 0, yaw: 0, act: 'idle', scale: 1, seed: n * 1.7, ...o };
    p.fur = o.fur ?? FURS[(n * 7 + 3) % FURS.length]; p.skin = o.skin ?? FACES[FURS.indexOf(p.fur) < 0 ? 0 : FURS.indexOf(p.fur)];
    p.cloth = o.cloth ?? (p.kind === 'grad' ? 0x23232c : p.kind === 'lab' ? 0xffffff : [0x3f86d8, 0xe0525a, 0x3f9a5c, 0xf0a03a, 0x8a5ac8, 0x2fb0a0, 0xf4f4f4, 0x3a4260][(n * 5) % 8]);
    p.accent = o.accent ?? [0xffd25a, 0xe0525a, 0x4da2ff, 0x3f9a5c, 0xf0803a][(n * 3) % 5];
    p.c = { aFur: col(p.fur), aSkin: col(p.skin), aCloth: col(p.cloth), aAccent: col(p.accent) };
    p.pose = [0, 0, 0, 0]; p.side = [0.12, 0.12]; people.push(p); return p;
  };
  // what each is doing: legs, left arm, right arm (negative is forwards and up), sit, and the lean and bob of the body
  const ACT = {
    idle: (p, t) => { p.side[0] = p.side[1] = 0.12 + Math.sin(t * 1.3 + p.seed) * 0.04; p.lean = 0; p.turn = Math.sin(t * 0.4 + p.seed) * 0.12; },
    chat: (p, t) => { const g = Math.max(0, Math.sin(t * 0.7 + p.seed)); p.pose[2] = -0.9 * g - 0.12 * Math.sin(t * 5 + p.seed) * g; p.pose[1] = -0.15; p.side[1] = 0.12 + 0.25 * g; p.side[0] = 0.12; p.turn = Math.sin(t * 0.5 + p.seed) * 0.15; p.bob = Math.abs(Math.sin(t * 2.4 + p.seed)) * 0.02; },
    read: (p) => { p.pose[1] = p.pose[2] = -1.12; p.side[0] = p.side[1] = -0.16; p.lean = 0.05; },
    type: (p, t) => { p.pose[3] = 1.45; p.pose[1] = -1.25 + Math.sin(t * 11 + p.seed) * 0.05; p.pose[2] = -1.25 + Math.cos(t * 13 + p.seed) * 0.05; p.side[0] = p.side[1] = -0.05; },
    study: (p, t) => { p.pose[3] = 1.45; p.pose[1] = -1.1; p.pose[2] = -1.15 + Math.sin(t * 6 + p.seed) * 0.04; p.side[1] = Math.sin(t * 3 + p.seed) * 0.06; p.lean = 0.06; },
    hand: (p, t) => { p.pose[3] = 1.45; const up = Math.sin(t * 0.45 + p.seed) > 0.55 ? 1 : 0; p.up = (p.up || 0) + (up - (p.up || 0)) * 0.1; p.pose[1] = -1.1; p.pose[2] = -1.1 - 1.5 * p.up; },
    mix: (p, t) => { p.pose[1] = -1.2; p.pose[2] = -1.2 + Math.sin(t * 5 + p.seed) * 0.16; p.side[1] = Math.cos(t * 5 + p.seed) * 0.1; p.side[0] = 0; p.lean = 0.07; },
    teach: (p, t) => { const g = 0.5 + 0.5 * Math.sin(t * 0.8 + p.seed); p.pose[2] = -1.0 - 0.7 * g + Math.sin(t * 3.1) * 0.08; p.side[1] = 0.35 + 0.25 * g; p.pose[1] = -0.35 * (1 - g); p.turn = Math.sin(t * 0.5) * 0.25; p.bob = Math.abs(Math.sin(t * 2)) * 0.02; },
    paint: (p, t) => { p.pose[2] = -1.45 + Math.sin(t * 2.2 + p.seed) * 0.22; p.side[1] = Math.sin(t * 1.3 + p.seed) * 0.22; p.pose[1] = -0.95; p.lean = 0.02; },
    piano: (p, t) => { p.pose[3] = 1.45; p.pose[1] = -1.2 + Math.max(0, Math.sin(t * 6)) * 0.13; p.pose[2] = -1.2 + Math.max(0, Math.sin(t * 6 + 2)) * 0.13; p.side[0] = Math.sin(t * 1.1) * 0.2; p.side[1] = Math.cos(t * 0.9) * 0.2; p.lean = 0.05 + Math.sin(t * 1.5) * 0.04; },
    dig: (p, t) => { p.lean = 0.5; p.pose[1] = -1.1; p.pose[2] = -1.0 + Math.sin(t * 6 + p.seed) * 0.12; p.side[1] = Math.sin(t * 6 + p.seed) * 0.22; },
    look: (p, t) => { p.pose[1] = p.pose[2] = -1.5; p.side[0] = p.side[1] = -0.2; p.lean = 0.12; p.turn = Math.sin(t * 0.3 + p.seed) * 0.05; },
    wave: (p, t) => { p.pose[2] = -0.2; p.side[1] = 1.6 + Math.sin(t * 7 + p.seed) * 0.22; p.side[0] = 0.15; p.bob = Math.abs(Math.sin(t * 3.5)) * 0.03; },
    clap: (p, t) => { const k = Math.sin(t * 9 + p.seed) * 0.12; p.pose[1] = p.pose[2] = -1.2; p.side[0] = p.side[1] = -0.18 + k; p.bob = Math.abs(Math.sin(t * 4.5 + p.seed)) * 0.04; },
    cheer: (p, t) => { p.pose[1] = p.pose[2] = -0.2; p.side[0] = p.side[1] = 1.5 + Math.sin(t * 8 + p.seed) * 0.2; p.bob = Math.abs(Math.sin(t * 5 + p.seed)) * 0.28; },
    sit: (p, t) => { p.pose[3] = 1.45; p.pose[1] = p.pose[2] = -0.75; p.turn = Math.sin(t * 0.6 + p.seed) * 0.1; },
    walk: (p) => { const s = Math.sin(p.phase || 0); p.pose[0] = s * 0.6; p.pose[1] = -s * 0.5; p.pose[2] = s * 0.5; p.side[0] = p.side[1] = 0.16; p.lean = 0.04; p.bob = Math.abs(s) * 0.05; },
  };
  const visible = [];
  return {
    people, add,
    // show(p): whether p's room is worth drawing at all
    update(t, dt, camera, show) {
      fr.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      visible.length = 0;
      for (const p of people) {
        if (p.path) { // round and round a closed walk
          p.s = (p.s + p.v * dt) % p.path.total; let s = p.s, k = 0; const { pts, len } = p.path;
          while (s > len[k]) { s -= len[k]; k++; }
          const a = pts[k], b = pts[(k + 1) % pts.length], u = s / len[k], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
          p.x = a[0] + (b[0] - a[0]) * u + Math.cos(yaw) * p.lane; p.z = a[1] + (b[1] - a[1]) * u - Math.sin(yaw) * p.lane;
          p.yaw += Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * Math.min(1, dt * 5); p.phase = (p.phase || p.seed) + p.v * dt * 3.1;
        }
        if (p.hidden || (show && !show(p))) continue;
        ball.center.set(p.x, p.y + 1, p.z);
        if (!fr.intersectsSphere(ball)) continue;
        p.d = camera.position.distanceToSquared(ball.center); visible.push(p);
      }
      visible.sort((a, b) => a.d - b.d);
      for (const s of Object.values(sets)) s.n = 0;
      let sh = 0, bk = 0;
      visible.forEach((p, order) => {
        const near = p.me || (p.d < 170 && order < 14), set = sets[`${p.kind}${near ? 0 : 1}`] || sets[`${p.kind}0`], i = set.n;
        if (i >= MAX) return;
        set.n++;
        if (!p.me) { p.bob = p.lean = p.turn = 0; p.pose[0] = p.pose[1] = p.pose[2] = p.pose[3] = 0; ACT[p.act](p, t); }
        E.set(p.lie ? -Math.PI / 2 : p.lean || 0, p.yaw + (p.lie ? 0 : p.turn || 0), 0); Q.setFromEuler(E);
        P.set(p.x, p.y + (p.bob || 0), p.z);
        M.compose(P, Q, Z.setScalar(set.scale * p.scale));
        for (const m of set.meshes) m.setMatrixAt(i, M);
        set.shared.aPose.setXYZW(i, ...p.pose); set.shared.aSide.setXY(i, ...p.side);
        for (const k of ['aFur', 'aSkin', 'aCloth', 'aAccent']) set.shared[k].setXYZ(i, ...p.c[k]);
        if (sh < MAX * 2) { M.makeScale(p.scale, 1, p.scale).setPosition(p.x, (p.floor ?? p.y) + 0.03, p.z); shadows.setMatrixAt(sh++, M); }
        if ((p.act === 'read' || p.book) && bk < MAX) {
          Z.set(0, 0.92, 0.72).applyQuaternion(Q); P.add(Z); E.set(0.55, p.yaw + (p.turn || 0), 0); Q.setFromEuler(E); M.compose(P, Q, one); books.setMatrixAt(bk, M); books.setColorAt(bk, _c.setHex(p.accent));
          Z.set(0, 0.02, 0).applyQuaternion(Q); M.compose(P.add(Z), Q, one); pages.setMatrixAt(bk++, M);
        }
      });
      for (const s of Object.values(sets)) { for (const m of s.meshes) { m.count = s.n; m.instanceMatrix.needsUpdate = true; m.visible = s.n > 0; } for (const a of Object.values(s.shared)) a.needsUpdate = true; }
      shadows.count = sh; shadows.instanceMatrix.needsUpdate = true;
      books.count = pages.count = bk; books.instanceMatrix.needsUpdate = pages.instanceMatrix.needsUpdate = true; if (books.instanceColor) books.instanceColor.needsUpdate = true;
      return visible.length;
    },
  };
}
/** a closed walk through points, for people[].path */
export const loop = (pts) => { const len = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }); return { pts, len, total: len.reduce((a, b) => a + b, 0) }; };
