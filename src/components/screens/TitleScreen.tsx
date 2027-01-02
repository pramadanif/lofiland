// Console-style title screen over the live 3D scene: logo, PRESS ENTER, a
// short menu and an RPG dialogue box; Lofi pitches the well in a bubble.
// The engine wires up the keys, the menu cursor and the dialogue pages.
export default function TitleScreen() {
  return (
    <>
      <div id="start" className="hidden">
        <div id="titleLogo">
          <div className="logo">
            LOFI<span className="glow">LAND</span>
          </div>
          <div className="tagline">Lofi&apos;s theme park on Sui · every light stands for clean water</div>
          <div className="ribbon">✦ FREE TO PLAY IN YOUR BROWSER ✦</div>
        </div>
        <div id="press">PRESS ENTER</div>
        <nav id="menu" className="hidden">
          <button data-act="play" className="sel">START</button>
          <button data-act="well">
            LIGHT A WELL<small>Lofi Foundation · clean water</small>
          </button>
          <button data-act="how">HOW TO PLAY</button>
          <button data-act="prologue">PROLOGUE</button>
          <button data-act="credits">CREDITS</button>
        </nav>
        <div id="dialog" className="pxbox hidden">
          <div className="who" />
          <div className="body" />
          <div className="more">▼</div>
        </div>
        <div id="corner">
          CLAY HACKATHON III · BUILT ON SUI
          <br />
          <span>Fan-made · Lofi the Yeti is a brand of Lofi The Yeti Corp.</span>
        </div>
      </div>
    </>
  );
}
