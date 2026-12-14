// The Den glows together: the number of players who have lit the Well of
// Light on Sui (the shared Den object) unlocks changes everyone sees. A sign
// over the well counts down to the next one; the first brings an aurora
// over the ice mountain and each one after makes it brighter and wider.
import { labelSprite } from './util.js';

export const MILESTONES = [
  { at: 3, name: 'First Glow', what: 'an aurora rises over the ice mountain' },
  { at: 10, name: 'Bright Night', what: 'the aurora spreads across the sky' },
  { at: 25, name: 'Northern Lights', what: 'the aurora turns gold at the edges' },
  { at: 50, name: 'Lofiland Ablaze', what: 'the whole sky dances' },
  { at: 100, name: 'A Light for Every Well', what: 'Lofiland shines as bright as it gets' },
];
export const tierOf = (n) => MILESTONES.filter((m) => n >= m.at).length;

export function createMilestones(ctx, fun) {
  const { THREE, scene, world } = ctx;
  let lights = null, tier = 0, shown = 0;

  // the aurora: tall additive curtains of light, waving, high in the north
  const uniforms = { uTime: { value: 0 }, uLevel: { value: 0 }, uGold: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    // normal blending, not additive: the Den is a morning sky, and light added to it would barely show
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `
      uniform float uTime; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 0.05 + uTime * 0.35) * 6.0 + sin(p.x * 0.13 - uTime * 0.6) * 2.0;
        p.y += sin(p.x * 0.08 + uTime * 0.25) * 2.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime, uLevel, uGold; varying vec2 vUv;
      void main() {
        float rays = 0.55 + 0.45 * sin(vUv.x * 90.0 + sin(vUv.x * 7.0 + uTime) * 3.0);
        float fade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float edges = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
        vec3 low = mix(vec3(0.1, 0.85, 0.55), vec3(1.0, 0.72, 0.2), uGold);
        vec3 col = mix(low, vec3(0.5, 0.3, 0.95), smoothstep(0.35, 1.0, vUv.y));
        gl_FragColor = vec4(col, fade * edges * uLevel * (0.35 + 0.4 * rays));
      }`,
  });
  const aurora = new THREE.Group();
  for (const [x, z, w, ry] of [[-30, -95, 170, 0.12], [40, -110, 150, -0.2], [0, -130, 220, 0]]) {
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(w, 34, 96, 1), mat);
    curtain.position.set(x, 46, z);
    curtain.rotation.y = ry;
    aurora.add(curtain);
  }
  aurora.visible = false;
  aurora.renderOrder = -1;
  scene.add(aurora);

  // the sign over the well
  let sign = null, signOn = new URLSearchParams(location.search).has('play'); // shown once play starts
  const drawSign = () => {
    if (sign) scene.remove(sign);
    const next = MILESTONES[tier];
    const text = lights === null ? '✦ LOFILAND GLOWS TOGETHER' : next ? `✦ ${lights} ON SUI · ${next.at - lights} MORE: ${next.name.toUpperCase()}` : `✦ ${lights} LIGHTS ON SUI`;
    sign = labelSprite(THREE, text, { w: 8.5, color: '#bff5dc' });
    sign.position.set(world.well[0], 5.0, world.well[1]);
    sign.visible = signOn;
    scene.add(sign);
  };
  drawSign();

  const refresh = () => fun.onchain?.lights().then((n) => {
    const was = tier;
    lights = n;
    tier = tierOf(n);
    drawSign();
    if (tier > was && was >= 0 && shown) {
      const m = MILESTONES[tier - 1];
      ctx.toast(`${m.name.toUpperCase()}!`, `${m.at} players have lit the Well of Light on Sui, so ${m.what}. Thank you, everyone 💧`, 6);
      fun.fireworks.show([world.well[0], world.well[1] - 8], 6);
      fun.share?.remember(`${m.name}: ${m.at} lights on Sui`, `Lofiland reached ${m.name}: ${m.at} players lit the Well of Light on Sui`);
    }
    shown = 1;
  }).catch(() => {});
  refresh();
  setInterval(refresh, 30_000);

  return {
    get lights() { return lights; },
    get tier() { return tier; },
    showSign(on) { signOn = on; if (sign) sign.visible = on; },
    refresh,
    update(t) {
      const level = tier ? 0.45 + 0.14 * (tier - 1) : 0;
      uniforms.uLevel.value += (level - uniforms.uLevel.value) * 0.02;
      uniforms.uGold.value = tier >= 3 ? 0.5 : 0;
      uniforms.uTime.value = t;
      aurora.visible = uniforms.uLevel.value > 0.01;
      aurora.scale.x = 1 + Math.max(0, tier - 1) * 0.15;
      if (sign) sign.position.y = 5.0 + Math.sin(t * 1.4) * 0.06;
    },
  };
}
