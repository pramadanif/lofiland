// YOUR ARENA NAME: copy this file to community/<your-arena-id>.js, rename
// it, then add one line to ../registry.js. Run `pnpm dev`, walk to the
// Community Arcade (in front of the grandstand, east of the festival
// entrance) and press E at your cabinet. ARENAS.md has the full walkthrough.
//
// This template is a complete (tiny) arena: glowing orbs appear round the
// play area and Lofi runs into them before they fade.
import { defineArena } from '../sdk.js';

export default defineArena({
  id: 'your-arena-id', // kebab-case, unique; it becomes the on-chain leaderboard's slug
  name: 'YOUR ARENA',
  author: 'your-handle',
  description: 'One line that sells it on the cabinet.',
  hint: 'One line on how to play, shown during the round',
  size: 10, // the play area's radius in metres, 4 to 24: your arena gets its own pocket of snowfield
  duration: 30, // seconds; 0 = untimed, end the round by returning 'done' from tick
  lockMove: false, // false: Lofi walks around inside the play area
  maxScore: 300, // the best a fair round can do; higher scores are refused on chain
  color: '#8a5cd6',

  setup({ THREE, stage, radius, center, player, sfx }) {
    // build everything once, in the stage's local space (0, 0, 0 = the middle)
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: 0xc9a6ff, toneMapped: false }));
    stage.add(orb);
    let life = 0;

    const place = () => {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (radius - 1);
      orb.position.set(Math.cos(a) * r, 0.9, Math.sin(a) * r);
      life = 3;
    };

    return {
      begin() {
        place();
      },
      tick(t, dt, api) {
        orb.rotation.y = t * 3;
        orb.scale.setScalar(Math.max(0.2, life / 3));
        if (!api.playing) return;
        life -= dt;
        // player.pos is in world space; the stage sits at `center`
        const dx = player.pos.x - (center[0] + orb.position.x), dz = player.pos.z - (center[1] + orb.position.z);
        if (Math.hypot(dx, dz) < 0.9) {
          api.add(1, [center[0] + orb.position.x, 1.6, center[1] + orb.position.z]);
          sfx.chime();
          place();
        } else if (life <= 0) {
          api.drop([center[0] + orb.position.x, 1, center[1] + orb.position.z]);
          place();
        }
      },
      finish() {},
    };
  },
});
