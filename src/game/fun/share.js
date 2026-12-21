// Share a moment (K): a Lofiland park ticket, 1200×675, to save or post on X.
// On the left, the photo (the 3D scene, without the HUD) in a frame of marquee
// bulbs like the park's own signs, with a LIVE FROM LOFILAND ribbon; on the
// right, behind a perforated tear line, the ticket stub: the Lofiland logo,
// ADMIT ONE, what just happened, the player's Glow Level, snowflakes and
// games, their Mystic Yeti or $LOFI badge if they have one, the date, and the
// clean-water line. Big moments (a plush won, a new best) remember
// themselves for a minute, so K then shares that.
const W = 1200, H = 675, STUB = 360, PAD = 22;
const PHOTO = { x: PAD + 14, y: PAD + 14, w: W - STUB - PAD * 2 - 28, h: H - PAD * 2 - 28 };
const BULBS = ['#ff4a4a', '#ffd84a', '#3fdc7a', '#4aa8ff', '#ffffff'];
// the pixel font joins "fi" into one glyph; a zero-width non-joiner keeps "Lofi" spelt out
const noLig = (s) => s.replace(/fi/g, 'f‌i');
const logo = new Image();
logo.src = '/lofiland-logo.png';

export function createShare(ctx, fun) {
  const el = document.getElementById('share'), img = el.querySelector('img');
  let moment = null, until = 0, card = null, text = '';

  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const fit = (g, str, font, px, max) => { do g.font = font.replace('#', px); while (g.measureText(str).width > max && (px -= 2) > 12); };
  const wrap = (g, str, max) => {
    const words = str.split(' '), lines = [];
    let cur = '';
    for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (g.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    return lines;
  };

  const compose = async (title) => {
    await Promise.all(['400 60px "Lilita One"', '800 20px Nunito', '700 20px "Pixelify Sans"'].map((f) => document.fonts?.load(f))).catch(() => {});
    if (!logo.complete) await new Promise((r) => { logo.onload = logo.onerror = r; });
    const shot = new Image();
    shot.src = ctx.canvas.toDataURL('image/png');
    await new Promise((r) => { shot.onload = r; });
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    // the ticket: night-blue card with a gold rim, a dark stub panel
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1d3f7a'); bg.addColorStop(1, '#0c1a38');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 90; i++) { const x = (i * 263) % W, y = (i * 151) % H, r = 1 + (i % 3); g.fillRect(x, y, r, r); } // snow
    g.lineWidth = 6; g.strokeStyle = '#ffd25a'; rr(g, 8, 8, W - 16, H - 16, 26); g.stroke();
    // ---- the photo, cover-fitted, in its bulb frame
    const { x: px, y: py, w: pw, h: ph } = PHOTO;
    g.fillStyle = '#0a1226'; rr(g, px - 14, py - 14, pw + 28, ph + 28, 18); g.fill();
    g.save(); rr(g, px, py, pw, ph, 8); g.clip();
    const k = Math.max(pw / shot.width, ph / shot.height), sw = shot.width * k, sh = shot.height * k;
    g.drawImage(shot, px + (pw - sw) / 2, py + (ph - sh) / 2, sw, sh);
    const shade = g.createLinearGradient(0, py + ph * 0.6, 0, py + ph);
    shade.addColorStop(0, 'rgba(8,14,32,0)'); shade.addColorStop(1, 'rgba(8,14,32,0.75)');
    g.fillStyle = shade; g.fillRect(px, py, pw, ph);
    g.restore();
    let n = 0;
    const bulb = (x, y) => { g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fillStyle = BULBS[n++ % BULBS.length]; g.fill(); };
    for (let x = px; x <= px + pw; x += 26) { bulb(x, py - 7); bulb(x, py + ph + 7); }
    for (let y = py + 20; y < py + ph; y += 26) { bulb(px - 7, y); bulb(px + pw + 7, y); }
    // the ribbon, and the moment written over the bottom of the photo
    g.fillStyle = '#e0283a'; rr(g, px + 18, py + 18, 300, 40, 8); g.fill();
    g.fillStyle = '#fff'; g.font = '800 18px Nunito, sans-serif'; g.textBaseline = 'middle';
    g.fillText('📸 LIVE FROM LOFILAND', px + 32, py + 39);
    g.lineJoin = 'round';
    fit(g, title, '400 #px "Lilita One", sans-serif', 50, pw - 60);
    g.lineWidth = 10; g.strokeStyle = '#0a1226'; g.strokeText(title, px + 28, py + ph - 42);
    g.fillStyle = '#ffffff'; g.fillText(title, px + 28, py + ph - 42);
    // ---- the tear line: a dashed perforation with half-circle notches
    const tx = W - STUB;
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 3; g.setLineDash([10, 9]);
    g.beginPath(); g.moveTo(tx, 40); g.lineTo(tx, H - 40); g.stroke(); g.setLineDash([]);
    for (const y of [8, H - 8]) { g.beginPath(); g.arc(tx, y, 22, 0, Math.PI * 2); g.fillStyle = '#060c1c'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd25a'; g.stroke(); } // the punched notches
    // ---- the stub
    const cx = tx + STUB / 2;
    g.textAlign = 'center';
    if (logo.naturalWidth) g.drawImage(logo, cx - 70, 42, 140, 140);
    else { g.fillStyle = '#ffd25a'; g.font = '400 46px "Lilita One", sans-serif'; g.fillText('LOFILAND', cx, 110); }
    g.fillStyle = '#ffd25a'; rr(g, cx - 86, 196, 172, 34, 17); g.fill();
    g.fillStyle = '#1b2336'; g.font = '700 18px "Pixelify Sans", monospace'; g.fillText('ADMIT ONE', cx, 214);
    const st = fun.economy.st;
    const stats = [[String(st.level), 'GLOW LV'], [String(st.flakes), 'SNOW ❄'], [String(st.played.length), 'GAMES']];
    stats.forEach(([v, label], i) => {
      const x = tx + 40 + i * ((STUB - 80) / 2);
      g.fillStyle = '#ffffff'; g.font = '400 34px "Lilita One", sans-serif'; g.fillText(v, x, 270);
      g.fillStyle = '#9fc4ef'; g.font = '800 13px Nunito, sans-serif'; g.fillText(label, x, 296);
    });
    // badges: the Mystic Yeti being worn, a $LOFI holder
    let by = 334;
    const badge = (str, fill, ink) => {
      g.font = '800 16px Nunito, sans-serif';
      const w = Math.min(STUB - 50, g.measureText(str).width + 30);
      g.fillStyle = fill; rr(g, cx - w / 2, by - 16, w, 32, 16); g.fill();
      g.fillStyle = ink; g.fillText(str, cx, by + 1);
      by += 42;
    };
    const yeti = fun.onchain?.wearing;
    if (yeti) badge(`🐾 ${yeti.name} · Tier ${yeti.tier}`, '#8a5ae0', '#ffffff');
    if (fun.onchain?.holder) badge('✦ $LOFI HOLDER', '#ffc83a', '#1b2336');
    if (!yeti && !fun.onchain?.holder) badge('❄ A YETI IN THE FLURRY', 'rgba(255,255,255,0.14)', '#dbe9ff');
    // the cause and the date
    g.fillStyle = '#9fe8c4'; g.font = '800 17px Nunito, sans-serif';
    wrap(g, '💧 Every light in Lofiland stands for clean water with Lofi Foundation', STUB - 60).forEach((l, i) => g.fillText(l, cx, 470 + i * 24));
    g.fillStyle = '#ffffff'; g.font = '400 26px "Lilita One", sans-serif'; g.fillText('Free to play · on Sui', cx, 562);
    g.fillStyle = '#7f9cc8'; g.font = '800 15px Nunito, sans-serif'; // (the pixel font draws a 2 like an 8)
    const day = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    const where = /localhost|127\.0\.0\.1/.test(location.hostname) ? 'LOFILAND' : location.hostname.toUpperCase(); // where it's played
    g.fillText(noLig(`${day} · ${where}`), cx, 606);
    // a barcode, because it's a ticket
    for (let i = 0; i < 44; i++) { const w = (i * 7) % 3 + 1; g.fillStyle = '#dbe9ff'; g.fillRect(tx + 70 + i * 5, 622, w, 22); }
    g.textAlign = 'left';
    return c.toDataURL('image/png');
  };

  const open = async () => {
    if (fun.games.active || !ctx.isStarted()) return;
    const m = Date.now() < until && moment ? moment : { title: 'Out and about in Lofiland', tweet: 'Out exploring Lofiland, the voxel theme park of @lofitheyeti' };
    card = await compose(m.title);
    const yeti = fun.onchain?.wearing ? ` (wearing my ${fun.onchain.wearing.name} 🐾)` : '';
    text = `${m.tweet}${yeti} ❄️ Free to play on @SuiNetwork, and every light in Lofiland stands for clean water with Lofi Foundation 💧 We are all Lofi. #Lofiland`;
    img.src = card;
    el.classList.remove('hidden');
    fun.lock.move = true;
  };
  const close = () => { el.classList.add('hidden'); fun.lock.move = false; };

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'save') {
      const a = document.createElement('a');
      a.href = card;
      a.download = 'lofiland.png';
      a.click();
    } else if (b.dataset.act === 'post') {
      const url = location.origin.includes('localhost') ? 'https://github.com/pramadanif/lofiglow' : location.origin;
      window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener');
    } else close();
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyK' && !e.repeat && !fun.pass?.open && !fun.shop.open && !fun.rides?.open) { if (el.classList.contains('hidden')) open(); else close(); }
    if (e.code === 'Escape' && !el.classList.contains('hidden')) close();
  });

  return {
    // a big moment: K shares it for the next minute
    remember(title, tweet) {
      moment = { title, tweet };
      until = Date.now() + 60_000;
      setTimeout(() => ctx.toast('📸 SHARE IT', fun.arcade?.open ? 'Leave the cabinet and press <b>K</b> to share this moment.' : 'Press <b>K</b> to share this moment.', 3), 3800);
    },
    open,
  };
}
