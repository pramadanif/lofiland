// Small habits that keep a frame cheap. three.js looks a material's program up again whenever two kinds of mesh share
// it (one plain, one instanced), and does so on every frame, for every switch between them. So each kind gets its own.
import * as THREE from 'three';

// the shadow pass: one depth material for everything, unless a mesh brings its own; instanced meshes bring one of two
const depth = [false, true].map(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
Object.defineProperty(THREE.InstancedMesh.prototype, 'customDepthMaterial', {
  configurable: true,
  get() { return this._depth || (this.material.alphaTest > 0 ? undefined : depth[this.instanceColor ? 1 : 0]); },
  set(v) { this._depth = v; },
});

const plainBuild = THREE.Material.prototype.onBeforeCompile;
export function tidy(scene) {
  const kinds = new Map(), size = new THREE.Vector3();
  scene.traverse((o) => {
    const m = o.material; if (!o.isMesh || !m || Array.isArray(m)) return;
    // a flat, see-through sheet seen from both sides needs one pass, not a back and a front
    if (m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getSize(size); if (Math.min(size.x, size.y, size.z) < 1e-4) m.forceSinglePass = true; }
    // the props' shared palette: a copy for the instanced ones
    if (m.name !== 'palette' || !o.isInstancedMesh || m.onBeforeCompile !== plainBuild) return;
    const k = `${m.uuid}${o.instanceColor ? 'c' : ''}`; if (!kinds.has(k)) kinds.set(k, m.clone()); o.material = kinds.get(k);
  });
}
