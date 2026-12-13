// Minigame overlays: the score bar, the 3-2-1-GO countdown and the result card.
export default function GameUI() {
  return (
    <>
      <div id="gameBar" className="pxbox hidden">
        <div className="top">
          <b id="gameName" />
          <span id="gameTime" />
          <span className="score">
            <small>SCORE</small> <b id="gameScore">0</b>
          </span>
          <span id="gameCombo" />
        </div>
        <div id="gameHint" />
      </div>
      <div id="countdown" className="hidden" />
      <div id="result" className="pxbox hidden">
        <div className="who" />
        <div className="body" />
      </div>
    </>
  );
}
