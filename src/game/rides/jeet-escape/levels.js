// Jeet Escape's eight rooms, from the holding cell to the Warden's igloo.
// Plain data (the score server imports it): see rules.js for the tiles.
//   map     rows of tiles; S start, g guard, Z sleeping guard, @ searchlight
//   guards  one per g, in reading order: f the way he faces first, s his
//           patrol script (looped: U D L R walk a tile, u d l r turn, . wait),
//           v steps per beat, r how far his torch reaches
//   lights  one per @: s the way it points each beat, v steps per beat, r reach
//   par     steps to beat for the third star; the time bonus shrinks to
//           nothing at par (see rules.js). About four times the solver's best.
export const LEVELS = [
  {
    name: 'Cell 420',
    hint: 'Grab the key, open the door, stay out of the torchlight!',
    par: 20 * 60,
    map: [
      '#############',
      '#S..#.......#',
      '#...#.g.....#',
      '#.a.A.......#',
      '#...#.......E',
      '#...#.......#',
      '#############',
    ],
    guards: [{ f: 'R', s: 'RRRRLLLL', v: 18, r: 4 }],
    lights: [],
  },
  {
    name: 'The Laundry Pile',
    hint: 'That torch never blinks. Push a crate in front of it!',
    par: 25 * 60,
    map: [
      '#############',
      '#....#g#....#',
      '#...o..#....#',
      '#.S..#.#.g..#',
      '#...........E',
      '#....#.#....#',
      '#....#.#....#',
      '#....#.#....#',
      '#############',
    ],
    guards: [
      { f: 'D', s: 'd', v: 30, r: 6 },
      { f: 'D', s: 'DDDDUUUU', v: 16, r: 3 },
    ],
    lights: [],
  },
  {
    name: 'Rug Pull Room',
    hint: 'Pull the lever with SPACE to lift the gates.',
    par: 30 * 60,
    map: [
      '#############',
      '#S.........L#',
      '#..g........#',
      '#...##.##...#',
      '#...##.##...#',
      '#...........#',
      '#####===#####',
      '#...........#',
      '#.....g.....E',
      '#############',
    ],
    guards: [
      { f: 'R', s: 'RRRRRRDDDLLLLLLUUU', v: 16, r: 4 },
      { f: 'L', s: 'LLLLRRRRRRRRLLLL', v: 18, r: 3 },
    ],
    lights: [],
  },
  {
    name: 'Vent-ure Capital',
    hint: 'Crawl into a vent to pop out of its twin.',
    par: 30 * 60,
    map: [
      '#############',
      '#S.v#.g.#a.w#',
      '#...#...#...#',
      '#####...#####',
      '#v..........#',
      '#.g.........#',
      '#..........AE',
      '#w..........#',
      '#############',
    ],
    guards: [
      { f: 'D', s: 'DDDUUU', v: 14, r: 3 },
      { f: 'R', s: 'RRRRRRRRLLLLLLLL', v: 12, r: 4 },
    ],
    lights: [],
  },
  {
    name: 'Shhh! Nap Room',
    hint: 'Tap the arrows one step at a time to tiptoe past sleepers.',
    par: 35 * 60,
    map: [
      '#############',
      '#S..#####...#',
      '#...##Z##...#',
      '#...........#',
      '#...#####...#',
      '#.Z.#####...#',
      '#...#####.g.#',
      '#.a.#####..AE',
      '#############',
    ],
    guards: [{ f: 'U', s: 'UUUUUDDDDD', v: 16, r: 3 }],
    lights: [],
  },
  {
    name: 'Searchlight Disco',
    hint: 'Find the power lever to switch the searchlight off.',
    par: 30 * 60,
    map: [
      '#############',
      '#.....@....P#',
      '#...........#',
      '#S..........#',
      '#.o.......o.#',
      '#...........#',
      '#####...#####',
      '#...........#',
      '#.....g.....E',
      '#############',
    ],
    guards: [{ f: 'R', s: 'RRRRRLLLLLLLLLLRRRRR', v: 12, r: 4 }],
    lights: [{ s: 'DDLDDR', v: 40, r: 7 }],
  },
  {
    name: 'Paper Hands Kitchen',
    hint: 'Two cooks, one crate, zero chill.',
    par: 40 * 60,
    map: [
      '#############',
      '#S..#...#..b#',
      '#...#.g.#...#',
      '#.o.....#.w.#',
      '#...#...#####',
      '##.##.......#',
      '#w..#...g...#',
      '#...#......BE',
      '#############',
    ],
    guards: [
      { f: 'D', s: 'DDDDUUUU', v: 18, r: 4 },
      { f: 'L', s: 'LLLRRRRRRLLL', v: 12, r: 4 },
    ],
    lights: [],
  },
  {
    name: "The Warden's Igloo",
    hint: 'Everything at once. Freedom is RIGHT THERE!',
    par: 50 * 60,
    map: [
      '###############',
      '#S..#.......#P#',
      '#...#.g.....#.#',
      '#.a.A.......=.#',
      '#...#......L#.#',
      '#####=###@#####',
      '#.............#',
      '#.............#',
      '#.Z.......#B###',
      '#b........#...E',
      '###############',
    ],
    guards: [{ f: 'R', s: 'RRRRDDLLLLUU', v: 12, r: 3 }],
    lights: [{ s: 'DDDLDDDR', v: 36, r: 5 }],
  },
];

// A way through every room, found by a shortest-time search over the rules
// (inputs held from the room's first play step: L R U D arrows, A use, B
// tiptoe, . nothing, then how many steps). The attract mode plays these, and
// the tests replay them to prove each room can be cleared.
export const ROUTES = [
  'D24 R96 D15 R15 U1', // 151 steps
  'U15 R27 RB16 L15 D24 R15 .1 R15 .1 R15 .1 R51 U1', // 197 steps
  'R51 RB45 R9 A1 .6 D33 .1 D15 L15 .1 L24 D24 R42 D15 R15 U1', // 298 steps
  'R24 D33 L24 R42 .1 R78 U15 R15 U1', // 233 steps
  'D24 DB45 D9 R24 U15 UB30 U9 R15 .1 R15 .1 R15 .1 R33 .1 R15 .1 R15 .3 D15 .1 D15 .1 D24 R15 U1', // 344 steps
  '.15 D15 R16 RB16 .1 R28 D24 R15 D24 R60 U1', // 215 steps
  'D24 R16 D33 L15 U24 R15 D24 L15 R15 U15 UB30 R16 RB16 .1 R16 D15 U15 D15 .1 D33 R69 U1', // 424 steps
  'D24 R51 U15 R51 D15 A1 R24 U15 A1 .9 D15 L51 .1 L33 D60 L15 LB45 R15 RB15 R54 U24 R24 D24 R33 U1', // 616 steps
];
