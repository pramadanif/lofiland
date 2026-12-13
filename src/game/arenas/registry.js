// Every community arena in the Den, in plot order (nearest the Arena
// District's gate first). To add yours: write community/<id>.js (copy
// community/_template.js) and add one import below.
import snowmanStack from './community/snowman-stack.js';
import penguinRoundup from './community/penguin-roundup.js';
import iceFishing from './community/ice-fishing.js';

export default [
  snowmanStack,
  penguinRoundup,
  iceFishing,
];
