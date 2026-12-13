// The Gift Shop's hat counter. The engine fills in the items.
export default function ShopPanel() {
  return (
    <div id="shop" className="pxbox hidden">
      <div className="who">GIFT SHOP</div>
      <div className="wallet">
        You have <b>0</b> ❄
      </div>
      <div className="items" />
      <div className="foot">
        <kbd>↑↓</kbd> choose · <kbd>ENTER</kbd> buy / wear · <kbd>E</kbd> leave
        <button className="close" type="button">✕</button>
      </div>
    </div>
  );
}
