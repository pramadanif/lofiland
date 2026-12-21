// Your Mystic Yeti, worn by Lofi. A connected wallet's Mystic Yetis are read
// on mainnet (src/sui/chain.js); picking one dresses the player's Lofi in its
// traits: the fur colour (or pattern: tie dye, RGB, circuit board, gold...),
// the face pads, the head gear, the eyes, the mouth and the outfit.
// Nothing new is loaded: lofi.glb's vertex alpha tags its fur, face, body and
// legs (tools/lofi.mjs, buildLofiTagged), and one shader patch repaints them
// from a few uniforms. Gear is voxel boxes in two instanced meshes (solid and
// glowing), so a whole outfit costs two or three draw calls.
// The same look is sent to the other players in the Den as a short code
// (encode/decode), so they see your yeti too.

// ---------------------------------------------------------------- traits
// fur: [colour A, colour B, pattern]; patterns are in LOOK_FRAG's lookPat
const P = { solid: 0, rainbow: 1, tiedye: 2, circuit: 3, spots: 4, sheen: 5, waves: 6, cosmic: 7, stripes: 8, check: 9, camo: 10, dots: 11, glitch: 12, toga: 13, plate: 14 };
const FUR = {
  Gray: [0x9aa0aa, 0, P.solid], Pink: [0xffa8cc, 0, P.solid], 'Light Purple': [0xc6aefc, 0, P.solid], Orange: [0xffa04a, 0, P.solid],
  Fuscia: [0xff4fb4, 0, P.solid], Blue: [0x6aa6ff, 0, P.solid], White: [0xffffff, 0, P.solid], Beige: [0xf0d8b0, 0, P.solid],
  Ice: [0xc4f2ff, 0xffffff, P.sheen], 'Tie Dye': [0xffffff, 0, P.tiedye], RGB: [0x16161c, 0, P.glitch], // RGB, as the art draws it: black fur full of glitchy coloured pixels
  'Circuit Board': [0x2a7a44, 0xb6ffd0, P.circuit], 'Cave Painting': [0xe6c48c, 0x8a4626, P.spots], Emerald: [0x3ccf86, 0, P.solid],
  'Super Saiyan 4': [0xd23a4c, 0xff8a6a, P.sheen], 'BAYC Gold': [0xf2b530, 0xfff0a0, P.sheen], Water: [0x2f8ee6, 0x9ee4ff, P.waves],
  'Cosmic Outline': [0x241a52, 0xbfd8ff, P.cosmic],
  // for the one-of-ones
  Silver: [0xc8ced8, 0xffffff, P.sheen], Marble: [0xeeeae4, 0x9a968e, P.spots], Night: [0x2a2a36, 0x5a6aa0, P.sheen], Fire: [0xff4a1a, 0xffd23a, P.waves], Rainbow: [0xffffff, 0, P.rainbow], Mummy: [0xe6c88a, 0x7a5a30, P.stripes],
};
const FACE = { Purple: 0x9a6ae6, Blue: 0x4a8fe0, Pink: 0xf07ab8, Sage: 0x9ab8a6, Bone: 0xd8d4c8, Angel: 0x8fb0c8, Gold: 0xf0d48e }; // (Sage: the surfer mascot's face, as in its art)
// outfits: [body colour, second colour, pattern, covers the legs too, prop]
const OUTFIT = {
  'Fanny PacK': [0, 0, 0, false, 'fanny'], 'Lofi Hoodie': [0x3a78e0, 0x2a5ab0, P.solid, false, 'hood'],
  'I Love Greenland Shirt': [0xf4f4f4, 0, P.solid, false, 'heart'], 'Hawaiian Shirt': [0xff7a3a, 0xfff2a0, P.dots, false, null],
  'Lab Coat': [0xf6f8fa, 0, P.solid, true, null], 'Binance Shirt': [0xf0b90b, 0, P.solid, false, null],
  'Sui Basketball Jersey': [0x4da2ff, 0xffffff, P.stripes, false, null], 'Army Uniform': [0x8a9a58, 0x5a6638, P.camo, true, null],
  'DMC Chain': [0, 0, 0, false, 'chain'], 'Tribal Bone Necklace': [0, 0, 0, false, 'bones'], 'Penrose Triangle Gold Chain': [0, 0, 0, false, 'penrose'],
  'Prison Jumpsuit': [0xff7a1a, 0, P.solid, true, null], 'Trump Iconic Suit': [0x22305c, 0x1a2548, P.solid, true, 'tie'],
  'Lofi Snowboard': [0, 0, 0, false, 'board'], 'Vintage 80s Snow Suit': [0xff5aa8, 0x2ad0c0, P.stripes, true, null],
  'Caveman Overall': [0xc88a3a, 0x5a3418, P.spots, true, null], 'Walrus Protocol Shirt': [0x2bb8a6, 0, P.solid, false, null],
  'Monkey Suit': [0x1c1c22, 0, P.solid, true, 'bow'], 'Astronaut Suit': [0xf2f4f8, 0xb8c0cc, P.stripes, true, null],
  'Demon Slayer Robe': [0x2a8a5a, 0x15151a, P.check, false, null], 'Akatsuki Cloak': [0x15151c, 0xd8283a, P.dots, true, null],
  'Angel Robe': [0xf8fafc, 0xf0b840, P.toga, false, 'wings'],
  'Guardian Armor': [0xf2f2f4, 0xe8b84a, P.plate, false, null], // the Zeues Yeti's: engraved gold plate and a blue gem over white fur // the Angel Yeti's: a white robe, a gold sash, wings (last, so presence codes keep their numbers)
};
// the one-of-ones carry no trait list, just a name
const ONE_OF_ONE = {
  'Zeues Yeti': { fur: 'White', face: 'Gold', gear: 'Guardian Crown', eyes: 'Blank White', acc: 'Guardian Armor', model: 'guardian' }, // #4796, the golden guardian: Lofi takes the Big Top statue's body (built after its art); the look is for everywhere else
  'Sweet Treat Yeti': { fur: 'Pink', face: 'Pink', gear: 'Lofi Plushie Hat', acc: 'Vintage 80s Snow Suit' },
  'Sui Legend Yeti': { fur: 'Blue', gear: 'Blue Headband (SUI OG)', acc: 'Sui Basketball Jersey', eyes: 'Ice Laser' },
  'Silver Surfer Yeti': { fur: 'Silver', acc: 'Lofi Snowboard', eyes: 'Blank White' },
  'Sculpted Yeti': { fur: 'Marble', eyes: 'Blank White' },
  'Queen Yeti': { fur: 'Light Purple', gear: 'Crown', acc: 'DMC Chain' },
  'Origami Yeti': { fur: 'White', eyes: 'Squinting', acc: 'Demon Slayer Robe' },
  'Nightcrawler Yeti': { fur: 'Cosmic Outline', eyes: 'Cosmic' },
  'Neon Yeti': { fur: 'Rainbow', eyes: 'Green Laser' },
  'Matrix Yeti': { fur: 'Circuit Board', eyes: 'Matrix Code', acc: 'Monkey Suit' },
  'Mariner Yeti': { fur: 'Water', gear: 'Fishbowl' },
  'Marble Legend Yeti': { fur: 'Marble', gear: 'Halo' },
  'Jack Frost Yeti': { fur: 'Ice', eyes: 'Ice Laser', mouth: 'Ice Breath' },
  'Gold Outline Yeti': { fur: 'BAYC Gold', acc: 'Penrose Triangle Gold Chain' },
  'Gigabrain Yeti': { fur: 'Pink', gear: 'Satallite Dish', eyes: 'Third eye' },
  'George Yeti': { fur: 'Beige', gear: 'Cowboy Hat' },
  'Fire Yeti': { fur: 'Fire', eyes: 'Sharingan' },
  'Fashion Diva Yeti': { fur: 'Fuscia', eyes: 'Clout Goggles', acc: 'DMC Chain' },
  'Disco Yeti': { fur: 'Rainbow', acc: 'Vintage 80s Snow Suit', eyes: 'Clout Goggles' },
  'Chimera Yeti': { fur: 'Tie Dye', eyes: 'Cosmic' },
  'Bubble Yeti': { fur: 'Pink', gear: 'Fishbowl' },
  'Batman Yeti': { fur: 'Night', eyes: 'Blank White', acc: 'Monkey Suit' },
  'Mummy Yeti': { fur: 'Mummy', face: 'Bone', eyes: 'Blank White', mouth: 'Bone Mouth' },
  'Angel Yeti': { fur: 'White', face: 'Angel', gear: 'Halo', acc: 'Angel Robe' },
};
const GEAR = ['None', 'Red Yin And Yang Bandana', 'Blue Headband (SUI OG)', 'Gray Yin And Yang Bandana', 'Lofi Plushie Hat', 'Lofi Bucket Hat', 'Viking Helmet', 'Halo', 'Tie Dye Bandana', 'Snakeskin Bucket Hat', 'Russian Toboggan', 'Cheetah Bucket Hat', 'Fishbowl', 'Cowboy Hat', 'Crown', 'Storm Cloud', 'Make Crypto Great Again Hat', 'Satallite Dish', 'Spinner Hat', 'Arrow Head', 'Mushrooms', 'Headphones', 'MF Doom Mask', 'Obito Mask', 'Hanya Mask', 'Guardian Crown']; // (the last is the Zeues Yeti's, not a trait: listed so presence can send it)
const EYES = ['Normal', 'Squinting', 'Money Signs', 'Green Laser', 'Ice Laser', 'Blank White', 'Bloodshot', 'Eye Patch', 'Crossed', 'Snow Goggles', 'Clout Goggles', 'Lofi Snow Goggles', 'Cyclops Glasses', 'Cosmic', 'Matrix Code', 'SMPTE Color Bar', 'Sharingan', 'Mandala', 'Third eye', 'DBZ Scouter'];
const MOUTH = ['None', 'Cigar', 'Ice Breath', 'Grillz', 'Bone Mouth', 'Fish Mouth', 'Zipper'];
const FURS = Object.keys(FUR), FACES = Object.keys(FACE), OUTFITS = ['None', ...Object.keys(OUTFIT)];

