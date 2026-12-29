#[test_only]
module lofiglow::lofimon_tests;

use lofiglow::lofimon::{Self, Lofidex};
use sui::clock;
use sui::test_scenario as ts;

const ANNA: address = @0xA11CE;

// a first save: Erminip (0) at level 3 and Narwee (6) at level 2
fun start(): ts::Scenario {
    let mut s = ts::begin(ANNA);
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(1_000);
    lofimon::open(vector[0, 6], vector[3, 2], vector[10, 0], vector[1, 1], 0x47, vector[6, 0], vector[10, 1, 0], 2, 0, 1, 1, &clk, s.ctx());
    clk.destroy_for_testing();
    s.next_tx(ANNA);
    s
}

fun save(s: &mut ts::Scenario, kinds: vector<u8>, levels: vector<u8>, xps: vector<u16>, caught: vector<u32>, seen: u32, team: vector<u8>, cup: u32, duels: u32, won: u32) {
    let mut dex = s.take_from_sender<Lofidex>();
    let mut clk = clock::create_for_testing(s.ctx());
    clk.set_for_testing(2_000);
    lofimon::save(&mut dex, kinds, levels, xps, caught, seen, team, vector[10, 0, 2], cup, 0, duels, won, &clk, s.ctx());
    clk.destroy_for_testing();
    s.return_to_sender(dex);
    s.next_tx(ANNA);
}

#[test]
fun the_first_save_makes_a_lofidex_that_is_yours() {
    let s = start();
    let dex = s.take_from_sender<Lofidex>();
    assert!(dex.found() == 2 && dex.saves() == 1 && dex.saved_ms() == 1_000);
    assert!(dex.level_of(0) == 3 && dex.level_of(6) == 2 && dex.level_of(5) == 0);
    assert!(dex.has_kind(6) && !dex.has_kind(29) && dex.team() == vector[6, 0]);
    s.return_to_sender(dex);
    s.end();
}

#[test]
fun a_later_save_adds_and_grows() {
    let mut s = start();
    // Erminip went up a level (its xp starts again), Peaglow (29) moved in, a golden globe was thrown
    s.save(vector[0, 6, 29], vector[4, 2, 5], vector[0, 0, 7], vector[1, 2, 1], 0x20000047, vector[29], 8, 3, 1);
    let dex = s.take_from_sender<Lofidex>();
    assert!(dex.found() == 3 && dex.saves() == 2 && dex.saved_ms() == 2_000 && dex.level_of(0) == 4);
    s.return_to_sender(dex);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EForgets)]
fun a_save_cannot_lose_a_lofimon() {
    let mut s = start();
    s.save(vector[0], vector[5], vector[0], vector[1], 0x47, vector[0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EForgets)]
fun a_save_cannot_lower_a_level() {
    let mut s = start();
    s.save(vector[0, 6], vector[2, 2], vector[99, 0], vector[1, 1], 0x47, vector[0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EForgets)]
fun a_save_cannot_forget_who_you_met() {
    let mut s = start();
    s.save(vector[0, 6], vector[3, 2], vector[10, 0], vector[1, 1], 0x41, vector[0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EForgets)]
fun a_save_cannot_undo_the_cup() {
    let mut s = start();
    s.save(vector[0, 6], vector[3, 2], vector[10, 0], vector[1, 1], 0x47, vector[0], 1, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EBadKind)]
fun there_is_no_thirty_first_lofimon() {
    let mut s = start();
    s.save(vector[0, 6, 30], vector[3, 2, 1], vector[10, 0, 0], vector[1, 1, 1], 0x40000047, vector[0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EBadKind)]
fun a_kind_is_listed_once() {
    let mut s = start();
    s.save(vector[0, 6, 6], vector[3, 2, 2], vector[10, 0, 0], vector[1, 1, 1], 0x47, vector[0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EBadKind)]
fun what_you_have_you_have_met() {
    let mut s = start();
    s.save(vector[0, 6, 9], vector[3, 2, 2], vector[10, 0, 0], vector[1, 1, 1], 0x47, vector[0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EBadLevel)]
fun twelve_is_the_top_level() {
    let mut s = start();
    s.save(vector[0, 6], vector[13, 2], vector[0, 0], vector[1, 1], 0x47, vector[0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EBadTeam)]
fun the_team_is_made_of_your_own() {
    let mut s = start();
    s.save(vector[0, 6], vector[3, 2], vector[10, 0], vector[1, 1], 0x47, vector[1], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EBadTeam)]
fun nobody_is_in_the_team_twice() {
    let mut s = start();
    s.save(vector[0, 6], vector[3, 2], vector[10, 0], vector[1, 1], 0x47, vector[0, 0], 2, 1, 1);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EBadTally)]
fun you_cannot_win_more_duels_than_you_played() {
    let mut s = start();
    s.save(vector[0, 6], vector[3, 2], vector[10, 0], vector[1, 1], 0x47, vector[0], 2, 1, 2);
    s.end();
}

#[test, expected_failure(abort_code = lofimon::EUneven)]
fun the_lists_go_together() {
    let mut s = start();
    s.save(vector[0, 6], vector[3], vector[10, 0], vector[1, 1], 0x47, vector[0], 2, 1, 1);
    s.end();
}

use fun save as ts::Scenario.save;
