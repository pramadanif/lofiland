#[test_only]
module lofiglow::arena_tests;

use lofiglow::arena::{Self, AdminCap, ArenaBadge, ArenaRegistry};
use lofiglow::test_sigs;
use sui::clock;
use sui::test_scenario as ts;

const KEEPER: address = @0xC0FFEE;
const AUTHOR: address = @0xA07;
const ALICE: address = @0xA11CE;
const BOB: address = @0xB0B;

/// Expiry used by most signed cases (see scripts/gen-test-sigs.mjs).
const EXP: u64 = 1_000_000;
const NOW: u64 = 10_000;

/// Registry with the test attestor set, arena 0 approved, arena 1 pending.
fun setup(): ts::Scenario {
    let mut s = setup_without_attestor();
    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::set_attestor(&cap, &mut reg, test_sigs::attestor());
    ts::return_shared(reg);
    s.return_to_sender(cap);
    s
}

fun setup_without_attestor(): ts::Scenario {
    let mut s = ts::begin(KEEPER);
    arena::init_for_testing(s.ctx());

    s.next_tx(AUTHOR);
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::submit_arena(
        &mut reg,
        b"snowball-smash".to_string(),
        b"Snowball Smash".to_string(),
        b"https://example.com/smash.js".to_string(),
        s.ctx(),
    );
    arena::submit_arena(
        &mut reg,
        b"gift-catch".to_string(),
        b"Gift Catch".to_string(),
        b"https://example.com/catch.js".to_string(),
        s.ctx(),
    );
    ts::return_shared(reg);

    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::approve_arena(&cap, &mut reg, 0);
    ts::return_shared(reg);
    s.return_to_sender(cap);
    s
}

/// Post a score as `who`, using the signature generated for `sig_nonce`.
/// Passing a different nonce/score/sender than the signature was made for
/// is how the tamper tests work.
fun post(
    s: &mut ts::Scenario,
    who: address,
    arena_id: u64,
    score: u64,
    nonce: u64,
    expires_ms: u64,
    sig_nonce: u64,
    now: u64,
) {
    s.next_tx(who);
    let mut reg = s.take_shared<ArenaRegistry>();
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(now);
    arena::submit_score(
        &mut reg,
        arena_id,
        score,
        nonce,
        expires_ms,
        test_sigs::sig(sig_nonce),
        &clk,
        s.ctx(),
    );
    clk.destroy_for_testing();
    ts::return_shared(reg);
}

/// Shorthand for an honest post of a generated case.
fun post_case(s: &mut ts::Scenario, who: address, score: u64, nonce: u64) {
    post(s, who, 0, score, nonce, EXP, nonce, NOW);
}

fun badges_of(who: address): u64 { ts::ids_for_address<ArenaBadge>(who).length() }

// === Message layout ===

#[test]
fun move_and_node_build_the_same_message() {
    let msg = arena::score_message(0, ALICE, 100, 1, EXP);
    assert!(msg == test_sigs::message_1());
    assert!(msg.length() == 81);
}

// === Submitting and approving arenas ===

#[test]
fun submit_and_approve_arenas() {
    let mut s = setup();
    s.next_tx(KEEPER);
    let reg = s.take_shared<ArenaRegistry>();
    assert!(reg.arena_count() == 2);
    assert!(reg.slug(0) == b"snowball-smash".to_string());
    assert!(reg.name(1) == b"Gift Catch".to_string());
    assert!(reg.author(1) == AUTHOR);
    assert!(reg.source_url(0) == b"https://example.com/smash.js".to_string());
    assert!(reg.id_of(b"gift-catch".to_string()) == 1);
    assert!(reg.is_approved(0));
    assert!(!reg.is_approved(1));
    assert!(reg.plays(0) == 0);
    assert!(reg.top(0).is_empty());
    assert!(reg.attestor() == test_sigs::attestor());
    ts::return_shared(reg);
    s.end();
}

