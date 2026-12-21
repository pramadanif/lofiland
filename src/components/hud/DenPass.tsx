// The Den Pass (Tab): your profile and collection, the on-chain leaderboards,
// the Arena District's plots and the Well of Light, in one place. Filled in
// by src/game/fun/pass.js.
export default function DenPass() {
  return (
    <div id="pass" className="pxbox hidden">
      <div className="who">LOFILAND PASS</div>
      <nav className="tabs">
        <button type="button" data-tab="me" className="sel">ME</button>
        <button type="button" data-tab="boards">BOARDS</button>
        <button type="button" data-tab="district">DISTRICT</button>
        <button type="button" data-tab="well">WELL</button>
      </nav>
      <div className="body" />
      <div className="foot">
        <kbd>TAB</kbd> close · <kbd>←→</kbd> switch
        <button className="close" type="button">✕</button>
      </div>
    </div>
  );
}
