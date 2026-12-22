// Copies the third-party assets the game actually uses from assets/vendor
// (raw itch.io downloads, git-ignored) into public/, converting audio to MP3
// so it plays everywhere including iOS Safari. Needs ffmpeg on PATH.
//   node tools/vendor.mjs        (run after tools/build.mjs)
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(root, 'assets', 'vendor');
const props = join(root, 'public', 'models', 'props');
const audio = join(root, 'public', 'audio');
mkdirSync(props, { recursive: true });
mkdirSync(audio, { recursive: true });

const need = (path) => {
  if (!existsSync(path)) throw new Error(`missing ${path}: download the packs listed in CREDITS.md first`);
  return path;
};

// ---------------------------------------------------------------- models
const ZADDY = join(vendor, 'zaddyfi-winter-holidays', 'Voxel_Christmas_Winter_Holidays', 'GLB');
const COLD = join(vendor, 'makovice-cold-biome', 'ColdBiomFree');
const COLD_DIRS = { MediumStone: 'Stones', DecoratedStone: 'Stones', Icycle: 'Icycles', AliveBush: 'Bushes' };
const TOWN = join(vendor, 'zaddyfi-town-village', 'Voxel_Town_Village_Kit', 'GLB');
const townOut = join(root, 'public', 'models', 'town');
mkdirSync(townOut, { recursive: true });
const KENNEY = join(vendor, 'kenney-coaster-kit', 'Models', 'GLB format');
const kenneyOut = join(root, 'public', 'models', 'kenney');
mkdirSync(join(kenneyOut, 'Textures'), { recursive: true });

const world = JSON.parse(readFileSync(join(root, 'public', 'models', 'world.json'), 'utf8'));
const used = [...new Set(world.props.map((p) => p.model))].sort();
for (const model of used) {
  if (model.startsWith('tv:')) {
    copyFileSync(need(join(TOWN, `${model.slice(3)}.glb`)), join(townOut, `${model.slice(3)}.glb`));
  } else if (model.startsWith('kn:')) {
    copyFileSync(need(join(KENNEY, `${model.slice(3)}.glb`)), join(kenneyOut, `${model.slice(3)}.glb`));
  } else if (model.startsWith('cb:')) {
    // Makovice models are MagicaVoxel OBJ + MTL + palette PNG
    const name = model.slice(3);
    for (const ext of ['obj', 'mtl', 'png']) copyFileSync(need(join(COLD, COLD_DIRS[name], `${name}.${ext}`)), join(props, `${name}.${ext}`));
  } else {
    copyFileSync(need(join(ZADDY, `${model}.glb`)), join(props, `${model}.glb`));
  }
}
// the penguins are posed part by part, so the viewer loads the rig-ready file
const animalsOut = join(root, 'public', 'models', 'animals');
mkdirSync(animalsOut, { recursive: true });
copyFileSync(need(join(vendor, 'zaddyfi-animals', 'Voxel_Animals_Farm_Forest_Wild', 'GLB_Rigged', 'penguin.glb')), join(animalsOut, 'penguin.glb'));
// the coaster itself (track tiles, supports, cars) is placed by the viewer
for (const name of ['coaster-steel-track', 'support-small', 'coaster-train-front', 'coaster-train'])
  copyFileSync(need(join(KENNEY, `${name}.glb`)), join(kenneyOut, `${name}.glb`));
// Kenney's shared colour atlas, with the blue band shifted to Christmas red
execFileSync('python3', ['-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
px = im.load()
for y in range(256, 384):
    for x in range(320, 384):  # the blue swatches
        r, g, b = px[x, y]
        px[x, y] = (min(255, b + 30), int(g * 0.35), int(r * 0.45))
im.save(sys.argv[2])
`, need(join(KENNEY, 'Textures', 'colormap.png')), join(kenneyOut, 'Textures', 'colormap.png')]);
console.log(`props: ${used.length} models -> public/models/{props,town,kenney}`);

// ---------------------------------------------------------------- audio
const TRACKS = {
  // music
  'music-den.mp3': ['pghnerd-cozy-frequency/Cozy_Frequency_Vol_1/OGG/03_Watering_Can_Full_Loop.ogg', 128],
  'music-calm.mp3': ['pghnerd-cozy-frequency/Cozy_Frequency_Vol_1/OGG/04_Watering_Can_Lite_Loop.ogg', 128],
  'music-game.mp3': ['fablefly-its-snowtime/Its_Snowtime_OGG.ogg', 128],
  // jingles
  'sfx-start.mp3': ['spaceyyy-cozy-jingles/cozy-jingles/sfx/level-start-bright.wav', 96],
  'sfx-victory.mp3': ['spaceyyy-cozy-jingles/cozy-jingles/sfx/victory-bright.wav', 96],
  'sfx-item.mp3': ['spaceyyy-cozy-jingles/cozy-jingles/sfx/item-get-bright.wav', 96],
  'sfx-rare.mp3': ['spaceyyy-cozy-jingles/cozy-jingles/sfx/rare-item-bright.wav', 96],
  'sfx-timeup.mp3': ['spaceyyy-cozy-jingles/cozy-jingles/sfx/time-up-warm.wav', 96],
};
for (const [out, [src, kbps]] of Object.entries(TRACKS)) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', need(join(vendor, src)), '-codec:a', 'libmp3lame', '-b:a', `${kbps}k`, join(audio, out)]);
}
// UI clicks from the Crisp Cozy sampler: first file of the Buttons folder
const buttons = join(vendor, 'anipixels-crisp-cozy-free', 'CrispCozy_Sampler', 'OGG', 'Buttons');
const click = execFileSync('ls', [need(buttons)]).toString().split('\n').filter((f) => f.endsWith('.ogg'))[0];
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(buttons, click), '-codec:a', 'libmp3lame', '-b:a', '96k', join(audio, 'sfx-click.mp3')]);
writeFileSync(join(audio, 'SOURCES.txt'), Object.entries({ ...TRACKS, 'sfx-click.mp3': [`anipixels-crisp-cozy-free/.../Buttons/${click}`] }).map(([k, [v]]) => `${k} <- ${v}`).join('\n') + '\n');
console.log(`audio: ${Object.keys(TRACKS).length + 1} files -> public/audio`);
