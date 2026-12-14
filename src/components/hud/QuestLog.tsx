// Top-left: the event day and the three goals, ticked off by the engine.
export default function QuestLog() {
  return (
    <div id="quest" className="pxbox">
      <div className="day">12 DAYS OF FLURRY</div>
      <ul>
        <li id="qWell"><span className="box" />Light the Well of Light</li>
        <li id="qDrops"><span className="box" />Find Glow Drops<span className="n">0/12</span></li>
        <li id="qLands"><span className="box" />Explore Lofiland<span className="n">0/14</span></li>
        <li id="qGames"><span className="box" />Play the minigames<span className="n">0/3</span></li>
      </ul>
    </div>
  );
}
