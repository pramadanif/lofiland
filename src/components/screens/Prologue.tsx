// The prologue overlay: letterbox bars, subtitles and SKIP over the 3D
// cinematic (src/game/cinematic.js), which plays in the Den itself.
export default function Prologue() {
  return (
    <div id="prologue" className="hidden">
      <div className="bars" />
      <p className="line" />
      <div className="hint">ENTER ▸ skip</div>
      <button className="skip" type="button">SKIP ▸▸</button>
    </div>
  );
}
