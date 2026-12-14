# Lofiglow: Lofi's Winter Den

A voxel Christmas theme park starring Lofi the Yeti, built on Sui for CLAY Hackathon III. Every light in the Den stands for clean water: the Well of Light counts players on chain, and donations go straight to Lofi Foundation.

> Lofi's mission is to build a global brand on Sui and onboard communities into web3, with clean water as its cause. Lofiglow is a place where people meet Lofi, play, own what they win, give to the Foundation, and find the rest of the Lofi world, starting with a free game and no wallet.

## What you can do

- **Play together.** Every other player walks the Den as a yeti in their own colour, with their name (their short wallet address once connected) floating above, and the Sui panel counts the yetis online.
- **Play without a wallet, on a computer or a phone.**
  - Walk the Den, ride the Avalanche coaster and the Glow Wheel, catch the Flurry Parade, and play the minigames.
  - Win plushies at the Giant Claw.
  - A step-by-step guide shows what to do next and where it is.
  - On phones and tablets, a joystick and buttons replace the keyboard.
- **Keep it on Sui when you want to.**
  - Connect a wallet from the Sui panel. Slush signs in with Google, so no extension is needed.
  - **Gas is on us.** The game sponsors its own on-chain moments, so a brand-new wallet with no SUI can take part.
  - On chain you can:
    - light the Well of Light and get a soulbound Glow Lantern;
    - post minigame scores to leaderboards, replay-verified on the server for Snowman Stack and Ice Fishing;
    - claim plushies as objects you own and can trade through Kiosk marketplaces;
    - donate SUI that reaches Lofi Foundation's published address in the same transaction.
- **The Arena District, built to grow.** South of the stage, the hills step back round a walled quarter. Through its gate, the Lofi Arcade and the Giant Claw flank the avenue, which leads to the Lofi Big Top in the middle; eight plots for community arenas frame it.
  - A new minigame is one file plus one line in a registry. It gets its own plot, a gate sign and a leaderboard on Sui, and anyone can propose it on chain. See [ARENAS.md](ARENAS.md).
  - Three arenas stand there today: Snowman Stack, Penguin Round-Up and Ice Fishing.
  - An arena that breaks shows OUT OF ORDER on its plot, and the rest of the Den plays on.
- **The Lofi Arcade: games inside the game.** Just inside the district's gate stands an arcade hall of real cabinets, each running its own 2D pixel game on a live screen, with its own cabinet shape, control deck and poster on the wall. Sit down (E) and the screen fills the view:
  - **Lofi Leap**, a three-stage platformer: run, jump, bonk gift boxes and stomp soot Grumps on the way to the Well of Light;
  - **Snowball Storm**, a shooter: clear the smog clouds before they reach the snow;
  - **Ice Runner**, a runner: race down the mountain to deliver water by sunset;
  - **Water Works**, a pipe puzzle: lay pipe from the spring to the village well before the water arrives.

  Every round is **replayed on the server** before its score goes on chain, and a high-score wall shows each cabinet's top three on Sui. A new cabinet is one file (see [ARENAS.md](ARENAS.md#build-a-cabinet-for-the-lofi-arcade)).
- **The Mystic Games rides.** Six caves are cut into the hill walls, each with a lit marquee and a giant voxel icon of its ride on the rock above (a kart, a fish, a pickaxe…), and a portal at the end of its tunnel. **G** opens the Ride Pass, a game-store window of all six with a quick way to each cave.
  - **Walrus Fishing** is open: row out on a frozen grotto with the Walrus (a voxel model of the cyan walrus from the Mystic Games art), cast, strike, and reel against the line's tension. 19 fish from Old Boot to the Mystic Leviathan fill the Fishdex, and every three-minute session is replayed on the server before its score goes on chain.
  - Yeti Kart, SUI Surfers, Mystic Dungeon, Cave Tycoon and Jeet Escape are being built next; their caves already stand.
- **The Lofi Big Top.** A striped circus tent in the middle of the Arena District, with Lofi's flag on its peak and strings of lights down to the promenade, is the home of everything Lofi. Inside, under a ceiling of lights, a golden Lofi stands in the circus ring, and round the crimson walls hangs a gallery of lit posters like a cinema lobby, each showing the real product. Below every poster a tablet takes you there:
  - swap SUI for $LOFI on Aftermath, with the live price on the tablet;
  - the LOFI/SUI chart;
  - give to Lofi Foundation on chain;
  - the Mystic Yetis, the merch shop, the ambassadors, the CLAY hackathon and lofitheyeti.com.