#[test, expected_failure(abort_code = arena::EEmptySlug)]
fun empty_slug_aborts() {
    let mut s = setup();
    s.next_tx(AUTHOR);
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::submit_arena(&mut reg, b"".to_string(), b"x".to_string(), b"x".to_string(), s.ctx());
    ts::return_shared(reg);
    s.end();
}

#[test, expected_failure(abort_code = arena::ESlugTaken)]
fun duplicate_slug_aborts() {
    let mut s = setup();
    s.next_tx(BOB);
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::submit_arena(
        &mut reg,
        b"gift-catch".to_string(),
        b"Copycat".to_string(),
        b"x".to_string(),
        s.ctx(),
    );
    ts::return_shared(reg);
    s.end();
}

#[test, expected_failure(abort_code = arena::EBadKeyLength)]
fun short_attestor_key_aborts() {
    let mut s = setup();
    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::set_attestor(&cap, &mut reg, x"0102");
    ts::return_shared(reg);
    s.return_to_sender(cap);
    s.end();
}

// === Scores ===

#[test]
fun valid_score_lands_on_the_board_with_a_badge() {
    let mut s = setup();
    post_case(&mut s, ALICE, 100, 1);

    s.next_tx(ALICE);
    let reg = s.take_shared<ArenaRegistry>();
    let top = reg.top(0);
    assert!(top.length() == 1);
    assert!(top[0].entry_player() == ALICE);
    assert!(top[0].entry_score() == 100);
    assert!(reg.plays(0) == 1);
    assert!(reg.has_played(0, ALICE));
    assert!(reg.is_nonce_used(1));
    ts::return_shared(reg);

    let badge = s.take_from_sender<ArenaBadge>();
    assert!(badge.badge_arena_id() == 0);
    assert!(badge.badge_arena_name() == b"Snowball Smash".to_string());
    assert!(badge.badge_first_score() == 100);
    s.return_to_sender(badge);
    s.end();
}

#[test, expected_failure(abort_code = arena::EBadSignature)]
fun tampered_score_is_rejected() {
    let mut s = setup();
    // Signed for 100, claims 101.
    post(&mut s, ALICE, 0, 101, 1, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = arena::EBadSignature)]
fun someone_elses_signature_is_rejected() {
    let mut s = setup();
    // Alice's signed score, sent by Bob.
    post(&mut s, BOB, 0, 100, 1, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = arena::EBadSignature)]
fun stretched_expiry_is_rejected() {
    let mut s = setup();
    post(&mut s, ALICE, 0, 100, 1, EXP + 1, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = arena::ENonceUsed)]
fun reused_nonce_is_rejected() {
    let mut s = setup();
    post_case(&mut s, ALICE, 100, 1);
    post_case(&mut s, ALICE, 100, 1);
    s.end();
}

#[test, expected_failure(abort_code = arena::EExpired)]
fun expired_signature_is_rejected() {
    let mut s = setup();
    // Case 2 expires at 5_000; the clock reads 10_000.
    post(&mut s, ALICE, 0, 100, 2, 5_000, 2, NOW);
    s.end();
}

#[test]
fun signature_is_good_up_to_its_expiry() {
    let mut s = setup();
    post(&mut s, ALICE, 0, 100, 2, 5_000, 2, 5_000);
    s.end();
}

#[test, expected_failure(abort_code = arena::ENotApproved)]
fun unapproved_arena_is_rejected() {
    let mut s = setup();
    post(&mut s, ALICE, 1, 100, 3, EXP, 3, NOW);
    s.end();
}

#[test, expected_failure(abort_code = arena::ENotApproved)]
fun revoked_arena_is_rejected() {
    let mut s = setup();
    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::revoke_arena(&cap, &mut reg, 0);
    ts::return_shared(reg);
    s.return_to_sender(cap);
    post_case(&mut s, ALICE, 100, 1);
    s.end();
}

#[test, expected_failure(abort_code = arena::ENoArena)]
fun missing_arena_is_rejected() {
    let mut s = setup();
    post(&mut s, ALICE, 7, 100, 1, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = arena::ENoAttestor)]
