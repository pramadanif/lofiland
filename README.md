<p align="center"><img src="public/lofiland-logo.png" alt="Lofiland" width="180"></p>

# 🎢 Lofiland

**A multiplayer voxel theme park starring Lofi the Yeti, built on Sui.** Fifteen scored games, rides and
an arcade in one shared world you walk with other players, free, with no wallet. When you want it, it all
goes on chain: scores that are **replayed by the server before they're signed** and checked by Move,
keepsakes you own, a mine that keeps digging while you're away, your own **Mystic Yeti** worn by Lofi, and
**real SUI gifts to Lofi Foundation on mainnet**, shown live on a videotron in the park. Every light in
Lofiland stands for clean water.

> **▶️ Play:** _live link added at deploy_ · for judges, add **`?judge`** to the link: straight into the park, no wallet, no gas.
> **🎬 Demo video:** _added at submission_ · **Code:** https://github.com/pramadanif/lofiglow
> Built for **CLAY Hackathon III** (Lofi × Sui, mini-game track) on the Sui stack: Move, Walrus, sponsored gas, Google sign-in.

<p align="center"><img src="docs/screenshots/park.jpg" alt="Lofiland from above: the Big Top, the Glow Wheel, the Devil's Drop, the Well of Light and the lands round Santa Plaza" width="900"></p>

---

## Why it's different

Most entries are one minigame with a leaderboard. Lofiland is a place.

- 🎡 **A whole park, not one minigame.** 6 cave rides, 4 arcade cabinets, 5 minigames, a coaster, a Ferris
  wheel, a giant claw, a parade with fireworks and the Lofi Big Top, in one world, with other players
  walking it beside you.
- 🔐 **No wallet to play; Google sign-in and zero gas to go on chain.** Slush signs in with Google, and the
  game sponsors its own transactions, so a brand-new wallet holding 0 SUI posts scores and mints keepsakes.
- ✅ **Scores you can trust.** Every arcade round and every ride run is recorded and **replayed on the
  server with the game's own code** before an ed25519 attestation is signed; the Move contract checks the
  signature, the sender, the expiry and a single-use nonce derived from the round.
- 💧 **Real gifts to Lofi Foundation.** A gift is real SUI sent on **mainnet**, straight from the player's
  wallet to the Foundation's published address (the game never holds it). The server finds that
  transaction on mainnet and the contract mints a soulbound **Patron Lantern** on testnet, once per gift.
  A **videotron** by the Well of Light shows everything the Foundation's address has received, live.
- 🐾 **Your Mystic Yeti, worn by Lofi.** A connected wallet's Mystic Yetis are read on mainnet, kiosks
  included; Lofi takes on the chosen yeti's fur, face, head gear, eyes, mouth and outfit, in the park, in
  the rides and for other players.
- ⛏️ **A mine that lives on Sui.** Cave Tycoon gives each player a non-transferable `Mine` whose crystals
  add up from the network clock even while they're away.
- 🧩 **Built to grow.** A new minigame is one file plus one line in a registry; it gets a plot in the
  Arena District, a gate sign and a leaderboard on Sui, and anyone can propose it on chain ([ARENAS.md](ARENAS.md)).
- 🤝 **Played together.** Presence shows everyone in the park; **T** sends safe quick-chat lines (no typing,
  nothing to moderate) and an **invite link** drops a friend right next to you.

## Try it (60-second tour)

1. Open the game with **`?judge`**. It skips the prologue and opens in the park with a card of one-click stops.
2. **Fly over Lofiland**: a 2-minute camera tour of the whole park (Esc stops it).
3. **Ride SUI Surfers**: one of the six cave rides. Your run is recorded for the server to replay.
4. **Scores on Sui**: the on-chain leaderboards. Connect a wallet (Google through Slush works) and post a score: gas is on us. It lands on Suiscan with your soulbound Arena Badge.
5. **Lofi Foundation, live**: a held shot of the Well of Light and the videotron reading the Foundation's mainnet gifts.
6. **Mystic Yeti**: try a demo look, or connect a wallet holding a Mystic Yeti and Lofi wears yours.

Without `?judge`, press Enter on the title screen: the prologue plays once, then the menu.

