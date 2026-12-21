// Lofi Foundation, live: a videotron beside the Well of Light, just outside
// the walk that goes round it (east, behind the Glow Wheel's path), built like the Den's notice board (a screen in
// a snowy wooden frame on candy-cane posts, ringed with bulbs) but a size up,
// turned to face you as you come up the boulevard, showing everything the
// Foundation's official donation address has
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
  // ---- the videotron, east of the well past its ring walk (the coaster has the west), facing the boulevard
  const SW = 5.6, SH = (SW * H) / W, BOTTOM = 2.4, B = 0.22; // screen size, its bottom edge, frame thickness
  const [wx, wz] = world.well, GX = wx + 11.5, GZ = wz + 6.5;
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
  let data = null, last = -Infinity, busy = false, news = null, newsUntil = 0;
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
    say(`+ $${fmt(data.usdc)} in USDC`, W / 2, 590, '400 116px "Lilita One", sans-serif', '#ffd25a', 16);
    // the footer: how many gifts, or the one that just landed
    const foot = gold ? `✨ NEW GIFT JUST NOW: +${amount(news)} ✨` : `${fmt(data.gifts)} gifts for clean-water wells`;
    say(foot, W / 2, 770, fit(foot, '800 #px Nunito, sans-serif', 84, W - 200), gold ? '#ffd25a' : '#bfe6ff', 12);
    tex.needsUpdate = true;
  };
  // the board's fonts aren't used by the page itself, so they only load when asked for
  Promise.all(['400 100px "Lilita One"', '800 60px Nunito'].map((f) => document.fonts?.load(f))).catch(() => {}).then(() => { if (data) { draw(); group.visible = true; } });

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
      draw();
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
