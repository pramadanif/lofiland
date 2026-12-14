// The Sui panel: connect a wallet (Slush lets you sign in with Google, no
// extension), the Den's lights as counted on chain, and the one thing you
// can do on chain right now (press P). Plus the Well of Light's donation
// card. Driven by src/game/fun/onchain.js.
export default function SuiPanel() {
  return (
    <>
      <div id="sui" className="pxbox hidden">
        <div className="head">
          ◆ ON SUI <span className="net">testnet</span>
        </div>
        <div id="suiConnect" />
        <div className="row">
          <span>Lofiland lights</span>
          <b id="suiLights">…</b>
        </div>
        <div className="row">
          <span>Yetis online</span>
          <b id="suiOnline">1</b>
        </div>
        <div id="suiGas" className="row gas hidden">⛽ gas is on us</div>
        <div id="suiHolder" className="row holder hidden">$LOFI holder · claw 10 ❄</div>
        <div id="suiNext" className="next hidden" />
        <a id="suiLast" className="last hidden" target="_blank" rel="noopener">last transaction ↗</a>
        <button id="passBtn" type="button" className="pass">
          LOFILAND PASS <kbd>TAB</kbd>
        </button>
      </div>
      <div id="donate" className="pxbox hidden">
        <div className="who">WELL OF LIGHT</div>
        <p>
          Every SUI goes straight to <b>Lofi Foundation</b>&apos;s published address in the same transaction; the
          game never holds it. You get a <b>Patron Lantern</b> as your receipt.
        </p>
        <div className="amounts">
          <button type="button" data-sui="1">1 SUI</button>
          <button type="button" data-sui="5">5 SUI</button>
          <button type="button" data-sui="10">10 SUI</button>
        </div>
        <small>On testnet for now, so this sends test SUI.</small>
        <button type="button" className="close">close</button>
      </div>
    </>
  );
}
