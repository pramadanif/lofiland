/// Lofimon: a player's collection, kept on Sui instead of in one browser.
///
/// A `Lofidex` holds everything a player has done in the Frost Colosseum: the
/// creatures they caught with their levels, the ones they have met, the team,
/// the snow globes, the Frost Cup and the duels. It belongs to the player and
/// can't be traded (it has no `store`). Sign in on another device and the same
/// Lofimon are there.
///
/// Battles are played in the browser, so this is a save, not a proof: there is
/// no board and no prize on it. What the contract does promise is that a save
/// never loses anything. A new save must hold every creature the last one held,
/// at the same level or higher, or it is refused. So an old tab, a half-loaded
/// page or a bug in the game can't wipe somebody's collection.
///
/// Every call touches only the player's own object: no shared state.
module lofiglow::lofimon;

use sui::clock::Clock;
use sui::event;

// === Constants ===

/// How many kinds there are. A kind is its number in the Lofidex, minus one.
const KINDS: u8 = 30;
const MAX_LEVEL: u8 = 12;
const TEAM: u64 = 3;
/// Snow, Golden and Aurora Globes.
const GLOBES: u64 = 3;
/// Challengers in the Frost Cup.
const CHALLENGERS: u32 = 8;

// === Errors ===

/// The lists of kinds, levels, xp and catches must be the same length.
const EUneven: u64 = 0;
/// Kinds must be 0 to 29, each once, in order.
const EBadKind: u64 = 1;
/// Levels go from 1 to 12.
const EBadLevel: u64 = 2;
/// A team is up to three different creatures the player has.
const EBadTeam: u64 = 3;
/// The globes, the Cup or the duels don't add up.
const EBadTally: u64 = 4;
/// This save would lose something the last one had.
const EForgets: u64 = 5;

// === Objects ===

/// One player's collection. No `store`: it stays with its owner.
public struct Lofidex has key {
    id: UID,
    /// The creatures caught, in order of kind.
    mons: vector<Mon>,
    /// How many different ones that is (for wallets to show).
    found: u64,
    /// The kinds met so far, one bit each.
    seen: u32,
    /// The kinds in the team, first one first.
    team: vector<u8>,
    /// Snow, Golden and Aurora Globes in hand.
    globes: vector<u32>,
    /// The most challengers beaten in one run at the Frost Cup, and Cups won.
    cup_best: u32,
    cup_wins: u32,
    duels: u32,
    duels_won: u32,
    /// How many times it has been saved, and when last, in ms.
    saves: u64,
    saved_ms: u64,
}

public struct Mon has copy, drop, store {
    kind: u8,
    level: u8,
    /// Practice towards the next level.
    xp: u16,
    /// How many of its kind the player has caught.
    caught: u32,
}

// === Events ===

public struct Saved has copy, drop { player: address, dex: ID, found: u64, saves: u64 }

// === Playing ===

/// The first save: makes the player's Lofidex.
entry fun open(
    kinds: vector<u8>, levels: vector<u8>, xps: vector<u16>, caught: vector<u32>,
    seen: u32, team: vector<u8>, globes: vector<u32>,
    cup_best: u32, cup_wins: u32, duels: u32, duels_won: u32,
    clock: &Clock, ctx: &mut TxContext,
) {
    let mut dex = Lofidex {
        id: object::new(ctx), mons: vector[], found: 0, seen: 0, team: vector[], globes: vector[],
        cup_best: 0, cup_wins: 0, duels: 0, duels_won: 0, saves: 0, saved_ms: 0,
    };
    save(&mut dex, kinds, levels, xps, caught, seen, team, globes, cup_best, cup_wins, duels, duels_won, clock, ctx);
    transfer::transfer(dex, ctx.sender());
}

/// Every save after that.
entry fun save(
    dex: &mut Lofidex,
    kinds: vector<u8>, levels: vector<u8>, xps: vector<u16>, caught: vector<u32>,
    seen: u32, team: vector<u8>, globes: vector<u32>,
    cup_best: u32, cup_wins: u32, duels: u32, duels_won: u32,
    clock: &Clock, ctx: &TxContext,
) {
    let mons = gather(&kinds, &levels, &xps, &caught);
    let mut has = 0u32;
    kinds.do_ref!(|k| has = has | (1 << *k));

    assert!(seen >> KINDS == 0 && seen & has == has, EBadKind);
    assert!(team.length() <= TEAM, EBadTeam);
    let mut picked = 0u32;
    team.do_ref!(|k| {
        assert!(*k < KINDS, EBadTeam);
        let bit = 1u32 << *k;
        assert!(has & bit != 0 && picked & bit == 0, EBadTeam);
        picked = picked | bit;
    });
    assert!(globes.length() == GLOBES && cup_best <= CHALLENGERS && duels_won <= duels, EBadTally);

    // nothing the last save held may be missing from this one
    assert!(dex.mons.all!(|old| {
        let at = mons.find_index!(|m| m.kind == old.kind);
        at.is_some_and!(|i| ahead(&mons[*i], old))
    }), EForgets);
    assert!(seen & dex.seen == dex.seen, EForgets);
    assert!(cup_best >= dex.cup_best && cup_wins >= dex.cup_wins, EForgets);
    assert!(duels >= dex.duels && duels_won >= dex.duels_won, EForgets);

    dex.found = mons.length();
    dex.mons = mons;
    dex.seen = seen;
    dex.team = team;
    dex.globes = globes;
    dex.cup_best = cup_best;
    dex.cup_wins = cup_wins;
    dex.duels = duels;
    dex.duels_won = duels_won;
    dex.saves = dex.saves + 1;
    dex.saved_ms = clock.timestamp_ms();
    event::emit(Saved { player: ctx.sender(), dex: object::id(dex), found: dex.found, saves: dex.saves });
}

// === The rules ===

fun gather(kinds: &vector<u8>, levels: &vector<u8>, xps: &vector<u16>, caught: &vector<u32>): vector<Mon> {
    let n = kinds.length();
    assert!(levels.length() == n && xps.length() == n && caught.length() == n, EUneven);
    vector::tabulate!(n, |i| {
        assert!(kinds[i] < KINDS && (i == 0 || kinds[i - 1] < kinds[i]), EBadKind);
        assert!(levels[i] >= 1 && levels[i] <= MAX_LEVEL, EBadLevel);
        Mon { kind: kinds[i], level: levels[i], xp: xps[i], caught: caught[i] }
    })
}

/// Has `new` come at least as far as `old`?
fun ahead(new: &Mon, old: &Mon): bool {
    new.caught >= old.caught && (new.level > old.level || (new.level == old.level && new.xp >= old.xp))
}

// === Views ===

public fun found(dex: &Lofidex): u64 { dex.found }
public fun saves(dex: &Lofidex): u64 { dex.saves }
public fun saved_ms(dex: &Lofidex): u64 { dex.saved_ms }
public fun cup_wins(dex: &Lofidex): u32 { dex.cup_wins }
public fun team(dex: &Lofidex): vector<u8> { dex.team }
public fun has_kind(dex: &Lofidex, kind: u8): bool { dex.mons.any!(|m| m.kind == kind) }
/// The level of a kind, or 0 if the player doesn't have it.
public fun level_of(dex: &Lofidex, kind: u8): u8 {
    let at = dex.mons.find_index!(|m| m.kind == kind);
    if (at.is_some()) dex.mons[at.destroy_some()].level else 0
}