// Rarity Tier 4 is the rarest (the one-of-ones are all Tier 4)
export const TIER_GIFT = { 1: 10, 2: 15, 3: 20, 4: 30 }; // extra ❄ in the daily gift

const hashName = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// a yeti read from chain ({ name, traits }) -> the look Lofi wears
export function lookOf(yeti) {
  const t = yeti.traits || {};
  const one = ONE_OF_ONE[t['Mystic  Yeti'] || t['Mystic Yeti']];
  const mouthKey = (t.Mouth || '').replace(/^(Purple|Blue|Pink) /, '');
  const look = {
    fur: t.Fur in FUR ? t.Fur : FURS[hashName(yeti.name || '') % 18],
    face: t['Face Pads'] in FACE ? t['Face Pads'] : 'Blue',
    gear: GEAR.includes(t['Head Gear']) ? t['Head Gear'] : 'None',
    eyes: EYES.includes(t.Eyes) ? t.Eyes : 'Normal',
    mouth: MOUTH.includes(mouthKey) ? mouthKey : 'None',
    acc: t.Accessories in OUTFIT ? t.Accessories : 'None',
  };
  return one ? { ...look, ...one } : look;
}

// a look as a short code for the presence server ("3.1.14.2.0.7"), and back
const LISTS = [FURS, FACES, GEAR, EYES, MOUTH, OUTFITS];
const KEYS = ['fur', 'face', 'gear', 'eyes', 'mouth', 'acc'];
export const encode = (look) => (look ? KEYS.map((k, i) => Math.max(0, LISTS[i].indexOf(look[k]))).join('.') : '');
export function decode(code) {
  if (typeof code !== 'string' || !/^\d{1,2}(\.\d{1,2}){5}$/.test(code)) return null;
  const n = code.split('.').map(Number);
  return Object.fromEntries(KEYS.map((k, i) => [k, LISTS[i][n[i]] ?? LISTS[i][0]]));
}

