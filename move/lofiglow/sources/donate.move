/// Donations from the Well of Light to the Lofi Foundation.
///
/// This module never holds anyone's money. A donation coin is passed straight
/// on to the Foundation's published donation address in the same call that
/// receives it. All that stays behind is a public tally per coin type and a
/// soulbound receipt (a PatronLantern) for the donor.
module lofiglow::donate;

use std::string::{Self, String};
use std::type_name::{Self, TypeName};
use sui::clock::Clock;
use sui::coin::Coin;
use sui::event;
use sui::table::{Self, Table};

// === Constants ===

/// Lofi Foundation's SUI/USDC donation address, as published at
/// donate.lofifoundation.com.
const FOUNDATION: address = @0xb1a99b2135e594ed62506352a79362a146dda11398cacb187cb42533b66ce69c;

// === Errors ===

const EZeroDonation: u64 = 0;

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

// === Events ===

public struct Donated has copy, drop {
    donor: address,
    amount: u64,
    coin_type: String,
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

// === Views ===

public fun foundation(): address { FOUNDATION }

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
