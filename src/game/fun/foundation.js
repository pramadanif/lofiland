// Lofi Foundation, live: a board over the Well of Light showing everything
// the Foundation's official donation address has received on Sui mainnet
// (src/app/api/foundation), from anyone, not only from this game. It is read
// once a minute; when a new gift lands, the well's beam flares, the board
// says so and the player gets a toast. The Den Pass's WELL tab reads it too.
import { goldChime } from './audio.js';

const POLL_MS = 60_000;
const W = 1024, H = 400;
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function createFoundation(ctx, fun) {
  const { THREE, scene, world } = ctx;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  board.scale.set(8.4, (8.4 * H) / W, 1);
  board.position.set(world.well[0], 11.2, world.well[1]);
  board.visible = false;
  board.renderOrder = 5; // over the well's beam, which would wash the text out
  scene.add(board);

  let data = null, last = 0, busy = false, news = null, newsUntil = 0;
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(10, 22, 44, 0.93)';
    g.beginPath();
    g.roundRect(10, 10, W - 20, H - 20, 36);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = news ? '#ffd25a' : '#7fd8ff';
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#9fe4ff';
    g.font = '700 46px "Pixelify Sans", monospace';
    g.fillText('💧 LOFI FOUNDATION · LIVE ON SUI', W / 2, 78);
    g.fillStyle = '#ffffff';
    g.font = '700 96px "Pixelify Sans", monospace';
    g.fillText(`${fmt(data.sui)} SUI + $${fmt(data.usdc)}`, W / 2, 190);
    g.font = '600 44px "Pixelify Sans", monospace';
    g.fillStyle = news ? '#ffd25a' : '#d8ecff';
    g.fillText(news ? `NEW GIFT: +${news.amount < 10 ? news.amount.toFixed(2) : fmt(news.amount)} ${news.coin} ✨` : `${fmt(data.gifts)} gifts for clean water wells`, W / 2, 300);
    tex.needsUpdate = true;
  };
  document.fonts?.ready.then(() => data && draw());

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
          ctx.toast('WELL OF LIGHT', `A gift just reached Lofi Foundation on Sui: ${fresh.amount < 10 ? fresh.amount.toFixed(2) : fmt(fresh.amount)} ${fresh.coin}. That's clean water, live.`, 5);
        }
      }
      draw();
      board.visible = true;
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
