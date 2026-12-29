// The park map, drawn from the same layout the world is built from (public/models/world.json, tools/layout.mjs), so
// it can't disagree with the park: the ground for the minimap and the big map (parkCanvas), the places worth finding
// (placesOf), and the numbered map with its list that the boards in the park show (drawSign).
import { CatmullRomCurve3, Vector3 } from 'three';

export const MAP = { X0: -46, Z0: -39, W: 92, H: 173 }; // the whole valley in metres, from the train's bay to the Arena District's far end
export const GROUPS = [
  { id: 'ride', name: 'CAVE RIDES', color: '#d8283a' },
  { id: 'play', name: 'GAMES', color: '#8a3fd8' },
  { id: 'see', name: 'PLACES', color: '#1f6fc4' },
];

// the ground at PX pixels per metre, north up
export function parkCanvas(world, PX) {
  const { X0, Z0, W, H } = MAP, anchors = world.anchors, U = PX / 4.2; // U: one pixel on the minimap
  const base = document.createElement('canvas');
  base.width = Math.round(W * PX);
  base.height = Math.round(H * PX);
  const g = base.getContext('2d');
  const X = (x) => (x - X0) * PX, Z = (z) => (z - Z0) * PX;
  // the hills all round, the valley floor, the ice mountain in the north
  g.fillStyle = '#cfdcea';
  g.fillRect(0, 0, base.width, base.height);
  g.fillStyle = '#f2f7fc';
  g.beginPath();
  world.valley.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
  g.fill();
  g.fillStyle = '#a8bdd3';
  g.fillRect(X(-12), 0, 24 * PX, Z(world.cliffZ));
  g.fillStyle = '#6f87a3';
  g.fillRect(X(world.cave.x - world.cave.width / 2), Z(world.cliffZ - world.cave.depth), world.cave.width * PX, world.cave.depth * PX);
  const ZONE_FILL = { rink: '#c4ecff', pen: '#ead9bd', snowball: '#ffffff', candy: '#ffd6ec' };
  for (const [k, [x0, z0, x1, z1]] of Object.entries(world.zones)) {
    g.fillStyle = ZONE_FILL[k] || '#fff';
    g.fillRect(X(x0), Z(z0), (x1 - x0) * PX, (z1 - z0) * PX);
  }
  // race track
  const { center: [rcx, rcz], half, radius, width } = world.race;
  g.strokeStyle = '#d7e3ef';
  g.lineWidth = width * PX;
  g.beginPath();
  g.moveTo(X(rcx - half), Z(rcz - radius));
  g.lineTo(X(rcx + half), Z(rcz - radius));
  g.arc(X(rcx + half), Z(rcz), radius * PX, -Math.PI / 2, Math.PI / 2);
  g.lineTo(X(rcx - half), Z(rcz + radius));
  g.arc(X(rcx - half), Z(rcz), radius * PX, Math.PI / 2, Math.PI * 1.5);
  g.stroke();
  // paths
  g.strokeStyle = g.fillStyle = '#dcc7a2';
  g.lineCap = g.lineJoin = 'round';
  for (const { pts, w } of world.paths) {
    if (pts.length === 2 && pts[0][0] === pts[1][0] && pts[0][1] === pts[1][1]) {
      g.beginPath(); g.arc(X(pts[0][0]), Z(pts[0][1]), w * PX, 0, Math.PI * 2); g.fill();
      continue;
    }
    g.lineWidth = w * 2 * PX;
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    g.stroke();
  }
  g.beginPath();
  g.arc(X(0), Z(0), world.plaza.radius * PX, 0, Math.PI * 2);
  g.fill();
  // the coaster: the same closed curve its rails follow
  const rails = new CatmullRomCurve3(world.coaster.map((p) => new Vector3(...p)), true, 'centripetal').getPoints(240);
  g.beginPath();
  rails.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))));
  for (const [w, c] of [[1.5, '#a01c2c'], [0.7, '#ff8a94']]) { g.lineWidth = w * PX; g.strokeStyle = c; g.stroke(); }
  // pines (only the ones on the valley floor)
  const PINE = { snow_pine_large: 1, snow_pine_medium: 0.8, snow_pine_small: 0.55 };
  for (const p of world.props) {
    const r = PINE[p.model];
    if (!r) continue;
    g.fillStyle = '#5f9c7c';
    g.beginPath(); g.arc(X(p.pos[0]), Z(p.pos[2]), r * p.scale * PX, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7fb898';
    g.beginPath(); g.arc(X(p.pos[0]) - 1, Z(p.pos[2]) - 1, r * p.scale * PX * 0.55, 0, Math.PI * 2); g.fill();
  }
  // cabins
  for (const { pos: [x, z], rot, half: [hw, hd] } of world.cabins) {
    g.save();
    g.translate(X(x), Z(z));
    g.rotate(-rot);
    g.fillStyle = '#9a5f36';
    g.fillRect(-hw * PX, -hd * PX, hw * 2 * PX, hd * 2 * PX);
    g.fillStyle = '#fff';
    g.fillRect(-hw * PX + 2, -hd * PX + 2, hw * 2 * PX - 4, hd * PX - 3);
    g.restore();
  }
  // landmarks: the tree, the statue, the grandstand, the coaster station
  const dot = (x, z, r, c) => { g.fillStyle = '#1b2336'; g.beginPath(); g.arc(X(x), Z(z), r + 2, 0, Math.PI * 2); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(X(x), Z(z), r, 0, Math.PI * 2); g.fill(); };
  dot(anchors.tree[0], anchors.tree[2], 6, '#2aa860');
  dot(world.santa.pos[0], world.santa.pos[1], 6, '#e0283a');
  const gs = world.grandstand;
  g.fillStyle = '#9a4ae0';
  g.fillRect(X(gs.x0), Z(gs.z - gs.tiers * gs.step[1]), (gs.x1 - gs.x0) * PX, gs.tiers * gs.step[1] * PX);
  const st = world.station;
  g.fillStyle = '#e0a050';
  g.fillRect(X(st.x0), Z(st.z), (st.x1 - st.x0) * PX, 2.4 * PX);
  // the Water Express: its track into the cliff, and the platform
  const rail = world.rail;
  if (rail) {
    g.fillStyle = '#8a6a4a';
    for (let x = rail.x0 + 0.5; x < rail.x1; x += 1.1) g.fillRect(X(x), Z(rail.z - 1), 0.45 * PX, 2 * PX);
    g.fillStyle = '#5b6884';
    for (const dz of [-0.6, 0.6]) g.fillRect(X(rail.x0), Z(rail.z + dz) - 0.1 * PX, (rail.x1 - rail.x0) * PX, 0.22 * PX);
    const p = rail.platform;
    g.fillStyle = '#b5763f';
    g.fillRect(X(p.x0), Z(p.z0), (p.x1 - p.x0) * PX, (p.z1 - p.z0) * PX);
  }
  // each cave: its tunnel, dark, running into the hill
  const boxAt = ({ pos, yaw = 0 }, x0, z0, w, h, color) => {
    g.save();
    g.translate(X(pos[0]), Z(pos[1]));
    g.rotate(-yaw);
    g.fillStyle = color;
    g.fillRect(x0 * PX, z0 * PX, w * PX, h * PX);
    g.restore();
  };
  for (const c of world.caves) {
    boxAt(c, -4, -7.5, 8, 7.8, '#8496b0');
    boxAt(c, -c.tunnel.half, -6.5, c.tunnel.half * 2, 6.8, '#2a3550');
  }
  boxAt(world.wardrobe, -4.4, -3.8, 8.8, 5.2, '#ffc53d'); boxAt(world.wardrobe, -3.4, -3.4, 6.8, 3.6, '#6a34a8'); // the Mystic Wardrobe
  const uni = world.university; // the gatehouse
  boxAt(uni, -uni.half, -5, uni.half * 2, 5.2, '#d9bd84');
  boxAt(uni, -uni.tunnel.half, -5, uni.tunnel.half * 2, 5.2, '#7a6238');
  // the well, the Glow Wheel, and the Arena District: the arcade, the claw, the Big Top's stripes and the plots
  const disc = (x, z, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Z(z), r * PX, 0, Math.PI * 2); g.fill(); };
  disc(world.well[0], world.well[1], 3, '#7fcdf5');
  g.strokeStyle = '#ff8fc8';
  g.lineWidth = 0.7 * PX;
  g.beginPath(); g.moveTo(X(world.wheel.pos[0] - 5), Z(world.wheel.pos[1])); g.lineTo(X(world.wheel.pos[0] + 5), Z(world.wheel.pos[1])); g.stroke(); // from above, a wheel is a line
  const D = world.district;
  D.plots.forEach(({ center: [x, z] }) => {
    g.fillStyle = '#dfe7f1';
    g.fillRect(X(x - D.plotHalf), Z(z - D.plotHalf), D.plotHalf * 2 * PX, D.plotHalf * 2 * PX);
    g.strokeStyle = '#8a96a8';
    g.lineWidth = 1.5 * U;
    g.strokeRect(X(x - D.plotHalf), Z(z - D.plotHalf), D.plotHalf * 2 * PX, D.plotHalf * 2 * PX);
  });
  const F = world.lofimon; // the Frost Colosseum: a ring of ice, its gate gold
  disc(F.pos[0], F.pos[1], F.r, '#5f8dcb'); disc(F.pos[0], F.pos[1], F.r - 1.6, '#dcecfb'); disc(F.pos[0], F.pos[1], F.r - 4.4, '#76b5e6');
  boxAt(F, -2, F.r - 2, 4, 2.4, '#ffc84a');
  const A = D.arcade.center;
  g.fillStyle = '#2b2f63';
  g.fillRect(X(A[0] - 6.7), Z(A[1] - 6), 13.4 * PX, 12 * PX);
  disc(D.claw.center[0], D.claw.center[1], 2.6, '#ff8fc8');
  const [bx, bz] = D.bigTop.center, R = D.bigTop.r * PX;
  for (let k = 0; k < 16; k++) {
    g.fillStyle = k % 2 ? '#ffffff' : '#d8283a';
    g.beginPath(); g.moveTo(X(bx), Z(bz)); g.arc(X(bx), Z(bz), R, (k / 16) * Math.PI * 2, ((k + 1) / 16) * Math.PI * 2); g.fill();
  }
  return base;
}

