// The thirty Lofimon: who they are, what they are good at, and what they do in the arena. Bodies are in
// tools/lofimon/*.mjs. Five clans in a ring: each is strong against the one after it.
export const CLANS = {
  frost: { name: 'Frost', color: '#5cc8ff', beats: 'tide', why: 'Frost freezes Tide', quick: 'Frost Nip' },
  tide: { name: 'Tide', color: '#2f8fe0', beats: 'stone', why: 'Tide wears down Stone', quick: 'Ripple' },
  stone: { name: 'Stone', color: '#8f7ab8', beats: 'storm', why: 'Stone grounds Storm', quick: 'Pebble Toss' },
  storm: { name: 'Storm', color: '#f5b32a', beats: 'aurora', why: 'Storm covers Aurora', quick: 'Spark' },
  aurora: { name: 'Aurora', color: '#e069d8', beats: 'frost', why: 'Aurora melts Frost', quick: 'Glimmer' },
};
// moves that hit from another clan, so a team of one clan is never stuck
export const OTHER = { frost: 'Icicle Drop', tide: 'Cold Wave', stone: 'Boulder Roll', storm: 'Thunderclap', aurora: 'Sky Ribbon' };
// one helpful thing each: what it does is in rules.js
export const HELP = {
  guard: ['Snow Shield', 'Halves the next hits this turn and hardens your skin'],
  mend: ['Warm Cocoa', 'Heals a third, less each time'],
  howl: ['Battle Howl', 'Your attacks hit harder until you leave'],
  chill: ['Cold Stare', 'Their attacks hit softer until they leave'],
  rush: ['Tailwind', 'You move faster until you leave, and gain a breath'],
};
export const RARITY = { common: { name: 'Common', stars: 1, catch: 1 }, rare: { name: 'Rare', stars: 2, catch: 0.62 }, legend: { name: 'Legend', stars: 3, catch: 0.3 } };

