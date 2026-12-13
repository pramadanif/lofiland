#[test_only]
module lofiglow::den_tests;

use lofiglow::den::{Self, Den, GlowLantern};
use sui::clock;
use sui::test_scenario as ts;

const KEEPER: address = @0xC0FFEE;
const ALICE: address = @0xA11CE;
const BOB: address = @0xB0B;

fun light(s: &mut ts::Scenario, who: address, now: u64) {
    s.next_tx(who);
    let mut den = s.take_shared<Den>();
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(now);
    den::light_well(&mut den, &clk, s.ctx());
    clk.destroy_for_testing();
    ts::return_shared(den);
}

#[test]
fun lights_count_up_and_lanterns_are_numbered() {
    let mut s = ts::begin(KEEPER);
    den::init_for_testing(s.ctx());

    light(&mut s, ALICE, 1_000);
    light(&mut s, BOB, 2_000);

    s.next_tx(ALICE);
    let lantern = s.take_from_sender<GlowLantern>();
    assert!(lantern.lantern_number() == 1);
    assert!(lantern.lantern_lit_at_ms() == 1_000);
    s.return_to_sender(lantern);

    s.next_tx(BOB);
    let lantern = s.take_from_sender<GlowLantern>();
    assert!(lantern.lantern_number() == 2);
    s.return_to_sender(lantern);

    let den = s.take_shared<Den>();
    assert!(den.lights() == 2);
    assert!(den.has_lit(ALICE));
    assert!(den.has_lit(BOB));
    assert!(!den.has_lit(KEEPER));
    assert!(den.number_of(BOB) == 2);
    ts::return_shared(den);
    s.end();
}

#[test, expected_failure(abort_code = den::EAlreadyLit)]
fun lighting_twice_aborts() {
    let mut s = ts::begin(KEEPER);
    den::init_for_testing(s.ctx());
    light(&mut s, ALICE, 1_000);
    light(&mut s, ALICE, 2_000);
    s.end();
}
