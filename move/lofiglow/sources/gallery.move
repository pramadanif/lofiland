/// How Lofiglow's objects look in a wallet.
///
/// Sui wallets and explorers read a `Display<T>` to turn raw fields into a
/// name, a picture and a description. This module sets one up for each of
/// the three soulbound keepsakes (GlowLantern, ArenaBadge, PatronLantern) and
/// for the claw-machine Plush. The pictures are small pixel-art PNGs.
///
/// Sui now uses Display V2: each `Display<T>` is a shared object derived from
/// the system `DisplayRegistry` (0xd), and editing it takes a `DisplayCap<T>`.
/// `init` can't reach the registry, so it only claims the package Publisher;
/// the deployer then calls `create_displays` once, right after publishing.
module lofiglow::gallery;

use lofiglow::arena::ArenaBadge;
use lofiglow::den::GlowLantern;
use lofiglow::donate::PatronLantern;
use lofiglow::plush::Plush;
use std::string::String;
use sui::display_registry::{Self, DisplayRegistry};
use sui::package::{Self, Publisher};

/// One-time witness, needed to claim the package's Publisher.
public struct GALLERY has drop {}

const PROJECT_URL: vector<u8> = b"https://github.com/pramadanif/lofiglow";

fun init(otw: GALLERY, ctx: &mut TxContext) {
    transfer::public_transfer(package::claim(otw, ctx), ctx.sender());
}

/// Create the four Displays. Only the Publisher holder can call this, and
/// only once per type (the registry refuses a second Display for a type).
/// The DisplayCaps go to the caller, who can change any field later with
/// `display_registry::set`.
///
/// Images are passed in rather than baked into the package so they can point
/// wherever the art is hosted (Walrus) at setup time.
entry fun create_displays(
    registry: &mut DisplayRegistry,
    publisher: &mut Publisher,
    lantern_image: String,
    badge_image: String,
    patron_image: String,
    ctx: &mut TxContext,
) {
    // `{field}` is filled in from the object's own fields by the wallet.
    make<GlowLantern>(
        registry,
        publisher,
        b"Glow Lantern #{number}".to_string(),
        b"Light number {number} in the Well of Light at Lofi's den. One per visitor, kept for good.".to_string(),
        lantern_image,
        ctx,
    );
    make<ArenaBadge>(
        registry,
        publisher,
        b"{arena_name} Badge".to_string(),
        b"Earned by posting a first score of {first_score} in the {arena_name} arena at Lofiglow.".to_string(),
        badge_image,
        ctx,
    );
    make<PatronLantern>(
        registry,
        publisher,
        b"Patron Lantern".to_string(),
        b"A thank-you for giving to the Lofi Foundation through Lofiglow's Well of Light. The gift went straight to the Foundation.".to_string(),
        patron_image,
        ctx,
    );
    // Each plush carries its own picture, so its Display just points at it.
    make<Plush>(
        registry,
        publisher,
        b"{name}".to_string(),
        b"A {rarity} plush, won at the Giant Claw in Lofi's Winter Den.".to_string(),
        b"{image_url}".to_string(),
        ctx,
    );
}

// The caps belong with the deployer; nothing else in the setup needs them.
#[allow(lint(self_transfer))]
fun make<T>(
    registry: &mut DisplayRegistry,
    publisher: &mut Publisher,
    name: String,
    description: String,
    image_url: String,
    ctx: &mut TxContext,
) {
    let (mut display, cap) = display_registry::new_with_publisher<T>(registry, publisher, ctx);
    display.set(&cap, b"name".to_string(), name);
    display.set(&cap, b"description".to_string(), description);
    display.set(&cap, b"image_url".to_string(), image_url);
    display.set(&cap, b"project_url".to_string(), PROJECT_URL.to_string());
    display.share();
    transfer::public_transfer(cap, ctx.sender());
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) { init(GALLERY {}, ctx) }
