// The Sui panel: play as a guest in one click, or connect any Sui wallet
// (Slush signs in with Google, no extension); the Den's lights and Lofiland's own numbers as counted on chain
// (players, scores, gifts via the park), and the one thing you
// can do on chain right now (press P). Plus the Well of Light's donation
// card. Driven by src/game/fun/onchain.js.
export default function SuiPanel() {
  return (
    <>
      <div id="sui" className="pxbox hidden">
        <div className="head">
          ◆ ON SUI <span className="net">testnet</span>
        </div>
        <button id="guestBtn" type="button" className="guest hidden">
          PLAY AS GUEST
        </button>
        <div id="guestNote" className="gnote hidden" />
        <div id="suiConnect" />
        <div className="row">
          <span>Lofiland lights</span>
          <b id="suiLights">…</b>
        </div>
        <div className="row">
          <span>Yetis online</span>
          <b id="suiOnline">1</b>
        </div>
        <div className="row" title="Different wallets that have played on chain">
          <span>Players on Sui</span>
          <b id="suiPlayers">…</b>
        </div>
        <div className="row" title="Scores posted to the on-chain boards">
          <span>Scores on Sui</span>
          <b id="suiScores">…</b>
        </div>
        <div className="row" title="Gifts to Lofi Foundation from inside Lofiland: real SUI on mainnet">
          <span>Given via Lofiland</span>
          <b id="suiGiven">…</b>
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
          A gift is <b>real SUI on Sui mainnet</b>, sent from your wallet straight to <b>Lofi Foundation</b>&apos;s
          published address; the game never holds it. Your <b>Patron Lantern</b> receipt is minted free on testnet,
          where the rest of Lofiland plays.
        </p>
        <div className="amounts">
          <button type="button" data-sui="1">1 SUI</button>
          <button type="button" data-sui="5">5 SUI</button>
          <button type="button" data-sui="10">10 SUI</button>
        </div>
        <div className="own">
          <button type="button" className="less" aria-label="Give less">−</button>
          <label><input id="giftAmount" type="text" inputMode="decimal" autoComplete="off" maxLength={8} defaultValue="1" aria-label="Amount in SUI" /> SUI</label>
          <button type="button" className="more" aria-label="Give more">+</button>
        </div>
        <button type="button" className="give">GIVE 1 SUI</button>
        <small className="price" />
        <small>Mainnet only for gifts: playing, scores and keepsakes stay free on testnet.</small>
        <button type="button" className="close">close</button>
      </div>
    </>
  );
}
