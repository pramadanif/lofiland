#[test_only]
module lofiglow::gallery_tests;

use lofiglow::arena::ArenaBadge;
use lofiglow::den::GlowLantern;
use lofiglow::donate::PatronLantern;
use lofiglow::gallery;
use lofiglow::plush::Plush;
use sui::display_registry::{Display, DisplayCap, DisplayRegistry};
use sui::package::Publisher;
use sui::test_scenario as ts;

const KEEPER: address = @0xC0FFEE;

fun create(s: &mut ts::Scenario) {
    s.next_tx(KEEPER);
    let mut registry = s.take_shared<DisplayRegistry>();
    let mut publisher = s.take_from_sender<Publisher>();
    gallery::create_displays(
        &mut registry,
        &mut publisher,
        b"https://example.com/lantern.png".to_string(),
        b"https://example.com/badge.png".to_string(),
        b"https://example.com/patron.png".to_string(),
        s.ctx(),
    );
    s.return_to_sender(publisher);
    ts::return_shared(registry);
}

#[test]
fun displays_are_created_for_every_object_type() {
    let mut s = ts::begin(KEEPER);
    s.create_system_objects();
    gallery::init_for_testing(s.ctx());
    create(&mut s);

    s.next_tx(KEEPER);
    let lantern = s.take_shared<Display<GlowLantern>>();
    let badge = s.take_shared<Display<ArenaBadge>>();
    let patron = s.take_shared<Display<PatronLantern>>();
    let plush = s.take_shared<Display<Plush>>();

    assert!(lantern.fields().length() == 4);
    assert!(badge.fields().length() == 4);
    assert!(patron.fields().length() == 4);
    assert!(plush.fields().length() == 4);
    assert!(
        *lantern.fields().get(&b"image_url".to_string())
            == b"https://example.com/lantern.png".to_string(),
    );
    assert!(*plush.fields().get(&b"name".to_string()) == b"{name}".to_string());

    ts::return_shared(lantern);
    ts::return_shared(badge);
    ts::return_shared(patron);
    ts::return_shared(plush);

    // The keeper holds the caps to edit them later.
    assert!(s.has_most_recent_for_sender<DisplayCap<GlowLantern>>());
    assert!(s.has_most_recent_for_sender<DisplayCap<Plush>>());
    s.end();
}

#[test, expected_failure]
fun displays_can_only_be_created_once() {
    let mut s = ts::begin(KEEPER);
    s.create_system_objects();
    gallery::init_for_testing(s.ctx());
    create(&mut s);
    create(&mut s);
    s.end();
}
