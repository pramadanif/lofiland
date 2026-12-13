// The guide bar: the one thing to do right now and how far away it is,
// plus an arrow on the screen edge when the target is out of view.
// Filled in by src/game/fun/guide.js.
export default function Guide() {
  return (
    <>
      <div id="guide" className="pxbox hidden">
        <span className="step" />
        <b className="title" />
        <span className="count" />
        <span className="dist" />
      </div>
      <div id="guideArrow" className="hidden">➤</div>
    </>
  );
}
