// The Stone clan: old mountains that learned to walk.
import { Mon, ell, sup, cap, spike, tube, sheet, gem, any, fur, flat, fade, ice, hex, mix } from './kit.mjs';
import { noise3 } from '../voxel.mjs';
const ICE = ice(0x6fd0ff, 0xf0fdff), WHITE = flat(0xffffff), NOSE = flat(0x1c2036), SNOWY = fur([0xa4cdf8, 0xd9edff, 0xffffff]);

export default {
  // a mammoth calf with a hill of snow on its back
  mammoop() {
    const m = new Mon(1.1), F = fur([0x4a3a68, 0x6b5590, 0x8f78b8, 0xb9a5da]), T = fur([0xd8c7a0, 0xfff0cc, 0xffffff]);
    const hair = (x, z, y = 15) => spike([x, y + 5, z], [x * 1.05, y - 6 - (Math.abs(Math.round(z)) % 3), z], 3);
    m.part('body', [0, 20, 0]).add(ell([0, 26, -3], [17, 16, 21]), F).add(any(...[-20, -14, -8, -2, 4, 10].flatMap((z) => [hair(14, z), hair(-14, z)])), fur([0x3a2c54, 0x4a3a68, 0x6b5590]), { k: 2 })
      .add(ell([0, 38, -5], [14, 7, 17]), SNOWY, { k: 1 }).add(any(gem([0, 42, -2], [0, 54, -5], 3.4), gem([6, 41, -8], [11, 50, -12], 2.8), gem([-6, 41, -9], [-11, 49, -13], 2.8)), ICE, { lit: 1 });
    m.part('head', [0, 32, 14]).add(ell([0, 38, 20], [14, 14, 12]), F).add(ell([0, 50, 18], [9, 7, 8]), SNOWY, { k: 3 })
      .add(tube([[0, 34, 30], [0, 24, 36], [0, 14, 38], [0, 8, 44], [0, 13, 49]], [5.6, 3]), F, { k: 3 }).paint(any(...[28, 23, 18, 13].map((y) => ell([0, y, 41], [5, 0.7, 6]))), flat(0x4a3a68))
      .add(any(tube([[7, 31, 28], [13, 21, 36], [16, 20, 47], [13, 28, 55]], [3.4, 0.6])), T, { mx: true }).add(any(tube([[14, 20.4, 42], [15, 22, 50], [13, 28, 55]], [2.7, 0.8])), ICE, { mx: true, lit: 1 })
      .paint(ell([11, 32, 26], [3, 2, 6]), flat(0xff9fc4), { mx: true }).eyes([7.6, 39, 29.4], 3.2, 0x7fe4ff, { out: 2 });
    m.pair('ear', [13, 42, 17], (q) => q.add(ell([20, 36, 15], [9, 10, 2.4], [0, 0.5, -0.2]), F).paint(ell([21, 35, 18], [6, 7, 2.4], [0, 0.5, -0.2]), flat(0xc79ad0)), 'head');
    for (const [n, z] of [['legF', 9], ['legB', -14]]) m.pair(n, [10, 16, z], (q) => q.add(cap([10, 16, z], [10.4, 4, z], 7, 6.4), F).add(any(...[-3.4, 0, 3.4].map((d) => ell([10.4 + d, 2.4, z + 6], [1.8, 2, 1.4]))), T));
    m.part('tail', [0, 30, -23]).add(tube([[0, 30, -22], [0, 24, -28], [0, 16, -29]], [2, 3]), F);
    return m;
  },
  // an old turtle; the mountain on its back has its own weather
  tortundra() {
    const m = new Mon(1.35), F = fur([0x1f6b5c, 0x2f9478, 0x55bf96, 0x9ae6bc]), R = fur([0x3e4a6c, 0x5a6a92, 0x7f92ba, 0xb0c2e0], { snow: 0.42 }), B = fur([0xc6d8a8, 0xe8f2c8, 0xfcffe8]);
    const peak = (c, h, r) => ({ d: (p) => { const q = Math.hypot(p[0] - c[0], p[2] - c[2]), t = (p[1] - c[1]) / h, w = noise3(p[0] * 0.16, p[1] * 0.12, p[2] * 0.16, 7) * 3; return Math.max((q - r * (1 - t) + w) * 0.7, c[1] - p[1], p[1] - c[1] - h); }, lo: [c[0] - r - 4, c[1], c[2] - r - 4], hi: [c[0] + r + 4, c[1] + h, c[2] + r + 4] });
    const rock = (p, n) => (p[1] > 45 + noise3(p[0] * 0.2, 0, p[2] * 0.2, 3) * 5 ? (n[1] < -0.1 ? hex(0xcfe6fb) : [255, 255, 255]) : R(p, n)), pine = (x, y, z, s = 1) => any(cap([x, y, z], [x, y + 3 * s, z], 1), ...[0, 1, 2].map((i) => cap([x, y + (3 + i * 3.4) * s, z], [x, y + (7 + i * 3.6) * s, z], (4.2 - i) * s, 0.4))), pc = (p, n) => (n[1] > 0.62 ? [255, 255, 255] : hex(p[0] * 7 % 2 > 1 ? 0x1c6a58 : 0x268068));
    m.part('body', [0, 14, 0]).add(ell([0, 16, 0], [23, 9, 26]), F).add(ell([0, 11, 0], [19, 6, 22]), B)
      .add({ ...ell([0, 19, -1], [27, 17, 29]), d: (p) => Math.max(ell([0, 19, -1], [27, 17, 29]).d(p), 17 - p[1]) }, R).add(tube([...Array(17)].map((_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.sin(a) * 26, 18.4, -1 + Math.cos(a) * 28]; }), 2.6), flat(0xe8d6a8))
      .add(peak([1, 30, -4], 36, 19), rock).add(peak([-13, 27, 6], 19, 11), rock).add(peak([14, 27, -14], 21, 12), rock)
      .add(any(pine(15, 28, 9), pine(9, 31, 14, 0.9), pine(-17, 26, -9), pine(-10, 30, -18, 1.1), pine(20, 24, 1, 0.8), pine(-3, 32, 17, 0.8)), pc).add(any(gem([8, 30, 18], [11, 39, 22], 2.4), gem([-20, 25, 1], [-26, 33, 3], 2.4)), ICE, { lit: 1 });
    m.part('head', [0, 16, 24]).add(tube([[0, 15, 20], [0, 18, 31], [0, 24, 37]], [8, 6.6]), F).add(ell([0, 29, 41], [10.4, 9, 10.4]), F, { k: 4 }).add(ell([0, 25, 45], [8, 5, 8]), B, { k: 2 }).paint(any(cap([-5, 26, 52], [0, 24.6, 54], 0.8), cap([5, 26, 52], [0, 24.6, 54], 0.8)), NOSE)
      .add(any(cap([4, 37.4, 46], [11, 36, 42], 2.2, 1.6)), WHITE, { mx: true }).add(any(spike([0, 21, 50], [0, 12, 53], 3.2), spike([3, 21, 49], [4, 14, 51], 2.4), spike([-3, 21, 49], [-4, 14, 51], 2.4)), WHITE).add(any(gem([0, 36, 40], [0, 45, 37], 2.6)), ICE, { lit: 1 })
      .eyes([6.8, 31, 48.6], 2.9, 0xffd25a, { out: 2.2, ry: 2.9 });
    for (const [n, x, z, a] of [['legF', 19, 17, 5], ['legB', 18, -19, -3]]) m.pair(n, [x, 12, z], (q) => q.add(cap([x, 12, z], [x + 4, 4.4, z + a], 7.4, 6.4), F).add(any(...[-4, 0, 4].map((d) => ell([x + 4 + d, 2.2, z + a + 6], [1.8, 1.9, 1.6]))), B));
    m.part('tail', [0, 12, -25]).add(tube([[0, 12, -24], [0, 8, -33], [0, 6, -40]], [5, 0.8]), F);
    return m;
  },
  // ice boulders that stayed together out of friendship; the fists float
  golemelt() {
    const m = new Mon(1.1), R = fur([0x3a5a96, 0x5684c4, 0x86b4ea, 0xcfe8ff], { snow: 0.3 }), D = fur([0x24407c, 0x36599c, 0x4f7ac0], { snow: 0.24 }), core = flat(0x9ff6ff);
    m.part('body', [0, 14, 0]).add(sup([0, 35, 0], [18, 14, 13], [0, 0.1, 0.05]), R).add(sup([0, 19, 0], [11, 6, 9]), D).add(any(sup([15, 47, 0], [8, 6, 8], [0, 0.3, -0.3]), sup([-15, 47, 0], [8, 6, 8], [0, -0.3, 0.3])), R)
      .paint(ell([0, 34, 13], [6, 6, 5]), core, { lit: 1 }).paint(any(cap([-4, 38, 13], [-13, 44, 12], 1), cap([5, 32, 13], [14, 26, 12], 1), cap([-4, 30, 13], [-8, 23, 12], 0.9), cap([4, 38, 13], [9, 44, 12], 0.9)), core, { lit: 1 }).add(gem([0, 34, 11], [0, 34, 19], 4), ICE, { lit: 1 })
      .add(any(gem([9, 50, -4], [16, 64, -10], 3.6), gem([-9, 50, -4], [-16, 64, -10], 3.6), gem([0, 48, -8], [0, 66, -16], 4), gem([17, 50, 0], [26, 59, -3], 2.8), gem([-17, 50, 0], [-26, 59, -3], 2.8)), ICE, { lit: 1 });
    m.part('head', [0, 48, 4]).add(sup([0, 54, 6], [9.6, 7.4, 8.4]), R).add(sup([0, 59, 11.4], [10.4, 2.4, 4]), D).add(sup([0, 48.4, 11], [7, 2.6, 4]), D).eyes([4.4, 54, 14], 2.5, 0x9ff6ff, { ry: 2.4 });
    m.pair('arm', [30, 26, 5], (q) => q.add(sup([31, 23, 6], [9, 9, 9], [0.1, 0.2, 0.1]), R).add(any(...[-5, 0, 5].map((z) => sup([33, 14.6, 6 + z], [5.4, 3.6, 2.3]))), D).add(any(gem([33, 31, 6], [37, 41, 3], 2.6)), ICE, { lit: 1 }).add(ell([25, 38, 3], [3, 3, 3]), D));
    m.pair('leg', [8, 14, 0], (q) => q.add(sup([9, 7, 1], [6.4, 7, 7.4]), R).add(sup([9, 2.6, 3], [7.4, 2.6, 8.6]), D));
    return m;
  },
  // a pangolin in plates of clear ice
  pangolace() {
    const m = new Mon(0.95), F = fur([0xc98a78, 0xe8b09a, 0xfbd3c0]), row = (p, n) => { const a = Math.atan2(p[0], p[1] - 14), k = Math.floor((p[2] + 60) / 4.6), u = ((a * 3.6 + (k % 2) * 0.5) % 1 + 1) % 1, v = ((p[2] + 60) / 4.6) % 1; const edge = v < 0.24 || u < 0.13; return edge ? hex(0x2a5cb4) : mix(hex(0x4f94ea), hex(0xe4f8ff), Math.min(1, v * 0.8 + Math.max(0, n[1]) * 0.4)); };
    const plates = (z0, z1, cy, cz, rx, ry, n) => any(...[...Array(n)].flatMap((_, i) => { const z = z0 + ((z1 - z0) * i) / (n - 1); return [-1.15, -0.6, 0, 0.6, 1.15].map((a0) => { const a = a0 + (i % 2) * 0.28, r = Math.sqrt(Math.max(0.1, 1 - ((z - cz) / 24) ** 2)); return spike([Math.sin(a) * rx * r * 0.92, cy + Math.cos(a) * ry * r * 0.92, z], [Math.sin(a) * rx * r * 1.28, cy + Math.cos(a) * ry * r * 1.24, z - 7], 3); }); }));
    m.part('body', [0, 14, 0]).add(ell([0, 18, -3], [15, 14, 20]), row).add(ell([0, 12, 0], [12.4, 9.4, 17]), F).add(plates(10, -18, 18, -3, 14, 13, 6), row);
    m.part('head', [0, 18, 14]).add(ell([0, 23, 20], [10, 9, 10]), F).add({ ...ell([0, 25, 17], [11.6, 10.4, 11.6]), d: (p) => Math.max(ell([0, 25, 17], [11.6, 10.4, 11.6]).d(p), 24 + (p[2] - 17) * 0.55 - p[1]) }, row).add(cap([0, 20, 27], [0, 17.4, 36], 5, 2.6), F, { k: 3 }).add(ell([0, 18.4, 38.4], [2.2, 1.7, 1.6]), NOSE)
      .paint(ell([8, 19, 25], [3, 1.8, 4]), flat(0xff8fa8), { mx: true }).add(any(gem([0, 33, 19], [0, 43, 14], 2.6), gem([5, 32, 16], [9, 40, 11], 2.2), gem([-5, 32, 16], [-9, 40, 11], 2.2)), ICE, { lit: 1 }).add(ell([9.6, 23, 15], [2.6, 3.4, 2.4]), F, { mx: true }).eyes([5.8, 23.4, 27.6], 2.7, 0x5fd8ff);
    for (const [n, z] of [['legF', 9], ['legB', -13]]) m.pair(n, [10, 11, z], (q) => q.add(cap([10, 10, z], [11.4, 4, z + 1], 5, 4), F).add(any(...[-2.6, 0, 2.6].map((d) => spike([11.4 + d, 2.4, z + 4], [11.4 + d, 0.9, z + 9], 1.6))), ICE, { lit: 1 }));
    m.part('tail', [0, 16, -20]).add(tube([[0, 17, -18], [2, 11, -31], [10, 8, -42], [20, 9, -46]], [11, 2.4]), row).add(any(...[...Array(6)].flatMap((_, i) => { const t = tube([[0, 17, -18], [2, 11, -31], [10, 8, -42], [20, 9, -46]], 1), c = t.pos(i / 6 + 0.06), r = 10.4 - i * 1.5; return [-0.8, 0, 0.8].map((a) => spike([c[0] + Math.sin(a) * r * 0.8, c[1] + Math.cos(a) * r * 0.8, c[2]], [c[0] + 2 + Math.sin(a) * r * 1.4, c[1] + Math.cos(a) * r * 1.36, c[2] - 5], 2.6 - i * 0.24)); })), row);
    return m;
  },
  // a polar bear with a boulder for each fist
  ursaberg() {
    const m = new Mon(1.15), F = fur([0x7fa6d8, 0xb4d4f6, 0xe2f0ff, 0xffffff]), R = fur([0x34436e, 0x506396, 0x7489bc, 0xa9bce4], { snow: 0.2 });
    m.part('body', [0, 18, 0]).add(ell([0, 32, 0], [21, 22, 16]), F).add(ell([0, 28, 5], [15, 16, 13]), fur([0xd9edff, 0xffffff])).add(any(sup([20, 48, -1], [10, 6, 11], [0, 0, -0.35])), R, { mx: true }).add(any(gem([20, 52, 0], [27, 65, -3], 3.2), gem([15, 53, -5], [18, 63, -10], 2.6), gem([25, 48, 3], [35, 56, 2], 2.4)), ICE, { mx: true, lit: 1 })
      .paint(any(cap([-5, 37, 17], [6, 28, 18], 0.9), cap([-3, 40, 16], [8, 31, 18], 0.9)), flat(0x6fd0ff), { lit: 1 }).add(ell([0, 18, -15], [4.6, 4.4, 4]), F);
    m.part('head', [0, 50, 5]).add(ell([0, 57, 8], [13.4, 11.4, 12]), F).add(ell([0, 53, 19], [6.6, 5.2, 6]), fur([0xd9edff, 0xffffff]), { k: 3 }).add(ell([0, 55.4, 24.6], [2.9, 2.1, 1.8]), NOSE).paint(any(cap([0, 53.4, 26], [0, 50.6, 25.4], 0.7), cap([0, 50.4, 25], [3, 49.4, 24.4], 0.8), cap([0, 50.4, 25], [-3, 49.4, 24.4], 0.8)), NOSE)
      .add(any(ell([10.6, 66, 4], [4.4, 4.6, 2.8])), F, { mx: true, k: 1 }).paint(ell([10.8, 66, 6.8], [2.4, 2.8, 2]), flat(0x7489bc), { mx: true }).add(sup([0, 66.4, 13], [6, 1.8, 6]), R).add(gem([0, 67, 13], [0, 78, 11], 3), ICE, { lit: 1 }).eyes([6, 59, 18], 2.5, 0x5fd8ff, { ry: 2.4, tilt: 0.3, lid: R });
    m.pair('arm', [21, 44, 2], (q) => q.add(cap([22, 43, 2], [29, 27, 6], 7.6, 7), F).add(sup([31, 18, 8], [10, 9, 10], [0.1, 0.2, 0.1]), R).add(any(...[-5, 0, 5].map((d) => gem([31 + d, 15, 15], [31 + d, 9, 24], 2.2))), ICE, { lit: 1 }));
    m.pair('leg', [11, 18, 0], (q) => q.add(cap([11, 17, 0], [12, 6, 2], 9, 7.6), F).add(ell([12, 3, 6], [8, 3.4, 9.4]), F, { k: 2 }).add(any(...[-4, 0, 4].map((d) => ell([12 + d, 2, 15], [1.5, 1.6, 1.6]))), R));
    return m;
  },
  // a hedgehog whose spines are icicles; hugs at your own risk
  prickicle() {
    const m = new Mon(0.85), F = fur([0xc98f64, 0xeab98a, 0xffe0bc]), N = 96, C = (p) => mix(hex(0x2f6fdc), hex(0xf0fdff), Math.max(0, Math.min(1, Math.round((Math.hypot(p[0], p[1] - 18, p[2] + 3) - 13) / 14 * 5) / 5)));
    m.part('body', [0, 14, 0]).add(ell([0, 17, 1], [14, 14, 14]), F).add(ell([0, 19, -4], [14, 13.6, 13]), flat(0x24509c), { k: 0 })
      .add(any(...[...Array(N)].map((_, i) => { const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, v = [Math.cos(a) * r, y, Math.sin(a) * r]; return v[2] > 0.42 - Math.max(0, v[1] - 0.6) * 0.5 || v[1] < -0.45 ? null : gem([v[0] * 11, 18 + v[1] * 11, -3 + v[2] * 11], [v[0] * 26, 18 + v[1] * 26, -4 + v[2] * 25], 2.9); }).filter(Boolean)), C, { lit: 1 });
    m.part('head', [0, 18, 8]).add(ell([0, 18, 12], [11.4, 10.4, 9]), F).add(cap([0, 15.4, 19], [0, 15, 26], 4.6, 2.4), F, { k: 3 }).add(ell([0, 16, 28.4], [2.3, 2, 1.7]), NOSE).add(ell([10.4, 27, 8], [4, 4.2, 2.4]), F, { mx: true }).paint(ell([10.4, 27, 10.4], [2.3, 2.5, 2]), flat(0xff9fb0), { mx: true })
      .paint(ell([8.6, 13.6, 18], [2.8, 1.7, 4]), flat(0xff8f9c), { mx: true }).eyes([6, 19.6, 20], 2.9, 0x5fd8ff);
    m.pair('leg', [7, 5, 5], (q) => q.add(ell([7.4, 3, 7], [4, 3.4, 5.6]), F)).pair('arm', [10, 12, 11], (q) => q.add(cap([11, 12, 12], [9, 8, 18], 3, 2.6), F));
    return m;
  },
};
