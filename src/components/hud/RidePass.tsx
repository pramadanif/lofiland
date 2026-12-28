// The Ride Pass (G): the Mystic Games rides behind the caves in the hill
// walls, styled like a game store. Driven by src/game/rides/pass.js.
export default function RidePass() {
  return (
    <>
      <div id="rides" className="hidden">
        <div className="rp-win">
          <header className="rp-top">
            <div className="rp-logo" aria-hidden="true">
              <svg viewBox="0 0 40 40">
                <rect x="3" y="10" width="34" height="22" rx="10" fill="#c9d4ea" stroke="#0b1022" strokeWidth="3" />
                <rect x="10" y="18" width="9" height="3" fill="#0b1022" />
                <rect x="13" y="15" width="3" height="9" fill="#0b1022" />
                <circle cx="27" cy="18" r="2.4" fill="#0b1022" />
                <circle cx="31" cy="22" r="2.4" fill="#0b1022" />
              </svg>
            </div>
            <div className="rp-brand">
              MYSTIC <em>GAMES</em>
              <small>— RIDE PASS —</small>
            </div>
            <button type="button" className="rp-close" aria-label="Close the Ride Pass">✕</button>
          </header>
          <div className="rp-bar">
            <b>Featured: the Mystic Rides</b>
            <span>7 rides · each one behind a cave in the hill walls</span>
          </div>
          <div className="rp-body">
            <div id="rpGrid" className="rp-grid" />
            <div id="rpDetail" className="rp-detail hidden" />
          </div>
          <footer className="rp-foot">
            <span><kbd>G</kbd> opens and closes · <kbd>ESC</kbd> back</span>
            <span>Scores on Sui · gas is on us</span>
          </footer>
        </div>
      </div>
      <div id="rpFade" />
    </>
  );
}
