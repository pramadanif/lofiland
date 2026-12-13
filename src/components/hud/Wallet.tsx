// Snowflakes, Glow Level and the countdown to the next show.
export default function Wallet() {
  return (
    <>
      <div id="wallet" className="pxbox hidden">
        <span className="flake">❄</span>
        <b id="flakes">0</b>
        <div className="lvl">
          GLOW LV <b id="lvl">1</b>
          <div className="xp">
            <i id="xpFill" />
          </div>
        </div>
      </div>
      <div id="showChip" className="hidden" />
    </>
  );
}
