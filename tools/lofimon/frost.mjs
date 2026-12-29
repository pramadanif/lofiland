// The Frost clan: white and pale blue, ice worn like armour.
import { Mon, ell, sup, cap, spike, tube, sheet, gem, any, fur, flat, fade, ice } from './kit.mjs';
const SNOW = [0x6a9fe0, 0xa4cdf8, 0xd9edff, 0xffffff], PALE = [0x5f8fd0, 0x8fbdec, 0xc2e0fa, 0xeef8ff], ICE = ice(0x6fd0ff, 0xf0fdff), NOSE = flat(0x26304e), PINK = flat(0xffa9c4);

export default {
  // an ermine: long as a scarf, standing up to see, a snowflake for a tail tip
  erminip() {
    const m = new Mon(0.8), F = fur(SNOW), D = fur([0x3b5ea8, 0x5580cc, 0x7aa6e6, 0xa6caf6]);
    m.part('body', [0, 8, -4])
      .add(ell([0, 9, -5], [10, 9, 11]), F).add(tube([[0, 10, -3], [0, 20, 0], [0, 30, 1]], [9, 7.5]), F, { k: 6 })
      .add(tube([[-7, 29, 1], [0, 27, 5], [7, 29, 1]], 4), F, { k: 3 })
      .add(any(...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 6 - 0.5) * 3.4; return spike([Math.sin(a) * 6, 29, 1 + Math.cos(a) * 5], [Math.sin(a) * 11, 23 - (i % 2) * 2, 2 + Math.cos(a) * 9], 3); })), D)
      .add(gem([0, 27.5, 7], [0, 20, 9], 2.6), ICE, { lit: 1 });
    m.part('head', [0, 32, 1])
      .add(ell([0, 39, 2], [12, 10, 11]), F).add(ell([0, 36, 11], [6, 4.6, 5]), fur([0xb4d6f4, 0xdceefc, 0xffffff]), { k: 4 })
      .add(ell([9, 47.5, -1], [5, 5.6, 2.6]), F, { mx: true, k: 1 }).paint(ell([9, 47.5, 1.8], [3, 3.4, 2.4]), PINK, { mx: true })
      .add(ell([0, 38, 16], [2, 1.5, 1.5]), NOSE).paint(ell([9.5, 35, 9.5], [2.6, 1.7, 4]), PINK, { mx: true })
      .paint(ell([0, 49, 2], [4, 6, 9]), D).eyes([6, 40.5, 11], 3, 0x4fc3ff);
    m.pair('leg', [6, 5, 1], (q) => q.add(cap([6.5, 6, 0], [7.5, 2.4, 4], 4, 3), F).add(ell([7.5, 1.8, 6], [3.4, 2, 3.6]), F, { k: 2 }));
    m.pair('arm', [6, 25, 3], (q) => q.add(cap([6.5, 24, 3], [5, 17, 9], 3, 2.6), F).paint(ell([5, 15.6, 10], 3), D));
    m.part('tail', [0, 7, -14]).add(tube([[0, 7, -13], [0, 8, -24], [0, 18, -31], [0, 30, -29]], (t) => 3.4 + Math.sin(t * 3) * 2.2), F)
      .add(any(...[0, 1, 2].map((i) => { const a = i * Math.PI / 3; return any(gem([0, 35, -29], [Math.sin(a) * 11, 35 + Math.cos(a) * 11, -29], 2.2), gem([0, 35, -29], [-Math.sin(a) * 11, 35 - Math.cos(a) * 11, -29], 2.2)); })), ICE, { lit: 1 });
    return m;
  },
  // the winter wolf: a mane of icicles blown back by its own howl
  howlrime() {
    const m = new Mon(1), F = fur([0x24407c, 0x3a62ac, 0x5f8ed6, 0x9cc4f4]), L = fur([0xa4cdf8, 0xd9edff, 0xffffff]), D = fur([0x162a58, 0x24407c, 0x3a62ac]);
    m.part('body', [0, 24, 0])
      .add(ell([0, 26, 7], [11, 12, 12]), F).add(ell([0, 26, -10], [8.5, 9, 13]), F, { k: 8 }).add(ell([0, 22, 13], [8, 10, 8]), L, { k: 4 })
      .add(any(...[...Array(26)].map((_, i) => { const a = (i / 25 - 0.5) * 4.6, k = i % 3; return spike([Math.sin(a) * 9, 30 + Math.cos(a) * 9, 9 - k * 4], [Math.sin(a) * (15 + k * 1.5), 32 + Math.cos(a) * (15 + k * 2), -2 - k * 6], 3.2); })), L, { k: 1 })
      .add(any(...[0, 1, 2, 3].map((i) => gem([0, 34 - i * 0.6, -2 - i * 5.5], [0, 47 - i * 2.6, -9 - i * 6.4], 2.8 - i * 0.25))), ICE, { lit: 1 });
    m.part('head', [0, 36, 13])
      .add(ell([0, 41, 16], [10, 9, 9.5]), F).add(cap([0, 38, 22], [0, 36.5, 31], 5, 3.6), L, { k: 4 }).add(cap([0, 34.6, 21], [0, 33.6, 28], 3, 2.2), L, { k: 1 })
      .add(any(spike([9, 38, 14], [16, 34, 9], 4), spike([9, 41, 12], [17, 41, 6], 4)), L, { mx: true, k: 2 })
      .add(any(sheet([3, 47, 15], [10, 46, 12], [9, 60, 9], 1.7)), F, { mx: true, k: 1 }).paint(ell([7.6, 51, 14], [2.2, 5.6, 2.4]), D, { mx: true })
      .add(ell([0, 39.5, 34], [2.4, 1.8, 1.6]), NOSE).paint(ell([0, 49, 18], [3, 6, 9]), D)
      .add(any(spike([2.6, 35, 29.4], [2.6, 31.4, 30], 1.1)), flat(0xffffff), { mx: true })
      .eyes([5.4, 42.6, 23.4], 2.6, 0x5ff0ff, { ry: 2.5, tilt: 0.35, lid: D });
    for (const [n, x, z] of [['legF', 6.6, 11], ['legB', 6.2, -15]]) m.pair(n, [x, 22, z], (q) => q.add(cap([x, 21, z], [x + 0.4, 11, z - (n === 'legB' ? 3 : 0)], n === 'legB' ? 6 : 5, 3.4), F).add(cap([x + 0.4, 11, z - (n === 'legB' ? 3 : 0)], [x + 0.4, 3, z], 3.4, 3), F, { k: 2 }).add(ell([x + 0.4, 2.4, z + 2.4], [4, 2.6, 5]), L, { k: 2 }).add(any(...[-1.8, 0.4, 2.6].map((d) => spike([x + d, 1.8, z + 6], [x + d, 0.8, z + 9], 1.1))), ICE, { lit: 1 }));
    m.part('tail', [0, 28, -22]).add(tube([[0, 28, -21], [0, 33, -31], [0, 42, -38], [0, 53, -37]], (t) => 3 + Math.sin(t * 3.1) * 5), F).add(tube([[0, 44, -39], [0, 53, -37], [0, 60, -31]], [4, 0.5]), ICE, { lit: 1, k: 1 });
    return m;
  },
  // the snow dragon
  boreadrake() {
    const m = new Mon(1.25), F = fur([0x1f58c4, 0x3f86ea, 0x76b6fb, 0xc4e6ff]), B = fur([0xa9d4fb, 0xdcf0ff, 0xffffff]), D = fur([0x142f78, 0x2247a4, 0x3a6cd0]), W = fade(0x3b7be0, 0xc9f4ff, [10, 40, -8], [62, 40, -20], 7);
    m.part('body', [0, 28, 0])
      .add(ell([0, 28, 0], [14, 14, 18]), F).add(ell([0, 30, 11], [11, 13, 10]), F, { k: 8 }).add(ell([0, 25, 7], [10, 13, 15]), B)
      .add(any(...[...Array(6)].map((_, i) => gem([0, 40 - Math.abs(i - 1.5) * 1.2, 9 - i * 6], [0, 53 - Math.abs(i - 1) * 2.2, 3 - i * 7], 3.2 - i * 0.2))), ICE, { lit: 1 })
      .paint(any(...[14, 18, 22, 26, 30, 34].map((y) => ell([0, y, 22], [9, 0.7, 14]))), flat(0xa5cdf0));
    m.part('head', [0, 38, 16])
      .add(tube([[0, 35, 14], [0, 46, 19], [0, 56, 20]], [8.5, 6]), F).add(tube([[0, 33, 20], [0, 45, 25], [0, 54, 25]], [5, 3.4]), B, { k: 1 })
      .add(ell([0, 62, 23], [11, 9.4, 11]), F, { k: 4 }).add(sup([0, 59.5, 34], [7.4, 5, 8]), F, { k: 4 }).add(sup([0, 55.6, 32], [6, 2.4, 8]), B, { k: 1 })
      .add(any(ell([3.2, 63.4, 40], [1.9, 1.8, 2])), F, { mx: true, k: 2 }).paint(ell([3.4, 63.4, 41.8], [1, 0.9, 1.4]), NOSE, { mx: true })
      .add(any(...[34, 37, 40].map((z) => spike([6, 56.6, z], [6, 53, z + 0.4], 1.1))), flat(0xffffff), { mx: true })
      .add(any(tube([[6, 69, 18], [11, 76, 9], [13, 80, -3], [11, 87, -9]], [3.4, 0.5])), ICE, { mx: true, lit: 1 })
      .add(any(tube([[9, 62, 17], [16, 63, 9], [20, 66, 1]], [2.8, 0.4]), tube([[9, 57, 18], [14, 54, 11], [17, 53, 5]], [2.4, 0.4])), D, { mx: true })
      .add(any(...[0, 1, 2, 3].map((i) => spike([0, 70 - i * 6, 17 - i * 0.6], [0, 76 - i * 7, 7 - i], 2.6))), D)
      .eyes([7.4, 64.6, 31], 3, 0x57e8ff, { ry: 3.2, tilt: 0.3, lid: D, out: 2.4 });
    for (const [n, x, z, r] of [['legF', 11, 11, 5.4], ['legB', 12, -10, 7.4]]) m.pair(n, [x, 22, z], (q) => q.add(cap([x, 21, z], [x + 2, 9, z + 1], r, 4.4), F).add(cap([x + 2, 9, z + 1], [x + 2, 3.4, z + 2], 4.4, 4), F, { k: 2 }).add(ell([x + 2, 2.6, z + 5], [5.4, 3, 6]), F, { k: 2 }).add(any(...[-2.6, 0, 2.6].map((d) => spike([x + 2 + d, 2, z + 9.6], [x + 2 + d, 0.8, z + 13.4], 1.4))), ICE, { lit: 1 }));
    m.pair('wing', [9, 39, -2], (q) => {
      const s = [9, 38, -2], e = [30, 62, -8], tips = [[70, 58, -14], [62, 40, -22], [47, 27, -24], [29, 24, -20]];
      for (let i = 0; i < 3; i++) { const mid = [0, 1, 2].map((j) => (tips[i][j] + tips[i + 1][j]) / 2 * 0.86 + e[j] * 0.14); q.add(any(sheet(e, tips[i], mid, 0.9), sheet(e, mid, tips[i + 1], 0.9)), W); }
      q.add(any(sheet(e, tips[3], s, 0.9), sheet(s, tips[3], [8, 28, -12], 0.9)), W);
      q.add(any(cap(s, e, 3.4, 2.4), ...tips.map((t) => cap(e, t, 1.8, 0.7))), F).add(gem([30, 61, -8], [32, 73, -10], 2.6), ICE, { lit: 1 });
    });
    m.part('tail', [0, 25, -16]).add(tube([[0, 25, -14], [2, 15, -30], [8, 8, -46], [20, 8, -58], [32, 15, -62]], [9, 2]), F)
      .add(any(...[[1, 24, -26], [5, 17, -40], [14, 13, -53]].map((p, i) => gem(p, [p[0] - 1, p[1] + 9 - i, p[2] - 5], 2.4))), ICE, { lit: 1 })
      .add(any(gem([31, 15, -62], [44, 22, -64], 3.6), gem([31, 15, -62], [38, 27, -62], 2.6), gem([31, 15, -62], [42, 11, -66], 2.6)), ICE, { lit: 1 });
    return m;
  },
  // a snowy owl, round as a snowball, crowned
  hootglace() {
    const m = new Mon(0.95), F = fur(SNOW), D = fur([0x4d74ba, 0x6f9bdc, 0x98c0f2]), G = flat(0xffc24d);
    const bars = (p, n) => ((Math.round(p[1] / 2.2 + Math.abs(p[0]) * 0.34) % 3 === 0 && Math.abs(Math.sin(p[0] * 0.9)) > 0.45) ? D(p, n) : F(p, n));
    m.part('body', [0, 6, 0]).add(ell([0, 21, 0], [18, 19, 15]), bars).add(ell([0, 5, -15], [8, 3, 11], [0.35, 0, 0]), D, { k: 2 }).add(any(...[-3.4, 0, 3.4].flatMap((d) => [cap([7 + d, 2, 6], [7 + d * 1.1, 1.4, 12], 1.9, 1.5)])), G, { mx: true });
    m.part('head', [0, 34, 0])
      .add(ell([0, 42, 1], [18, 14, 14]), F).add(ell([7.4, 42, 10], [8.6, 9, 6]), fur([0xc3def6, 0xe8f5ff, 0xffffff]), { mx: true, k: 1 })
      .add(any(tube([[1, 48, 14], [9, 54, 11], [18, 61, 3]], [2.6, 0.6])), D, { mx: true, k: 1 })
      .add(gem([0, 41, 15], [0, 34, 18], 2.8), G)
      .add(any(gem([0, 53, 3], [0, 69, 1], 3.4), gem([6, 53, 2], [9, 64, 0], 2.8), gem([-6, 53, 2], [-9, 64, 0], 2.8), gem([11, 50, 1], [16, 58, -1], 2.2), gem([-11, 50, 1], [-16, 58, -1], 2.2)), ICE, { lit: 1 })
      .eyes([7.2, 42, 15.4], 5, 0xffb52e, { ry: 5.4 });
    m.pair('wing', [16, 32, -1], (q) => { q.add(ell([19, 21, -2], [4.6, 15, 11], [0.1, 0, 0.14]), F); q.add(any(...[0, 1, 2, 3].map((i) => cap([20 + i * 0.4, 14 - i * 1.4, 4 - i * 4], [22, 4 + i * 0.8, 1 - i * 5.4], 2.6, 1.4))), D, { k: 1 }); q.paint(any(...[24, 19].map((y) => ell([23, y, -2], [4, 1.2, 9]))), D); });
    return m;
  },
  // a penguin knight, its helm and lance of ice
  pengallant() {
    const m = new Mon(0.95), K = fur([0x1d2c54, 0x2b407a, 0x3c589e, 0x5a7cc6]), B = fur([0xcfe2f4, 0xeef6fd, 0xffffff]), G = flat(0xffb347), A = fur([0x5fa8e8, 0x8fd0ff, 0xc5ecff, 0xffffff], { grain: 0.05 });
    m.part('body', [0, 8, 0]).add(ell([0, 20, 0], [15, 19, 13]), K).add(ell([0, 18, 5], [11.6, 16, 10]), B)
      .add(any(tube([[-13, 31, 3], [0, 27, 13], [13, 31, 3]], 2.6), tube([[13, 31, 2], [0, 33, -12], [-13, 31, 2]], 2.6)), flat(0xe8434f))
      .add(tube([[4, 27, 13], [7, 20, 16], [6, 12, 16]], [2.4, 3]), flat(0xe8434f)).add(ell([0, 3, -12], [6, 2.4, 6]), K, { k: 2 }).add(ell([7, 1.8, 6], [5.4, 2, 7]), G, { mx: true });
    m.part('head', [0, 34, 0]).add(ell([0, 42, 1], [14, 12.4, 12.4]), K).add(ell([5.6, 40, 7], [6.8, 7.6, 6.4]), B, { mx: true }).add(ell([0, 36.6, 6], [8, 5, 6]), B, { k: 1 })
      .add(ell([0, 38, 14], [4, 2.4, 5]), G).paint(ell([0, 36.6, 16], [5, 0.7, 6]), flat(0xe08a28))
      .add(both(ell([0, 44, 0], [16, 13.6, 14.4]), 47), A)
      .add(any(cap([12.6, 48, 7], [14, 37, 3], 2.2, 1.6)), A, { mx: true }).add(any(gem([0, 55, 6], [0, 61, 16], 2.4)), ICE, { lit: 1 })
      .add(any(...[...Array(9)].map((_, i) => { const a = i / 8 * 2.5 - 0.15; return cap([0, 45 + Math.cos(a) * 11.5, -Math.sin(a) * 12.5], [0, 47 + Math.cos(a) * 21, -3 - Math.sin(a) * 21], 2, 2.7); })), flat(0xe8434f))
      .add(any(tube([[14, 49, 0], [21, 55, -1], [23, 65, -3]], [3, 0.5])), ICE, { mx: true, lit: 1 })
      .eyes([5.6, 41, 13], 2.9, 0x4fc3ff);
    m.pair('wing', [14, 30, 0], (q) => q.add(ell([19, 20, 1], [3.4, 12, 6.4], [0, 0, 0.3]), K));
    m.parts.get('wingL').ops.push({ s: any(cap([22, 13, -14], [22, 13, 8], 1.7)), col: flat(0x8a5a34), k: 0 }, { s: any(gem([22, 13, 6], [22, 13, 44], 4.8)), col: ICE, k: 0, lit: 1 }, { s: ell([22, 13, 7], [5, 5, 1.4]), col: A, k: 0 });
    return m;
  },
  // an ice mantis: glass blades folded in prayer
  mantishard() {
    const m = new Mon(1), F = fur([0x3aa0c8, 0x62c8e4, 0x9be6f4, 0xdffaff]), D = fur([0x1f5f96, 0x2f80ba, 0x4ba6da]), W = fade(0x74d4ff, 0xf2fdff, [0, 34, -8], [0, 20, -46], 6);
    m.part('body', [0, 24, 0]).add(tube([[0, 25, -4], [0, 21, -18], [0, 17, -32], [0, 17, -42]], (t) => 6.6 - Math.abs(t - 0.4) * 5), F).add(tube([[0, 25, -4], [0, 34, 4], [0, 45, 7]], [5.4, 3.6]), F, { k: 4 })
      .paint(any(...[-14, -20, -26, -32, -38].map((z) => ell([0, 20, z], [9, 12, 0.9]))), D).add(any(...[36, 40, 44].map((y, i) => gem([0, y, 3 + i], [0, y + 5, -5 + i], 1.7))), ICE, { lit: 1 });
    m.part('head', [0, 46, 7]).add(ell([0, 51, 9], [9, 6, 6.4]), F).add(ell([0, 47, 12], [4, 4.6, 4]), F, { k: 3 }).add(ell([0, 44, 14.6], [2.2, 1.6, 1.8]), D, { k: 1 })
      .add(any(tube([[2.6, 56, 9], [7, 66, 11], [14, 72, 7], [19, 72, 0]], [1.3, 0.6])), D, { mx: true }).add(gem([0, 55, 10], [0, 62, 11], 2), ICE, { lit: 1 }).eyes([8, 52, 11.6], 4.4, 0xff7ac8, { ry: 5, out: 4.4, tilt: -0.3 });
    m.pair('arm', [5, 41, 7], (q) => q.add(any(cap([4, 41, 7], [11, 36, 15], 2.5, 2.2), cap([11, 36, 15], [13, 47, 25], 2.4, 2.8)), F).add(any(tube([[13, 47, 25], [13, 53, 31], [13, 48, 39], [13, 34, 42], [13, 22, 38]], (t) => 3.6 - t * 3.3)), ICE, { lit: 1, k: 1 }).add(any(...[0, 1, 2, 3].map((i) => spike([13, 46 - i * 5, 37 + i], [13, 43 - i * 5, 32 + i], 1.2))), ICE, { lit: 1 }));
    m.pair('wing', [3, 32, -6], (q) => q.add(any(sheet([3, 33, -4], [12, 38, -26], [9, 26, -50], 0.8), sheet([3, 33, -4], [9, 26, -50], [3, 22, -34], 0.8)), W, { lit: 1 }).add(any(cap([3, 33, -4], [12, 38, -26], 1, 0.8), cap([12, 38, -26], [9, 26, -50], 0.8, 0.5)), D));
    for (const [n, z, zz] of [['legF', 1, 11], ['legB', -10, -20]]) m.pair(n, [4, 25, z], (q) => q.add(any(cap([4, 25, z], [17, 30, z + zz * 0.45], 1.9, 1.6), cap([17, 30, z + zz * 0.45], [24, 1.4, z + zz], 1.6, 0.9)), F).add(ell([17, 30, z + zz * 0.45], 2.1), D));
    return m;
  },
};
function both(s, y) { return { ...s, d: (p) => Math.max(s.d(p), y - p[1]) }; } // the part of a shape above y
