// The Tide clan: things that swim under the ice. They float where they stand.
import { Mon, ell, sup, cap, spike, tube, sheet, gem, any, both, fur, flat, fade, aurora, ice, hex, mix } from './kit.mjs';
const ICE = ice(0x6fd0ff, 0xf0fdff), WHITE = flat(0xffffff), NOSE = flat(0x1c2540), BEL = fur([0xa9d4f0, 0xdcf1fb, 0xffffff]);

export default {
  // a baby narwhal with a horn longer than its manners
  narwee() {
    const m = new Mon(0.95), F = fur([0x1d5f9e, 0x2f86c8, 0x55aee6, 0x9ad8f8]), S = flat(0x1d5f9e), twist = (p) => (Math.floor((p[1] - p[0] * 1.5 + p[2] * 0.4) / 2.4) % 2 ? hex(0xfff3c8) : hex(0xffcf5c));
    m.part('body', [0, 20, 0]).add(ell([0, 22, 0], [18, 16, 20]), F).add(ell([0, 26, -16], [10, 9, 12], [0.4, 0, 0]), F, { k: 8 }).add(ell([0, 17, 4], [14.6, 12.6, 18.4]), BEL)
      .paint(any(...[[8, 36, -4, 2.4], [-6, 37, -8, 2], [3, 36, -13, 1.6], [-12, 33, -2, 1.7], [13, 31, -9, 1.9], [-10, 33, -14, 1.4]].map(([x, y, z, r]) => ell([x, y, z], r))), S)
      .paint(ell([12, 19, 15], [3.2, 1.8, 4]), flat(0xff9fc4), { mx: true }).paint(any(cap([-3, 18.4, 20], [0, 17.2, 24], 0.8), cap([3, 18.4, 20], [0, 17.2, 24], 0.8)), NOSE)
      .add(tube([[0, 33, 13], [0, 44, 23], [0, 57, 33], [0, 68, 41]], [3.4, 0.5]), twist, { lit: 1 }).eyes([10.4, 24, 14.6], 3.6, 0x5ff0ff, { out: 2.6 });
    m.pair('fin', [14, 16, 6], (q) => q.add(ell([22, 11, 4], [9, 2.4, 5.6], [0, 0, 0.6]), F));
    m.part('tail', [0, 29, -26]).add(tube([[0, 29, -24], [0, 35, -33], [0, 43, -38]], [6.4, 3.6]), F).add(any(ell([9, 47, -41], [9, 2.4, 6], [0.5, 0.4, -0.3]), ell([-9, 47, -41], [9, 2.4, 6], [0.5, -0.4, 0.3])), F, { k: 3 });
    return m;
  },
  // a seal pup that balances a snowball, badly
  sealoo() {
    const m = new Mon(0.95), F = fur([0x6c8fc0, 0x9dbfe6, 0xd0e4f8, 0xffffff]), D = fur([0x35588f, 0x4f7ab8, 0x6f9bd6]);
    m.part('body', [0, 8, -4]).add(ell([0, 12, -8], [14, 11.6, 20]), F).add(tube([[0, 14, 0], [0, 24, 6], [0, 30, 8]], [13, 10]), F, { k: 6 }).paint(any(...[[9, 21, -8, 2.6], [-7, 23, -12, 2.2], [3, 23, -17, 2.4], [-11, 17, -16, 2], [11, 15, -20, 1.8]].map(([x, y, z, r]) => ell([x, y, z], r))), D)
      .add(any(tube([[-11, 27, 7], [0, 23, 18], [11, 27, 7]], 3), tube([[11, 27, 7], [0, 29, -4], [-11, 27, 7]], 3)), flat(0x21c3b5)).add(gem([0, 23, 18], [0, 14, 20], 3), ICE, { lit: 1 });
    m.part('head', [0, 30, 8]).add(ell([0, 39, 10], [14.6, 13, 13]), F).add(any(ell([3.6, 34, 21], [4.8, 4, 3.8])), fur([0xd0e4f8, 0xffffff]), { mx: true, k: 2 }).add(ell([0, 37, 24.4], [2.6, 1.9, 1.7]), NOSE)
      .paint(any(...[[2.6, 35, 25], [5, 34.4, 25], [3.8, 33, 25]].map((c) => ell(c, [0.7, 0.7, 2]))), D, { mx: true }).paint(ell([11, 34, 16], [3, 1.8, 5]), flat(0xffa9c4), { mx: true })
      .add(ell([0, 56, 12], 6.6), fur([0xa4cdf8, 0xd9edff, 0xffffff])).add(any(gem([0, 60, 12], [0, 68, 12], 2), gem([2, 60, 12], [7, 66, 12], 1.6), gem([-2, 60, 12], [-7, 66, 12], 1.6)), ICE, { lit: 1 }).eyes([7.4, 40, 20], 4, 0x46d8ff, { out: 2 });
    m.pair('fin', [12, 9, 6], (q) => q.add(ell([20, 4.4, 9], [9.4, 2.4, 6], [0, -0.5, -0.36]), D));
    m.part('tail', [0, 8, -25]).add(any(ell([8, 9, -34], [5, 2.2, 10], [0.4, 0.6, 0]), ell([-8, 9, -34], [5, 2.2, 10], [0.4, -0.6, 0]), ell([0, 9, -26], [6, 5, 6])), D);
    return m;
  },
  // the axolotl that never grew up, its gills turned to coral of ice
  axolune() {
    const m = new Mon(0.9), F = fur([0x2aa5b8, 0x4fd0d6, 0x8debe6, 0xd2fff6]), B = fur([0xbfeff0, 0xe6fffb, 0xffffff]), P = flat(0xff8fc0), G = fade(0xff5fa8, 0xffd9f0, [12, 32, 8], [32, 42, 2], 5);
    m.part('body', [0, 8, 0]).add(ell([0, 14, -2], [11, 11, 15]), F).add(ell([0, 11, 3], [8.6, 8.6, 12.4]), B, { k: 1 }).add(any(...[0, 1, 2, 3].map((i) => sheet([0, 23, 2 - i * 5], [0, 22, -5 - i * 5], [0, 30 - i * 1.4, -5 - i * 5], 0.9))), P);
    m.part('head', [0, 20, 8]).add(ell([0, 29, 10], [17.4, 12.6, 12.4]), F).add(ell([0, 25.6, 13], [15, 8.6, 10.6]), B, { k: 1 }).paint(any(cap([-8, 24.6, 22], [0, 23, 25], 0.8), cap([8, 24.6, 22], [0, 23, 25], 0.8)), NOSE)
      .paint(ell([11.6, 25, 19], [3, 1.9, 6]), P, { mx: true })
      .add(any(...[[34, 40, -1], [35, 29, -3], [31, 19, -2]].map((t, i) => tube([[14, 32 - i * 4, 6], [24, 36 - i * 7, 3], t], [2.6, 1.2]))), G, { mx: true, lit: 1 })
      .add(any(...[[34, 40, -1], [35, 29, -3], [31, 19, -2]].flatMap((t, i) => [0.45, 0.68, 0.9].flatMap((u) => { const c = [14 + (t[0] - 14) * u, 32 - i * 4 + (t[1] - 32 + i * 4) * u, 6 + (t[2] - 6) * u]; return [spike(c, [c[0] + 1, c[1] + 5, c[2] - 3], 1.3), spike(c, [c[0] + 2.4, c[1] - 3.6, c[2] - 3], 1.3)]; }))), G, { mx: true, lit: 1 })
      .add(any(gem([0, 40, 9], [0, 49, 8], 2.4), gem([4, 40, 8], [7, 46, 7], 1.8), gem([-4, 40, 8], [-7, 46, 7], 1.8)), ICE, { lit: 1 }).eyes([10, 31, 19.4], 3.3, 0xff7ac0, { out: 2.4 });
    for (const [n, z] of [['legF', 7], ['legB', -9]]) m.pair(n, [8, 9, z], (q) => q.add(cap([9, 8, z], [14, 3, z + 3], 3.4, 2.6), F).add(any(...[-2.6, 0, 2.6].map((d) => cap([14, 2.6, z + 3], [17 - Math.abs(d) * 0.3, 1.6, z + 5 + d], 1.6, 1))), F));
    m.part('tail', [0, 14, -15]).add(tube([[0, 14, -14], [0, 14, -26], [0, 20, -38]], [8, 1.6]), F).add(any(sheet([0, 18, -14], [0, 34, -36], [0, 20, -40], 1), sheet([0, 14, -20], [0, 7, -32], [0, 20, -40], 1), sheet([0, 18, -14], [0, 32, -27], [0, 34, -36], 1)), fade(0x8debe6, 0xff9fd0, [0, 14, -18], [0, 32, -36], 5));
    return m;
  },
  // a hermit crab that moved into an iceberg
  crabberg() {
    const m = new Mon(1.05), F = fur([0xb8323e, 0xe2504e, 0xff7f66, 0xffb08c]), L = fur([0xffb08c, 0xffd6b8, 0xfff0dc]), B = (p, n) => { const c = ice(0x58b8f4, 0xc4eeff)(p); return n[1] > 0.55 || p[1] > 50 ? [255, 255, 255] : mix(c, hex(0x2f7fd0), Math.max(0, Math.min(0.75, (26 - p[1]) / 16))); };
    m.part('body', [0, 10, 0]).add(ell([0, 14, 4], [16, 8.6, 12]), F).add(ell([0, 10.6, 5], [13, 6, 11]), L)
      .add(any(gem([0, 12, -8], [0, 66, -12], 17), gem([-9, 12, -5], [-17, 46, -8], 11), gem([10, 12, -6], [21, 40, -10], 10.6), gem([3, 12, -16], [8, 42, -26], 10), gem([-5, 12, -15], [-14, 34, -24], 9)), B)
      .add(any(cap([6, 20, 13], [7.4, 29, 15], 1.7), cap([-6, 20, 13], [-7.4, 29, 15], 1.7)), F).paint(any(cap([-3, 13, 16], [0, 12, 17], 0.8), cap([3, 13, 16], [0, 12, 17], 0.8)), NOSE).eyes([7.6, 31, 16], 4, 0xffd25a, { out: 3.4, ry: 4.4 });
    m.pair('arm', [14, 13, 10], (q) => q.add(cap([13, 13, 9], [23, 12, 16], 3, 3.6), F).add(ell([26, 17, 21], [7, 9, 5.4], [0.2, 0, -0.2]), F, { k: 2 }).add(any(tube([[23, 22, 22], [21, 31, 24], [26, 36, 25]], [4, 0.8]), tube([[30, 21, 22], [34, 28, 24], [30, 34, 25]], [3.4, 0.8])), L, { k: 1 }));
    for (const [n, z] of [['legF', 6], ['legB', -3]]) m.pair(n, [13, 12, z], (q) => q.add(any(cap([13, 12, z], [24, 15, z - 2], 2.4, 2), cap([24, 15, z - 2], [30, 1.4, z - 3], 2, 0.9), cap([12, 11, z - 5], [22, 13, z - 8], 2.2, 1.9), cap([22, 13, z - 8], [27, 1.4, z - 10], 1.9, 0.9)), F));
    return m;
  },
  // a jellyfish with the northern lights inside
  jellumi() {
    const m = new Mon(1), A = aurora([0x5a4be8, 0x4fa4ff, 0x6ff0ff, 0xf4ffff], [0, 34, 0], [0, 66, 0]), T = aurora([0x9ff6ff, 0x6fa8ff, 0xb07aff, 0xff8fe0], [0, 34, 0], [0, 2, 0]);
    m.part('body', [0, 44, 0]).add({ ...ell([0, 42, 0], [24, 24, 24]), d: (p) => { const o = ell([0, 42, 0], [24, 24, 24]).d(p); return Math.max(o, 38 + Math.cos(Math.atan2(p[2], p[0]) * 10) * 1.8 - p[1]); } }, A)
      .add(tube([...Array(13)].map((_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * 23, 39.5, Math.sin(a) * 23]; }), 2), flat(0xf4ffff), { lit: 1 })
      .paint(any(...[...Array(8)].map((_, i) => { const a = (i / 8) * Math.PI * 2 + 0.39; return ell([Math.cos(a) * 17, 57, Math.sin(a) * 17], 3.4); })), flat(0xc9f6ff), { lit: 1 })
      .add(any(gem([0, 64, 0], [0, 77, 0], 3), gem([4, 63, 0], [10, 72, 0], 2.2), gem([-4, 63, 0], [-10, 72, 0], 2.2)), ICE, { lit: 1 }).paint(ell([15, 44, 17], [3, 1.8, 5]), flat(0xff9fd8), { mx: true }).paint(any(cap([-2.4, 44, 24], [0, 42.8, 24], 0.8), cap([2.4, 44, 24], [0, 42.8, 24], 0.8)), NOSE).eyes([9, 48.6, 20.6], 4, 0x9ff6ff, { out: 2.6 });
    m.pair('fin', [9, 38, 5], (q) => q.add(any(tube([[8, 38, 8], [12, 27, 10], [8, 17, 8], [13, 6, 11]], [3.6, 1]), tube([[17, 38, 0], [21, 28, 2], [17, 19, -2], [22, 10, 1]], [2.6, 0.8])), T, { lit: 1 }));
    m.part('tail', [0, 38, -5]).add(any(tube([[-7, 38, -10], [-11, 26, -12], [-6, 15, -10], [-10, 4, -14]], [3.6, 1]), tube([[7, 38, -10], [4, 25, -12], [10, 14, -11], [6, 5, -15]], [3.6, 1]), tube([[0, 38, 2], [2, 24, 0], [-2, 12, 2], [1, 3, 0]], [4.4, 1.2])), T, { lit: 1 });
    return m;
  },
  // the serpent under the pack ice
  leviafrost() {
    const m = new Mon(1.3), F = fur([0x0f3f7a, 0x1c62a8, 0x2f8fd4, 0x74c8f4]), B = fur([0x9fe0f0, 0xd0f6fb, 0xffffff]), W = fade(0x24c8d8, 0xd8fffb, [6, 50, 8], [30, 72, -6], 6), band = (p, n) => (Math.floor((p[1] + p[2] * 0.3) / 3) % 2 ? B(p, n) : hex(0xc2ecf6));
    const path = [[-18, 5, -34], [2, 7, -44], [24, 7, -34], [30, 8, -12], [14, 9, 4], [-10, 10, 2], [-16, 14, -14], [-4, 22, -20], [4, 34, -12], [2, 46, 0], [0, 56, 6]];
    m.part('body', [0, 6, -10]).add(tube(path, (t) => 3 + Math.sin(Math.min(1, t * 1.25) * 1.9) * 7.4), F)
      .add(any(tube([[1, 24, -12], [6, 34, -5], [3, 45, 6], [0, 54, 11]], [4.6, 5])), band)
      .add(any(...[[16, 14, -44], [30, 15, -28], [30, 17, -8], [-20, 21, -16], [-6, 32, -26], [2, 44, -20], [1, 54, -9]].map((p, i) => gem([p[0] * 0.95, p[1] - 5, p[2] * 0.96], [p[0] * 1.05, p[1] + 7, p[2] * 1.05 - 3], 2.8))), ICE, { lit: 1 });
    m.part('head', [0, 56, 6]).add(ell([0, 63, 10], [11, 9, 12]), F).add(sup([0, 60.4, 23], [7, 4.8, 9]), F, { k: 4 }).add(sup([0, 55.6, 20], [5.8, 2, 10], [-0.12, 0, 0]), B, { k: 1 })
      .add(any(...[21, 25, 29].map((z) => spike([5.6, 57.6, z], [5.6, 53.6, z + 0.4], 1.1))), WHITE, { mx: true }).paint(ell([3, 64, 31], [1.1, 0.9, 1.6]), NOSE, { mx: true })
      .add(any(sheet([8, 66, 8], [28, 78, -4], [27, 62, -6], 0.9), sheet([8, 62, 8], [27, 62, -6], [21, 49, -5], 0.9)), W, { mx: true }).add(any(cap([8, 66, 8], [29, 79, -4], 1.3, 0.7), cap([8, 63, 8], [28, 62, -6], 1.3, 0.7), cap([8, 60, 8], [22, 48, -5], 1.3, 0.7)), F, { mx: true })
      .add(any(gem([0, 70, 12], [0, 88, 3], 3.4), gem([5, 70, 9], [10, 83, 0], 2.6), gem([-5, 70, 9], [-10, 83, 0], 2.6)), ICE, { lit: 1 }).add(any(tube([[6, 58, 27], [12, 54, 32], [15, 46, 32], [20, 42, 35]], [1.4, 0.4])), flat(0x9ff6ff), { mx: true, lit: 1 })
      .eyes([8, 65.4, 18], 3, 0xffd25a, { tilt: 0.35, lid: F, out: 2.4, ry: 3 });
    m.part('tail', [-18, 5, -34]).add(any(sheet([-17, 5, -34], [-36, 20, -40], [-33, 5, -26], 1), sheet([-17, 5, -34], [-33, 5, -26], [-30, 3, -44], 1), sheet([-17, 5, -34], [-36, 20, -40], [-30, 3, -44], 1)), fade(0x24c8d8, 0xd8fffb, [-17, 5, -34], [-36, 14, -38], 5));
    return m;
  },
};
