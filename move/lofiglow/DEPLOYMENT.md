# lofiglow on Sui testnet

Published 2026-12-13 from `0xfd772cf73b7234594c34edf10650fcd71040e90566ce63b53c7434ac79c4461a`
with sui 1.70.2. The frontend reads the public parts of this from
`src/sui/deployment.json`.

## Package

| What | ID |
| --- | --- |
| Package (all modules: `den`, `arena`, `donate`, `plush`, `gallery`) | [`0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892`](https://suiscan.xyz/testnet/object/0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892) |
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

  Arenas 3 and 4 were proposed with `submit_arena` and approved with `approve_arena` after the first publish, the way any community arena will be.
- The Well of Light had 1 light at setup (Glow Lantern #1 went to the deployer); later test lights bring it to 3, unlocking the first community milestone.
- Kiosk: a `TransferPolicy<Plush>` (shared, no rules) makes plushies tradable through Kiosk marketplaces: `0x10cb6489a1d1fcfff0dfab3a2aca08df3460239329614d44c600a651e62dd2ed` (created with `0x2::transfer_policy::default`, tx `56YbzWHF3ojkzNN3MWxALee15ryAeQYZPNbzg7eMzTUp`). Its `TransferPolicyCap` (`0x2548eff2a4c49debfac67a80b21160e51edc8fa8b3c2a2f3a88ee3998fa523bf`) stays with the deployer, so rules such as a royalty to Lofi Foundation can be added later.
- Gas sponsor (the app's `/api/sponsor`): `0x094ea107474d6711d5e50165e9cb3396f897a0dfdcc508ba6c0a310a11608b6e`, funded with eight 0.15 SUI coins so several players can be sponsored at once. Its key is `SPONSOR_SECRET_KEY` in the app's `.env.local` (never commit it).

## Images: not on Walrus yet

Every public Walrus testnet publisher timed out on 2026-12-13 (the main
`publisher.walrus-testnet.walrus.space` and about 18 community publishers,
over roughly 40 minutes, with timeouts up to 500 s; even a 3-byte test blob
never stored). So the images currently point at the PNGs in this repo:

```
https://raw.githubusercontent.com/pramadanif/lofiglow/main/move/lofiglow/art/<file>.png
```

Those URLs only work once `move/lofiglow/art/` is pushed to a **public**
`pramadanif/lofiglow` repo (it returned 404 at deploy time).

To move to Walrus later, upload each PNG:

```sh
curl -sS -X PUT "https://publisher.walrus-testnet.walrus.space/v1/blobs?epochs=53" --upload-file art/lantern.png
# blobId is newlyCreated.blobObject.blobId or alreadyCertified.blobId
# URL: https://aggregator.walrus-testnet.walrus.space/v1/blobs/<blobId>
```

then repoint, no upgrade needed (plushies already won keep the URL they
were minted with):

```sh
PKG=0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892
CAP=0x3d35aafea7373fd36f83774115f6047524b8b07fc3815cdcfd6c5b7852ab23b1
MACHINE=0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb

# keepsake Displays (repeat with the badge / patron Display + DisplayCap)
sui client ptb --move-call 0x2::display_registry::set "<$PKG::den::GlowLantern>" \
  @0x211582d3a316078d2017aa5b19b8c443b1a25e61623d08310f1076639fd0aa63 \
  @0xcb4d2660b403734fac4b13de5aa867647b85788c0dfa75329f5bfc1cefdf76b6 '"image_url"' '"<walrus url>"'

# plush images, kind 0..4
sui client call --package $PKG --module plush --function set_image --args $CAP $MACHINE 0 "<walrus url>"
```

and update `images` / `plushImages` / `imagesOnWalrus` in `src/sui/deployment.json`.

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
- Type names and shared object ids don't change: types keep the original
  package id (`0xe8b5…b892`) forever, and Den / ArenaRegistry / Stats /
  PlushMachine stay where they are.
- Record the new package id and digest here and in `src/sui/deployment.json`.

Publishing cost about 1.17 SUI on testnet (mostly computation), so keep a
little more than that around for an upgrade.
