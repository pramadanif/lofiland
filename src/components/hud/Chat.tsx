// A friend's speech bubble, and the floating "+3 ❄" pops.
export default function Chat() {
  return (
    <>
      <div id="chat" className="pxbox hidden">
        <div className="who" />
        <div className="body" />
      </div>
      <div id="pops" />
    </>
  );
}
