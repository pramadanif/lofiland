// The prologue, played once after the first PRESS ENTER (and again from the
// menu): the 3D cinematic in src/game/cinematic.js inside letterbox bars,
// with its subtitles typed into the bottom bar and quiet music underneath.
// ENTER, ESC or SKIP ends it; it flashes white onto the title screen.
export function playPrologue({ musicOn, cinematic }) {
  const root = document.getElementById('prologue');
  const line = root.querySelector('.line'), skipBtn = root.querySelector('.skip');
  const calm = new Audio('/audio/music-calm.mp3');
  calm.loop = true;
  calm.volume = 0.5;
  if (musicOn) calm.play().catch(() => {});

  let typing = 0;
  const subtitle = async (text) => {
    const id = ++typing;
    line.classList.toggle('empty', !text);
    for (let i = 1; i <= text.length && id === typing; i++) {
      line.textContent = text.slice(0, i);
      await new Promise((r) => setTimeout(r, 24));
    }
    if (id === typing) line.textContent = text;
  };
  const stop = () => cinematic.stop();
  const onKey = (e) => {
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); stop(); }
  };
  const onSkip = (e) => { e.stopPropagation(); stop(); };
  addEventListener('keydown', onKey, true);
  skipBtn.addEventListener('click', onSkip);
  root.className = 'show';

  return (async () => {
    try { await cinematic.play(subtitle); }
    catch (e) { console.error(e); root.className = 'hidden'; line.textContent = ''; calm.pause(); return; } // a cinematic that fails skips itself
    finally { removeEventListener('keydown', onKey, true); skipBtn.removeEventListener('click', onSkip); }
    typing++;
    // a white flash out of Lofi's screen and onto the Den
    root.classList.add('flash');
    await new Promise((r) => setTimeout(r, 450));
    root.classList.add('out');
    for (let v = calm.volume; v > 0; v -= 0.05) { calm.volume = Math.max(0, v); await new Promise((r) => setTimeout(r, 40)); }
    calm.pause();
    await new Promise((r) => setTimeout(r, 300));
    root.className = 'hidden';
    line.textContent = '';
  })();
}
