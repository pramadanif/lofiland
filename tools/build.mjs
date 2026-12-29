// Generates the GLB assets into public/models.
//   node tools/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { meshGrid, writeGLB } from './voxel.mjs';
import { buildAnchor, buildGuardian, buildLofiTagged, buildNpc, buildSanta, buildStudent, LOFI_RES } from './lofi.mjs';
import { buildBellTower, buildCamera, buildCrown, buildFiveOrders, buildGatehouse, buildHall, buildLibrary, buildRange, buildRoom, buildSheldonian, CROWNS, GATE_VOXEL, UNI_FINE, UNI_VOXEL } from './university.mjs';
import { buildHabitat, CLIFF_VOXEL, HABITAT_VOXEL } from './habitat.mjs';
import { buildWheel, WHEEL_VOXEL } from './wheel.mjs';
import { buildWalrus } from './walrus.mjs';
import { buildDoor, buildHanger, buildWardrobe, WARD_VOXEL } from './wardrobe.mjs';
import { buildDesert, DESERT_SAND_VOXEL, DESERT_VOXEL, DESERT_PEOPLE_VOXEL } from './desert.mjs';
import { BAY, RAIL, BILLBOARD, BUNTING, CABINS, CAVES, DISTRICT, FLAKES, GAMES, WHEEL, HILL_VOXEL, PENGUINS, VALLEY, CAVE, CLIFF_Z, COASTER, DROPS, SANTA, GRANDSTAND, KIT, LANDS, LOFI, LOFIMON, MAPS, NPCS, UNIVERSITY, WARDROBE, PATHS, PLAZA, PROPS, RACE, RACERS, RING, SCOREBOARD, SIGNS, STATION, WELL, WORLD_HALF, ZONES } from './layout.mjs';

export const VOXEL = 0.025;
// voxel-art shading for the characters: undersides dark, sides slightly
const CHAR_SHADE = [0.88, 0.88, 1, 0.62, 0.95, 0.85];

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models');
mkdirSync(out, { recursive: true });

const save = (file, meshes) => {
  const glb = writeGLB(meshes);
  writeFileSync(join(out, file), glb);
  console.log(`${file}: ${(glb.byteLength / 1024 / 1024).toFixed(2)} MB`);
};

const only = process.argv[2];

if (!only || only === 'lofi') {
  // vertex alpha tags fur, body, legs and face, so the game can dress him as a Mystic Yeti
  const lofi = buildLofiTagged();
  console.log(`lofi voxels: ${lofi.size}`);
  save('lofi.glb', [{ name: 'Lofi', mesh: meshGrid(lofi, { scale: VOXEL / LOFI_RES, cavity: 6, cavityStrength: 0.5, greedy: true, faceShade: CHAR_SHADE }), material: { roughness: 0.8 } }]);
  // a lighter copy for when the camera is more than a few metres away
  const FAR_RES = 0.7;
  save('lofi_far.glb', [{ name: 'Lofi', mesh: meshGrid(buildLofiTagged(FAR_RES), { scale: VOXEL / FAR_RES, cavity: 4, cavityStrength: 0.5, greedy: true, faceShade: CHAR_SHADE }), material: { roughness: 0.8 } }]);
}

if (!only || only === 'santa') {
  // the plaza statue: shown 3x life size, so a medium resolution is plenty
  const SANTA_RES = 1;
  save('lofi_santa.glb', [{ name: 'SantaLofi', mesh: meshGrid(buildSanta(SANTA_RES), { scale: VOXEL / SANTA_RES, cavity: 6, cavityStrength: 0.5, greedy: true, faceShade: CHAR_SHADE }), material: { roughness: 0.7 } }]);
}

if (!only || only === 'guardian') {
  // the Guardian Lofi statue in the Lofi Big Top (shown at 1.6x)
  const RES = 1;
  save('lofi_guardian.glb', [{ name: 'GuardianLofi', mesh: meshGrid(buildGuardian(RES), { scale: VOXEL / RES, cavity: 6, cavityStrength: 0.5, greedy: true, faceShade: CHAR_SHADE }), material: { roughness: 0.5 } }]);
}

