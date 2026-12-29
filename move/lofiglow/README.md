# lofiglow (Sui Move)

The on-chain side of Lofiglow, Lofi the Yeti's voxel Christmas theme park.
Move 2024 edition. Live on Sui testnet; addresses are in
[`DEPLOYMENT.md`](./DEPLOYMENT.md) and `src/sui/deployment.json`.

## Modules

| Module | What it does |
| --- | --- |
| `lofiglow::den` | The shared **Well of Light** (`Den`). Each address can light it once with `light_well`; the counter goes up and the visitor gets a soulbound, numbered `GlowLantern`. |
| `lofiglow::arena` | The **community arena registry**. Anyone proposes a minigame ("arena") with `submit_arena`, pointing at its source. The park keeper (`AdminCap`) approves it. Approved arenas keep a top-10 leaderboard fed by `submit_score`, which only accepts scores signed by the game server's ed25519 key (the attestor). A player's first score in an arena earns a soulbound `ArenaBadge`. |
| `lofiglow::donate` | The **donation router**. `donate<T>` passes the whole coin straight to the Lofi Foundation's published address (`0xb1a99b…e69c`) in the same call, so the contract never holds funds. It keeps a per-coin-type tally in the shared `Stats` and gives the donor a soulbound `PatronLantern` receipt. The game itself uses `record_mainnet_gift`: the gift is real SUI on mainnet, the server signs (donor, amount, digest), and this records it once and mints the lantern. |
| `lofiglow::plush` | The **Giant Claw** in the Winter Den. `claim_plush` mints a transferable `Plush` (key + store, so it can be traded or kept in a Kiosk) when the game server has signed the win. Five kinds: 0 Penguin (Common), 1 Mini Yeti (Uncommon), 2 Reindeer (Rare), 3 Santa Lofi (Epic), 4 Golden Lofi (Legendary). The shared `PlushMachine` counts wins per kind. |
| `lofiglow::tycoon` | **Cave Tycoon's mines**. `open_mine` gives a player one non-transferable `Mine` that digs on the Sui `Clock`; `claim` banks its crystals and `upgrade` spends them. The shared `Tycoon` keeps the diggers' top board. |
| `lofiglow::daily` | The **Lucky Ride**. Once per UTC day anyone can call `roll`, and `sui::random` picks one of the six cave rides to pay double. |
| `lofiglow::lofimon` | A player's **Lofimon collection**. `open` makes one soulbound `Lofidex`, `save` updates it. The state is reported by the game (no board, no prizes), but a save that would lose a creature, a level or a Cup win is refused. |
| `lofiglow::gallery` | Wallet `Display` setup (Display V2, via the system `DisplayRegistry` at `0xd`) so `GlowLantern`, `ArenaBadge`, `PatronLantern` and `Plush` show a name, description, image and project link. `init` claims the Publisher; the deployer calls `create_displays` once after publishing, because `init` can't reach the registry. |

"Soulbound" here means the struct has `key` but not `store`: only its own
module can transfer it, and it only ever sends it to the person who earned it.

## Score attestation

A browser can't be trusted to report its own score, so the game server
checks the run and signs it. `submit_score` rebuilds this message and checks
the signature against the attestor key stored in the registry
(`set_attestor`):

```
offset  size  field
0       17    b"LOFIGLOW_SCORE_V1"   (ASCII domain tag)
17      8     arena_id     u64, little-endian
25      32    player       Sui address, raw 32 bytes (must equal the tx sender)
57      8     score        u64, little-endian
65      8     nonce        u64, little-endian (single use, across all arenas)
73      8     expires_ms   u64, little-endian (unix ms; checked against the Sui Clock, inclusive)
        81    total
```

This is `b"LOFIGLOW_SCORE_V1" ++ bcs(arena_id) ++ bcs(sender) ++ bcs(score) ++ bcs(nonce) ++ bcs(expires_ms)`.
The signature is a plain 64-byte ed25519 signature over those bytes (no
hashing, no Sui intent prefix).

What it protects against: editing the score (signature fails), someone else
sending your signed score (sender is in the message), replay (nonce is marked
spent), stale signatures (expiry), and signatures made for anything else
(domain tag).

Plush claims use the same key with their own domain tag, so a score
signature can never pass as a prize claim:

```
offset  size  field
0       17    b"LOFIGLOW_PLUSH_V1"
17      1     kind         u8, 0..4
18      32    player       Sui address (must equal the tx sender)
50      8     nonce        u64, little-endian (single use; separate from score nonces)
58      8     expires_ms   u64, little-endian
        66    total
```

[`scripts/sign-score.mjs`](./scripts/sign-score.mjs) is a dependency-free
node implementation (`signScore`, `signPlush`, `scoreMessage`,
`plushMessage`, `verifyScore`, `verifyPlush`, `randomNonce`,
`generateAttestorKey`). Run it for a self-check:

```sh
node scripts/sign-score.mjs
```

The leaderboard keeps the best 10, one entry per player. A better score
moves a player up; a lower or equal one is ignored; ties keep the earlier
score ahead. `ScoreSubmitted.rank` is the 1-based place the score took, or 0
if it didn't make the board.

## Entry functions

All are `entry` (callable as a transaction command, not from other Move
packages). `Clock` is the shared object `0x6`.

```move
// den
entry fun light_well(den: &mut Den, clock: &Clock, ctx: &mut TxContext)

// arena
entry fun submit_arena(reg: &mut ArenaRegistry, slug: String, name: String, source_url: String, ctx: &mut TxContext)
entry fun submit_score(reg: &mut ArenaRegistry, arena_id: u64, score: u64, nonce: u64, expires_ms: u64, sig: vector<u8>, clock: &Clock, ctx: &mut TxContext)
entry fun approve_arena(_: &AdminCap, reg: &mut ArenaRegistry, id: u64)
entry fun revoke_arena(_: &AdminCap, reg: &mut ArenaRegistry, id: u64)
entry fun set_attestor(_: &AdminCap, reg: &mut ArenaRegistry, pk: vector<u8>)

// donate
entry fun donate<T>(stats: &mut Stats, coin: Coin<T>, clock: &Clock, ctx: &mut TxContext)

entry fun open_mainnet_gifts(_: &AdminCap, ctx: &mut TxContext)
entry fun record_mainnet_gift(gifts: &mut MainnetGifts, reg: &ArenaRegistry, amount: u64, digest: vector<u8>, expires_ms: u64, sig: vector<u8>, clock: &Clock, ctx: &mut TxContext)

// tycoon
entry fun create(_: &AdminCap, ctx: &mut TxContext)
entry fun open_mine(t: &mut Tycoon, clock: &Clock, ctx: &mut TxContext)
entry fun claim(t: &mut Tycoon, mine: &mut Mine, clock: &Clock)
entry fun upgrade(t: &mut Tycoon, mine: &mut Mine, kind: u8, clock: &Clock)

// daily
entry fun open(_: &AdminCap, ctx: &mut TxContext)
entry fun roll(daily: &mut Daily, r: &Random, clock: &Clock, ctx: &mut TxContext)

// plush
entry fun claim_plush(m: &mut PlushMachine, kind: u8, nonce: u64, expires_ms: u64, sig: vector<u8>, clock: &Clock, ctx: &mut TxContext)
entry fun set_attestor(_: &AdminCap, m: &mut PlushMachine, pk: vector<u8>)
entry fun set_image(_: &AdminCap, m: &mut PlushMachine, kind: u8, url: String)

// gallery
entry fun create_displays(registry: &mut DisplayRegistry, publisher: &mut Publisher, lantern_image: String, badge_image: String, patron_image: String, ctx: &mut TxContext)
```

From the browser with `@mysten/sui`:

```ts
const tx = new Transaction();
tx.moveCall({
  target: `${packageId}::arena::submit_score`,
  arguments: [
    tx.object(registry),
    tx.pure.u64(arenaId),
    tx.pure.u64(score),
    tx.pure.u64(nonce),
    tx.pure.u64(expiresMs),
    tx.pure.vector('u8', signatureBytes),
    tx.object.clock(),
  ],
});

// Donate 1 SUI:
const [gift] = tx.splitCoins(tx.gas, [tx.pure.u64(1_000_000_000)]);
tx.moveCall({
  target: `${packageId}::donate::donate`,
  typeArguments: ['0x2::sui::SUI'],
  arguments: [tx.object(stats), gift, tx.object.clock()],
});
```

Read-only views (`lights`, `has_lit`, `top`, `arena_count`, `won`, ...) are
`public fun`s you can call through a dev-inspect / simulate transaction, or
read the objects directly.

## Tests

```sh
cd move/lofiglow
sui move test
```

The arena tests use real ed25519 signatures from a fixed, public test key.
They live in `tests/test_sigs.move`, generated by:

```sh
node scripts/gen-test-sigs.mjs
```

## Proposing a community arena

Write your arena (see `src/game/arenas/` in the app), push it somewhere
public, then register it on chain from any address:

```sh
sui client call \
  --package <packageId> --module arena --function submit_arena \
  --args <registry> "my-arena-slug" "My Arena" "https://github.com/you/repo/blob/main/my-arena.js"
```

It starts unapproved. Once the park keeper has reviewed the code they
approve it (see `DEPLOYMENT.md`), and it starts accepting signed scores.
Slugs must be non-empty and unique; arena ids count up from 0 in the order
they were proposed.

## Rebuilding the art

The wallet images (three keepsakes, five plushies) are 32x32 pixel art scaled to 512x512, drawn in code
with a tiny PNG encoder:

```sh
node art/make.mjs
```