| | |
|---|---|
| <img src="docs/screenshots/judges-guide.jpg" alt="The judges' guide card over the park"> | <img src="docs/screenshots/well-videotron.jpg" alt="The Well of Light with the Lofi Foundation videotron"> |
| **The judges' guide** (`?judge`) | **The Well of Light** and the live Lofi Foundation videotron |
| <img src="docs/screenshots/mystic-yeti-look.jpg" alt="Lofi wearing a Mystic Yeti look: gold fur, crown, ice lasers, cigar and chain"> | <img src="docs/screenshots/devils-drop.jpg" alt="The Devil's Drop coaster round the oni statue of Mystic Yeti #4695"> |
| **A Mystic Yeti look**, read from the holder's wallet on mainnet | **The Devil's Drop**, round a statue of Mystic Yeti #4695 |
| <img src="docs/screenshots/big-top-guardian.jpg" alt="The Guardian Lofi statue inside the Lofi Big Top"> | <img src="docs/screenshots/surfers-mascot.jpg" alt="Mystic Yeti #3565 boardsliding on top of the SUI Surfers cave"> |
| **The Lofi Big Top**, home of everything Lofi | **SUI Surfers**' cave, with Mystic Yeti #3565 on its rail |

## What's in the park

- **The Mystic Games rides** (six caves in the hills; **G** opens the Ride Pass):
  - **SUI Surfers**: a three-minute board run down a snowy railway: ramp onto parked trains, dodge engines head-on, grind rails, collect Sui drops.
  - **Yeti Kart**: three laps of the Glacier Raceway against five Mystic Yetis, with drift boosts.
  - **Walrus Fishing**: row out with the Walrus, cast, strike and reel against the line's tension; 19 fish fill the Fishdex.
  - **Cave Tycoon**: two minutes digging for crystals and gold under falling boulders, above your own mine on Sui.
  - **Mystic Dungeon**: a turn-based roguelike ten floors deep with relics and the Ancient Yeti.
  - **Jeet Escape**: a stealth breakout through eight prison rooms past penguin guards' torchlight.