if (!only || only === 'anchor') {
  // the LOFI NEWS 24 anchor in the prologue: Lofi in a suit
  save('lofi_anchor.glb', [{ name: 'Lofi', mesh: meshGrid(buildAnchor(LOFI_RES), { scale: VOXEL / LOFI_RES, cavity: 6, cavityStrength: 0.5, greedy: true, faceShade: CHAR_SHADE }), material: { roughness: 0.75 } }]);
}

if (!only || only === 'walrus') {
  // the Walrus, Lofi's fishing buddy in the Walrus Fishing ride
  const RES = 1;
  save('walrus.glb', [{ name: 'Walrus', mesh: meshGrid(buildWalrus(RES), { scale: VOXEL / RES, cavity: 5, cavityStrength: 0.45, greedy: true, faceShade: CHAR_SHADE }), material: { roughness: 0.75 } }]);
}

if (!only || only === 'npc') {
  // Lofi's friends: one plain and one with a Santa hat and scarf, at a lower
  // resolution (they are always further from the camera than Lofi)
  const NPC_RES = 0.5;
  for (const [file, hat] of [['npc.glb', false], ['npc_hat.glb', true]]) {
    const g = buildNpc(NPC_RES, { hat });
    save(file, [{ name: 'Npc', mesh: meshGrid(g, { scale: VOXEL / NPC_RES, greedy: true, faceShade: CHAR_SHADE }), material: { roughness: 0.85 } }]);
  }
}

if (!only || only === 'wheel') {
  // the Glow Wheel: frame, turning wheel + lights, one cabin (see tools/wheel.mjs)
  const { wheel, lights, frame, gondola } = buildWheel();
  console.log(`wheel voxels: wheel ${wheel.size}, frame ${frame.size}, cabin ${gondola.size}, lights ${lights.size}`);
  const shade = [0.9, 0.9, 1, 0.65, 0.96, 0.86];
  save('wheel.glb', [
    { name: 'Frame', mesh: meshGrid(frame, { scale: WHEEL_VOXEL, cavity: 3, cavityStrength: 0.4, greedy: true, faceShade: shade, skipFace: (x, y, z, n) => n[1] === -1 && y === 0 }), material: { roughness: 0.8 } },
    { name: 'Wheel', mesh: meshGrid(wheel, { scale: WHEEL_VOXEL, cavity: 2, cavityStrength: 0.35, greedy: true, faceShade: shade }), material: { roughness: 0.7 } },
    { name: 'WheelLights', mesh: meshGrid(lights, { scale: WHEEL_VOXEL, ao: false, occluders: wheel }), material: { unlit: true } },
    { name: 'Gondola', mesh: meshGrid(gondola, { scale: WHEEL_VOXEL, cavity: 2, cavityStrength: 0.35, greedy: true, faceShade: shade }), material: { roughness: 0.75 } },
  ]);
}

