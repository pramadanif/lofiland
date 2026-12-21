/// Donations from the Well of Light to the Lofi Foundation.
///
/// This module never holds anyone's money. A donation coin is passed straight
/// on to the Foundation's published donation address in the same call that
/// receives it. All that stays behind is a public tally per coin type and a
/// soulbound receipt (a PatronLantern) for the donor.
///
/// Real gifts happen on mainnet, while the game itself lives on testnet: the
/// player sends SUI straight to the Foundation on mainnet, the game server
/// checks that transaction and signs (sender, amount, digest), and
/// `record_mainnet_gift` here verifies that signature with the arena
/// registry's attestor key, records the digest so the gift counts once, and
/// gives the donor a PatronLantern, gas-free, on testnet.
module lofiglow::donate;

use lofiglow::arena::{AdminCap, ArenaRegistry};
use std::string::{Self, String};
use std::type_name::{Self, TypeName};
use sui::bcs;
use sui::clock::Clock;
use sui::coin::Coin;
use sui::ed25519;
use sui::event;
use sui::table::{Self, Table};

// === Constants ===

/// Lofi Foundation's SUI/USDC donation address, as published at
/// donate.lofifoundation.com.
const FOUNDATION: address = @0xb1a99b2135e594ed62506352a79362a146dda11398cacb187cb42533b66ce69c;

/// Domain tag of the server's signature over a mainnet gift.
const GIFT_DOMAIN: vector<u8> = b"LOFIGLOW_GIFT_V1";

/// How a mainnet gift's coin reads on its PatronLantern.
const MAINNET_SUI: vector<u8> = b"0000000000000000000000000000000000000000000000000000000000000002::sui::SUI@mainnet";

// === Errors ===

const EZeroDonation: u64 = 0;
const ENoAttestor: u64 = 1;
const EExpired: u64 = 2;
const EBadSignature: u64 = 3;
const EAlreadyRecorded: u64 = 4;
const EBadDigest: u64 = 5;

// === Objects ===

/// Shared running totals. Amounts are in each coin's smallest unit (MIST for
/// SUI, 1e-6 for USDC), keyed by the coin's type.
public struct Stats has key {
    id: UID,
    donations: u64,
    totals: Table<TypeName, u64>,
}

/// A receipt for a donation. Key only, so it can't be transferred: it proves
/// this address gave, and can't be bought from someone who did.
public struct PatronLantern has key {
    id: UID,
    amount: u64,
    /// Full type of the donated coin, e.g.
    /// "0000…0002::sui::SUI" (no 0x prefix, as Move prints type names).
    coin_type: String,
    donated_at_ms: u64,
}

/// Shared: the mainnet gifts recorded so far, by transaction digest, so a
/// gift is counted (and gets its lantern) once.
public struct MainnetGifts has key {
    id: UID,
    gifts: u64,
    total_mist: u64,
    seen: Table<vector<u8>, bool>,
}

// === Events ===

public struct Donated has copy, drop {
    donor: address,
    amount: u64,
    coin_type: String,
}

public struct MainnetGiftRecorded has copy, drop {
    donor: address,
    amount: u64,
    digest: vector<u8>,
}

// === Init ===

fun init(ctx: &mut TxContext) {
    transfer::share_object(Stats {
        id: object::new(ctx),
        donations: 0,
        totals: table::new(ctx),
    });
}

// === Entry ===

/// Send a whole coin of any type to the Foundation and get a PatronLantern.
/// To give part of a coin, split it in the same transaction first.
entry fun donate<T>(stats: &mut Stats, coin: Coin<T>, clock: &Clock, ctx: &mut TxContext) {
    let amount = coin.value();
    assert!(amount > 0, EZeroDonation);

    // Straight to the Foundation; nothing is kept here.
    transfer::public_transfer(coin, FOUNDATION);

    // Original ids keep the key stable across upgrades of the coin's package,
    // and match the coin type wallets and explorers show.
    let key = type_name::with_original_ids<T>();
    let coin_type = string::from_ascii(key.into_string());

    stats.donations = stats.donations + 1;
    if (stats.totals.contains(key)) {
        let total = &mut stats.totals[key];
        *total = *total + amount;
    } else {
        stats.totals.add(key, amount);
    };

    let donor = ctx.sender();
    transfer::transfer(
        PatronLantern {
            id: object::new(ctx),
            amount,
            coin_type,
            donated_at_ms: clock.timestamp_ms(),
        },
        donor,
    );

    event::emit(Donated { donor, amount, coin_type });
}

