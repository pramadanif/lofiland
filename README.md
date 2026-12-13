# Lofi's Winter Den

A voxel Christmas scene on three.js starring Lofi the Yeti, for CLAY Hackathon III.

## Run

Like hushfarm, it's a Next.js app:

```sh
pnpm install
pnpm dev          # http://localhost:3000
```

`pnpm assets` regenerates our own GLBs and copies the vendor props and audio (needs ffmpeg and the packs from PLAN.md §4 in `assets/vendor/`); `pnpm assets:lofi` and `pnpm assets:habitat` only rebuild our own models. URL options: `?play` skips the title screen, `?stats` shows draw calls and frame rate, `?cam=px,py,pz,tx,ty,tz` holds a fixed camera for screenshots. `/preview.html` shows Lofi from the four reference-sheet angles.

### Code

- `src/app/`: the page, the layout and the shared pixel UI styles.
- `src/components/screens/`: the pixel-art loading screen and the console-style title screen.
- `src/components/hud/`: quest log, minimap, area banner, `[E]` prompt, toasts, controls, music button.
- `src/game/engine.js`: the three.js game: scene, Lofi and his friends, penguins, the festival rides, the Well of Light, the HUD logic.
- `src/game/loading.js`: the animated loading screen.

### The Den

A theme-park layout: Santa Plaza in the middle, the Flurry Loop promenade round it, Main Street to the gate, the Well of Light in front of Lofi's cave, and six lands outside the loop (Snowball Yard, Ice Rink, Reindeer Stable, Candy Corner, Christmas Market, Campfire Hill), with pine-covered snow hills all round. Past the gate, the festival boulevard runs to the Festival Stage between the Avalanche coaster and the sleigh-race stadium. Goals: light the well, find the twelve Glow Drops, visit every land, play the three minigames.

### What keeps you playing (`src/game/fun/`)

- **❄ Snowflakes and Glow Level**: trails of snowflakes along every path (golden ones are worth 5), pulled in as you pass, chiming up the scale when you chain them; they grow back. Every flake is XP; levelling up sets off fireworks.
- **Minigames** (walk into the glowing ring, press E): Gift Catch at the Christmas Market, Snowball Smash at the Snowball Yard, and the Avalanche Ride, a first-person lap of the coaster. Countdown, combos up to x4, best scores, snowflakes for your score.
- **Shows on a schedule**: the Flurry Parade (floats with Santa Lofi, a tree and snowmen, a marching band, a penguin troupe) comes out of Main Street for a lap of the loop, then fireworks go up behind the ice mountain. The HUD counts down to the next one.
- **Gift Shop and daily gift**: six voxel hats for Lofi, bought with snowflakes; a daily present outside the shop that gives more for every day in a row.
- **Chatty friends**: walk past one of Lofi's friends and they tell you something worth doing next.

Progress is kept in the browser (localStorage). `?debug` exposes the player and game state on `window.__dbg`.

## Assets

| File | What |
|---|---|
| `public/models/lofi.glb` | Lofi, ~150 voxels tall, 1.9 m. Faces +z, feet at y = 0. |
| `public/models/habitat.glb` | The terraced ice cliff with Lofi's cave, and the community Christmas tree. Meshes: `Cliff` (0.2 m voxels), `Ice`, `Tree` (0.1 m), `FairyLights` (unlit, meant for bloom). |
| `public/models/npc.glb`, `npc_hat.glb` | Lofi's friends (the Flurry): a low-res Lofi, plain and with a Santa hat and scarf. Vertex alpha tags fur / face / accessory voxels so the viewer recolours each instance. |
| `public/models/world.json` | The layout the viewer draws: plaza, paths, zones, every prop placement and light anchors, in metres. |
| `public/models/kenney/` | Kenney Coaster Kit pieces (track, supports, cars, station, stalls), copied by `tools/vendor.mjs`. |
| `public/models/props/` | CC0 props (ZaddyFi winter pack, Makovice Cold Biome), copied by `tools/vendor.mjs`. |
| `public/audio/` | Music and SFX converted to MP3 by `tools/vendor.mjs`; see `SOURCES.txt` and `CREDITS.md`. |

Both GLBs are generated procedurally by `tools/` and use `KHR_mesh_quantization`, which three.js `GLTFLoader` supports out of the box. Lighting AO is baked into the vertex colours. Serve the files with gzip or brotli: they compress about 4×.

- `tools/voxel.mjs`: voxel grid, noise, AO mesher with greedy merging, GLB writer.
- `tools/lofi.mjs`: the character. The face layout, the proportions and the palette were measured from the reference sheet.
- `tools/layout.mjs`: the world layout (hub, loop, lands, hills, festival grounds), where every vendor prop stands, the NPCs and penguins.
- `tools/habitat.mjs`: the ice mountain with the cave, the snow hills, the community Christmas tree and the Well of Light.
- `tools/vendor.mjs`: copies the vendor models the scene uses and converts the audio.