if (!only || only === 'desert') {
  // the Water Express's desert: sand and mesas at the hills' voxel, Umerkot and the village at 12.5 cm
  const { sand, indoGround, props, people, figs } = buildDesert();
  console.log(`desert voxels: sand ${sand.size}, things ${props.size}, pots ${people.size}, ${figs.length} residents`);
  save('desert.glb', [
    { name: 'Sand', mesh: meshGrid(sand, { scale: DESERT_SAND_VOXEL, cavity: 2, cavityStrength: 0.35, skipFace: (x, y, z, n) => n[1] === -1, greedy: true, faceShade: [0.9, 0.9, 1, 0.6, 0.97, 0.84] }), material: { roughness: 0.95 } },
    { name: 'IndoGround', mesh: meshGrid(indoGround, { scale: DESERT_SAND_VOXEL, cavity: 2, cavityStrength: 0.35, skipFace: (x, y, z, n) => n[1] === -1, greedy: true, faceShade: [0.9, 0.9, 1, 0.6, 0.97, 0.84] }), material: { roughness: 0.95 } },
    { name: 'Things', mesh: meshGrid(props, { scale: DESERT_VOXEL, cavity: 3, cavityStrength: 0.45, greedy: true, faceShade: [0.92, 0.92, 1, 0.62, 0.97, 0.86] }), material: { roughness: 0.85 } },
    { name: 'People', mesh: meshGrid(people, { scale: DESERT_PEOPLE_VOXEL, cavity: 2, cavityStrength: 0.3, greedy: true, faceShade: [0.92, 0.92, 1, 0.62, 0.97, 0.86] }), material: { roughness: 0.8 } },
    // the residents who move, one mesh per pose (Fig<i>_<pose>), each at its own origin; desert-people.json says where
    // they stand and how they move
    ...figs.flatMap((f, i) => f.grids.map((gr, k) => ({ name: `Fig${i}_${k}`, mesh: meshGrid(gr, { scale: DESERT_PEOPLE_VOXEL, cavity: 2, cavityStrength: 0.3, greedy: true, faceShade: [0.92, 0.92, 1, 0.62, 0.97, 0.86] }), material: { roughness: 0.8 } }))),
  ]);
  writeFileSync(join(out, 'desert-people.json'), JSON.stringify(figs.map(({ x, z, face, poses, move }) => ({ x, z, face, poses, move }))));
}

const STONE = [0.93, 0.9, 1, 0.66, 1, 0.84]; // the campus: the sun comes from the south-west
if (!only || only === 'wardrobe') {
  // the Mystic Wardrobe's house: the wardrobe, what glows in it, its two doors and the hanger on top (tools/wardrobe.mjs)
  const { body, lit } = buildWardrobe(), shade = [0.86, 0.86, 1, 0.6, 1, 0.8], o = { scale: WARD_VOXEL, greedy: true, faceShade: shade };
  const m = (name, grid, material = { roughness: 0.6 }, opt = {}) => ({ name, mesh: meshGrid(grid, { ...o, cavity: 3, cavityStrength: 0.4, ...opt }), material });
  const plain = { ao: false, cavity: 0, faceShade: null };
  save('wardrobe.glb', [m('Body', body, { roughness: 0.6 }, { skipFace: (x, y, z, n) => n[1] === -1 && y === 0 }), m('Lit', lit, { unlit: true }, { ...plain, occluders: body }), m('DoorL', buildDoor(false)), m('DoorR', buildDoor(true)), m('Hanger', buildHanger(), { roughness: 0.35 })]);
}

if (!only || only === 'university') {
  const parts = [];
  const add = (name, b, { scale = UNI_VOXEL, cavity = 3, shade = STONE, rough = 0.92 } = {}) => {
    parts.push({ name, mesh: meshGrid(b.g, { scale, cavity, cavityStrength: 0.4, occluders: b.lit.size ? b.lit : null, skipFace: b.skip, greedy: true, faceShade: shade }), material: { roughness: rough } });
    if (b.lit.size) parts.push({ name: `${name}Lit`, mesh: meshGrid(b.lit, { scale, ao: false, occluders: b.g, greedy: true }), material: { unlit: true } });
    console.log(`  ${name}: ${b.g.size} voxels, ${parts.slice(b.lit.size ? -2 : -1).reduce((a, p) => a + p.mesh.indices.length / 3, 0)} tris`);
  };
  const near = { shade: [0.95, 0.95, 1, 0.7, 1, 0.9] };
  add('Hall', buildHall(), near);
  CROWNS.forEach((_, i) => add(`Crown${i}`, buildCrown(i), { cavity: 2 }));
  add('Camera', buildCamera());
  add('Sheldonian', buildSheldonian());
  add('FiveOrders', buildFiveOrders());
  add('BellTower', buildBellTower());
  add('Range', buildRange(), near);
  for (let i = 0; i < 10; i++) add(`Room${i}`, buildRoom(i), { scale: UNI_FINE, cavity: 2, rough: 0.75, ...near });
  add('Library', buildLibrary(), { scale: UNI_FINE, cavity: 2, rough: 0.75, ...near });
  const packed = gzipSync(writeGLB(parts), { level: 9 }); // 20 MB of voxels, 5 packed: the game unpacks it (world.js)
  writeFileSync(join(out, 'university.glbz'), packed);
  console.log(`university.glbz: ${(packed.length / 1024 / 1024).toFixed(2)} MB`);
  parts.length = 0;
  add('Gate', buildGatehouse(), { scale: GATE_VOXEL, ...near });
  save('university_gate.glb', parts);
}

