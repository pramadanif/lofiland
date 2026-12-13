#[test_only]
module lofiglow::plush_tests;

use lofiglow::arena::{Self, AdminCap};
use lofiglow::plush::{Self, Plush, PlushMachine};
use lofiglow::test_sigs;
use sui::clock;
use sui::test_scenario as ts;

const KEEPER: address = @0xC0FFEE;
const ALICE: address = @0xA11CE;
const BOB: address = @0xB0B;

const EXP: u64 = 1_000_000;
const NOW: u64 = 10_000;

/// Machine with the test attestor set. The AdminCap comes from the arena
/// module, so both inits run.
fun setup(): ts::Scenario {
    let mut s = ts::begin(KEEPER);
    arena::init_for_testing(s.ctx());
    plush::init_for_testing(s.ctx());
    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut m = s.take_shared<PlushMachine>();
    plush::set_attestor(&cap, &mut m, test_sigs::attestor());
    ts::return_shared(m);
    s.return_to_sender(cap);
    s
}

/// Claim as `who`, using the signature generated for plush nonce `sig_nonce`.
fun claim(
    s: &mut ts::Scenario,
    who: address,
    kind: u8,
    nonce: u64,
    expires_ms: u64,
    sig_nonce: u64,
    now: u64,
) {
    s.next_tx(who);
    let mut m = s.take_shared<PlushMachine>();
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(now);
    plush::claim_plush(
        &mut m,
        kind,
        nonce,
        expires_ms,
        test_sigs::plush_sig(sig_nonce),
        &clk,
        s.ctx(),
    );
    clk.destroy_for_testing();
    ts::return_shared(m);
}

#[test]
fun move_and_node_build_the_same_plush_message() {
    let msg = plush::plush_message(2, ALICE, 1, EXP);
    assert!(msg == test_sigs::plush_message_1());
    assert!(msg.length() == 66);
}

#[test]
fun valid_claim_mints_the_right_plush() {
    let mut s = setup();
    claim(&mut s, ALICE, 2, 1, EXP, 1, NOW);

    s.next_tx(ALICE);
    let p = s.take_from_sender<Plush>();
    assert!(p.plush_kind() == 2);
    assert!(p.plush_name() == b"Reindeer Plush".to_string());
    assert!(p.plush_rarity() == b"Rare".to_string());
    assert!(p.plush_won_at_ms() == NOW);

    let m = s.take_shared<PlushMachine>();
    assert!(p.plush_image_url() == m.image_of(2));
    assert!(m.won() == vector[0, 0, 1, 0, 0]);
    assert!(m.is_nonce_used(1));
    ts::return_shared(m);

    // A plush has `store`, so it can be handed on.
    transfer::public_transfer(p, BOB);
    s.next_tx(BOB);
    let p = s.take_from_sender<Plush>();
    assert!(p.plush_kind() == 2);
    s.return_to_sender(p);
    s.end();
}

#[test]
fun counts_are_kept_per_kind() {
    let mut s = setup();
    claim(&mut s, ALICE, 2, 1, EXP, 1, NOW);
    claim(&mut s, ALICE, 4, 4, EXP, 4, NOW);

    s.next_tx(ALICE);
    let m = s.take_shared<PlushMachine>();
    assert!(m.won() == vector[0, 0, 1, 0, 1]);
    assert!(m.won_of(4) == 1);
    ts::return_shared(m);
    assert!(ts::ids_for_address<Plush>(ALICE).length() == 2);
    s.end();
}

#[test]
fun catalogue_names_and_rarities() {
    assert!(plush::name_of(0) == b"Penguin Plush".to_string());
    assert!(plush::name_of(1) == b"Mini Yeti Plush".to_string());
    assert!(plush::name_of(3) == b"Santa Lofi Plush".to_string());
    assert!(plush::name_of(4) == b"Golden Lofi Plush".to_string());
    assert!(plush::rarity_of(0) == b"Common".to_string());
    assert!(plush::rarity_of(1) == b"Uncommon".to_string());
    assert!(plush::rarity_of(3) == b"Epic".to_string());
    assert!(plush::rarity_of(4) == b"Legendary".to_string());
}

#[test]
fun keeper_can_move_an_image() {
    let mut s = setup();
    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut m = s.take_shared<PlushMachine>();
    plush::set_image(&cap, &mut m, 2, b"https://example.com/reindeer.png".to_string());
    ts::return_shared(m);
    s.return_to_sender(cap);

    claim(&mut s, ALICE, 2, 1, EXP, 1, NOW);
    s.next_tx(ALICE);
    let p = s.take_from_sender<Plush>();
    assert!(p.plush_image_url() == b"https://example.com/reindeer.png".to_string());
    s.return_to_sender(p);
    s.end();
}

#[test, expected_failure(abort_code = plush::EBadSignature)]
fun tampered_kind_is_rejected() {
    let mut s = setup();
    // Signed for a Reindeer (2), claims a Golden Lofi (4).
    claim(&mut s, ALICE, 4, 1, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = plush::EBadSignature)]
fun someone_elses_claim_is_rejected() {
    let mut s = setup();
    claim(&mut s, BOB, 2, 1, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = plush::ENonceUsed)]
fun reused_nonce_is_rejected() {
    let mut s = setup();
    claim(&mut s, ALICE, 2, 1, EXP, 1, NOW);
    claim(&mut s, ALICE, 2, 1, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = plush::EExpired)]
fun expired_claim_is_rejected() {
    let mut s = setup();
    claim(&mut s, ALICE, 0, 2, 5_000, 2, NOW);
    s.end();
}

#[test, expected_failure(abort_code = plush::EBadKind)]
fun unknown_kind_is_rejected() {
    let mut s = setup();
    claim(&mut s, ALICE, 5, 3, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = plush::ENoAttestor)]
fun claims_wait_for_an_attestor() {
    let mut s = ts::begin(KEEPER);
    plush::init_for_testing(s.ctx());
    claim(&mut s, ALICE, 2, 1, EXP, 1, NOW);
    s.end();
}

#[test, expected_failure(abort_code = plush::EBadKeyLength)]
fun short_attestor_key_aborts() {
    let mut s = setup();
    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut m = s.take_shared<PlushMachine>();
    plush::set_attestor(&cap, &mut m, x"00");
    ts::return_shared(m);
    s.return_to_sender(cap);
    s.end();
}
