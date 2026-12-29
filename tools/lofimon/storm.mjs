// The Storm clan: indigo and gold, never quite touching the ground.
import { Mon, ell, sup, cap, spike, tube, sheet, gem, any, fur, flat, fade, ice, hex, mix } from './kit.mjs';
const ICE = ice(0x6fd0ff, 0xf0fdff), GOLD = ice(0xffc83a, 0xfff3b0), WHITE = flat(0xffffff), NOSE = flat(0x1c1c38), SNOW = fur([0xa9b8f0, 0xd6defc, 0xffffff]);
const bolt = (x, y, z, s = 1) => any(sheet([x, y, z], [x + 7 * s, y + 1 * s, z], [x + 1 * s, y - 9 * s, z], 1.1), sheet([x + 1 * s, y - 6 * s, z], [x + 7.6 * s, y - 6.4 * s, z], [x - 1 * s, y - 18 * s, z], 1.1));

export default {
  // a gryphon that nests in thunderheads
  galegryph() {
    const m = new Mon(1.15), F = fur([0x3a3a8c, 0x5a5fc0, 0x8a92e4, 0xc4ccfa]), D = fur([0x24245c, 0x3a3a8c, 0x5a5fc0]), G = flat(0xffbf3c), W = (p, n) => { const t = Math.max(0, Math.min(1, (p[0] - 14) / 44)); return mix(hex(0x3a3a8c), hex(0xf2f6ff), Math.round(t * 6) / 6); };
    m.part('body', [0, 26, 0]).add(ell([0, 27, -8], [10, 10, 16]), F).add(ell([0, 31, 7], [12, 14, 11]), SNOW, { k: 5 })
      .add(any(...[...Array(15)].map((_, i) => { const a = (i / 14 - 0.5) * 3.6; return spike([Math.sin(a) * 8, 31, 9 + Math.cos(a) * 7], [Math.sin(a) * 13, 20 - (i % 3) * 2, 8 + Math.cos(a) * 11], 3); })), SNOW);
    m.part('head', [0, 42, 10]).add(tube([[0, 38, 9], [0, 46, 12], [0, 53, 14]], [9, 8]), SNOW).add(ell([0, 55, 15], [10, 9, 10]), SNOW, { k: 3 }).add(tube([[0, 55, 23], [0, 55, 30], [0, 50, 34], [0, 46, 33]], [4.8, 0.9]), G).add(cap([0, 50, 23], [0, 48, 28], 3, 1.6), flat(0xe89a24))
      .add(any(...[0, 1, 2, 3, 4].map((i) => spike([0, 62 - i * 3, 13 - i * 2.4], [0, 74 - i * 6, 1 - i * 3.6], 3))), F).add(any(spike([7, 61, 12], [13, 72, 5], 3)), F, { mx: true }).paint(ell([8, 58, 19], [3.4, 4, 7]), D, { mx: true }).eyes([6.6, 56.6, 22.2], 2.9, 0xffc83a, { tilt: 0.35, lid: D, out: 2, ry: 2.9 });
    m.pair('wing', [10, 38, 2], (q) => { const s = [9, 38, 2], e = [28, 58, -3]; q.add(cap(s, e, 4.4, 3.4), F).add(any(...[...Array(9)].map((_, i) => { const u = i / 8, a = 0.72 - u * 2.0, L = 40 - u * 15, b = [28 - u * 17, 58 - u * 19, -4]; return any(cap(b, [b[0] + Math.cos(a) * L, b[1] + Math.sin(a) * L, -10 - u * 5], 3.2, 2.2)); })), W, { k: 0.5 }).add(any(...[...Array(6)].map((_, i) => { const u = i / 5, b = [27 - u * 15, 57 - u * 17, -2]; return cap(b, [b[0] + 13 - u * 3, b[1] - 3 - u * 9, -3], 3.4, 2.4); })), F, { k: 1 }).add(gem([28, 58, -2], [32, 68, -4], 2.6), GOLD, { lit: 1 }); });
    m.pair('legF', [6, 22, 11], (q) => q.add(cap([6.6, 22, 11], [7, 8, 12], 4, 2.4), G).add(any(...[-0.6, 0, 0.6].map((a) => cap([7, 3, 12], [7 + Math.sin(a) * 6, 1.4, 12 + Math.cos(a) * 6.4], 2.2, 1.3)), cap([7, 8, 12], [7, 3, 12], 2.4, 2.4)), G));
    m.pair('legB', [7, 24, -17], (q) => q.add(ell([7.6, 22, -17], [5.6, 9, 8]), F).add(cap([8, 15, -19], [8, 3.6, -19], 4, 3.4), F, { k: 2 }).add(ell([8, 2.8, -16], [4.4, 2.8, 5.6]), F, { k: 2 }));
    m.part('tail', [0, 28, -23]).add(tube([[0, 28, -22], [0, 26, -33], [0, 34, -42], [0, 44, -43]], [2.6, 1.8]), F).add(any(gem([0, 42, -43], [0, 58, -40], 4), gem([0, 43, -43], [6, 52, -45], 2.6), gem([0, 43, -43], [-6, 52, -45], 2.6)), GOLD, { lit: 1 });
    return m;
  },
  // the ram whose wool is a storm cloud
  thundram() {
    const m = new Mon(1.05), F = fur([0x3c3a5e, 0x55537e, 0x7876a4]), W = fur([0x7f86c4, 0xaab4e8, 0xd8dffa, 0xffffff]), H = (p) => (Math.floor(Math.atan2(p[1] - 40, p[2] - 15) * 5) % 2 ? hex(0xffd25a) : hex(0xffb02e)), puff = [...Array(34)].map((_, i) => { const y = 1 - (2 * (i + 0.5)) / 34, r = Math.sqrt(1 - y * y), a = i * 2.4; return ell([Math.cos(a) * r * 13, 27 + y * 11, -4 + Math.sin(a) * r * 17], 5.4 + (i % 3)); });
    m.part('body', [0, 20, 0]).add(ell([0, 27, -4], [14, 12, 18]), W).add(any(...puff), W, { k: 1.5 }).paint(any(...[-1, 1].map((s) => { const b = bolt(0, 38, 0, 1.25); return { d: (p) => Math.max(b.d([p[2] + 6, p[1], 0]) - 0.8, 12 - s * p[0]), lo: [-30, 0, -30], hi: [30, 60, 30] }; })), flat(0xffd23c), { lit: 1 });
    m.part('head', [0, 34, 13]).add(ell([0, 37, 18], [9, 10, 9.4]), F).add(cap([0, 33, 24], [0, 30.6, 29], 5.6, 4.4), F, { k: 3 }).add(any(ell([0, 46, 15], [8, 5, 6]), ell([5, 45, 17], 4), ell([-5, 45, 17], 4)), W, { k: 1 }).paint(any(ell([2, 32.4, 33], [1, 0.8, 2])), NOSE, { mx: true })
      .add(tube([[8, 44, 15], [18, 51, 9], [24, 42, 2], [23, 31, 7], [21, 29, 17], [25, 36, 21]], [6, 1.4]), H, { mx: true, lit: 0 }).add(spike([9, 38, 15], [15, 33, 17], 2.6), F, { mx: true }).eyes([5.8, 39, 25], 2.7, 0xffd23c, { tilt: 0.25, lid: F });
    for (const [n, z] of [['legF', 8], ['legB', -14]]) m.pair(n, [8, 18, z], (q) => q.add(cap([8, 18, z], [8.4, 5, z], 4.2, 3.2), F).add(cap([8.4, 3.6, z + 0.4], [8.4, 1.6, z + 1], 3.8, 4), flat(0xffb02e)));
    m.part('tail', [0, 30, -21]).add(any(ell([0, 30, -23], 5), ell([0, 33, -27], 4.4), ell([0, 28, -28], 4)), W, { k: 1 });
    return m;
  },
  // a jackalope: antlers of ice, ears like lightning rods
  joltalope() {
    const m = new Mon(0.9), F = fur([0x5a4fa8, 0x7f74d0, 0xada4ee, 0xddd8ff]), B = SNOW, Y = flat(0xffd23c);
    m.part('body', [0, 10, -4]).add(ell([0, 14, -5], [11, 11, 13]), F).add(tube([[0, 15, 0], [0, 24, 5], [0, 28, 6]], [9.4, 8]), F, { k: 5 }).add(ell([0, 21, 9], [7, 9, 6]), B, { k: 2 }).add(any(...[0, 1, 2, 3, 4].map((i) => { const a = (i / 4 - 0.5) * 2.6; return spike([Math.sin(a) * 6, 27, 8 + Math.cos(a) * 3], [Math.sin(a) * 9, 18, 9 + Math.cos(a) * 7], 3); })), B);
    m.part('head', [0, 28, 6]).add(ell([0, 36, 9], [11.4, 10.4, 11]), F).add(any(ell([3, 32, 18], [4, 3.4, 3.6])), B, { mx: true, k: 2 }).add(ell([0, 34.4, 20.6], [1.9, 1.4, 1.4]), flat(0xff7aa8)).paint(ell([9, 32, 16], [2.8, 1.8, 4]), flat(0xff9fc4), { mx: true })
      .add(tube([[5, 43, 6], [9, 56, 1], [14, 68, -7], [18, 74, -16]], (t) => 2.4 + Math.sin(t * 2.7) * 3.2), F, { mx: true }).paint(tube([[6, 46, 9], [10, 57, 5], [15, 68, -3]], [1.6, 2]), flat(0xffb8d8), { mx: true }).paint(ell([18, 74, -15], [6, 6, 7]), Y, { mx: true, lit: 1 })
      .add(any(tube([[3, 45, 13], [6, 53, 17], [12, 58, 19], [14, 65, 17]], [2, 0.6]), tube([[6, 53, 17], [6, 59, 22], [4, 63, 25]], [1.6, 0.5]), tube([[11, 57, 19], [17, 60, 23]], [1.4, 0.5])), ICE, { mx: true, lit: 1 }).eyes([6.4, 38, 17.4], 3.2, 0xffd23c);
    m.pair('legB', [8, 11, -8], (q) => q.add(ell([9, 10, -7], [5, 8, 9]), F).add(cap([10, 3, -10], [10, 2.4, 5], 3, 3), F, { k: 2 }).paint(ell([10, 2, 6], [4, 3, 4]), B));
    m.pair('legF', [5, 18, 7], (q) => q.add(cap([5, 17, 7], [5.4, 3, 10], 3, 2.4), F).paint(ell([5.4, 2, 11], [4, 3, 4]), B));
    m.part('tail', [0, 17, -17]).add(any(ell([0, 18, -19], [6, 6, 5]), spike([0, 20, -20], [0, 29, -25], 3.4)), B, { k: 1 }).add(any(spike([3, 20, -20], [6, 26, -25], 2), spike([-3, 20, -20], [-6, 26, -25], 2)), Y, { lit: 1 });
    return m;
  },
  // the long dragon of the high clouds
  zephyrong() {
    const m = new Mon(1.3), F = fur([0x3c2f9c, 0x5b4fd0, 0x8b86f0, 0xc8c8ff]), B = fur([0xffe39a, 0xfff2c8, 0xffffff]), MN = fade(0x4fd8ff, 0xffffff, [0, 60, 6], [0, 62, -20], 5);
    const path = [[0, 58, 10], [0, 52, -4], [14, 40, -12], [22, 26, -4], [10, 15, 8], [-10, 13, 6], [-22, 20, -8], [-20, 32, -22], [-6, 38, -32], [10, 34, -40], [22, 40, -46]], sp = tube(path, (t) => 7.6 - t * 5.4), up = (t, h, r) => { const c = sp.pos(t), n = sp.pos(Math.min(1, t + 0.02)); return spike([c[0], c[1] + 4 - t * 2, c[2]], [c[0] + (n[0] - c[0]) * 3, c[1] + h, c[2] + (n[2] - c[2]) * 3], r); };
    const cloud = (x, y, z, s = 1) => any(ell([x, y, z], [8 * s, 5 * s, 6.4 * s]), ell([x + 7 * s, y - 1, z + 2], [5.6 * s, 4 * s, 5 * s]), ell([x - 7 * s, y - 1, z - 1], [5.6 * s, 3.8 * s, 5 * s]), ell([x + 1, y + 3 * s, z - 2], [5 * s, 4.4 * s, 4.6 * s]));
    m.part('body', [0, 26, -8]).add(sp, F).paint({ ...sp, d: (p) => { const c = sp.d([p[0], p[1] + 5, p[2]]); return c + 1.6; } }, B).add(any(...[...Array(17)].map((_, i) => up(0.06 + i * 0.053, 13 - i * 0.4, 3 - i * 0.1))), MN, { lit: 1 })
      .add(cloud(4, 6, 8, 1.15), SNOW).add(cloud(-20, 8, -12), SNOW).add(cloud(22, 26, -46, 0.7), SNOW);
    m.part('head', [0, 58, 10]).add(ell([0, 63, 16], [10.4, 9.4, 11]), F).add(sup([0, 60.6, 28], [6.6, 4.6, 8]), F, { k: 4 }).add(sup([0, 56.4, 26], [5.4, 2, 8]), B, { k: 1 }).add(any(ell([3.4, 64, 34], [2.4, 2.2, 2.4])), F, { mx: true, k: 2 }).paint(ell([3.6, 64, 36], [1.1, 1, 1.4]), NOSE, { mx: true }).add(any(...[28, 32].map((z) => spike([5.4, 57.4, z], [5.4, 54, z], 1.1))), WHITE, { mx: true })
      .add(any(tube([[4, 71, 13], [7, 79, 6], [13, 86, 4], [14, 94, -2]], [2.4, 0.6]), tube([[9, 82, 5], [6, 90, 3]], [1.7, 0.5])), GOLD, { mx: true, lit: 1 })
      .add(any(tube([[5, 60, 34], [13, 64, 38], [20, 58, 40], [27, 62, 36]], [1.4, 0.5])), flat(0xffe39a), { mx: true, lit: 1 })
      .add(any(...[...Array(7)].map((_, i) => { const a = 0.5 + i * 0.32; return spike([Math.sin(a) * 7.4, 62 + Math.cos(a) * 7, 9], [Math.sin(a) * 19, 60 + Math.cos(a) * 18, -7 - (i % 2) * 5], 3.4); })), MN, { mx: true, lit: 1 }).add(any(spike([0, 54, 26], [0, 45, 30], 2.8)), MN, { lit: 1 }).eyes([7, 65.6, 23.4], 3, 0xffc83a, { tilt: 0.3, lid: F, out: 2.4, ry: 3 });
    m.pair('arm', [8, 40, -9], (q) => q.add(any(cap([8, 42, -8], [20, 34, 4], 3, 2.2)), F).add(any(...[-0.7, 0, 0.7].map((a) => spike([20, 34, 4], [22 + Math.sin(a) * 5, 28, 7 + Math.cos(a) * 3], 1.6))), GOLD));
    m.parts.get('armL').ops.push({ s: ell([23, 26, 9], 5), col: (p) => mix(hex(0x9ff6ff), [255, 255, 255], Math.max(0, Math.min(1, (p[1] - 23) / 7))), k: 0, lit: 1 });
    m.part('tail', [22, 40, -46]).add(any(spike([21, 40, -45], [36, 52, -52], 4), spike([21, 40, -45], [40, 42, -50], 3.6), spike([21, 40, -45], [28, 56, -46], 3.4)), MN, { lit: 1 });
    return m;
  },
  // a bat in a snowstorm of its own making
  batlizz() {
    const m = new Mon(0.95), F = fur([0x2c2458, 0x463a88, 0x6a5cb8, 0x9a90e0]), W = (p) => { const v = Math.max(0, Math.min(1, (p[0] - 12) / 42)); return mix(hex(0x6a3cc8), hex(0x7ff0ff), Math.round(v * 6) / 6); };
    m.part('body', [0, 30, 0]).add(ell([0, 31, 0], [12, 13, 10.4]), F).add(any(...[...Array(9)].map((_, i) => { const a = (i / 8 - 0.5) * 2.8; return spike([Math.sin(a) * 7, 36, Math.cos(a) * 6], [Math.sin(a) * 11, 26 - (i % 2) * 2, Math.cos(a) * 12], 3.4); })), SNOW).add(any(cap([5, 20, 1], [6, 13, 3], 2.6, 1.8), spike([6, 13, 3], [4, 9, 6], 1.3), spike([6, 13, 3], [8, 9, 6], 1.3)), F, { mx: true });
    m.part('head', [0, 41, 1]).add(ell([0, 47, 3], [12.4, 10.6, 10.6]), F).add(ell([0, 43.4, 11], [5, 3.8, 3.6]), fur([0x9a90e0, 0xc8c0fa, 0xeeeaff]), { k: 2 }).add(ell([0, 45.6, 14.4], [2, 1.4, 1.2]), flat(0xff8fb8)).add(any(spike([2, 41.4, 14], [2, 37.4, 14.6], 1.2)), WHITE, { mx: true })
      .add(any(sheet([3, 54, 2], [13, 51, 0], [15, 74, -3], 1.8)), F, { mx: true }).paint(sheet([5.4, 56, 4], [11, 54, 3], [13.6, 69, 0], 1.5), flat(0xb88cf0), { mx: true }).add(gem([0, 56, 6], [0, 65, 5], 2.6), ICE, { lit: 1 }).eyes([6.4, 48, 11.4], 3.5, 0x7ff0ff, { ry: 4 });
    m.pair('wing', [10, 36, -2], (q) => { const s = [9, 37, -2], e = [24, 56, -5], t = [[58, 60, -12], [56, 38, -14], [40, 22, -12], [22, 18, -8]]; for (let i = 0; i < 3; i++) { const mid = [0, 1, 2].map((j) => ((t[i][j] + t[i + 1][j]) / 2) * 0.82 + e[j] * 0.18); q.add(any(sheet(e, t[i], mid, 0.9), sheet(e, mid, t[i + 1], 0.9)), W); } q.add(any(sheet(e, t[3], s, 0.9), sheet(s, t[3], [9, 24, -2], 0.9)), W).add(any(cap(s, e, 2.8, 2.2), ...t.map((v) => cap(e, v, 1.7, 0.6))), F).add(any(gem([24, 56, -5], [24, 66, -4], 2), ...t.slice(0, 3).map((v) => gem(v, [v[0] * 1.09, v[1] - 5, v[2]], 1.8))), ICE, { lit: 1 }); });
    return m;
  },
  // a snow leopard with thundercloud rosettes and a live wire for a tail
  voltundra() {
    const m = new Mon(1.05), F = fur([0x8a8fc8, 0xb8bfec, 0xe0e5fc, 0xffffff]), spots = (p, n) => { const u = Math.floor((p[2] + p[1] * 0.5) / 6), v = (Math.floor((p[1] + 80) / 5.4)), c = [((p[2] + p[1] * 0.5) / 6 - u - 0.5) * 6, ((p[1] + 80) / 5.4 - v - 0.5) * 5.4], r = Math.hypot(...c); return n[1] > -0.4 && r < 2.6 && (u + v) % 2 === 0 ? (r > 1.2 ? hex(0x34307a) : hex(0x7a7cd0)) : F(p, n); }, Y = flat(0xffd23c);
    m.part('body', [0, 22, 0]).add(ell([0, 25, 8], [10, 11, 11]), spots).add(ell([0, 25, -10], [9.4, 10, 13]), spots, { k: 8 }).add(ell([0, 22, 13], [7.4, 9, 8]), SNOW, { k: 3 }).add(any(...[...Array(13)].map((_, i) => { const a = (i / 12 - 0.5) * 4.4; return spike([Math.sin(a) * 7, 29 + Math.cos(a) * 6, 12], [Math.sin(a) * 14, 30 + Math.cos(a) * 14, 4], 3.4); })), SNOW, { k: 1 });
    m.part('head', [0, 33, 14]).add(ell([0, 39, 18], [11, 9.6, 9.6]), F).add(any(ell([3, 35, 26], [4.2, 3.4, 3.8])), SNOW, { mx: true, k: 2 }).add(ell([0, 37, 28.6], [2.2, 1.6, 1.5]), flat(0xff8fb0)).paint(any(cap([5, 46, 24], [8, 43, 24], 1.1), cap([2, 48, 23], [2, 45, 26], 1), cap([10, 38, 22], [13, 37, 19], 1.1)), flat(0x34307a), { mx: true })
      .add(any(ell([8, 48, 15], [4.4, 5, 2.6])), F, { mx: true, k: 1 }).paint(ell([8, 48, 17.6], [2.4, 3, 2]), flat(0x5a58b0), { mx: true }).paint(any(sheet([-2.6, 47, 26], [2.6, 47, 26], [0, 41, 27], 1.4)), Y, { lit: 1 }).eyes([5.4, 40, 25.6], 2.7, 0xffd23c, { tilt: 0.3, lid: flat(0x34307a), ry: 2.8 }).add(any(spike([2.4, 33, 28], [2.4, 29.6, 28.6], 1.1)), WHITE, { mx: true });
    for (const [n, x, z] of [['legF', 6.4, 12], ['legB', 6.4, -16]]) m.pair(n, [x, 21, z], (q) => q.add(cap([x, 21, z], [x + 0.6, 10, z - (n === 'legB' ? 2 : 0)], n === 'legB' ? 6 : 5, 3.6), spots).add(cap([x + 0.6, 10, z - (n === 'legB' ? 2 : 0)], [x + 0.6, 3, z], 3.6, 3.4), F, { k: 2 }).add(ell([x + 0.6, 2.6, z + 3], [4.6, 2.8, 5]), F, { k: 2 }).add(any(...[-2, 0.6, 3.2].map((d) => spike([x + d, 1.8, z + 7], [x + d, 0.8, z + 9.4], 1))), Y, { lit: 1 }));
    m.part('tail', [0, 28, -22]).add(tube([[0, 28, -20], [0, 28, -31], [0, 36, -39], [0, 47, -37], [0, 54, -43]], [3.6, 4.6]), spots).add(any(gem([0, 52, -42], [0, 69, -44], 3.6), gem([0, 53, -42], [8, 62, -45], 2.6), gem([0, 53, -42], [-8, 62, -45], 2.6)), GOLD, { lit: 1 });
    return m;
  },
};