if (!only || only === 'students') {
  for (const kind of ['grad', 'casual', 'lab']) for (const [suffix, S] of [['', 0.8], ['_far', 0.42]]) {
    const mesh = meshGrid(buildStudent(kind, S), { scale: VOXEL / S, cavity: S > 0.6 ? 4 : 2, cavityStrength: 0.5, greedy: true, faceShade: CHAR_SHADE });
    console.log(`student ${kind}${suffix}: ${mesh.indices.length / 3} tris`);
    save(`student_${kind}${suffix}.glb`, [{ name: 'Student', mesh, material: { roughness: 0.85 } }]);
  }
}

if (!only || only === 'habitat') {
  const { cliff, ice, solid, lights, hills, cliffHidden, treeHidden, anchors } = buildHabitat();
  console.log(`habitat voxels: cliff ${cliff.size}, hills ${hills.size}, tree ${solid.size} (+${ice.size} ice, ${lights.size} lights)`);
  save('habitat.glb', [
    { name: 'Hills', mesh: meshGrid(hills, { scale: HILL_VOXEL, cavity: 2, cavityStrength: 0.35, skipFace: (x, y, z, n) => n[1] === -1, greedy: true, faceShade: [0.9, 0.9, 1, 0.6, 0.97, 0.84] }), material: { roughness: 0.95 } },
    { name: 'Cliff', mesh: meshGrid(cliff, { scale: CLIFF_VOXEL, cavity: 3, cavityStrength: 0.4, occluders: ice, skipFace: cliffHidden, greedy: true }), material: { roughness: 0.92 } },
    { name: 'Ice', mesh: meshGrid(ice, { scale: CLIFF_VOXEL, occluders: cliff, greedy: true }), material: { roughness: 0.18 } },
    { name: 'Tree', mesh: meshGrid(solid, { scale: HABITAT_VOXEL, cavity: 4, cavityStrength: 0.45, skipFace: treeHidden, greedy: true }), material: { roughness: 0.9 } },
    { name: 'FairyLights', mesh: meshGrid(lights, { scale: HABITAT_VOXEL, ao: false, occluders: solid }), material: { unlit: true } },
  ]);
  // the world layout the viewer draws (ground, paths, props) plus anchor
  // points for its dynamic lights, all in metres
  const world = { worldHalf: WORLD_HALF, plaza: PLAZA, ring: RING, lofi: LOFI, maps: MAPS, paths: PATHS, zones: ZONES, lands: LANDS, cabins: CABINS, drops: DROPS, penguins: PENGUINS, valley: VALLEY, flakes: FLAKES, games: GAMES, wheel: WHEEL, anchors, props: PROPS, bunting: BUNTING, npcs: NPCS, signs: SIGNS, billboard: BILLBOARD, well: WELL,
    district: DISTRICT, caves: CAVES, race: RACE, racers: RACERS, grandstand: GRANDSTAND, scoreboard: SCOREBOARD, station: STATION, rail: RAIL, bay: BAY, coaster: COASTER, kit: KIT, santa: SANTA, cave: CAVE, cliffZ: CLIFF_Z, university: UNIVERSITY, wardrobe: WARDROBE, lofimon: LOFIMON };
  writeFileSync(join(out, 'world.json'), JSON.stringify(world, null, 1));
  console.log(`world: ${PROPS.length} props, ${NPCS.length} npcs, ${BUNTING.length} bunting strings`);
}
