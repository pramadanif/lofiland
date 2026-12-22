// Yeti Kart, the ride: the Glacier Raceway, a snowy circuit in a valley of
// ice walls and pines under the mountains. Lofi drives a red kart against
// five Mystic Yetis; the camera chases from behind, drifts throw sparks and
// boosts flare. The rules are in rules.js; this draws them and runs the HUD.
// Friends in the same race (../party.js) drive here too, live, in karts of
// their own colour: company to chase, who can't bump you.
import game, { TRACK, ROAD, PADS, RIVALS, LAPS, NP, dirAt } from './rules.js';
import { kartShop } from './kart.js';
import { mateYeti, mateColor, mateTag } from '../party.js';

export { game };

const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
let fansMesh = null;

export function mount(ctx, { el, sfx, fun, party }) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd3f5);
  scene.fog = new THREE.Fog(0xcfe8f8, 60, 230);
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.4, 400);
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...o });
  const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const style = document.createElement('style');
  document.head.append(style);
  const P = TRACK.pts;

  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x8aa0b8, 1.4));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.8);
  sun.position.set(40, 80, 20);
  scene.add(sun);

  // ------------------------------------------------ the ground, the road, the kerbs
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), flat(0xf2f7fd, { roughness: 1 }));
  ground.position.set(40, -0.02, 10);
  scene.add(ground);
  {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#6f7d92'; g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'; g.fillRect((i * 37) % 64, (i * 53) % 128, 2, 2); }
    g.fillStyle = '#eef4ff'; g.fillRect(30, 0, 4, 64); // the dashed centre line
    g.fillStyle = '#ffffff'; g.fillRect(2, 0, 3, 128); g.fillRect(59, 0, 3, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.NearestFilter;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= NP; i++) {
      const p = P[i % NP], d = dirAt(i % NP), v = TRACK.len[i] / 8;
      pos.push(p[0] + d[1] * ROAD, 0.02, p[1] - d[0] * ROAD, p[0] - d[1] * ROAD, 0.02, p[1] + d[0] * ROAD);
      uv.push(0, v, 1, v);
      if (i < NP) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide })));
  }
  // red and white kerbs along both edges
  {
    const kerbs = [];
    for (let i = 0; i < NP; i += 1) for (const sd of [-1, 1]) {
      const p = P[i], d = dirAt(i);
      kerbs.push([p[0] + d[1] * (ROAD + 0.5) * sd, p[1] - d[0] * (ROAD + 0.5) * sd, Math.atan2(d[0], d[1]), i % 2]);
    }
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.22, 3.2), flat(0xffffff), kerbs.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
    kerbs.forEach(([x, z, a, alt], k) => { M.compose(new THREE.Vector3(x, 0.11, z), Q.setFromAxisAngle(Y, a), new THREE.Vector3(1, 1, 1)); mesh.setMatrixAt(k, M); mesh.setColorAt(k, col.setHex(alt ? 0xe0283a : 0xffffff)); });
    scene.add(mesh);
  }
  // boost pads: glowing chevrons across the road
  {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(40,140,255,0.55)'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#bff6ff'; g.lineWidth = 12; g.lineJoin = 'round';
    for (const y of [30, 70, 110]) { g.beginPath(); g.moveTo(20, y); g.lineTo(64, y - 30); g.lineTo(108, y); g.stroke(); }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    for (const i of PADS) {
      const p = P[i], d = dirAt(i);
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 1.2, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
      pad.position.set(p[0], 0.05, p[1]);
      pad.rotation.y = Math.atan2(d[0], d[1]) + Math.PI;
      scene.add(pad);
    }
  }
  // the start: a chequered line and an arch with the banner
  {
    const p = P[0], d = dirAt(0), yaw = Math.atan2(d[0], d[1]);
    const c = document.createElement('canvas');
    c.width = 64; c.height = 16;
    const g = c.getContext('2d');
    for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 4, y * 4, 4, 4); }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex }));
    line.position.set(p[0], 0.04, p[1]);
    line.rotation.y = yaw;
    scene.add(line);
    const arch = new THREE.Group();
    arch.position.set(p[0], 0, p[1]);
    arch.rotation.y = yaw;
    for (const sd of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7, 0.8), flat(0xe0283a)); post.position.set(sd * (ROAD + 1.2), 3.5, 0); arch.add(post); }
    const b = document.createElement('canvas');
    b.width = 1024; b.height = 160;
    const bg = b.getContext('2d');
    bg.fillStyle = '#1b2336'; bg.fillRect(0, 0, 1024, 160);
    bg.fillStyle = '#ffd25a'; bg.fillRect(0, 0, 1024, 12); bg.fillRect(0, 148, 1024, 12);
    bg.font = '104px "Lilita One", sans-serif'; bg.textAlign = 'center'; bg.textBaseline = 'middle';
    bg.lineWidth = 14; bg.strokeStyle = '#0b1022'; bg.strokeText('YETI KART', 512, 84); bg.fillStyle = '#fff'; bg.fillText('YETI KART', 512, 84);
    const btex = new THREE.CanvasTexture(b);
    btex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2 + 3, 2.3), new THREE.MeshBasicMaterial({ map: btex, toneMapped: false }));
    banner.position.y = 6.4;
    const back = banner.clone(); // one for each side, so it reads the right way round from both
    back.rotation.y = Math.PI;
    arch.add(banner, back);
    scene.add(arch);
  }
  // pines, ice boulders and the glacier walls round the valley
  {
    const rand = (() => { let a = 11; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
    const far = (x, z) => { let m = Infinity; for (let i = 0; i < NP; i += 2) { const dx = P[i][0] - x, dz = P[i][1] - z; m = Math.min(m, dx * dx + dz * dz); } return Math.sqrt(m); };
    const pines = [], rocks = [];
    for (let k = 0; k < 700 && pines.length < 220; k++) {
      const x = -60 + rand() * 200, z = -110 + rand() * 230, d = far(x, z);
      if (d < ROAD + 6) continue;
      if (d < 26 && rand() < 0.7) continue;
      (rand() < 0.82 ? pines : rocks).push([x, z, 0.8 + rand() * 0.9, rand() * 6]);
    }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    const trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.3, 1.6, 5), flat(0x6a4a2a), pines.length);
    const leafM = new THREE.InstancedMesh(new THREE.ConeGeometry(1.8, 4.6, 6), flat(0x2f6a50), pines.length);
    const capM = new THREE.InstancedMesh(new THREE.ConeGeometry(1.0, 1.6, 6), flat(0xf4f8ff), pines.length);
    pines.forEach(([x, z, s, a], k) => {
      M.compose(new THREE.Vector3(x, 0.8 * s, z), Q.setFromAxisAngle(Y, a), new THREE.Vector3(s, s, s)); trunkM.setMatrixAt(k, M);
      M.compose(new THREE.Vector3(x, 3.6 * s, z), Q, new THREE.Vector3(s, s, s)); leafM.setMatrixAt(k, M);
      M.compose(new THREE.Vector3(x, 5.6 * s, z), Q, new THREE.Vector3(s, s, s)); capM.setMatrixAt(k, M);
    });
    const rockM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.3, 0), flat(0xbfe2f6, { roughness: 0.3 }), Math.max(1, rocks.length));
    rocks.forEach(([x, z, s, a], k) => { M.compose(new THREE.Vector3(x, 0.6 * s, z), Q.setFromAxisAngle(Y, a), new THREE.Vector3(s * 1.2, s, s)); rockM.setMatrixAt(k, M); });
    scene.add(trunkM, leafM, capM, rockM);
    // the glacier: big blocks of ice in a ring, and mountains beyond
    const ice = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), flat(0xcfeaff, { roughness: 0.25, emissive: 0x16384d }), 70);
    for (let k = 0; k < 70; k++) {
      const a = (k / 70) * Math.PI * 2, r = 135 + rand() * 20, h = 14 + rand() * 22;
      M.compose(new THREE.Vector3(35 + Math.sin(a) * r, h / 2, 5 + Math.cos(a) * r * 1.1), Q.setFromAxisAngle(Y, a), new THREE.Vector3(18 + rand() * 10, h, 10));
      ice.setMatrixAt(k, M);
    }
    scene.add(ice);
    const mtn = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), flat(0xdfeefa), 18);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, r = 210, h = 60 + rand() * 50;
      M.compose(new THREE.Vector3(35 + Math.sin(a) * r, h / 2, 5 + Math.cos(a) * r), Q.identity(), new THREE.Vector3(55, h, 55));
      mtn.setMatrixAt(k, M);
    }
    scene.add(mtn);
  }

  // ------------------------------------------------ trackside: snowbanks, flags, a grandstand, ice arches
  {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const banks = [], flags = [];
    for (let i = 0; i < NP; i++) {
      const p = P[i], d = dirAt(i), yaw = Math.atan2(d[0], d[1]);
      for (const sd of [-1, 1]) banks.push([p[0] + d[1] * (ROAD + 1.9) * sd, p[1] - d[0] * (ROAD + 1.9) * sd, yaw, 0.6 + ((i * 7 + (sd > 0 ? 3 : 0)) % 5) * 0.12]);
      if (i % 6 === 0) flags.push([p[0] + d[1] * (ROAD + 3.2), p[1] - d[0] * (ROAD + 3.2), yaw, i]);
    }
    const bankM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1, 3.4), flat(0xf8fbff, { roughness: 1 }), banks.length);
    banks.forEach(([x, z, a, h], k) => { M.compose(new THREE.Vector3(x, h / 2, z), Q.setFromAxisAngle(Y, a), new THREE.Vector3(1, h, 1)); bankM.setMatrixAt(k, M); });
    scene.add(bankM);
    const poleM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 5), flat(0x1b2336), flags.length);
    const flagM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.9, 1.4), flat(0xffffff), flags.length);
    const FLAG = ['#e0283a', '#9a5ce0', '#2aa860', '#ff7ab8', '#ff8a2a', '#ffd25a', '#4fb3ff'];
    flags.forEach(([x, z, a, i], k) => {
      M.compose(new THREE.Vector3(x, 2, z), Q.identity(), new THREE.Vector3(1, 1, 1)); poleM.setMatrixAt(k, M);
      M.compose(new THREE.Vector3(x, 3.5, z + 0), Q.setFromAxisAngle(Y, a), new THREE.Vector3(1, 1, 1)); flagM.setMatrixAt(k, M);
      flagM.setColorAt(k, col.set(FLAG[k % FLAG.length]));
    });
    scene.add(poleM, flagM);
    // the grandstand by the start, packed with little voxel fans
    const s0 = P[4], d0 = dirAt(4), out = [-d0[1], d0[0]];
    const stand = new THREE.Group();
    stand.position.set(s0[0] + out[0] * (ROAD + 8), 0, s0[1] + out[1] * (ROAD + 8));
    stand.rotation.y = Math.atan2(-out[0], -out[1]);
    for (let r = 0; r < 4; r++) { const step = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 1.6), flat(0x3a4a6a)); step.position.set(0, 0.3 + r * 0.6, -r * 1.6); stand.add(step); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.3, 7), flat(0xe0283a));
    roof.position.set(0, 5, -2.4);
    stand.add(roof);
    const fans = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), flat(0xffffff), 64);
    for (let k = 0; k < 64; k++) {
      const r = k % 4, c = Math.floor(k / 4);
      M.compose(new THREE.Vector3(-7.4 + c * 0.95, 1.0 + r * 0.6, -r * 1.6 + 0.2), Q.identity(), new THREE.Vector3(1, 1, 1));
      fans.setMatrixAt(k, M);
      fans.setColorAt(k, col.setHSL((k * 0.137) % 1, 0.5, 0.75));
    }
    stand.add(fans);
    fansMesh = fans;
    scene.add(stand);
    // ice arches over the road with strings of lights
    for (const i of [Math.floor(NP * 0.3), Math.floor(NP * 0.62), Math.floor(NP * 0.88)]) {
      const p = P[i], d = dirAt(i);
      const arch = new THREE.Group();
      arch.position.set(p[0], 0, p[1]);
      arch.rotation.y = Math.atan2(d[0], d[1]);
      for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6, 1.2), flat(0xcfeaff, { roughness: 0.2, emissive: 0x16384d })); leg.position.set(sd * (ROAD + 1), 3, 0); arch.add(leg); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(ROAD * 2 + 3.4, 1, 1.2), flat(0xcfeaff, { roughness: 0.2, emissive: 0x16384d }));
      top.position.y = 6.3;
      arch.add(top);
      const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 4), glow(0xffffff), 14);
      for (let k = 0; k < 14; k++) { M.makeTranslation(-ROAD - 1 + (k / 13) * (ROAD * 2 + 2), 5.7, 0.62); bulbs.setMatrixAt(k, M); bulbs.setColorAt(k, col.set(['#ffd25a', '#ff7ab8', '#7fe8ff'][k % 3])); }
      arch.add(bulbs);
      scene.add(arch);
    }
  }
  // snow falling round the camera
  const SNOW = 400;
  const snowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(SNOW * 3), 3));
  const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85, depthWrite: false }));
  snowPts.frustumCulled = false;
  scene.add(snowPts);
  const flakes = Array.from({ length: SNOW }, () => [Math.random() * 40 - 20, Math.random() * 14, Math.random() * 40 - 20, 1 + Math.random()]);

  // ------------------------------------------------ karts
  const build = kartShop(THREE);
  function buildKart(color, number, accent) {
    const k = build(color, number, accent);
    scene.add(k.g);
    return { ...k, driverColor: color };
  }
  const me = buildKart('#e0283a', 1);
  const rivals = RIVALS.map((r, i) => buildKart(r.color, i + 2, r.color === '#ffd25a' ? 0xe0283a : 0xffffff));
  ctx.loadGLB('lofi.glb').then((g) => { const l = g.scene.clone(true); l.scale.setScalar(0.76); l.position.set(0, 0.42, -0.4); me.body.add(l); ctx.dressLofi?.(l); }).catch(() => {});
  ctx.loadGLB('lofi_far.glb').then((g) => {
    rivals.forEach((k) => {
      const l = g.scene.clone(true);
      const tint = new THREE.Color(k.driverColor).lerp(new THREE.Color(0xffffff), 0.45);
      l.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ color: tint, vertexColors: !!o.geometry.attributes.color, roughness: 0.85 }); });
      l.scale.setScalar(0.76);
      l.position.set(0, 0.42, -0.4);
      k.body.add(l);
    });
  }).catch(() => {});
  // ------------------------------------------------ friends in the race
  // each tells the others [race tick, x, z, heading x, z, speed, drift, boost, lap, track index, finish tick] ten times
  // a second; their kart is drawn a moment behind, between two reports, so it glides however the messages arrive
  const LAG = 170, friends = new Map(); // id -> { k, yeti, tag, log, n, side }
  const slotOf = (id) => [...party.mates.keys(), fun.presence.id].sort().indexOf(id);
  const updateFriends = (dt, t, s) => {
    const now = performance.now(), me0 = slotOf(fun.presence.id);
    for (const [id, f] of friends) if (!party.mates.has(id)) { scene.remove(f.k.g); friends.delete(id); }
    for (const [id, m] of party.mates) {
      let f = friends.get(id);
      if (!f) {
        const k = buildKart(`#${mateColor(THREE, m).getHexString()}`, 10 + (parseInt(id.slice(0, 5), 36) % 90)), yeti = mateYeti(ctx, m), tag = mateTag(ctx, m, 2);
        yeti.scale.setScalar(0.76);
        yeti.position.set(0, 0.42, -0.4);
        tag.position.y = 2.5;
        k.body.add(yeti);
        k.g.add(tag);
        f = { k, yeti, log: [], n: 0, side: 0 };
        friends.set(id, f);
      }
      if (!m.d) f.log.length = 0;
      else if (m.n !== f.n) { f.n = m.n; if (f.log.length && m.d[0] < f.log.at(-1).d[0]) f.log.length = 0; f.log.push({ at: now, d: m.d }); if (f.log.length > 8) f.log.shift(); }
      const last = f.log.at(-1);
      f.k.g.visible = !!last && now - last.at < 4000;
      if (!f.k.g.visible) continue;
      const when = now - LAG;
      let i = f.log.length - 1;
      while (i > 0 && f.log[i - 1].at > when) i--;
      const b = f.log[i], a = f.log[i - 1] || b, w = b === a ? 1 : Math.min(1, Math.max(0, (when - a.at) / (b.at - a.at)));
      const mix = (n) => a.d[n] + (b.d[n] - a.d[n]) * w;
      const v = mix(5), over = when > b.at ? Math.min(0.25, (when - b.at) / 1000) : 0; // a late message: roll on a little
      let x = mix(1) + b.d[3] * v * over, z = mix(2) + b.d[4] * v * over;
      const h = [mix(3), mix(4)], hl = Math.hypot(h[0], h[1]) || 1;
      // everyone's rules start them in the same spot on the grid: side by side there, and never one kart inside another
      const p = s.p, rx = -p.h[1], rz = p.h[0], dx = x - p.x, dz = z - p.z;
      const rank = slotOf(id) - me0, far = dx * p.h[0] + dz * p.h[1], lat = dx * rx + dz * rz;
      const near = far < 0 ? Math.min(1, Math.max(0, (9 + far) / 3)) : Math.max(0, 1 - far / 3.4); // (behind you, clear of the camera too)
      const room = 2.3 * near * (b.d[0] < 60 ? 1 + (Math.abs(rank) + 1) % 2 : 1);
      const want = Math.abs(lat) < room ? (Math.abs(lat) > 0.3 ? Math.sign(lat) : Math.sign(rank)) * room - lat : 0;
      f.side += (want - f.side) * (b.d[0] < 5 ? 1 : 1 - Math.exp(-dt * 6));
      const row = Math.floor((Math.abs(rank) - 1) / 2) * 4.5 * Math.max(0, 1 - b.d[0] / 240); // a full grid: the rest in rows behind
      x += rx * f.side - p.h[0] * row; z += rz * f.side - p.h[1] * row;
      place(f.k, x, z, [h[0] / hl, h[1] / hl], v, t, b.d[6], dt);
      f.k.flame.visible = b.d[7] > 0;
      f.k.flame.scale.setScalar(0.8 + Math.random() * 0.5);
      f.yeti.userData.tick(t);
      f.at = [x, z];
    }
  };

  // drift sparks
  const SPARK = 120;
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), glow(0xffffff), SPARK);
  sparks.frustumCulled = false;
  scene.add(sparks);
  const sp = Array.from({ length: SPARK }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), life: 0 }));
  let spI = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), col = new THREE.Color();

  // ------------------------------------------------ the HUD
  style.textContent = `
    #ride .yk-place { position: absolute; left: 22px; top: 18px; font-family: 'Lilita One', sans-serif; font-size: 64px; line-height: 1; color: #fff; -webkit-text-stroke: 9px #0b1022; paint-order: stroke fill; text-shadow: 5px 5px 0 #0b1022; }
    #ride .yk-place small { font-size: 26px; color: #ffd25a; margin-left: 6px; }
    #ride .yk-lap { position: absolute; left: 24px; top: 92px; padding: 4px 12px; font-family: 'Lilita One', sans-serif; font-size: 20px; background: rgba(11,16,34,.82); border: 2px solid #0b1022; border-radius: 10px; box-shadow: 0 0 0 2px #e0283a; }
    #ride .yk-map { position: absolute; right: 16px; top: 64px; width: 170px; height: 170px; background: rgba(11,16,34,.78); border: 2px solid #0b1022; border-radius: 16px; box-shadow: 0 0 0 2px #3b4d7c; }
    #ride .yk-dash { position: absolute; right: 20px; bottom: 22px; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    #ride .yk-speed { font-family: 'Lilita One', sans-serif; font-size: 54px; line-height: 1; color: #fff; -webkit-text-stroke: 8px #0b1022; paint-order: stroke fill; }
    #ride .yk-speed small { font-size: 18px; color: #a9b8d8; margin-left: 4px; }
    #ride .yk-drift { width: 200px; height: 14px; border-radius: 99px; background: #0b1022; border: 2px solid #0b1022; overflow: hidden; }
    #ride .yk-drift i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #4fb3ff, #ff9a3a 60%, #c85aff); }
    #ride .yk-lights { position: absolute; left: 50%; top: 22%; transform: translateX(-50%); display: flex; gap: 14px; padding: 12px 16px; background: #141c33; border: 3px solid #0b1022; border-radius: 18px; box-shadow: 0 0 0 3px #e0283a; }
    #ride .yk-lights.hidden { display: none; }
    #ride .yk-lights i { width: 44px; height: 44px; border-radius: 50%; background: #3a1418; border: 3px solid #0b1022; }
    #ride .yk-lights i.on { background: #ff3a4a; box-shadow: 0 0 22px #ff3a4a; }
    #ride .yk-lights.go i { background: #3aff7a; box-shadow: 0 0 22px #3aff7a; }
    #ride .yk-msg { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); font-family: 'Lilita One', sans-serif; font-size: 64px; color: #fff; -webkit-text-stroke: 9px #0b1022; paint-order: stroke fill; text-shadow: 5px 5px 0 #0b1022; opacity: 0; pointer-events: none; white-space: nowrap; }
    #ride .yk-msg.on { opacity: 1; animation: rpIn .3s; }
    #ride .yk-msg.title { color: #ffd25a; font-size: clamp(48px, 9vw, 96px); }
    #ride .yk-hint { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); padding: 7px 16px; font-weight: 800; font-size: 15px; background: rgba(11,16,34,.75); border-radius: 99px; white-space: nowrap; }
    #ride .yk-hint kbd { font-family: var(--pix); font-size: 10px; padding: 1px 5px; background: #fff; color: #1b2336; border-radius: 3px; margin-right: 4px; }
    @media (max-width: 700px) { #ride .yk-map { width: 120px; height: 120px; } #ride .yk-place { font-size: 46px; } }
  `;
  el.innerHTML = `
    <div class="yk-place">6<small>th</small></div>
    <div class="yk-lap">LAP 1/${LAPS}</div>
    <canvas class="yk-map" width="340" height="340"></canvas>
    <div class="yk-dash"><div class="yk-speed">0<small>km/h</small></div><div class="yk-drift"><i></i></div></div>
    <div class="yk-lights hidden"><i></i><i></i><i></i></div>
    <div class="yk-msg"></div>
    <div class="yk-hint"></div>`;
  const q = (s) => el.querySelector(s);
  const placeEl = q('.yk-place'), lapEl = q('.yk-lap'), mapC = q('.yk-map'), mg = mapC.getContext('2d'), speedEl = q('.yk-speed'), driftEl = q('.yk-drift i'), lights = q('.yk-lights'), msg = q('.yk-msg'), hint = q('.yk-hint');
  // the minimap: the track outline, drawn once
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of P) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minZ = Math.min(minZ, p[1]); maxZ = Math.max(maxZ, p[1]); }
  const sc = 280 / Math.max(maxX - minX, maxZ - minZ), mx = (x) => 30 + (x - minX) * sc, mz = (z) => 310 - (z - minZ) * sc;
  const drawMap = (s) => {
    mg.clearRect(0, 0, 340, 340);
    mg.lineJoin = 'round';
    for (const [w, c] of [[22, '#0b1022'], [14, '#6f7d92']]) {
      mg.strokeStyle = c; mg.lineWidth = w; mg.beginPath();
      P.forEach((p, i) => (i ? mg.lineTo(mx(p[0]), mz(p[1])) : mg.moveTo(mx(p[0]), mz(p[1]))));
      mg.closePath(); mg.stroke();
    }
    if (!s) return;
    s.rivals.forEach((r, k) => { mg.fillStyle = RIVALS[k].color; mg.beginPath(); mg.arc(mx(r.x), mz(r.z), 9, 0, 7); mg.fill(); });
    for (const [id, f] of friends) if (f.k.g.visible && f.at) { mg.fillStyle = `#${mateColor(THREE, party.mates.get(id)).getHexString()}`; mg.strokeStyle = '#fff'; mg.lineWidth = 4; mg.beginPath(); mg.arc(mx(f.at[0]), mz(f.at[1]), 10, 0, 7); mg.fill(); mg.stroke(); }
    mg.fillStyle = '#fff'; mg.strokeStyle = '#e0283a'; mg.lineWidth = 5; mg.beginPath(); mg.arc(mx(s.p.x), mz(s.p.z), 12, 0, 7); mg.fill(); mg.stroke();
  };
  drawMap(null);
  const flash = (text, color = '#fff', ms = 1100) => { msg.textContent = text; msg.style.color = color; msg.className = 'yk-msg on'; clearTimeout(flash.t); flash.t = setTimeout(() => (msg.className = 'yk-msg'), ms); };

  function event(e, s) {
    if (e === 'go') { sfx.fanfare(); lights.classList.add('go'); setTimeout(() => lights.classList.add('hidden'), 700); flash('GO!', '#3aff7a', 700); }
    if (e === 'drift') sfx.whoosh();
    if (e === 'turbo') { sfx.goldChime(); flash('TURBO!', '#7fe8ff', 600); }
    if (e === 'pad') sfx.whoosh();
    if (e === 'lap') { sfx.chime(); flash(s.p.lap === LAPS - 1 ? 'FINAL LAP!' : `LAP ${s.p.lap + 1}`, '#ffd25a'); }
    if (e === 'bump') sfx.thud();
    if (e === 'finish') { sfx.fanfare(); flash(`FINISH! ${ORD[s.place - 1]}`, s.place === 1 ? '#ffd25a' : '#fff', 2600); }
    if (e === 'timeout') flash('TIME!', '#ff7a8a', 2000);
  }

  const place = (k, x, z, h, v, t, drift, dt = 0) => {
    const yaw = Math.atan2(h[0], h[1]);
    k.g.position.set(x, 0, z);
    k.g.rotation.y = yaw + drift;
    // the front wheels point into the bend, the body leans out of it and hums with the engine
    if (dt > 0) {
      const d = k.yaw === null ? 0 : Math.atan2(Math.sin(yaw - k.yaw), Math.cos(yaw - k.yaw)) / dt;
      k.turn += (Math.max(-1, Math.min(1, d / 2)) - k.turn) * (1 - Math.exp(-dt * 9));
    }
    k.yaw = yaw;
    for (const s of k.steer) s.rotation.y = k.turn * 0.45 - drift;
    k.body.rotation.z = k.turn * Math.min(1, Math.abs(v) / 20) * 0.07;
    k.body.position.y = Math.sin(t * 38 + x) * 0.006 + Math.max(0, Math.sin(t * 11 + z)) * Math.min(1, Math.abs(v) / 26) * 0.018;
    for (const w of k.wheels) w.rotation.x += (v * dt) / w.userData.r;
  };
  const camPos = new THREE.Vector3(), camAim = new THREE.Vector3();
  let fovKick = 0, lastLight = -1, mapT = 0;

  return {
    scene, camera,
    intro() {
      flash('YETI KART', '#ffd25a', 99999);
      msg.className = 'yk-msg title on';
      hint.innerHTML = '<kbd>SPACE</kbd> start the race · <kbd>ESC</kbd> leave';
      const s0 = game.create(() => 0.5);
      place(me, s0.p.x, s0.p.z, s0.p.h, 0, 0, 0);
      s0.rivals.forEach((r, k) => place(rivals[k], r.x, r.z, r.h, 0, 0, 0));
      camPos.set(s0.p.x - s0.p.h[0] * 9, 4, s0.p.z - s0.p.h[1] * 9);
    },
    start(s) {
      if (s) camPos.set(s.p.x - s.p.h[0] * 7, 2.8, s.p.z - s.p.h[1] * 7);
      msg.className = 'yk-msg';
      lights.className = 'yk-lights';
      lights.querySelectorAll('i').forEach((i) => i.classList.remove('on'));
      lastLight = -1;
      hint.innerHTML = '<kbd>SPACE / ↑</kbd> gas · <kbd>← →</kbd> steer · hold <kbd>X</kbd> into a turn to drift, let go to boost · <kbd>↓</kbd> brake';
    },
    event,
    // for the others in the race
    pack(s) {
      const p = s.p;
      return { every: 100, key: s.finish, d: [s.race, p.x, p.z, p.h[0], p.h[1], p.v, p.drift ? -p.dsign * 0.35 : 0, p.boost > 0 ? 1 : 0, p.lap, p.idx, s.finish] };
    },
    // the friends' own race: finished first by time, then whoever is further round
    standings(s, phase) {
      const run = [];
      if (phase !== 'intro') run.push({ id: null, lap: s.p.lap, idx: s.p.idx, done: s.finish, out: !s.finish && s.done });
      for (const [id, m] of party.mates) if (m.d) run.push({ id, lap: m.d[8], idx: m.d[9], done: m.d[10], out: !m.d[10] && m.st !== 'play' });
      if (!run.some((r) => r.id)) return null;
      const far = (r) => (r.done ? 1e9 - r.done : r.out ? -1e9 : r.lap * NP + r.idx);
      return run.sort((a, b) => far(b) - far(a)).map((r, i) => ({ id: r.id, text: r.done ? `${ORD[i]} · ${(r.done / 60).toFixed(2)} s` : r.out ? 'didn’t finish' : `${ORD[i]} · lap ${Math.min(LAPS, Math.max(1, r.lap + 1))}` }));
    },
    summary(s) {
      return `<p class="rr-line">${s.finish ? `Finished <b>${ORD[s.place - 1]}</b> in ${(s.finish / 60).toFixed(2)} s` : 'Out of time'} · ${LAPS} laps of the Glacier Raceway</p>`;
    },
    update(dt, t, s, phase) {
      const p = s.p;
      const drift = p.drift ? -p.dsign * 0.35 : 0;
      place(me, p.x, p.z, p.h, p.v, t, drift, dt);
      s.rivals.forEach((r, k) => place(rivals[k], r.x, r.z, r.h, r.v, t, 0, dt));
      updateFriends(dt, t, s);
      me.flame.visible = p.boost > 0;
      me.flame.scale.setScalar(0.8 + Math.random() * 0.5);
      // sparks from the back wheels while drifting: blue, then orange, then purple
      if (p.drift && p.v > 8) for (let k = 0; k < 2; k++) {
        const b = sp[spI++ % SPARK];
        const side = k ? 0.8 : -0.8;
        b.p.set(p.x - p.h[0] * 1 + p.h[1] * side, 0.2, p.z - p.h[1] * 1 - p.h[0] * side);
        b.v.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3);
        b.life = 0.35;
        sparks.setColorAt(spI % SPARK, col.setHex(p.charge > 140 ? 0xc85aff : p.charge > 50 ? 0xff9a3a : 0x4fb3ff));
      }
      // a little snow kicked up behind the wheels, more off the road
      if (phase === 'play' && Math.abs(p.v) > 6 && Math.random() < (p.off ? 0.9 : 0.35)) {
        const b = sp[spI++ % SPARK];
        b.p.set(p.x - p.h[0] * 1.3 + (Math.random() - 0.5), 0.2, p.z - p.h[1] * 1.3 + (Math.random() - 0.5));
        b.v.set(-p.h[0] * 2 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 1.5, -p.h[1] * 2 + (Math.random() - 0.5) * 2);
        b.life = 0.45;
        sparks.setColorAt(spI % SPARK, col.setHex(0xeaf6ff));
      }
      for (let i = 0; i < SPARK; i++) {
        const b = sp[i];
        if (b.life <= 0) { M.makeScale(0, 0, 0); sparks.setMatrixAt(i, M); continue; }
        b.life -= dt; b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt);
        M.compose(b.p, Q.identity(), S.setScalar(b.life * 3)); sparks.setMatrixAt(i, M);
      }
      sparks.instanceMatrix.needsUpdate = true;
      if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
      const sa = snowGeo.attributes.position.array;
      flakes.forEach((f, i) => { f[1] -= dt * f[3]; if (f[1] < 0) f[1] = 14; sa[i * 3] = camPos.x + f[0]; sa[i * 3 + 1] = f[1]; sa[i * 3 + 2] = camPos.z + f[2]; });
      snowGeo.attributes.position.needsUpdate = true;
      if (fansMesh) fansMesh.position.y = Math.abs(Math.sin(t * 6)) * 0.12; // the crowd bounces
      // the chase camera
      const behind = phase === 'play' ? 5.4 + Math.min(2.4, p.v * 0.07) : 7.5;
      camPos.lerp(new THREE.Vector3(p.x - p.h[0] * behind, 2.55, p.z - p.h[1] * behind), Math.min(1, dt * 5));
      camAim.set(p.x + p.h[0] * 6, 1.2, p.z + p.h[1] * 6);
      camera.position.copy(camPos);
      camera.lookAt(camAim);
      fovKick += ((p.boost > 0 ? 12 : 0) + Math.max(0, p.v - 15) * 0.4 - fovKick) * Math.min(1, dt * 4);
      camera.fov = 62 + fovKick;
      // the HUD
      if (phase === 'play' && s.phase === 'grid') {
        const n = Math.min(3, Math.floor(s.t / 40) + 1);
        if (n !== lastLight) { lastLight = n; lights.querySelectorAll('i').forEach((i, k) => i.classList.toggle('on', k < n)); sfx.tick(false); }
      }
      placeEl.innerHTML = `${s.place}<small>${ORD[s.place - 1].slice(-2)}</small>`;
      lapEl.textContent = `LAP ${Math.min(LAPS, Math.max(1, p.lap + 1))}/${LAPS}`;
      speedEl.innerHTML = `${Math.round(Math.abs(p.v) * 3.6)}<small>km/h</small>`;
      driftEl.style.width = `${(p.charge / 180) * 100}%`;
      if ((mapT += dt) > 0.066) { mapT = 0; drawMap(s); }
    },
    dispose() {
      style.remove();
      el.innerHTML = '';
      scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); });
    },
  };
}
