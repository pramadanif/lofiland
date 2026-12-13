/// Community arenas and their leaderboards.
///
/// Lofiglow's minigames are "arenas". Anyone can write a new one and propose
/// it here, pointing at its source code. Once the park keeper (the AdminCap
/// holder) has looked it over and approved it, players can post scores to it.
///
/// Scores can't simply be trusted from a browser, so every score must carry
/// an ed25519 signature from the game server (the "attestor"). The server
/// signs only after it has checked the run. The signature binds the arena,
/// the player's address, the score, a one-time nonce and an expiry time, so
/// it can't be replayed, reused by someone else, or edited on the way in.
module lofiglow::arena;

use std::string::String;
use sui::bcs;
use sui::clock::Clock;
use sui::ed25519;
use sui::event;
use sui::table::{Self, Table};

// === Constants ===

/// Domain tag at the front of every signed score message, so a signature
/// made for anything else can never be mistaken for a score.
const SCORE_DOMAIN: vector<u8> = b"LOFIGLOW_SCORE_V1";

/// How many entries each leaderboard keeps.
const MAX_TOP: u64 = 10;

// === Errors ===

const EEmptySlug: u64 = 0;
const ESlugTaken: u64 = 1;
const ENoArena: u64 = 2;
const ENotApproved: u64 = 3;
const EBadKeyLength: u64 = 4;
const ENoAttestor: u64 = 5;
const EExpired: u64 = 6;
const ENonceUsed: u64 = 7;
const EBadSignature: u64 = 8;

// === Objects ===

/// Held by the park keeper. Approves arenas and rotates the attestor key.
public struct AdminCap has key, store {
    id: UID,
}

/// The one shared registry of arenas.
public struct ArenaRegistry has key {
    id: UID,
    /// Arena id -> arena. Ids count up from 0 in submission order.
    arenas: Table<u64, Arena>,
    next_id: u64,
    /// The game server's ed25519 public key (32 bytes). Empty until set.
    attestor: vector<u8>,
    /// Nonces that have already been spent, across all arenas.
    used: Table<u64, bool>,
    /// Slug -> arena id, so slugs stay unique and can be looked up.
    slugs: Table<String, u64>,
}

public struct Arena has store {
    slug: String,
    name: String,
    author: address,
    source_url: String,
    approved: bool,
    plays: u64,
    /// Best scores, highest first, one entry per player, at most MAX_TOP.
    top: vector<Entry>,
    /// Everyone who has ever posted a score here (for the first-score badge).
    players: Table<address, bool>,
}

public struct Entry has store, copy, drop {
    player: address,
    score: u64,
}

/// Given the first time a player posts a score in an arena.
/// Key only, no store: it stays with the player (soulbound).
public struct ArenaBadge has key {
    id: UID,
    arena_id: u64,
    arena_name: String,
    first_score: u64,
}

// === Events ===

public struct ArenaSubmitted has copy, drop {
    id: u64,
    slug: String,
    author: address,
}

public struct ArenaApproved has copy, drop {
    id: u64,
    approved: bool,
}

public struct ScoreSubmitted has copy, drop {
    arena_id: u64,
    player: address,
    score: u64,
    /// 1-based place this score took on the board, or 0 if it didn't make
    /// the board (or wasn't better than the player's existing entry).
    rank: u64,
}

// === Init ===

fun init(ctx: &mut TxContext) {
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
    transfer::share_object(ArenaRegistry {
        id: object::new(ctx),
        arenas: table::new(ctx),
        next_id: 0,
        attestor: vector[],
        used: table::new(ctx),
        slugs: table::new(ctx),
    });
}

// === Proposing and approving arenas ===

/// Propose a new arena. Anyone can do this; it starts unapproved.
entry fun submit_arena(
    reg: &mut ArenaRegistry,
    slug: String,
    name: String,
    source_url: String,
    ctx: &mut TxContext,
) {
    assert!(!slug.is_empty(), EEmptySlug);
    assert!(!reg.slugs.contains(slug), ESlugTaken);

    let id = reg.next_id;
    reg.next_id = id + 1;
    let author = ctx.sender();

    reg.slugs.add(slug, id);
    reg.arenas.add(id, Arena {
        slug,
        name,
        author,
        source_url,
        approved: false,
        plays: 0,
        top: vector[],
        players: table::new(ctx),
    });

    event::emit(ArenaSubmitted { id, slug, author });
}

/// Let an arena accept scores.
entry fun approve_arena(_: &AdminCap, reg: &mut ArenaRegistry, id: u64) {
    set_approved(reg, id, true);
}

/// Stop an arena from accepting scores (its board and badges are kept).
entry fun revoke_arena(_: &AdminCap, reg: &mut ArenaRegistry, id: u64) {
    set_approved(reg, id, false);
}

/// Set or rotate the game server's ed25519 public key.
entry fun set_attestor(_: &AdminCap, reg: &mut ArenaRegistry, pk: vector<u8>) {
    assert!(pk.length() == 32, EBadKeyLength);
    reg.attestor = pk;
}

