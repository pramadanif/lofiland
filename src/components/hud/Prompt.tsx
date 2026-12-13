// "[E] …" when Lofi stands next to something he can use, and one-off toasts.
export function Prompt() {
  return (
    <div id="prompt" className="pxbox hidden">
      <kbd>E</kbd>
      <span />
    </div>
  );
}

export function Toast() {
  return (
    <div id="toast" className="pxbox hidden">
      <div className="who" />
      <div className="body" />
    </div>
  );
}
