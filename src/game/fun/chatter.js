// Lofi's friends talk to you: walk past one and a speech bubble pops up with
// a name and a line, mostly tips that point at something to do next (the
// parade, a minigame, golden flakes, the well). One bubble at a time; the
// same friend won't repeat themselves for a while.
const NAMES = ['Minty', 'Rosie', 'Honey', 'Lilac', 'Pip', 'Juniper', 'Frost', 'Clover', 'Mochi', 'Tofu', 'Biscuit', 'Nimbus', 'Sprout', 'Pebble'];

export function createChatter(ctx, fun) {
  const { THREE, camera, player } = ctx;
  const el = document.getElementById('chat'), who = el.querySelector('.who'), body = el.querySelector('.body');
  const lines = [
    () => (fun.shows.running ? 'The parade is on! Quick, to the Flurry Loop!' : `The Flurry Parade comes round soon. ${document.getElementById('showChip').textContent.split('in ')[1] || ''} to go!`),
    () => 'Gift Catch at the Christmas Market is my favourite. Golden stars are worth 5!',
    () => 'Snowball Smash is over at the Snowball Yard. Click the targets, fast!',
    () => 'Have you ridden the Devil\'s Drop? Hop on at the coaster station, if you dare!',
    () => 'Golden snowflakes are worth five. They hide in the corners of Lofiland.',
    () => 'Light the Well of Light! Lofi Foundation has built 12 real wells.',
    () => 'The Gift Shop on Main Street sells hats. I’m saving up for the crown…',
    () => `Nice ${fun.economy.st.hat ? 'hat' : 'fur'}, Lofi! ${fun.economy.st.hat ? 'Where did you get it?' : 'You should get a hat at the Gift Shop.'}`,
    () => 'Open the daily gift outside the Gift Shop. More every day in a row!',
    () => 'The penguins love the ice rink. Watch them belly-slide!',
    () => 'I heard the fireworks go up right after the parade ✦',
  ];
  const v = new THREE.Vector3();
  let speaker = null, until = 0, line = 0, scan = 0;
  const said = new Map();

  return {
    update(t, active) {
      if (!active || fun.lock.move) { el.classList.add('hidden'); speaker = null; return; }
      if (t > scan) {
        scan = t + 0.3;
        if (!speaker || t > until) {
          speaker = null;
          let best = 2.6;
          for (const n of ctx.crowd) {
            const d = Math.hypot((n.wx ?? 1e9) - player.pos.x, (n.wz ?? 1e9) - player.pos.z);
            if (d < best && t - (said.get(n) ?? -99) > 40) { best = d; speaker = n; }
          }
          if (speaker) {
            said.set(speaker, t);
            until = t + 4.2;
            who.textContent = NAMES[(ctx.crowd.indexOf(speaker) * 7) % NAMES.length].toUpperCase();
            body.textContent = lines[line++ % lines.length]();
          }
        }
      }
      if (!speaker) { el.classList.add('hidden'); return; }
      v.set(speaker.wx, 1.9 * speaker.scale + 0.5, speaker.wz).project(camera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      el.classList.toggle('hidden', !visible);
      el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
      el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    },
  };
}
