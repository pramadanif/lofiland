// Small helpers shared by the fun modules.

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
  g.font = '700 44px "Pixelify Sans", monospace';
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
