// The 3D game: Lofiland in three.js. startGame() builds the scene
// from public/models (world.json + GLBs made by tools/), then runs the loop.
// The loading screen, title screen and HUD are React components
// (src/components); this module drives them through their element ids.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createFun } from './fun/index.js';
import { playPrologue } from './prologue.js';
import { createCinematic } from './cinematic.js';
import { setupTouch } from './touch.js';
import { createDirector } from './director.js';
import { createJudge } from './judge.js';
import { dressFigure, lookOf } from './fun/look.js';
import DEPLOYMENT from '../sui/deployment.json';

export async function startGame() {
  // ---------------------------------------------------------------- setup
  // no MSAA on the canvas: every frame is drawn through the post chain, whose scene target
  // is multisampled instead (see "post" below)
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  // a phone or tablet starts light (1x pixels, 2x MSAA, a 1024 shadow map) and adapts from there; see "Adaptive resolution"
  const COARSE = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(COARSE ? 1 : Math.min(1.25, devicePixelRatio)); // with 4x MSAA in the post chain, 1.25 looks as clean as 1.75 did without it
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd6e8f7, 0.008);

  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.25, 400); // a near plane this far out keeps the depth precise across the valley (no z-fighting flicker)
  camera.position.set(0, 6.2, 19);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 3.6, -4);
  controls.enableDamping = true;
  controls.minDistance = 2.2;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.49;
  // the camera follows Lofi; screenshot tooling sets this false to frame shots
  let follow = true;
  controls.update();
  // ?cam=px,py,pz,tx,ty,tz holds a fixed shot (aerials for screenshots)
  const CAM = new URLSearchParams(location.search).get('cam')?.split(',').map(Number);
  if (CAM?.length === 6) {
    follow = false;
    controls.maxDistance = 200;
    camera.position.set(CAM[0], CAM[1], CAM[2]);
    controls.target.set(CAM[3], CAM[4], CAM[5]);
    controls.update();
  }

  // ---------------------------------------------------------------- sky
  // clear winter morning: deep blue overhead, warm pale glow at the horizon
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x3d86dc) }, mid: { value: new THREE.Color(0x8ec4f0) }, horizon: { value: new THREE.Color(0xfbe7d0) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, mid, horizon; varying vec3 vP;
        void main(){ float h = clamp(vP.y, -0.2, 1.); vec3 c = mix(horizon, mid, smoothstep(0., .22, h)); c = mix(c, top, smoothstep(.22, .85, h)); gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  scene.add(sky);

  // blocky voxel clouds drifting slowly overhead
  const clouds = new THREE.Group();
  {
    const cube = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xc8d8ec, fog: false });
    const blocks = [];
    for (let c = 0; c < 14; c++) {
      const a = (c / 14) * Math.PI * 2 + Math.random() * 0.3;
      const r = 55 + Math.random() * 45;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = 48 + Math.random() * 16;
      const n = 6 + Math.floor(Math.random() * 8);
      for (let i = 0; i < n; i++) {
        const s = 3 + Math.random() * 4;
        blocks.push([cx + (Math.random() - 0.5) * n * 2.2, cy + Math.random() * 2.5, cz + (Math.random() - 0.5) * 6, s * 1.6, s * 0.7, s]);
      }
    }
    const inst = new THREE.InstancedMesh(cube, mat, blocks.length);
    const m = new THREE.Matrix4();
    blocks.forEach(([x, y, z, sx, sy, sz], i) => inst.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz))));
    clouds.add(inst);
  }
  scene.add(clouds);

  // ---------------------------------------------------------------- himalayas
  // Two rings of 2D pixel-art peaks around the valley (Lofi was frozen in the
  // Himalayas). Each is a low-res canvas drawn once and shown with nearest
  // filtering on an open cylinder: one draw call per ring, no geometry to speak of.
  function pixelRange({ width, height, seed, palette, peak, base, snowline, pines = 0 }) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const g = c.getContext('2d');
    // periodic 1D value noise, so the ring closes without a seam
    const lattice = (n, k) => Array.from({ length: n }, (_, i) => {
      const v = Math.sin((i + 1) * 127.1 * (k + seed) + seed * 311.7) * 43758.5453;
      return v - Math.floor(v);
    });
    const octaves = [[7, 0.55], [19, 0.28], [53, 0.12], [131, 0.05]].map(([n, a], k) => ({ n, a, pts: lattice(n, k) }));
    const vn = ({ n, pts }, x) => {
      const t = (x / width) * n, i = Math.floor(t), f = t - i;
      const s = f * f * (3 - 2 * f);
      return pts[i % n] * (1 - s) + pts[(i + 1) % n] * s;
    };
    const ridge = (x, upto = 4) => {
      let v = 0;
      for (let k = 0; k < upto; k++) v += octaves[k].a * vn(octaves[k], x);
      return Math.pow(v, 1.7); // sharpen into peaks
    };
    const wrap = (x) => ((Math.round(x) % width) + width) % width;
    const top = (x) => Math.round(height - base - ridge(wrap(x)) * peak);
    const H = Array.from({ length: width }, (_, x) => top(x));
    // a pixel is lit when the ridge above it, followed diagonally up and to
    // the right, still climbs: this gives slanted faces like real ridgelines
    const slope = (x) => H[wrap(x + 1)] - H[wrap(x - 1)];
    const isLit = (x, depth) => {
      const xs = wrap(x + depth * 0.6);
      return slope(xs) + slope(xs + 1) + slope(xs - 1) > 0;
    };
    for (let x = 0; x < width; x++) {
      const y0 = H[x];
      const cap = 3 + Math.round(vn(octaves[2], x * 3) * 8); // snow cap depth in px
      for (let y = Math.max(0, y0); y < height; y++) {
        const depth = y - y0;
        const lit = isLit(x, depth);
        // snow on the cap, above the snowline, and in short diagonal couloirs
        const gully = depth < cap * 2.5 && vn(octaves[3], wrap(x + depth * 0.8) * 2) > 0.7;
        const snow = depth < cap || y < height - snowline || gully;
        let col = snow ? (lit ? palette.snowLit : palette.snowShade) : lit ? palette.rockLit : palette.rockShade;
        // atmospheric haze: the lowest rows fade towards the horizon in 3 steps
        const haze = (y - (height - base * 1.6)) / (base * 1.6);
        if (haze > 0.66) col = palette.haze2;
        else if (haze > 0.33) col = palette.haze1;
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
      // a one-pixel bright rim along the ridge line
      if (y0 >= 0) { g.fillStyle = isLit(x, 0) ? '#ffffff' : palette.snowLit; g.fillRect(x, y0, 1, 1); }
    }
    // little pixel pines dotted along the foothills
    for (let i = 0; i < pines; i++) {
      const x = Math.floor(lattice(pines, 9)[i] * width);
      const sz = 4 + Math.floor(lattice(pines, 10)[i] * 5);
      const yb = H[x] + 3 + Math.floor(lattice(pines, 11)[i] * 10);
      for (let k = 0; k < sz * 2; k++) {
        const half = Math.floor((k * sz) / (sz * 2) * 0.9);
        g.fillStyle = k % 3 === 0 ? palette.pineSnow : palette.pine;
        g.fillRect(x - half, yb - sz * 2 + k, half * 2 + 1, 1);
      }
      g.fillStyle = palette.pine;
      g.fillRect(x, yb, 1, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }
  // the rings stand round the middle of the valley (the cliff at z -22 to the
  // Arena District's end at 131.5), far enough out that the hills and every
  // plot sit inside the near one
  const RANGE_Z = 55;
  const RANGES = [
    // far: tall, hazy blue-lilac giants
    { radius: 190, height: 89, y: -6, width: 2048, seed: 3, peak: 150, base: 26, snowline: 95,
      palette: { snowLit: '#f2f5fc', snowShade: '#cdd6ec', rockLit: '#a9b4d2', rockShade: '#8e99bf', haze1: '#c9d5ea', haze2: '#dbe4f2' } },
    // near: lower, crisper, with more rock showing
    // near: lower, crisper, with more rock showing; its foot fades into the
    // snow plain so the valley runs straight into the mountains
    { radius: 120, height: 47, y: -3, width: 1536, seed: 11, peak: 62, base: 18, snowline: 52,
      palette: { snowLit: '#ffffff', snowShade: '#d3ddef', rockLit: '#8796b6', rockShade: '#66759a', haze1: '#cdd8ea', haze2: '#dfe6ef' } },
  ];
  for (const r of RANGES) {
    const tex = pixelRange({ ...r, height: Math.round((r.height / (2 * Math.PI * r.radius)) * r.width) });
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(r.radius, r.radius, r.height, 96, 1, true),
      // cut-out (alpha test) rather than blended, so the two rings depth-sort correctly
      new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.BackSide, fog: false }),
    );
    ring.position.set(0, r.y + r.height / 2, RANGE_Z);
    scene.add(ring);
  }

  // ---------------------------------------------------------------- lights
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0xf4f6fa, 1.3));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
  sun.position.set(6, 9, 8); // low morning sun, front-right of Lofi
  sun.castShadow = true;
  sun.shadow.mapSize.set(COARSE ? 1024 : 2048, COARSE ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const SUN_OFFSET = new THREE.Vector3(6, 9, 8).multiplyScalar(2.2);
  // the shadow box follows the camera, moved in whole shadow-map texels as the light sees
  // them: moved any other way its edges crawl and shimmer as you walk
  const SUN_F = SUN_OFFSET.clone().normalize().negate();
  const SUN_R = new THREE.Vector3().crossVectors(SUN_F, new THREE.Vector3(0, 1, 0)).normalize();
  const SUN_U = new THREE.Vector3().crossVectors(SUN_R, SUN_F).normalize();
  const _sunAt = new THREE.Vector3();
  const aimSun = (x, z) => {
    const cam = sun.shadow.camera, texel = (cam.right - cam.left) / sun.shadow.mapSize.x;
    _sunAt.set(x, 0, z);
    const a = Math.round(_sunAt.dot(SUN_R) / texel) * texel, b = Math.round(_sunAt.dot(SUN_U) / texel) * texel, c = _sunAt.dot(SUN_F);
    sun.target.position.copy(SUN_R).multiplyScalar(a).addScaledVector(SUN_U, b).addScaledVector(SUN_F, c);
    sun.position.copy(sun.target.position).add(SUN_OFFSET);
  };

  // ---------------------------------------------------------------- assets
  const manager = new THREE.LoadingManager();
  const STEPS = [['habitat', 'Raising the ice cliff…'], ['lofi', 'Waking Lofi up…'], ['npc', 'Calling the Flurry…'], ['props', 'Decorating Lofiland…'], ['kenney', 'Heating up the Devil\'s Drop coaster…'], ['audio', 'Tuning the lofi radio…']];
  manager.onProgress = (url, loaded, total) => {
    const label = STEPS.find(([k]) => url.includes(k));
    window.__loading?.progress(loaded / Math.max(total, 24), label && label[1]);
  };
  const gltfLoader = new GLTFLoader(manager);
  const loadGLB = (path) => gltfLoader.loadAsync(`/models/${path}`);
  const loadJSON = async (path) => JSON.parse(await new THREE.FileLoader(manager).loadAsync(`/models/${path}`));

  const [habitat, lofiGltf, lofiFarGltf, npcGltf, npcHatGltf, santaGltf, world] = await Promise.all(
    ['habitat.glb', 'lofi.glb', 'lofi_far.glb', 'npc.glb', 'npc_hat.glb', 'lofi_santa.glb'].map(loadGLB).concat(loadJSON('world.json')));
  const { anchors } = world;
  // the Arena District (src/game/arenas/district.js) counts as a land
  world.lands.push({ id: 'district', name: 'Arena District', center: [0, 101], r: 46, color: '#3b8fd6' }); // reaches the outer plots' corners

  // ---------------------------------------------------------------- ground
  // Flat snow with a pixel texture whose UVs are world coordinates, so the
  // pixel grid lines up everywhere; paths and the plaza are packed snow laid
  // just above it (the same approach as a tile map).
  const TEX_UNITS = 8; // one 64 px tile covers 8 m
  const pixelTexture = (base, speckles, seed) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = base;
    g.fillRect(0, 0, 64, 64);
    let r = seed;
    const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (const [color, share] of speckles) {
      g.fillStyle = color;
      for (let i = 0; i < 4096 * share; i++) g.fillRect(Math.floor(rand() * 64), Math.floor(rand() * 64), 1, 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const worldUV = (geo) => {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / TEX_UNITS, -p.getZ(i) / TEX_UNITS);
    return geo;
  };
  const snowMat = new THREE.MeshStandardMaterial({ map: pixelTexture('#f3f7fd', [['#e4ecf7', 0.18], ['#ffffff', 0.08], ['#d7e2f1', 0.03]], 7), roughness: 0.95 });
  // reaches past the far mountain ring all round, so no edge ever shows below it
  const ground = new THREE.Mesh(worldUV(new THREE.PlaneGeometry(440, 440).rotateX(-Math.PI / 2).translate(0, 0, 55)), snowMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // ---------------------------------------------------------------- paths & plaza
  // Every path and the round plaza are painted into ONE top-down pixel map
  // (10 px per metre), so they are a single shape: joints and junctions are
  // seamless, ends are rounded, and one curb outlines the whole network.
  // The map lies on the snow as a single cut-out quad.
  {
    const PX = 10;
    const X0 = -45, X1 = 45, Z0 = -36, Z1 = 132; // world area covered (metres), Arena District and the Water Express bay included
    const W = (X1 - X0) * PX, H = (Z1 - Z0) * PX;
    const toPx = (x, z) => [(x - X0) * PX, (z - Z0) * PX];
    // 1. the shape: thick round-capped lines plus the plaza disc
    const mask = document.createElement('canvas');
    mask.width = W;
    mask.height = H;
    const mg = mask.getContext('2d');
    mg.fillStyle = mg.strokeStyle = '#fff';
    mg.lineCap = mg.lineJoin = 'round';
    for (const { pts, w } of world.paths) {
      mg.lineWidth = w * 2 * PX;
      mg.beginPath();
      if (pts.every(([x, z]) => x === pts[0][0] && z === pts[0][1])) {
        // a round plaza (one point twice): browsers draw nothing for a zero-length stroke, so fill the disc
        mg.arc(...toPx(...pts[0]), w * PX, 0, Math.PI * 2);
        mg.fill();
        continue;
      }
      pts.forEach(([x, z], i) => mg[i ? 'lineTo' : 'moveTo'](...toPx(x, z)));
      mg.stroke();
    }
    const { center: [pcx, pcz], radius: PR_ } = world.plaza;
    mg.beginPath();
    mg.arc(...toPx(pcx, pcz), PR_ * PX, 0, Math.PI * 2);
    mg.fill();
    const m = mg.getImageData(0, 0, W, H).data;
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[(y * W + x) * 4 + 3] > 127;
    // 2. paint: curb on the outline, mosaic in the plaza, cobbles elsewhere
    const out = mg.createImageData(W, H), o = out.data;
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const CURB = hex('#8b9bb3'), CURB2 = hex('#a7b5c9'), MORTAR = hex('#a4b2c6');
    const STONES = ['#cbd5e3', '#bfcadb', '#d7dfea', '#b6c2d4'].map(hex);
    const RING = ['#d8e3f0', '#c4d3e6', '#e6edf6', '#a9c7e6', '#d8e3f0', '#c96a6a', '#e6edf6', '#c4d3e6'].map(hex);
    const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!inside(x, y)) continue;
        let edge = 0; // distance (px) to the outline, up to 2
        for (let r = 1; r <= 2 && !edge; r++)
          if (!inside(x - r, y) || !inside(x + r, y) || !inside(x, y - r) || !inside(x, y + r)) edge = r;
        let col;
        const wx = x / PX + X0, wz = y / PX + Z0;
        const pr = Math.hypot(wx - pcx, wz - pcz) / PR_;
        if (edge === 1) col = CURB;
        else if (edge === 2) col = CURB2;
        else if (pr < 1) {
          // plaza mosaic: a six-armed snowflake in the middle, rings outside
          const a = Math.atan2(wz - pcz, wx - pcx);
          const arm = Math.abs(Math.sin(a * 3)) < 0.1 + 0.04 / Math.max(pr, 0.05);
          const twig = pr > 0.16 && pr < 0.42 && Math.abs(Math.sin(a * 3 + (Math.PI / 6) * Math.sign(Math.sin(a * 6)))) < 0.2 && Math.abs(((pr * 10) % 1) - 0.5) < 0.18;
          const tx = Math.floor(x / 2), ty = Math.floor(y / 2); // 20 cm tiles
          if (pr < 0.48) col = arm || twig ? hex('#7fb3e2') : (tx + ty) % 2 ? hex('#e8eef7') : hex('#dfe7f2');
          else col = RING[Math.floor(pr * 16) % RING.length];
          if ((x % 2 === 1) && (y % 2 === 1)) col = col.map((c) => c - 14); // grout dots
        } else {
          // cobbles: 5 px (50 cm) stones in staggered rows, 1 px mortar
          const row = Math.floor(y / 5), cx = Math.floor((x + (row % 2) * 2.5) / 5);
          const mx = (x + (row % 2) * 3) % 5, my = y % 5;
          if (mx === 0 || my === 0) col = MORTAR;
          else {
            col = STONES[Math.floor(hash(cx, row) * STONES.length)];
            if (my === 1 && mx < 4) col = col.map((c) => Math.min(255, c + 18)); // lit top edge
            if (hash(x, y) > 0.97) col = [244, 248, 253]; // snow in the gaps
          }
        }
        const i = (y * W + x) * 4;
        o[i] = col[0]; o[i + 1] = col[1]; o[i + 2] = col[2]; o[i + 3] = 255;
      }
    mg.putImageData(out, 0, 0);
    const tex = new THREE.CanvasTexture(mask);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 8;
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0.012, (Z0 + Z1) / 2),
      new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.9 }));
    quad.receiveShadow = true;
    scene.add(quad);
  }

  const twinkle = { value: 0 };
  habitat.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    // the cliff's shadow would fall behind it, out of sight: skip that pass
    o.castShadow = o.name.startsWith('Tree');
    if (o.name.startsWith('FairyLights')) {
      o.castShadow = o.receiveShadow = false;
      // per-bulb twinkle: brightness keyed off the bulb's voxel position
      o.material.onBeforeCompile = (sh) => {
        sh.uniforms.uT = twinkle;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uT; varying float vTw;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            vec3 cell = floor(position / 2.0);
            float ph = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453) * 6.2831;
            vTw = 2.2 + 1.6 * sin(uT * (1.5 + fract(ph) * 2.0) + ph);`);
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vTw;')
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTw;');
      };
    }
  });
  scene.add(habitat.scene);

  // ---------------------------------------------------------------- rig
  // Lofi and friends are single voxel meshes; their arms and legs swing in
  // the vertex shader. aRig = (limb, weight) per vertex: limb 1/2 = left /
  // right leg, 3/4 = left / right arm; the weight ramps up from the hip or
  // shoulder so joints bend smoothly instead of tearing. Swing = (legs,
  // arms in opposition, both arms together), in radians.
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function addRig(geo, S) {
    if (geo.attributes.aRig) return geo;
    const p = geo.attributes.position, out = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / S, y = p.getY(i) / S, ax = Math.abs(x);
      let limb = 0, w = 0;
      if ((y < 20 && ax > 20) || (y >= 20 && y < 46 && ax > 15.5)) { limb = x < 0 ? 3 : 4; w = y < 20 ? 1 : smooth(15.5, 21, ax); }
      else if (y < 20) { limb = x < 0 ? 1 : 2; w = smooth(19, 12, y) * smooth(0.5, 3, ax); }
      out[i * 2] = limb;
      out[i * 2 + 1] = w;
    }
    geo.setAttribute('aRig', new THREE.BufferAttribute(out, 2));
    return geo;
  }
  const RIG_COMMON = `
    attribute vec2 aRig;
    #ifdef USE_INSTANCING
      attribute vec4 aSwing;
      #define RIG_SWING aSwing.xyz
      #define RIG_SIDE vec2(aSwing.w)
      #define RIG_SIT 0.0
    #else
      uniform vec3 uSwing;
      uniform vec2 uSide;
      uniform float uSit;
      #define RIG_SIT uSit
      #define RIG_SWING uSwing
      #define RIG_SIDE uSide
    #endif
    uniform float uRigRes;
    vec3 rigRot(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
    vec3 rigRotZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
    // arms also lift sideways at the shoulder: side = (left, right), radians
    // outward (pi/2 = arm straight out, ~2.6 = up over the head)
    float rigSide(out vec2 piv) {
      piv = vec2(0.0);
      if (aRig.x < 2.5) return 0.0;
      bool left = aRig.x < 3.5;
      piv = vec2((left ? -15.5 : 15.5) * uRigRes, 41.0 * uRigRes);
      return (left ? -RIG_SIDE.x : RIG_SIDE.y) * aRig.y;
    }
    float rigAngle(out float py) {
      vec3 sw = RIG_SWING;
      py = 0.0;
      if (aRig.x > 0.5 && aRig.x < 2.5) { py = 16.0 * uRigRes; return ((aRig.x < 1.5 ? sw.x : -sw.x) - RIG_SIT) * aRig.y; }
      if (aRig.x > 2.5) { py = 41.0 * uRigRes; return ((aRig.x < 3.5 ? -sw.y : sw.y) + sw.z) * aRig.y; }
      return 0.0;
    }`;
  const rigShader = (sh, uniforms) => {
    Object.assign(sh.uniforms, { uSide: { value: new THREE.Vector2() }, uSit: { value: 0 } }, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + RIG_COMMON)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ vec2 pv; float py; objectNormal = rigRot(rigRotZ(objectNormal, rigSide(pv)), rigAngle(py)); }')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 pv; float sa = rigSide(pv); transformed = rigRotZ(transformed - vec3(pv, 0.0), sa) + vec3(pv, 0.0);
          float py; float a = rigAngle(py); transformed = rigRot(transformed - vec3(0.0, py, 0.0), a) + vec3(0.0, py, 0.0); }`);
  };
  // patch a material (keeping any earlier patch) and make a matching shadow material
  const rigMaterial = (mat, uniforms, key) => {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { prev.call(mat, sh, r); rigShader(sh, uniforms); };
    mat.customProgramCacheKey = () => `rig-${key}`;
    return mat;
  };
  const rigDepth = (uniforms, key) => {
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    d.onBeforeCompile = (sh) => rigShader(sh, uniforms);
    d.customProgramCacheKey = () => `rig-depth-${key}`;
    return d;
  };
  const resOf = (mesh) => 0.025 / mesh.matrixWorld.getMaxScaleOnAxis(); // voxels per design unit

  // give another Lofi (a mesh of lofi.glb or lofi_far.glb, with a material of its own) the same arms and legs, driven by
  // its own swing and side uniforms: the other players in the park (src/game/fun/presence.js)
  const rigLofi = (mesh, swing, side, sit = { value: 0 }, key = 'other') => { // sit: both legs forward, radians
    mesh.updateWorldMatrix(true, false);
    const S = resOf(mesh);
    addRig(mesh.geometry, S);
    rigMaterial(mesh.material, { uSwing: swing, uSide: side, uRigRes: { value: S }, uSit: sit }, key);
  };

  const lofi = new THREE.Group();
  lofi.rotation.order = 'YXZ'; // lean and sway in Lofi's own frame
  const lofiSwing = { value: new THREE.Vector3() };
  const lofiSide = { value: new THREE.Vector2(0.1, 0.1) };
  const armGoal = { swing: new THREE.Vector3(), side: new THREE.Vector2(0.1, 0.1) };
  // full detail up close, the lighter mesh (~5x fewer triangles) beyond 9 m
  const lofiLod = new THREE.LOD();
  lofiLod.addLevel(lofiGltf.scene, 0);
  lofiLod.addLevel(lofiFarGltf.scene, 9);
  lofi.add(lofiLod);
  const patched = new Set();
  for (const g of [lofiGltf, lofiFarGltf]) {
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      o.receiveShadow = true;
      const S = resOf(o);
      addRig(o.geometry, S);
      if (!patched.has(o.material)) { patched.add(o.material); rigMaterial(o.material, { uSwing: lofiSwing, uSide: lofiSide, uRigRes: { value: S } }, `lofi${S}`); }
    });
  }
  // Lofi's shadow comes from the low-res friend mesh (10x fewer triangles):
  // it writes nothing to the screen, only to the shadow map
  {
    let src;
    npcGltf.scene.updateMatrixWorld(true);
    npcGltf.scene.traverse((o) => { if (o.isMesh) src = o; });
    const S = resOf(src);
    const u = { uSwing: lofiSwing, uSide: lofiSide, uRigRes: { value: S } };
    const proxy = new THREE.Mesh(addRig(src.geometry.clone(), S), rigMaterial(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), u, 'proxy'));
    proxy.customDepthMaterial = rigDepth(u, 'proxy');
    proxy.scale.setScalar(src.matrixWorld.getMaxScaleOnAxis());
    proxy.castShadow = true;
    lofiLod.add(proxy); // inside the LOD group so it breathes and hides with the body
  }
  // a body swap for a one-of-one with its own model: wearing the Zeues Yeti (#4796), Lofi takes the Big Top
  // guardian's body (tools/lofi.mjs, buildGuardian: Lofi's own shape, so the same rig swings its arms and legs)
  const lofiNear = lofiGltf.scene, bodies = new Map();
  let bodyOn = null;
  const setLofiModel = (name) => {
    if (name === bodyOn) return;
    bodyOn = name;
    for (const c of lofiNear.children) if (!c.userData.body) c.visible = !name;
    for (const [k, b] of bodies) b.visible = k === name;
    if (!name || bodies.has(name)) return;
    bodies.set(name, null);
    loadGLB(`lofi_${name}.glb`).then((g) => {
      const m = g.scene;
      m.userData.body = true;
      m.updateMatrixWorld(true);
      m.traverse((o) => {
        if (!o.isMesh) return;
        const S = resOf(o);
        addRig(o.geometry, S);
        o.material = rigMaterial(o.material.clone(), { uSwing: lofiSwing, uSide: lofiSide, uRigRes: { value: S } }, `body-${name}${S}`);
        o.receiveShadow = true;
      });
      // the guardian's eyes glow, as on the statue
      const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4c0).multiplyScalar(1.8), toneMapped: false });
      for (const sx of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.065, 0.02), eyeMat);
        eye.position.set(sx * 0.15, 1.418, 0.392);
        eye.rotation.z = sx * -0.12;
        m.add(eye);
      }
      bodies.set(name, m);
      m.visible = bodyOn === name;
      lofiNear.add(m);
    }).catch(() => bodies.delete(name));
  };
  lofi.position.set(world.lofi[0], 0, world.lofi[1]);
  scene.add(lofi);

  // ---------------------------------------------------------------- props
  // CC0 voxel props (ZaddyFi winter pack, Makovice Cold Biome; see CREDITS.md)
  // placed from world.json. Every model is one InstancedMesh per material, so
  // 200+ props cost about as many draw calls as there are distinct models.
  const loadProp = async (model) => {
    if (model.startsWith('kn:')) return (await loadGLB(`kenney/${model.slice(3)}.glb`)).scene;
    if (model.startsWith('tv:')) return (await loadGLB(`town/${model.slice(3)}.glb`)).scene;
    if (!model.startsWith('cb:')) return (await loadGLB(`props/${model}.glb`)).scene;
    const name = model.slice(3);
    const mtl = await new MTLLoader(manager).setPath('/models/props/').loadAsync(`${name}.mtl`);
    mtl.preload();
    for (const m of Object.values(mtl.materials)) if (m.map) m.map.magFilter = THREE.NearestFilter;
    return new OBJLoader(manager).setMaterials(mtl).setPath('/models/props/').loadAsync(`${name}.obj`);
  };
  // small or far-off props whose shadows nobody would notice
  const NO_SHADOW = new Set(['kn:queue-straight', 'kn:station', 'lights_string_multi', 'hot_cocoa_mug', 'hot_cocoa_whipped', 'gb_gumdrops', 'rink_ice_tile', 'gb_base_board', 'snow_pine_large', 'snow_pine_medium', 'snow_pine_small',
    'cb:Icycle', 'snow_bush', 'snow_rock_small', 'peppermint_candy', 'holly_sprig', 'candy_cane', 'candy_cane_mint', 'garland_lit', 'cookies_and_milk', 'candle_trio', 'xmas_tree_tabletop', 'snowball_pile']);
  // the Town & Village kit has no winter set, so every upward-facing voxel
  // face of its pieces gets a layer of snow in the shader
  const SNOWY = (m) => m.startsWith('tv:') && !/bonfire|stall/.test(m);
  const snowDust = (mat) => {
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0), smoothstep(0.5, 0.8, vUp) * 0.92);');
    };
    mat.customProgramCacheKey = () => 'snowdust';
  };
  const sources = {};
  const byModel = new Map();
  for (const p of world.props) {
    if (!byModel.has(p.model)) byModel.set(p.model, []);
    byModel.get(p.model).push(p);
  }
  const propMatrix = (p) => new THREE.Matrix4().compose(
    new THREE.Vector3(...p.pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(p.tilt || 0, p.rot, 0, 'YXZ')),
    new THREE.Vector3(p.scale, p.scale, p.scale));
  await Promise.all([...byModel].map(async ([model, list]) => {
    const src = await loadProp(model);
    sources[model] = src;
    src.updateMatrixWorld(true);
    // a model used all over the valley (the hill pines) is split into 45 m
    // cells, so each cell can be skipped when it's off screen or outside the
    // shadow's reach, instead of drawing every copy every frame
    const cells = new Map();
    for (const p of list) {
      const key = list.length > 24 ? `${Math.floor(p.pos[0] / 45)},${Math.floor(p.pos[2] / 45)}` : 'all';
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(p);
    }
    src.traverse((o) => {
      if (!o.isMesh) return;
      if (SNOWY(model)) snowDust(o.material);
      for (const cell of cells.values()) {
        const inst = new THREE.InstancedMesh(o.geometry, o.material, cell.length);
        cell.forEach((p, i) => inst.setMatrixAt(i, propMatrix(p).multiply(o.matrixWorld)));
        inst.castShadow = !NO_SHADOW.has(model);
        inst.receiveShadow = true;
        inst.computeBoundingSphere();
        inst.matrixAutoUpdate = false;
        scene.add(inst);
      }
    });
  }));

  // ---------------------------------------------------------------- the Flurry
  // Lofi's friends: two shared meshes (plain / Santa hat), one InstancedMesh
  // each. The vertex alpha tags fur, face and accessory voxels; per-instance
  // colours repaint them in the shader, so every friend looks different.
  const TAG_SHADER = `
    #ifdef USE_COLOR_ALPHA
      vec3 c = vColor.rgb;
      float tag = vColor.a;
      if (tag > 0.9) c *= vFur;
      else if (tag > 0.7) c = vFace * (dot(c, vec3(0.2126, 0.7152, 0.0722)) / 0.46);
      else if (tag > 0.45) c *= vAccent;
      diffuseColor.rgb *= c;
    #else
      #include <color_fragment>
    #endif`;
  const crowd = [];
  // world matrices of sleighs and coaster cars, written each frame by the
  // festival grounds and read by the friends riding them
  const rideState = { racers: [], cars: [], mine: -1 }; // mine: the car you're riding in (its friend steps off)
  const _rideM = new THREE.Matrix4(), _seatM = new THREE.Matrix4();
  for (const [key, gltf] of [['npc', npcGltf], ['npc_hat', npcHatGltf]]) {
    const list = world.npcs.filter((n) => n.mesh === key);
    let src;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (o.isMesh) src = o; });
    // positions are quantised int16 voxel units; the node's voxel -> metre
    // scale goes into each instance matrix instead
    const geo = src.geometry.clone();
    const unit = src.matrixWorld.getMaxScaleOnAxis();
    const S = resOf(src);
    addRig(geo, S);
    const swing = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4);
    swing.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aSwing', swing);
    // per-friend colours; written to whichever slot a friend gets each frame (see animateCrowd)
    const tint = () => new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFur', tint());
    geo.setAttribute('aFace', tint());
    geo.setAttribute('aAccent', tint());
    const mat = src.material.clone();
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aFur, aFace, aAccent; varying vec3 vFur, vFace, vAccent;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = aFur; vFace = aFace; vAccent = aAccent;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFur, vFace, vAccent;')
        .replace('#include <color_fragment>', TAG_SHADER);
    };
    rigMaterial(mat, { uRigRes: { value: S } }, key);
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.customDepthMaterial = rigDepth({ uRigRes: { value: S } }, key);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // they roam the whole valley: culled one by one in animateCrowd
    mesh.userData.used = 0;
    scene.add(mesh);
    list.forEach((n, i) => crowd.push({ ...n, mesh, unit, swing, index: i, seed: crowd.length,
      tint: ['fur', 'face', 'accent'].map((k) => new THREE.Color(n[k]).toArray()) }));
  }
  // walk routes are loops: precompute segment lengths
  for (const n of crowd) {
    if (n.act.type !== 'walk') continue;
    const pts = n.act.route;
    n.segs = pts.map((a, i) => {
      const b = pts[(i + 1) % pts.length];
      return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
    });
    n.total = n.segs.reduce((s, g) => s + g.len, 0);
  }
  // snowballs thrown by the kids in the Snowball Yard
  const throwers = crowd.filter((n) => n.act.type === 'throw');
  const balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), Math.max(1, throwers.length));
  balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  balls.castShadow = true;
  balls.frustumCulled = false;
  scene.add(balls);

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const _p = new THREE.Vector3(), _s = new THREE.Vector3();
  // legs / arms / raise: see the rig above
  // Only the friends the camera can see are drawn (and cast shadows): each
  // frame those are packed into the first slots of their mesh, so the other
  // 50-odd friends round the valley cost nothing
  const _frustum = new THREE.Frustum(), _pv = new THREE.Matrix4(), _sphere = new THREE.Sphere(new THREE.Vector3(), 1.4);
  const slotOf = (n, x, y, z) => {
    n.wx = x; n.wz = z; // for the chatter bubbles
    _sphere.center.set(x, y + 0.9, z);
    if (!_frustum.intersectsSphere(_sphere) || _sphere.center.distanceToSquared(camera.position) > 110 * 110) return -1;
    const i = n.mesh.userData.used++;
    const g = n.mesh.geometry.attributes;
    g.aFur.setXYZ(i, ...n.tint[0]);
    g.aFace.setXYZ(i, ...n.tint[1]);
    g.aAccent.setXYZ(i, ...n.tint[2]);
    return i;
  };
  const pose = (n, x, y, z, yaw, pitch = 0, roll = 0, breathe = 0, legs = 0, arms = 0, raise = 0, side = 0.1) => {
    const i = slotOf(n, x, y, z);
    if (i < 0) return;
    _e.set(pitch, yaw, roll);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    const k = n.scale * n.unit;
    _s.set(k * (1 + breathe * 0.6), k * (1 + breathe), k);
    n.mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    n.swing.setXYZW(i, legs, arms, raise, side);
  };
  // a walking stride: one full leg cycle every ~1.1 body-heights... of ground
  const STRIDE = 5.7;
  const crowdMeshes = [...new Set(crowd.map((n) => n.mesh))];
  function animateCrowd(t) {
    camera.updateMatrixWorld();
    _frustum.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const m of crowdMeshes) m.userData.used = 0;
    for (const n of crowd) {
      const a = n.act, k = n.seed;
      const breathe = Math.sin(t * 1.7 + k) * 0.01;
      if (a.type === 'walk') {
        const travelled = t * a.speed + k * 3.7;
        let d = travelled % n.total;
        let g = n.segs[0];
        for (g of n.segs) { if (d <= g.len) break; d -= g.len; }
        const f = g.len ? d / g.len : 0;
        const x = g.a[0] + (g.b[0] - g.a[0]) * f, z = g.a[1] + (g.b[1] - g.a[1]) * f;
        const ph = (travelled * STRIDE) / n.scale;
        const sw = Math.sin(ph);
        pose(n, x, Math.abs(sw) * 0.05 * n.scale, z, Math.atan2(g.b[0] - g.a[0], g.b[1] - g.a[1]), 0.05, sw * 0.035, breathe, sw * 0.55, sw * 0.5, 0.06);
      } else if (a.type === 'circle') {
        const th = t * a.speed + a.phase;
        const x = a.center[0] + Math.cos(th) * a.radius, z = a.center[1] + Math.sin(th) * a.radius;
        const sw = Math.sin((th * a.radius * STRIDE) / n.scale);
        pose(n, x, Math.abs(sw) * 0.07 * n.scale, z, Math.atan2(-Math.sin(th), Math.cos(th)), 0, sw * 0.08, breathe, sw * 0.5, 0, 0, 0.9 + Math.sin(t * 4 + a.phase) * 0.5);
      } else if (a.type === 'skate') {
        const th = t * a.speed / ((a.radius[0] + a.radius[1]) / 2) + a.phase;
        const x = a.center[0] + Math.cos(th) * a.radius[0], z = a.center[1] + Math.sin(th) * a.radius[1];
        const yaw = Math.atan2(-Math.sin(th) * a.radius[0], Math.cos(th) * a.radius[1]);
        const glide = Math.sin(t * 1.9 + k);
        pose(n, x, 0.2, z, yaw, 0.14, -0.18 + glide * 0.06, breathe, glide * 0.32, glide * 0.3, 0, 1.15 + glide * 0.2); // arms out for balance
      } else if (a.type === 'throw') {
        const yaw = Math.atan2(a.target[0] - a.pos[0], a.target[2] - a.pos[1]);
        const tt = (t + a.phase) % a.period;
        // wind up the throwing arm, release at tt = 0, follow through
        const wind = tt > a.period - 0.45 ? (tt - a.period + 0.45) / 0.45 : 0;
        const rel = tt < 0.3 ? tt / 0.3 : 1;
        const armAng = wind ? 1.3 * Math.sin(wind * Math.PI * 0.5) : tt < 0.3 ? 1.3 - 3.2 * rel : -1.9 + Math.min(1, (tt - 0.3) / 0.6) * 1.9;
        const pitch = wind ? 0.12 * wind : tt < 0.3 ? 0.12 - 0.3 * rel : -0.18 * Math.max(0, 1 - (tt - 0.3) / 0.6);
        pose(n, a.pos[0], 0, a.pos[1], yaw, pitch, 0, breathe, 0, armAng / 2, armAng / 2);
        const bi = throwers.indexOf(n);
        const fly = tt / 0.75;
        if (fly < 1) {
          const hx = a.pos[0], hy = 1.1 * n.scale * 1.9 * 0.55, hz = a.pos[1];
          _p.set(hx + (a.target[0] - hx) * fly, hy + (a.target[1] + 0.9 - hy) * fly + Math.sin(fly * Math.PI) * 1.1, hz + (a.target[2] - hz) * fly);
          balls.setMatrixAt(bi, _m.compose(_p, _q.identity(), _s.set(1, 1, 1)));
        } else balls.setMatrixAt(bi, _m.makeScale(0, 0, 0));
      } else if (a.type === 'parade') {
        // the marching band: only out while the Flurry Parade comes round
        const s = fun.shows.slot('npc', a.slot);
        if (!s) { n.wx = 1e9; continue; }
        const sw = Math.sin((s.d * STRIDE) / n.scale), beat = Math.sin(t * 7 + k);
        pose(n, s.x, Math.abs(sw) * 0.06 * n.scale, s.z, s.yaw, 0.04, sw * 0.05, breathe, sw * 0.55, beat * 0.55, 0.2, 0.25);
      } else if (a.type === 'racer' || a.type === 'coaster') {
        // ride along: the vehicle's matrix, then the seat offset and scale
        if (a.type === 'coaster' && a.car === rideState.mine) { n.wx = 1e9; continue; }
        const M = a.type === 'racer' ? rideState.racers[a.index] : rideState.cars[a.car];
        if (!M) continue;
        const sk = n.scale * n.unit;
        const lean = a.type === 'coaster' ? Math.sin(t * 6 + k) * 0.05 : Math.sin(t * 9 + k) * 0.04;
        _seatM.compose(_p.set(a.type === 'racer' ? 0 : a.seat * 0.15 * world.kit, a.type === 'racer' ? 0.42 : 0.2 * world.kit, a.type === 'racer' ? -0.35 : -0.1 * world.kit),
          _q.setFromEuler(_e.set(0, 0, lean)), _s.set(sk, sk, sk));
        _rideM.multiplyMatrices(M, _seatM);
        const i = slotOf(n, _rideM.elements[12], _rideM.elements[13], _rideM.elements[14]);
        if (i < 0) continue;
        n.mesh.setMatrixAt(i, _rideM);
        // racers hold the reins out front; coaster riders throw their arms up
        if (a.type === 'racer') n.swing.setXYZW(i, 0, Math.sin(t * 9 + k) * 0.12, -0.95, 0.15);
        else n.swing.setXYZW(i, 0, Math.sin(t * 8 + k) * 0.25, 0.45, 0.6 + Math.sin(t * 5 + k) * 0.12); // arms out front, wiggling
      } else {
        // idle: face what they're looking at, glance about, arms at rest;
        // the little ones hop and cheerers wave both arms in the air
        const yaw = Math.atan2(a.look[0] - a.pos[0], a.look[1] - a.pos[1]) + Math.sin(t * 0.4 + k) * 0.35;
        const beat = Math.sin(t * (a.cheer ? 3.4 : 2.6) + k);
        const hop = n.scale < 0.65 || a.cheer ? Math.max(0, beat) ** 10 * 0.18 : 0;
        // cheerers dance on the spot: stepping, arms pumping like a quick
        // walk (big arm raises tear the voxels at the shoulder), rocking along
        const step = a.cheer ? Math.sin(t * 6 + k) : 0;
        const side = a.cheer ? 0.3 : 0.12 + Math.sin(t * 1.2 + k) * 0.04;
        pose(n, a.pos[0], (a.y || 0) + hop, a.pos[1], yaw, 0, step * 0.08, breathe, step * 0.3, step * 0.6, a.cheer ? 0.15 : 0, side);
      }
    }
    for (const m of crowdMeshes) {
      m.count = m.userData.used;
      const g = m.geometry.attributes;
      m.instanceMatrix.needsUpdate = g.aSwing.needsUpdate = g.aFur.needsUpdate = g.aFace.needsUpdate = g.aAccent.needsUpdate = true;
    }
    balls.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- bunting
  // strings of little flags fluttering between lanterns, canes and the tree
  const FLAG_COLORS = ['#e0283a', '#f2b632', '#2aa860', '#3a7ae0', '#9a4ae0', '#ff8a2a', '#ffffff'].map((c) => new THREE.Color(c));
  const flags = [];
  const stringPts = [];
  for (const { from, to, sag } of world.bunting) {
    const [ax, ay, az] = from, [bx, by, bz] = to;
    const len = Math.hypot(bx - ax, by - ay, bz - az);
    const n = Math.max(3, Math.round(len / 0.32));
    const yaw = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
    const at = (f) => [ax + (bx - ax) * f, ay + (by - ay) * f - sag * 4 * f * (1 - f), az + (bz - az) * f];
    for (let i = 0; i <= 16; i++) stringPts.push(...at(i / 16), ...at((i + 1) / 16));
    stringPts.length -= 6;
    for (let i = 1; i < n; i++) flags.push({ pos: at(i / n), yaw, color: FLAG_COLORS[(flags.length * 3) % FLAG_COLORS.length] });
  }
  const flagGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.11, 0, 0, 0.11, 0, 0, 0, -0.26, 0], 3));
  flagGeo.computeVertexNormals();
  const flagMesh = new THREE.InstancedMesh(flagGeo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), flags.length);
  flagMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flags.forEach((f, i) => flagMesh.setColorAt(i, f.color));
  flagMesh.frustumCulled = false;
  scene.add(flagMesh);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(stringPts, 3)), new THREE.LineBasicMaterial({ color: 0x5a4a3a })));
  function animateFlags(t) {
    flags.forEach((f, i) => {
      _e.set(Math.sin(t * 3 + i * 0.7) * 0.25, f.yaw, 0);
      flagMesh.setMatrixAt(i, _m.compose(_p.set(...f.pos), _q.setFromEuler(_e), _s.set(1, 1, 1)));
    });
    flagMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- smoke
  // soft puffs from the gingerbread chimney and the cave mouth
  const puffTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const chimney = world.props.find((p) => p.model === 'gb_chimney');
  const SMOKE_SOURCES = [
    ...(chimney ? [[chimney.pos[0], chimney.pos[1] + 0.15 * chimney.scale, chimney.pos[2]]] : []),
    ...world.cabins.map((c) => c.chimney),
  ];
  const puffs = [];
  for (const src of SMOKE_SOURCES)
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xeef2f8, transparent: true, depthWrite: false }));
      puffs.push({ s, src, phase: i / 8 });
      scene.add(s);
    }
  function animateSmoke(t) {
    for (const { s, src, phase } of puffs) {
      const f = (t * 0.18 + phase) % 1;
      s.position.set(src[0] + Math.sin(f * 5 + phase * 9) * 0.25 + f * 0.6, src[1] + f * 3.2, src[2]);
      s.scale.setScalar(0.35 + f * 1.4);
      s.material.opacity = 0.55 * (1 - f) * Math.min(1, f * 6);
    }
  }

  // ---------------------------------------------------------------- signs
  // every sign board shares one texture atlas, so all of them are one mesh
  {
    const SLOT_W = 256, SLOT_H = 64, COLS = 4;
    const rows = Math.ceil(world.signs.length / COLS);
    const atlas = document.createElement('canvas');
    atlas.width = SLOT_W * COLS;
    atlas.height = SLOT_H * rows;
    const g = atlas.getContext('2d');
    world.signs.forEach((sg, i) => {
      const x = (i % COLS) * SLOT_W, y = Math.floor(i / COLS) * SLOT_H;
      g.fillStyle = '#7a4f2e';
      g.fillRect(x, y, SLOT_W, SLOT_H);
      g.fillStyle = '#8d5d37';
      for (let k = 0; k < 4; k++) g.fillRect(x, y + k * 16, SLOT_W, 7); // planks
      g.fillStyle = '#f6f2e8';
      g.fillRect(x, y, SLOT_W, 6); // snow along the top
      g.strokeStyle = '#4e2f1a';
      g.lineWidth = 4;
      g.strokeRect(x + 2, y + 2, SLOT_W - 4, SLOT_H - 4);
      // shrink long names to fit their slot so they never spill into the next
      let size = sg.w > 2.5 ? 30 : 28;
      do g.font = `bold ${size--}px "Trebuchet MS", system-ui, sans-serif`; while (g.measureText(sg.text).width > SLOT_W - 24 && size > 14);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#3a2412';
      g.fillText(sg.text, x + SLOT_W / 2 + 2, y + SLOT_H / 2 + 4);
      g.fillStyle = '#fff6dc';
      g.fillText(sg.text, x + SLOT_W / 2, y + SLOT_H / 2 + 2);
    });
    const tex = new THREE.CanvasTexture(atlas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const boards = [], posts = [];
    world.signs.forEach((sg, i) => {
      const w = sg.w, h = w / 4;
      const u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS;
      const v1 = 1 - Math.floor(i / COLS) / rows, v0 = v1 - 1 / rows;
      const board = new THREE.BoxGeometry(w, h, 0.08);
      // map the atlas slot onto the front (+z) and back (-z) faces
      const uv = board.attributes.uv;
      for (const face of [4, 5])
        for (let k = 0; k < 4; k++) {
          const idx = face * 4 + k;
          const fu = uv.getX(idx), fv = uv.getY(idx);
          uv.setXY(idx, u0 + fu / COLS, v0 + fv / rows); // readable from both sides
        }
      for (const face of [0, 1, 2, 3]) for (let k = 0; k < 4; k++) uv.setXY(face * 4 + k, u0 + 0.001, v1 - 0.001);
      board.rotateY(sg.rot).translate(sg.pos[0], sg.y, sg.pos[1]);
      boards.push(board);
      if (sg.post) posts.push(new THREE.BoxGeometry(0.12, sg.y, 0.12).translate(sg.pos[0], sg.y / 2, sg.pos[1]));
    });
    const signMesh = new THREE.Mesh(mergeGeometries(boards), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
    const postMesh = new THREE.Mesh(mergeGeometries(posts), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 }));
    for (const m of [signMesh, postMesh]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
  }

  // ---------------------------------------------------------------- billboard
  // The Den's notice board: a pixel LED screen in a snowy wooden frame on
  // candy-cane posts, ringed with twinkling bulbs. The screen is a 220x120
  // canvas shown with nearest filtering and redrawn ~10 times a second.
  const billboard = (() => {
    const { pos, w, h, y } = world.billboard;
    const SW = 220, SH = 120;
    const c = document.createElement('canvas');
    c.width = SW;
    c.height = SH;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;

    // crisp pixel text: draw on a scratch canvas, keep only solid pixels
    const scratch = document.createElement('canvas');
    scratch.width = SW;
    scratch.height = 24;
    const sg = scratch.getContext('2d');
    const text = (str, x, yy, size, color, align = 'center') => {
      sg.clearRect(0, 0, SW, 24);
      sg.font = `bold ${size}px "Courier New", monospace`;
      sg.textAlign = align;
      sg.textBaseline = 'top';
      sg.fillStyle = '#fff';
      sg.fillText(str, align === 'center' ? SW / 2 : 0, 2);
      const src = sg.getImageData(0, 0, SW, 24).data;
      g.fillStyle = color;
      const ox = align === 'center' ? x - SW / 2 : x;
      for (let py = 0; py < 24; py++)
        for (let px = 0; px < SW; px++)
          if (src[(py * SW + px) * 4 + 3] > 110) g.fillRect(ox + px, yy + py - 2, 1, 1);
    };
    // tiny pixel icons, one character per pixel ('.' = empty)
    const ICONS = {
      tree: ['....y....', '...ggg...', '..ggrgg..', '...ggg...', '..gbggg..', '.ggggrgg.', '..ggggg..', '.ggyggggg', 'ggggggbgg', '....t....', '....t....'],
      drop: ['....c....', '...ccc...', '..ccccc..', '..cwccc..', '.cwcccccc', '.cwcccccc', '.ccccccc.', '..ccccc..', '...ccc...'],
      snowball: ['..www..', '.wwwww.', 'wwwwwws', 'wwwwwws', 'wwwwwss', '.wwwss.', '..sss..'],
      gift: ['..y.y..', '...y...', 'rrryrrr', 'rrryrrr', 'yyyyyyy', 'rrryrrr', 'rrryrrr'],
      lofi: ['..wwwww..', '.wwwwwwww', 'wwbbbbbww', 'wbbbbbbbw', 'wbkbbbkbw', 'wbbbbbbbw', 'wbbbkkbbw', 'wwbbbbbww', '.wwwwwww.'],
      flake: ['..w..', 'w.w.w', '.www.', 'wwwww', '.www.', 'w.w.w', '..w..'],
    };
    const PAL = { y: '#ffd84a', g: '#3fbf6a', r: '#ff4a4a', b: '#76b6e2', t: '#8a5a32', c: '#5fd0ff', w: '#ffffff', s: '#b9cbe4', k: '#1b2333' };
    const icon = (name, x, yy, k = 2) => {
      ICONS[name].forEach((row, j) => [...row].forEach((ch, i) => {
        if (ch === '.') return;
        g.fillStyle = PAL[ch];
        g.fillRect(x + i * k, yy + j * k, k, k);
      }));
    };

    // the 12 Days of Flurry run Dec 13-24
    const now = new Date();
    const start = new Date(now.getFullYear(), 11, 13);
    const dayIndex = Math.floor((now - start) / 864e5); // 0..11 during the event

    const SLIDES = [
      { bg: ['#1d3f7a', '#2f6fc0'], draw: () => {
        icon('lofi', 14, 22, 3);
        text('WELCOME TO', 128, 16, 14, '#ffffff');
        text('LOFILAND', 128, 36, 22, '#ffd84a');
        text('welcome, Flurry!', 128, 64, 11, '#cfe6ff');
      } },
      { bg: ['#6a1d2a', '#b8323f'], draw: () => {
        text('12 DAYS OF FLURRY', SW / 2, 10, 14, '#ffffff');
        for (let i = 0; i < 12; i++) {
          const x = 16 + i * 16, done = dayIndex >= 0 && i <= dayIndex;
          g.fillStyle = done ? '#ffd84a' : 'rgba(255,255,255,0.25)';
          g.fillRect(x, 36, 12, 12);
          g.fillStyle = done ? '#6a1d2a' : '#ffffff';
          text(String(i + 1), x + 6, 38, 9, done ? '#6a1d2a' : '#ffffff');
        }
        const sub = dayIndex < 0 ? 'DEC 13 – DEC 24' : dayIndex < 12 ? `DAY ${dayIndex + 1} · DEC ${13 + dayIndex}` : 'THANK YOU, FLURRY!';
        text(sub, SW / 2, 58, 12, '#ffd84a');
      } },
      { bg: ['#3a1f6a', '#6a3ab0'], draw: () => {
        icon('gift', 16, 26, 4);
        text('CAVE RIDES', 132, 14, 14, '#ffffff');
        text('6 rides in the caves', 132, 36, 11, '#e8dcff');
        text('press G →', 132, 58, 11, '#ffd84a');
      } },
      { bg: ['#6a1d2a', '#c8283a'], draw: () => {
        icon('tree', 14, 14, 5);
        text('ARENA DISTRICT', 134, 14, 13, '#ffffff');
        text('arcade · claw · big top', 134, 36, 10, '#ffe0e4');
        text('past the stage →', 134, 58, 11, '#ffd84a');
      } },
      { bg: ['#0d4f7a', '#1c86c2'], draw: () => {
        icon('drop', 16, 18, 5);
        text('LIGHT A WELL', 136, 12, 15, '#ffffff');
        text('Lofi Foundation', 136, 34, 11, '#cfeeff');
        text('wells in Labuan Bajo', 136, 50, 11, '#ffd84a');
      } },
    ];
    // the ticker is rendered once into a long strip of crisp pixels, then slid
    const TICKER = '   *  WELCOME TO LOFILAND  *  RIDE THE SEVEN CAVE RIDES  -  LIGHT THE WELL OF LIGHT  *  BUILT ON SUI  *  SIGN IN WITH GOOGLE, NO GAS';
    const tickerStrip = (() => {
      const tc = document.createElement('canvas');
      const tg = tc.getContext('2d');
      tg.font = 'bold 12px "Courier New", monospace';
      const tw = Math.ceil(tg.measureText(TICKER).width);
      tc.width = tw;
      tc.height = 16;
      tg.font = 'bold 12px "Courier New", monospace';
      tg.textBaseline = 'top';
      tg.fillStyle = '#fff';
      tg.fillText(TICKER, 0, 2);
      const img = tg.getImageData(0, 0, tw, 16);
      for (let k = 0; k < img.data.length; k += 4) {
        const on = img.data[k + 3] > 110;
        img.data[k] = 255; img.data[k + 1] = 216; img.data[k + 2] = 74; img.data[k + 3] = on ? 255 : 0;
      }
      tg.putImageData(img, 0, 0);
      return tc;
    })();
    const flakes = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % SW, y: (i * 53) % 90, v: 6 + (i % 5) * 3 }));

    const draw = (t) => {
      const i = Math.floor(t / 5) % SLIDES.length, slide = SLIDES[i];
      // background: two-tone vertical gradient in 4 steps, like an LED panel
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k < 2 ? slide.bg[0] : slide.bg[1];
        g.fillRect(0, (k * 96) / 4, SW, 24);
      }
      // falling pixel snow behind the content
      g.fillStyle = 'rgba(255,255,255,0.55)';
      for (const f of flakes) g.fillRect(Math.floor(f.x), Math.floor((f.y + t * f.v) % 96), 1, 1);
      slide.draw();
      // slide dots
      for (let k = 0; k < SLIDES.length; k++) {
        g.fillStyle = k === i ? '#ffffff' : 'rgba(255,255,255,0.35)';
        g.fillRect(SW / 2 - SLIDES.length * 5 + k * 10, 84, 6, 3);
      }
      // ticker strip along the bottom
      g.fillStyle = '#10151f';
      g.fillRect(0, 96, SW, 24);
      g.fillStyle = '#ff4a4a';
      g.fillRect(0, 96, SW, 1);
      const off = Math.floor((t * 28) % tickerStrip.width);
      g.drawImage(tickerStrip, -off, 101);
      g.drawImage(tickerStrip, tickerStrip.width - off, 101);
      // LED scanlines
      g.fillStyle = 'rgba(0,0,0,0.12)';
      for (let yy = 1; yy < SH; yy += 2) g.fillRect(0, yy, SW, 1);
      tex.needsUpdate = true;
    };

    // ---- frame: wood, snow cap, candy-cane posts
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a4f2e, roughness: 0.85 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fe, roughness: 0.95 });
    const stripes = (() => {
      const cc = document.createElement('canvas');
      cc.width = 4; cc.height = 16;
      const x = cc.getContext('2d');
      for (let k = 0; k < 16; k += 4) { x.fillStyle = '#e0283a'; x.fillRect(0, k, 4, 2); x.fillStyle = '#ffffff'; x.fillRect(0, k + 2, 4, 2); }
      const tt = new THREE.CanvasTexture(cc);
      tt.colorSpace = THREE.SRGBColorSpace;
      tt.magFilter = THREE.NearestFilter;
      tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
      tt.repeat.set(1, 3);
      return new THREE.MeshStandardMaterial({ map: tt, roughness: 0.6 });
    })();
    const B = 0.18; // frame thickness
    const bar = (bw, bh, x, yy) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.26), wood); m.position.set(x, yy, 0); return m; };
    const cy = y + h / 2;
    group.add(bar(w + B * 2, B, 0, y + h + B / 2), bar(w + B * 2, B, 0, y - B / 2), bar(B, h, -w / 2 - B / 2, cy), bar(B, h, w / 2 + B / 2, cy));
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), wood);
    back.position.set(0, cy, -0.08);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + B * 2 + 0.16, 0.16, 0.4), snowMat);
    cap.position.set(0, y + h + B + 0.06, 0);
    // a few snow lumps drooping over the front edge
    for (const lx of [-1.7, -0.6, 0.9, 1.8]) {
      const lump = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.12), snowMat);
      lump.position.set(lx, y + h + B - 0.02, 0.18);
      group.add(lump);
    }
    const posts = [-w / 2 + 0.3, w / 2 - 0.3].map((lx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, y, 10), stripes);
      post.position.set(lx, y / 2, -0.05);
      return post;
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    screen.position.set(0, cy, 0.02);
    group.add(back, cap, screen, ...posts);
    group.traverse((o) => { if (o.isMesh && o !== screen) o.castShadow = o.receiveShadow = true; });

    // ---- twinkling bulbs all round the frame (one instanced mesh)
    const BULB_COLORS = ['#ff4a4a', '#ffd84a', '#3fdc7a', '#4aa8ff', '#ffffff'].map((cl) => new THREE.Color(cl));
    const bulbPos = [];
    for (let x = -w / 2 - B / 2; x <= w / 2 + B / 2 + 1e-3; x += 0.3) bulbPos.push([x, y + h + B / 2], [x, y - B / 2]);
    for (let yy = y + 0.15; yy < y + h; yy += 0.3) bulbPos.push([-w / 2 - B / 2, yy], [w / 2 + B / 2, yy]);
    const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbPos.length);
    bulbPos.forEach(([bx, by], k) => {
      bulbs.setMatrixAt(k, new THREE.Matrix4().makeTranslation(bx, by, 0.16));
      bulbs.setColorAt(k, BULB_COLORS[k % BULB_COLORS.length]);
    });
    group.add(bulbs);

    group.position.set(pos[0], 0, pos[1]);
    scene.add(group);
    let last = -1;
    return {
      update: (t) => {
        if (t - last > 0.1) { last = t; draw(t); }
        // chase the bulbs round the frame
        const lit = Math.floor(t * 4) % 3;
        bulbPos.forEach((_, k) => bulbs.setColorAt(k, (k + lit) % 3 === 0 ? BULB_COLORS[k % 5].clone().multiplyScalar(0.25) : BULB_COLORS[k % 5]));
        bulbs.instanceColor.needsUpdate = true;
      },
    };
  })();

  // ---------------------------------------------------------------- sleigh ride
  // a sleigh pulled by four fawns circling high above the valley
  const flyer = new THREE.Group();
  {
    const sleigh = sources.sleigh.clone();
    sleigh.scale.setScalar(1.6);
    flyer.add(sleigh);
    for (let k = 0; k < 4; k++) {
      const deer = sources.reindeer_fawn.clone();
      deer.scale.setScalar(1.5);
      deer.position.set(k % 2 ? 0.6 : -0.6, 0.3, 2.6 + Math.floor(k / 2) * 1.5);
      flyer.add(deer);
    }
    const reins = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.6, 1.2, 1.4, -0.6, 1.0, 4.2, 0.6, 1.2, 1.4, 0.6, 1.0, 4.2], 3));
    flyer.add(new THREE.LineSegments(reins, new THREE.LineBasicMaterial({ color: 0xd4a640 })));
    scene.add(flyer);
  }
  // sparkle trail behind the sleigh
  const TRAIL = 40;
  const trail = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false }), TRAIL);
  trail.frustumCulled = false;
  scene.add(trail);
  const trailPts = Array.from({ length: TRAIL }, () => new THREE.Vector3(0, -50, 0));
  let trailHead = 0, trailClock = 0;
  function animateFlyer(t) {
    const th = t * 0.09;
    const R = 24;
    flyer.position.set(Math.cos(th) * R, 17 + Math.sin(t * 0.8) * 0.6, Math.sin(th) * R - 4);
    flyer.rotation.set(0, -th, Math.sin(t * 0.8) * 0.06);
    if (t - trailClock > 0.08) {
      trailClock = t;
      trailPts[trailHead].set(flyer.position.x + Math.sin(th) * 1.2, flyer.position.y + 0.4, flyer.position.z - Math.cos(th) * 1.2);
      trailHead = (trailHead + 1) % TRAIL;
    }
    for (let i = 0; i < TRAIL; i++) {
      const age = (trailHead - i + TRAIL) % TRAIL;
      const k = 1 - age / TRAIL;
      trail.setMatrixAt(i, _m.compose(trailPts[i], _q.setFromEuler(_e.set(t * 3 + i, t * 2, 0)), _s.set(k, k, k)));
    }
    trail.instanceMatrix.needsUpdate = true;
  }

  // Kenney Coaster Kit parts for the ride itself (CC0, see CREDITS.md)
  const kit = Object.fromEntries(await Promise.all(['coaster-steel-track', 'support-small', 'coaster-train-front', 'coaster-train']
    .map(async (n) => [n, (await loadGLB(`kenney/${n}.glb`)).scene])));

  // ---------------------------------------------------------------- festival grounds
  // voxel fire for the Devil's Drop: little stacks of glowing cubes, deep blue at the root to near-white at the tip,
  // two shapes taking turns like a flipbook. (It replaced see-through cones, which sorted against each other as they
  // turned and read as flickering light-blue triangles.) tongues: [{ x, y, z, w: base half-width and h: height, in
  // cubes }]; returns update(t)
  const voxelFire = (() => {
    const geo = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const RAMP = [0x0a3cc8, 0x1a6cff, 0x4aa8ff, 0x9ae8ff, 0xe8fbff].map((c) => new THREE.Color(c).multiplyScalar(1.25));
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    return (parent, tongues, cube, rate = 5) => {
      const frames = [0, 1].map((f) => {
        const cells = [];
        tongues.forEach((tg, ti) => {
          const h = tg.h + (f ? (ti % 2 ? 1 : -1) : 0);
          for (let j = 0; j < h; j++) {
            const u = j / h, half = Math.round(tg.w * (1 - u) ** 1.15), sway = Math.round(Math.sin(u * 3 + ti * 1.3 + f * 2.2) * u * 1.4);
            for (let a = -half; a <= half; a++) for (let b = -half; b <= half; b++) {
              const d = a * a + b * b;
              if (d > half * half + half) continue;
              cells.push([tg.x + (a + sway) * cube, tg.y + (j + 0.5) * cube, tg.z + b * cube, RAMP[Math.max(0, Math.min(4, Math.floor(u * 4.2 + (d <= 1 ? 1 : 0) - (half > 1 && d >= half * half ? 0.7 : 0))))]]); // a paler core, a deeper edge
            }
          }
        });
        const im = new THREE.InstancedMesh(geo, mat, cells.length);
        cells.forEach(([x, y, z, c], i) => { im.setMatrixAt(i, m4.compose(v.set(x, y, z), q, sc.setScalar(cube))); im.setColorAt(i, c); });
        im.visible = f === 0;
        parent.add(im);
        return im;
      });
      return (t) => { const k = Math.floor(t * rate) % 2; frames[0].visible = !k; frames[1].visible = !!k; };
    };
  })();

  // Sleigh race round the stadium and the Devil's Drop coaster. Everything that
  // repeats is instanced: sleighs, reindeer, rails, ties, supports, cars.
  const festival = (() => {
    const { race, racers, grandstand: gs, scoreboard: sb, station: st } = world;
    const [cx, cz] = race.center;
    // stadium position at distance s along a lane d metres out (as in tools/layout.mjs)
    const stadium = (sd, d = 0) => {
      const r = race.radius + d, sl = 2 * race.half, arc = Math.PI * r, total = 2 * sl + 2 * arc;
      let q = ((sd % total) + total) % total;
      if (q < sl) return [cx - race.half + q, cz - r, 1, 0, total];
      q -= sl;
      if (q < arc) { const a = -Math.PI / 2 + q / r; return [cx + race.half + Math.cos(a) * r, cz + Math.sin(a) * r, -Math.sin(a), Math.cos(a), total]; }
      q -= arc;
      if (q < sl) return [cx + race.half - q, cz + r, -1, 0, total];
      q -= sl;
      const a = Math.PI / 2 + q / r;
      return [cx - race.half + Math.cos(a) * r, cz + Math.sin(a) * r, -Math.sin(a), Math.cos(a), total];
    };
    const group = new THREE.Group();
    scene.add(group);
    const solid = (color, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });

    // ---- track surface: a packed-snow ribbon with a dashed lane line
    {
      const N = 240, w = race.width / 2;
      const pos = [], uv = [], idx = [];
      const total = stadium(0)[4];
      for (let i = 0; i <= N; i++) {
        const sd = (i / N) * total;
        const [x, z, tx, tz] = stadium(sd);
        const nx = tz, nz = -tx; // outward normal for this winding
        for (const side of [-1, 1]) {
          pos.push(x - nx * w * side, 0.011, z - nz * w * side);
          uv.push(side < 0 ? 0 : 1, sd / 2);
        }
        if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const c = document.createElement('canvas');
      c.width = 16; c.height = 16;
      const g = c.getContext('2d');
      g.fillStyle = '#cfdbea'; g.fillRect(0, 0, 16, 16);
      g.fillStyle = '#bccbdf'; for (let k = 0; k < 16; k += 3) g.fillRect(3, k, 1, 2), g.fillRect(12, (k + 1) % 16, 1, 2); // runner grooves
      g.fillStyle = '#ffffff'; g.fillRect(7, 0, 2, 8); // dashed centre line
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      const track = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      track.receiveShadow = true;
      group.add(track);
      // start / finish: checkered strip across the north straight, and an arch
      const chk = document.createElement('canvas');
      chk.width = 8; chk.height = 2;
      const cg = chk.getContext('2d');
      for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) { cg.fillStyle = (k + j) % 2 ? '#111' : '#fff'; cg.fillRect(k, j, 1, 1); }
      const ct = new THREE.CanvasTexture(chk);
      ct.magFilter = THREE.NearestFilter;
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.7, race.width).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: ct }));
      line.position.set(cx, 0.015, cz - race.radius);
      group.add(line);
      const stripe = (h) => {
        const cc = document.createElement('canvas'); cc.width = 2; cc.height = 8;
        const x = cc.getContext('2d');
        for (let k = 0; k < 8; k += 2) { x.fillStyle = k % 4 ? '#ffffff' : '#e0283a'; x.fillRect(0, k, 2, 2); }
        const tt = new THREE.CanvasTexture(cc); tt.magFilter = THREE.NearestFilter; tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(1, h / 0.8);
        return new THREE.MeshStandardMaterial({ map: tt });
      };
      const archH = 3.2, zs = [cz - race.radius - race.width / 2 - 0.5, cz - race.radius + race.width / 2 + 0.5];
      for (const z of zs) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, archH, 0.25), stripe(archH)); post.position.set(cx, archH / 2, z); post.castShadow = true; group.add(post); }
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, zs[1] - zs[0] + 0.25), new THREE.MeshBasicMaterial({ map: (() => { const t2 = ct.clone(); t2.repeat.set(3, 1); t2.wrapS = THREE.RepeatWrapping; t2.needsUpdate = true; return t2; })() }));
      banner.position.set(cx, archH - 0.3, (zs[0] + zs[1]) / 2);
      group.add(banner);
    }

    // ---- grandstand: wooden tiers with a striped canopy
    {
      const parts = [];
      const W = gs.x1 - gs.x0;
      for (let k = 0; k < gs.tiers; k++) {
        const h = (k + 1) * gs.step[0], d = gs.step[1];
        parts.push(new THREE.BoxGeometry(W, h, d).translate((gs.x0 + gs.x1) / 2, h / 2, gs.z - d / 2 - k * d));
      }
      const tiers = new THREE.Mesh(mergeGeometries(parts), solid(0x8d5d37));
      tiers.castShadow = tiers.receiveShadow = true;
      group.add(tiers);
      const back = gs.z - gs.tiers * gs.step[1];
      for (const x of [gs.x0 + 0.2, (gs.x0 + gs.x1) / 2, gs.x1 - 0.2]) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 0.16), solid(0x5a3a22));
        pole.position.set(x, 1.8, back + 0.1);
        group.add(pole);
      }
      const cc = document.createElement('canvas'); cc.width = 16; cc.height = 1;
      const x2 = cc.getContext('2d');
      for (let k = 0; k < 16; k++) { x2.fillStyle = k % 2 ? '#ffffff' : '#e0283a'; x2.fillRect(k, 0, 1, 1); }
      const ctex = new THREE.CanvasTexture(cc); ctex.magFilter = THREE.NearestFilter; ctex.colorSpace = THREE.SRGBColorSpace;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.12, gs.tiers * gs.step[1] + 0.6), new THREE.MeshStandardMaterial({ map: ctex }));
      canopy.position.set((gs.x0 + gs.x1) / 2, 3.6, (gs.z + back) / 2 + 0.2);
      canopy.rotation.x = -0.12;
      canopy.castShadow = true;
      group.add(canopy);
    }

    // ---- racers: sleighs pulled by two reindeer each
    const instFrom = (src, count) => {
      const list = [];
      src.updateMatrixWorld(true);
      src.traverse((o) => {
        if (!o.isMesh) return;
        const m = new THREE.InstancedMesh(o.geometry, o.material, count);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.castShadow = true;
        m.frustumCulled = false;
        group.add(m);
        list.push({ m, local: o.matrixWorld.clone() });
      });
      return (i, M) => { for (const { m, local } of list) m.setMatrixAt(i, _rideM.multiplyMatrices(M, local)); };
      };
    const setSleigh = instFrom(sources.sleigh, racers.length);
    const setDeer = instFrom(sources.reindeer_fawn, racers.length * 2);
    const flush = () => group.traverse((o) => { if (o.isInstancedMesh) o.instanceMatrix.needsUpdate = true; });
    const LANES = racers.map((_, i) => (i - (racers.length - 1) / 2) * (race.width / racers.length));
    // each racer's distance is closed-form, so overtakes happen without any state
    const dist = (i, t) => {
      const p = i * 1.7 + 0.4;
      return 5.6 * t + 4.5 * Math.sin(0.23 * t + p) + 2.6 * Math.sin(0.61 * t + p * 2.3) + i * 0.8;
    };
    const standings = [];
    const tmpM = new THREE.Matrix4(), off = new THREE.Matrix4();

    // ---- scoreboard: tiny LED panel with live standings
    const board = (() => {
      const c = document.createElement('canvas');
      c.width = 104; c.height = 56;
      const g = c.getContext('2d');
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      // built facing +z at the origin, then turned to sb.rot and moved to sb.pos
      const stand = new THREE.Group();
      stand.position.set(sb.pos[0], 0, sb.pos[1]);
      stand.rotation.y = sb.rot ?? 0;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sb.w, sb.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      mesh.position.set(0, sb.y + sb.h / 2, 0.08);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(sb.w + 0.2, sb.h + 0.2, 0.12), solid(0x7a4f2e));
      frame.position.set(0, sb.y + sb.h / 2, 0);
      const legs = [-sb.w / 3, sb.w / 3].map((dx) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, sb.y, 0.12), solid(0x5a3a22)); l.position.set(dx, sb.y / 2, 0); return l; });
      stand.add(mesh, frame, ...legs);
      group.add(stand);
      return (lap, order) => {
        g.fillStyle = '#10151f'; g.fillRect(0, 0, 104, 56);
        g.fillStyle = '#e0283a'; g.fillRect(0, 0, 104, 11);
        g.font = 'bold 8px monospace'; g.textBaseline = 'top';
        g.fillStyle = '#ffffff'; g.fillText(`SLEIGH RACE  LAP ${lap}`, 3, 2);
        order.forEach((r, k) => {
          g.fillStyle = r.accent; g.fillRect(3, 15 + k * 10, 6, 6);
          g.fillStyle = k === 0 ? '#ffd84a' : '#ffffff';
          g.fillText(`${k + 1}. ${r.name}`, 13, 14 + k * 10);
        });
        tex.needsUpdate = true;
      };
    })();
    let boardClock = -1;

    // ---- Devil's Drop coaster: after the Hanya-masked Mystic Yeti (#4695): an oni-red track on
    // charcoal supports lit by blue flames, blue-flame and red lights, a DEVIL'S DROP banner with
    // cream horns and blue fire over the crest, and a train led by a red oni face with fangs
    const curve = new THREE.CatmullRomCurve3(world.coaster.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
    const L = curve.getLength();
    const N = Math.round(L / 0.5);
    const frames = Array.from({ length: N }, (_, i) => {
      const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u);
      const side = new THREE.Vector3(tg.z, 0, -tg.x).normalize();
      return { p, tg, side };
    });
    const UP = new THREE.Vector3(0, 1, 0);
    const orient = (p, tg) => tmpM.lookAt(_p.copy(p).add(tg), p, UP).setPosition(p);
    const flames = []; // the blue flames on the banner masts: they sway, smoothly
    // track: the kit's one-tile track piece repeated along the curve, the
    // kit's support columns underneath, and a kit train of four cars
    const K = world.kit;
    // tint: { color, emissive } repaints this ride's copy of the kit material (the kit's materials are shared)
    const instKit = (src, count, shadows = true, tint = null) => {
      const list = [];
      src.updateMatrixWorld(true);
      src.traverse((o) => {
        if (!o.isMesh) return;
        let mat = o.material;
        if (tint) { mat = mat.clone(); mat.color?.set(tint.color); if (tint.emissive && mat.emissive) { mat.emissive.set(tint.emissive); mat.emissiveIntensity = 1; } }
        const m = new THREE.InstancedMesh(o.geometry, mat, count);
        m.castShadow = shadows;
        m.receiveShadow = true;
        group.add(m);
        list.push({ m, local: o.matrixWorld.clone() });
      });
      return { set: (i, M) => { for (const { m, local } of list) m.setMatrixAt(i, _rideM.multiplyMatrices(M, local)); }, meshes: list.map((x) => x.m) };
    };
    {
      const STEP = 0.95 * K; // slight overlap hides seams on the curves
      const nTiles = Math.round(L / STEP);
      const track = instKit(kit['coaster-steel-track'], nTiles, true, { color: 0xd8283a, emissive: 0x1a0006 });
      const kS = new THREE.Matrix4().makeScale(K, K, K);
      for (let i = 0; i < nTiles; i++) {
        const uu = i / nTiles, p = curve.getPointAt(uu), tg = curve.getTangentAt(uu);
        track.set(i, orient(p, tg).clone().multiply(kS));
      }
      const supAt = [];
      for (let d = 0; d < L; d += 4.2) {
        const p = curve.getPointAt(d / L);
        if (p.y > 0.9) supAt.push(p);
      }
      const sups = instKit(kit['support-small'], supAt.length, true, { color: 0x26262e, emissive: 0x001c44 }); // charcoal, lit blue by the flames
      supAt.forEach((p, i) => sups.set(i, off.compose(_p.set(p.x, 0, p.z), _q.identity(), _s.set(K, p.y, K))));
      for (const m of [...track.meshes, ...sups.meshes]) m.computeBoundingSphere();
      // blue-flame and oni-red lights down both sides of the whole track, steady (no twinkle)
      const COLORS = ['#3aa8ff', '#ff2a4a', '#8ae4ff', '#ff2a4a'].map((c) => new THREE.Color(c));
      const nB = Math.round(L / 1.1);
      const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ toneMapped: false }), nB * 2);
      for (let i = 0; i < nB; i++) {
        const uu = i / nB, p = curve.getPointAt(uu), tg = curve.getTangentAt(uu);
        const sd = _p.set(tg.z, 0, -tg.x).normalize();
        for (const k of [0, 1]) {
          bulbs.setMatrixAt(i * 2 + k, tmpM.makeTranslation(p.x + sd.x * (k ? 0.62 : -0.62), p.y + 0.08, p.z + sd.z * (k ? 0.62 : -0.62)));
          bulbs.setColorAt(i * 2 + k, COLORS[(i + k * 2) % COLORS.length]);
        }
      }
      bulbs.computeBoundingSphere();
      group.add(bulbs);
      // over the crest, right before the big drop: the DEVIL'S DROP banner on two charcoal masts ringed with blue fire, oni horns on top and a blue flame on each mast
      {
        let best = 0;
        for (let i = 0; i < N; i++) if (frames[i].p.y > frames[best].p.y) best = i;
        const { p, tg } = frames[best];
        const sd = new THREE.Vector3(tg.z, 0, -tg.x).normalize(), H = p.y + 3.4;
        const cane = new THREE.MeshStandardMaterial({ color: 0x26262e, roughness: 0.8 }); // charcoal
        const red = new THREE.MeshStandardMaterial({ color: 0x3aa8ff, emissive: 0x1a6cff, emissiveIntensity: 0.9, roughness: 0.5 }); // blue fire
        for (const k of [-1, 1]) {
          const x = p.x + sd.x * 2.4 * k, z = p.z + sd.z * 2.4 * k;
          for (let y = 0; y < H; y += 1) {
            const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, Math.min(1, H - y), 10), (y % 2) ? red : cane);
            m.position.set(x, y + Math.min(1, H - y) / 2, z);
            m.castShadow = true;
            group.add(m);
          }
        }
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 256;
        const g = c.getContext('2d');
        const paint = () => {
          const sky = g.createLinearGradient(0, 0, 0, 256);
          sky.addColorStop(0, '#1a0a14'); sky.addColorStop(1, '#0a0410');
          g.fillStyle = sky; g.fillRect(0, 0, 1024, 256);
          // blue flames licking up from the bottom edge
          for (const [col, h] of [['#1a6cff', 0], ['#7fe0ff', 26]]) {
            g.fillStyle = col;
            for (let x = 0; x < 1024; x += 64) { g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + 18, 186 + h - (x % 192) / 4, x + 32, 214 + h / 2); g.quadraticCurveTo(x + 46, 176 + h - (x % 128) / 3, x + 64, 256); g.fill(); }
          }
          g.fillStyle = '#d8283a'; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 242, 1024, 14);
          g.font = '400 140px "Lilita One", "Pixelify Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.lineWidth = 16; g.strokeStyle = '#000000'; g.strokeText('DEVIL\'S DROP', 512, 124);
          g.fillStyle = '#ffffff'; g.fillText('DEVIL\'S DROP', 512, 124);
          g.fillStyle = '#e8304a'; g.fillText('DEVIL\'S DROP', 512, 118);
          tex.needsUpdate = true;
        };
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        paint();
        document.fonts?.load('400 100px "Lilita One"').then(paint).catch(() => {});
        const banner = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.3, 0.12), [red, red, red, red, new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ map: tex })]);
        banner.position.set(p.x, H - 0.75, p.z);
        banner.rotation.y = Math.atan2(sd.x, sd.z) - Math.PI / 2;
        banner.castShadow = true;
        group.add(banner);
        // oni horns on the banner, cream with red tips, curving up and out
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xf2e4c4, roughness: 0.5 });
        const tipMat = new THREE.MeshStandardMaterial({ color: 0xd8283a, roughness: 0.5 });
        for (const k of [-1, 1]) {
          for (let i = 0; i < 5; i++) {
            const r = 0.26 - i * 0.045;
            const seg = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 0.26, r * 2), i === 4 ? tipMat : hornMat);
            const along = 1.5 + i * 0.12 + i * i * 0.03;
            seg.position.set(p.x + sd.x * along * k, H + 0.05 + i * 0.22, p.z + sd.z * along * k);
            seg.rotation.y = banner.rotation.y;
            seg.castShadow = true;
            group.add(seg);
          }
          // a blue flame on top of each mast
          const x = p.x + sd.x * 2.4 * k, z = p.z + sd.z * 2.4 * k;
          flames.push(voxelFire(group, [{ x, y: H, z, w: 2, h: 9 }], 0.12, 5 + flames.length));
        }
      }
    }
    // train: the kit's front car plus three trailing cars
    const CARS = 4, GAP = 1.4 * K;
    const front = instKit(kit['coaster-train-front'], 1, true, { color: 0xd8283a, emissive: 0x1a0006 });
    const trailing = instKit(kit['coaster-train'], CARS - 1, true, { color: 0x2e2e38 });
    // the front car as an oni: cream horns, fierce eyes and white fangs, riding along with it (set from its matrix each frame)
    const devil = new THREE.Group();
    {
      const hornMat = new THREE.MeshStandardMaterial({ color: 0xf2e4c4, roughness: 0.5 });
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
        const r = 0.09 - i * 0.018;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 0.12, r * 2), hornMat);
        seg.position.set(k * (0.3 + i * 0.05), 0.72 + i * 0.1, 0.55 - i * 0.02);
        devil.add(seg);
      }
      const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2c0).multiplyScalar(1.8), toneMapped: false });
      const pupil = new THREE.MeshBasicMaterial({ color: 0x14080a });
      for (const k of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.02), eyeMat); e.position.set(k * 0.17, 0.5, 0.86); e.rotation.z = k * 0.25; devil.add(e);
        const pu = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), pupil); pu.position.set(k * 0.16, 0.5, 0.875); devil.add(pu);
      }
      const fang = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      for (const k of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.04), fang); f.position.set(k * 0.12, 0.3, 0.88); devil.add(f); }
      devil.matrixAutoUpdate = false;
      group.add(devil);
    }
    for (const m of [...front.meshes, ...trailing.meshes]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; }
    const carScale = new THREE.Matrix4().makeScale(K, K, K);
    const peak = Math.max(...world.coaster.map((p) => p[1]));
    let u = 0, v = 3, inStation = false;

    return {
      update(t, dt) {
        // sleighs
        const total = stadium(0)[4];
        racers.forEach((r, i) => {
          const sd = dist(i, t);
          const [x, z, tx, tz] = stadium(sd, LANES[i]);
          const gallop = Math.abs(Math.sin(t * 9 + i)) * 0.06;
          const M = new THREE.Matrix4().compose(_p.set(x, 0.02, z), _q.setFromEuler(_e.set(0, Math.atan2(tx, tz), 0)), _s.set(0.85, 0.85, 0.85));
          rideState.racers[i] = M;
          setSleigh(i, M);
          for (const k of [0, 1]) {
            const D = off.compose(_p.set(k ? 0.42 : -0.42, gallop / 0.85, 1.9), _q.identity(), _s.set(1.25, 1.25, 1.25));
            setDeer(i * 2 + k, new THREE.Matrix4().multiplyMatrices(M, D));
          }
          standings[i] = { ...r, sd };
        });
        if (t - boardClock > 0.25) {
          boardClock = t;
          const order = [...standings].sort((a, b) => b.sd - a.sd);
          board(Math.max(1, Math.floor(order[0].sd / total) + 1), order);
        }
        flames.forEach((f) => f(t));
        // coaster: slow lift and station, gravity everywhere else
        const head = frames[Math.floor(u * N) % N];
        const lifting = head.tg.y > 0.08 && head.p.x < -20;
        inStation = head.p.z < 32 && head.p.x < -7 && head.p.x > -19;
        const target = inStation ? 2.4 : lifting ? 3.2 : Math.min(18, Math.max(3.5, Math.sqrt(2 * 9.81 * Math.max(0, peak + 1.2 - head.p.y))));
        v += (target - v) * Math.min(1, dt * (lifting || inStation ? 3 : 1.6));
        u = (u + (v * dt) / L) % 1;
        for (let c = 0; c < CARS; c++) {
          const uc = (((u - (c * GAP) / L) % 1) + 1) % 1;
          const p = curve.getPointAt(uc), tg = curve.getTangentAt(uc);
          const M = orient(p, tg).clone();
          rideState.cars[c] = M;
          (c === 0 ? front : trailing).set(c === 0 ? 0 : c - 1, M.clone().multiply(carScale));
          if (c === 0) devil.matrix.copy(M);
        }
        for (const m of [...front.meshes, ...trailing.meshes]) m.instanceMatrix.needsUpdate = true;
        flush();
      },
      // for the Devil's Drop ride: the train's cars (+z forward), speed, and whether it's in the station
      coaster: () => ({ cars: rideState.cars, v, inStation, peak, ride: (c) => { rideState.mine = c; } }),
    };
  })();

  // ---------------------------------------------------------------- the oni statue
  // In the middle of the Devil's Drop, where the track leaves the most room: a giant of Mystic
  // Yeti #4695, the coaster's theme, white fur under a red Hanya mask with horns and fangs, in
  // its I ♥ Greenland shirt, on a charcoal plinth with the blue flames of its art rising behind.
  // The mask and the shirt's words are voxel mosaics of the NFT's own art, pixel for pixel
  // (tools/mosaic.mjs -> public/models/oni_mosaic.json), curved over his face and belly.
  const ONI = [-17.5, 53.5], ONI_R = 2.8;
  const oni = (() => {
    const g = new THREE.Group();
    g.position.set(ONI[0], 0, ONI[1]);
    g.rotation.y = Math.atan2(-2 - ONI[0], 44 - ONI[1]); // facing the boulevard, where most people see it
    scene.add(g);
    const char = new THREE.MeshStandardMaterial({ color: 0x2a2a32, roughness: 0.85 });
    const red = new THREE.MeshStandardMaterial({ color: 0xd8283a, roughness: 0.6 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.9, 10), char);
    plinth.position.y = 0.45;
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(2.56, 2.56, 0.16, 10), red);
    trim.position.y = 0.82;
    plinth.castShadow = plinth.receiveShadow = trim.castShadow = true;
    g.add(plinth, trim);
    const fig = lofiGltf.scene.clone(true);
    fig.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const dressed = dressFigure(THREE, fig, { ...lookOf({ name: 'Mystic Yeti #4695', traits: { Fur: 'White', 'Face Pads': 'Pink', Eyes: 'Squinting', Accessories: 'I Love Greenland Shirt' } }), noProp: true }, 'oni');
    fig.scale.setScalar(4.6);
    fig.position.y = 0.9;
    g.add(fig);
    // a mosaic laid over a curved surface z = surf(x, y), in Lofi's own metres (+z forward)
    const voxMosaic = (m, width, y0, surf, depth) => {
      const cs = width / m.cols, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(cs * 1.02, cs * 1.02, cs * depth), new THREE.MeshStandardMaterial({ roughness: 0.55 }), m.cells.length);
      m.cells.forEach(([c, r, hex], i) => {
        const x = (c + 0.5 - m.cols / 2) * cs, y = y0 + (r + 0.5) * cs, h = 0.002;
        const slope = (surf(x + h, y) - surf(x - h, y)) / (2 * h);
        const z = surf(x, y) - (hex === '1a1416' ? cs * 0.35 : 0); // the outline sits a little in, so the shapes stand out
        mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, Math.atan2(-slope, 1), 0)), S1));
        mesh.setColorAt(i, C.set(`#${hex}`));
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      fig.add(mesh);
    };
    fetch('/models/oni_mosaic.json').then((r) => r.json()).then(({ mask, shirt }) => {
      // the mask: 0.94 m across, its ringed eyes over his eyes (1.42 m up), upright and only gently curved, so it faces straight ahead
      const mw = 0.94, mh = (mw / mask.cols) * mask.rows;
      voxMosaic(mask, mw, 1.42 - mh * 0.54, (x) => 0.6 - 0.12 * (x / (mw / 2)) ** 2, 1.4);
      // the words on the shirt, across the belly
      const sw = 0.56;
      voxMosaic(shirt, sw, 0.45, (x, y) => 0.455 - 0.2 * (x / 0.3) ** 2 - 1.2 * (y - 0.62) ** 2, 1.8); // proud of the fur's tufts
    }).catch(() => {});
    // blue flames behind, as in the art: voxel tongues, tallest in the middle
    const fire = voxelFire(g, Array.from({ length: 5 }, (_, i) => {
      const a = -1.35 + (i / 4) * 2.7, r = 2.5;
      return { x: Math.sin(a) * r, y: 0.9, z: -Math.cos(a) * r - 0.6, w: 1.6, h: Math.round(((4 + Math.cos(a * 1.1) * 4.5) * (i % 2 ? 0.8 : 1)) / 0.28) };
    }), 0.28, 4);
    return {
      update(t) {
        dressed.update(t);
        fire(t);
      },
    };
  })();

  // ---------------------------------------------------------------- the Devil's Drop ticket booth and gate
  // Where the station path leaves the boulevard: a ticket booth in oni red and charcoal, its window
  // glowing blue, under a temple roof with upturned corners and cream horns, the oni mask of Mystic
  // Yeti #4695 (the same voxel mosaic as the statue's) on its ridge, red paper lanterns along the eave
  // and blue-flame torches either side; and a devil's gate over the path into the station, with the
  // mask over its sign and blue fire on its pillars.
  const BOOTH = [-3.4, 31.0], GATE = [-5.6, 29.2];
  const devilBooth = (() => {
    const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
    const RED = mat(0xc41e34), CHAR = mat(0x26262e, { roughness: 0.85 }), CREAM = mat(0xf2e4c4), DARKRED = mat(0x7a1020);
    const glowMat = (c, k = 1.4) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
    const flames = [];
    const add = (g, geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const flame = (g, x, y, z, s = 1) => {
      flames.push(voxelFire(g, [{ x, y, z, w: 2, h: 9 }], 0.08 * s, 5 + flames.length * 0.7));
    };
    const horn = (g, x, y, z, side, s = 1) => {
      for (let i = 0; i < 5; i++) {
        const r = (0.13 - i * 0.022) * s;
        add(g, B(r * 2, 0.14 * s, r * 2), i === 4 ? RED : CREAM, x + side * (i * 0.07 + i * i * 0.02) * s, y + i * 0.12 * s, z);
      }
    };
    const sign = (w, h, title, sub) => {
      const c = document.createElement('canvas');
      c.width = 1024; c.height = Math.round(1024 * h / w);
      const g = c.getContext('2d'), H = c.height;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const paint = () => {
        g.fillStyle = '#0e0810'; g.fillRect(0, 0, 1024, H);
        for (const [col, k] of [['#1a6cff', 0.62], ['#7fe0ff', 0.78]]) {
          g.fillStyle = col;
          for (let x = 0; x < 1024; x += 56) { g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 16, H * k - (x % 168) / 5, x + 28, H * (k + 0.1)); g.quadraticCurveTo(x + 40, H * (k - 0.05) - (x % 112) / 4, x + 56, H); g.fill(); }
        }
        g.fillStyle = '#d8283a'; g.fillRect(0, 0, 1024, 12); g.fillRect(0, H - 12, 1024, 12);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        g.font = `400 ${Math.round(H * (sub ? 0.42 : 0.56))}px "Lilita One", sans-serif`;
        g.lineWidth = 14; g.strokeStyle = '#000'; g.strokeText(title, 512, H * (sub ? 0.4 : 0.5));
        g.fillStyle = '#fff'; g.fillText(title, 512, H * (sub ? 0.4 : 0.5));
        if (sub) { g.font = `800 ${Math.round(H * 0.2)}px Nunito, sans-serif`; g.lineWidth = 8; g.strokeText(sub, 512, H * 0.78); g.fillStyle = '#ff5a6a'; g.fillText(sub, 512, H * 0.78); }
        tex.needsUpdate = true;
      };
      paint();
      document.fonts?.load('400 100px "Lilita One"').then(paint).catch(() => {});
      return new THREE.Mesh(B(w, h, 0.08), [CHAR, CHAR, CHAR, CHAR, new THREE.MeshBasicMaterial({ map: tex }), CHAR]);
    };
    const masks = []; // [group, width, x, y, z]: where the oni mask goes, filled once the mosaic loads
    // -------- the booth (built facing +z, turned to face the path)
    const booth = new THREE.Group();
    booth.position.set(BOOTH[0], 0, BOOTH[1]);
    booth.rotation.y = Math.PI;
    scene.add(booth);
    add(booth, B(2.3, 0.16, 1.7), CHAR, 0, 0.08, 0);
    add(booth, B(1.9, 1.0, 1.3), RED, 0, 0.66, 0); // the counter block
    for (const x of [-0.97, 0.97]) add(booth, B(0.08, 1.0, 1.34), DARKRED, x, 0.66, 0);
    add(booth, B(2.06, 0.08, 0.46), CREAM, 0, 1.2, 0.58); // the counter top, reaching out over the front
    add(booth, B(1.9, 1.1, 0.1), CHAR, 0, 1.75, -0.6); // the back wall, inside a blue glow
    add(booth, B(1.62, 0.86, 0.02), glowMat(0x2a78ff, 1.1), 0, 1.75, -0.54);
    for (const x of [-0.89, 0.89]) { add(booth, B(0.12, 1.1, 1.3), RED, x, 1.75, 0); add(booth, B(0.16, 1.14, 0.16), CHAR, x * 0.94, 1.75, 0.62); }
    const head = sign(2.1, 0.46, 'TICKETS', "DEVIL'S DROP · IF YOU DARE");
    head.position.set(0, 2.46, 0.68);
    booth.add(head);
    // the temple roof: two tiers, a ridge, upturned corners, horns
    add(booth, B(2.8, 0.14, 2.1), RED, 0, 2.76, 0);
    add(booth, B(2.3, 0.12, 1.6), CHAR, 0, 2.9, 0);
    add(booth, B(1.6, 0.14, 0.6), RED, 0, 3.03, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) add(booth, B(0.16, 0.24, 0.16), CREAM, x * 1.36, 2.88, z * 1.0);
    for (const x of [-1, 1]) horn(booth, x * 0.75, 3.1, -0.1, x, 1.1);
    masks.push([booth, 0.95, 0, 3.08, 0.32]);
    // red paper lanterns hanging from the roof's front corners, glowing (clear of the sign)
    for (const x of [-1.32, 1.32]) {
      add(booth, B(0.02, 0.18, 0.02), CHAR, x, 2.6, 1.0);
      add(booth, new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe0283a, emissive: 0xa01020, emissiveIntensity: 0.9, roughness: 0.5 }), x, 2.38, 1.0);
      add(booth, B(0.16, 0.05, 0.16), CHAR, x, 2.55, 1.0);
      add(booth, B(0.12, 0.05, 0.12), CHAR, x, 2.22, 1.0);
    }
    // blue-flame torches either side of the window
    for (const x of [-1.35, 1.35]) {
      add(booth, new THREE.CylinderGeometry(0.06, 0.08, 1.7, 8), CHAR, x, 0.85, 0.75);
      add(booth, new THREE.CylinderGeometry(0.2, 0.1, 0.18, 8), RED, x, 1.76, 0.75);
      flame(booth, x, 1.85, 0.75, 1);
    }
    // -------- the gate over the path into the station (faces the boulevard, +x)
    const gate = new THREE.Group();
    gate.position.set(GATE[0], 0, GATE[1]);
    gate.rotation.y = Math.PI / 2;
    scene.add(gate);
    for (const x of [-1.3, 1.3]) {
      add(gate, B(0.55, 0.3, 0.55), CHAR, x, 0.15, 0);
      add(gate, B(0.32, 3.0, 0.32), CHAR, x, 1.8, 0);
      for (let y = 0.7; y < 3.2; y += 0.6) add(gate, B(0.36, 0.1, 0.36), RED, x, y, 0);
      add(gate, new THREE.CylinderGeometry(0.26, 0.14, 0.2, 8), RED, x, 3.4, 0);
      flame(gate, x, 3.5, 0, 1.3);
    }
    add(gate, B(3.2, 0.3, 0.34), RED, 0, 3.15, 0);
    add(gate, B(3.5, 0.14, 0.42), CHAR, 0, 3.36, 0);
    const gs = sign(2.3, 0.6, "DEVIL'S DROP", null);
    gs.position.set(0, 2.62, 0.08);
    gate.add(gs);
    for (const x of [-1, 1]) horn(gate, x * 1.62, 3.4, 0, x, 1.3);
    masks.push([gate, 0.9, 0, 3.42, 0.12]);
    // the oni masks: the statue's mosaic, smaller, flat, facing out
    fetch('/models/oni_mosaic.json').then((r) => r.json()).then(({ mask }) => {
      const M = new THREE.Matrix4(), C = new THREE.Color();
      for (const [g, width, x0, y0, z0] of masks) {
        const cs = width / mask.cols;
        const m = new THREE.InstancedMesh(new THREE.BoxGeometry(cs * 1.02, cs * 1.02, cs * 1.4), new THREE.MeshStandardMaterial({ roughness: 0.55 }), mask.cells.length);
        mask.cells.forEach(([c, r, hex], i) => {
          m.setMatrixAt(i, M.makeTranslation(x0 + (c + 0.5 - mask.cols / 2) * cs, y0 + (r + 0.5) * cs, z0 - (hex === '1a1416' ? cs * 0.35 : 0)));
          m.setColorAt(i, C.set(`#${hex}`));
        });
        m.castShadow = true;
        g.add(m);
      }
    }).catch(() => {});
    return {
      update(t) { flames.forEach((f) => f(t)); },
    };
  })();

  // ---------------------------------------------------------------- Santa Lofi statue
  // The Christmas centrepiece: Santa Lofi, three times life size, riding a
  // sleigh piled with presents behind two leaping reindeer, on a red and gold
  // plinth, lifted just off it as if about to take off.
  const statue = (() => {
    const { pos, scale: K, rot } = world.santa;
    const g = new THREE.Group();
    g.position.set(pos[0], 0, pos[1]);
    g.rotation.y = rot;
    scene.add(g);
    const flat = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true });
    const drum = (r, h, y, c) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), flat(c));
      m.position.y = y + h / 2;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
    drum(2.9, 0.28, 0, 0xf1f4f9);
    drum(2.65, 0.36, 0.28, 0xc8303c);
    drum(2.7, 0.08, 0.64, 0xf2b632);
    const ride = new THREE.Group();
    ride.position.y = 0.72 + 0.35;
    ride.rotation.x = -0.05;
    g.add(ride);
    const add = (src, s, x, y, z, ry = 0, rx = 0) => {
      const o = src.clone();
      o.scale.multiplyScalar(s);
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, 0);
      o.traverse((c) => { if (c.isMesh) c.castShadow = c.receiveShadow = true; });
      ride.add(o);
      return o;
    };
    add(sources.sleigh, K * 0.95, 0, 0, -0.4);
    add(santaGltf.scene, K, 0, 0.32 * K, -0.7);
    add(sources.gift_bag_red, K * 1.15, -0.2, 0.3 * K, -2.5, 0.4);
    add(sources.presents_pile_small, K * 0.9, 0.6, 0.3 * K, -2.9, 1.1);
    // a present in Santa's hand (hands hang at about x = +/-30, y = 13 design units)
    add(sources.gift_red_gold, K * 1.1, 30 * 0.025 * K, 0.32 * K + 0.25, -0.55, 0.3);
    const deer = [[-1.15, 0.9, 4.2, -0.3], [1.15, 1.05, 4.4, -0.35], [-1.1, 2.3, 7.6, -0.5], [1.1, 2.5, 7.8, -0.55]]
      .map(([x, y, z, rx]) => add(sources.reindeer_fawn, K * 0.8, x, y, z, 0, rx));
    const reins = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
      deer.flatMap((d) => [d.position.x * 0.5, 1.6, 2.1, d.position.x, d.position.y + 1.1, d.position.z - 0.6]), 3));
    ride.add(new THREE.LineSegments(reins, new THREE.LineBasicMaterial({ color: 0xd4a640 })));
    // a sparkle ring orbiting the ride
    const N = 28;
    const spark = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: 0xffe28a, toneMapped: false }), N);
    spark.frustumCulled = false;
    g.add(spark);
    return {
      update(t) {
        // the sleigh and Santa hold still (only the reindeer's legs and the sparkles move): any slow hover or tilt slides
        // Santa's fine voxel face across the pixels every frame, and that shimmer read as light-blue flicker in the plaza
        deer.forEach((d, i) => { d.rotation.x = (i < 2 ? -0.3 : -0.52) + Math.sin(t * 3 + i) * 0.08; });
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2 + t * 0.4;
          const r = 3.4 + Math.sin(t * 2 + i) * 0.15;
          _p.set(Math.cos(a) * r, 1.5 + Math.sin(a * 3 + t * 1.5) * 1.4 + 1.6, Math.sin(a) * r);
          const k = 0.6 + 0.4 * Math.sin(t * 5 + i * 1.7);
          spark.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e.set(t + i, t * 1.3, 0)), _s.set(k, k, k)));
        }
        spark.instanceMatrix.needsUpdate = true;
      },
    };
  })();

  // ---------------------------------------------------------------- well beacon
  // The Well of Light is the point of the whole park, so it is built like a
  // monument: a ring-shaped pool of glowing water round the well, six crystal
  // spires of ice, a giant drop of light floating high over it in a turning
  // halo, a wide column of water-blue light rising into the sky (visible from
  // anywhere in the valley) and drops of light floating up. Lighting it on Sui
  // brightens all of it.
  const wellBeacon = (() => {
    const [wx, wz] = world.well;
    const g = new THREE.Group();
    g.position.set(wx, 0, wz);
    scene.add(g);
    const H = 60;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.1, H, 32, 1, true), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uT: { value: 0 }, uLevel: { value: 0.3 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform float uT, uLevel; varying vec2 vUv;
        void main(){
          float fade = pow(1.0 - vUv.y, 1.6) * smoothstep(0.0, 0.04, vUv.y);
          float ripple = 0.75 + 0.25 * sin(vUv.y * 40.0 - uT * 4.0);
          gl_FragColor = vec4(vec3(0.45, 0.85, 1.0) * fade * ripple * 0.55 * uLevel, 1.0);
        }`,
    }));
    beam.position.y = H / 2 + 0.5;
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    ring.position.y = 0.03;
    const N = 26;
    const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xa8ecff, toneMapped: false }), N);
    drops.frustumCulled = false;
    const glow = new THREE.PointLight(0x7fd8ff, 6, 9, 1.6);
    glow.position.y = 1.2;
    g.add(beam, ring, drops, glow);
    // the monument: the pool's rim of ice blocks, its glowing water, the spires, the drop.
    // Instanced and unlit where it can be, and no extra lights, so it costs a few draw calls
    const box1 = new THREE.BoxGeometry(1, 1, 1), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V4 = new THREE.Vector3(), S4 = new THREE.Vector3(), E4 = new THREE.Euler(), C4 = new THREE.Color();
    const rim = new THREE.InstancedMesh(box1, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, flatShading: true }), 44);
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2, r = 3.35;
      Q4.setFromEuler(E4.set(0, a, 0));
      rim.setMatrixAt(k * 2, M4.compose(V4.set(Math.sin(a) * r, 0.21, Math.cos(a) * r), Q4, S4.set(1.0, 0.42, 0.55)));
      rim.setColorAt(k * 2, C4.set(0xcfe8ff));
      rim.setMatrixAt(k * 2 + 1, M4.compose(V4.set(Math.sin(a) * r, 0.46, Math.cos(a) * r), Q4, S4.set(1.04, 0.1, 0.6)));
      rim.setColorAt(k * 2 + 1, C4.set(0xf6faff));
    }
    rim.receiveShadow = true;
    const water = new THREE.Mesh(new THREE.RingGeometry(1.35, 3.1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3fb4f0, transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false }));
    water.position.y = 0.2;
    // six spires of ice leaning out round the pool, open front and back where the boulevard runs through
    const spireMat = new THREE.MeshStandardMaterial({ color: 0xbfe2ff, emissive: 0x2a6fb0, emissiveIntensity: 0.3, roughness: 0.25, flatShading: true });
    const spires = new THREE.InstancedMesh(box1, spireMat, 18), tips = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), 6);
    const lean = new THREE.Matrix4(), part = new THREE.Matrix4();
    [1.0, 1.57, 2.14, -1.0, -1.57, -2.14].forEach((a, k) => {
      const h = 3.6 + (k % 3) * 0.95, r = 4.7;
      lean.compose(V4.set(Math.sin(a) * r, 0, Math.cos(a) * r), Q4.setFromEuler(E4.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12)), S4.set(1, 1, 1));
      for (let j = 0; j < 3; j++) {
        const w = 0.8 - j * 0.2;
        part.compose(V4.set(0, h * [0.22, 0.62, 0.88][j], 0), Q4.setFromEuler(E4.set(0, j * 0.5 + k, 0)), S4.set(w, h * (0.45 - j * 0.1), w));
        spires.setMatrixAt(k * 3 + j, M4.multiplyMatrices(lean, part));
        spires.setColorAt(k * 3 + j, C4.set(k % 2 ? 0xe0d0ff : 0xd8f4ff));
      }
      part.makeTranslation(0, h + 0.2, 0);
      tips.setMatrixAt(k, M4.multiplyMatrices(lean, part));
      tips.setColorAt(k, C4.set(k % 2 ? 0xc8a0ff : 0xa8f4ff).multiplyScalar(2));
    });
    spires.castShadow = true;
    // the giant drop of light high over the well, in two turning halos
    const DROP_Y = 7.0;
    const big = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.28], [0.13, -0.25], [0.21, -0.16], [0.24, -0.04], [0.21, 0.08], [0.14, 0.18], [0.06, 0.27], [0, 0.34]].map(([x, y]) => new THREE.Vector2(x, y)), 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3fb4f0).multiplyScalar(0.95), toneMapped: false }));
    big.scale.setScalar(5.2);
    big.position.y = DROP_Y;
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.4), toneMapped: false }));
    shine.position.set(-0.45, DROP_Y + 0.15, 0.85);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.07, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd25a).multiplyScalar(1.8), toneMapped: false }));
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.04, 6, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7fe8ff).multiplyScalar(1.6), toneMapped: false }));
    halo.position.y = halo2.position.y = DROP_Y;
    g.add(rim, water, spires, tips, big, shine, halo, halo2);
    // until the player lights it the well only glimmers; lighting it swells
    // the beam and kindles a flame in each of the six lanterns round it
    const flames = world.props.filter((p) => p.model === 'lantern_candle' && Math.hypot(p.pos[0] - wx, p.pos[2] - wz) < 3).map((p) => {
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xffc86a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      f.position.set(p.pos[0] - wx, 0.42 * p.scale, p.pos[2] - wz);
      g.add(f);
      return f;
    });
    let level = 0.3, goal = 0.3, burst = 0;
    return {
      light(now) { goal = 1; if (!now) burst = 1; else level = 1; },
      pulse() { burst = 1; }, // a gift just reached Lofi Foundation (src/game/fun/foundation.js)
      update(t, dt = 0.016) {
        level += (goal - level) * Math.min(1, dt * 1.5);
        burst = Math.max(0, burst - dt * 0.4);
        const lit = (level - 0.3) / 0.7;
        beam.material.uniforms.uT.value = t;
        beam.material.uniforms.uLevel.value = level + burst * 1.5;
        beam.scale.set(1 + burst * 0.8, 1, 1 + burst * 0.8);
        glow.intensity = 6 * level + burst * 20;
        flames.forEach((f, i) => { f.material.opacity = lit * (0.85 + Math.sin(t * 11 + i * 2) * 0.15); f.scale.setScalar(0.55 * lit + 0.001); });
        ring.material.opacity = (0.35 + Math.sin(t * 2) * 0.15) * (0.4 + level * 0.6);
        ring.scale.setScalar(1 + Math.sin(t * 2) * 0.05);
        water.material.opacity = 0.35 + level * 0.3 + Math.sin(t * 1.7) * 0.05;
        spireMat.emissiveIntensity = 0.2 + level * 0.45 + burst * 1.5;
        big.position.y = DROP_Y + Math.sin(t * 0.9) * 0.25;
        big.rotation.y = t * 0.5;
        shine.position.y = big.position.y + 0.15;
        halo.rotation.set(Math.PI / 2 + Math.sin(t * 0.7) * 0.25, t * 0.6, 0);
        halo2.rotation.set(Math.PI / 2 + Math.cos(t * 0.5) * 0.3, -t * 0.4, 0.3);
        halo.position.y = halo2.position.y = big.position.y;

        for (let i = 0; i < N; i++) {
          const f = (t * (0.25 + burst * 0.5) + i / N) % 1, a = i * 2.4 + t * 0.6;
          _p.set(Math.cos(a) * (0.6 + burst * 1.5 * f), 0.6 + f * 7, Math.sin(a) * (0.6 + burst * 1.5 * f));
          const k = Math.sin(f * Math.PI) * (0.4 + level * 0.6);
          drops.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e.set(t + i, t * 2, 0)), _s.set(k, k * 1.4, k)));
        }
        drops.instanceMatrix.needsUpdate = true;
      },
    };
  })();

  // ---------------------------------------------------------------- player
  // Lofi is yours: WASD / arrows to walk, Shift to run, Space to jump.
  // V toggles third person (drag to orbit, scroll to zoom) and first person
  // (click to capture the mouse, Esc to release).
  const player = { pos: lofi.position.clone(), vel: new THREE.Vector3(), yaw: Math.PI, y: 0, vy: 0, phase: 0 };
  lofi.rotation.y = player.yaw;
  const keys = new Set();
  const EYE = 1.42;
  let view = 'tpp', fppYaw = player.yaw, fppPitch = -0.05;
  const viewEl = document.getElementById('view'), hintEl = document.getElementById('hint');
  const cameraBehind = () => {
    controls.target.set(player.pos.x, player.y + 1.3, player.pos.z);
    camera.position.set(player.pos.x - Math.sin(player.yaw) * 5.6, player.y + 3.1, player.pos.z - Math.cos(player.yaw) * 5.6);
    controls.update();
  };
  if (follow) cameraBehind();
  const setView = (v) => {
    view = v;
    if (v === 'fpp') {
      fppYaw = player.yaw;
      fppPitch = -0.05;
      controls.enabled = false;
      lofiLod.autoUpdate = false; // keep the body hidden; its shadow proxy stays
      lofiLod.levels.forEach((l) => (l.object.visible = false));
    } else {
      if (document.pointerLockElement) document.exitPointerLock();
      controls.enabled = true;
      lofiLod.autoUpdate = true;
      cameraBehind();
    }
    follow = true;
    viewEl.textContent = v === 'tpp' ? 'Third person' : 'First person';
    hintEl.textContent = v === 'tpp' ? 'Drag to look around · scroll to zoom' : 'Click to look with the mouse · Esc to release';
  };
  // the title shot frames Lofi beside the Well of Light
  const bubbleEl = document.getElementById('bubble') ?? document.createElement('div'); // the title screen no longer has Lofi's speech bubble
  const START_SHOT = {
    // the whole park from high over its north end: the plaza below, the coaster and the
    // race track either side, the Glow Wheel, and the boulevard running to the Big Top
    lofi: new THREE.Vector3(world.lofi[0], 0, world.lofi[1]), // where play starts: Main Street, clear of the Santa statue
    target: new THREE.Vector3(-1.5, 4.5, 22),
    eye: new THREE.Vector3(8.5, 13.5, -15.5),
    focus: new THREE.Vector3(0, 0, 12), // where the sun's shadow box sits during the title // behind the giant Santa: him in front, then Main Street, the Well's beam and the Big Top beyond
  };
  // the start screen holds input until Play is pressed
  let started = new URLSearchParams(location.search).has('play');
  addEventListener('keydown', (e) => {
    if (!started) return;
    keys.add(e.code);
    if (e.code === 'KeyV' && !e.repeat) setView(view === 'tpp' ? 'fpp' : 'tpp');
    if (e.code === 'Space') { e.preventDefault(); if (!fun.lock.move && player.y <= 0.001) player.vy = 4.8; }
    if (/^(Arrow|Key[WASD]$)/.test(e.code)) { if (!follow) { follow = true; cameraBehind(); } e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  renderer.domElement.addEventListener('click', () => {
    if (view === 'fpp' && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.();
  });
  addEventListener('mousemove', (e) => {
    if (view !== 'fpp') return;
    if (document.pointerLockElement !== renderer.domElement && !(e.buttons & 1)) return; // drag also works
    fppYaw -= e.movementX * 0.0024;
    fppPitch = Math.max(-1.2, Math.min(1.2, fppPitch - e.movementY * 0.0024));
  });

  // colliders: [ax, az, bx, bz, radius] segments (a circle has a = b)
  // starting with the oni statue's plinth, the Devil's Drop ticket booth and its gate's pillars
  const colliders = [[ONI[0], ONI[1], ONI[0], ONI[1], ONI_R], [BOOTH[0] - 0.5, BOOTH[1], BOOTH[0] + 0.5, BOOTH[1], 0.85], [GATE[0], GATE[1] - 1.3, GATE[0], GATE[1] - 1.3, 0.32], [GATE[0], GATE[1] + 1.3, GATE[0], GATE[1] + 1.3, 0.32]];
  {
    // radius in each model's own units (scaled by the placement)
    const RAD = {
      igloo: 1.4, snowman_top_hat: 0.5, snowman_small_beanie: 0.45, snowman_classic: 0.5, snowman_earmuffs: 0.5, market_cart: 0.55, festive_table: 0.8,
      sleigh: 0.7, toboggan_red: 0.5, sled_wood: 0.4, xmas_tree_small: 0.35, xmas_tree_medium: 0.5, snow_pine_large: 1.1, snow_pine_medium: 0.8,
      snow_pine_small: 0.5, lantern_post: 0.3, snow_rock_large: 0.7, snow_rock_small: 0.35, snowball_giant: 0.4, snow_stump: 0.5, snow_bush: 0.6,
      reindeer_fawn: 0.4, 'cb:Icycle': 0.6, 'cb:DecoratedStone': 1, fireplace_stone: 1, lantern_candle: 0.12, candy_cane_yard: 0.12,
      gb_base_board: 0.25, gb_lollipop_tree: 0.05, gingerbread_man: 0.1, gingerbread_woman: 0.1, ornament_ball_red: 0.07, ornament_ball_gold: 0.07,
      ornament_ball_blue: 0.07, ornament_ball_striped: 0.07, presents_pile_small: 0.4, gift_bag_red: 0.2, gift_red_gold: 0.22, gift_purple_tall: 0.2,
      'kn:stall-food': 0.55, 'kn:stall-drinks': 0.55, 'kn:ride-entrance': 0.5, 'kn:trash': 0.2, snowball_pile: 0.2,
      'tv:street_lamp': 0.15, 'tv:bonfire': 0.85, 'tv:cart_hay': 1, 'tv:woodpile': 0.7, 'tv:market_stall_pottery': 1.2,
    };
    // half length and radius for long, thin pieces
    const SEG = {
      fence_rail_snow: [1.1, 0.3], fence_picket_snow: [1.1, 0.3], rink_border_straight: [1, 0.15], snow_fort_wall: [1.2, 0.4], gb_candy_fence: [0.125, 0.03],
      rink_bench: [0.8, 0.28], 'kn:bench': [0.4, 0.25], 'tv:hay_bales': [0.8, 0.45], 'tv:water_trough': [0.8, 0.35], 'kn:station': [0.75, 0.5], 'kn:station-fence': [0.75, 0.5], 'kn:station-gate': [0.75, 0.5],
    };
    for (const p of world.props) {
      if (p.pos[1] > 0.4) continue;
      const [x, , z] = p.pos, s = p.scale;
      if (RAD[p.model]) colliders.push([x, z, x, z, RAD[p.model] * s]);
      else if (SEG[p.model]) {
        const [h, r] = SEG[p.model], c = Math.cos(p.rot) * h * s, sn = Math.sin(p.rot) * h * s;
        colliders.push([x - c, z + sn, x + c, z - sn, r * s]);
      }
    }
    const circle = (x, z, r) => colliders.push([x, z, x, z, r]);
    circle(anchors.tree[0], anchors.tree[2], 2.2);
    circle(world.well[0], world.well[1], 1.1);
    circle(world.santa.pos[0], world.santa.pos[1], 2.9);
    const bb = world.billboard;
    colliders.push([bb.pos[0] - bb.w / 2, bb.pos[1], bb.pos[0] + bb.w / 2, bb.pos[1], 0.25]);
    const gs = world.grandstand, depth = gs.tiers * gs.step[1];
    colliders.push([gs.x0 + depth / 2, gs.z - depth / 2, gs.x1 - depth / 2, gs.z - depth / 2, depth / 2]);
    for (const sg of world.signs) if (sg.post) circle(sg.pos[0], sg.pos[1], 0.12);
    // the Glow Wheel's platform
    colliders.push([world.wheel.pos[0] - 3.2, world.wheel.pos[1] + 0.3, world.wheel.pos[0] + 3.2, world.wheel.pos[1] + 0.3, 1.6]);
    // cabins: a capsule down the long side, as wide as the house
    for (const { pos: [x, z], rot, half: [hw, hd] } of world.cabins) {
      const l = hd - hw, sx = Math.sin(rot) * l, sz = Math.cos(rot) * l;
      colliders.push([x - sx, z - sz, x + sx, z + sz, hw]);
    }
  }
  const PR = 0.42; // Lofi's radius
  const collide = (p) => {
    for (let it = 0; it < 2; it++)
      for (const [ax, az, bx, bz, r] of colliders) {
        const m = r + PR;
        if (Math.abs(p.x - ax) > Math.abs(bx - ax) + m + 0.5 && Math.abs(p.x - bx) > m + 0.5) continue; // far away
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
        const t = L2 ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / L2)) : 0;
        const cx = ax + dx * t, cz = az + dz * t;
        let ox = p.x - cx, oz = p.z - cz;
        const d = Math.hypot(ox, oz);
        if (d >= m) continue;
        if (d < 1e-4) { ox = 1; oz = 0; } else { ox /= d; oz /= d; }
        p.x = cx + ox * m;
        p.z = cz + oz * m;
      }
  };
  // the valley: cliff to the north (with the cave open), pines east, west and south
  const bounds = (p, prev) => {
    const { cave, cliffZ, bay } = world, hw = cave.width / 2 - 0.6;
    // the Water Express bay: the face stands further back there; inside it the side walls hold you in
    if (bay && p.z < cliffZ + 0.5 && prev.x > bay.x0 + 1.3 && prev.x < bay.x1 - 1.3) {
      p.x = Math.max(bay.x0 + 1.4, Math.min(bay.x1 - 1.4, p.x));
      p.z = Math.max(cliffZ - bay.depth + 0.6, p.z);
      return;
    }
    if (p.z < cliffZ + 0.5) {
      if (Math.abs(prev.x - cave.x) < hw) {
        p.x = Math.max(cave.x - hw, Math.min(cave.x + hw, p.x));
        p.z = Math.max(cliffZ - cave.depth + 1.6, p.z);
      } else p.z = cliffZ + 0.5;
    }
    // a ride cave's tunnel runs out of the valley into the hill wall (src/game/rides/caves.js)
    for (const c of [...(world.caves || []), world.university]) {
      const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), dx = p.x - c.pos[0], dz = p.z - c.pos[1];
      const xl = dx * cs - dz * sn, zl = dx * sn + dz * cs, { half, depth } = c.tunnel;
      if (Math.abs(xl) < half - 0.3 && zl < 2.5 && zl > -depth - 1) {
        const cx = Math.max(-(half - 0.6), Math.min(half - 0.6, xl)), cz = Math.max(-depth + 0.9, zl);
        p.x = c.pos[0] + cx * cs + cz * sn;
        p.z = c.pos[1] - cx * sn + cz * cs;
        return;
      }
    }
    // south of the stage the hills step back round the Arena District
    p.z = Math.min(world.valley.reduce((m, v) => Math.max(m, v[1]), 0) - 1.5, p.z);
    const halfX = p.z < 27 ? 26 : p.z < 66 ? 29.5 : 29.5 + 12.5 * Math.min(1, (p.z - 66) / 8);
    p.x = Math.max(-halfX, Math.min(halfX, p.x));
  };

  const _fw = new THREE.Vector3(), _rt = new THREE.Vector3(), _mv = new THREE.Vector3(), _prev = new THREE.Vector3();
  function updatePlayer(dt, t) {
    if (!started) {
      // title shot: Lofi waving beside the Well of Light, cave and cliff
      // behind; the camera drifts gently so the scene feels alive
      // a slow drift side to side over the park, rising and falling a little
      const a = Math.sin(t * 0.09);
      camera.position.set(START_SHOT.eye.x + a * 5, START_SHOT.eye.y + Math.sin(t * 0.13) * 0.6, START_SHOT.eye.z);
      controls.target.set(START_SHOT.target.x + a * 1.5, START_SHOT.target.y, START_SHOT.target.z);
      player.yaw = Math.atan2(camera.position.x - player.pos.x, camera.position.z - player.pos.z) - 0.25;
      // Lofi's speech bubble rides above his head
      _p.set(player.pos.x, 2.35, player.pos.z).project(camera);
      bubbleEl.style.left = `${(_p.x * 0.5 + 0.5) * innerWidth}px`;
      bubbleEl.style.left = `${(_p.x * 0.5 + 0.5) * innerWidth + 150}px`; // to Lofi's side, clear of the logo
      bubbleEl.style.top = `${(-_p.y * 0.5 + 0.5) * innerHeight + 10}px`;
    }
    if (view === 'fpp') _fw.set(Math.sin(fppYaw), 0, Math.cos(fppYaw));
    else { _fw.subVectors(controls.target, camera.position).setY(0); if (_fw.lengthSq() < 1e-6) _fw.set(0, 0, -1); _fw.normalize(); }
    _rt.set(-_fw.z, 0, _fw.x);
    _mv.set(0, 0, 0);
    if (keys.has('KeyW') || keys.has('ArrowUp')) _mv.add(_fw);
    if (keys.has('KeyS') || keys.has('ArrowDown')) _mv.sub(_fw);
    if (keys.has('KeyD') || keys.has('ArrowRight')) _mv.add(_rt);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) _mv.sub(_rt);
    if (fun.lock.move) _mv.set(0, 0, 0); // a minigame or the shop has the controls
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (_mv.lengthSq() > 0) _mv.normalize().multiplyScalar(run ? 5.2 : 2.4);
    player.vel.lerp(_mv, Math.min(1, dt * (player.y > 0 ? 3 : 10)));
    _prev.copy(player.pos);
    player.pos.addScaledVector(player.vel, dt);
    collide(player.pos);
    bounds(player.pos, _prev);
    if (fun.clamp) {
      // a minigame's play area
      const { center: [cx, cz], r } = fun.clamp, dx = player.pos.x - cx, dz = player.pos.z - cz, d = Math.hypot(dx, dz);
      if (d > r) player.pos.set(cx + (dx / d) * r, player.pos.y, cz + (dz / d) * r);
    }
    if (fun.pin) { player.pos.set(fun.pin[0], player.pos.y, fun.pin[1]); player.vel.set(0, 0, 0); } // held in a room off the map (the Mystic Wardrobe)
    const sp = Math.hypot(player.pos.x - _prev.x, player.pos.z - _prev.z) / Math.max(dt, 1e-4);
    // face where we're going (third person) or where we look (first person)
    if (view === 'fpp') player.yaw = fppYaw;
    else if (player.vel.lengthSq() > 0.05) {
      const want = Math.atan2(player.vel.x, player.vel.z);
      const d = Math.atan2(Math.sin(want - player.yaw), Math.cos(want - player.yaw));
      player.yaw += d * Math.min(1, dt * 12);
    }
    // jump
    player.vy -= 13 * dt;
    player.y = Math.max(0, player.y + player.vy * dt);
    if (player.y === 0) player.vy = Math.max(0, player.vy);
    const air = player.y > 0.02;
    // gait: stride length grows with speed, arms swing against the legs
    player.phase += sp * dt * STRIDE * (run ? 0.75 : 1);
    const amp = Math.min(1, sp / 2.4), sw = Math.sin(player.phase);
    // the arms never jump to a pose: every frame they ease towards a goal
    if (!started) {
      // a happy little dance: stepping on the spot with the arms swinging
      // like his walk (the rig's natural range; big arm raises tear at the
      // shoulder), the body swaying on the beat, and every few seconds a hop
      // with a full twirl
      const beat = t * 4.2, cycle = t % 4.5, hopT = (cycle - 3.7) / 0.8;
      const hopping = hopT > 0 && hopT < 1;
      const hop = hopping ? Math.sin(hopT * Math.PI) * 0.32 : 0;
      const step = Math.sin(beat);
      armGoal.swing.set(hopping ? 0.2 : step * 0.35, hopping ? 0 : step * 0.5, hopping ? 0.25 : 0.05);
      armGoal.side.set(hopping ? 0.45 : 0.15, hopping ? 0.45 : 0.15);
      lofiSwing.value.x = armGoal.swing.x; // the feet keep the beat exactly
      const spin = hopping ? (1 - Math.cos(hopT * Math.PI)) * Math.PI : 0;
      lofi.position.set(player.pos.x, Math.abs(Math.cos(beat)) * 0.06 + hop, player.pos.z);
      lofi.rotation.set(-0.03, player.yaw + spin + Math.sin(beat * 0.5) * 0.15, step * 0.08);
      const sq = hopping ? 1 + Math.sin(hopT * Math.PI) * 0.07 : 1 - Math.abs(Math.cos(beat)) * 0.04;
      lofiLod.scale.set(2 - sq, sq, 2 - sq);
    } else {
      if (air) {
        // arms rise with the jump and spread for balance on the way down
        const up = Math.max(-1, Math.min(1, player.vy / 4.8));
        const lift = 0.4 + 0.15 * up; // out a little for balance, never up high
        armGoal.swing.set(0.25, 0, 0.2);
        armGoal.side.set(lift, lift);
      } else {
        armGoal.swing.set(sw * 0.6 * amp, sw * 0.55 * amp, 0.06 * amp);
        const idle = (1 - amp) * Math.sin(t * 1.3) * 0.05;
        armGoal.side.set(0.12 + amp * 0.08 + idle, 0.12 + amp * 0.08 + idle);
      }
      lofi.position.set(player.pos.x, player.y + (air ? 0 : Math.abs(sw) * 0.06 * amp), player.pos.z);
      lofi.rotation.set(0.06 * amp + (run ? 0.08 * amp : 0), player.yaw, sw * 0.035 * amp);
      const breath = (1 - amp) * Math.sin(t * 1.6);
      lofiLod.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1);
    }
    // the walk swing follows the legs exactly; poses (jump, wave) ease in
    const ease = 1 - Math.exp(-dt * (air || !started ? 9 : 20));
    lofiSwing.value.lerp(armGoal.swing, ease);
    lofiSide.value.lerp(armGoal.side, ease);
    // cameras
    if (view === 'fpp') {
      camera.position.set(player.pos.x, player.y + EYE + Math.abs(sw) * 0.04 * amp, player.pos.z);
      camera.lookAt(_p.set(
        player.pos.x + Math.sin(fppYaw) * Math.cos(fppPitch),
        camera.position.y + Math.sin(fppPitch),
        player.pos.z + Math.cos(fppYaw) * Math.cos(fppPitch)));
    } else if (fun.camHold) {
      fun.camHold(camera); // a minigame frames its own shot
    } else if (follow && started) {
      camera.position.x += player.pos.x - _prev.x;
      camera.position.z += player.pos.z - _prev.z;
      controls.target.set(player.pos.x, 1.3 + player.y * 0.6, player.pos.z);
    }
  }

  // warm glows: the tree star, the Coding Cave's portal, and a soft fill on Lofi
  const starLight = new THREE.PointLight(0xffd27a, 4, 9, 1.6);
  starLight.position.fromArray(anchors.tree);
  const fire = new THREE.PointLight(0x7fd0ff, 16, 11, 1.5);
  fire.position.fromArray(anchors.cave);
  const treeGlow = new THREE.PointLight(0xffb870, 2, 6, 1.5);
  treeGlow.position.set(anchors.tree[0], 1.2, anchors.tree[2] + 2.4);
  scene.add(starLight, fire, treeGlow);

  // ---------------------------------------------------------------- snow
  // Falling snow animated entirely in the vertex shader: each flake wraps
  // around a box that follows the camera, so the CPU does nothing per frame.
  const SNOW = 7000;
  const seeds = new Float32Array(SNOW * 3);
  for (let i = 0; i < SNOW * 3; i++) seeds[i] = Math.random();
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const snowUniforms = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uScale: { value: innerHeight / 2 } };
  const snow = new THREE.Points(snowGeo, new THREE.ShaderMaterial({
    uniforms: snowUniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float uT, uScale; uniform vec3 uCam;
      const vec3 BOX = vec3(44.0, 16.0, 44.0);
      void main() {
        vec3 s = position;
        vec3 p;
        p.y = mod(s.y * BOX.y - uT * (0.45 + s.x * 0.35), BOX.y);
        p.x = s.x * BOX.x + sin(uT * 0.6 + s.z * 6.28) * 0.4;
        p.z = s.z * BOX.z + cos(uT * 0.5 + s.x * 6.28) * 0.3;
        p.xz = uCam.xz + mod(p.xz - uCam.xz + BOX.xz * 0.5, BOX.xz) - BOX.xz * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (0.05 + s.y * 0.05) * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(0.96, 0.98, 1.0, smoothstep(0.5, 0.15, d) * 0.9);
      }`,
  }));
  snow.frustumCulled = false;
  scene.add(snow);

  // ---------------------------------------------------------------- post
  // the scene is drawn into a 4x multisampled target, so thin things (fences, rails, sleepers,
  // poles, string lights) don't crawl and blink as the camera moves, and bloom has no flickering
  // sub-pixel highlights to flare up. The rides draw through the same composer.
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: COARSE ? 2 : 4 }));
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.45, 0.4, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    snowUniforms.uScale.value = innerHeight / 2;
  });

  // ---------------------------------------------------------------- audio
  // Cozy Frequency (PghNerd) lofi loop. Browsers only allow sound after a user
  // gesture, so it starts on the first tap; the ♪ button toggles it and the
  // choice is remembered in this browser.
  const music = new Audio('/audio/music-den.mp3');
  music.loop = true;
  music.volume = 0.45;
  const click = new Audio('/audio/sfx-click.mp3');
  let musicOn = true;
  try { musicOn = localStorage.getItem('lofi-music') !== 'off'; } catch {}
  const musicBtn = document.getElementById('music');
  // during the Flurry Parade the radio switches to Fablefly's IT'S SNOWTIME
  const paradeMusic = new Audio('/audio/music-game.mp3');
  paradeMusic.loop = true;
  paradeMusic.volume = 0.5;
  let paradeOn = false;
  // on the Water Express the radio changes for the desert (Tarush Singhal's Desert Theme), loaded only on the first ride
  let tourMusic = null, tourOn = false;
  const syncMusic = () => {
    musicBtn.textContent = musicOn ? '♪ Music on' : '♪ Music off';
    const on = tourOn ? tourMusic : paradeOn ? paradeMusic : music;
    for (const m of [music, paradeMusic, tourMusic]) if (m && m !== on) m.pause();
    if (musicOn) on.play().catch(() => {});
    else on.pause();
  };
  const setTourMusic = (on) => {
    if (on && !tourMusic) { tourMusic = new Audio('/audio/music-desert.mp3'); tourMusic.loop = true; tourMusic.volume = 0.5; }
    tourOn = on;
    if (on) tourMusic.currentTime = 0;
    syncMusic();
  };
  const setParadeMusic = (on) => {
    paradeOn = on;
    if (on) paradeMusic.currentTime = 0;
    syncMusic();
  };
  musicBtn.textContent = musicOn ? '♪ Music on' : '♪ Music off';
  musicBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    musicOn = !musicOn;
    try { localStorage.setItem('lofi-music', musicOn ? 'on' : 'off'); } catch {}
    click.currentTime = 0;
    click.play().catch(() => {});
    syncMusic();
  });
  addEventListener('pointerdown', () => { if (musicOn) music.play().catch(() => {}); }, { once: true });

  // ---------------------------------------------------------------- loop
  const clock = new THREE.Clock();
  let lastT = null;
  // ---------------------------------------------------------------- penguins
  // ZaddyFi's rig-ready penguin (CC0): one InstancedMesh per body part, posed
  // in code every frame. Walkers waddle (body rolls, feet step, flippers held
  // out), sliders belly-slide round the rink, idlers look about and flap.
  const penguins = await (async () => {
    const src = (await loadGLB('animals/penguin.glb')).scene;
    const list = world.penguins, N = list.length;
    const body = src.getObjectByName('penguin__body');
    const parts = [];
    src.traverse((o) => {
      if (!o.isMesh) return;
      const inst = new THREE.InstancedMesh(o.geometry, o.material, N);
      inst.castShadow = inst.receiveShadow = true;
      inst.frustumCulled = false;
      scene.add(inst);
      parts.push({ name: o.name.replace('penguin__', ''), inst, offset: o.position.clone() });
    });
    // routes: cumulative lengths for walking at constant speed
    for (const p of list) if (p.route) {
      p.cum = [0];
      p.route.forEach((a, i) => { const b = p.route[(i + 1) % p.route.length]; p.cum.push(p.cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); });
    }
    const at = (p, s) => {
      const L = p.cum[p.cum.length - 1];
      s = ((s % L) + L) % L;
      let i = 0;
      while (p.cum[i + 1] < s) i++;
      const a = p.route[i], b = p.route[(i + 1) % p.route.length], f = (s - p.cum[i]) / (p.cum[i + 1] - p.cum[i]);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    const root = new THREE.Matrix4(), bodyM = new THREE.Matrix4(), partM = new THREE.Matrix4(), tmp = new THREE.Matrix4();
    const pose = { roll: 0, pitch: 0, bob: 0, legs: 0, flap: 0, head: 0, headUp: 0 };
    return {
      update(t) {
        list.forEach((p, n) => {
          let x, z, yaw, y = 0, slide = false, hidden = false;
          pose.roll = pose.pitch = pose.bob = pose.legs = pose.head = pose.headUp = 0;
          pose.flap = 0.12;
          const marching = p.act === 'parade' ? fun.shows.slot('penguin', p.slot) : null;
          if (p.act === 'parade' && !marching) { hidden = true; x = z = yaw = 0; }
          else if (p.act === 'walk' || marching) {
            let s;
            if (marching) ({ x, z, yaw, d: s } = marching);
            else {
              s = t * p.speed - p.gap;
              [x, z] = at(p, s);
              const [ax, az] = at(p, s + 0.5);
              yaw = Math.atan2(ax - x, az - z);
            }
            const w = s * (7 / Math.sqrt(p.scale / 0.4)); // little legs step faster
            pose.roll = Math.sin(w) * 0.2;
            pose.legs = Math.sin(w) * 0.55;
            pose.bob = Math.abs(Math.cos(w)) * 0.05;
            pose.flap = 0.35 + Math.abs(Math.sin(w)) * 0.15;
            pose.head = Math.sin(s * 0.7 + n) * 0.25;
          } else if (p.act === 'slide') {
            const a = t * p.speed / ((p.radius[0] + p.radius[1]) / 2) + p.phase;
            x = p.center[0] + Math.cos(a) * p.radius[0];
            z = p.center[1] + Math.sin(a) * p.radius[1];
            yaw = Math.atan2(-Math.sin(a) * p.radius[0], Math.cos(a) * p.radius[1]);
            y = 0.06;
            slide = true;
            pose.flap = 1.05 + Math.sin(t * 3 + n) * 0.1;
            pose.legs = -0.5;
            pose.headUp = -1.1;
          } else {
            [x, z] = p.pos;
            yaw = Math.atan2(p.look[0] - x, p.look[1] - z) + Math.sin(t * 0.4 + n * 2) * 0.3;
            const flapK = Math.max(0, Math.sin(t * 1.7 + n * 1.9)) ** 6;
            pose.flap = 0.12 + flapK * 0.9 * (0.6 + 0.4 * Math.sin(t * 22));
            pose.bob = flapK * 0.06;
            pose.head = Math.sin(t * 0.9 + n) * 0.5;
            pose.headUp = Math.sin(t * 0.5 + n) * 0.15;
          }
          root.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, yaw, 0)), _s.setScalar(hidden ? 0 : p.scale));
          // a slider lies on its belly: pivot the whole bird forward at its middle
          if (slide) root.multiply(tmp.makeTranslation(0, 0.42, 0)).multiply(tmp.makeRotationX(1.45)).multiply(tmp.makeTranslation(0, -0.8, 0));
          bodyM.copy(root).multiply(tmp.makeTranslation(body.position.x, body.position.y + pose.bob, body.position.z)).multiply(tmp.makeRotationFromEuler(_e.set(pose.pitch, 0, pose.roll)));
          for (const { name, inst, offset } of parts) {
            if (name === 'body') { inst.setMatrixAt(n, bodyM); continue; }
            // every other part hangs off the body at its joint
            partM.copy(bodyM).multiply(tmp.makeTranslation(offset.x, offset.y, offset.z));
            if (name === 'wing_l') partM.multiply(tmp.makeRotationZ(pose.flap));
            else if (name === 'wing_r') partM.multiply(tmp.makeRotationZ(-pose.flap));
            else if (name === 'leg_l') partM.multiply(tmp.makeRotationX(pose.legs));
            else if (name === 'leg_r') partM.multiply(tmp.makeRotationX(slide ? pose.legs : -pose.legs));
            else if (name === 'head') partM.multiply(tmp.makeRotationFromEuler(_e.set(pose.headUp, pose.head, 0)));
            inst.setMatrixAt(n, partM);
          }
        });
        for (const { inst } of parts) inst.instanceMatrix.needsUpdate = true;
      },
    };
  })();

  // ---------------------------------------------------------------- in-game HUD
  // Quest log (light the well, find the twelve Glow Drops, visit every land),
  // a north-up minimap that follows Lofi, the area banner, the [E] prompt and
  // toasts. Progress is kept in this browser only.
  const hud = (() => {
    const SAVE_KEY = 'lofiglow.save.v1';
    const save = { well: false, drops: [], lands: [] };
    let guideAt = null; // where the guide (src/game/fun/guide.js) points, marked on the minimap
    let othersAt = []; // the other players (src/game/fun/presence.js): [x, z, hue]
    try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch {}
    const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };
    const $ = (id) => document.getElementById(id);
    const questEl = $('quest'), mapWrap = $('mapWrap'), areaEl = $('areaTag'), bannerEl = $('banner'), promptEl = $('prompt'), toastEl = $('toast');
    const LANDS = world.lands, DROPS = world.drops;

    const now = new Date(), first = new Date(now.getFullYear(), 11, 13), day = Math.floor((now - first) / 864e5);
    questEl.querySelector('.day').textContent = day >= 0 && day < 12 ? `DAY ${day + 1} OF 12 · FLURRY` : '12 DAYS OF FLURRY';
    const renderQuest = (ping) => {
      const rows = { qWell: [save.well, ''], qDrops: [save.drops.length === DROPS.length, `${save.drops.length}/${DROPS.length}`], qLands: [save.lands.length === LANDS.length, `${save.lands.length}/${LANDS.length}`] };
      for (const [id, [done, n]] of Object.entries(rows)) {
        const li = $(id);
        li.classList.toggle('done', done);
        if (n) li.querySelector('.n').textContent = n;
        if (id === ping) { li.classList.remove('ping'); void li.offsetWidth; li.classList.add('ping'); }
      }
    };
    renderQuest();

    let toastTimer = 0;
    // on a phone the E key is the USE button
    const touchWords = COARSE ? (s) => s.replace(/\bpress E\b/g, 'tap USE').replace(/\bPress E\b/g, 'Tap USE') : (s) => s;
    const toast = (who, html, secs = 4) => {
      toastEl.querySelector('.who').textContent = who;
      toastEl.querySelector('.body').innerHTML = touchWords(html);
      toastEl.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.add('hidden'), secs * 1000);
    };

    // ------------------------------------------------ glow drops
    const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: 0xbff0ff, toneMapped: false }), DROPS.length);
    gems.frustumCulled = false;
    scene.add(gems);
    const halos = DROPS.map(([x, y, z]) => {
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0x5fd0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      h.position.set(x, y, z);
      scene.add(h);
      return h;
    });
    const popped = new Map(); // drop index -> time collected, for the pop animation

    // ------------------------------------------------ minimap
    // the static map is drawn once at PX pixels per metre; each frame copies
    // the part round Lofi into the round frame and adds the live markers
    const PX = 4.2, X0 = -46, Z0 = -30, W = 92, H = 164; // the whole valley, Arena District included
    const base = document.createElement('canvas');
    base.width = W * PX;
    base.height = H * PX;
    {
      const g = base.getContext('2d');
      const X = (x) => (x - X0) * PX, Z = (z) => (z - Z0) * PX;
      // the hills all round, the valley floor, the ice mountain in the north
      g.fillStyle = '#cfdcea';
      g.fillRect(0, 0, base.width, base.height);
      g.fillStyle = '#f2f7fc';
      g.beginPath();
      world.valley.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.fill();
      g.fillStyle = '#a8bdd3';
      g.fillRect(X(-12), 0, 24 * PX, Z(world.cliffZ));
      g.fillStyle = '#6f87a3';
      g.fillRect(X(world.cave.x - world.cave.width / 2), Z(world.cliffZ - world.cave.depth), world.cave.width * PX, world.cave.depth * PX);
      const ZONE_FILL = { rink: '#c4ecff', pen: '#ead9bd', snowball: '#ffffff', candy: '#ffd6ec' };
      for (const [k, [x0, z0, x1, z1]] of Object.entries(world.zones)) {
        g.fillStyle = ZONE_FILL[k] || '#fff';
        g.fillRect(X(x0), Z(z0), (x1 - x0) * PX, (z1 - z0) * PX);
      }
      // race track
      const { center: [rcx, rcz], half, radius, width } = world.race;
      g.strokeStyle = '#d7e3ef';
      g.lineWidth = width * PX;
      g.beginPath();
      g.moveTo(X(rcx - half), Z(rcz - radius));
      g.lineTo(X(rcx + half), Z(rcz - radius));
      g.arc(X(rcx + half), Z(rcz), radius * PX, -Math.PI / 2, Math.PI / 2);
      g.lineTo(X(rcx - half), Z(rcz + radius));
      g.arc(X(rcx - half), Z(rcz), radius * PX, Math.PI / 2, Math.PI * 1.5);
      g.stroke();
      // paths
      g.strokeStyle = g.fillStyle = '#dcc7a2';
      g.lineCap = g.lineJoin = 'round';
      for (const { pts, w } of world.paths) {
        if (pts.length === 2 && pts[0][0] === pts[1][0] && pts[0][1] === pts[1][1]) {
          g.beginPath(); g.arc(X(pts[0][0]), Z(pts[0][1]), w * PX, 0, Math.PI * 2); g.fill();
          continue;
        }
        g.lineWidth = w * 2 * PX;
        g.beginPath();
        pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
        g.stroke();
      }
      g.beginPath();
      g.arc(X(0), Z(0), world.plaza.radius * PX, 0, Math.PI * 2);
      g.fill();
      // the coaster
      g.strokeStyle = '#8a96a8';
      g.lineWidth = 2;
      g.setLineDash([4, 3]);
      g.beginPath();
      world.coaster.forEach(([x, , z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.closePath();
      g.stroke();
      g.setLineDash([]);
      // pines (only the ones on the valley floor)
      const PINE = { snow_pine_large: 1, snow_pine_medium: 0.8, snow_pine_small: 0.55 };
      for (const p of world.props) {
        const r = PINE[p.model];
        if (!r) continue;
        g.fillStyle = '#5f9c7c';
        g.beginPath(); g.arc(X(p.pos[0]), Z(p.pos[2]), r * p.scale * PX, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#7fb898';
        g.beginPath(); g.arc(X(p.pos[0]) - 1, Z(p.pos[2]) - 1, r * p.scale * PX * 0.55, 0, Math.PI * 2); g.fill();
      }
      // cabins
      for (const { pos: [x, z], rot, half: [hw, hd] } of world.cabins) {
        g.save();
        g.translate(X(x), Z(z));
        g.rotate(-rot);
        g.fillStyle = '#9a5f36';
        g.fillRect(-hw * PX, -hd * PX, hw * 2 * PX, hd * 2 * PX);
        g.fillStyle = '#fff';
        g.fillRect(-hw * PX + 2, -hd * PX + 2, hw * 2 * PX - 4, hd * PX - 3);
        g.restore();
      }
      // landmarks: the tree, the statue, the grandstand, the coaster station
      const dot = (x, z, r, c) => { g.fillStyle = '#1b2336'; g.beginPath(); g.arc(X(x), Z(z), r + 2, 0, Math.PI * 2); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(X(x), Z(z), r, 0, Math.PI * 2); g.fill(); };
      dot(anchors.tree[0], anchors.tree[2], 6, '#2aa860');
      dot(world.santa.pos[0], world.santa.pos[1], 6, '#e0283a');
      const gs = world.grandstand;
      g.fillStyle = '#9a4ae0';
      g.fillRect(X(gs.x0), Z(gs.z - gs.tiers * gs.step[1]), (gs.x1 - gs.x0) * PX, gs.tiers * gs.step[1] * PX);
      const st = world.station;
      g.fillStyle = '#e0a050';
      g.fillRect(X(st.x0), Z(st.z), (st.x1 - st.x0) * PX, 2.4 * PX);
    }
    const mapEl = $('minimap'), mg = mapEl.getContext('2d');
    const MS = mapEl.width, ZOOM = 1.35; // ~30 m across
    function drawMap(t) {
      const px = player.pos.x, pz = player.pos.z;
      mg.setTransform(1, 0, 0, 1, 0, 0);
      mg.fillStyle = '#dfe8f2';
      mg.fillRect(0, 0, MS, MS);
      mg.setTransform(ZOOM, 0, 0, ZOOM, MS / 2 - (px - X0) * PX * ZOOM, MS / 2 - (pz - Z0) * PX * ZOOM);
      mg.imageSmoothingEnabled = false;
      mg.drawImage(base, 0, 0);
      const X = (x) => (x - X0) * PX, Z = (z) => (z - Z0) * PX;
      // the well: a pulsing water-blue beacon until it is lit, then steady gold
      const [wx, wz] = world.well, pulse = 0.5 + 0.5 * Math.sin(t * 4);
      mg.fillStyle = '#1b2336';
      mg.beginPath(); mg.arc(X(wx), Z(wz), 7, 0, Math.PI * 2); mg.fill();
      mg.fillStyle = save.well ? '#ffd25a' : '#5fd0ff';
      mg.beginPath(); mg.arc(X(wx), Z(wz), 5, 0, Math.PI * 2); mg.fill();
      if (!save.well) {
        mg.strokeStyle = `rgba(95, 208, 255, ${1 - pulse})`;
        mg.lineWidth = 2;
        mg.beginPath(); mg.arc(X(wx), Z(wz), 7 + pulse * 10, 0, Math.PI * 2); mg.stroke();
      }
      // glow drops still out there
      DROPS.forEach(([x, , z], i) => {
        if (save.drops.includes(i)) return;
        const k = 3.2 + Math.sin(t * 5 + i) * 0.8;
        mg.fillStyle = '#1b2336';
        mg.beginPath(); mg.moveTo(X(x), Z(z) - k - 2); mg.lineTo(X(x) + k + 2, Z(z)); mg.lineTo(X(x), Z(z) + k + 2); mg.lineTo(X(x) - k - 2, Z(z)); mg.fill();
        mg.fillStyle = '#8fe8ff';
        mg.beginPath(); mg.moveTo(X(x), Z(z) - k); mg.lineTo(X(x) + k, Z(z)); mg.lineTo(X(x), Z(z) + k); mg.lineTo(X(x) - k, Z(z)); mg.fill();
      });
      // the other players: a dot each, in their colour
      for (const [ox, oz, hue] of othersAt) {
        mg.fillStyle = '#1b2336';
        mg.beginPath(); mg.arc(X(ox), Z(oz), 5.5, 0, Math.PI * 2); mg.fill();
        mg.fillStyle = `hsl(${Math.round(hue * 360)}, 70%, 70%)`;
        mg.beginPath(); mg.arc(X(ox), Z(oz), 3.8, 0, Math.PI * 2); mg.fill();
      }
      // the guide's target: a gold star with a pulsing ring, pinned to the
      // rim of the map when it's further away than the map shows
      if (guideAt) {
        let dx = (guideAt[0] - px) * PX * ZOOM, dz = (guideAt[1] - pz) * PX * ZOOM;
        const rim = MS / 2 - 14, d = Math.hypot(dx, dz);
        if (d > rim) { dx *= rim / d; dz *= rim / d; }
        const gx = MS / 2 + dx, gz = MS / 2 + dz, r = 7;
        mg.setTransform(1, 0, 0, 1, 0, 0);
        mg.strokeStyle = `rgba(255, 210, 90, ${1 - pulse})`;
        mg.lineWidth = 3;
        mg.beginPath(); mg.arc(gx, gz, 8 + pulse * 10, 0, Math.PI * 2); mg.stroke();
        const star = (rr) => {
          mg.beginPath();
          for (let k = 0; k < 10; k++) {
            const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? rr * 0.45 : rr;
            mg.lineTo(gx + Math.cos(a) * q, gz + Math.sin(a) * q);
          }
          mg.closePath(); mg.fill();
        };
        mg.fillStyle = '#1b2336'; star(r + 3);
        mg.fillStyle = '#ffd25a'; star(r);
      }
      // Lofi: an arrow pointing where he walks
      mg.setTransform(1, 0, 0, 1, MS / 2, MS / 2);
      mg.rotate(Math.atan2(Math.cos(player.yaw), Math.sin(player.yaw)));
      mg.fillStyle = '#1b2336';
      mg.beginPath(); mg.moveTo(11, 0); mg.lineTo(-7, 8); mg.lineTo(-3, 0); mg.lineTo(-7, -8); mg.closePath(); mg.fill();
      mg.fillStyle = '#ffffff';
      mg.beginPath(); mg.moveTo(7, 0); mg.lineTo(-4, 5); mg.lineTo(-1, 0); mg.lineTo(-4, -5); mg.closePath(); mg.fill();
      // north
      mg.setTransform(1, 0, 0, 1, 0, 0);
      mg.font = '700 13px "Pixelify Sans", monospace';
      mg.textAlign = 'center';
      mg.fillStyle = '#1b2336';
      mg.fillText('N', MS / 2, 16);
    }

    // ------------------------------------------------ areas
    const areaAt = (x, z) => {
      let best = null;
      for (const l of LANDS) if (Math.hypot(x - l.center[0], z - l.center[1]) < l.r && (!best || l.r < best.r)) best = l;
      if (best) return best;
      if (Math.abs(Math.hypot(x, z) - world.ring.radius) < world.ring.w + 0.8) return { id: 'loop', name: 'Flurry Loop' };
      if (Math.hypot(x, z) < world.ring.radius) return LANDS.find((l) => l.id === 'plaza'); // the lawn round the plaza
      return { id: 'woods', name: 'Snowy Woods' };
    };
    let area = null, candidate = null, since = 0, bannerTimer = 0;
    const banner = (name, isNew) => {
      bannerEl.querySelector('.name').textContent = name;
      bannerEl.querySelector('.tag').style.visibility = isNew ? 'visible' : 'hidden';
      bannerEl.classList.add('show');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), 2600);
    };

    // ------------------------------------------------ things to use
    // [E] works on whatever usable thing is nearest: the well, the minigames,
    // the shop, the daily gift. label() returns the prompt, or null when
    // it can't be used right now.
    const usable = [];
    let near = null;
    const interact = (it) => usable.push(it);
    addEventListener('keydown', (e) => { if (started && e.code === 'KeyE' && !e.repeat && near) near.act(); });

    // ------------------------------------------------ the well
    if (save.well) wellBeacon.light(true);
    const DONATE = 'https://donate.lofifoundation.com/';
    interact({
      pos: world.well, r: 3.4,
      // once lit here, the well offers its on-chain side (src/game/fun/onchain.js): light it on Sui, then donate
      label: () => (save.well ? fun.onchain?.well().label ?? 'Visit Lofi Foundation ↗' : 'Light the Well of Light'),
      act() {
        if (save.well) { const w = fun.onchain?.well(); if (w) w.act(); else window.open(DONATE, '_blank', 'noopener'); return; }
        save.well = true;
        store();
        wellBeacon.light();
        sfx('sfx-rare');
        renderQuest('qWell');
        fun.fireworks.show([world.well[0], world.well[1] - 6], 6);
        fun.economy.earn(20, [world.well[0], 2.4, world.well[1]]);
        toast('THE WELL OF LIGHT IS GLOWING', 'Every light in Lofiland stands for clean water. <b>Lofi Foundation</b> has built <b>12 wells</b> for 25,000+ people so far.', 6);
      },
    });

    let shown = true, mapTick = 0;
    return {
      toast, interact, areaAt,
      progress: () => save,
      guideAt: (p) => { guideAt = p; },
      othersAt: (list) => { othersAt = list; },
      show(on) {
        shown = on;
        for (const el of [questEl, mapWrap, areaEl]) el.classList.toggle('hidden', !on);
        if (!on) promptEl.classList.add('hidden');
      },
      update(t, dt) {
        // drops spin and bob; a collected one pops up and shrinks away
        DROPS.forEach(([x, y, z], i) => {
          let k = 1, lift = 0;
          if (save.drops.includes(i)) {
            const p = popped.has(i) ? (t - popped.get(i)) / 0.6 : 1;
            k = Math.max(0, 1 - p);
            lift = p * 1.2;
          }
          _p.set(x, y + Math.sin(t * 2 + i) * 0.12 + lift, z);
          gems.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e.set(0, t * 1.8 + i, 0)), _s.set(k, k * 1.35, k)));
          halos[i].position.copy(_p);
          halos[i].scale.setScalar((1.1 + Math.sin(t * 3 + i) * 0.15) * k + 0.001);
          halos[i].material.opacity = 0.7 * k;
        });
        gems.instanceMatrix.needsUpdate = true;
        if (!started || !shown) return;

        const { x, z } = player.pos;
        DROPS.forEach(([dx, dy, dz], i) => {
          if (save.drops.includes(i) || Math.hypot(x - dx, z - dz) > 1 || player.y > dy + 0.8) return;
          save.drops.push(i);
          popped.set(i, t);
          store();
          renderQuest('qDrops');
          if (save.drops.length === DROPS.length) { sfx('sfx-victory'); toast('ALL GLOW DROPS FOUND', 'All of Lofiland is shining. Thank you for lighting up the Flurry! ✦', 6); }
          else sfx('sfx-item');
        });

        // area banner, after standing in a new area for a moment
        const a = areaAt(x, z);
        if (a.id !== candidate) { candidate = a.id; since = t; }
        if (a.id !== area?.id && t - since > 0.35) {
          area = a;
          areaEl.textContent = a.name;
          if (LANDS.includes(a)) {
            const isNew = !save.lands.includes(a.id);
            if (isNew) { save.lands.push(a.id); store(); renderQuest('qLands'); sfx('sfx-click'); }
            banner(a.name, isNew);
          }
        }

        // the [E] prompt for the nearest usable thing
        near = null;
        let best = Infinity, text = null;
        if (!fun.lock.move)
          for (const it of usable) {
            const d = Math.hypot(x - it.pos[0], z - it.pos[1]);
            if (d > it.r || d >= best) continue;
            const l = it.label();
            if (l) { near = it; best = d; text = l; }
          }
        if (near) promptEl.querySelector('span').textContent = text;
        promptEl.classList.toggle('hidden', !near);

        if ((mapTick++ & 1) === 0) drawMap(t); // 30 fps is plenty for the map
      },
    };
  })();

  // ---------------------------------------------------------------- the fun
  // snowflakes, minigames, parade and fireworks, shop, chatty friends (src/game/fun)
  const fun = createFun({
    THREE, scene, camera, controls, renderer, composer, renderPass, world, player, lofi, lofiLod, rigLofi, STRIDE, festival, sources, santaGltf, crowd, loadGLB, parseGLB: (buf) => gltfLoader.parseAsync(buf, '/models/'),
    lofiModel: (name) => setLofiModel(name), // a one-of-one's own body (the Zeues Yeti: the Big Top guardian's)
    toast: hud.toast, interact: hud.interact, progress: hud.progress, guideAt: hud.guideAt, othersAt: hud.othersAt,
    canvas: renderer.domElement,
    addCollider: (x, z, r, bx = x, bz = z) => colliders.push([x, z, bx, bz, r]), // a post, or a wall from (x, z) to (bx, bz)
    isStarted: () => started, isFpp: () => view === 'fpp', cameraBehind: () => cameraBehind(),
    wellPulse: () => wellBeacon.pulse(),
    music: { parade: setParadeMusic, tour: setTourMusic },
  });

  setupTouch(); // a joystick and buttons on phones and tablets

  // the prologue's cinematic (Lofi coding, then BREAKING NEWS on his TV)
  const director = createDirector({ camera, fun, THREE, scene }); // ?director: HUD off, camera tour, ride autopilot
  const cinematic = createCinematic({ THREE, renderer, renderPass, scene, camera, lofiGltf, sources, lofiSwing, lofiSide, loadGLB });

  // ?debug exposes the player and the fun state on window.__dbg
  if (new URLSearchParams(location.search).has('debug')) window.__dbg = { player, keys, fun, festival, camera, cinematic, renderer, scene, sun, composer };

  // ?t=12 starts the animations 12 s in (handy for screenshots)
  const T_OFFSET = +(new URLSearchParams(location.search).get('t') || 0);
  const statsEl = new URLSearchParams(location.search).has('stats') ? document.getElementById('stats') : null;
  let frames = 0, lastStats = performance.now();
  renderer.info.autoReset = false;

  // Adaptive resolution: on a slower machine the render resolution steps down
  // (never below 80% of a CSS pixel) until the frame rate holds near 60, and
  // creeps back up when there's room. Models, shadows and effects stay the
  // same; only the pixel count changes, and only as much as needed.
  const PR_MAX = COARSE ? 1 : Math.min(1.25, devicePixelRatio), PR_MIN = Math.min(PR_MAX, COARSE ? 0.7 : 0.8);
  let pr = PR_MAX, adaptT = performance.now(), adaptFrames = 0, goodSecs = 0, lastDrop = 0, slowSecs = 0, lightShadows = COARSE, drops = 0;
  const warmUntil = performance.now() + 8000; // the first seconds compile shaders and stream models: they say nothing about speed
  const setPR = (v) => {
    pr = v;
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    composer.setSize(innerWidth, innerHeight);
  };
  const adapt = () => {
    adaptFrames++;
    const now = performance.now(), span = now - adaptT;
    if (span < 1000) return;
    const fps = (adaptFrames * 1000) / span;
    adaptT = now;
    adaptFrames = 0;
    if (document.hidden || span > 3000 || now < warmUntil) return; // a backgrounded tab, or the warm-up, says nothing about speed
    // at the lowest resolution and still slow: a lighter shadow map is the one thing left to trade
    if (fps < 45 && pr <= PR_MIN && !lightShadows && ++slowSecs >= 4) { lightShadows = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    // a resolution change shows as a blink, so it changes rarely: down when it must, up only after
    // a long smooth stretch, and never up again once it has had to come down twice
    if (fps < 50 && pr > PR_MIN) { setPR(Math.max(PR_MIN, pr - (fps < 40 ? 0.25 : 0.15))); lastDrop = now; goodSecs = 0; drops++; }
    else if (fps > 58 && pr < PR_MAX && drops < 2) { if (++goodSecs >= (now - lastDrop < 60000 ? 20 : 10)) { setPR(Math.min(PR_MAX, pr + 0.1)); goodSecs = 0; } }
    else goodSecs = 0;
  };
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime() + T_OFFSET;
    const dt = Math.min(0.05, Math.max(0, t - (lastT ?? t)));
    lastT = t;
    // seated at a Lofi Arcade cabinet its screen fills the view: the Den waits, saving the battery
    if (fun.arcade?.open || fun.rideRuntime?.active || fun.university?.active) { fun.presence?.update(t, dt); return; } // (a ride draws its own world)
    // keep the sun's shadow box centred on what the camera is looking at
    const focus = fun.camFocus || (!started ? START_SHOT.focus : view === 'fpp' || fun.camHold ? player.pos : controls.target); // a minigame camera follows Lofi's spot; the director tour, its shot; the title holds still so its shadows don't jump
    aimSun(focus.x, focus.z);
    festival.update(t, dt);
    oni.update(t);
    devilBooth.update(t);
    twinkle.value = t;
    clouds.rotation.y = t * 0.004;

    // Lofi: slow breathing and an occasional glance around
    director?.update(dt);
    updatePlayer(dt, t);
    statue.update(t);
    wellBeacon.update(t, dt);
    penguins.update(t);
    hud.update(t, dt);
    fun.update(t, dt);

    fire.intensity = 16 + Math.sin(t * 1.9) * 2;

    snowUniforms.uT.value = t;
    snowUniforms.uCam.value.copy(camera.position);
    animateCrowd(t);
    animateFlags(t);
    animateSmoke(t);
    animateFlyer(t);
    billboard.update(t);

    if (view === 'tpp' && !fun.camHold) controls.update(); // first person (and minigames) drive the camera themselves
    if (view === 'tpp' && !fun.camHold) fun.afterCamera?.(); // e.g. the Big Top keeps the camera under its canvas
    renderer.info.reset(); // count every pass of the frame (shadows, scene, bloom)
    cinematic.render(t); // while the prologue's cinematic plays it swaps in its own set
    composer.render();
    adapt();
    // ?stats shows the frame cost in the corner
    if (statsEl && (frames++ % 30 === 0)) {
      const { calls, triangles } = renderer.info.render;
      statsEl.textContent = ` · ${calls} draw calls · ${(triangles / 1000).toFixed(0)}k tris · ${(1 / Math.max(1e-3, (performance.now() - lastStats) / 30000)).toFixed(0)} fps`;
      lastStats = performance.now();
    }
  });
  // ---------------------------------------------------------------- title screen
  // PRESS ENTER -> menu (that first press also unlocks audio) -> START.
  // Up/Down or hover moves the cursor, Enter/click selects, Esc closes a box.
  const startEl = document.getElementById('start'), hudEl = document.getElementById('hud');
  const pressEl = document.getElementById('press'), menuEl = document.getElementById('menu');
  const dialogEl = document.getElementById('dialog');
  if (COARSE) pressEl.textContent = 'TAP TO START'; // no Enter key on a phone
  const items = [...menuEl.querySelectorAll('button')];
  const sfx = (name) => { const a = new Audio(`/audio/${name}.mp3`); a.volume = 0.6; a.play().catch(() => {}); };
  let menuOpen = false, sel = 0;
  const now = new Date(), first = new Date(now.getFullYear(), 11, 13);
  const dayIdx = Math.floor((now - first) / 864e5);
  // the event runs Dec 13-24; before it starts, show the dates rather than a countdown
  document.querySelector('.ribbon').textContent = dayIdx < 0 ? '✦ 12 DAYS OF FLURRY · DEC 13–24 ✦' : dayIdx < 12 ? `✦ DAY ${dayIdx + 1} OF 12 ✦` : '✦ THANK YOU, FLURRY ✦';
  const PAGES = {
    well: ['LOFI FOUNDATION', true, `Lofi woke up to a warming world with one wish: <b>clean water for everyone</b>. Every light on the <b>Well of Light</b> in the middle of Lofiland stands for clean water, and the Well sends in-game donations straight to Lofi Foundation's own address. The game never holds the funds.
      <div class="stats"><div><b>~$250K</b>raised</div><div><b>12</b>water wells (+2 nearly done)</div><div><b>25,000+</b>people with clean water</div></div>
      <a class="pxbtn" href="https://donate.lofifoundation.com/" target="_blank" rel="noopener">💧 DONATE NOW ↗</a>
      <div class="small">Lofi's well in Indonesia, built with <b>Komodo Water</b> (who added public bathrooms beside it), has passed its pump test and is getting its solar panels; next, a well in <b>Benin</b>. "A lot of talk about RWAs in 2026. Let's start talking about <b>RWI</b>, real world impact, in 2027." (@eyezenhour)</div>
      <div class="small">Figures from lofifoundation.com and @eyezenhour (Nov-Dec 2026). Playing is free on Sui testnet; a gift from inside the park is real SUI on Sui mainnet, sent from your own wallet to the Foundation's published address.</div>`],
    how: ['HOW TO PLAY', false, `<div class="how">
      <div><h5>1 · Start at Santa Plaza</h5>Follow the <b>gold arrow</b>: the bar at the top shows your next step and how far it is, and the star on the minimap marks the spot.</div>
      <div><h5>2 · Light the Well of Light</h5>The Well in the middle of Lofiland. Every light stands for clean water from <b>Lofi Foundation</b>, and every player's light moves the whole park to its next milestone.</div>
      <div><h5>3 · Ride the seven cave rides</h5>Seven caves in the hills: Walrus Fishing, Cave Tycoon, Yeti Kart, SUI Surfers, Mystic Dungeon, Jeet Escape and the Coding Cave. Walk into a portal, or <kbd>G</kbd> for the Ride Pass.</div>
      <div><h5>4 · Study at Lofi University</h5>Through the stone gate between the Ice Rink and the Reindeer Stable: ten departments with lessons, experiments you control and a quiz each. Ten seals and you graduate. <kbd>M</kbd> lists the departments, <kbd>G</kbd> puts on your gown.</div>
      <div><h5>5 · The Arena District</h5>Past the stage: the <b>Lofi Arcade</b> (sit at a cabinet with <kbd>E</kbd>), the <b>Giant Claw</b>, community arenas and the <b>Lofi Big Top</b> with all of Lofi's world inside.</div>
      <div><h5>6 · Ride the Water Express</h5>The steam train in the north bay runs through the cliff to the wells Lofi Foundation builds: Umerkot's H2O Wheels and the Lofi × Tayaba solar facility from the Foundation's own photos, then the village wells. Board with <kbd>E</kbd> on the platform.</div>
      <div><h5>7 · The park</h5>Ride the Devil's Drop coaster and the Glow Wheel, play the minigames, catch the <b>Flurry Parade</b> and the fireworks, and hunt the twelve <b>Glow Drops</b>. Today's <b>Lucky Ride</b> (picked on chain by Sui's random beacon) pays double ❄.</div>
      <div><h5>8 · Snowflakes ❄</h5>Earn them in every game and on the paths. Spend them on hats at the <b>Gift Shop</b>; open the daily gift by its door.</div>
      <div><h5>9 · Your Mystic Yeti</h5>Hold a <b>Mystic Yeti</b> (in your wallet or a kiosk) and Lofi becomes it: open the <b>Mystic Wardrobe</b> with <kbd>Y</kbd> to pick which one, or try a demo wallet from the judges' guide.</div>
      <div class="wide"><h5>10 · Keep it on Sui (optional)</h5>Open the Sui panel and <b>play as a guest</b> (one click, no wallet), or connect any Sui wallet that supports testnet; Slush signs in with Google. <b>Gas is on us.</b> Post your scores (every run is replayed before it's signed; boards show .sui names), collect soulbound keepsakes, open your own Cave Tycoon mine and give to Lofi Foundation (the one thing on mainnet: real SUI, straight to the Foundation, priced in dollars by DeepBook). $LOFI holders get a gold aura and the Golden Flurry Beanie. The videotron beside the Well of Light shows what Lofi Foundation has received on Sui, live.</div>
      <div class="wide keys"><kbd>W A S D</kbd> walk · <kbd>SHIFT</kbd> run · <kbd>SPACE</kbd> jump · <kbd>E</kbd> use · <kbd>V</kbd> first / third person · <kbd>G</kbd> Ride Pass · <kbd>TAB</kbd> Lofiland Pass · <kbd>Y</kbd> Mystic Wardrobe · <kbd>T</kbd> quick chat and invite a friend · <kbd>K</kbd> share · <kbd>ESC</kbd> leave a ride or a game. On a phone: the joystick and buttons.</div>
    </div>`],
    credits: ['CREDITS', false, `Made for <b>CLAY Hackathon III</b> on Sui. Lofi the Yeti is a brand of Lofi The Yeti Corp.; this is a fan-made entry.<br />
      Props, buildings and penguins: ZaddyFi, Makovice, Kenney (CC0) · The Water Express: Quaternius and Kenney (CC0), its crossing by Jair Trejo (CC-BY 3.0), its photos by Lofi Foundation × Tayaba · Music: PghNerd, Fablefly, Tarush Singhal (the desert) · Sound: Spaceyyy, Anipixels.`],
  };
  const select = (k, quiet) => { sel = (k + items.length) % items.length; items.forEach((b, i) => b.classList.toggle('sel', i === sel)); if (!quiet) sfx('sfx-click'); };
  const openDialog = (key) => {
    const [who, water, html] = PAGES[key];
    dialogEl.querySelector('.who').textContent = who;
    dialogEl.querySelector('.who').classList.toggle('water', water);
    dialogEl.querySelector('.body').innerHTML = html;
    dialogEl.classList.remove('hidden');
    menuEl.classList.add('hidden');
    bubbleEl.classList.add('hidden');
    sfx('sfx-item');
  };
  const closeDialog = () => { if (dialogEl.classList.contains('hidden')) return false; dialogEl.classList.add('hidden'); menuEl.classList.remove('hidden'); bubbleEl.classList.remove('hidden'); return true; };
  const openMenu = () => {
    if (menuOpen) return;
    menuOpen = true;
    pressEl.classList.add('hidden');
    menuEl.classList.remove('hidden');
    sfx('sfx-start');
    if (musicOn) music.play().catch(() => {});
  };
  const begin = () => {
    if (started) return;
    started = true;
    bubbleEl.classList.add('hidden');
    fun.milestones.showSign(true); // the Well's milestone sign is for play, not the title screen
    // face the well, so the first thing you see is the job: light it
    player.yaw = Math.atan2(world.well[0] - player.pos.x, world.well[1] - player.pos.z);
    startEl.classList.add('hidden');
    hudEl.classList.remove('hidden');
    document.body.classList.add('playing'); // the touch controls come up now, not over the title screen
    // on a phone, go full screen and hold landscape where the browser allows it (Android; iOS asks with the #rotate card)
    if (COARSE && !document.fullscreenElement)
      document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    hud.show(true);
    fun.show(true);
    setTimeout(() => hudEl.classList.add('dim'), 15000); // the controls fade once you've had a go
    musicBtn.classList.remove('hidden');
    follow = true;
    cameraBehind();
    sfx('sfx-victory');
    if (musicOn) music.play().catch(() => {});
  };
  // the prologue plays once, between the first PRESS ENTER and the menu, and
  // again from the menu; the title screen steps aside while it runs
  const PROLOGUE_KEY = 'lofiglow.prologue.v1';
  let prologueOn = false;
  const runPrologue = async () => {
    if (prologueOn) return;
    prologueOn = true;
    startEl.classList.add('hidden');
    bubbleEl.classList.add('hidden');
    music.pause();
    try {
      await playPrologue({ musicOn, cinematic });
      try { localStorage.setItem(PROLOGUE_KEY, '1'); } catch {}
    } catch (e) { console.error(e); } // the title comes back whatever happens
    prologueOn = false;
    startEl.classList.remove('hidden');
    bubbleEl.classList.remove('hidden');
    if (menuOpen) { if (musicOn) music.play().catch(() => {}); } else openMenu();
  };
  const enterTitle = () => {
    let seen = false;
    try { seen = !!localStorage.getItem(PROLOGUE_KEY); } catch {}
    if (seen) openMenu();
    else runPrologue();
  };
  const act = (i) => { const a = items[i].dataset.act; if (a === 'play') begin(); else if (a === 'prologue') runPrologue(); else openDialog(a); };
  items.forEach((b, i) => {
    b.addEventListener('mouseenter', () => i !== sel && select(i));
    b.addEventListener('click', (e) => { e.stopPropagation(); select(i, true); act(i); });
  });
  pressEl.addEventListener('click', (e) => { e.stopPropagation(); if (!prologueOn) enterTitle(); });
  dialogEl.addEventListener('click', (e) => { if (e.target.closest('a')) return; e.stopPropagation(); closeDialog(); });
  startEl.addEventListener('click', () => { if (!menuOpen && !prologueOn) enterTitle(); });
  addEventListener('keydown', (e) => {
    if (started || prologueOn) return;
    if (!menuOpen) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); enterTitle(); } return; }
    if (e.code === 'Escape' || ((e.code === 'Enter' || e.code === 'Space') && closeDialog())) { closeDialog(); return; }
    if (!dialogEl.classList.contains('hidden')) return;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); select(sel + 1); }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); select(sel - 1); }
    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); act(sel); }
  });
  window.__loading?.done();
  // ?judge skips the prologue and the menu: the Den, and a card of one-click stops (src/game/judge.js)
  if (!started && new URLSearchParams(location.search).has('judge')) {
    begin();
    createJudge({ ctx: { player, world, toast: hud.toast, cameraBehind }, fun, director, deployment: DEPLOYMENT });
  }
  if (started) {
    document.body.classList.add('playing');
    startEl.remove();
    bubbleEl.remove();
    fun.show(true);
  } else {
    hudEl.classList.add('hidden');
    hud.show(false);
    fun.show(false);
    musicBtn.classList.add('hidden');
    player.pos.copy(START_SHOT.lofi);
    setTimeout(() => { startEl.classList.remove('hidden'); bubbleEl.classList.remove('hidden'); }, 500);
  }
  document.body.dataset.ready = '1';
}