// every place on the map: pin (where its number stands), stand (where to walk to), look (what to face there), and a line about it
export function placesOf(world, rides, plots) {
  const out = (o, xl, zl) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.pos[0] + xl * c + zl * s, o.pos[1] - xl * s + zl * c]; };
  const land = (id) => world.lands.find((l) => l.id === id).center;
  const cabin = (id) => world.cabins.find((c) => c.id === id).pos;
  const G = world.games, D = world.district, W = world.well, P = world.rail.platform, zone = (id) => { const [a, b, c, d] = world.zones[id]; return [(a + c) / 2, (b + d) / 2]; };
  const list = [];
  const add = (group, name, text, pin, stand, look = pin) => list.push({ group, name, text, pin, stand, look });
  for (const c of world.caves) {
    const r = rides.find((x) => x.id === c.id);
    if (r) add('ride', r.title, `${r.tagline} Walk into the cave and press E at the portal.`, out(c, 0, -3.4), out(c, 0, 3.6), c.pos);
  }
  add('play', 'Snowball Smash', 'Hit the targets before the time runs out.', zone('snowball'), G.smash.pos);
  add('play', 'Gift Catch', 'Catch the falling presents at the Christmas Market.', G.catch.center, G.catch.pos);
  add('play', "Devil's Drop", 'The big red roller coaster.', [-13, 32], G.coaster.pos);
  add('play', 'Glow Wheel', 'The Ferris wheel: see the whole park from the top.', world.wheel.pos, G.wheel.pos);
  add('play', 'Lofi Arcade', 'Classic cabinets, each with a board on Sui.', D.arcade.center, [D.arcade.center[0], D.arcade.center[1] - 7.3]);
  add('play', 'Giant Claw', 'Win a plush of Lofi and friends.', D.claw.center, [D.claw.center[0], D.claw.center[1] - 3.6]);
  const at = ({ center: [x, z] }) => { const d = z < 90 ? 1 : -1; return [x, z + d * (D.plotHalf + 0.5)]; }; // each plot's gate faces its street
  const title = (s) => s.toLowerCase().replace(/(^|[ -])\w/g, (m) => m.toUpperCase());
  for (const p of plots) if (p.arena) add('play', title(p.arena.name), 'A community arena in the Arena District.', p.center, at(p));
  add('play', 'Lofimon', 'The Frost Colosseum: catch thirty snow creatures and win the Frost Cup.', world.lofimon.pos, out(world.lofimon, 0, world.lofimon.r + 1.6));
  add('see', 'Water Express', 'The steam train to the wells Lofi Foundation builds.', [(P.x0 + P.x1) / 2, P.z0], [P.x0 + 2.5, (P.z0 + P.z1) / 2], [P.x0 + 2.5, world.rail.z]);
  add('see', 'Lofi University', 'Ten departments behind the stone gate.', out(world.university, 0, -2.4), out(world.university, 0, 4.4), world.university.pos);
  add('see', 'Reindeer Stable', 'Two fawns and a lot of hay.', zone('pen'), [15.5, -11.4]);
  add('see', 'Candy Corner', 'The gingerbread cottage.', zone('candy'), [-16.4, -9.9]);
  add('see', 'Santa Plaza', 'The middle of the park: Santa Lofi and the big tree.', world.santa.pos, [0, 6.6]);
  add('see', 'Ice Rink', 'Skaters, music and hot cocoa.', zone('rink'), [16.4, 0]);
  add('see', 'Campfire Hill', 'Warm up by the fire.', land('campfire'), [-15.8, 16.6]);
  add('see', 'Mystic Wardrobe', 'The giant golden wardrobe: dress Lofi as a Mystic Yeti (Y works anywhere).', out(world.wardrobe, 0, -1.8), out(world.wardrobe, 0, 4), world.wardrobe.pos);
  add('see', 'Gift Shop', 'Hats for snowflakes.', cabin('gift'), [cabin('gift')[0] + 3.3, cabin('gift')[1] + 1.1]);
  add('see', 'Sleigh Race', 'Pick a racer and cheer from the stand.', world.race.center, [3.4, 40.2]);
  add('see', 'Well of Light', 'Light it for clean water.', W, [W[0], W[1] - 6.4]);
  add('see', 'Foundation videotron', 'Every gift to Lofi Foundation, live. Give from the tablet below it.', [W[0] + 11.5, W[1] + 6.5], [W[0] + 7.6, W[1] + 4.3]);
  add('see', 'Lofi Big Top', "All of Lofi's world in one tent.", D.bigTop.center, [D.bigTop.center[0], D.bigTop.center[1] - D.bigTop.r - 3]);
  const free = plots.find((p) => !p.arena);
  if (free) add('see', 'Open plots', 'Build an arena of your own here.', free.center, at(free));
  // numbered group by group, each from north to south
  return GROUPS.flatMap((gr) => list.filter((p) => p.group === gr.id).sort((a, b) => a.pin[1] - b.pin[1]).map((p) => ({ ...p, color: gr.color }))).map((p, i) => ({ ...p, n: i + 1 }));
}

