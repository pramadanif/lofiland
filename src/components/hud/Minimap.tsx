// Top-right: a north-up minimap that follows Lofi, and the name of where he is.
export default function Minimap() {
  return (
    <>
      <div id="mapWrap" title="Park map (M)">
        <canvas id="minimap" width={172} height={172} />
      </div>
      <div id="areaTag" />
    </>
  );
}
