# Lofi's Winter Den

A voxel Christmas scene on three.js starring Lofi the Yeti, for CLAY Hackathon III.

## Run

```sh
npm run build   # regenerate the GLBs, then copy vendor props + audio (needs ffmpeg)
npm run dev     # serve the folder, then open http://localhost:5173
```

`npm run build` expects the third-party packs from PLAN.md §4 in `assets/vendor/`.
`npm run build:lofi` and `npm run build:habitat` only regenerate our own GLBs.

- `index.html`: the Christmas habitat on a winter morning: 20 colourful Lofi friends walking, skating, throwing snowballs and hanging out; bunting, robins, chimney smoke, GPU snowfall, twinkling tree lights and lofi music with a ♪ toggle. Props and friends are instanced (about 150 draw calls per frame including shadows and bloom). Add `?stats` to the URL to see draw calls and triangles.
- Festival grounds south of the gate: a sleigh race between four Lofi friends round a fenced stadium with a grandstand and live scoreboard, and the Avalanche roller coaster built from the Kenney Coaster Kit, with Lofi friends riding it.
- `preview.html`: Lofi from the four reference-sheet angles (`?view=face` for a close-up).

## Assets

| File | What |
|---|---|
| `public/models/lofi.glb` | Lofi, ~150 voxels tall, 1.9 m. Faces +z, feet at y = 0. |
| `public/models/habitat.glb` | The terraced ice cliff with Lofi's cave, and the community Christmas tree. Meshes: `Cliff` (0.2 m voxels), `Ice`, `Tree` (0.1 m), `FairyLights` (unlit, meant for bloom). |
| `public/models/npc.glb`, `npc_hat.glb` | Lofi's friends (the Flurry): a low-res Lofi, plain and with a Santa hat and scarf. Vertex alpha tags fur / face / accessory voxels so the viewer recolours each instance. |
| `public/models/world.json` | The layout the viewer draws: plaza, paths, zones, every prop placement and light anchors, in metres. |
| `public/models/kenney/` | Kenney Coaster Kit pieces (track, supports, cars, station, stalls), copied by `tools/vendor.mjs`. |
| `public/models/props/` | CC0 props (ZaddyFi winter pack, Makovice Cold Biome), copied by `tools/vendor.mjs`. |
| `public/audio/` | Music and SFX converted to MP3 by `tools/vendor.mjs`; see `SOURCES.txt` and `CREDITS.md`. |

Both GLBs are generated procedurally by `tools/` and use `KHR_mesh_quantization`, which three.js `GLTFLoader` supports out of the box. Lighting AO is baked into the vertex colours. Serve the files with gzip or brotli: they compress about 4×.

- `tools/voxel.mjs`: voxel grid, noise, AO mesher with greedy merging, GLB writer.
- `tools/lofi.mjs`: the character. The face layout, the proportions and the palette were measured from the reference sheet.
- `tools/layout.mjs`: the world layout (flat valley, round plaza, four straight paths, one zone at the end of each) and where every vendor prop stands.
- `tools/habitat.mjs`: the ice cliff with the cave, and the community Christmas tree.
- `tools/vendor.mjs`: copies the vendor models the scene uses and converts the audio.