- **The Den glows together.** Each player who lights the Well on chain moves everyone toward the next milestone (3, 10, 25, 50, 100 lights). Each milestone changes the world for all players, starting with an aurora over the ice mountain.
- **The Den Pass (Tab)** puts the whole ecosystem in one panel: your wallet and plush collection, every arena's live top ten, the district's plots, and the Well's on-chain totals and milestones.
- **Share a moment (K).** The game frames a photo of the scene as a Lofiglow card, ready to save or post on X. Winning a plush, setting a new best or reaching a milestone offers it automatically.
- **$LOFI holders** walk the Den in a ring of gold and get a cheaper go on the Giant Claw. Holdings are read from mainnet, and nothing is spent.

## How it answers CLAY's criteria

| Criterion | What Lofiglow does |
|---|---|
| **Novel, and able to scale long term** | A whole theme park rather than one minigame, with an **Arena SDK** that lets anyone add to it. New arenas get a plot, and an on-chain registry where anyone can propose one. Community milestones change the world as more people join. The Den has room to grow: open plots wait in the district. |
| **Onboards new users / adds TVL** | No wallet to play, Google sign-in through Slush, sponsored gas and phone controls, so the first on-chain step costs a new player nothing. The Lofi Big Top then leads to Lofi's own products: swapping for $LOFI, the Mystic Yetis, the ambassadors. Holder perks give people a reason to hold $LOFI. |
| **Uses Sui's resources well** | A Move package with five modules and 37 tests, using shared objects, soulbound and transferable NFTs, Display V2, a Kiosk `TransferPolicy` for plush trading, ed25519 attestations verified in Move over replay-verified rounds, sponsored transactions, dApp Kit with Slush, and gRPC reads. All the NFT art is stored on **Walrus**. |
| **Integrity and passion** | Donations go directly to Lofi Foundation's address in the same transaction; the contract never holds funds. The game is free to play: the Giant Claw costs snowflakes, not money, and there's no pay-to-win. Its limits are written down below. Everything is open source. |
| **X factor** | A 3D prologue cinematic (Lofi codes, sees the news, calls the Flurry), an arcade of 2D games inside the 3D game, other players walking the Den with you, an aurora the whole community unlocks, plush pets, share cards, and a museum of the Lofi world you can walk into. |

## Verified on chain (testnet)

