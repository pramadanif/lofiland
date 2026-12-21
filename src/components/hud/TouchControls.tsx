// On a phone or tablet: a joystick on the left and the action buttons on
// the right. Hidden on devices with a mouse (or force it with ?touch).
// Driven by src/game/touch.js. Lofiland plays sideways on a phone: held
// upright, a card asks you to turn it.
export default function TouchControls() {
  return (
    <>
    <div id="rotate">
      <div className="phone" />
      <b>Turn your phone sideways</b>
      <span>Lofiland plays in landscape</span>
    </div>
    <div id="touch" className="hidden">
      <div className="stick">
        <i />
      </div>
      <div className="buttons">
        <button type="button" data-key="KeyE" className="use">USE</button>
        <button type="button" data-key="Space" className="jump">JUMP</button>
        <div className="small">
          <button type="button" data-act="sui">SUI</button>
          <button type="button" data-key="Tab">PASS</button>
          <button type="button" data-key="KeyG">RIDES</button>
          <button type="button" data-key="KeyK">📸</button>
        </div>
      </div>
    </div>
    </>
  );
}
