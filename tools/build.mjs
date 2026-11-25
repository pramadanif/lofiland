// Generates the GLB assets into public/models.
//   node tools/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { meshGrid, writeGLB } from './voxel.mjs';
import { buildLofi, buildNpc, LOFI_RES } from './lofi.mjs';
import { buildHabitat, CLIFF_VOXEL, HABITAT_VOXEL } from './habitat.mjs';
import { BILLBOARD, BUNTING, COASTER, GRANDSTAND, KIT, LOFI, NPCS, PATHS, PLAZA, PROPS, RACE, RACERS, SCOREBOARD, SIGNS, STATION, WELL, WORLD_HALF, ZONES } from './layout.mjs';

export const VOXEL = 0.025; // metres per voxel -> Lofi stands ~1.9 m tall

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models');
mkdirSync(out, { recursive: true });

const save = (file, meshes) => {
  const glb = writeGLB(meshes);
  writeFileSync(join(out, file), glb);
  console.log(`${file}: ${(glb.byteLength / 1024 / 1024).toFixed(2)} MB`);
};

const only = process.argv[2];

if (!only || only === 'lofi') {
  const lofi = buildLofi();
  console.log(`lofi voxels: ${lofi.size}`);
  save('lofi.glb', [{ name: 'Lofi', mesh: meshGrid(lofi, { scale: VOXEL / LOFI_RES, cavity: 9, cavityStrength: 0.5, greedy: true }), material: { roughness: 0.8 } }]);
  // a lighter copy for when the camera is more than a few metres away
  const FAR_RES = 0.9;
  save('lofi_far.glb', [{ name: 'Lofi', mesh: meshGrid(buildLofi(FAR_RES), { scale: VOXEL / FAR_RES, cavity: 5, cavityStrength: 0.5, greedy: true }), material: { roughness: 0.8 } }]);
}

if (!only || only === 'npc') {
  // Lofi's friends: one plain and one with a Santa hat and scarf, at a lower
  // resolution (they are always further from the camera than Lofi)
  const NPC_RES = 0.5;
  for (const [file, hat] of [['npc.glb', false], ['npc_hat.glb', true]]) {
    const g = buildNpc(NPC_RES, { hat });
    save(file, [{ name: 'Npc', mesh: meshGrid(g, { scale: VOXEL / NPC_RES, greedy: true }), material: { roughness: 0.85 } }]);
  }
}

if (!only || only === 'habitat') {
  const { cliff, ice, solid, lights, cliffHidden, treeHidden, anchors } = buildHabitat();
  console.log(`habitat voxels: cliff ${cliff.size}, tree ${solid.size} (+${ice.size} ice, ${lights.size} lights)`);
  save('habitat.glb', [
    { name: 'Cliff', mesh: meshGrid(cliff, { scale: CLIFF_VOXEL, cavity: 3, cavityStrength: 0.4, occluders: ice, skipFace: cliffHidden, greedy: true }), material: { roughness: 0.92 } },
    { name: 'Ice', mesh: meshGrid(ice, { scale: CLIFF_VOXEL, occluders: cliff, greedy: true }), material: { roughness: 0.18 } },
    { name: 'Tree', mesh: meshGrid(solid, { scale: HABITAT_VOXEL, cavity: 4, cavityStrength: 0.45, skipFace: treeHidden, greedy: true }), material: { roughness: 0.9 } },
    { name: 'FairyLights', mesh: meshGrid(lights, { scale: HABITAT_VOXEL, ao: false, occluders: solid }), material: { unlit: true } },
  ]);
  // the world layout the viewer draws (ground, paths, props) plus anchor
  // points for its dynamic lights, all in metres
  const world = { worldHalf: WORLD_HALF, plaza: PLAZA, lofi: LOFI, paths: PATHS, zones: ZONES, anchors, props: PROPS, bunting: BUNTING, npcs: NPCS, signs: SIGNS, billboard: BILLBOARD, well: WELL,
    race: RACE, racers: RACERS, grandstand: GRANDSTAND, scoreboard: SCOREBOARD, station: STATION, coaster: COASTER, kit: KIT };
  writeFileSync(join(out, 'world.json'), JSON.stringify(world, null, 1));
  console.log(`world: ${PROPS.length} props, ${NPCS.length} npcs, ${BUNTING.length} bunting strings`);
}
