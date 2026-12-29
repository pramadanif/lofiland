// The guide: one clear thing to do at a time, so a new player always knows
// what to do and where to go. The current step shows at the top of the
// screen with the distance to it; a gold arrow bobs over the place in the
// world under a soft beam of light, an arrow on the screen edge points the way when it's out of view,
// and the minimap marks it. Lofi says a line when each step starts.
// Steps 1-6 teach the Den (well, snowflakes, a minigame, the shop, a ride,
// the Giant Claw in the Arena District);
// after that it keeps pointing at the nearest Glow Drop still out there.
import { goldChime } from './audio.js';

export function createGuide(ctx, fun) {
  const { THREE, scene, world, player, camera } = ctx;
  const st = fun.economy.st;
  const $ = (id) => document.getElementById(id);
  const bar = $('guide'), edge = $('guideArrow');
  const gift = world.cabins.find((c) => c.id === 'gift');
  const flakesAtStart = () => (st.guideFlakes ??= fun.pickups.collected);

  const STEPS = [
    { title: 'Light the Well of Light', where: () => world.well, done: () => ctx.progress().well,
      say: 'The Well of Light is the big glowing monument up the boulevard, in front of the Big Top. Follow the arrow, walk up to it and press E to light it! 💧' },
    { title: 'Collect 10 snowflakes ❄', where: () => [0, 9], done: () => fun.pickups.collected - flakesAtStart() >= 10,
      count: () => `${Math.min(10, fun.pickups.collected - flakesAtStart())}/10`,
      say: 'See the snowflakes along the paths? Run through them to collect ❄. Golden ones are worth 5!' },
    { title: 'Play Gift Catch at the Christmas Market', where: () => world.games.catch.pos, done: () => st.played.length > 0,
      say: 'Now a game! Follow the arrow to the Christmas Market and press E in the gold ring.' },
    { title: 'Buy a hat at the Gift Shop', where: () => [gift.pos[0] + 3.1, gift.pos[1] + 1.1], done: () => st.hats.length > 0,
      say: "You've got snowflakes now. Spend them at the Gift Shop on Main Street: hats! 🎅" },
    { title: 'Ride the Devil\'s Drop or the Glow Wheel', where: () => world.games.coaster.pos, done: () => st.played.includes('coaster') || st.played.includes('wheel'),
      say: 'Looking good! Now take a ride. The coaster is past the gate, the Glow Wheel by the stage.' },
    { title: 'Win a plush at the Giant Claw', where: () => [world.district.claw.center[0], world.district.claw.center[1] - 2.4], done: () => st.played.includes('giant-claw'),
      say: "Last one! Round the stage is the Arena District, where friends build new games. The Giant Claw's in the middle: 15 ❄ a go! 🧸" },
  ];
  const FREE = { title: 'Find the Glow Drops ✦', say: "That's Lofiland! Now find all 12 Glow Drops. I'll point you to the nearest one. The parade comes round every few minutes too 🎉" };

  // the marker over the target: a bobbing gold arrow and a ring on the ground
  const marker = new THREE.Group();
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false }));
  ring.position.y = 0.05;
  // a tall soft beam so the target shows from across the park
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 14, 10, 1, true).translate(0, 7, 0), new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.22, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
  marker.add(arrow, ring, beam);
  marker.visible = false;
  scene.add(marker);

  let step = st.guide ?? 0, said = -1;
  const v = new THREE.Vector3();
  const nearestDrop = () => {
    let best = null, bd = Infinity;
    for (const [i, d] of world.drops.entries()) {
      if (ctx.progress().drops.includes(i)) continue;
      const dist = Math.hypot(d[0] - player.pos.x, d[2] - player.pos.z);
      if (dist < bd) { bd = dist; best = [d[0], d[2]]; }
    }
    return best;
  };

  let visit = null; // a place picked on the park map: { name, stand }; it comes before the steps until Lofi gets there
  const guide = {
    target: null,
    visit(place) { visit = place; },
    get visiting() { return visit; },
    update(t, active) {
      const busy = !active || fun.games.active || fun.shop.open || fun.pass?.open || fun.arcade?.open || fun.rides?.open || fun.map?.open || fun.rideRuntime?.active || fun.university?.active || fun.lofimon?.active;
      // advance through any steps already done
      while (step < STEPS.length && STEPS[step].done()) {
        step++;
        st.guide = step;
        fun.economy.save();
        if (active) goldChime();
      }
      if (visit && Math.hypot(visit.stand[0] - player.pos.x, visit.stand[1] - player.pos.z) < 3) {
        ctx.toast(visit.name.toUpperCase(), `You're here! ${visit.text}`, 4.5);
        goldChime();
        visit = null;
      }
      const cur = visit ? { title: visit.name, where: () => visit.stand } : STEPS[step] || { ...FREE, where: nearestDrop };
      if (active && !visit && said !== step) {
        said = step;
        setTimeout(() => ctx.toast('LOFI', cur.say, 6), step === 0 ? 1200 : 900);
      }
      const where = cur.where();
      guide.target = busy ? null : where;
      bar.classList.toggle('hidden', busy || !where);
      marker.visible = !busy && !!where;
      edge.classList.add('hidden');
      if (busy || !where) return;

      const [tx, tz] = where, dist = Math.hypot(tx - player.pos.x, tz - player.pos.z);
      bar.querySelector('.step').textContent = visit ? 'MAP' : step < STEPS.length ? `STEP ${step + 1}/${STEPS.length}` : 'FREE PLAY';
      bar.querySelector('.title').textContent = cur.title;
      bar.querySelector('.count').textContent = cur.count?.() ?? '';
      bar.querySelector('.dist').textContent = dist > 3 ? `${Math.round(dist)} m` : 'here!';
      marker.position.set(tx, 0, tz);
      const big = Math.min(3, Math.max(1, dist / 10));
      arrow.scale.setScalar(big);
      arrow.position.y = 3.1 + big * 0.4 + Math.sin(t * 3) * 0.25 * big;
      arrow.rotation.y = t * 1.5;
      beam.visible = dist > 6;
      beam.material.opacity = 0.11 + Math.sin(t * 2) * 0.04;
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
      ring.visible = dist > 2;

      // off screen (or behind): an arrow on the screen edge pointing the way
      v.set(tx, 1.5, tz).project(camera);
      const behind = v.z > 1;
      const onScreen = !behind && Math.abs(v.x) < 0.9 && Math.abs(v.y) < 0.85;
      if (!onScreen && dist > 3) {
        let x = behind ? -v.x : v.x, y = behind ? -v.y : v.y;
        const k = 0.86 / Math.max(Math.abs(x), Math.abs(y), 1e-3);
        x *= k; y *= k;
        edge.classList.remove('hidden');
        edge.style.left = `${(x * 0.5 + 0.5) * innerWidth}px`;
        edge.style.top = `${(-y * 0.5 + 0.5) * innerHeight}px`;
        edge.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(-y, x)}rad)`;
      }
    },
  };
  return guide;
}
