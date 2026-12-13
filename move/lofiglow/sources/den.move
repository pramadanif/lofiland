/// The Well of Light in Lofi's den.
///
/// Every visitor can light the well once. Lighting it bumps a shared counter
/// that the whole park can see, and gives the visitor a numbered lantern that
/// stays with them: "you were the 42nd light in the den".
module lofiglow::den;

use sui::clock::Clock;
use sui::event;
use sui::table::{Self, Table};

// === Errors ===

/// This address has already lit the well.
const EAlreadyLit: u64 = 0;

// === Objects ===

/// The single shared well. `lit` remembers who has lit it and which number
/// they got, so a second attempt can be refused and the number looked up.
public struct Den has key {
    id: UID,
    lights: u64,
    lit: Table<address, u64>,
}

/// The keepsake for lighting the well.
///
/// It has `key` but not `store`, so only this module can move it, and this
/// module only ever sends it to the person who lit the well. That makes it
/// soulbound: it can't be sold or passed on.
public struct GlowLantern has key {
    id: UID,
    number: u64,
    lit_at_ms: u64,
}

// === Events ===

public struct WellLit has copy, drop {
    player: address,
    number: u64,
    total: u64,
}

// === Init ===

fun init(ctx: &mut TxContext) {
    transfer::share_object(Den {
        id: object::new(ctx),
        lights: 0,
        lit: table::new(ctx),
    });
}

// === Entry ===

/// Light the well. One light per address; the lantern carries the number.
entry fun light_well(den: &mut Den, clock: &Clock, ctx: &mut TxContext) {
    let player = ctx.sender();
    assert!(!den.lit.contains(player), EAlreadyLit);

    den.lights = den.lights + 1;
    let number = den.lights;
    den.lit.add(player, number);

    transfer::transfer(
        GlowLantern { id: object::new(ctx), number, lit_at_ms: clock.timestamp_ms() },
        player,
    );

    event::emit(WellLit { player, number, total: den.lights });
}

// === Views ===

/// How many lights the well holds.
public fun lights(den: &Den): u64 { den.lights }

/// Whether `who` has already lit the well.
public fun has_lit(den: &Den, who: address): bool { den.lit.contains(who) }

/// The number `who` got when they lit the well. Aborts if they haven't.
public fun number_of(den: &Den, who: address): u64 { den.lit[who] }

public fun lantern_number(lantern: &GlowLantern): u64 { lantern.number }

public fun lantern_lit_at_ms(lantern: &GlowLantern): u64 { lantern.lit_at_ms }

// === Test helpers ===

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) { init(ctx) }
