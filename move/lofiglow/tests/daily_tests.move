#[test_only]
module lofiglow::daily_tests;

use lofiglow::daily::{Self, Daily};
use sui::clock;
use sui::random::{Self, Random};
use sui::test_scenario as ts;

const DAY: u64 = 86_400_000;

fun setup(): ts::Scenario {
    let mut s = ts::begin(@0x0);
    random::create_for_testing(s.ctx());
    s.next_tx(@0x0);
    let mut r = s.take_shared<Random>();
    r.update_randomness_state_for_testing(0, x"1f1e1d1c1b1a191817161514131211100f0e0d0c0b0a09080706050403020100", s.ctx());
    ts::return_shared(r);
    s.next_tx(@0xC0FFEE);
    daily::open_for_testing(s.ctx());
    s
}

fun roll(s: &mut ts::Scenario, now: u64) {
    s.next_tx(@0xA11CE);
    let mut d = s.take_shared<Daily>();
    let r = s.take_shared<Random>();
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(now);
    daily::roll(&mut d, &r, &clk, s.ctx());
    clk.destroy_for_testing();
    ts::return_shared(r);
    ts::return_shared(d);
}

#[test]
fun the_draw_picks_one_of_six_rides_for_today() {
    let mut s = setup();
    roll(&mut s, 3 * DAY + 5_000);
    s.next_tx(@0xA11CE);
    let d = s.take_shared<Daily>();
    assert!(daily::ride(&d) < 6);
    assert!(daily::day(&d) == 3);
    assert!(daily::rolls(&d) == 1);
    ts::return_shared(d);
    s.end();
}

#[test]
fun a_new_day_draws_again() {
    let mut s = setup();
    roll(&mut s, 3 * DAY);
    roll(&mut s, 4 * DAY + 1);
    s.next_tx(@0xA11CE);
    let d = s.take_shared<Daily>();
    assert!(daily::day(&d) == 4);
    assert!(daily::rolls(&d) == 2);
    ts::return_shared(d);
    s.end();
}

#[test, expected_failure(abort_code = daily::EAlreadyRolled)]
fun the_same_day_cannot_be_drawn_twice() {
    let mut s = setup();
    roll(&mut s, 3 * DAY);
    roll(&mut s, 3 * DAY + 60_000);
    s.end();
}
