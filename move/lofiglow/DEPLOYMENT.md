# lofiglow on Sui testnet

Published 2026-12-13 from `0xfd772cf73b7234594c34edf10650fcd71040e90566ce63b53c7434ac79c4461a`
with sui 1.70.2. The frontend reads the public parts of this from
`src/sui/deployment.json`.

## Package

| What | ID |
| --- | --- |
| Package v1 (`den`, `arena`, `donate`, `plush`, `gallery`; the upgrades are below) | [`0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892`](https://suiscan.xyz/testnet/object/0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892) |
| Publish transaction | [`GS3LCqzcwoycU7gWSbi8FHNKxKkCcFYeYhnpa6VBtUAv`](https://suiscan.xyz/testnet/tx/GS3LCqzcwoycU7gWSbi8FHNKxKkCcFYeYhnpa6VBtUAv) |
| Setup transaction (both attestor keys, 3 arenas, first light) | [`5YExHMww7MYoaPvMpECsVhYULmEkoqaFxvFocZuehGcc`](https://suiscan.xyz/testnet/tx/5YExHMww7MYoaPvMpECsVhYULmEkoqaFxvFocZuehGcc) |

## Shared objects

| Object | ID |
| --- | --- |
| `den::Den` (Well of Light) | [`0x09732bc9e086c6e3c2304def92b5f6147183ec916dc2a438114b20433f4eddc1`](https://suiscan.xyz/testnet/object/0x09732bc9e086c6e3c2304def92b5f6147183ec916dc2a438114b20433f4eddc1) |
| `arena::ArenaRegistry` | [`0x4f8e08893df92e2e9bc34bf10e9e41d3e774cd89970e3bffeab76f99703062dc`](https://suiscan.xyz/testnet/object/0x4f8e08893df92e2e9bc34bf10e9e41d3e774cd89970e3bffeab76f99703062dc) |
| `donate::Stats` | [`0x2bfba536f30a13f210c914c8a9711fe08fd6f5c633adc5619da3bb5b4129a293`](https://suiscan.xyz/testnet/object/0x2bfba536f30a13f210c914c8a9711fe08fd6f5c633adc5619da3bb5b4129a293) |
| `plush::PlushMachine` | [`0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb`](https://suiscan.xyz/testnet/object/0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb) |

## Wallet Displays (Display V2, shared, created by `gallery::create_displays`)

Created in [`92zDMFbGjGwZN4MCDxzrGqEimqRqVw9eE6e91naizDnK`](https://suiscan.xyz/testnet/tx/92zDMFbGjGwZN4MCDxzrGqEimqRqVw9eE6e91naizDnK).

| Type | Display | DisplayCap (owned by deployer) |
| --- | --- | --- |
| `den::GlowLantern` | [`0x211582d3a316078d2017aa5b19b8c443b1a25e61623d08310f1076639fd0aa63`](https://suiscan.xyz/testnet/object/0x211582d3a316078d2017aa5b19b8c443b1a25e61623d08310f1076639fd0aa63) | [`0xcb4d2660b403734fac4b13de5aa867647b85788c0dfa75329f5bfc1cefdf76b6`](https://suiscan.xyz/testnet/object/0xcb4d2660b403734fac4b13de5aa867647b85788c0dfa75329f5bfc1cefdf76b6) |
| `arena::ArenaBadge` | [`0xa3687d751deb39110ea936c72289b723212d312e594c57a2fa661d4aa3c54160`](https://suiscan.xyz/testnet/object/0xa3687d751deb39110ea936c72289b723212d312e594c57a2fa661d4aa3c54160) | [`0xa56e65aa34d9d7dd8f41bd62d59c8730dafc3b7c4fe9f2c327837372939fc20d`](https://suiscan.xyz/testnet/object/0xa56e65aa34d9d7dd8f41bd62d59c8730dafc3b7c4fe9f2c327837372939fc20d) |
| `donate::PatronLantern` | [`0x71f9163d2df2554fd9a737ea79336266e746d348b92c9909a1886b1c9aa61868`](https://suiscan.xyz/testnet/object/0x71f9163d2df2554fd9a737ea79336266e746d348b92c9909a1886b1c9aa61868) | [`0x8ce70b572005772bf425f7846a0ab35b880b24f04caecdaacad4a9b3eae63619`](https://suiscan.xyz/testnet/object/0x8ce70b572005772bf425f7846a0ab35b880b24f04caecdaacad4a9b3eae63619) |
| `plush::Plush` | [`0x20a4f639e41eab717efe566b60cd8144a3eb41444cee2b4f824b71a2d455c4b3`](https://suiscan.xyz/testnet/object/0x20a4f639e41eab717efe566b60cd8144a3eb41444cee2b4f824b71a2d455c4b3) | [`0x18323ab259c53f9904b42ecc7f20dfcb67fffb8586c396c763d9f6ef281ee28e`](https://suiscan.xyz/testnet/object/0x18323ab259c53f9904b42ecc7f20dfcb67fffb8586c396c763d9f6ef281ee28e) |

## Keeper objects (owned by the deployer; keep them safe)

| Object | ID |
| --- | --- |
| `arena::AdminCap` (approves arenas, sets attestor keys, plush images) | [`0x3d35aafea7373fd36f83774115f6047524b8b07fc3815cdcfd6c5b7852ab23b1`](https://suiscan.xyz/testnet/object/0x3d35aafea7373fd36f83774115f6047524b8b07fc3815cdcfd6c5b7852ab23b1) |
| `package::UpgradeCap` | [`0xfd0ad604194bbd40876db028f030e1cf997a6272b02b600435ce5c6a7f7c9ea7`](https://suiscan.xyz/testnet/object/0xfd0ad604194bbd40876db028f030e1cf997a6272b02b600435ce5c6a7f7c9ea7) |
| `package::Publisher` | [`0xddf96097eff61f18292e80ec28e3d64283dbf93e4795d237faf6f3e390d7e163`](https://suiscan.xyz/testnet/object/0xddf96097eff61f18292e80ec28e3d64283dbf93e4795d237faf6f3e390d7e163) |

## State after setup

- Attestor public key (same key in `ArenaRegistry` and `PlushMachine`):
  `0x80821fcb37937eed0ef997f3e10b50006e8750f5a8c0716c21670bb3312cef16`.
  Its secret seed is `ATTESTOR_SECRET_KEY` in the app's `.env.local` (never commit it).
- Arenas, all approved:

  | id | slug | name |
  | --- | --- | --- |
  | 0 | `snowball-smash` | Snowball Smash |
  | 1 | `gift-catch` | Gift Catch |
  | 2 | `snowman-stack` | Snowman Stack |
  | 3 | `penguin-roundup` | Penguin Round-Up |
  | 4 | `ice-fishing` | Ice Fishing |
  | 5 | `lofi-leap` | Lofi Leap (arcade cabinet) |
  | 6 | `snowball-storm` | Snowball Storm (arcade cabinet) |
  | 7 | `ice-runner` | Ice Runner (arcade cabinet) |
  | 8 | `water-works` | Water Works (arcade cabinet) |
  | 9 | `walrus-fishing` | Walrus Fishing (cave ride) |
  | 10 | `cave-tycoon` | Cave Tycoon (cave ride) |
  | 11 | `yeti-kart` | Yeti Kart (cave ride) |
  | 12 | `sui-surfers` | SUI Surfers (cave ride) |
  | 13 | `mystic-dungeon` | Mystic Dungeon (cave ride) |
  | 14 | `jeet-escape` | Jeet Escape (cave ride) |
  | 15 | `coding-cave` | Coding Cave (cave ride) |

  Arenas 3 and 4 were proposed with `submit_arena` and approved with `approve_arena` after the first publish, the way any community arena will be. The four Lofi Arcade cabinets (5–8) were proposed and approved together in tx `61BjPRtQ5M4DtAtvG4W4GMVFgrW7RU6mL23XLTYkpQh3`, and the Coding Cave (15) in tx `26DeuphMaHKU8vA1d2x3gi56amh8cHGBSgR1MKytf3z3`.
- The Well of Light had 1 light at setup (Glow Lantern #1 went to the deployer); the count now is on the `Den` object itself.
- Kiosk: a `TransferPolicy<Plush>` (shared, no rules) makes plushies tradable through Kiosk marketplaces: `0x10cb6489a1d1fcfff0dfab3a2aca08df3460239329614d44c600a651e62dd2ed` (created with `0x2::transfer_policy::default`, tx `56YbzWHF3ojkzNN3MWxALee15ryAeQYZPNbzg7eMzTUp`). Its `TransferPolicyCap` (`0x2548eff2a4c49debfac67a80b21160e51edc8fa8b3c2a2f3a88ee3998fa523bf`) stays with the deployer, so rules such as a royalty to Lofi Foundation can be added later.
- Gas sponsor (the app's `/api/sponsor`): `0x094ea107474d6711d5e50165e9cb3396f897a0dfdcc508ba6c0a310a11608b6e`, its SUI kept in several coins so several players can be sponsored at once. Its key is `SPONSOR_SECRET_KEY` in the app's `.env.local` (never commit it).

## Images on Walrus

The art for all eight wallet images (three keepsakes and five plushies) is stored on Walrus
testnet as permanent blobs, paid for 53 epochs (until epoch 662, about
2027-02-04), and on 2026-12-21 extended to epoch 669 (about 2027-02-11), the furthest
Walrus allows ahead. Extend again in January (`walrus extend --blob-obj-id <id> --epochs-extended N`). They were stored with the Walrus CLI:

```sh
walrus store art/lantern.png --epochs 53 --permanent
```

| File | Blob ID |
|---|---|
| `lantern.png` | `mRBbf-cw4lr2f_qxbWYmH5KNn3zzsbt3wecdC8dZ2Og` |
| `badge.png` | `tAc1UNQp4nTw1_Y53foNDKc-OYVYUX8Sf9u10LivmS8` |
| `patron.png` | `hI06sNk0Bv9nJgpRf6y-etFEHTaeEPnY3Y5KVgGua0A` |
| `plush-0-penguin.png` | `R9BHCUX9F_dxiFASdE6g0PyftBU4GLDb3L7k0C10MdE` |
| `plush-1-mini-yeti.png` | `GiWhEs28M4hhV5i4eo_m_8-35Tdvj-vaZZxx_r2An4A` |
| `plush-2-reindeer.png` | `X03o4-XdaEBQ5IDKY6VS8G-kWgTJpbMp2mhp_ALMIgc` |
| `plush-3-santa-lofi.png` | `6R13EzSVYW_GPY05LmT1oRGfRT6y3YBnAG9n_ZoIgJc` |
| `plush-4-golden-lofi.png` | `ppvmwqnejCB2U8jbN_jRNo9yhppOvCZpXrVcrqltiJo` |

Each one is served at `https://aggregator.walrus-testnet.walrus.space/v1/blobs/<blob id>`.

The package first pointed at PNGs in this repo. One transaction switched it to the Walrus URLs, with no
upgrade:
[`DhwuYi…pKy`](https://suiscan.xyz/testnet/tx/DhwuYi8Fb4eCPMwDbfT8jkPFFd7nQzPzJ8tfe2uBApKy).
Plushies won before the switch keep the URL they were minted with.

```sh
PKG=0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892
CAP=0x3d35aafea7373fd36f83774115f6047524b8b07fc3815cdcfd6c5b7852ab23b1
MACHINE=0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb

# keepsake Displays (the same for the badge / patron Display + DisplayCap)
sui client ptb --move-call 0x2::display_registry::set "<$PKG::den::GlowLantern>" \
  @0x211582d3a316078d2017aa5b19b8c443b1a25e61623d08310f1076639fd0aa63 \
  @0xcb4d2660b403734fac4b13de5aa867647b85788c0dfa75329f5bfc1cefdf76b6 '"image_url"' '"<walrus url>"'

# plush images, kind 0..4
sui client call --package $PKG --module plush --function set_image --args $CAP $MACHINE 0 "<walrus url>"
```

To keep the blobs past epoch 669, extend them with `walrus extend` from the deployer's wallet, which
owns the blob objects.

## Approving a community arena

Someone proposes an arena with `submit_arena` (see `README.md`). Find its id
in the `ArenaSubmitted` event of their transaction (or `arena_count - 1` if
it's the latest), read the code at its `source_url`, then:

```sh
PKG=0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892
CAP=0x3d35aafea7373fd36f83774115f6047524b8b07fc3815cdcfd6c5b7852ab23b1
REG=0x4f8e08893df92e2e9bc34bf10e9e41d3e774cd89970e3bffeab76f99703062dc

sui client call --package $PKG --module arena --function approve_arena --args $CAP $REG <id>
# and if it misbehaves later:
sui client call --package $PKG --module arena --function revoke_arena --args $CAP $REG <id>
```

The game also needs the arena's code shipped in the app before players can
reach it; approval only lets the chain accept its signed scores.

## Rotating the attestor key

Generate a key with `generateAttestorKey()` from `scripts/sign-score.mjs`,
put the new secret in `.env.local`, then set the raw 32-byte public key on
both objects:

```sh
sui client call --package $PKG --module arena --function set_attestor --args $CAP $REG "[<32 bytes>]"
sui client call --package $PKG --module plush --function set_attestor \
  --args $CAP 0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb "[<32 bytes>]"
```

## Upgrading the package

The package is upgradeable through the UpgradeCap (default "compatible"
policy: public function signatures and struct layouts must stay; new
modules, new functions and private changes are fine).

```sh
cd move/lofiglow
sui move test
sui client upgrade --gas-budget 1500000000
```

The CLI finds the UpgradeCap through `Published.toml` (commit that file).
After an upgrade:

- New calls should target the new package id (`published-at` in
  `Published.toml`); calls to the old id keep running the old code.
- Type names and shared object ids don't change: a type or event keeps the
  package id of the version that first defined it (v1 `0xe8b5…b892` for most,
  v2 for `tycoon`, v3 for `MainnetGifts`, v4 for `daily`, v5 for `lofimon`), and Den / ArenaRegistry / Stats /
  PlushMachine stay where they are.
- Record the new package id and digest here and in `src/sui/deployment.json`.

Publishing cost about 1.17 SUI on testnet (mostly computation), so keep a
little more than that around for an upgrade.

## Upgrade 1: Cave Tycoon

Version 2 at `0x085a1a8558b11d4550d12fa88c02eaadd62daa5066058a7228e8430bcc3ac766`
(tx [`8hZu1r…9jUK`](https://suiscan.xyz/testnet/tx/8hZu1rcH2BfMgV2Pf58XrMMY3kQosEEm6U579RFD9jUK)) adds the `tycoon`
module: one non-transferable mine per player, digging on the Sui clock. The shared `Tycoon` is
[`0xfc1cd509c1c818d1b9b9711488a8cd82d956b0a4519a05e3abc47cd6f9a632d4`](https://suiscan.xyz/testnet/object/0xfc1cd509c1c818d1b9b9711488a8cd82d956b0a4519a05e3abc47cd6f9a632d4).

## Upgrade 2: mainnet gifts (2026-12-21)

Version 3 at `0xabda7fe7f7c78b724d3a7a86ea3e947f0b12cfc77e7dc0424a9151786723e270`
(tx [`9N8iVa…trHS`](https://suiscan.xyz/testnet/tx/9N8iVa4B6jbqs1bDt8DMmgqsZpc23DbxytTfA4PQtrHS)) adds
`donate::record_mainnet_gift`: gifts are real SUI sent to Lofi Foundation on **mainnet**, then the
game server signs (donor, amount, digest) and this records the gift once and mints a PatronLantern on
testnet. The shared tally `MainnetGifts` is
[`0x30715c788d557bd4d53f8e6e4473228e54a56baac4f500afcb65848db990c2ce`](https://suiscan.xyz/testnet/object/0x30715c788d557bd4d53f8e6e4473228e54a56baac4f500afcb65848db990c2ce)
(opened by `open_mainnet_gifts` with the AdminCap, tx `MoYsncJRGiqxEeKFZKTtgofbp8NAW8zourMyHNWVeRu`).
It uses the ArenaRegistry's attestor key. 50 Move tests.

## Upgrade 3: the Lucky Ride (2026-12-21)

Version 4 at `0x0f8fca2fcfec6bab349fd8db6cb2472666cfbb3ba75af82695e0d5fe3a750ac3`
(tx [`8uWYLJ…`](https://suiscan.xyz/testnet/tx/8uWYLJnMVDCRot3aB7FbVPKW67KjFrnPX2eh3NhRvxuW), 1.2 SUI) adds the
`daily` module: once per UTC day `roll` uses `sui::random` to pick the day's Lucky Ride (one of the six cave
rides, double snowflakes in the park). The shared `Daily` is
[`0xf5c7d19631c5c728e581b5ab2350b33644f9a6d2998966c050dd151f85d0dea2`](https://suiscan.xyz/testnet/object/0xf5c7d19631c5c728e581b5ab2350b33644f9a6d2998966c050dd151f85d0dea2)
(opened with the AdminCap, tx `E6Gx9WtWEenGLUtti7Mw5iP3bAJkt8j5hMHrrvXWAR2S`); the first draw, Walrus Fishing, was
tx `9yT8x3Xzynqn2EE32ZkfDQCQEGe1vvfq82M5Sngmyt4B`. After that `src/app/api/daily` draws for the first player of
each day with the gas station's key. 53 Move tests.

## Upgrade 4: Lofimon (2026-12-29)

Version 5 at `0x9c6117ef7c90093a5846de9aa66ce9358cee9a675e2c89b413c8d1245e8749fd`
(tx [`6nr4XZ…RL4v`](https://suiscan.xyz/testnet/tx/6nr4XZVnY71H66yXFkEFS6r9oSN9r2dXePrhYBbwRL4v), 1.2 SUI) adds the
`lofimon` module: one soulbound `Lofidex` per player with their whole Lofimon collection. It has no shared
object, so there was nothing to open afterwards. 67 Move tests.
