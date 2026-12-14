// Share a moment (K): a photo of the 3D scene (the HUD isn't in it) framed
// as a 1200×675 card with the Lofiglow banner and what just happened, to
// save or post on X with a line about Lofi Foundation's wells. Big moments
// (a plush won, a new best) remember themselves for a minute, so K then
// shares that.
const W = 1200, H = 675;
// the pixel font joins "fi" into one glyph; a zero-width non-joiner keeps "Lofi" spelt out
const noLig = (s) => s.replace(/fi/g, 'f\u200ci');

export function createShare(ctx, fun) {
  const el = document.getElementById('share'), img = el.querySelector('img');
  let moment = null, until = 0, card = null, text = '';

  const compose = (raw) => {
    const title = noLig(raw);
    const shot = new Image();
    shot.src = ctx.canvas.toDataURL('image/png');
    return new Promise((done) => {
      shot.onload = () => {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const g = c.getContext('2d');
        // the scene, cover-fitted
        const k = Math.max(W / shot.width, H / shot.height), sw = shot.width * k, sh = shot.height * k;
        g.drawImage(shot, (W - sw) / 2, (H - sh) / 2, sw, sh);
        // pixel frame and the banner
        g.lineWidth = 12;
        g.strokeStyle = '#1b2336';
        g.strokeRect(6, 6, W - 12, H - 12);
        g.fillStyle = 'rgba(16, 26, 52, 0.86)';
        g.fillRect(12, H - 118, W - 24, 106);
        g.fillStyle = '#ffd25a';
        g.fillRect(12, H - 122, W - 24, 4);
        g.textBaseline = 'middle';
        g.fillStyle = '#ffffff';
        g.font = '700 46px "Pixelify Sans", monospace';
        g.fillText('LOFI', 36, H - 84);
        const lw = g.measureText('LOFI').width;
        g.fillStyle = '#ffd25a';
        g.fillText('GLOW', 36 + lw, H - 84);
        g.font = '600 24px "Pixelify Sans", monospace';
        g.fillStyle = '#cfe3ff';
        g.fillText(noLig("Lofi's Winter Den · built on Sui"), 36, H - 40);
        g.textAlign = 'right';
        g.fillStyle = '#ffffff';
        g.font = '600 30px "Pixelify Sans", monospace';
        let size = 30;
        while (g.measureText(title).width > 640 && size > 16) g.font = `600 ${(size -= 2)}px "Pixelify Sans", monospace`;
        g.fillText(title, W - 36, H - 84);
        g.font = '600 20px "Pixelify Sans", monospace';
        g.fillStyle = '#9fe8c4';
        g.fillText(noLig('every light helps Lofi Foundation build clean-water wells'), W - 36, H - 40);
        done(c.toDataURL('image/png'));
      };
    });
  };

  const open = async () => {
    if (fun.games.active || !ctx.isStarted()) return;
    const m = Date.now() < until && moment ? moment : { title: 'Out and about in the Den', tweet: "Out exploring Lofi's Winter Den" };
    card = await compose(m.title);
    text = `${m.tweet} 🥶 Every light in the Den helps @lofitheyeti's Lofi Foundation build clean-water wells. Built on @SuiNetwork #LofiGlow`;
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
      a.download = 'lofiglow.png';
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
