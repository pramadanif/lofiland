# Contributing to Lofiland

Thanks for wanting to help light up Lofiland.

## The easiest way in: build an arena

New minigames are the best first contribution: one file, one registry line, and your arena gets its own walled plot in the Arena District and (once approved) a leaderboard on Sui. Start with **[ARENAS.md](ARENAS.md)**.

## Running it

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Handy URL flags: `?play` skips the title screen, `?debug` exposes `window.__dbg`, `?stats` shows frame stats.

## Layout

| | |
|---|---|
| `src/game/engine.js` | the three.js engine: world, Lofi, camera, HUD wiring |
| `src/game/fun/` | snowflakes, minigames, parade, shop, the guide |
| `src/game/arenas/` | the Arena SDK, the Arena District, the Giant Claw and the community arenas |
| `src/components/` | the React HUD and screens |
| `move/lofiglow/` | the Sui Move package (Well of Light, arenas, donations) |
| `tools/` | the voxel model and world builders (`node tools/build.mjs`) |

## Pull requests

- Keep changes focused, and say what you played to check them.
- Match the code around you: plain JavaScript in the game, short comments that explain why.
- Third-party assets must be free to use; add them to [CREDITS.md](CREDITS.md).
