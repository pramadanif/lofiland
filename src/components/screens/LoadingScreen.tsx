// Pixel-art loading screen; src/game/loading.js animates the art, the bar and
// the Lofi Foundation facts until the scene is ready.
export default function LoadingScreen() {
  return (
    <div id="loading">
      <canvas id="loadArt" width={320} height={180} />
      <div id="loadInfo">
        <div className="logo">
          LOFI<span className="glow">LAND</span>
        </div>
        <div className="sub">Lofi&apos;s theme park on Sui · 12 Days of Flurry</div>
        <div id="loadPanel">
          <div id="bar">
            <div id="barFill" />
          </div>
          <div id="loadText">
            <span id="loadStep">Waking Lofi up…</span>
            <span id="loadPct">0%</span>
          </div>
          <div id="fact" />
        </div>
      </div>
    </div>
  );
}