- Package published: [`GS3LCq…tUAv`](https://suiscan.xyz/testnet/tx/GS3LCqzcwoycU7gWSbi8FHNKxKkCcFYeYhnpa6VBtUAv)
- A score posted from inside the game, signed by the attestor: [`ukC7rS…Jf55`](https://suiscan.xyz/testnet/tx/ukC7rScFVfpym4qKkUXZcigjZ7Q3CsL8pzPB8d2Jf55)
- A score from a brand-new wallet holding **0 SUI**, gas sponsored: [`CAsduv…bJnE`](https://suiscan.xyz/testnet/tx/CAsduvjM9niJxqY1yqe6gc5GWTdxF6NU8HGjbnSobJnE)
- A Snowman Stack round played in the browser, **replayed on the server** and matched before it was signed, then posted with sponsored gas: [`GNHTdD…pxyi`](https://suiscan.xyz/testnet/tx/GNHTdDmZdFkPfWCbdJgs1CZhDCNe3RCUQ1eaeGBVpxyi)
- The Kiosk `TransferPolicy<Plush>`: [`56YbzW…zTUp`](https://suiscan.xyz/testnet/tx/56YbzWHF3ojkzNN3MWxALee15ryAeQYZPNbzg7eMzTUp)
- A **Lofi Leap** round from an arcade cabinet, replayed on the server, posted from a brand-new wallet with sponsored gas: [`fxRWYd…x8Kj`](https://suiscan.xyz/testnet/tx/fxRWYdYnysPskcH9ZekeMkWHiRSr7qnWnS8rVfpx8Kj) (the four cabinet boards were registered and approved in [`61BjPR…kpQh3`](https://suiscan.xyz/testnet/tx/61BjPRtQ5M4DtAtvG4W4GMVFgrW7RU6mL23XLTYkpQh3))
- The Well of Light lit with sponsored gas, minting a Glow Lantern: [`9RHJQY…gLcF`](https://suiscan.xyz/testnet/tx/9RHJQYJoSTKPS9QJvPnTD87yHceGFmSDVJqzDbRzgLcF)
- All eight wallet images switched to **Walrus** blobs in one transaction, with no upgrade: [`DhwuYi…pKy`](https://suiscan.xyz/testnet/tx/DhwuYi8Fb4eCPMwDbfT8jkPFFd7nQzPzJ8tfe2uBApKy). For example, [the Golden Lofi plush](https://aggregator.walrus-testnet.walrus.space/v1/blobs/ppvmwqnejCB2U8jbN_jRNo9yhppOvCZpXrVcrqltiJo).

## Honest limits

- **Testnet.** Everything runs on testnet for now. Moving to mainnet means publishing the package there and funding the gas sponsor, and then donations become real gifts to the Foundation.
- **Replays prove the moves, not the player.** Every arcade round, and Snowman Stack and Ice Fishing rounds, are replayed on the server, so their scores must come from a valid set of inputs. A bot could still press the keys. Penguin Round-Up and the Den's own minigames are attested only, with score ceilings, rate limits, and daily caps on rare plushies.
- **One server's memory.** Several things live in a single server's memory: the attestor's and the sponsor's caps, used round seeds, and who's online. They reset when the server restarts and want a single long-running server. They should move to a store before mainnet.
- **Walrus storage is paid until about February 2027.** The NFT art lives on Walrus testnet until epoch 662. After that, the blobs need extending, which the deployer's wallet can do.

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

- **Replays.** `/api/round` hands out seeds sealed with an HMAC. Verified arenas and every arcade cabinet run on a fixed step with a seeded random and record their inputs, and `/api/attest` plays the round again with the game's own code (`src/game/arenas/replay.js` and `src/game/arcade/kit.js`, shared by browser and server) before signing.
- **Gas.** `/api/sponsor` co-signs as gas owner. It only sponsors `light_well`, `submit_score` and `claim_plush` on our package, with daily caps per address and per IP. Donations always use the player's own SUI. Enabling it needs `SPONSOR_SECRET_KEY` in `.env.local`, for a funded testnet key.
- **Scores and plushies.** `/api/attest` signs scores and prize claims after checking each arena's `maxScore`, a per-address rate limit and daily caps on rare plushies. The contract verifies the signature, the sender, the expiry and a single-use nonce.
- **What this does not prove.** The rounds run in the browser, so the server can't prove that a human played them. The caps above limit what a cheater can get.
- **Reads** go over gRPC; public JSON-RPC has been retired.
- **Wallets** connect through dApp Kit.

## Code

| | |
|---|---|
| `src/game/engine.js` | The three.js game: the scene, Lofi and his friends, the penguins, the festival rides, the Well of Light, and the HUD logic. |
| `src/game/fun/` | Snowflakes and Glow Level, the minigames, the parade and fireworks, the Gift Shop, the guide, the Den Pass (`pass.js`), community milestones (`milestones.js`), share cards (`share.js`), the Lofi Big Top (`bigtop.js`, with the product screenshots in `public/showcase/`) and the on-chain glue (`onchain.js`). |
| `src/game/touch.js` | Touch controls for phones and tablets. |
| `src/game/arcade/` | The Lofi Arcade: the hall and cabinets (`hall.js`), the 2D kit every cabinet game shares (`kit.js`: pixel font, sprites, Lofi, replay) and the games (`games/`, `registry.js`). |
| `src/game/arenas/` | The Arena SDK (`sdk.js`), the Arena District (`district.js`), the Giant Claw (`claw.js`) and the community arenas (`community/`, `registry.js`). |
| `src/sui/` | The wallet, Sui reads and writes (`chain.js`), and the deployment ids. |
| `src/app/api/attest/` | The score and prize attestor. |
| `src/app/api/sponsor/` | The gas sponsor. |
| `src/app/api/round/`, `src/app/api/presence/` | Sealed seeds for replay-verified rounds, and who else is in the Den. |
| `src/components/` | The React HUD and screens. |
| `move/lofiglow/` | The Move package, its tests, its NFT art and its deployment notes. |
| `tools/` | The voxel model and world builders. |

### The Den

A theme-park layout: Santa Plaza in the middle, the Flurry Loop promenade round it, Main Street to the gate, the Well of Light in front of Lofi's cave, and six lands outside the loop (Snowball Yard, Ice Rink, Reindeer Stable, Candy Corner, Christmas Market, Campfire Hill), with pine-covered snow hills all round. Past the gate, the festival boulevard runs to the Festival Stage between the Avalanche coaster and the sleigh-race stadium. Goals: light the well, find the twelve Glow Drops, visit every land, play the minigames. South of the stage, the hills step back round the **Arena District**: the Lofi Arcade and the Giant Claw just inside its gate, the Lofi Big Top in the middle with a ring promenade round it, and eight walled plots for community arenas framing it all.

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
