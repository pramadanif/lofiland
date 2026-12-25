// The rules of every ride that keeps a score, without their scenes: what the
// score server imports to replay a session before it signs (src/app/api/attest).
import walrusFishing from './walrus/fishing.js';
import caveTycoon from './cave-tycoon/rules.js';
import yetiKart from './yeti-kart/rules.js';
import suiSurfers from './sui-surfers/rules.js';
import mysticDungeon from './mystic-dungeon/rules.js';
import jeetEscape from './jeet-escape/rules.js';
import codingCave from './coding-cave/rules.js';

export default [walrusFishing, caveTycoon, yetiKart, suiSurfers, mysticDungeon, jeetEscape, codingCave];
