/// Cave Tycoon: every player's crystal mine, kept on chain.
///
/// A `Mine` belongs to one player and can't be traded (it has no `store`).
/// Its crystals add up from the network clock, even while the player is
/// away: the drill digs, the yeti workers haul, and the carts decide how
/// long the mine can run before it's full and someone has to come back and
/// `claim`. Crystals are spent on upgrades, which make the mine dig faster
/// and hold more. They're points, not a coin: nothing here can be sold.
///
/// Because the whole economy is just arithmetic on the clock, nothing has to
/// be trusted from a browser: no signatures, no game server.
module lofiglow::tycoon;

use lofiglow::arena::AdminCap;
use sui::clock::Clock;
use sui::event;
use sui::table::{Self, Table};

// === Constants ===

/// Upgrade kinds.
const DRILL: u8 = 0;
const WORKERS: u8 = 1;
const CARTS: u8 = 2;
const LAMPS: u8 = 3;
const KINDS: u8 = 4;

/// The highest level of each upgrade, in kind order.
const MAX_LEVEL: vector<u8> = vector[10, 10, 7, 5];
/// What the first level of each upgrade costs; level n costs base * n * n.
const BASE_COST: vector<u64> = vector[40, 60, 80, 150];

const MINUTE_MS: u64 = 60_000;
/// A new mine runs for an hour before it's full; each cart adds an hour.
const HOUR_MS: u64 = 3_600_000;
/// Crystals a new mine starts with, enough for its first drill upgrade.
const START: u64 = 40;
const MAX_TOP: u64 = 10;

// === Errors ===

const EHasMine: u64 = 0;
const EBadKind: u64 = 1;
const EMaxLevel: u64 = 2;
const ENotEnough: u64 = 3;

// === Objects ===

/// The shared directory of mines, and the leaderboard of crystals dug.
public struct Tycoon has key {
    id: UID,
    /// One mine per address.
    mines: Table<address, ID>,
    /// The ten mines that have dug the most, best first.
    top: vector<Entry>,
}

public struct Entry has copy, drop, store {
    player: address,
    mined: u64,
}

/// A player's mine. No `store`: it stays with its owner.
public struct Mine has key {
    id: UID,
    owner: address,
    /// Crystals in hand, to spend.
    crystals: u64,
    /// Every crystal ever dug (the leaderboard's measure).
    mined: u64,
    /// Upgrade levels, in kind order: drill, workers, carts, lamps.
    levels: vector<u8>,
    /// When the mine was last emptied, in ms.
    last_ms: u64,
}

// === Events ===

public struct MineOpened has copy, drop { player: address, mine: ID }
public struct Claimed has copy, drop { player: address, gained: u64, mined: u64 }
public struct Upgraded has copy, drop { player: address, kind: u8, level: u8, cost: u64 }

// === Setup ===

/// The park keeper creates the directory once (a new module in an upgrade
/// gets no `init`).
entry fun create(_: &AdminCap, ctx: &mut TxContext) {
    transfer::share_object(Tycoon { id: object::new(ctx), mines: table::new(ctx), top: vector[] });
}

// === Playing ===

/// Open your mine. One per address.
entry fun open_mine(t: &mut Tycoon, clock: &Clock, ctx: &mut TxContext) {
    let player = ctx.sender();
    assert!(!t.mines.contains(player), EHasMine);
    let mine = Mine { id: object::new(ctx), owner: player, crystals: START, mined: 0, levels: vector[0, 0, 0, 0], last_ms: clock.timestamp_ms() };
    let id = object::id(&mine);
    t.mines.add(player, id);
    event::emit(MineOpened { player, mine: id });
    transfer::transfer(mine, player);
}

/// Empty the mine: everything it has dug since the last claim, up to what
/// its carts can hold.
entry fun claim(t: &mut Tycoon, mine: &mut Mine, clock: &Clock) {
    let gained = pending(mine, clock.timestamp_ms());
    mine.crystals = mine.crystals + gained;
    mine.mined = mine.mined + gained;
    mine.last_ms = clock.timestamp_ms();
    record(t, mine.owner, mine.mined);
    event::emit(Claimed { player: mine.owner, gained, mined: mine.mined });
}

/// Buy the next level of an upgrade. Claims first, so nothing waiting is lost
/// when the rate changes.
entry fun upgrade(t: &mut Tycoon, mine: &mut Mine, kind: u8, clock: &Clock) {
    assert!(kind < KINDS, EBadKind);
    claim(t, mine, clock);
    let level = mine.levels[kind as u64];
    assert!(level < MAX_LEVEL[kind as u64], EMaxLevel);
    let cost = cost_of(kind, level + 1);
    assert!(mine.crystals >= cost, ENotEnough);
    mine.crystals = mine.crystals - cost;
    *&mut mine.levels[kind as u64] = level + 1;
    event::emit(Upgraded { player: mine.owner, kind, level: level + 1, cost });
}

// === The rules ===

/// Crystals dug per minute: the drill and the workers, boosted by the lamps (+10% each).
public fun rate(mine: &Mine): u64 {
    let base = 2 + 3 * (mine.levels[DRILL as u64] as u64) + 4 * (mine.levels[WORKERS as u64] as u64);
    base * (10 + (mine.levels[LAMPS as u64] as u64)) / 10
}

/// How long the mine runs before it's full: an hour, plus an hour per cart.
public fun capacity_ms(mine: &Mine): u64 { HOUR_MS * (1 + (mine.levels[CARTS as u64] as u64)) }

/// What a claim at now_ms would collect.
public fun pending(mine: &Mine, now_ms: u64): u64 {
    let elapsed = if (now_ms > mine.last_ms) now_ms - mine.last_ms else 0;
    let run = if (elapsed > capacity_ms(mine)) capacity_ms(mine) else elapsed;
    rate(mine) * run / MINUTE_MS
}

/// The price of reaching `level` in an upgrade.
public fun cost_of(kind: u8, level: u8): u64 { BASE_COST[kind as u64] * (level as u64) * (level as u64) }

// keep the leaderboard: the player's entry moves to its new place, best first
fun record(t: &mut Tycoon, player: address, mined: u64) {
    let top = &mut t.top;
    let mut i = 0;
    while (i < top.length()) {
        if (top[i].player == player) { top.remove(i); break };
        i = i + 1;
    };
    let mut at = 0;
    while (at < top.length() && top[at].mined >= mined) at = at + 1;
    if (at < MAX_TOP) {
        top.insert(Entry { player, mined }, at);
        if (top.length() > MAX_TOP) { top.pop_back(); };
    };
}

// === Reads ===

public fun crystals(mine: &Mine): u64 { mine.crystals }
public fun mined(mine: &Mine): u64 { mine.mined }
public fun level(mine: &Mine, kind: u8): u8 { mine.levels[kind as u64] }
public fun has_mine(t: &Tycoon, player: address): bool { t.mines.contains(player) }
public fun top_length(t: &Tycoon): u64 { t.top.length() }
public fun top_entry(t: &Tycoon, i: u64): (address, u64) { (t.top[i].player, t.top[i].mined) }

#[test_only]
public fun create_for_testing(ctx: &mut TxContext) {
    transfer::share_object(Tycoon { id: object::new(ctx), mines: table::new(ctx), top: vector[] });
}
