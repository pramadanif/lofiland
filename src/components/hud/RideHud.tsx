// On a Mystic Games ride: the ride's name, the clock and the score along the
// top, the ride's own HUD, and the end-of-session card. Driven by
// src/game/rides/runtime.js (and each ride's ride.js for its own HUD).
export default function RideHud() {
  return (
    <div id="ride" className="hidden">
      <div className="ride-top">
        <span id="rideName" className="ride-name" />
        <span className="ride-clock">⏱ <b id="rideTime">3:00</b></span>
        <span className="ride-score">SCORE <b id="rideScore">0</b></span>
      </div>
      <button type="button" id="rideLeave">ESC · LEAVE</button>
      <div id="rideHud" />
      <div id="rideResult" className="hidden" />
    </div>
  );
}