/// Open the shared tally of mainnet gifts (once, by the park keeper).
entry fun open_mainnet_gifts(_: &AdminCap, ctx: &mut TxContext) {
    transfer::share_object(MainnetGifts { id: object::new(ctx), gifts: 0, total_mist: 0, seen: table::new(ctx) });
}

/// Record a gift the sender made on mainnet and give them a PatronLantern.
/// `digest` is the mainnet transaction's 32-byte digest; `sig` is the game
/// server's ed25519 signature over `gift_message(sender, amount, digest,
/// expires_ms)`, made only after it found that transaction moving `amount`
/// MIST from the sender to the Foundation.
entry fun record_mainnet_gift(
    gifts: &mut MainnetGifts,
    reg: &ArenaRegistry,
    amount: u64,
    digest: vector<u8>,
    expires_ms: u64,
    sig: vector<u8>,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let attestor = reg.attestor();
    assert!(attestor.length() == 32, ENoAttestor);
    assert!(amount > 0, EZeroDonation);
    assert!(digest.length() == 32, EBadDigest);
    assert!(clock.timestamp_ms() < expires_ms, EExpired);
    assert!(!gifts.seen.contains(digest), EAlreadyRecorded);
    let donor = ctx.sender();
    let msg = gift_message(donor, amount, digest, expires_ms);
    assert!(ed25519::ed25519_verify(&sig, &attestor, &msg), EBadSignature);

    gifts.seen.add(digest, true);
    gifts.gifts = gifts.gifts + 1;
    gifts.total_mist = gifts.total_mist + amount;
    transfer::transfer(
        PatronLantern { id: object::new(ctx), amount, coin_type: string::utf8(MAINNET_SUI), donated_at_ms: clock.timestamp_ms() },
        donor,
    );
    event::emit(MainnetGiftRecorded { donor, amount, digest });
}

/// The bytes the server signs for a mainnet gift:
///   "LOFIGLOW_GIFT_V1" ++ donor (32) ++ u64le(amount) ++ digest (32) ++ u64le(expires_ms)
public fun gift_message(donor: address, amount: u64, digest: vector<u8>, expires_ms: u64): vector<u8> {
    let mut msg = GIFT_DOMAIN;
    msg.append(bcs::to_bytes(&donor));
    msg.append(bcs::to_bytes(&amount));
    msg.append(digest);
    msg.append(bcs::to_bytes(&expires_ms));
    msg
}

// === Views ===

public fun foundation(): address { FOUNDATION }

/// Mainnet gifts recorded through the game, and their total in MIST.
public fun mainnet_gifts(g: &MainnetGifts): u64 { g.gifts }

public fun mainnet_total_mist(g: &MainnetGifts): u64 { g.total_mist }

public fun is_recorded(g: &MainnetGifts, digest: vector<u8>): bool { g.seen.contains(digest) }

/// How many donations have gone through.
public fun donations(stats: &Stats): u64 { stats.donations }

/// Total donated in coin type `T`, in its smallest unit.
public fun total_of<T>(stats: &Stats): u64 {
    let key = type_name::with_original_ids<T>();
    if (stats.totals.contains(key)) stats.totals[key] else 0
}

public fun patron_amount(p: &PatronLantern): u64 { p.amount }

public fun patron_coin_type(p: &PatronLantern): String { p.coin_type }

public fun patron_donated_at_ms(p: &PatronLantern): u64 { p.donated_at_ms }

// === Test helpers ===

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) { init(ctx) }