// ---------------------------------------------------------------- the shader
// uniforms for one wearer: the player shares one set across the Den and the
// rides; each other player in the Den gets their own
export function lookUniforms(THREE) {
  return {
    uLookOn: { value: 0 }, uLookT: { value: 0 },
    uFurA: { value: new THREE.Color(1, 1, 1) }, uFurB: { value: new THREE.Color(1, 1, 1) }, uFurPat: { value: 0 },
    uFace: { value: new THREE.Color(FACE.Blue) },
    uBodyOn: { value: 0 }, uLegsOn: { value: 0 },
    uClothA: { value: new THREE.Color(1, 1, 1) }, uClothB: { value: new THREE.Color(1, 1, 1) }, uClothPat: { value: 0 },
  };
}
export function setUniforms(U, look) {
  U.uLookOn.value = look ? 1 : 0;
  if (!look) return;
  const [a, b, pat] = FUR[look.fur] || FUR.White;
  U.uFurA.value.set(a);
  U.uFurB.value.set(b || a);
  U.uFurPat.value = pat;
  U.uFace.value.set(FACE[look.face] || FACE.Blue);
  const o = OUTFIT[look.acc];
  const cloth = !!(o && o[0]);
  U.uBodyOn.value = cloth ? 1 : 0;
  U.uLegsOn.value = cloth && o[3] ? 1 : 0;
  if (cloth) {
    U.uClothA.value.set(o[0]);
    U.uClothB.value.set(o[1] || o[0]);
    U.uClothPat.value = o[2];
  }
}

const LOOK_COMMON = `
  uniform float uLookOn, uLookT, uFurPat, uBodyOn, uLegsOn, uClothPat;
  uniform vec3 uFurA, uFurB, uFace, uClothA, uClothB;
  varying vec3 vLookP;
  vec3 lookHue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  float lookHash(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  // p is metres from Lofi's feet, in his own frame; cells of floor(p * k) keep the patterns blocky, like voxels
  vec3 lookPat(float pat, vec3 A, vec3 B, vec3 p) {
    if (pat < 0.5) return A;
    if (pat < 1.5) return lookHue(fract(p.y * 0.8 - uLookT * 0.1)) * 0.85 + 0.15;           // RGB: a slow rainbow
    if (pat < 2.5) return lookHue(fract(atan(p.x, p.z) * 0.159 + length(p.xz) * 3.0 + p.y * 1.3)) * 0.8 + 0.2; // tie dye
    if (pat < 3.5) { vec3 q = fract(p * 7.0); return mix(A, B, step(0.84, max(q.x, q.y)) * step(0.45, lookHash(p * 7.0 + 0.5))); } // circuit traces
    if (pat < 4.5) return mix(A, B, step(0.74, lookHash(p * 9.0)));                          // spots
    if (pat < 5.5) return mix(A, B, 0.5 + 0.5 * sin(p.y * 16.0 + p.x * 5.0 + uLookT * 1.2)); // metallic sheen
    if (pat < 6.5) return mix(A, B, smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(p.y * 13.0 + sin(p.x * 8.0 + uLookT * 1.6) * 1.4 - uLookT * 2.2))); // waves
    if (pat < 7.5) return mix(A, B * 2.5, step(0.965, lookHash(p * 22.0)));                  // cosmic: stars in the dark
    if (pat < 8.5) return mix(A, B, step(0.62, fract(p.y * 6.0)));                            // stripes
    if (pat < 9.5) { vec3 q = floor(p * 8.0); return mix(A, B, mod(q.x + q.y + q.z, 2.0)); } // checks
    if (pat < 10.5) { float n = lookHash(p * 5.0) * 0.6 + lookHash(p * 11.0) * 0.4; return n < 0.36 ? A : n < 0.68 ? B : A * 0.6; } // camo
    if (pat < 11.5) return mix(A, B, step(0.78, lookHash(p * 12.0)));                         // dots / flowers
    if (pat > 13.5 && pat < 14.5) { // the Zeues Yeti's plate: engraved gold over the chest and shoulders, a blue gem, white fur elsewhere
      float front = step(0.0, p.z);
      float gold = max(front * step(abs(p.x), 0.4) * step(0.6, p.y) * step(p.y, 1.38), step(1.12, p.y) * step(0.28, abs(p.x)));
      vec3 g = B * (0.82 + 0.28 * sin(p.y * 46.0 + abs(p.x) * 30.0));
      float gem = front * step(abs(p.x) + abs(p.y - 1.0), 0.075);
      return mix(mix(A, g, gold), vec3(0.55, 0.85, 1.0) * 1.6, gem);
    }
    if (pat < 13.5 && pat > 12.5) { // toga: soft folds in the cloth, and a gold drape from one shoulder across to the other hip
      float d = abs(p.y - 0.92 - 1.15 * p.x) / 1.52;
      vec3 robe = A * (0.9 + 0.1 * sin(p.x * 34.0 + p.z * 20.0));
      return mix(robe, B * (0.85 + 0.25 * sin(p.y * 40.0 + p.x * 12.0)), 1.0 - smoothstep(0.07, 0.09, d));
    }
    // glitch: black, with bright coloured pixels, a little taller than wide
    vec3 q = p * vec3(11.0, 8.0, 11.0);
    float h = lookHash(q), k = lookHash(q + 7.3);
    if (h < 0.8) return A;
    return k < 0.2 ? vec3(0.3, 0.9, 1.0) : k < 0.4 ? vec3(0.4, 1.0, 0.4) : k < 0.6 ? vec3(1.0) : k < 0.8 ? vec3(1.0, 0.45, 0.15) : vec3(1.0, 0.25, 0.3);
  }`;
