# Build an arena for Lofi's Winter Den

Anyone can add a minigame to the Den. Your arena gets:

- **its own plot in the Arena District**, the walled quarter south of the festival stage: 16 m square, with an ice wall, a gate sign carrying your arena's name and your handle, a start pad, and a board at the gate showing your top three on Sui;
- the Den's **minigame runner**: 3-2-1-GO, timer, score bar, combos (every 5 in a row adds ×1, up to ×4), the result card, best scores and snowflake rewards;
- once approved on chain, **a Sui leaderboard** (top 10, server-attested scores) and a **soulbound badge** for everyone who plays it.

It is one JavaScript file and one line in a registry. No engine to learn beyond [three.js](https://threejs.org/docs/).

## Quick start

```bash
pnpm install
cp src/game/arenas/community/_template.js src/game/arenas/community/my-arena.js
```

1. Open `my-arena.js`, change `id` to `my-arena` (kebab-case, unique), and set `name`, `author`, `description` and `hint`.
2. Add one line to `src/game/arenas/registry.js`:
   ```js
   import myArena from './community/my-arena.js';
   export default [snowmanStack, myArena];
   ```
3. `pnpm dev`, open http://localhost:3000, press START and walk south down the festival boulevard, round the stage and through the **Arena District** gate. Arenas fill the plots in registry order, nearest the gate first; walk onto your plot's start pad and press **E**.

Everything you build stays inside your plot: the play area is at most 7 m across each way from the middle, inside the wall, so no arena can spill into the street or a neighbour's plot.

Three complete, commented arenas to learn from:

| Arena | Shows you how to |
|---|---|
| [`snowman-stack.js`](src/game/arenas/community/snowman-stack.js) | run a timing game with a locked camera, combos and perfect drops |
| [`penguin-roundup.js`](src/game/arenas/community/penguin-roundup.js) | let Lofi walk freely (`lockMove: false`) and steer creatures that react to him |
| [`ice-fishing.js`](src/game/arenas/community/ice-fishing.js) | use press and hold input, with a reel bar built from 3D boxes |

## The arena file

```js
import { defineArena } from '../sdk.js';

export default defineArena({
  id: 'my-arena',
  name: 'MY ARENA',
  author: 'your-handle',
  description: 'One line that sells it on the plot sign.',
  hint: 'One line on how to play',
  size: 6,           // play area radius in metres, 3–7 (inside your plot's wall)
  duration: 30,      // seconds; 0 = untimed (return 'done' from tick to end)
  lockMove: false,   // true: you take the controls and Lofi stands still
  maxScore: 300,     // the best a fair round can reach
  color: '#8a5cd6',  // the gate posts, sign and board
  setup(kit) {
    // build your meshes once and add them to kit.stage
    return {
      begin(api) {},          // a round starts
      tick(t, dt, api) {},    // every frame of the round
      finish() {},            // the round is over: reset for next time
    };
  },
});
```

### What `setup` gets (`kit`)

| | |
|---|---|
| `THREE` | three.js |
| `stage` | your group, centred on your plot. Add meshes here; it stands in the plot all the time, so make it look good between rounds too. |
| `radius`, `center` | your play area's radius (at most 7 m), and its centre in world coordinates `[x, z]` |
| `player` | Lofi: `player.pos` (world coordinates) and `player.yaw` |
| `models` | the Den's loaded props by name (`gift_red_gold`, `snow_pine_medium`, …) to clone |
| `util` | `instancedFrom` (many copies of a model, cheap), `groundRing`, `labelSprite` |
| `sfx` | `tick`, `pop`, `thud`, `buzz`, `chime`, `goldChime`, `fanfare`, `whoosh` (synthesised, no files) |
| `input` | `input.pressed()` is the action button (Space, Enter, click or tap) once per press; `input.pressed('KeyF')` for a key; `input.held('KeyA')` |

### What `begin` and `tick` get (`api`)

| | |
|---|---|
| `api.playing` | false during the countdown and the result card |
| `api.add(n, [x, y, z])` | score `n` points with a popup at a world position; combos multiply it |
| `api.bad(n, at)` | lose `n` points and the combo |
| `api.drop(at)` | lose the combo only |
| `api.camera(cam => …)` | take the camera (call it every frame you want it) |
| `api.status(text)` | the line shown in place of a timer in untimed arenas |

## Replay-verified scores (optional, recommended)

Set `verify: true` and your scores get the strongest check the Den has. The round runs on a fixed 1/60 s step, and the game records every press. Before signing a score, the score server plays the round again with your own arena code, and the score must match exactly. Three rules make that work:

1. **Use `kit.random()`, never `Math.random()`, for anything that affects the score.** It's seeded by the server for each round. `Math.random()` is still fine for purely visual things, like the way a fallen snowball tumbles.
2. **Read input only through `kit.input`.**
3. **Time things with `dt` in `tick`, never with `setTimeout` or the clock.**

Snowman Stack and Ice Fishing are verified this way. Penguin Round-Up isn't, because its score depends on where you walk, so it relies on the attested checks instead.

## Rules for a good arena

- **Fair `maxScore`.** The score server refuses anything above it, so set it to what a great player can really reach.
- **Small and self-contained.** Build from primitives, the Den's `models`, or canvas textures. No network calls, no new dependencies.
- **Clean up in `finish`.** The next round, and the next player, start fresh.
- **Nothing you do can break the Den.** If your arena throws an error, in `setup` or during a round, its plot shows OUT OF ORDER and the error goes to the console. Everything else plays on.
- **Readable at a glance.** A one-line hint should be enough to play.
- **Kind.** It's a cosy, charity-minded park: nothing that would upset a kid.

## From a pull request to a leaderboard on Sui

1. **Open a pull request** with your arena file and the registry line. A maintainer plays it and reviews the code.
2. **Propose it on chain.** Anyone can call `arena::submit_arena` with the arena's slug (its `id`), name and source URL; the author address is recorded as yours. See [`move/lofiglow/README.md`](move/lofiglow/README.md).
3. **Approval.** When the pull request is merged, the maintainers approve the arena on chain (`arena::approve_arena`).
4. **Scores.** After a round, players can post their score. The game server checks it against your `maxScore` and signs it (ed25519); the Move contract verifies that signature, keeps the top 10 and mints a soulbound **Arena Badge** to each player the first time they post in your arena.

## Ideas to steal

Ice fishing (timing), penguin herding (steer a flock into a pen), sled jump (hold to charge, release to fly), snowball duel against a yeti bot, gift-wrapping rhythm game, an aurora memory game, a frozen-lake curling round.
