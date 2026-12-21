#[test_only]
module lofiglow::donate_tests;

use lofiglow::arena::{Self, AdminCap, ArenaRegistry};
use lofiglow::donate::{Self, MainnetGifts, PatronLantern, Stats};
use lofiglow::test_sigs;
use sui::clock;
use sui::coin::{Self, Coin};
use sui::sui::SUI;
use sui::test_scenario as ts;

const KEEPER: address = @0xC0FFEE;
const ALICE: address = @0xA11CE;

/// A stand-in for a second coin type such as USDC.
public struct FAKE_USD has drop {}

fun give<T>(s: &mut ts::Scenario, who: address, amount: u64, now: u64) {
    s.next_tx(who);
    let mut stats = s.take_shared<Stats>();
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(now);
    let coin = coin::mint_for_testing<T>(amount, s.ctx());
    donate::donate(&mut stats, coin, &clk, s.ctx());
    clk.destroy_for_testing();
    ts::return_shared(stats);
}

#[test]
fun donation_goes_straight_to_the_foundation() {
    let mut s = ts::begin(KEEPER);
    donate::init_for_testing(s.ctx());

    give<SUI>(&mut s, ALICE, 2_500_000_000, 42);

    s.next_tx(ALICE);
    // The whole coin sits with the Foundation, not the donor or the package.
    let received = s.take_from_address<Coin<SUI>>(donate::foundation());
    assert!(received.value() == 2_500_000_000);
    ts::return_to_address(donate::foundation(), received);
    assert!(!s.has_most_recent_for_sender<Coin<SUI>>());

    // The donor gets a receipt.
    let patron = s.take_from_sender<PatronLantern>();
    assert!(patron.patron_amount() == 2_500_000_000);
    assert!(patron.patron_donated_at_ms() == 42);
    assert!(
        patron.patron_coin_type()
            == b"0000000000000000000000000000000000000000000000000000000000000002::sui::SUI".to_string(),
    );
    s.return_to_sender(patron);

    let stats = s.take_shared<Stats>();
    assert!(stats.donations() == 1);
    assert!(stats.total_of<SUI>() == 2_500_000_000);
    ts::return_shared(stats);
    s.end();
}

#[test]
fun totals_are_kept_per_coin_type() {
    let mut s = ts::begin(KEEPER);
    donate::init_for_testing(s.ctx());

    give<SUI>(&mut s, ALICE, 100, 1);
    give<SUI>(&mut s, ALICE, 250, 2);
    give<FAKE_USD>(&mut s, ALICE, 7, 3);

    s.next_tx(ALICE);
    let stats = s.take_shared<Stats>();
    assert!(stats.donations() == 3);
    assert!(stats.total_of<SUI>() == 350);
    assert!(stats.total_of<FAKE_USD>() == 7);
    ts::return_shared(stats);
    assert!(ts::ids_for_address<PatronLantern>(ALICE).length() == 3);
    s.end();
}

#[test, expected_failure(abort_code = donate::EZeroDonation)]
fun zero_donation_aborts() {
    let mut s = ts::begin(KEEPER);
    donate::init_for_testing(s.ctx());
    give<SUI>(&mut s, ALICE, 0, 1);
    s.end();
}

// === Mainnet gifts ===
// The server signs (donor, amount, digest, expiry) after finding the gift on
// mainnet; the contract checks that signature with the arena registry's key.

const EXP: u64 = 1_000_000;
const NOW: u64 = 10_000;
const BOB: address = @0xB0B;

/// The donate and arena modules set up, the test attestor key set, and the
/// mainnet gift tally opened by the keeper.
fun gift_setup(): ts::Scenario {
    let mut s = ts::begin(KEEPER);
    donate::init_for_testing(s.ctx());
    arena::init_for_testing(s.ctx());
    s.next_tx(KEEPER);
    let cap = s.take_from_sender<AdminCap>();
    let mut reg = s.take_shared<ArenaRegistry>();
    arena::set_attestor(&cap, &mut reg, test_sigs::attestor());
    donate::open_mainnet_gifts(&cap, s.ctx());
    ts::return_shared(reg);
    s.return_to_sender(cap);
    s
}

fun record(s: &mut ts::Scenario, who: address, amount: u64, digest: vector<u8>, expires: u64, sig: vector<u8>) {
    s.next_tx(who);
    let mut gifts = s.take_shared<MainnetGifts>();
    let reg = s.take_shared<ArenaRegistry>();
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(NOW);
    donate::record_mainnet_gift(&mut gifts, &reg, amount, digest, expires, sig, &clk, s.ctx());
    clk.destroy_for_testing();
    ts::return_shared(reg);
    ts::return_shared(gifts);
}

#[test]
fun gift_message_matches_the_server() {
    assert!(donate::gift_message(ALICE, 5_000_000_000, test_sigs::gift_digest(1), EXP) == test_sigs::gift_message_1());
}

#[test]
fun a_mainnet_gift_is_recorded_and_lights_a_lantern() {
    let mut s = gift_setup();
    record(&mut s, ALICE, 5_000_000_000, test_sigs::gift_digest(1), EXP, test_sigs::gift_sig(1));
    s.next_tx(ALICE);
    let lantern = s.take_from_sender<PatronLantern>();
    assert!(donate::patron_amount(&lantern) == 5_000_000_000);
    assert!(donate::patron_coin_type(&lantern) == b"0000000000000000000000000000000000000000000000000000000000000002::sui::SUI@mainnet".to_string());
    s.return_to_sender(lantern);
    let gifts = s.take_shared<MainnetGifts>();
    assert!(donate::mainnet_gifts(&gifts) == 1);
    assert!(donate::mainnet_total_mist(&gifts) == 5_000_000_000);
    assert!(donate::is_recorded(&gifts, test_sigs::gift_digest(1)));
    ts::return_shared(gifts);
    s.end();
}

#[test, expected_failure(abort_code = donate::EAlreadyRecorded)]
fun the_same_gift_counts_once() {
    let mut s = gift_setup();
    record(&mut s, ALICE, 5_000_000_000, test_sigs::gift_digest(1), EXP, test_sigs::gift_sig(1));
    record(&mut s, ALICE, 5_000_000_000, test_sigs::gift_digest(1), EXP, test_sigs::gift_sig(1));
    s.end();
}

#[test, expected_failure(abort_code = donate::EExpired)]
fun an_expired_signature_is_refused() {
    let mut s = gift_setup();
    record(&mut s, ALICE, 1_000_000_000, test_sigs::gift_digest(2), 5_000, test_sigs::gift_sig(2));
    s.end();
}

#[test, expected_failure(abort_code = donate::EBadSignature)]
fun a_bigger_amount_than_signed_is_refused() {
    let mut s = gift_setup();
    record(&mut s, ALICE, 50_000_000_000, test_sigs::gift_digest(1), EXP, test_sigs::gift_sig(1));
    s.end();
}

#[test, expected_failure(abort_code = donate::EBadSignature)]
fun someone_else_cant_claim_the_gift() {
    let mut s = gift_setup();
    record(&mut s, BOB, 5_000_000_000, test_sigs::gift_digest(1), EXP, test_sigs::gift_sig(1));
    s.end();
}
