# Lofiglow: Lofi's Winter Den

A voxel Christmas theme park starring Lofi the Yeti, built on Sui for CLAY Hackathon III. Every light in the Den stands for clean water: the Well of Light counts players on chain and sends donations straight to Lofi Foundation.

- **Play without a wallet.** Walk the Den, ride the coaster and the Glow Wheel, play the minigames, win plushies at the Giant Claw. A step-by-step guide shows what to do and where.
- **Keep it on Sui when you want to.** Connect a wallet from the Sui panel (Slush signs in with Google, no extension needed). **Gas is on us**: the game sponsors its own on-chain moments, so a brand-new wallet with no SUI can join in. You can light the Well of Light on chain and get a soulbound Glow Lantern, post minigame scores to server-attested leaderboards, claim Giant Claw plushies as objects you own and can trade, and donate SUI that goes to Lofi Foundation's published address in the same transaction. Holding $LOFI on mainnet gets you a cheaper Giant Claw.
- **Built to grow.** The Arena District, a walled quarter south of the stage, has twelve plots for community arenas. Any new minigame is one file plus one line in a registry, and it gets a plot, a gate sign and a leaderboard on Sui. See [ARENAS.md](ARENAS.md).
- **The Den glows together.** Every player who lights the Well of Light on chain moves everyone toward the next milestone (3, 10, 25, 50 and 100 lights). Each milestone changes the world for all players, starting with an aurora over the ice mountain. A sign over the well counts down to the next one.
- **The Den Pass** (Tab) is the ecosystem in one panel: your wallet and collection, every arena's live top ten, the district's plots, and the Well's on-chain totals and milestones.
- **Share a moment** (K). The game photographs the scene and frames it as a Lofiglow card, ready to save or post on X with a line about Lofi Foundation's wells. Big moments, like winning a plush, setting a new best or reaching a milestone, offer this on their own.
- **$LOFI holders** walk the Den in a ring of gold and get a cheaper go on the Giant Claw. Holdings are read from mainnet, and nothing is spent.

## Run

It's a Next.js app:

```sh
pnpm install
pnpm dev          # http://localhost:3000
```

The game runs with no configuration. Posting scores and claiming plushies also needs the attestor key in `.env.local` (`ATTESTOR_SECRET_KEY`, the base64 32-byte ed25519 seed whose public key is set on chain; see [move/lofiglow/README.md](move/lofiglow/README.md)).

URL options:

- `?play` skips the title screen.
- `?debug` exposes the game state on `window.__dbg`.
- `?stats` shows draw calls and frame rate.
- `?cam=px,py,pz,tx,ty,tz` holds a fixed camera for screenshots.
- `?burner` adds a throwaway testnet wallet for trying the on-chain flow.

`pnpm assets` regenerates our own GLBs and copies the vendor props and audio. It needs ffmpeg and the packs listed in CREDITS.md, placed in `assets/vendor/`. `pnpm assets:habitat` rebuilds only the hills, the ice mountain and `world.json`.

## On Sui

The Move package [`move/lofiglow`](move/lofiglow) is live on **testnet** at [`0xe8b5…b892`](https://suiscan.xyz/testnet/object/0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892). It has 37 Move tests.

| Module | What it does |
|---|---|
| `den` | The shared Well of Light. Each address can light it once, which mints a soulbound **Glow Lantern**. |
| `arena` | The community arena registry. Anyone can propose an arena, and maintainers approve it. Each arena keeps a top-10 leaderboard of ed25519-attested scores, and a player's first score mints a soulbound **Arena Badge**. |
| `donate` | `donate<T>` forwards the whole coin to Lofi Foundation's address in the same call (the contract never holds funds) and mints a **Patron Lantern** receipt. |
| `plush` | Giant Claw prizes as transferable `Plush` objects, from Common to a Legendary Golden Lofi. |
| `gallery` | Display V2 metadata, so all of these show properly in wallets. |

How the pieces fit together:

- **Gas.** `/api/sponsor` co-signs as gas owner. It only sponsors `light_well`, `submit_score` and `claim_plush` on our package, with daily caps per address and per IP. Donations always use the player's own SUI. Enabling it needs `SPONSOR_SECRET_KEY` in `.env.local`, for a funded testnet key.
- **Scores and plushies.** `/api/attest` signs scores and prize claims after checking each arena's `maxScore`, a per-address rate limit and daily caps on rare plushies. The contract verifies the signature, the sender, the expiry and a single-use nonce.
- **What this does not prove.** The rounds run in the browser, so the server can't prove that a human played them. The caps above limit what a cheater can get.
- **Reads** go over gRPC; public JSON-RPC has been retired.
- **Wallets** connect through dApp Kit.

## Code

| | |
|---|---|
| `src/game/engine.js` | The three.js game: the scene, Lofi and his friends, the penguins, the festival rides, the Well of Light, and the HUD logic. |
| `src/game/fun/` | Snowflakes and Glow Level, the minigames, the parade and fireworks, the Gift Shop, the guide, the Den Pass, and the on-chain glue (`onchain.js`). |
| `src/game/arenas/` | The Arena SDK (`sdk.js`), the Arena District (`district.js`), the Giant Claw (`claw.js`) and the community arenas (`community/`, `registry.js`). |
| `src/sui/` | The wallet, Sui reads and writes (`chain.js`), and the deployment ids. |
| `src/app/api/attest/` | The score and prize attestor. |
| `src/components/` | The React HUD and screens. |
| `move/lofiglow/` | The Move package, its tests, its NFT art and its deployment notes. |
| `tools/` | The voxel model and world builders. |

### The Den

A theme-park layout: Santa Plaza in the middle, the Flurry Loop promenade round it, Main Street to the gate, the Well of Light in front of Lofi's cave, and six lands outside the loop (Snowball Yard, Ice Rink, Reindeer Stable, Candy Corner, Christmas Market, Campfire Hill), with pine-covered snow hills all round. Past the gate, the festival boulevard runs to the Festival Stage between the Avalanche coaster and the sleigh-race stadium. Goals: light the well, find the twelve Glow Drops, visit every land, play the three minigames. South of the stage, the hills step back round the **Arena District**: an avenue of walled plots for community arenas, with the Giant Claw in its plaza.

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
