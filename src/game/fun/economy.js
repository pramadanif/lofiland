// ❄ Snowflakes (the currency) and Glow Level (XP). Everything you do pays
// out a few flakes with a "+3 ❄" pop where it happened; every flake is
// also XP, and each level costs a little more than the last. Kept in this
// browser only.
const KEY = 'lofiglow.wallet.v1';

export function createEconomy(ctx) {
  const st = { flakes: 0, xp: 0, level: 1, hats: [], hat: null, best: {}, daily: '', streak: 0, played: [] };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const $ = (id) => document.getElementById(id);
  const need = (lv) => 40 + (lv - 1) * 35;

  const render = (bump) => {
    $('flakes').textContent = st.flakes;
    $('lvl').textContent = st.level;
    $('xpFill').style.width = `${((100 * st.xp) / need(st.level)).toFixed(1)}%`;
    if (bump) {
      const w = $('wallet');
      w.classList.remove('bump');
      void w.offsetWidth; // restart the animation
      w.classList.add('bump');
    }
  };

  // floating text at a point in the world, gone after a second
  const pops = $('pops'), v = new ctx.THREE.Vector3();
  const popup = (text, [x, y, z], cls = '') => {
    v.set(x, y, z).project(ctx.camera);
    if (v.z > 1) return;
    const el = document.createElement('div');
    el.className = `pop ${cls}`;
    el.textContent = text;
    el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    pops.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  };

  const earn = (n, at, quiet) => {
    if (n <= 0) return;
    st.flakes += n;
    st.xp += n;
    if (at && !quiet) popup(`+${n} ❄`, at, n >= 5 ? 'gold' : '');
    while (st.xp >= need(st.level)) {
      st.xp -= need(st.level);
      st.level++;
      ctx.onLevelUp?.(st.level);
    }
    render(true);
    save();
  };
  const spend = (n) => {
    if (st.flakes < n) return false;
    st.flakes -= n;
    render(true);
    save();
    return true;
  };

  render();
  return { st, earn, spend, popup, save, render };
}
