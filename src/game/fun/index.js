// Everything that makes the Den a game rather than a diorama, built on the
// engine's scene (ctx): snowflakes and Glow Level, minigames, the parade
// and fireworks schedule, the Gift Shop and daily gift, chatty friends,
// and the guide that tells a new player what to do next.
// The engine reads fun.lock / fun.clamp / fun.camHold to hand over the
// controls or the camera, and fun.shows.slot() to place parade marchers.
import { createEconomy } from './economy.js';
import { createFireworks } from './fireworks.js';
import { createPickups } from './pickups.js';
import { createShows } from './shows.js';
import { createWheel } from './wheel.js';
import { createGames } from './games/index.js';
import { createShop } from './shop.js';
import { createChatter } from './chatter.js';
import { createGuide } from './guide.js';
import { createDistrict } from '../arenas/district.js';
import { createOnchain } from './onchain.js';
import { createPass } from './pass.js';
import { createMilestones } from './milestones.js';
import { createShare } from './share.js';
import { createBigTop } from './bigtop.js';
import { createFriends } from './friends.js';
import { createPresence } from './presence.js';
import { createLook } from './look.js';
import { createKeys } from './keys.js';
import { createQuickChat } from './quickchat.js';
import { createMap } from './map.js';
import { createWardrobe } from './wardrobe.js';
import { createLucky } from '../rides/lucky.js';
import { createWaterExpress } from './waterexpress.js';
import { createFoundation } from './foundation.js';
import { createArcade } from '../arcade/hall.js';
import { createCaves } from '../rides/caves.js';
import { createRidePass } from '../rides/pass.js';
import { createRideRuntime } from '../rides/runtime.js';
import { createUniversity } from '../university/index.js';
import { createLofimon } from '../lofimon/index.js';
import { groundRing } from './util.js';
import { fanfare } from './audio.js';

