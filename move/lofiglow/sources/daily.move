/// The Lucky Ride of the day, drawn by Sui's random beacon.
///
/// Once per UTC day the ride is rolled (by anyone; the game server does it for
/// the first player of the day). `sui::random` picks one of the six cave rides,
/// so nobody, the game included, can choose an easy one, and anyone can check
/// the draw on chain. In the park the Lucky Ride pays double snowflakes all day.
///
/// Ride numbers, in the game's order: 0 Yeti Kart, 1 SUI Surfers,
/// 2 Walrus Fishing, 3 Mystic Dungeon, 4 Cave Tycoon, 5 Jeet Escape.
module lofiglow::daily;

use lofiglow::arena::AdminCap;
use sui::clock::Clock;
use sui::event;
use sui::random::Random;

// === Errors ===

/// Today's ride has already been drawn.
const EAlreadyRolled: u64 = 0;

// === Constants ===

const RIDES: u64 = 6;
const DAY_MS: u64 = 86_400_000;

// === Objects ===

/// The one shared draw: the UTC day it was made for and the ride it picked.
public struct Daily has key {
    id: UID,
    day: u64,
    ride: u64,
    rolls: u64,
}

// === Events ===

public struct LuckyRide has copy, drop {
    day: u64,
    ride: u64,
}

// === Entry ===

/// Opened once by the park keeper (a module added by an upgrade has no `init`).
entry fun open(_: &AdminCap, ctx: &mut TxContext) {
    transfer::share_object(Daily { id: object::new(ctx), day: 0, ride: 0, rolls: 0 });
}

/// Draw today's Lucky Ride. Once per UTC day; the first draw is always allowed.
entry fun roll(daily: &mut Daily, r: &Random, clock: &Clock, ctx: &mut TxContext) {
    let today = clock.timestamp_ms() / DAY_MS;
    assert!(daily.rolls == 0 || today > daily.day, EAlreadyRolled);
    let mut gen = r.new_generator(ctx);
    daily.ride = gen.generate_u64_in_range(0, RIDES - 1);
    daily.day = today;
    daily.rolls = daily.rolls + 1;
    event::emit(LuckyRide { day: today, ride: daily.ride });
}

// === Views ===

public fun day(daily: &Daily): u64 { daily.day }
public fun ride(daily: &Daily): u64 { daily.ride }
public fun rolls(daily: &Daily): u64 { daily.rolls }

#[test_only]
public fun open_for_testing(ctx: &mut TxContext) {
    transfer::share_object(Daily { id: object::new(ctx), day: 0, ride: 0, rolls: 0 });
}