const LOOK_FRAG = `
  #ifdef USE_COLOR_ALPHA
    vec3 c = vColor.rgb;
    float tag = vColor.a;
    if (uLookOn > 0.5) {
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec3 fur = lookPat(uFurPat, uFurA, uFurB, vLookP) * lum;
      vec3 cloth = lookPat(uClothPat, uClothA, uClothB, vLookP) * lum;
      if (tag > 0.9) c = fur;
      else if (tag > 0.7) c = uFace * (lum / 0.48);
      else if (tag > 0.43) c = uLegsOn > 0.5 ? cloth : fur;
      else if (tag > 0.33) c = uBodyOn > 0.5 ? cloth : fur;
    }
    diffuseColor.rgb *= c;
  #else
    #include <color_fragment>
  #endif`;

// patch a Lofi material (keeping any earlier patch, like the arm rig) so it can wear a look
export function dressMaterial(mat, U, key = 'me') {
  if (mat.userData.dressed) return mat;
  mat.userData.dressed = true;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLookP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLookP = (modelMatrix * vec4(position, 1.0)).xyz - modelMatrix[3].xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${LOOK_COMMON}`)
      .replace('#include <color_fragment>', LOOK_FRAG);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|look-${key}`;
  mat.needsUpdate = true;
  return mat;
}