export function createFun(ctx) {
  const fun = { lock: { move: false }, clamp: null, camHold: null };
  ctx.fun = fun;
  const fireworks = createFireworks(ctx);
  const economy = createEconomy(ctx);
  ctx.onLevelUp = (lv) => {
    fanfare();
    fireworks.burst(ctx.player.pos.x, 8, ctx.player.pos.z, 0xffd25a, 140, 8);
    ctx.toast(`GLOW LEVEL ${lv}!`, 'Lofiland shines a little brighter. Keep collecting ❄ for new hats at the Gift Shop.', 3.5);
  };
  Object.assign(fun, { fireworks, economy });
  fun.shows = createShows(ctx, fireworks);
  fun.wheel = createWheel(ctx);
  fun.pickups = createPickups(ctx, economy);
  fun.games = createGames(ctx, economy, fireworks, fun);
  fun.shop = createShop(ctx, economy, fireworks, fun);
  const chatter = createChatter(ctx, fun);
  fun.guide = createGuide(ctx, fun);
  fun.district = createDistrict(ctx, fun.games);
  fun.map = createMap(ctx, fun); // M: the park map, and the map boards by the plaza and the videotron
  fun.look = createLook(ctx); // a Mystic Yeti holder's Lofi wears their yeti (set by onchain)
  // Sui is an extra, never a requirement: if the wallet kit can't start, the Den plays on
  try { fun.onchain = createOnchain(ctx, fun); } catch (e) { console.warn('Sui layer off:', e); }
  fun.wardrobe = createWardrobe(ctx, fun); // Y: pick which Mystic Yeti Lofi wears
  fun.keys = createKeys(ctx, fun); // ?: every key, for whoever forgot one
  fun.pass = createPass(ctx, fun);
  fun.milestones = createMilestones(ctx, fun);
  fun.foundation = createFoundation(ctx, fun);
  fun.share = createShare(ctx, fun);
  fun.bigTop = createBigTop(ctx, fun);
  fun.presence = createPresence(ctx, fun);
  fun.chat = createQuickChat(ctx, fun); // T: safe quick-chat lines and invite links, through presence
  fun.arcade = createArcade(ctx, fun);
  fun.friends = createFriends(ctx);
  fun.rides = createRidePass(ctx, fun);
  fun.caves = createCaves(ctx, fun, fun.rides);
  fun.rides.attach(fun.caves);
  fun.rideRuntime = createRideRuntime(ctx, fun);
  fun.university = createUniversity(ctx, fun); // the gate between the Ice Rink and the Reindeer Stable: ten departments to learn from
  fun.lofimon = createLofimon(ctx, fun); // the Frost Colosseum in the Arena District: thirty Lofimon to catch and battle
  fun.luckyRide = createLucky(ctx, fun); // today's Lucky Ride, drawn on chain by sui::random
  fun.waterExpress = createWaterExpress(ctx, fun); // the train to the wells the Foundation builds
  // what the player is in the middle of, if anything: every way into a ride, game, the train or a panel asks this
  // first and says so, rather than silently doing nothing or stacking one on another (whose closers then unlock each
  // other's movement)
  fun.busy = () => (fun.waterExpress?.riding ? 'You are on the Water Express.'
    : fun.rideRuntime?.active ? 'You are on a ride. Esc leaves it.'
    : fun.university?.active || fun.university?.entering ? 'You are at Lofi University. Esc leaves it.'
    : fun.lofimon?.active || fun.lofimon?.entering ? 'You are in the Frost Colosseum. Esc leaves it.'
    : fun.games.active ? 'Finish the game you are playing first (Esc leaves it).'
    : fun.arcade?.open ? 'You are at an arcade cabinet. Esc leaves it.'
    : fun.wardrobe?.isOpen ? 'Close the Mystic Wardrobe first.' : null);
  // $LOFI holders walk the Den in a ring of gold, Mystic Yeti holders in a
  // ring of violet (both: violet inside the gold)
  const aura = groundRing(ctx.THREE, 0.8, 0xffd25a, 0.18);
  const mysticAura = groundRing(ctx.THREE, 0.62, 0xb48aff, 0.16);
  aura.visible = mysticAura.visible = false;
  ctx.scene.add(aura, mysticAura);

  const hudEls = ['wallet', 'showChip'].map((id) => document.getElementById(id));
  fun.show = (on) => { hudEls.forEach((el) => el.classList.toggle('hidden', !on)); fun.onchain?.show(on); fun.chat.show(on); fun.keys.show(on); };
  fun.update = (t, dt) => {
    const playing = ctx.isStarted();
    fireworks.update(dt);
    fun.wheel.update(t, dt);
    fun.university.update(t);
    fun.lofimon.update(t);
    fun.shows.update(t, dt, playing);
    fun.pickups.update(t, playing && !fun.games.active);
    fun.games.update(t, dt);
    fun.shop.update();
    chatter.update(t, playing && !fun.games.active);
    fun.district.update(t, dt);
    fun.milestones.update(t);
    fun.bigTop.update(t);
    fun.presence.update(t, dt);
    fun.arcade.update(t, dt);
    fun.friends.update(t);
    fun.caves.update(t);
    aura.visible = playing && !!fun.onchain?.holder;
    mysticAura.visible = playing && !!fun.onchain?.wearing;
    if (aura.visible) {
      aura.position.set(ctx.player.pos.x, 0.06, ctx.player.pos.z);
      aura.material.opacity = 0.55 + Math.sin(t * 4) * 0.25;
      aura.scale.setScalar(1 + Math.sin(t * 2) * 0.06);
    }
    if (mysticAura.visible) {
      mysticAura.position.set(ctx.player.pos.x, 0.065, ctx.player.pos.z);
      mysticAura.material.opacity = 0.5 + Math.sin(t * 3 + 1) * 0.2;
    }
    fun.look.update(t);
    fun.wardrobe.update(t, dt);
    fun.luckyRide.update(t);
    fun.waterExpress.update(t, dt);
    fun.chat.update();
    fun.foundation.update(t, dt);
    fun.map.update(t);
    fun.guide.update(t, playing);
    ctx.guideAt(fun.guide.target);
  };
  return fun;
}