export function drawPin(g, x, y, r, p, on) {
  g.fillStyle = on ? '#ffd25a' : '#ffffff';
  g.beginPath(); g.arc(x, y, r * (on ? 1.5 : 1.18), 0, Math.PI * 2); g.fill();
  g.fillStyle = p.color;
  g.beginPath(); g.arc(x, y, r * (on ? 1.22 : 1), 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff';
  g.font = `900 ${r * (on ? 1.45 : 1.2)}px Nunito, system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(p.n, x, y + r * 0.06);
}

// a board's face: the map on the left with YOU ARE HERE, the list on the right
export function drawSign(world, places, here) {
  const w = 1536, h = 1152, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1f5fc0'; g.fillRect(0, 0, w, 112);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = '400 74px "Lilita One", sans-serif'; g.fillText('LOFILAND MAP', 34, 60);
  g.textAlign = 'right'; g.font = '800 40px Nunito, sans-serif'; g.fillText('north is up', w - 34, 60);
  const PX = 5.8, ox = 22, oy = 132, mw = MAP.W * PX, mh = MAP.H * PX;
  g.drawImage(parkCanvas(world, PX), ox, oy, mw, mh);
  g.strokeStyle = '#1b2336'; g.lineWidth = 6; g.strokeRect(ox, oy, mw, mh);
  const X = (x) => ox + (x - MAP.X0) * PX, Z = (z) => oy + (z - MAP.Z0) * PX;
  for (const p of places) drawPin(g, X(p.pin[0]), Z(p.pin[1]), 17, p);
  const hx = X(here[0]), hz = Z(here[1]);
  g.fillStyle = '#ffd25a'; g.strokeStyle = '#1b2336'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(hx, hz); g.lineTo(hx - 15, hz - 28); g.lineTo(hx + 15, hz - 28); g.closePath(); g.stroke(); g.fill();
  g.font = '900 25px Nunito, sans-serif';
  const tw = g.measureText('YOU ARE HERE').width + 22, tx = Math.max(ox + 6, Math.min(ox + mw - tw - 6, hx - tw / 2));
  g.strokeRect(tx, hz - 62, tw, 36); g.fillRect(tx, hz - 62, tw, 36);
  g.fillStyle = '#1b2336'; g.textAlign = 'center'; g.fillText('YOU ARE HERE', tx + tw / 2, hz - 43);
  // the list, in two columns
  const x0 = ox + mw + 34, colW = (w - x0 - 16) / 2;
  let x = x0, y = 164;
  for (const gr of GROUPS) {
    if (gr.id === 'see') { x = x0 + colW; y = 164; }
    g.fillStyle = gr.color; g.textAlign = 'left'; g.font = '400 42px "Lilita One", sans-serif'; g.fillText(gr.name, x, y);
    y += 54;
    for (const p of places.filter((q) => q.group === gr.id)) {
      drawPin(g, x + 21, y, 20, p);
      g.fillStyle = '#1b2336'; g.textAlign = 'left';
      let size = 33;
      do g.font = `800 ${size--}px Nunito, sans-serif`; while (g.measureText(p.name).width > colW - 60);
      g.fillText(p.name, x + 52, y + 2);
      y += 49;
    }
    y += 26;
  }
  return c;
}