// ---------------------------------------------------------------- gear
// Lofi's frame in metres: +z is where he faces, the feet at 0, his crown at
// 1.74, eyes at 1.42 (0.15 either side), mouth at 1.26, chest about 0.9
const EYE = { y: 1.42, x: 0.15, z: 0.39 }, CROWN = 1.72, MOUTH_Y = 1.26;
export function buildGear(THREE, look) {
  const solid = [], glow = [], g = new THREE.Group();
  const spin = new THREE.Group(); // parts that turn (the spinner's blades, the storm cloud)
  g.add(spin);
  g.userData.spin = spin;
  const b = (list) => (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => list.push([w, h, d, x, y, z, c, rx, ry, rz]);
  const box = b(solid), lit = b(glow);
  const ring = (r, y, n, w, h, d, c, add = box, z0 = 0.02) => { for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; add(w, h, d, Math.sin(a) * r, y, z0 + Math.cos(a) * r, c, 0, a, 0); } };
  const band = (y, c, c2) => { ring(0.44, y, 16, 0.2, 0.1, 0.06, c); if (c2) { box(0.1, 0.1, 0.04, 0, y, 0.47, c2); box(0.12, 0.08, 0.2, -0.12, y - 0.02, -0.46, c); box(0.08, 0.22, 0.05, -0.1, y - 0.14, -0.48, c); } };
  const bucket = (c, c2) => {
    box(1.02, 0.05, 1.02, 0, CROWN - 0.06, 0.02, c);
    for (let k = 0; k < 3; k++) box(0.8 - k * 0.07, 0.07, 0.8 - k * 0.07, 0, CROWN + k * 0.07, 0.02, k === 1 && c2 ? c2 : c);
    if (c2) for (const [x, z] of [[0.3, 0.2], [-0.25, -0.3], [0.1, -0.4], [-0.38, 0.12], [0.42, -0.1]]) box(0.1, 0.06, 0.1, x * 1.1, CROWN - 0.035, z * 1.1, c2);
  };
  switch (look.gear) {
    case 'Red Yin And Yang Bandana': band(1.62, 0xd8283a, 0xffffff); break;
    case 'Gray Yin And Yang Bandana': band(1.62, 0x8a8f98, 0xffffff); break;
    case 'Tie Dye Bandana': ring(0.44, 1.62, 16, 0.2, 0.1, 0.06, 0); solid.splice(-16, 16, ...solid.slice(-16).map((p, k) => (p[6] = [0xff4a8a, 0xffd23a, 0x4ad0ff, 0x8a5aff][k % 4], p))); break;
    case 'Blue Headband (SUI OG)': ring(0.43, 1.6, 16, 0.2, 0.07, 0.05, 0x3a8ae8); lit(0.08, 0.12, 0.03, 0, 1.6, 0.47, 0xffffff); break;
    case 'Lofi Plushie Hat':
      box(0.46, 0.4, 0.42, 0, CROWN + 0.2, 0, 0xf4f6fa); box(0.32, 0.22, 0.04, 0, CROWN + 0.18, 0.22, 0x86c0e6);
      box(0.06, 0.04, 0.02, -0.07, CROWN + 0.2, 0.245, 0x141418); box(0.06, 0.04, 0.02, 0.07, CROWN + 0.2, 0.245, 0x141418);
      box(0.12, 0.12, 0.12, -0.26, CROWN + 0.28, 0, 0xf4f6fa); box(0.12, 0.12, 0.12, 0.26, CROWN + 0.28, 0, 0xf4f6fa); break;
    case 'Lofi Bucket Hat': bucket(0x3a78e0, 0xffffff); break;
    case 'Snakeskin Bucket Hat': bucket(0x6a8a3a, 0x2a3418); break;
    case 'Cheetah Bucket Hat': bucket(0xf0b040, 0x3a2414); break;
    case 'Viking Helmet':
      // a steel dome down over the brow, a rivet band, and two horns curling up and out
      for (let k = 0; k < 4; k++) box(0.86 - k * k * 0.07, 0.1, 0.84 - k * k * 0.07, 0, CROWN - 0.12 + k * 0.1, 0.02, 0x9aa2ae);
      ring(0.43, CROWN - 0.12, 16, 0.18, 0.06, 0.05, 0x6a7280);
      box(0.08, 0.22, 0.05, 0, CROWN - 0.16, 0.45, 0x6a7280); // nose guard
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box(0.13 - k * 0.012, 0.13 - k * 0.012, 0.13 - k * 0.012, s * (0.44 + k * 0.07), CROWN - 0.02 + k * k * 0.022, 0.02, 0xf2e8cc);
      break;
    case 'Halo': { const h = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe28a, toneMapped: false })); h.position.y = CROWN + 0.32; g.add(h); break; }
    case 'Guardian Crown':
      // the Zeues Yeti's (#4796): a gold band, a ring of tall tapering spikes, the front one tallest, a blue gem
      ring(0.42, CROWN - 0.02, 16, 0.2, 0.12, 0.06, 0xe8b84a);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2, h = k === 0 ? 0.3 : k % 2 ? 0.1 : 0.17, x = Math.sin(a) * 0.4, z = 0.02 + Math.cos(a) * 0.4;
        box(0.13, h, 0.06, x, CROWN + 0.04 + h / 2, z, 0xf0c050, 0, a, 0);
        box(0.07, 0.07, 0.05, x, CROWN + 0.06 + h, z, 0xffe08a, 0, a, Math.PI / 4); // a little diamond on each point
      }
      lit(0.1, 0.12, 0.04, 0, CROWN + 0.08, 0.45, 0x8fd8ff);
      break;
    case 'Crown':
      box(0.62, 0.14, 0.62, 0, CROWN + 0.07, 0.02, 0xf2b632);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; box(0.1, 0.16, 0.1, Math.cos(a) * 0.27, CROWN + 0.21, 0.02 + Math.sin(a) * 0.27, 0xf2b632); }
      for (const [x, z, c] of [[0, 0.33, 0xe0283a], [0.33, 0, 0x5fd0ff], [-0.33, 0, 0x2aa860]]) lit(0.08, 0.08, 0.04, x, CROWN + 0.08, z, c); break;
    case 'Russian Toboggan':
      for (let k = 0; k < 3; k++) box(0.9 - k * 0.1, 0.14, 0.9 - k * 0.1, 0, CROWN + k * 0.13, 0.02, k ? 0x6a4a30 : 0x9a7a5a);
      for (const s of [-1, 1]) box(0.12, 0.38, 0.4, s * 0.46, CROWN - 0.24, 0.0, 0x9a7a5a); break;
    case 'Fishbowl': {
      const bowl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.22, roughness: 0.05, flatShading: true, depthWrite: false }));
      bowl.position.set(0, 1.42, 0.04); g.add(bowl);
      box(0.12, 0.08, 0.04, 0.2, 1.86, 0.1, 0xff8a2a); box(0.05, 0.08, 0.03, 0.29, 1.86, 0.1, 0xff8a2a); break;
    }
    case 'Cowboy Hat':
      box(1.2, 0.05, 1.0, 0, CROWN - 0.02, 0.02, 0x8a5a30); box(0.18, 0.06, 1.0, -0.56, CROWN + 0.03, 0.02, 0x8a5a30); box(0.18, 0.06, 1.0, 0.56, CROWN + 0.03, 0.02, 0x8a5a30);
      box(0.56, 0.3, 0.5, 0, CROWN + 0.16, 0.02, 0x9a6a3a); box(0.58, 0.07, 0.52, 0, CROWN + 0.06, 0.02, 0x2a1a10); break;
    case 'Storm Cloud':
      for (const [x, y, z, s] of [[0, 0.52, 0, 0.36], [-0.26, 0.46, 0.06, 0.28], [0.26, 0.47, -0.04, 0.3], [0.08, 0.62, -0.1, 0.26]]) {
        const puff = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), new THREE.MeshStandardMaterial({ color: 0x6a7080, roughness: 1, flatShading: true }));
        puff.position.set(x, CROWN + y, z);
        spin.add(puff);
      }
      lit(0.05, 0.16, 0.03, 0.04, CROWN + 0.3, 0.06, 0xfff07a, 0, 0, 0.4); lit(0.05, 0.14, 0.03, -0.02, CROWN + 0.18, 0.06, 0xfff07a, 0, 0, -0.4); break;
    case 'Make Crypto Great Again Hat':
      for (let k = 0; k < 3; k++) box(0.78 - k * 0.14, 0.12, 0.78 - k * 0.14, 0, CROWN + 0.02 + k * 0.11, 0.02, 0xd8283a);
      box(0.5, 0.05, 0.3, 0, CROWN - 0.03, 0.5, 0xd8283a); box(0.36, 0.08, 0.03, 0, CROWN + 0.08, 0.41, 0xffffff); break;
    case 'Satallite Dish':
      box(0.06, 0.3, 0.06, 0, CROWN + 0.15, 0, 0x6a7080);
      for (let k = 0; k < 3; k++) box(0.5 - k * 0.12, 0.04, 0.5 - k * 0.12, 0, CROWN + 0.32 + k * 0.04, 0.06 - k * 0.04, 0xd6dbe4, -0.6);
      lit(0.06, 0.06, 0.06, 0, CROWN + 0.48, 0.1, 0xff4a6a); break;
    case 'Spinner Hat':
      for (let k = 0; k < 3; k++) box(0.7 - k * 0.16, 0.1, 0.7 - k * 0.16, 0, CROWN + 0.02 + k * 0.09, 0.02, [0xd8283a, 0xffd23a, 0x3a8ae8][k]);
      box(0.04, 0.12, 0.04, 0, CROWN + 0.32, 0.02, 0x6a7080);
      for (const c of [0xd8283a, 0x3a8ae8]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
        blade.position.set(0, CROWN + 0.38, 0.02);
        spin.add(blade);
      }
      spin.userData.spinner = true; break;
    case 'Arrow Head':
      box(1.3, 0.04, 0.04, 0, 1.6, 0, 0x8a5a30); box(0.1, 0.12, 0.04, 0.68, 1.6, 0, 0x9aa0aa); box(0.14, 0.1, 0.02, -0.66, 1.6, 0, 0xd8283a); break;
    case 'Mushrooms':
      for (const [x, z, s] of [[0, 0, 1], [-0.22, 0.12, 0.7], [0.24, -0.08, 0.8]]) { box(0.08 * s, 0.18 * s, 0.08 * s, x, CROWN + 0.09 * s, z, 0xf2ead8); box(0.26 * s, 0.1 * s, 0.26 * s, x, CROWN + 0.2 * s, z, 0xd8283a); box(0.05, 0.03, 0.05, x + 0.05 * s, CROWN + 0.26 * s, z, 0xffffff); } break;
    case 'Headphones':
      for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; box(0.12, 0.07, 0.12, Math.sin(a) * 0.5, 1.47 + Math.cos(a) * 0.38, 0.02, 0x2a2e38, 0, 0, -a); }
      for (const s of [-1, 1]) { box(0.12, 0.3, 0.3, s * 0.48, 1.5, 0.02, 0x2a2e38); lit(0.03, 0.18, 0.18, s * 0.55, 1.5, 0.02, 0x4fd8ff); } break;
    case 'MF Doom Mask': {
      // black metal: a brow plate over the eyes, a nose guard, two bars down the cheeks to the jaw, little horns
      const M = 0x1e2026, M2 = 0x3a3e48;
      box(0.7, 0.13, 0.08, 0, 1.53, 0.43, M); box(0.66, 0.05, 0.05, 0, 1.6, 0.42, M2);
      box(0.12, 0.2, 0.07, 0, 1.4, 0.47, M);
      for (const sd of [-1, 1]) { box(0.07, 0.34, 0.07, sd * 0.24, 1.3, 0.45, M); box(0.07, 0.14, 0.06, sd * 0.33, 1.42, 0.4, M); box(0.07, 0.05, 0.07, sd * 0.24, 1.47, 0.46, M2); }
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) box(0.08 - k * 0.02, 0.07, 0.08 - k * 0.02, sd * (0.27 + k * 0.03), CROWN - 0.06 + k * 0.07, 0.18, 0x8a9aa0);
      break;
    }
    case 'Obito Mask': box(0.6, 0.62, 0.06, 0, 1.4, 0.44, 0xff8a2a); lit(0.08, 0.08, 0.03, 0.15, 1.44, 0.48, 0x15151a); break;
    case 'Hanya Mask': {
      // an oni: a red face with heavy brows, white eyes and black pupils, white fangs and red horns
      const R = 0xd8283a, R2 = 0xa8182c;
      box(0.66, 0.6, 0.08, 0, 1.38, 0.44, R);
      for (const sd of [-1, 1]) {
        box(0.24, 0.07, 0.05, sd * 0.15, 1.53, 0.49, R2, 0, 0, sd * 0.25);
        box(0.13, 0.09, 0.03, sd * 0.15, 1.45, 0.49, 0xffffff); box(0.05, 0.05, 0.02, sd * 0.14, 1.45, 0.505, 0x14080a);
        box(0.05, 0.11, 0.04, sd * 0.14, 1.21, 0.49, 0xfff4e0);
        for (let k = 0; k < 4; k++) box(0.1 - k * 0.02, 0.09, 0.1 - k * 0.02, sd * (0.25 + k * 0.04), CROWN - 0.02 + k * 0.08, 0.26 - k * 0.03, R2);
      }
      box(0.36, 0.06, 0.04, 0, 1.26, 0.49, 0x5a0a14); box(0.12, 0.08, 0.05, 0, 1.36, 0.5, R2);
      break;
    }
  }
  // eyes: pairs of boxes over the eye slits (s = -1 left, 1 right)
  const pair = (fn) => [-1, 1].forEach(fn);
  const lens = (w, h, c, glowing) => pair((s) => (glowing ? lit : box)(w, h, 0.04, s * EYE.x, EYE.y, EYE.z + 0.02, c));
  const goggles = (frame, l, glowing) => { ring(0.44, EYE.y + 0.03, 16, 0.2, 0.08, 0.05, frame); pair((s) => { box(0.24, 0.17, 0.05, s * EYE.x, EYE.y + 0.02, EYE.z + 0.04, frame); (glowing ? lit : box)(0.19, 0.12, 0.03, s * EYE.x, EYE.y + 0.02, EYE.z + 0.07, l); }); };
  switch (look.eyes) {
    case 'Money Signs': pair((s) => { lit(0.04, 0.12, 0.03, s * EYE.x, EYE.y, EYE.z + 0.03, 0x5aff8a); lit(0.1, 0.03, 0.03, s * EYE.x, EYE.y + 0.03, EYE.z + 0.03, 0x5aff8a); lit(0.1, 0.03, 0.03, s * EYE.x, EYE.y - 0.03, EYE.z + 0.03, 0x5aff8a); }); break;
    case 'Green Laser': lens(0.13, 0.07, 0x5aff6a, true); pair((s) => lit(0.018, 0.018, 1.3, s * EYE.x, EYE.y, EYE.z + 0.7, 0x5aff6a)); break;
    case 'Ice Laser': lens(0.13, 0.07, 0x8ae8ff, true); pair((s) => lit(0.018, 0.018, 1.3, s * EYE.x, EYE.y, EYE.z + 0.7, 0x8ae8ff)); break;
    case 'Blank White': lens(0.15, 0.08, 0xffffff, true); break;
    case 'Bloodshot': lens(0.14, 0.07, 0xffc8c8, false); pair((s) => box(0.05, 0.05, 0.02, s * (EYE.x - 0.01), EYE.y, EYE.z + 0.045, 0xc81a2a)); break;
    case 'Eye Patch': box(0.17, 0.15, 0.05, EYE.x, EYE.y + 0.01, EYE.z + 0.03, 0x15151a); ring(0.44, EYE.y + 0.1, 16, 0.2, 0.03, 0.04, 0x15151a); break;
    case 'Snow Goggles': goggles(0x2a2e38, 0xff9a2a, false); break;
    case 'Lofi Snow Goggles': goggles(0xf4f6fa, 0x4aa8ff, false); break;
    case 'Clout Goggles': pair((s) => { box(0.22, 0.16, 0.05, s * EYE.x, EYE.y + 0.01, EYE.z + 0.05, 0xffffff); box(0.16, 0.1, 0.03, s * EYE.x, EYE.y + 0.01, EYE.z + 0.08, 0x15151a); }); break;
    case 'Cyclops Glasses': box(0.5, 0.12, 0.05, 0, EYE.y + 0.01, EYE.z + 0.05, 0x2a2e38); lit(0.44, 0.06, 0.03, 0, EYE.y + 0.01, EYE.z + 0.08, 0xff3a4a); break;
    case 'Cosmic': lens(0.13, 0.08, 0xb48aff, true); break;
    case 'Matrix Code': lens(0.13, 0.08, 0x3aff6a, true); break;
    case 'SMPTE Color Bar': pair((s) => [0xffffff, 0xffff3a, 0x3affff, 0x3aff3a, 0xff3aff, 0xff3a3a].forEach((c, k) => lit(0.025, 0.08, 0.03, s * EYE.x - 0.0625 + k * 0.025, EYE.y, EYE.z + 0.03, c))); break;
    case 'Sharingan': lens(0.12, 0.08, 0xff2a3a, true); break;
    case 'Mandala': lens(0.12, 0.08, 0xffaa3a, true); break;
    case 'Third eye': lit(0.08, 0.1, 0.03, 0, EYE.y + 0.16, EYE.z + 0.06, 0xb48aff); break;
    case 'DBZ Scouter': box(0.05, 0.2, 0.08, 0.38, EYE.y, 0.2, 0xd6dbe4); lit(0.18, 0.12, 0.02, EYE.x + 0.06, EYE.y + 0.02, EYE.z + 0.06, 0x5aff6a); break;
  }
  switch (look.mouth) {
    case 'Cigar': box(0.05, 0.05, 0.22, 0.12, MOUTH_Y, 0.5, 0x7a4a26, 0, 0.35); lit(0.055, 0.055, 0.04, 0.16, MOUTH_Y, 0.61, 0xff6a2a); break;
    case 'Ice Breath': for (const [x, y, z, s] of [[0, 0, 0.56, 0.08], [0.03, 0.03, 0.66, 0.1], [-0.02, 0.02, 0.78, 0.12]]) lit(s, s, s, x, MOUTH_Y + y, z, 0xb8f4ff); break;
    case 'Grillz': for (let k = -2; k <= 2; k++) lit(0.05, 0.04, 0.03, k * 0.055, MOUTH_Y - 0.01, 0.46, k % 2 ? 0xbff4ff : 0xeafcff); break; // iced out, as drawn
    case 'Bone Mouth': box(0.32, 0.04, 0.04, 0, MOUTH_Y, 0.48, 0xf4f0e6); for (const s of [-1, 1]) box(0.07, 0.08, 0.05, s * 0.17, MOUTH_Y, 0.48, 0xf4f0e6); break;
    case 'Fish Mouth': box(0.04, 0.06, 0.16, 0.08, MOUTH_Y - 0.02, 0.52, 0x4aa8d8); box(0.04, 0.1, 0.05, 0.08, MOUTH_Y - 0.02, 0.62, 0x4aa8d8); break;
    case 'Zipper': box(0.3, 0.03, 0.03, 0, MOUTH_Y, 0.46, 0x9aa0aa); box(0.04, 0.06, 0.03, 0.17, MOUTH_Y - 0.03, 0.47, 0xd6dbe4); break;
  }
  // outfit props: chains, a tie, a fanny pack, a snowboard on his back
  const o = look.noProp ? null : OUTFIT[look.acc]; // (a statue can wear the shirt without its little prop)
  switch (o?.[4]) {
    case 'chain': ring(0.36, 1.1, 18, 0.07, 0.05, 0.05, 0xffc83a, box, 0.04); solid.splice(-18, 18, ...solid.slice(-18).map((p) => (p[4] = 1.1 - Math.max(0, Math.cos(p[8])) * 0.22, p))); lit(0.1, 0.12, 0.04, 0, 0.86, 0.4, 0xffd25a); break;
    case 'bones': ring(0.36, 1.1, 14, 0.05, 0.09, 0.05, 0xf4f0e6, box, 0.04); solid.splice(-14, 14, ...solid.slice(-14).map((p) => (p[4] = 1.1 - Math.max(0, Math.cos(p[8])) * 0.18, p))); break;
    case 'penrose': ring(0.36, 1.1, 18, 0.06, 0.04, 0.05, 0xffc83a, box, 0.04); solid.splice(-18, 18, ...solid.slice(-18).map((p) => (p[4] = 1.1 - Math.max(0, Math.cos(p[8])) * 0.22, p))); for (const [x, y, r] of [[0, 0.95, 0], [-0.05, 0.86, 1.05], [0.05, 0.86, -1.05]]) lit(0.11, 0.03, 0.03, x, y, 0.41, 0xffd25a, 0, 0, r); break;
    case 'tie': box(0.1, 0.32, 0.03, 0, 0.92, 0.38, 0xd8283a); box(0.16, 0.08, 0.03, 0, 1.08, 0.37, 0xf4f6fa); break;
    case 'bow': box(0.18, 0.07, 0.03, 0, 1.06, 0.38, 0x15151a); box(0.08, 0.32, 0.02, 0, 0.88, 0.375, 0xf4f6fa); break;
    case 'heart': lit(0.14, 0.08, 0.03, 0, 0.94, 0.38, 0xff3a5a); lit(0.08, 0.06, 0.03, 0, 0.88, 0.38, 0xff3a5a); break;
    case 'hood': box(0.7, 0.16, 0.24, 0, 1.12, -0.32, 0x2a5ab0); break;
    case 'fanny': box(0.36, 0.16, 0.12, 0, 0.56, 0.4, 0x2a2e38); ring(0.38, 0.6, 16, 0.16, 0.04, 0.04, 0x15151a, box, 0); break;
    case 'board': box(0.3, 1.3, 0.05, 0, 0.9, -0.42, 0x3a78e0, 0, 0, 0.5); box(0.32, 0.2, 0.06, 0.12, 1.1, -0.43, 0xffffff, 0, 0, 0.5); break;
    case 'wings':
      // two wings, each a fan of feathers spreading from the shoulder blade and swept back, the longest in the middle,
      // with a shorter, paler layer in front so the wing has depth
      for (const sd of [-1, 1]) for (const [layer, k, zf, c1, c2] of [[0, 1, -0.5, 0xffffff, 0xe6ecf5], [1, 0.62, -0.44, 0xf6f9fd, 0xf6f9fd]]) {
        const angs = [1.1, 0.82, 0.54, 0.26, -0.02, -0.3], lens = [0.6, 0.76, 0.84, 0.8, 0.7, 0.56], ry = -sd * 0.38;
        angs.forEach((a, f) => {
          const L = lens[f] * k, ox = 0.3 + Math.cos(a) * L / 2, oy = 1.28 + Math.sin(a) * L / 2;
          box(L * 0.92, 0.21 - layer * 0.04, 0.06, sd * ox * Math.cos(ry * sd), oy, zf - ox * Math.abs(Math.sin(ry)), f % 2 ? c2 : c1, 0, ry, sd * a);
        });
      }
      break;
  }

  const inst = (list, mat) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Pv = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    list.forEach(([w, h, d, x, y, z, c, rx, ry, rz], i) => {
      m.setMatrixAt(i, M.compose(Pv.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(w, h, d)));
      m.setColorAt(i, C.set(c));
    });
    m.castShadow = !mat.isMeshBasicMaterial;
    return m;
  };
  const s = inst(solid, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, flatShading: true }));
  const l = inst(glow, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  if (s) g.add(s);
  if (l) g.add(l);
  g.userData.hasHat = look.gear !== 'None';
  return g;
}

