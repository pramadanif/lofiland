// Lofi Foundation, live: a big videotron behind the Well of Light, built like
// the Den's notice board (a screen in a snowy wooden frame on candy-cane
// posts, ringed with bulbs) but twice its size and raised over the well's
// drop, showing everything the Foundation's official donation address has
// received on Sui mainnet (src/app/api/foundation), from anyone, not only
// from this game. It is read once a minute; when a new gift lands, the
// well's beam flares, the screen says so and the player gets a toast. The
// screen is on both faces, for the boulevard and for the Big Top side. The
// Den Pass's WELL tab reads the same numbers.
import { goldChime } from './audio.js';

const POLL_MS = 60_000;
const W = 2048, H = 900;
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function createFoundation(ctx, fun) {
  const { THREE, scene, world } = ctx;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = ctx.renderer.capabilities.getMaxAnisotropy();
  // ---- the videotron: posts either side of the well, the screen above its drop
  const SW = 9, SH = (SW * H) / W, BOTTOM = 9.6, B = 0.3; // screen size, its bottom edge, frame thickness
  const [wx, wz] = world.well, Z = wz + 5.5; // behind the drop and the spires, at the back of the well's plaza
  const group = new THREE.Group();
  group.position.set(wx, 0, Z);
  group.visible = false;
  scene.add(group);
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.9 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf4f8fe, roughness: 0.95 });
  const cane = (() => {
    const cc = document.createElement('canvas');
    cc.width = 4; cc.height = 16;
    const x = cc.getContext('2d');
    for (let k = 0; k < 16; k += 4) { x.fillStyle = '#e0283a'; x.fillRect(0, k, 4, 2); x.fillStyle = '#ffffff'; x.fillRect(0, k + 2, 4, 2); }
    const t = new THREE.CanvasTexture(cc);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 8);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  })();
  const part = (geo, mat, x, y, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cy = BOTTOM + SH / 2, top = BOTTOM + SH;
  part(new THREE.BoxGeometry(SW + B * 2, B, 0.5), wood, 0, top + B / 2);
  part(new THREE.BoxGeometry(SW + B * 2, B, 0.5), wood, 0, BOTTOM - B / 2);
  part(new THREE.BoxGeometry(B, SH, 0.5), wood, -SW / 2 - B / 2, cy);
  part(new THREE.BoxGeometry(B, SH, 0.5), wood, SW / 2 + B / 2, cy);
  part(new THREE.BoxGeometry(SW, SH, 0.3), wood, 0, cy);
  part(new THREE.BoxGeometry(SW + B * 2 + 0.3, 0.26, 0.8), snow, 0, top + B + 0.1);
  for (const lx of [-3.6, -1.4, 1.1, 3.3]) part(new THREE.BoxGeometry(0.6, 0.2, 0.2), snow, lx, top + B - 0.02, 0.34);
  for (const lx of [-SW / 2 + 0.6, SW / 2 - 0.6]) {
    part(new THREE.CylinderGeometry(0.2, 0.24, BOTTOM, 12), cane, lx, BOTTOM / 2, 0);
    part(new THREE.BoxGeometry(0.7, 0.3, 0.7), snow, lx, 0.15, 0); // a snowy footing
    ctx.addCollider?.(wx + lx, Z, 0.4);
  }
  // the screen, once on each face (the same picture, so it reads the right way round from both sides)
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xeeeeee }); // just under the bloom threshold, so the text stays crisp
  for (const [z, ry] of [[-0.16, Math.PI], [0.16, 0]]) {
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
    scr.position.set(0, cy, z);
    scr.rotation.y = ry;
    scr.renderOrder = 10; // after the well's beam, which runs up right in front of it and would wash it out
    group.add(scr);
  }
  screenMat.transparent = true; // (drawn in the transparent pass, after the beam; every pixel is solid)
  // bulbs all round the frame, both faces; steady, not twinkling
  const COLORS = ['#ff4a4a', '#ffd84a', '#3fdc7a', '#4aa8ff', '#ffffff'].map((cl) => new THREE.Color(cl));
  const spots = [];
  for (let x = -SW / 2 - B / 2; x <= SW / 2 + B / 2 + 1e-3; x += 0.45) spots.push([x, top + B / 2], [x, BOTTOM - B / 2]);
  for (let y = BOTTOM + 0.3; y < top; y += 0.45) spots.push([-SW / 2 - B / 2, y], [SW / 2 + B / 2, y]);
  const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ toneMapped: false }), spots.length * 2);
  spots.forEach(([x, y], k) => {
    for (const [i, z] of [[k * 2, -0.27], [k * 2 + 1, 0.27]]) {
      bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z));
      bulbs.setColorAt(i, COLORS[k % COLORS.length]);
    }
  });
  group.add(bulbs);

  let data = null, last = 0, busy = false, news = null, newsUntil = 0;
  const amount = (x) => `${x.amount < 10 ? x.amount.toFixed(2) : fmt(x.amount)} ${x.coin}`;
  const rounded = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // text with a dark outline: readable against anything, from far away
  const say = (text, x, y, font, fill, outline = 14) => {
    g.font = font;
    g.lineJoin = 'round';
    g.lineWidth = outline;
    g.strokeStyle = '#061226';
    g.strokeText(text, x, y);
    g.fillStyle = fill;
    g.fillText(text, x, y);
  };
  const fit = (text, font, px, max) => { do g.font = font.replace('#', px); while (g.measureText(text).width > max && (px -= 4) > 40); return font.replace('#', px); };
  const draw = () => {
    const gold = !!news;
    g.clearRect(0, 0, W, H);
    // the screen face
    const face = g.createLinearGradient(0, 0, 0, H);
    face.addColorStop(0, '#0e2a52');
    face.addColorStop(1, '#081a36');
    g.fillStyle = face;
    g.fillRect(0, 0, W, H);
    // header band: who, and that it's live
    g.beginPath();
    g.rect(0, 0, W, 200);
    const band = g.createLinearGradient(0, 0, W, 0);
    band.addColorStop(0, gold ? '#d89a10' : '#1f7fd8');
    band.addColorStop(1, gold ? '#ffc83a' : '#2fb0f0');
    g.fillStyle = band;
    g.fill();
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    say('💧 LOFI FOUNDATION', 70, 102, '400 104px "Lilita One", sans-serif', '#ffffff', 12);
    rounded(W - 590, 50, 520, 104, 52);
    g.fillStyle = '#e0283a';
    g.fill();
    g.beginPath();
    g.arc(W - 530, 102, 18, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.font = '800 58px Nunito, sans-serif';
    g.fillStyle = '#ffffff';
    g.fillText('LIVE ON SUI', W - 492, 104);
    // the totals
    g.textAlign = 'center';
    const big = `${fmt(data.sui)} SUI`;
    say(big, W / 2, 410, fit(big, '400 #px "Lilita One", sans-serif', 250, W - 200), '#ffffff', 22);
    say(`+ $${fmt(data.usdc)} in USDC`, W / 2, 590, '400 116px "Lilita One", sans-serif', '#ffd25a', 16);
    // the footer: how many gifts, or the one that just landed
    const foot = gold ? `✨ NEW GIFT JUST NOW: +${amount(news)} ✨` : `${fmt(data.gifts)} gifts for clean-water wells`;
    say(foot, W / 2, 770, fit(foot, '800 #px Nunito, sans-serif', 84, W - 200), gold ? '#ffd25a' : '#bfe6ff', 12);
    tex.needsUpdate = true;
  };
  // the board's fonts aren't used by the page itself, so they only load when asked for
  Promise.all(['400 100px "Lilita One"', '800 60px Nunito'].map((f) => document.fonts?.load(f))).catch(() => {}).then(() => data && draw());

  const poll = async () => {
    busy = true;
    try {
      const r = await fetch('/api/foundation');
      if (!r.ok) return;
      const next = await r.json();
      const fresh = data && next.gifts > data.gifts ? next.latest[0] : null;
      data = next;
      if (fresh) {
        news = fresh;
        newsUntil = performance.now() + 25_000;
        ctx.wellPulse?.();
        if (ctx.isStarted() && !fun.games.active) {
          goldChime();
          ctx.toast('WELL OF LIGHT', `A gift just reached Lofi Foundation on Sui: ${amount(fresh)}. That's clean water, live.`, 5);
        }
      }
      draw();
      group.visible = true;
    } catch {} finally { busy = false; }
  };

  return {
    get data() { return data; },
    update() {
      const now = performance.now();
      if (!busy && now - last > POLL_MS && document.visibilityState === 'visible') { last = now; poll(); }
      if (news && now > newsUntil) { news = null; draw(); }
    },
  };
}
