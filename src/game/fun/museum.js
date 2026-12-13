// The Lofi Igloo: a giant snow-block igloo at the end of the Arena
// District's avenue, a walk-in museum of everything Lofi. A golden Lofi
// stands in the middle; round the wall, kiosks for each part of the Lofi
// world, every one of them something you can do: swap for $LOFI (with the
// live price), give to Lofi Foundation on chain, see the Mystic Yetis, the
// merch shop, the ambassadors, the CLAY hackathon and the community.
// Links go to Lofi's own pages, as listed on lofitheyeti.com.
import { labelSprite } from './util.js';

const PAIR = '0xd6918afa64d432b84b48088d165b0dda0b7459463a7d66365f7ff890cae22d2d';
const KIOSKS = [
  { key: 'swap', title: '$LOFI', line: 'swap SUI for $LOFI', color: '#ffc83a', label: 'Swap SUI → $LOFI on Aftermath ↗', url: 'https://aftermath.finance/trade?from=SUI&to=LOFI',
    say: 'LOFI launched fair on Cetus, and 1% of every trade funds clean water.' },
  { key: 'chart', title: 'CHART', line: 'the LOFI/SUI pair', color: '#5fc0f0', label: 'See $LOFI on DexScreener ↗', url: `https://dexscreener.com/sui/${PAIR}` },
  { key: 'foundation', title: 'LOFI FOUNDATION', line: 'clean water for everyone', color: '#2c9be0', label: 'Give to Lofi Foundation (on chain)', donate: true,
    say: 'Your gift goes straight to Lofi Foundation\'s address in the same transaction.' },
  { key: 'yetis', title: 'MYSTIC YETIS', line: 'the Lofi NFT collection', color: '#9a5ce0', label: 'See the Mystic Yetis ↗', url: 'https://mysticyetissui.lofitheyeti.com' },
  { key: 'merch', title: 'MERCH', line: 'hoodies, plushies, more', color: '#e0283a', label: 'Visit the Lofi shop ↗', url: 'https://shop.lofitheyeti.com/' },
  { key: 'ambassadors', title: 'AMBASSADORS', line: 'carry the Lofi flag', color: '#2aa860', label: 'Become a Lofi Ambassador ↗', url: 'https://ambassadors.lofitheyeti.com' },
  { key: 'clay', title: 'CLAY HACKATHON', line: 'code like a yeti', color: '#f08a24', label: 'CLAY Hackathon ↗', url: 'https://hackathon.lofitheyeti.com' },
  { key: 'community', title: 'THE FLURRY', line: 'X · Telegram · TikTok', color: '#1b2336', label: 'Join the Flurry on X ↗', url: 'https://x.com/lofitheyeti',
    say: 'Telegram: t.me/LofiOnSui · Instagram and TikTok: @lofitheyeti' },
];

function signTexture(THREE, { title, line, color }, w = 512, h = 192) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1630';
  g.fillRect(0, 0, w, h);
  g.fillStyle = color;
  g.fillRect(0, 0, w, 14);
  g.fillRect(0, h - 14, w, 14);
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  let size = 54;
  g.font = `700 ${size}px "Pixelify Sans", monospace`;
  while (g.measureText(title).width > w - 40 && size > 22) g.font = `700 ${(size -= 2)}px "Pixelify Sans", monospace`;
  g.fillText(title.replace(/fi/g, 'f‌i'), w / 2, h * 0.5);
  g.font = '600 24px "Pixelify Sans", monospace';
  g.fillStyle = '#cfe3ff';
  g.fillText(line.replace(/fi/g, 'f‌i'), w / 2, h * 0.8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, canvas: c };
}

