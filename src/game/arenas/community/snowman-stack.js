// SNOWMAN STACK: the example community arena.
// A snowball swings left and right over a snow pedestal; press SPACE (or
// click) to drop it. Land it on the one below to stack it (+1, or +3 for a
// PERFECT drop that keeps its size); miss and the half-built snowman
// tumbles. Three balls make a snowman (+5): it gets a hat and slides off to
// join the crowd round the arena, and the next one starts.
import { defineArena } from '../sdk.js';

const SIZES = [0.62, 0.47, 0.34]; // body, chest, head (before any shrinking)
const SWING = 1.7; // how far the ball swings either side
const PERFECT = 0.08;
const CROWD = 8; // finished snowmen kept round the rim

export default defineArena({
  id: 'snowman-stack',
  name: 'SNOWMAN STACK',
  author: 'Lofiland team',
  description: 'Drop snowballs, line them up, build as many snowmen as you can.',
  hint: 'SPACE or click to drop · line it up · 3 balls = a snowman',
  size: 6,
  duration: 45,
  lockMove: true,
  maxScore: 1500,
  color: '#3b8fd6',
  verify: true, // scores are replayed on the server before they're signed
  reward: (score) => Math.max(1, Math.round(score / 8)),

  setup({ THREE, stage, radius, center, player, input, sfx, random }) {
    const snow = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 1, flatShading: true });
    const ballGeo = new THREE.IcosahedronGeometry(1, 1);
    const ball = (r) => { const m = new THREE.Mesh(ballGeo, snow); m.scale.setScalar(r); m.castShadow = true; return m; };

    // the pedestal and a faint guide line under the swinging ball
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0xdfe9f6, roughness: 1, flatShading: true }));
    pedestal.position.y = 0.15;
    pedestal.receiveShadow = true;
    const guide = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.6, toneMapped: false }));
    const mover = ball(SIZES[0]);
    stage.add(pedestal, guide, mover);

    // a finished snowman: hat, carrot and coal eyes on the stacked balls
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1b2336, roughness: 0.7 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf08a24, roughness: 0.8 });
    const dress = (head, r) => {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, r * 0.12, 12), hatMat);
      brim.position.y = r * 0.8;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r * 0.65, r * 0.9, 12), hatMat);
      top.position.y = r * 1.25;
      const nose = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, r * 0.7, 6).rotateX(Math.PI / 2), carrotMat);
      nose.position.set(0, 0, r * 1.2);
      head.add(brim, top, nose);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, r * 0.16, r * 0.1), hatMat);
        eye.position.set(s * r * 0.32, r * 0.28, r * 0.9);
        head.add(eye);
      }
    };

    const crowd = [];
    let stack, size, x, dir, state, fallY, vy, tumble, snowmen, camY, wait = 0;

    const top = () => (stack.length ? stack[stack.length - 1] : { x: 0, y: 0.3, r: 0, mesh: null });
    const ballY = (r) => { const t = top(); return t.mesh ? t.y + t.r * 0.82 + r * 0.82 : 0.3 + r * 0.9; };
    const nextBall = () => {
      const r = SIZES[stack.length] * size;
      mover.scale.setScalar(r);
      x = -SWING * dir;
      state = 'swing';
      mover.visible = true;
    };
    const reset = () => {
      for (const b of stack) stage.remove(b.mesh);
      stack = [];
      size = 1;
      dir = 1;
      nextBall();
    };

    return {
      begin() {
        for (const m of crowd) stage.remove(m);
        crowd.length = 0;
        stack = [];
        tumble = [];
        snowmen = 0;
        camY = 2;
        reset();
        // Lofi watches from the side of the pedestal
        player.pos.set(center[0] + 2.1, 0, center[1] + 1.6);
        player.yaw = -2.3;
      },

      tick(t, dt, api) {
        const r = SIZES[stack.length] * size;
        const hover = ballY(r) + 1.25;
        if (state === 'swing') {
          // speeds up a little with every snowman built
          x += dir * dt * (1.9 + snowmen * 0.18 + stack.length * 0.35);
          if (Math.abs(x) > SWING) { x = Math.sign(x) * SWING; dir = -dir; }
          mover.position.set(x, hover + Math.sin(t * 6) * 0.04, 0);
          if (api.playing && input.pressed()) { state = 'fall'; vy = 0; fallY = hover; sfx.pop(); }
        } else if (state === 'fall') {
          vy += 22 * dt;
          fallY -= vy * dt;
          const land = ballY(r), below = top();
          const off = Math.abs(x - below.x);
          const fits = below.mesh ? off < below.r * 0.8 : off < 1.0;
          if (fallY <= land && fits) {
            // landed: a perfect drop snaps into place and keeps its size
            const perfect = off < PERFECT;
            const bx = perfect ? below.x : x;
            const m = ball(r);
            m.position.set(bx, land, 0);
            stage.add(m);
            stack.push({ x: bx, y: land, r, mesh: m });
            const at = [center[0] + bx, land + 0.6, center[1]];
            if (perfect) { api.add(3, at); sfx.chime(stack.length); }
            else { api.add(1, at); sfx.thud(); size *= Math.max(0.55, 1 - (off / (below.r || 1)) * 0.6); }
            if (stack.length === SIZES.length) {
              // a snowman: dress it and send it to the crowd round the rim
              dress(m, r);
              api.add(5, [center[0] + bx, land + 1.2, center[1]]);
              sfx.goldChime();
              snowmen++;
              const man = new THREE.Group();
              for (const b of stack) { stage.remove(b.mesh); b.mesh.position.x -= bx; man.add(b.mesh); }
              const a = Math.PI * 0.25 + (crowd.length % CROWD) * (Math.PI * 1.5 / CROWD);
              man.userData.to = new THREE.Vector3(Math.cos(a) * (radius - 0.9), 0, Math.sin(a) * (radius - 0.9));
              man.position.set(bx, 0, 0);
              man.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); // facing the middle
              stage.add(man);
              crowd.push(man);
              if (crowd.length > CROWD) stage.remove(crowd.shift());
              stack = [];
              size = 1;
            }
            dir = random() < 0.5 ? 1 : -1;
            nextBall();
          } else if (fallY <= land - 0.4) {
            // missed: the ball and the half-built snowman tumble off
            api.drop([center[0] + x, land, center[1]]);
            sfx.buzz();
            for (const b of stack) tumble.push({ mesh: b.mesh, vx: (Math.random() - 0.5) * 3, vy: 2, spin: Math.random() * 4 });
            const lost = ball(r);
            lost.position.set(x, fallY, 0);
            stage.add(lost);
            tumble.push({ mesh: lost, vx: Math.sign(x - below.x || 1) * 2.5, vy: 0, spin: 3 });
            stack = [];
            size = 1;
            mover.visible = false;
            state = 'wait';
            wait = 0.65;
          } else mover.position.set(x, fallY, 0);
        } else if (state === 'wait') {
          // a pause after a miss before the next ball (ticks, not a timer, so replays line up)
          wait -= dt;
          if (wait <= 0) nextBall();
        }

        // tumbling balls roll away and sink into the snow
        for (const b of tumble) {
          b.vy -= 12 * dt;
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y = Math.max(b.mesh.scale.x * 0.6, b.mesh.position.y + b.vy * dt);
          b.mesh.rotation.z -= b.spin * dt;
          b.mesh.scale.multiplyScalar(1 - dt * 0.9);
        }
        tumble = tumble.filter((b) => (b.mesh.scale.x > 0.05 ? true : (stage.remove(b.mesh), false)));
        // finished snowmen slide out to their spot on the rim
        for (const m of crowd) m.position.lerp(m.userData.to, 1 - Math.exp(-dt * 3));

        guide.visible = state === 'swing';
        guide.scale.y = Math.max(0.01, hover - ballY(r));
        guide.position.set(x, ballY(r) + guide.scale.y / 2, 0);
        api.status(`snowmen ${snowmen}`);

        // the camera rises with the stack
        camY += (ballY(r) + 1.4 - camY) * (1 - Math.exp(-dt * 4));
        api.camera((cam) => {
          cam.position.set(center[0] + 1.2, camY + 2.6, center[1] + 8.2);
          cam.lookAt(center[0], camY - 0.5, center[1]);
        });
      },

      finish() {
        for (const b of tumble) stage.remove(b.mesh);
        tumble = [];
        reset();
      },
    };
  },
});
