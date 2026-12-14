#[test_only]
module lofiglow::tycoon_tests;

use lofiglow::tycoon::{Self, Tycoon, Mine};
use sui::clock;
use sui::test_scenario as ts;

const ALICE: address = @0xA11CE;
const BOB: address = @0xB0B;
const MIN: u64 = 60_000;
const HOUR: u64 = 3_600_000;

fun setup(): ts::Scenario {
    let mut sc = ts::begin(@0x0);
    tycoon::create_for_testing(sc.ctx());
    sc
}

#[test]
fun a_new_mine_digs_with_the_clock() {
    let mut sc = setup();
    let mut clk = clock::create_for_testing(sc.ctx());
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        tycoon::open_mine(&mut t, &clk, sc.ctx());
        ts::return_shared(t);
    };
    clk.increment_for_testing(10 * MIN);
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        let mut mine = sc.take_from_sender<Mine>();
        assert!(tycoon::rate(&mine) == 2);
        assert!(tycoon::pending(&mine, clk.timestamp_ms()) == 20);
        tycoon::claim(&mut t, &mut mine, &clk);
        assert!(tycoon::crystals(&mine) == 40 + 20);
        assert!(tycoon::mined(&mine) == 20);
        assert!(tycoon::top_length(&t) == 1);
        sc.return_to_sender(mine);
        ts::return_shared(t);
    };
    clk.destroy_for_testing();
    sc.end();
}

#[test]
fun a_full_mine_stops_digging_until_claimed() {
    let mut sc = setup();
    let mut clk = clock::create_for_testing(sc.ctx());
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        tycoon::open_mine(&mut t, &clk, sc.ctx());
        ts::return_shared(t);
    };
    clk.increment_for_testing(5 * HOUR);
    sc.next_tx(ALICE);
    {
        let mine = sc.take_from_sender<Mine>();
        // one hour's worth at 2 a minute, however long it was left
        assert!(tycoon::pending(&mine, clk.timestamp_ms()) == 120);
        sc.return_to_sender(mine);
    };
    clk.destroy_for_testing();
    sc.end();
}

#[test]
fun upgrades_cost_crystals_and_raise_the_rate() {
    let mut sc = setup();
    let mut clk = clock::create_for_testing(sc.ctx());
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        tycoon::open_mine(&mut t, &clk, sc.ctx());
        ts::return_shared(t);
    };
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        let mut mine = sc.take_from_sender<Mine>();
        tycoon::upgrade(&mut t, &mut mine, 0, &clk); // drill 1 costs 40, all we start with
        assert!(tycoon::level(&mine, 0) == 1);
        assert!(tycoon::crystals(&mine) == 0);
        assert!(tycoon::rate(&mine) == 5);
        assert!(tycoon::cost_of(0, 2) == 160);
        clk.increment_for_testing(60 * MIN);
        tycoon::upgrade(&mut t, &mut mine, 2, &clk); // claims 300 first, then a cart for 80
        assert!(tycoon::crystals(&mine) == 220);
        assert!(tycoon::mined(&mine) == 300);
        assert!(tycoon::capacity_ms(&mine) == 2 * HOUR);
        sc.return_to_sender(mine);
        ts::return_shared(t);
    };
    clk.destroy_for_testing();
    sc.end();
}

#[test]
fun lamps_boost_by_a_tenth_each() {
    let mut sc = setup();
    let mut clk = clock::create_for_testing(sc.ctx());
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        tycoon::open_mine(&mut t, &clk, sc.ctx());
        ts::return_shared(t);
    };
    clk.increment_for_testing(60 * MIN); // 120 more: 160 in hand
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        let mut mine = sc.take_from_sender<Mine>();
        tycoon::upgrade(&mut t, &mut mine, 3, &clk); // a lamp for 150
        assert!(tycoon::crystals(&mine) == 10);
        assert!(tycoon::rate(&mine) == 2); // 2 * 11 / 10, rounded down
        sc.return_to_sender(mine);
        ts::return_shared(t);
    };
    clk.destroy_for_testing();
    sc.end();
}

#[test, expected_failure(abort_code = tycoon::ENotEnough)]
fun cant_buy_what_you_cant_afford() {
    let mut sc = setup();
    let clk = clock::create_for_testing(sc.ctx());
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        tycoon::open_mine(&mut t, &clk, sc.ctx());
        ts::return_shared(t);
    };
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        let mut mine = sc.take_from_sender<Mine>();
        tycoon::upgrade(&mut t, &mut mine, 1, &clk); // workers cost 60, we have 40
        sc.return_to_sender(mine);
        ts::return_shared(t);
    };
    clk.destroy_for_testing();
    sc.end();
}

#[test, expected_failure(abort_code = tycoon::EHasMine)]
fun one_mine_per_player() {
    let mut sc = setup();
    let clk = clock::create_for_testing(sc.ctx());
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        tycoon::open_mine(&mut t, &clk, sc.ctx());
        tycoon::open_mine(&mut t, &clk, sc.ctx());
        ts::return_shared(t);
    };
    clk.destroy_for_testing();
    sc.end();
}

#[test]
fun the_board_keeps_the_biggest_diggers_first() {
    let mut sc = setup();
    let mut clk = clock::create_for_testing(sc.ctx());
    sc.next_tx(ALICE);
    { let mut t = sc.take_shared<Tycoon>(); tycoon::open_mine(&mut t, &clk, sc.ctx()); ts::return_shared(t); };
    sc.next_tx(BOB);
    { let mut t = sc.take_shared<Tycoon>(); tycoon::open_mine(&mut t, &clk, sc.ctx()); ts::return_shared(t); };
    clk.increment_for_testing(10 * MIN);
    sc.next_tx(ALICE);
    {
        let mut t = sc.take_shared<Tycoon>();
        let mut mine = sc.take_from_sender<Mine>();
        tycoon::claim(&mut t, &mut mine, &clk); // 20
        sc.return_to_sender(mine);
        ts::return_shared(t);
    };
    clk.increment_for_testing(20 * MIN);
    sc.next_tx(BOB);
    {
        let mut t = sc.take_shared<Tycoon>();
        let mut mine = sc.take_from_sender<Mine>();
        tycoon::claim(&mut t, &mut mine, &clk); // 60
        let (first, mined) = tycoon::top_entry(&t, 0);
        assert!(first == BOB && mined == 60);
        let (second, _) = tycoon::top_entry(&t, 1);
        assert!(second == ALICE);
        assert!(tycoon::top_length(&t) == 2);
        sc.return_to_sender(mine);
        ts::return_shared(t);
    };
    clk.destroy_for_testing();
    sc.end();
}
