#[test_only]
module lofiglow::donate_tests;

use lofiglow::donate::{Self, PatronLantern, Stats};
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