// the spinning and bobbing bits of a gear group
export function animateGear(g, t) {
  const sp = g?.userData.spin;
  if (!sp || !sp.children.length) return;
  if (sp.userData.spinner) sp.children.forEach((c, i) => (c.rotation.y = t * 9 + i * Math.PI / 2));
  else sp.position.y = Math.sin(t * 1.4) * 0.04; // the storm cloud drifts
}

// ---------------------------------------------------------------- the wearer
// Dresses the player's Lofi in the Den (ctx.lofiLod) and, through
// ctx.dressLofi(root), the Lofi models the rides load, all from one set of
// uniforms, so one change of yeti reaches every one of them.
export function createLook(ctx) {
  const { THREE } = ctx;
  const U = lookUniforms(THREE);
  const dress = (root) => root.traverse((o) => { if (o.isMesh && o.material?.vertexColors) dressMaterial(o.material, U); });
  dress(ctx.lofiLod);
  let look = null;
  const worn = new Map(); // root -> its gear group
  const fit = (root) => {
    worn.get(root)?.removeFromParent();
    const g = look && !(look.model && root === ctx.lofiLod) ? buildGear(THREE, look) : new THREE.Group(); // (a body of its own brings its own crown)
    root.add(g);
    worn.set(root, g);
  };
  fit(ctx.lofiLod);
  // a ride's Lofi: same colours and gear (it is removed with the ride)
  const top = (o) => { while (o.parent) o = o.parent; return o; };
  const prune = () => { for (const r of worn.keys()) if (r !== ctx.lofiLod && !top(r).isScene) worn.delete(r); }; // rides that have closed
  ctx.dressLofi = (root) => { prune(); dress(root); fit(root); return root; };

  return {
    get look() { return look; },
    get hasHat() { return !!look && look.gear !== 'None'; },
    code: () => encode(look),
    set(next) {
      look = next || null;
      ctx.lofiModel?.(look?.model || null);
      setUniforms(U, look);
      prune();
      for (const root of [...worn.keys()]) fit(root);
    },
    update(t) {
      U.uLookT.value = t;
      const g = worn.get(ctx.lofiLod);
      g.visible = !ctx.isFpp();
      for (const gr of worn.values()) animateGear(gr, t);
    },
  };
}

// A Lofi model that isn't the player (a statue, a mascot) wearing a fixed look:
// its own copy of the materials and its own uniforms, so the player's yeti never shows on it.
export function dressFigure(THREE, root, look, key = 'figure') {
  const U = lookUniforms(THREE);
  root.traverse((o) => { if (o.isMesh && o.material?.vertexColors) { const m = o.material.clone(); m.userData = {}; o.material = dressMaterial(m, U, key); } }); // (a clone carries the player's 'dressed' mark)
  setUniforms(U, look);
  const gear = buildGear(THREE, look);
  root.add(gear);
  return { U, gear, update: (t) => { U.uLookT.value = t; animateGear(gear, t); } };
}