- **The Lofi Arcade**: real cabinets with their own 2D games on live screens: Lofi Leap, Snowball Storm, Ice Runner, Water Works.
- **The Arena District**: three community arenas (Snowman Stack, Penguin Round-Up, Ice Fishing) on walled plots, eight plots in all, built with the [Arena SDK](ARENAS.md).
- **The Water Express**: a steam train from a bay in the ice cliff, over a level crossing and through a tunnel to Umerkot in the Thar desert, where the Lofi × Tayaba solar water facility stands, past a gallery of the Foundation's own photos, to a village borehole like theirs in Ghana, Nigeria and Niger; back home, the gift card opens.
- **The park itself**: the **Devil's Drop** coaster (themed on Mystic Yeti #4695's oni mask, with a 9 m statue of it in the middle), the Glow Wheel, the Giant Claw for plushies, the Flurry Parade and fireworks on a schedule, Mystic Yeti mascots over the caves (Mummy Yeti #4197 on Mystic Dungeon, jailbird #2873 on Jeet Escape, Lofi in his miner's helmet on Cave Tycoon, #2086 at the wheel of a kart on Yeti Kart), the Gift Shop's hats and a daily gift, the sleigh race, and Lofi's friends who tell you what to try next.
- **The Lofi Big Top**: a circus tent whose lit posters each lead to the real Lofi world: swap for $LOFI (live price), the LOFI/SUI chart, give to Lofi Foundation, the Mystic Yetis, the merch shop, the ambassadors.
- **The Well of Light**: light it on chain for a soulbound Glow Lantern; every light moves the whole community toward the next milestone, which changes the world for everyone (an aurora first).
- **Lofiland Pass (Tab)**: your wallet, Mystic Yetis, plushies, every board's top ten, the district, and the Well's totals.
- **Holder perks**, read on mainnet and never spent: $LOFI holders get a gold aura and the Golden Flurry Beanie; Mystic Yeti holders see Lofi wear their yeti and get up to +30 ❄ a day by tier; both get the Giant Claw for 10 ❄ instead of 15.
- **Share a moment (K)**: a framed card of the scene, ready to post on X.

## Architecture

```
  Browser: Next.js 15 · three.js · dApp Kit + Slush (Google sign-in)          the game runs here, free, no wallet
     │  fixed-step rules + seeded random → every round's inputs are recorded
     │
     ├── /api/round ─────── a seed sealed with an HMAC (stateless, serverless-safe)
     ├── /api/attest ────── replays the round with the game's own rules (arcade kit, ride rules, arenas),
     │                      or reads a gift on Sui mainnet, then signs ed25519 over exactly the bytes Move rebuilds
     ├── /api/sponsor ───── co-signs as gas owner, only for an allow-list of our own Move calls, capped per address and IP
     ├── /api/foundation ── reads every SUI/USDC gift to Lofi Foundation's address on mainnet (GraphQL)
     └── presence ───────── who's in the park + quick chat (Cloudflare Durable Object, or /api/presence)
     │
     ▼
  ┌──────────────── Sui testnet: Move package `lofiglow` (7 modules, 53 tests) ────────────────┐
  │ arena    registry · top-10 boards · ed25519 + nonce check · soulbound Arena Badge          │
  │ den      the shared Well of Light · soulbound Glow Lantern                                 │
  │ plush    Giant Claw prizes as transferable NFTs · Kiosk TransferPolicy                     │
  │ tycoon   a non-transferable Mine per player that digs on the network clock                 │
  │ donate   record_mainnet_gift: verifies the server's signature, records the digest once,    │
  │          mints a soulbound Patron Lantern                                                  │
  │ gallery  Display V2 for every object, art on Walrus                                        │
  │ daily    the Lucky Ride of the day, drawn by sui::random                                   │
  └────────────────────────────────────────────────────────────────────────────────────────────┘
  Sui mainnet (read, and gifts): Mystic Yetis (wallet + kiosks) · $LOFI balance · Lofi Foundation's address
  Walrus: the NFT art (keepsakes and plushies)
  DeepBook (mainnet indexer): SUI/USDC, pricing every gift and $LOFI · SuiNS: .sui names on the boards
```

## Trust model

- **What the chain checks.** `submit_score`, `claim_plush` and `record_mainnet_gift` each rebuild the
  signed message in Move (a domain tag, the player's address, the values, a nonce or digest, an expiry) and
  verify the attestor's ed25519 signature against the key set on the shared `ArenaRegistry`. A score's
  nonce comes from its round, so a replayed round can be posted once, wherever it was signed; a gift is
  recorded once by its mainnet transaction digest. The sender must be the player the server signed for.
- **What the server checks.** Arcade rounds, ride runs, Snowman Stack and Ice Fishing are **replayed** from
  their sealed seed and recorded inputs; the score is signed only if the replay reaches exactly the same
  number. Other scores have per-arena ceilings and rate limits; rare plushies have daily caps. A gift is
  signed only if the mainnet transaction succeeded, came from this player and paid the Foundation.
- **Money.** The game never holds anyone's funds. A gift goes from the player's wallet straight to Lofi
  Foundation's published address in a plain mainnet transfer; only its receipt is recorded on testnet.
  The gas sponsor pays only for our own calls.
- **What it does not prove.** Rounds run in the browser, so a bot could press the keys; the caps limit what
  that buys. Rate limits live in server memory, so on serverless hosts each instance keeps its own.

> ### ⚠️ Networks (judging window)
> **Testnet to play, mainnet to give.** The game, its scores and keepsakes run on Sui testnet so playing
> stays free for everyone. Gifts to Lofi Foundation are **real SUI on mainnet**. Mystic Yetis, $LOFI and the
> Foundation's totals are read from mainnet. Moving the rest to mainnet means publishing the package there
> and funding the gas sponsor; nothing in the design changes.

## Sui stack

| Piece | How Lofiland uses it |
|---|---|
| **Move 2024** | 7 modules, 53 unit tests, shared objects, soulbound (`key`-only) and transferable NFTs, ed25519 verification, three compatible package upgrades |
| **Sponsored transactions** | `/api/sponsor` co-signs as gas owner for an allow-list of our own calls; a 0-SUI wallet can play the whole on-chain loop |
| **Google sign-in** | Slush in dApp Kit: zkLogin addresses with no extension and no seed phrase |
| **Walrus** | the art of every keepsake and plush (Display V2 points at Walrus blobs); Mystic Yeti art from the collection's Walrus Site |
| **DeepBook** | SUI/USDC from DeepBook's mainnet indexer prices every gift in dollars (the gift card, the Foundation videotron); $LOFI's price is read on chain from its Cetus pool and turned into dollars at DeepBook's rate (DeepBook has no LOFI pool) |
| **SuiNS** | leaderboards show a player's `.sui` name (read on mainnet; the same address plays on testnet) |
| **`sui::random`** | the Lucky Ride of the day: once per UTC day `daily::roll` lets Sui's random beacon pick one of the six cave rides, which pays double ❄ ([`daily.move`](move/lofiglow/sources/daily.move)); nobody, the game included, chooses it |
| **Kiosk** | a `TransferPolicy<Plush>` so plushies trade on Kiosk marketplaces |
| **Display V2** | every Lofiland object shows its name, art and traits in wallets and explorers |
| **gRPC and GraphQL** | gRPC for the game's reads and writes; GraphQL for mainnet: Mystic Yetis in kiosks, the Foundation's gifts, transactions by digest |
| **Clock** | Cave Tycoon mines dig on the network clock; attestations expire against it |
| **Mainnet + testnet in one kit** | dApp Kit with both networks: the game signs on testnet, a gift signs on mainnet |

## Deployed (testnet)

| Key | Value |
|---|---|
| Package (types and events: original) | [`0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892`](https://suiscan.xyz/testnet/object/0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892) |
| Package v2 (Cave Tycoon calls) | [`0x085a1a8558b11d4550d12fa88c02eaadd62daa5066058a7228e8430bcc3ac766`](https://suiscan.xyz/testnet/object/0x085a1a8558b11d4550d12fa88c02eaadd62daa5066058a7228e8430bcc3ac766) |
| Package v3 (mainnet-gift calls) | [`0xabda7fe7f7c78b724d3a7a86ea3e947f0b12cfc77e7dc0424a9151786723e270`](https://suiscan.xyz/testnet/object/0xabda7fe7f7c78b724d3a7a86ea3e947f0b12cfc77e7dc0424a9151786723e270) |
| ArenaRegistry (shared, 15 boards) | [`0x4f8e08893df92e2e9bc34bf10e9e41d3e774cd89970e3bffeab76f99703062dc`](https://suiscan.xyz/testnet/object/0x4f8e08893df92e2e9bc34bf10e9e41d3e774cd89970e3bffeab76f99703062dc) |
| Den: the Well of Light (shared) | [`0x09732bc9e086c6e3c2304def92b5f6147183ec916dc2a438114b20433f4eddc1`](https://suiscan.xyz/testnet/object/0x09732bc9e086c6e3c2304def92b5f6147183ec916dc2a438114b20433f4eddc1) |
| PlushMachine (shared) | [`0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb`](https://suiscan.xyz/testnet/object/0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb) |
| Tycoon (shared) | [`0xfc1cd509c1c818d1b9b9711488a8cd82d956b0a4519a05e3abc47cd6f9a632d4`](https://suiscan.xyz/testnet/object/0xfc1cd509c1c818d1b9b9711488a8cd82d956b0a4519a05e3abc47cd6f9a632d4) |
| MainnetGifts (shared) | [`0x30715c788d557bd4d53f8e6e4473228e54a56baac4f500afcb65848db990c2ce`](https://suiscan.xyz/testnet/object/0x30715c788d557bd4d53f8e6e4473228e54a56baac4f500afcb65848db990c2ce) |
| Lofi Foundation (mainnet, published on donate.lofifoundation.com) | [`0xb1a99b2135e594ed62506352a79362a146dda11398cacb187cb42533b66ce69c`](https://suiscan.xyz/mainnet/account/0xb1a99b2135e594ed62506352a79362a146dda11398cacb187cb42533b66ce69c) |

> A compatible Sui upgrade keeps the **original** package id for type tags and events, but gives new and
> changed functions a **new** id to call, hence three package ids above. Details and every object id are in
> [move/lofiglow/DEPLOYMENT.md](move/lofiglow/DEPLOYMENT.md).

**Verified on chain**

- Package published: [`GS3LCq…tUAv`](https://suiscan.xyz/testnet/tx/GS3LCqzcwoycU7gWSbi8FHNKxKkCcFYeYhnpa6VBtUAv)
- A score from a brand-new wallet holding **0 SUI**, gas sponsored: [`CAsduv…bJnE`](https://suiscan.xyz/testnet/tx/CAsduvjM9niJxqY1yqe6gc5GWTdxF6NU8HGjbnSobJnE)
- A Snowman Stack round **replayed on the server** and matched before it was signed: [`GNHTdD…pxyi`](https://suiscan.xyz/testnet/tx/GNHTdDmZdFkPfWCbdJgs1CZhDCNe3RCUQ1eaeGBVpxyi)
- A **Lofi Leap** round from an arcade cabinet, replayed, posted from a new wallet: [`fxRWYd…x8Kj`](https://suiscan.xyz/testnet/tx/fxRWYdYnysPskcH9ZekeMkWHiRSr7qnWnS8rVfpx8Kj)
- The Well of Light lit with sponsored gas, minting a Glow Lantern: [`9RHJQY…gLcF`](https://suiscan.xyz/testnet/tx/9RHJQYJoSTKPS9QJvPnTD87yHceGFmSDVJqzDbRzgLcF)
- The Kiosk `TransferPolicy<Plush>`: [`56YbzW…zTUp`](https://suiscan.xyz/testnet/tx/56YbzWHF3ojkzNN3MWxALee15ryAeQYZPNbzg7eMzTUp)
- All eight wallet images switched to **Walrus** blobs in one transaction: [`DhwuYi…pKy`](https://suiscan.xyz/testnet/tx/DhwuYi8Fb4eCPMwDbfT8jkPFFd7nQzPzJ8tfe2uBApKy)
- Cave Tycoon added in a compatible upgrade: [`8hZu1r…9jUK`](https://suiscan.xyz/testnet/tx/8hZu1rcH2BfMgV2Pf58XrMMY3kQosEEm6U579RFD9jUK)
- Mainnet gifts added in a compatible upgrade: [`9N8iVa…trHS`](https://suiscan.xyz/testnet/tx/9N8iVa4B6jbqs1bDt8DMmgqsZpc23DbxytTfA4PQtrHS)

## Security & testing

- **53 Move unit tests**, happy and negative paths: forged, expired, reused and tampered signatures,
  another sender, caps, upgrade costs, the tycoon clock. Run `sui move test` in `move/lofiglow`.
  The test signatures are made by `move/lofiglow/scripts/` with the exact message layout the server
  signs, so the off-chain signer and the Move verifier are checked against each other.
- **Replays**: the browser and `/api/attest` run the same rule files, so a round replays exactly.
- **Mainnet gifts** were checked end to end without spending: the server signed a real past gift to the
  Foundation, the live testnet contract accepted it for the right donor and refused another sender and an
  inflated amount, and the mainnet transfer was dry-run.
- **No secrets in the repo**: keys live in `.env.local` (ignored); the git history has been scanned.

## How it answers CLAY's criteria

| Criterion | Lofiland |
|---|---|
| **Novel, scales long term** | A whole park with an Arena SDK and an on-chain registry anyone can propose to; open plots wait in the district; community milestones change the world as more people join. |
| **Onboards users / adds to TVL** | Free with no wallet; Google sign-in and zero gas for the first on-chain step; quick chat and invite links bring friends; the Big Top leads to $LOFI, the Mystic Yetis and the ambassadors; holder perks give reasons to hold; gifts are real SUI on mainnet. |
| **Uses Sui's resources well** | Move with soulbound and transferable objects, ed25519 attestations over replayed rounds, sponsored transactions, Kiosk, Display V2, Walrus, the Clock, gRPC and GraphQL, mainnet reads of kiosks and coins, testnet and mainnet in one wallet kit. |
| **Integrity and passion** | Lofi Foundation's water mission runs through it: the prologue, the Well of Light, real gifts with no custody, a live videotron of the Foundation's totals. Free to play, no pay-to-win; its limits are written down. |
| **X factor** | A 3D prologue cinematic, rides and an arcade inside the 3D world, Mystic Yetis worn by Lofi, statues and mascots built from the holders' own art, an aurora the community unlocks together. |

## Roadmap

- **Now (CLAY III):** the park, 15 scored games, the Sui layer on testnet, real gifts on mainnet, Mystic Yeti looks, quick chat and invites, the judges' guide.
- **Next, January:** public playtests with the Lofi community; a weekly **LOFI Cup** on one ride, with a prize pot that also sends a share to Lofi Foundation; ride replays stored on Walrus so the best runs can be watched.
- **Then:** the Arena SDK opened to community builders (open plots approved on chain); Mystic Yeti and $LOFI holder seasons; the whole Sui layer on mainnet once the gas sponsor is funded; Lofi Foundation wells shown in the park as they're built.

## Run locally

```sh
pnpm install
pnpm dev                                  # http://localhost:3000 (add ?judge for the guide)

# Move package: build and test
cd move/lofiglow && sui move test         # 53 tests
```

The game runs with no configuration. Posting scores and claiming plushies need `ATTESTOR_SECRET_KEY` in
`.env.local` (the base64 32-byte ed25519 seed whose public key is set on chain); sponsored gas needs
`SPONSOR_SECRET_KEY` (a funded testnet key). See [move/lofiglow/README.md](move/lofiglow/README.md).

URL options: `?judge` the judges' guide · `?play` skip the title · `?director` HUD off, camera tour, ride
autopilot (for recording) · `?join=<id>` land next to a friend · `?debug` state on `window.__dbg` ·
`?stats` draw calls and frame rate · `?burner` a throwaway testnet wallet.

## Host it

A Next.js 15 app: `pnpm build`, then `pnpm start`, or Vercel.

- **Env vars:** `ATTESTOR_SECRET_KEY` and `SPONSOR_SECRET_KEY` (without them the game still runs; posting and sponsored gas switch off).
- **Round seeds** are stateless (sealed with an HMAC), so they work on serverless hosts.
- **Presence and quick chat:** on serverless hosts deploy [`workers/presence`](workers/presence) (a Cloudflare Worker with a SQLite-backed Durable Object: `npx wrangler deploy`, the game's origins in `ALLOWED_ORIGINS`) and set `NEXT_PUBLIC_PRESENCE_URL`.

## Repo layout

| Path | What |
|---|---|
| `src/game/engine.js` | The three.js game: the scene, Lofi and his friends, the festival rides, the Devil's Drop and its statue, the Well of Light, the HUD logic. |
| `src/game/fun/` | Snowflakes and Glow Level, minigames, parade and fireworks, Gift Shop, guide, Lofiland Pass, milestones, share cards, the Big Top, Mystic Yeti looks (`look.js`), quick chat, presence, the Foundation videotron, and the on-chain glue (`onchain.js`). |
| `src/game/rides/` | The six Mystic Games rides: caves, Ride Pass, runtime, and one folder per ride whose rules the server replays. |
| `src/game/arcade/` | The Lofi Arcade: the hall, the 2D kit every cabinet shares, the games. |
| `src/game/arenas/` | The Arena SDK, the Arena District, the Giant Claw, the community arenas. |
| `src/game/judge.js`, `director.js` | The judges' guide and the director mode. |
| `src/sui/` | Wallet, Sui reads and writes (`chain.js`), deployment ids. |
| `src/app/api/` | `attest` (replays and signatures, mainnet gift checks), `sponsor` (gas), `round` (sealed seeds), `foundation` (the Foundation's mainnet gifts), `presence`. |
| `workers/presence/` | Presence and quick chat as a Cloudflare Durable Object. |
| `move/lofiglow/` | The Move package, its 53 tests, its NFT art and deployment notes. |
| `tools/` | The voxel builders: Lofi and his variants (`lofi.mjs`), the world (`layout.mjs`, `habitat.mjs`), the NFT mosaics (`mosaic.mjs`). |

## Credits

Lofi the Yeti and the Mystic Yetis belong to Lofi the Yeti and to their holders; Lofiland is a fan-made
entry for the CLAY Hackathon, not affiliated with or endorsed by Lofi. Every third-party asset (CC0 voxel
packs, Kenney's coaster kit, music and sound) and its licence is listed in [CREDITS.md](CREDITS.md).
Contributing: [CONTRIBUTING.md](CONTRIBUTING.md) · Arena SDK: [ARENAS.md](ARENAS.md).

**Every light stands for clean water.** [donate.lofifoundation.com](https://donate.lofifoundation.com/)