// id, name, clan, rarity, health, attack, defence, speed, signature move, the other clan it can hit with, its help, how it moves, a line for the book
const L = [
  ['erminip', 'Erminip', 'frost', 'common', 74, 74, 60, 98, 'Snowflake Tail', 'storm', 'rush', 'walk', 'Its tail tip is a different snowflake every morning. It checks, too.'],
  ['howlrime', 'Howlrime', 'frost', 'rare', 86, 94, 72, 90, 'Rime Howl', 'stone', 'howl', 'walk', 'When a pack of them howls together, it snows in the next valley.'],
  ['boreadrake', 'Boreadrake', 'frost', 'legend', 106, 106, 92, 84, 'Winter Breath', 'storm', 'howl', 'walk', 'The first snow of the year is this dragon yawning.'],
  ['hootglace', 'Hootglace', 'frost', 'common', 80, 66, 72, 68, 'Crown of Ice', 'aurora', 'chill', 'hop', 'It stays up all night and has opinions about people who do not.'],
  ['pengallant', 'Pengallant', 'frost', 'common', 72, 74, 76, 50, 'Icicle Lance', 'tide', 'guard', 'walk', 'Sworn to protect the park, or at least the fish in it.'],
  ['mantishard', 'Mantishard', 'frost', 'rare', 70, 98, 66, 100, 'Glass Scissors', 'aurora', 'howl', 'walk', 'It can slice a falling snowflake into two smaller, neater ones.'],
  ['narwee', 'Narwee', 'tide', 'common', 80, 70, 62, 64, 'Horn of Plenty', 'frost', 'mend', 'swim', 'It pokes holes in the ice so its friends can say hello.'],
  ['sealoo', 'Sealoo', 'tide', 'common', 88, 62, 74, 60, 'Snowball Header', 'frost', 'mend', 'hop', 'It has balanced the same snowball since spring. Nobody knows how.'],
  ['axolune', 'Axolune', 'tide', 'common', 86, 70, 68, 82, 'Coral Bloom', 'aurora', 'mend', 'walk', 'If it loses its courage, it simply grows a new one.'],
  ['crabberg', 'Crabberg', 'tide', 'rare', 82, 84, 98, 44, 'Iceberg Slam', 'stone', 'guard', 'walk', 'You only ever see a tenth of how annoyed it is.'],
  ['jellumi', 'Jellumi', 'tide', 'rare', 94, 94, 74, 84, 'Lantern Drift', 'aurora', 'chill', 'swim', 'Sailors followed its glow home, then stayed for the view.'],
  ['leviafrost', 'Leviafrost', 'tide', 'legend', 106, 100, 86, 78, 'Pack Ice Coil', 'frost', 'chill', 'swim', 'The cracks across a frozen lake are where it turned over in its sleep.'],
  ['mammoop', 'Mammoop', 'stone', 'common', 92, 70, 74, 40, 'Tusk Tumble', 'frost', 'guard', 'walk', 'It remembers every snowman it ever sat on. It is sorry.'],
  ['tortundra', 'Tortundra', 'stone', 'legend', 114, 80, 104, 34, 'Moving Mountain', 'frost', 'mend', 'walk', 'There is a village on the oldest one. They pay it rent in berries.'],
  ['golemelt', 'Golemelt', 'stone', 'rare', 82, 82, 88, 36, 'Glacier Fist', 'frost', 'guard', 'walk', 'Built from boulders that got along so well they never left.'],
  ['pangolace', 'Pangolace', 'stone', 'common', 68, 62, 86, 54, 'Rolling Scales', 'tide', 'guard', 'walk', 'Curled up, it is the best sledge in the park. Ask first.'],
  ['ursaberg', 'Ursaberg', 'stone', 'rare', 92, 88, 74, 44, 'Boulder Hug', 'frost', 'howl', 'walk', 'It gives the second warmest hug in Lofiland. The warmest is retired.'],
  ['prickicle', 'Prickicle', 'stone', 'common', 66, 72, 82, 60, 'Icicle Burst', 'frost', 'chill', 'walk', 'It drips a little when it blushes.'],
  ['galegryph', 'Galegryph', 'storm', 'rare', 80, 92, 70, 92, 'Thunderhead Dive', 'frost', 'rush', 'fly', 'It builds its nest in storm clouds, and complains about the noise.'],
  ['thundram', 'Thundram', 'storm', 'common', 76, 70, 70, 52, 'Static Charge', 'stone', 'howl', 'walk', 'Never rub its wool. Not even once. Look at its keeper’s hair.'],
  ['joltalope', 'Joltalope', 'storm', 'common', 66, 74, 56, 104, 'Lightning Hop', 'aurora', 'rush', 'hop', 'Its ears pick up tomorrow’s weather and, on a clear day, jazz.'],
  ['zephyrong', 'Zephyrong', 'storm', 'legend', 104, 104, 80, 98, 'Heaven’s Coil', 'tide', 'rush', 'fly', 'It carries a pearl of still air. Drop it, and the wind stops.'],
  ['batlizz', 'Batlizz', 'storm', 'common', 64, 74, 58, 90, 'Whiteout', 'frost', 'chill', 'fly', 'It sleeps upside down, so to it, snow falls up.'],
  ['voltundra', 'Voltundra', 'storm', 'rare', 82, 94, 64, 98, 'Live Wire', 'frost', 'howl', 'walk', 'You will hear the thunder. You will not hear the cat.'],
  ['auristag', 'Auristag', 'aurora', 'rare', 84, 88, 76, 84, 'Northern Crown', 'stone', 'howl', 'walk', 'The northern lights are only its antlers, seen from far away.'],
  ['fenyxice', 'Fenyxice', 'aurora', 'legend', 94, 108, 76, 94, 'Reborn in Snow', 'tide', 'mend', 'fly', 'Others rise from ash. This one waits for the first snow.'],
  ['ninelume', 'Ninelume', 'aurora', 'rare', 74, 96, 64, 96, 'Nine Lights', 'tide', 'chill', 'walk', 'Each tail remembers a different night. The ninth is tonight.'],
  ['pegalune', 'Pegalune', 'aurora', 'common', 80, 72, 64, 80, 'Moonlit Gallop', 'storm', 'rush', 'walk', 'It has not worked out landing yet, and calls the hedges soft.'],
  ['mothaurora', 'Mothaurora', 'aurora', 'common', 74, 78, 56, 86, 'Wing Lullaby', 'tide', 'chill', 'fly', 'Street lamps think it is one of them.'],
  ['peaglow', 'Peaglow', 'aurora', 'common', 74, 64, 70, 60, 'Open the Sky', 'stone', 'mend', 'walk', 'It turns round once, slowly, so that everyone gets a look.'],
];
export const DEX = L.map(([id, name, clan, rarity, hp, atk, def, spd, sig, other, help, gait, note], i) => ({ n: i + 1, id, name, clan, rarity, hp, atk, def, spd, sig, other, help, gait, note }));
export const BY = Object.fromEntries(DEX.map((d) => [d.id, d]));
export const STARTERS = ['erminip', 'narwee', 'joltalope'];
export const GLOBES = {
  snow: { name: 'Snow Globe', power: 1, color: '#4da2ff', line: 'Everyone gets a fresh ten each visit' },
  gold: { name: 'Golden Globe', power: 1.7, color: '#ffc83a', line: 'Won in the Frost Cup' },
  aurora: { name: 'Aurora Globe', power: 3, color: '#c66bff', line: 'For winning the whole Cup' },
};

// the Frost Cup: eight challengers, one after another
export const CUP = [
  { name: 'Pip', title: 'came for the snacks', team: ['hootglace', 'sealoo'], lv: 1, fur: 0xffb4d2, accent: 0xff7ab0 },
  { name: 'Marla', title: 'Tide clan', team: ['axolune', 'narwee', 'jellumi'], lv: 2, fur: 0x8fbcff, accent: 0x2f8fe0 },
  { name: 'Grumble', title: 'Stone clan', team: ['mammoop', 'pangolace', 'golemelt'], lv: 3, fur: 0xa9b0bc, accent: 0x8f7ab8 },
  { name: 'Zuzu', title: 'Storm clan', team: ['thundram', 'batlizz', 'voltundra'], lv: 4, fur: 0xffe07a, accent: 0xf5b32a },
  { name: 'Lune', title: 'Aurora clan', team: ['peaglow', 'mothaurora', 'ninelume'], lv: 5, fur: 0xc9b2ff, accent: 0xe069d8 },
  { name: 'Sir Icicle', title: 'Frost clan', team: ['pengallant', 'mantishard', 'howlrime'], lv: 6, fur: 0xb6ecff, accent: 0x5cc8ff },
  { name: 'The Twins', title: 'they share one scarf', team: ['auristag', 'galegryph', 'crabberg'], lv: 7, fur: 0x7fe0ae, accent: 0x2fb0a0 },
  { name: 'Nonna Glacia', title: 'Champion of the Frost Cup', team: ['fenyxice', 'tortundra', 'boreadrake'], lv: 8, fur: 0xffffff, accent: 0xffd25a },
];
