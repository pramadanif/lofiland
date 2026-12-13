// A seat at a Lofi Arcade cabinet: its marquee, the screen, and the control
// deck (on a phone, a d-pad and two buttons). Driven by src/game/arcade/hall.js.
export default function Arcade() {
  return (
    <div id="arcade" className="hidden">
      <div className="cab">
        <canvas id="arcMarquee" width={640} height={96} />
        <div className="bezel">
          <canvas id="arcScreen" width={320} height={180} />
          <div className="crt" />
          <div id="arcResult" className="hidden" />
        </div>
        <div id="arcDeck" className="deck" />
        <div id="arcTouch">
          <div className="pad">
            <button type="button" data-b="UP" className="u">▲</button>
            <button type="button" data-b="LEFT" className="l">◀</button>
            <button type="button" data-b="RIGHT" className="r">▶</button>
            <button type="button" data-b="DOWN" className="d">▼</button>
          </div>
          <div className="ab">
            <button type="button" data-b="B" className="b">B</button>
            <button type="button" data-b="A" className="a">A</button>
          </div>
        </div>
      </div>
      <button type="button" id="arcLeave">ESC · LEAVE</button>
    </div>
  );
}
