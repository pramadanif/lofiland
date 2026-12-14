// Small helpers shared by the fun modules.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Bake the static meshes under root into one mesh per material: a building
// made of a hundred boxes then costs the renderer a few draw calls instead
// of a hundred, and none of its matrices are recomputed each frame. Things
// that move or animate are marked userData.dynamic and left alone (with
// everything under them); textures and uniforms keep working, since the
// materials themselves are shared, not copied.
export function bakeStatic(THREE, root, scene) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  const walk = (o) => {
    if (o.userData.dynamic) return;
    if (o.isMesh && !o.isInstancedMesh && o.geometry?.index && !Array.isArray(o.material) && o.visible) {
      const k = `${materialKey(o.material)}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(o);
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
  let baked = 0;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const names = Object.keys(list[0].geometry.attributes).filter((n) => list.every((m) => m.geometry.attributes[n]));
    const geos = list.map((m) => {
      const g = new THREE.BufferGeometry();
      for (const n of names) g.setAttribute(n, m.geometry.attributes[n].clone());
      g.setIndex(m.geometry.index.clone());
      g.applyMatrix4(m.matrixWorld);
      return g;
    });
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, list[0].material);
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = list[0].receiveShadow;
    mesh.renderOrder = list[0].renderOrder;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    for (const m of list) m.parent?.remove(m);
    baked += list.length;
  }
  freeze(root);
  return baked;
}

// materials that look the same (same kind, colours, texture and settings) bake together,
// even when each box was given its own copy
function materialKey(m) {
  if (m.isShaderMaterial) return m.uuid;
  return [m.type, m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.map?.uuid, m.transparent, m.opacity,
    m.side, m.flatShading, m.toneMapped, m.blending, m.vertexColors, m.alphaTest, m.depthWrite, m.fog].join('|');
}

// stop recomputing the matrices of things that never move (skipping anything marked dynamic)
export function freeze(root) {
  root.updateMatrixWorld(true);
  const walk = (o) => { if (o.userData.dynamic) return; o.matrixAutoUpdate = false; for (const c of o.children) walk(c); };
  walk(root);
}

// N copies of a loaded model (every mesh in it) as instanced meshes;
// set(i, matrix) places copy i, hide(i) tucks it away
export function instancedFrom(THREE, scene, src, count, { shadows = true } = {}) {
  const parts = [];
  src.updateMatrixWorld(true);
  src.traverse((o) => {
    if (!o.isMesh) return;
    const inst = new THREE.InstancedMesh(o.geometry, o.material, count);
    inst.castShadow = shadows;
    inst.frustumCulled = false;
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(inst);
    parts.push({ inst, local: o.matrixWorld.clone() });
  });
  const tmp = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const { inst } of parts) for (let i = 0; i < count; i++) inst.setMatrixAt(i, zero);
  return {
    set(i, m) { for (const { inst, local } of parts) inst.setMatrixAt(i, tmp.multiplyMatrices(m, local)); },
    hide(i) { for (const { inst } of parts) inst.setMatrixAt(i, zero); },
    flush() { for (const { inst } of parts) inst.instanceMatrix.needsUpdate = true; },
  };
}

// a floating pixel-font label (sprite), e.g. over a minigame's start spot
export function labelSprite(THREE, text, { color = '#ffd25a', bg = 'rgba(16,35,63,0.82)', w = 3.2 } = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(8, 8, 496, 80);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.strokeRect(8, 8, 496, 80);
  // long text shrinks to fit the board instead of running off its edges
  const fitFont = () => { let px = 44; do g.font = `700 ${px}px "Pixelify Sans", monospace`; while (g.measureText(text).width > 470 && --px > 18); };
  fitFont();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 256, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, toneMapped: false, depthWrite: false }));
  s.scale.set(w, (w * 96) / 512, 1);
  // the font may still be loading: redraw once it's in
  document.fonts?.ready.then(() => {
    g.clearRect(0, 0, 512, 96);
    g.fillStyle = bg;
    g.fillRect(8, 8, 496, 80);
    g.strokeRect(8, 8, 496, 80);
    fitFont();
    g.fillStyle = color;
    g.fillText(text, 256, 52);
    tex.needsUpdate = true;
  });
  return s;
}

// a glowing ring on the ground
export function groundRing(THREE, r, color = 0xffd25a, width = 0.18) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - width, r, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.position.y = 0.04;
  return m;
}
