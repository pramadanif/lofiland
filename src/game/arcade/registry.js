// The cabinets in the Lofi Arcade, from the door inwards. Each is a 2D game
// in one file (see kit.js for what a game is); the score server imports
// this list to replay rounds before it signs a score.
import lofiLeap from './games/lofi-leap.js';
import snowballStorm from './games/snowball-storm.js';
import iceRunner from './games/ice-runner.js';
import waterWorks from './games/water-works.js';

export default [lofiLeap, snowballStorm, iceRunner, waterWorks];
