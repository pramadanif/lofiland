// Lofi Foundation, live: a videotron beside the Well of Light, just outside
// the walk that goes round it (east, behind the Glow Wheel's path), built like the Den's notice board (a screen in
// a snowy wooden frame on candy-cane posts, ringed with bulbs) but a size up,
// turned to face you as you come up the boulevard, showing everything the
// Foundation's official donation address has
// received on Sui mainnet (src/app/api/foundation), from anyone, not only
// from this game. It is read once a minute; when a new gift lands, the
// well's beam flares, the screen says so and the player gets a toast. The
// screen is on both faces, for the boulevard and for the Big Top side. The
// Den Pass's WELL tab reads the same numbers. Under it, on the ring walk, stands
// the Big Top's Lofi Foundation tablet, a size up: E gives, lit or not.
import { goldChime } from './audio.js';
import { SHOWS, drawTablet } from './bigtop.js';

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
  // ---- the videotron, east of the well past its ring walk (the coaster has the west), facing the boulevard
  const SW = 5.6, SH = (SW * H) / W, BOTTOM = 2.4, B = 0.22; // screen size, its bottom edge, frame thickness
  const [wx, wz] = world.well, GX = wx + 11.5, GZ = wz + 6.5;
  const WELL_RING = 8.6; // the walk round the well (tools/layout.mjs)
  const face = Math.atan2(-(wx - GX), -(wz - 13 - GZ)); // its front (local -z) looks at the boulevard's end
  const group = new THREE.Group();
  group.position.set(GX, 0, GZ);
  group.rotation.y = face;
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
    t.repeat.set(1, 3);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  })();
  const part = (geo, mat, x, y, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cy = BOTTOM + SH / 2, top = BOTTOM + SH;
  part(new THREE.BoxGeometry(SW + B * 2, B, 0.4), wood, 0, top + B / 2);
  part(new THREE.BoxGeometry(SW + B * 2, B, 0.4), wood, 0, BOTTOM - B / 2);
  part(new THREE.BoxGeometry(B, SH, 0.4), wood, -SW / 2 - B / 2, cy);
  part(new THREE.BoxGeometry(B, SH, 0.4), wood, SW / 2 + B / 2, cy);
  part(new THREE.BoxGeometry(SW, SH, 0.24), wood, 0, cy);
  part(new THREE.BoxGeometry(SW + B * 2 + 0.2, 0.2, 0.6), snow, 0, top + B + 0.08);
  for (const k of [-0.4, -0.15, 0.12, 0.37]) part(new THREE.BoxGeometry(0.42, 0.14, 0.14), snow, k * SW, top + B - 0.02, 0.26);
  for (const lx of [-SW / 2 + 0.45, SW / 2 - 0.45]) {
    part(new THREE.CylinderGeometry(0.14, 0.17, BOTTOM, 12), cane, lx, BOTTOM / 2, 0);
    part(new THREE.BoxGeometry(0.5, 0.24, 0.5), snow, lx, 0.12, 0); // a snowy footing
    ctx.addCollider?.(GX + lx * Math.cos(face), GZ - lx * Math.sin(face), 0.32);
  }
  // the screen, once on each face (the same picture, so it reads the right way round from both sides)
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xeeeeee }); // just under the bloom threshold, so the text stays crisp
  for (const [z, ry] of [[-0.13, Math.PI], [0.13, 0]]) {
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
    scr.position.set(0, cy, z);
    scr.rotation.y = ry;
    group.add(scr);
  }
  // bulbs all round the frame, both faces; steady, not twinkling
  const COLORS = ['#ff4a4a', '#ffd84a', '#3fdc7a', '#4aa8ff', '#ffffff'].map((cl) => new THREE.Color(cl));
  const spots = [];
  for (let x = -SW / 2 - B / 2; x <= SW / 2 + B / 2 + 1e-3; x += 0.35) spots.push([x, top + B / 2], [x, BOTTOM - B / 2]);
  for (let y = BOTTOM + 0.25; y < top; y += 0.35) spots.push([-SW / 2 - B / 2, y], [SW / 2 + B / 2, y]);
  const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ toneMapped: false }), spots.length * 2);
  spots.forEach(([x, y], k) => {
    for (const [i, z] of [[k * 2, -0.22], [k * 2 + 1, 0.22]]) {
      bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z));
      bulbs.setColorAt(i, COLORS[k % COLORS.length]);
    }
  });
  group.add(bulbs);

  // the first read goes out at once; until it's back (Sui mainnet can take ~10 s), the last totals this browser saw stand in
  let data = null, last = -Infinity, busy = false, news = null, newsUntil = 0, price = 0;
  const KEEP = 'lofiland.foundation';
  try { data = JSON.parse(localStorage.getItem(KEEP)); } catch {}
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
    const usd = price ? ` · $${fmt(data.sui * price + data.usdc)} in all` : ''; // SUI at DeepBook's price
    say(`+ $${fmt(data.usdc)} in USDC${usd}`, W / 2, 590, fit(`+ $${fmt(data.usdc)} in USDC${usd}`, '400 #px "Lilita One", sans-serif', 116, W - 220), '#ffd25a', 16);
    // the footer: how many gifts, or the one that just landed
    const foot = gold ? `✨ NEW GIFT JUST NOW: +${amount(news)} ✨` : `${fmt(data.gifts)} gifts for clean-water wells`;
    say(foot, W / 2, 770, fit(foot, '800 #px Nunito, sans-serif', 84, W - 200), gold ? '#ffd25a' : '#bfe6ff', 12);
    tex.needsUpdate = true;
  };
  // ---- the giving tablet, as in the Lofi Big Top, on its stand at the ring walk's edge below the videotron,
  // tilted to whoever comes round the walk; it shows the Foundation's live total too
  const SHOW = SHOWS.find((x) => x.key === 'foundation');
  const tc = document.createElement('canvas');
  tc.width = 256;
  tc.height = 172;
  const tg = tc.getContext('2d');
  const ttex = new THREE.CanvasTexture(tc);
  ttex.colorSpace = THREE.SRGBColorSpace;
  ttex.anisotropy = tex.anisotropy;
  const drawTab = () => { drawTablet(tg, 256, 172, SHOW, data ? { text: `${fmt(data.sui)} SUI given so far`, color: '#ffd25a' } : null); ttex.needsUpdate = true; };
  drawTab();
  const dir = Math.atan2(GX - wx, GZ - wz), at = (r) => [wx + Math.sin(dir) * r, wz + Math.cos(dir) * r];
  const [tx, tz] = at(WELL_RING + 1.25);
  const stand = new THREE.Group();
  stand.position.set(tx, 0, tz);
  stand.rotation.y = dir + Math.PI; // its screen to the walk and the well
  stand.scale.setScalar(1.35);
  scene.add(stand);
  {
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.6, roughness: 0.35 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0x1b2336, roughness: 0.7 }));
    pole.position.y = 0.5;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 16), gold);
    foot.position.y = 0.03;
    const slab = new THREE.Group();
    slab.position.y = 1.08;
    slab.rotation.x = -0.75;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.05), new THREE.MeshStandardMaterial({ color: 0x141a2a, roughness: 0.7 }));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.5), new THREE.MeshBasicMaterial({ map: ttex, toneMapped: false }));
    screen.position.z = 0.03;
    slab.add(body, screen);
    stand.add(pole, foot, slab);
  }
  ctx.addCollider?.(tx, tz, 0.35);
  ctx.interact({
    pos: at(WELL_RING + 0.2), r: 1.3,
    label: () => SHOW.label,
    act: () => {
      if (fun.onchain) fun.onchain.donate();
      else window.open('https://donate.lofifoundation.com/', '_blank', 'noopener');
      ctx.toast(SHOW.title, SHOW.say, 4);
    },
  });

  // the board's fonts aren't used by the page itself, so they only load when asked for
  Promise.all(['400 100px "Lilita One"', '800 60px Nunito'].map((f) => document.fonts?.load(f))).catch(() => {}).then(() => { if (data) { draw(); group.visible = true; } });
  document.fonts?.load('700 30px "Pixelify Sans"').catch(() => {}).then(drawTab);

  const poll = async () => {
    busy = true;
    try {
      const r = await fetch('/api/foundation');
      if (!r.ok) { last = performance.now() - POLL_MS + 15_000; return; } // try again in 15 s, not a minute
      const next = await r.json();
      try { localStorage.setItem(KEEP, JSON.stringify(next)); } catch {}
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
      price = (await fun.onchain?.chain?.suiPrice?.().catch(() => 0)) || price;
      draw();
      drawTab();
      group.visible = true;
    } catch { last = performance.now() - POLL_MS + 15_000; } finally { busy = false; }
  };

  return {
    get data() { return data; },
    // a gift just went out from this game: look again in a few seconds instead of up to a minute
    refresh() { last = performance.now() - POLL_MS + 6_000; },
    update() {
      const now = performance.now();
      if (!busy && now - last > POLL_MS && document.visibilityState === 'visible') { last = now; poll(); }
      if (news && now > newsUntil) { news = null; draw(); }
    },
  };
}
