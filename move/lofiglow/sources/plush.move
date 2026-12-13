/// The Giant Claw in Lofi's Winter Den, and the plush prizes it gives out.
///
/// The claw itself runs in the browser, so a win is only real once the game
/// server has signed it, the same way arena scores work. The signature names
/// the prize kind, the player, a one-time nonce and an expiry.
///
/// Unlike the lanterns and badges, a Plush has `store`: it's a prize, not a
/// record of something you did, so it can be traded, gifted or kept in a
/// Kiosk.
module lofiglow::plush;

use lofiglow::arena::AdminCap;
use std::string::String;
use sui::bcs;
use sui::clock::Clock;
use sui::ed25519;
use sui::event;
use sui::table::{Self, Table};

// === Constants ===

/// Domain tag at the front of every signed claim, distinct from scores so a
/// score signature can never be used as a prize claim or the other way round.
const PLUSH_DOMAIN: vector<u8> = b"LOFIGLOW_PLUSH_V1";

/// Number of plush kinds. Kind ids are 0..KINDS-1.
const KINDS: u8 = 5;

// Starting images, one per kind, in kind order: the PNGs in this package's
// art/ folder. They live in the machine, not the code, so the park keeper
// points them at Walrus with `set_image` without a package upgrade.
const IMAGE_0: vector<u8> = b"https://raw.githubusercontent.com/pramadanif/lofiglow/main/move/lofiglow/art/plush-0-penguin.png";
const IMAGE_1: vector<u8> = b"https://raw.githubusercontent.com/pramadanif/lofiglow/main/move/lofiglow/art/plush-1-mini-yeti.png";
const IMAGE_2: vector<u8> = b"https://raw.githubusercontent.com/pramadanif/lofiglow/main/move/lofiglow/art/plush-2-reindeer.png";
const IMAGE_3: vector<u8> = b"https://raw.githubusercontent.com/pramadanif/lofiglow/main/move/lofiglow/art/plush-3-santa-lofi.png";
const IMAGE_4: vector<u8> = b"https://raw.githubusercontent.com/pramadanif/lofiglow/main/move/lofiglow/art/plush-4-golden-lofi.png";

// === Errors ===

const EBadKind: u64 = 0;
const EBadKeyLength: u64 = 1;
const ENoAttestor: u64 = 2;
const EExpired: u64 = 3;
const ENonceUsed: u64 = 4;
const EBadSignature: u64 = 5;

// === Objects ===

/// The shared claw machine.
public struct PlushMachine has key {
    id: UID,
    /// The game server's ed25519 public key (32 bytes). Empty until set.
    attestor: vector<u8>,
    /// Claim nonces already spent.
    used: Table<u64, bool>,
    /// How many of each kind have been won, indexed by kind.
    won: vector<u64>,
    /// Image URL per kind, copied into each Plush when it is minted.
    images: vector<String>,
}

/// A plush prize. Transferable on purpose (see the module note).
public struct Plush has key, store {
    id: UID,
    kind: u8,
    name: String,
    rarity: String,
    image_url: String,
    won_at_ms: u64,
}

// === Events ===

public struct PlushWon has copy, drop {
    player: address,
    kind: u8,
    rarity: String,
}

// === Init ===

fun init(ctx: &mut TxContext) {
    transfer::share_object(PlushMachine {
        id: object::new(ctx),
        attestor: vector[],
        used: table::new(ctx),
        won: vector[0, 0, 0, 0, 0],
        images: vector[
            IMAGE_0.to_string(),
            IMAGE_1.to_string(),
            IMAGE_2.to_string(),
            IMAGE_3.to_string(),
            IMAGE_4.to_string(),
        ],
    });
}

// === Admin ===

/// Set or rotate the game server's ed25519 public key.
entry fun set_attestor(_: &AdminCap, m: &mut PlushMachine, pk: vector<u8>) {
    assert!(pk.length() == 32, EBadKeyLength);
    m.attestor = pk;
}

/// Point a kind at a new image. Plushies already won keep their old URL;
/// the wallet Display reads each object's own `image_url`.
entry fun set_image(_: &AdminCap, m: &mut PlushMachine, kind: u8, url: String) {
    assert!(kind < KINDS, EBadKind);
    *&mut m.images[kind as u64] = url;
}

// === Claiming ===

/// Claim a plush the game server has signed for the sender.
entry fun claim_plush(
    m: &mut PlushMachine,
    kind: u8,
    nonce: u64,
    expires_ms: u64,
    sig: vector<u8>,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(kind < KINDS, EBadKind);
    assert!(m.attestor.length() == 32, ENoAttestor);
    assert!(clock.timestamp_ms() <= expires_ms, EExpired);
    assert!(!m.used.contains(nonce), ENonceUsed);

    let player = ctx.sender();
    let msg = plush_message(kind, player, nonce, expires_ms);
    assert!(ed25519::ed25519_verify(&sig, &m.attestor, &msg), EBadSignature);
    m.used.add(nonce, true);

    let i = kind as u64;
    *&mut m.won[i] = m.won[i] + 1;

    let rarity = rarity_of(kind);
    transfer::public_transfer(
        Plush {
            id: object::new(ctx),
            kind,
            name: name_of(kind),
            rarity,
            image_url: m.images[i],
            won_at_ms: clock.timestamp_ms(),
        },
        player,
    );

    event::emit(PlushWon { player, kind, rarity });
}

/// The exact bytes the game server signs for a prize:
///   "LOFIGLOW_PLUSH_V1" ++ u8(kind) ++ player (32 bytes)
///   ++ u64le(nonce) ++ u64le(expires_ms)
/// 66 bytes in total.
public fun plush_message(kind: u8, player: address, nonce: u64, expires_ms: u64): vector<u8> {
    let mut msg = PLUSH_DOMAIN;
    msg.append(bcs::to_bytes(&kind));
    msg.append(bcs::to_bytes(&player));
    msg.append(bcs::to_bytes(&nonce));
    msg.append(bcs::to_bytes(&expires_ms));
    msg
}

// === Catalogue ===

/// Display name for a kind. Aborts on an unknown kind.
public fun name_of(kind: u8): String {
    let names = vector[
        b"Penguin Plush",
        b"Mini Yeti Plush",
        b"Reindeer Plush",
        b"Santa Lofi Plush",
        b"Golden Lofi Plush",
    ];
    names[kind as u64].to_string()
}

/// Rarity for a kind. Aborts on an unknown kind.
public fun rarity_of(kind: u8): String {
    let rarities = vector[b"Common", b"Uncommon", b"Rare", b"Epic", b"Legendary"];
    rarities[kind as u64].to_string()
}

// === Views ===

public fun kinds(): u8 { KINDS }

public fun won(m: &PlushMachine): vector<u64> { m.won }

public fun won_of(m: &PlushMachine, kind: u8): u64 { m.won[kind as u64] }

public fun attestor(m: &PlushMachine): vector<u8> { m.attestor }

public fun image_of(m: &PlushMachine, kind: u8): String { m.images[kind as u64] }

public fun is_nonce_used(m: &PlushMachine, nonce: u64): bool { m.used.contains(nonce) }

public fun plush_kind(p: &Plush): u8 { p.kind }

public fun plush_name(p: &Plush): String { p.name }

public fun plush_rarity(p: &Plush): String { p.rarity }

public fun plush_image_url(p: &Plush): String { p.image_url }

public fun plush_won_at_ms(p: &Plush): u64 { p.won_at_ms }

// === Test helpers ===

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) { init(ctx) }