export function createMuseum(ctx, fun) {
  const { THREE, scene, world, player } = ctx;
  const M = world.district?.museum;
  if (!M) return { update() {} };
  const [cx, cz] = M.center, R = M.r;
  const DOOR = Math.PI; // the door faces north (-z), up the avenue
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...o });

  // ------------------------------------------------ the dome: blocks of snow on a hemisphere
  const shell = new THREE.Group();
  scene.add(shell);
  const blocks = [];
  for (let ring = 0; ring < 9; ring++) {
    const lat = (ring / 9) * (Math.PI / 2) * 0.96, r = R * Math.cos(lat), y = R * 0.8 * Math.sin(lat) + 0.3;
    const n = Math.max(6, Math.round((2 * Math.PI * r) / 1.15));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + (ring % 2) * (Math.PI / n);
      // leave the doorway open on the lower rings
      const off = Math.atan2(Math.sin(a - DOOR), Math.cos(a - DOOR));
      if (y < 3 && Math.abs(off) < 0.2) continue;
      blocks.push({ x: cx + Math.sin(a) * r, y, z: cz + Math.cos(a) * r, a, lat });
    }
  }
  const snow = new THREE.InstancedMesh(new THREE.BoxGeometry(1.12, 0.62, 0.55), flat(0xf2f7fd, { roughness: 0.9 }), blocks.length);
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  blocks.forEach((b, k) => {
    Mx.compose(new THREE.Vector3(b.x, b.y, b.z), Q.setFromEuler(E.set(-b.lat, b.a, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    snow.setMatrixAt(k, Mx);
  });
  snow.castShadow = snow.receiveShadow = true;
  shell.add(snow);
  // the entrance tunnel up the avenue, and the sign over it
  const tunnel = new THREE.Group();
  for (let s = 0; s < 4; s++) for (let k = 0; k < 7; k++) {
    const a = (k / 6) * Math.PI, b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.55), flat(0xf2f7fd, { roughness: 0.9 }));
    b.position.set(cx + Math.cos(a) * 1.7, Math.sin(a) * 2.1 + 0.25, cz - R + 0.2 - s * 0.6);
    b.rotation.z = a - Math.PI / 2;
    b.castShadow = true;
    tunnel.add(b);
  }
  shell.add(tunnel);
  const front = signTexture(THREE, { title: 'LOFI IGLOO', line: 'the world of Lofi · walk in', color: '#ffc83a' }, 768, 192);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshBasicMaterial({ map: front.tex, toneMapped: false }));
  sign.position.set(cx, 3.35, cz - R - 1.6);
  sign.rotation.y = Math.PI;
  scene.add(sign);

  // ------------------------------------------------ inside: floor, low wall, lanterns
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 0.1, 40).rotateX(-Math.PI / 2), flat(0xdcecf8, { roughness: 0.35 }));
  floor.position.set(cx, 0.03, cz);
  floor.receiveShadow = true;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.6, 6).rotateX(-Math.PI / 2), flat(0x2c5ea8));
  rug.position.set(cx, 0.04, cz);
  scene.add(floor, rug);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.25, R - 0.25, 1.2, 40, 1, true, DOOR + 0.24, Math.PI * 2 - 0.48), flat(0xe6f0fa, { side: THREE.BackSide }));
  inner.position.set(cx, 0.6, cz);
  scene.add(inner);

  // the golden Lofi in the middle
  ctx.loadGLB('lofi.glb').then((g) => {
    const statue = g.scene.clone(true);
    statue.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshStandardMaterial({ color: 0xffcf40, metalness: 0.25, roughness: 0.32, emissive: 0x7a4f00 }); o.castShadow = true; } });
    statue.scale.multiplyScalar(1.5);
    statue.position.set(cx, 0.9, cz);
    statue.rotation.y = DOOR; // greeting you at the door
    scene.add(statue);
  }).catch(() => {});
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.9, 8), flat(0x1b2336));
  plinth.position.set(cx, 0.45, cz);
  scene.add(plinth);
  const motto = labelSprite(THREE, 'WE ARE ALL LOFI', { w: 4.2 });
  motto.position.set(cx, 5.4, cz);
  scene.add(motto);
  ctx.addCollider?.(cx, cz, 1.4);

  // ------------------------------------------------ the kiosks round the wall
  const kiosks = [];
  KIOSKS.forEach((k, i) => {
    // spread over the wall, leaving the doorway clear
    const a = DOOR + 0.62 + (i / (KIOSKS.length - 1)) * (Math.PI * 2 - 1.24);
    const kx = cx + Math.sin(a) * (R - 1.4), kz = cz + Math.cos(a) * (R - 1.4);
    const g = new THREE.Group();
    g.position.set(kx, 0, kz);
    g.rotation.y = a + Math.PI; // facing the middle
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.7), flat(new THREE.Color(k.color).getHex()));
    base.position.y = 0.45;
    base.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.8), flat(0x1b2336));
    top.position.y = 0.95;
    const t = signTexture(THREE, k);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), new THREE.MeshBasicMaterial({ map: t.tex, toneMapped: false }));
    screen.position.set(0, 1.55, 0.05);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), flat(0x1b2336));
    post.position.set(0, 1.15, -0.05);
    g.add(base, top, screen, post);
    scene.add(g);
    ctx.addCollider?.(kx, kz, 0.75);
    kiosks.push({ ...k, sign: t, screen });
    const toward = [cx + Math.sin(a) * (R - 2.7), cz + Math.cos(a) * (R - 2.7)];
    ctx.interact({
      pos: toward, r: 1.3,
      label: () => k.label,
      act: () => {
        if (k.donate) {
          if (fun.onchain) fun.onchain.donate();
          else window.open('https://donate.lofifoundation.com/', '_blank', 'noopener');
        } else window.open(k.url, '_blank', 'noopener');
        if (k.say) ctx.toast(k.title, k.say, 4);
      },
    });
  });

  // the dome's wall stops you except at the door
  const n = 28;
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, mid = (a0 + a1) / 2;
    if (Math.abs(Math.atan2(Math.sin(mid - DOOR), Math.cos(mid - DOOR))) < 0.22) continue;
    ctx.addCollider?.(cx + Math.sin(a0) * (R + 0.1), cz + Math.cos(a0) * (R + 0.1), 0.45, cx + Math.sin(a1) * (R + 0.1), cz + Math.cos(a1) * (R + 0.1));
  }
  for (const s of [-1, 1]) ctx.addCollider?.(cx + s * 1.9, cz - R + 0.3, 0.3, cx + s * 1.9, cz - R - 2.2);

  // the live $LOFI price on its kiosk
  const swap = kiosks.find((k) => k.key === 'swap');
  let nextPrice = 0;
  const drawPrice = (price, change) => {
    const g = swap.sign.canvas.getContext('2d'), w = swap.sign.canvas.width, h = swap.sign.canvas.height;
    g.fillStyle = '#0d1630';
    g.fillRect(0, h * 0.62, w, h * 0.3);
    g.font = '600 26px "Pixelify Sans", monospace';
    g.textAlign = 'center';
    g.fillStyle = change >= 0 ? '#5fd08a' : '#ff8a8a';
    g.fillText(`$${price} · 24h ${change >= 0 ? '+' : ''}${change}%`, w / 2, h * 0.8);
    swap.sign.tex.needsUpdate = true;
  };

  let inside = false;
  return {
    update(t) {
      // with Lofi inside and the camera outside, the dome would hide him: then
      // it lifts away (the low inner wall stays); with both inside it stays up
      const d = Math.hypot(player.pos.x - cx, player.pos.z - cz);
      const cam = ctx.camera.position, cd = Math.hypot(cam.x - cx, cam.z - cz);
      const now = d < R - 0.3 && (cd > R - 0.6 || cam.y > R * 0.8);
      if (now !== inside) { inside = now; shell.visible = !inside; }
      motto.position.y = 5.4 + Math.sin(t * 1.3) * 0.08;
      if (d < 40 && performance.now() > nextPrice) {
        nextPrice = performance.now() + 60_000;
        fetch(`https://api.dexscreener.com/latest/dex/pairs/sui/${PAIR}`).then((r) => r.json()).then((j) => {
          const p = j.pairs?.[0];
          if (p) drawPrice(Number(p.priceUsd).toPrecision(3), Number(p.priceChange?.h24 ?? 0).toFixed(1));
        }).catch(() => {});
      }
    },
  };
}