fun set_approved(reg: &mut ArenaRegistry, id: u64, approved: bool) {
    assert!(reg.arenas.contains(id), ENoArena);
    reg.arenas[id].approved = approved;
    event::emit(ArenaApproved { id, approved });
}

// === Scores ===

/// Post a score the game server has signed.
///
/// The sender must be the player the server signed for; the signature is
/// checked against `score_message(arena_id, sender, score, nonce, expires_ms)`.
entry fun submit_score(
    reg: &mut ArenaRegistry,
    arena_id: u64,
    score: u64,
    nonce: u64,
    expires_ms: u64,
    sig: vector<u8>,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(reg.arenas.contains(arena_id), ENoArena);
    assert!(reg.arenas[arena_id].approved, ENotApproved);
    assert!(reg.attestor.length() == 32, ENoAttestor);
    assert!(clock.timestamp_ms() <= expires_ms, EExpired);
    assert!(!reg.used.contains(nonce), ENonceUsed);

    let player = ctx.sender();
    let msg = score_message(arena_id, player, score, nonce, expires_ms);
    assert!(ed25519::ed25519_verify(&sig, &reg.attestor, &msg), EBadSignature);
    reg.used.add(nonce, true);

    let arena = &mut reg.arenas[arena_id];
    arena.plays = arena.plays + 1;
    let rank = record(&mut arena.top, player, score);

    if (!arena.players.contains(player)) {
        arena.players.add(player, true);
        transfer::transfer(
            ArenaBadge {
                id: object::new(ctx),
                arena_id,
                arena_name: arena.name,
                first_score: score,
            },
            player,
        );
    };

    event::emit(ScoreSubmitted { arena_id, player, score, rank });
}

/// The exact bytes the game server signs:
///   "LOFIGLOW_SCORE_V1" ++ u64le(arena_id) ++ player (32 bytes)
///   ++ u64le(score) ++ u64le(nonce) ++ u64le(expires_ms)
/// 81 bytes in total. BCS encodes u64 as 8 little-endian bytes and an
/// address as its 32 raw bytes.
public fun score_message(
    arena_id: u64,
    player: address,
    score: u64,
    nonce: u64,
    expires_ms: u64,
): vector<u8> {
    let mut msg = SCORE_DOMAIN;
    msg.append(bcs::to_bytes(&arena_id));
    msg.append(bcs::to_bytes(&player));
    msg.append(bcs::to_bytes(&score));
    msg.append(bcs::to_bytes(&nonce));
    msg.append(bcs::to_bytes(&expires_ms));
    msg
}

/// Put a score on the board if it earns a place. Returns its 1-based rank,
/// or 0 if it didn't get on. A player keeps a single entry: a better score
/// moves them, a lower or equal one leaves the board alone. Ties keep the
/// earlier score ahead.
fun record(top: &mut vector<Entry>, player: address, score: u64): u64 {
    let existing = top.find_index!(|e| e.player == player);
    if (existing.is_some()) {
        let i = existing.destroy_some();
        if (score <= top[i].score) return 0;
        top.remove(i);
    } else if (top.length() == MAX_TOP && score <= top[MAX_TOP - 1].score) {
        return 0
    };

    let len = top.length();
    let mut at = 0;
    while (at < len && top[at].score >= score) at = at + 1;
    top.insert(Entry { player, score }, at);
    if (top.length() > MAX_TOP) { top.pop_back(); };
    at + 1
}

// === Views ===

public fun arena_count(reg: &ArenaRegistry): u64 { reg.next_id }

public fun top(reg: &ArenaRegistry, id: u64): vector<Entry> { reg.arenas[id].top }

public fun attestor(reg: &ArenaRegistry): vector<u8> { reg.attestor }

public fun is_nonce_used(reg: &ArenaRegistry, nonce: u64): bool { reg.used.contains(nonce) }

/// Arena id for a slug. Aborts if no arena has that slug.
public fun id_of(reg: &ArenaRegistry, slug: String): u64 { reg.slugs[slug] }

public fun has_slug(reg: &ArenaRegistry, slug: String): bool { reg.slugs.contains(slug) }

public fun slug(reg: &ArenaRegistry, id: u64): String { reg.arenas[id].slug }

public fun name(reg: &ArenaRegistry, id: u64): String { reg.arenas[id].name }

public fun author(reg: &ArenaRegistry, id: u64): address { reg.arenas[id].author }

public fun source_url(reg: &ArenaRegistry, id: u64): String { reg.arenas[id].source_url }

public fun is_approved(reg: &ArenaRegistry, id: u64): bool { reg.arenas[id].approved }

public fun plays(reg: &ArenaRegistry, id: u64): u64 { reg.arenas[id].plays }

public fun has_played(reg: &ArenaRegistry, id: u64, who: address): bool {
    reg.arenas[id].players.contains(who)
}

public fun entry_player(e: &Entry): address { e.player }

public fun entry_score(e: &Entry): u64 { e.score }

public fun badge_arena_id(b: &ArenaBadge): u64 { b.arena_id }

public fun badge_arena_name(b: &ArenaBadge): String { b.arena_name }

public fun badge_first_score(b: &ArenaBadge): u64 { b.first_score }

// === Test helpers ===

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) { init(ctx) }
