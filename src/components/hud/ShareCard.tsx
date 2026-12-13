// The share card (K): a framed photo of the moment, to save or post on X.
// Filled in by src/game/fun/share.js.
export default function ShareCard() {
  return (
    <div id="share" className="pxbox hidden">
      <div className="who">SHARE A MOMENT</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="Your Lofiglow moment" />
      <div className="actions">
        <button type="button" data-act="post">POST ON X</button>
        <button type="button" data-act="save">SAVE IMAGE</button>
        <button type="button" data-act="close" className="close">CLOSE</button>
      </div>
      <small>Saving and attaching the image makes the post shine.</small>
    </div>
  );
}