fun scores_wait_for_an_attestor() {
    let mut s = setup_without_attestor();
    post_case(&mut s, ALICE, 100, 1);
    s.end();
}

#[test]
fun one_entry_per_player_and_one_badge() {
    let mut s = setup();
    post_case(&mut s, ALICE, 100, 1);
    post_case(&mut s, ALICE, 50, 4); // lower: ignored by the board

    s.next_tx(ALICE);
    let reg = s.take_shared<ArenaRegistry>();
    let top = reg.top(0);
    assert!(top.length() == 1);
    assert!(top[0].entry_score() == 100);
    assert!(reg.plays(0) == 2);
    ts::return_shared(reg);

    post_case(&mut s, ALICE, 300, 5); // better: replaces

    s.next_tx(ALICE);
    let reg = s.take_shared<ArenaRegistry>();
    let top = reg.top(0);
    assert!(top.length() == 1);
    assert!(top[0].entry_player() == ALICE);
    assert!(top[0].entry_score() == 300);
    assert!(reg.plays(0) == 3);
    ts::return_shared(reg);

    // Three scores, still a single badge, and it remembers the first score.
    assert!(badges_of(ALICE) == 1);
    let badge = s.take_from_sender<ArenaBadge>();
    assert!(badge.badge_first_score() == 100);
    s.return_to_sender(badge);
    s.end();
}

#[test]
fun top_ten_stays_sorted_and_capped() {
    let mut s = setup();
    // Same order and scores as the generator: players 0x101..0x10c,
    // nonces 100..111.
    let scores = vector[500, 200, 900, 50, 700, 300, 800, 100, 600, 400, 1000, 10];
    let mut i = 0;
    while (i < scores.length()) {
        let player = sui::address::from_u256(0x101 + (i as u256));
        post_case(&mut s, player, scores[i], 100 + i);
        i = i + 1;
    };

    s.next_tx(KEEPER);
    let reg = s.take_shared<ArenaRegistry>();
    let top = reg.top(0);
    // 1000 pushed 50 off; 10 never made it.
    let want_scores = vector[1000, 900, 800, 700, 600, 500, 400, 300, 200, 100];
    let want_players = vector[@0x10b, @0x103, @0x107, @0x105, @0x109, @0x101, @0x10a, @0x106, @0x102, @0x108];
    assert!(top.length() == 10);
    let mut j = 0;
    while (j < 10) {
        assert!(top[j].entry_score() == want_scores[j]);
        assert!(top[j].entry_player() == want_players[j]);
        j = j + 1;
    };
    assert!(reg.plays(0) == 12);
    ts::return_shared(reg);

    // 0x102 improves 200 -> 650 and moves up to 5th, keeping one entry.
    post_case(&mut s, @0x102, 650, 112);
    // 0x103 posts a worse score: nothing moves.
    post_case(&mut s, @0x103, 1, 113);
    // 0x104 ties the last place (100): the earlier score keeps it.
    post_case(&mut s, @0x104, 100, 114);

    s.next_tx(KEEPER);
    let reg = s.take_shared<ArenaRegistry>();
    let top = reg.top(0);
    let want_scores = vector[1000, 900, 800, 700, 650, 600, 500, 400, 300, 100];
    let want_players = vector[@0x10b, @0x103, @0x107, @0x105, @0x102, @0x109, @0x101, @0x10a, @0x106, @0x108];
    assert!(top.length() == 10);
    let mut j = 0;
    while (j < 10) {
        assert!(top[j].entry_score() == want_scores[j]);
        assert!(top[j].entry_player() == want_players[j]);
        j = j + 1;
    };
    assert!(reg.plays(0) == 15);
    ts::return_shared(reg);

    // Everyone got exactly one badge, including those who fell off or never
    // made the board.
    assert!(badges_of(@0x102) == 1);
    assert!(badges_of(@0x103) == 1);
    assert!(badges_of(@0x104) == 1);
    assert!(badges_of(@0x10c) == 1);
    s.end();
}
