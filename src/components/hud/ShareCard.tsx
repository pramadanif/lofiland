// The share card (K): a framed photo of the moment, to save or post on X.
// Filled in by src/game/fun/share.js.
export default function ShareCard() {
  return (
    <div id="share" className="pxbox hidden">
      <div className="who">YOUR LOFILAND TICKET</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="Your Lofiland moment" />
      <div className="actions">
        <button type="button" data-act="post">POST ON X</button>
        <button type="button" data-act="save">SAVE IMAGE</button>
        <button type="button" data-act="close" className="close">CLOSE</button>
      </div>
      <small>Save the ticket and attach it to your post: it shines on X.</small>
    </div>
  );
}
