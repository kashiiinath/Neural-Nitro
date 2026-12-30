# Asset rights and release review

**31 December 2026** · [Software and provenance report](../../THIRD_PARTY_LICENSES.md) · [Asset register](assets.csv) · [Local builds](outputs.csv)

The register includes individual files, byte-identical copies, embedded payloads and selected generators. Rows ending in a fragment such as `#prints` or `#generated` identify content inside a source file. A package can contain many of these items. An MIT grant for the code that draws or plays material does not establish a right to redistribute the material itself.

## Audio

All **124 MP3 paths** in the current game tree match upstream content by Git blob. There are 41 source files under `game/` and 83 packaged paths under `assets/`, including older copies. The upstream [credits and exclusions](https://github.com/takJohn/rolling-start/blob/db4df32cfb796802e8b62cd39ddedfba0e7f1125/README.md) and local [credit definitions](../../game/src/credits.ts) identify contributors and tools.

| Files and copies | Evidence | Action |
| --- | --- | --- |
| `game/src/{burn_the_sky,depart_lance,full_throttle,neon_empire,one_more_run,ready_to_roll,skybound,victory_lane,what_a_ride}.mp3` | Tak-John Cheung using Suno, according to the upstream credits | Obtain permission covering each recording, composition, edits, in-game use and distribution, or replace. |
| `game/src/time_over.mp3`, `game/src/finish_line.mp3` | Same credit. The upstream documentation describes a timeout edit and a finish fanfare. | Treat short edits and files in the effects directory as music for clearance. |
| `game/src/booth.mp3` and all 28 files in `game/voice/announcer/` | ElevenLabs is credited for announcer and crew voices. The booth is a voice bank. | Obtain recording and voice-use permissions for the intended uses. A service credit gives no transfer evidence. |
| `assets/A01-DOHlMvkE.mp3` | Matches the removed `game/voice/announcer/A01.mp3` and its upstream copy. Also present in the local backup. | Resolve the same voice rights even though the source path is absent. |
| `game/src/gatehouse.mp3` and both packaged copies | [Cannon Shot by qubodup](https://freesound.org/people/qubodup/sounds/187767/) is marked [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). [cannon.ts](../../game/src/cannon.ts) identifies two playback offsets. | Keep the source reference. The local file matches upstream. Verify that the edit has no separately protected additions before relying solely on CC0. |

The 33 music paths, 88 voice paths and three cannon paths are enumerated in [assets.csv](assets.csv). The Web Audio code also synthesizes and processes sound. Review `audio.ts`, `bayAudio.ts`, `bayFlight.ts`, `drivingSound.ts`, `lapTempo.ts` and `cannon.ts` with their inputs. Some effect credits are filtered from the in-game booklet by `credits.ts`. Preserve this record with the distribution.

## Artwork, images and branding

- **Embedded upstream JPEGs** in [harbourPrints.ts](../../game/src/harbourPrints.ts) include `prints` (two wagasa designs) and `displays` (an in-engine Redline #42 livery capture). The decoded blobs have separate register entries. Obtain artwork and livery rights. Include any older JS bundle or inline HTML that carries these images in the review.
- **Generated artwork** includes course logos, track posters, sponsor marks, vehicle paint, decals, team panels, UI symbols, flags and in-world ads. Review the register’s procedural rows and the complete [source ledger](files.csv), particularly `game/src/{courseMarks,coursePosters,sponsors,carPaint,carMesh,teamPanels,harbourAds,textures}.ts`, the logo modules and the SVG in `style.css`. Keep code and depicted brand permissions separate. No standalone font file or CSS @font-face was found in the current game paths.
- **Local images** include the four mode tiles in `game/src/modeArt/`, six course images in `game/src/venues/`, 17 district images in `game/central/previews/`, four public screenshots, Patna report captures and their emitted copies. Verify the creator, capture source, license of underlying graphics and any third-party imagery or marks. Older course screenshots in history include exact upstream matches.
- **Branding** includes the public and root favicons, touch icons, manifest references, 192 and 512 pixel icons, inline icon in `game/index.html`, and the game wordmark. Confirm design sources and permission to use the marks. The older `rs-192.png` and `rs-512.png` in history and backups also require review. A common filename does not prove common content.
- **Reference material** in the enclosing repository includes `.tools/ashok-reference.jpg`, `.tools/hero-ref/0.jpg` through `6.jpg` and metadata in `.tools/hero-ref/tree.json`. The [landmark notes](../landmarks.md) and [district notes](../../game/central/QUALITY.md) list reference links. Match each local photo to its photographer, terms and attribution before sharing it. Reference-only use in modeling does not license distribution of the reference file itself. The CC0 asset license does not cover arbitrary website text or metadata.

## Models and scenes

All eight source GLBs have generator information. None has an asset copyright field or an image array. Four Blender project files are present. Generator names and scripts identify the toolchain. They cannot establish authorship, permission for imported meshes, rights in depicted designs or what may be packed inside a Blender project.

| Source files | Associated build evidence | Unresolved |
| --- | --- | --- |
| `game/coachwork/Neural-Nitro.blend`, `coachwork.glb` | [cars.py](../../game/coachwork/cars.py) · Blender | Authorship, model inputs, vehicle body designs, markings and distribution terms |
| `game/central/fronts.glb` | [build-fronts.mjs](../../game/central/build-fronts.mjs) · THREE.GLTFExporter r170 | Generator and module rights, architecture and any borrowed detail |
| `game/central/hero/{gateway,golghar,memorial}.glb` | [build_hero.py](../../game/central/hero/build_hero.py) · Blender | Model rights, reference records and any rights in depicted sculpture or decoration |
| `game/central/patna/{districts,river,setu}.glb` and `game/production/patna/{districts,river,setu}.blend` | [build.py](../../game/production/patna/build.py) and [object inventory](../../game/production/patna/inventory.json) · Blender | Tool-assisted contributions, input rights, packed resources and licensing of each library |

The eight additional GLB paths under `assets/vehicles/` and `assets/environments/` are byte-identical copies. Procedural cars, terrain, street props, trees and structures are also defined in source. The material licenses below apply to the identified maps only.

## Materials and sky

The 18 surface JPEGs, one HDR sky and five tree JPEGs match the provider’s published MD5 values. Their 24 emitted copies match the local files. [Poly Haven’s asset license](https://polyhaven.com/license) is CC0. The register includes the matching provider URLs and checksums. Credits below come from Poly Haven’s asset records.

| Set | Credited artists |
| --- | --- |
| [Asphalt 04](https://polyhaven.com/a/asphalt_04) | Sergej Majboroda, photography · Jenelle van Heerden, processing |
| [Brick Wall 02](https://polyhaven.com/a/brick_wall_02) | Dimitrios Savva |
| [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) and [Plastered Wall 05](https://polyhaven.com/a/plastered_wall_05) | Charlotte Baglioni |
| [Dirty Concrete](https://polyhaven.com/a/dirty_concrete) | Rob Tuytel |
| [Sparse Grass](https://polyhaven.com/a/sparse_grass) | Amal Kumar |
| [Kloppenheim 05 Pure Sky](https://polyhaven.com/a/kloppenheim_05_puresky) | Greg Zaal, original · Jarod Guest, sky edits |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers |

The five additional provider matches in the [outer workspace](workspace.csv) include the reference glTF. The game uses the five tree material images under `game/central/hero/`.

## Geographic data

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The [Patna report](../patna/README.md) describes the coordinate transformation, selection and simplification. See [the core extract](../../game/central/map.json), [corridors](../../game/central/patna/routes.js) and [banks](../../game/central/patna/banks.js). Other affected material includes the map generator, overview SVG and PNG, central review HTML and PNG, navigation views, captures and builds with embedded data.

Keep visible attribution and the license link in public map views and accompanying materials. The central page and Patna menu have credits. Check exported maps and other views separately. Review which adaptations form a derivative database, preserve applicable share-alike terms, and make the required database or change information available when applicable under [sections 4.3–4.6 of the ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Record the source extract, date and transformations alongside each release. The terms for the data should be distinguished from those for surrounding game logic.

## Release decision

Before distributing a build, record the rights holder, source, grant or replacement, intended uses and required credit for each unresolved entry. Check the [historical paths](archive.csv), old hashed files, [outer workspace](workspace.csv) and [generated outputs](outputs.csv) as well as the assets loaded by the current menu. Recheck the final release contents after any replacement. No license, recording or other media was removed during this audit.
