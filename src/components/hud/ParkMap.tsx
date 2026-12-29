// The park map (M, or a click on the minimap): every place in Lofiland on
// one page, and a way to each. Driven by src/game/fun/map.js.
export default function ParkMap() {
  return (
    <div id="parkMap" className="hidden">
      <div className="pm-win pxbox">
        <button type="button" className="pm-close" aria-label="Close the map">✕</button>
        <div className="pm-map">
          <canvas />
        </div>
        <div className="pm-side">
          <h3>PARK MAP <small><kbd>M</kbd> closes · north is up</small></h3>
          <div className="pm-list" />
          <div className="pm-card none">
            <b />
            <p />
            <div>
              <button type="button" className="lead">➜ Lead me there</button>
              <button type="button" className="jump">⚡ Go now</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
