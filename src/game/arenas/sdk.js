// The Arena SDK: how anyone can add a new minigame to the Den.
//
// An arena is one file that default-exports defineArena({...}). It gets its
// own cabinet in the Community Arcade and its own pocket of snowfield
// beyond the hills (as big as it asks for, up to 24 m radius), the shared
// 3-2-1-GO / timer / combo / result flow, snowflake rewards, a best score,
// and (once it is approved on chain) a Sui leaderboard and a badge for
// everyone who plays it. See ARENAS.md for the walkthrough and
// community/snowman-stack.js for a complete example.

/**
 * @typedef {object} ArenaKit  what an arena gets when it is set up
 * @property {typeof import('three')} THREE
 * @property {import('three').Group} stage   your own group, centred on your pocket arena; add your meshes here.
 *   It is shown while your arena runs and hidden otherwise, so you never clean up the scene yourself.
 * @property {number} radius                 the play area's radius in metres (the stage's origin is its centre)
 * @property {number[]} center               the play area's centre in world coordinates, [x, z]
 * @property {{ pos: import('three').Vector3, yaw: number }} player   Lofi, in world coordinates
 * @property {Record<string, import('three').Object3D>} models   the Den's loaded props by name (gifts, trees, ...)
 * @property {object} util                   instancedFrom, groundRing, labelSprite (src/game/fun/util.js)
 * @property {object} sfx                    tick, pop, thud, buzz, chime, goldChime, fanfare, whoosh
 * @property {ArenaInput} input
 *
 * @typedef {object} ArenaInput
 * @property {(code?: string) => boolean} pressed   true once per press: a key code ('Space', 'KeyF', ...)
 *   or, with no argument, "the action button": Space, Enter, a click or a tap
 * @property {(code: string) => boolean} held       is the key down right now
 *
 * @typedef {object} RoundApi  what begin/tick get from the runner
 * @property {boolean} playing                    false during the countdown and the result card
 * @property {(n: number, at: number[]) => void} add    score n points at a world position (combos multiply it)
 * @property {(n: number, at: number[]) => void} bad    lose n points and the combo
 * @property {(at: number[]) => void} drop        lose the combo only
 * @property {(text: string) => void} status      the line shown instead of a timer (rides, untimed arenas)
 * @property {(fn: (camera: import('three').Camera) => void) => void} camera   take the camera every frame
 *
 * @typedef {object} ArenaRound  what setup returns
 * @property {(api: RoundApi) => void} begin
 * @property {(t: number, dt: number, api: RoundApi) => (void|'done')} tick   return 'done' to end an untimed round
 * @property {() => void} finish
 *
 * @typedef {object} ArenaSpec
 * @property {string} id            kebab-case and unique; also the slug of its on-chain leaderboard
 * @property {string} name          shown on the cabinet and the score bar
 * @property {string} author        your name or handle
 * @property {string} description   one line for the cabinet card
 * @property {string} hint          one line shown while playing
 * @property {number} [size]        your play area's radius in metres, 4 to 24 (default 8); the floor, the ice
 *   wall round it and the pines beyond are built to fit
 * @property {string} [ground]      the floor's colour (default packed snow)
 * @property {number} [duration]    seconds per round; 0 for an untimed round that ends when tick returns 'done'
 * @property {boolean} [lockMove]   true if the arena takes the controls (Lofi stops walking)
 * @property {number} [maxScore]    the highest score a fair round can reach; the score server refuses more
 * @property {string} [color]       the cabinet's colour
 * @property {(score: number) => number} [reward]   snowflakes for a score (default: a tenth of it, at least 1)
 * @property {(kit: ArenaKit) => ArenaRound} setup  build your meshes once and return the round's hooks
 */

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** @param {ArenaSpec} spec */
export function defineArena(spec) {
  const problems = [];
  if (!ID.test(spec.id || '')) problems.push('id must be kebab-case, like "snowman-stack"');
  for (const k of ['name', 'author', 'description', 'hint']) if (typeof spec[k] !== 'string' || !spec[k]) problems.push(`${k} is required`);
  if (typeof spec.setup !== 'function') problems.push('setup(kit) is required');
  if (problems.length) throw new Error(`Arena "${spec.id || '?'}": ${problems.join('; ')}`);
  return {
    duration: 40,
    lockMove: true,
    maxScore: 1000,
    color: '#2c5ea8',
    reward: (score) => Math.max(1, Math.round(score / 10)),
    ...spec,
  };
}
