// Bottom-left key guide; fades out after the first few seconds of play.
export default function Controls() {
  return (
    <div id="hud" className="pxbox">
      <kbd>WASD</kbd> walk &nbsp;<kbd>SHIFT</kbd> run &nbsp;<kbd>SPACE</kbd> jump &nbsp;<kbd>E</kbd> use &nbsp;<kbd>M</kbd> map &nbsp;<kbd>Y</kbd> wardrobe &nbsp;<kbd>V</kbd> <b id="view">Third person</b> &nbsp;<kbd>TAB</kbd> pass &nbsp;<kbd>?</kbd> all keys
      <br />
      <span className="muted" id="hint">Drag to look around · scroll to zoom</span>
      <span className="muted" id="stats" />
    </div>
  );
}
