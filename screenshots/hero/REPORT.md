# Central Patna | Golghar–Gandhi Maidan inspection

[Play on High](http://localhost:5173/central/?quality=high) · [Seven interactive comparisons](compare.html) · [Before data](before/metrics.json) · [After data](after/metrics.json)

## Scope

The new work covers the existing Golghar park, the facing Ashok Rajpath shop row, the Maidan entrance, the memorial and their immediate backdrop. The road graph and physical driving equations are unchanged. The game continues to use the same car from motorpool. The independent page has no new entry in the original game menus.

Use 1 or 2 to spawn at the granary or Maidan. Choose a view from the header's Detail views control. W or an arrow key resumes driving from the corresponding roadway. The memorial and granary cameras are inspection viewpoints, not permission to drive onto pedestrian grounds.

## Captures and observations

| View | In-browser finding |
|---|---|
| [Street](after/street.jpg) · [moving](after/drive.jpg) | Solid stair enclosure, iron garden fence, lamps and new street frontage. Road traffic remains sparse. |
| [Golghar](after/close.jpg) | Original Blender mesh with 145 steps on each flight, an ochre outer wall, coping, grilles, rain spouts and crown. Stair treads sit behind the wall. Exact masonry colour, dimensions and door positions are approximate. |
| [Maidan](after/maidan.jpg) · [driving](after/maidan-drive.jpg) · [memorial](after/memorial.jpg) | New iron gate, framed piers, crossing paths and terraced memorial. The sculpture is a visual study. Inscribed text, face and relief details are not reproduced precisely. |
| [Façades](after/facade.jpg) | Eleven illustrative shopfronts with Hindi and English signs, shelves, fans, shades, air conditioners, balcony hardware and tanks. Shops are original designs, not records of actual tenants. |
| [Ashok Rajpath](after/road.jpg) | Scanned materials, surface wear, tree roots, branching crowns, street furniture, stalls and parked cycles. Some leaf cards and repeated building modules remain conspicuous. |
| [Overhead](after/aerial.jpg) | The aerial views show the same district at different fog densities. The nearby background channel has a layered sediment shelf. Bank elevations, rooftop setbacks and the floodplain are visual estimates. No additional driveable territory was added. |

## Measured browser performance

Headless Chrome, High, 1280 × 720, ANGLE Direct3D 11 on AMD Radeon 740M. Three five-second W-key runs from the Golghar spawn per version. Each run used animation callbacks divided by elapsed wall time, not a conversion of median frame time to FPS. Measurements are from a local development server. They are not sustained full-route, mobile or production-build results.

| Run | Previous FPS | Hero FPS | Previous / hero p95 frame time | Hero distance |
|---|---:|---:|---:|---:|
| 1 | 121.5 | 83.5 | 11.9 / 17.6 ms | 80.8 m |
| 2 | 135.1 | 94.2 | 10.0 / 16.1 ms | 84.3 m |
| 3 | 135.7 | 94.7 | 10.1 / 15.5 ms | 84.1 m |
| Mean | 130.8 | 90.8 | | |

The extra geometry and shading cost approximately 31% of average FPS. End-of-run draw calls went from 297–299 to 353–354. One additional check used the actual memorial menu control followed by 2.7 seconds of W input. The car moved about 30 m and reached 19.68 m/s. No failed HTTP requests or console errors appeared in the final benchmark. All 14 comparison images decoded in Chrome.

## Asset load

| Local asset | Encoded bytes | Request duration |
|---|---:|---:|
| golghar.glb | 1,487,036 | 21 ms |
| gateway.glb | 224,032 | 7 ms |
| memorial.glb | 924,544 | 16 ms |
| branch_diff.jpg | 449,977 | 40 ms |
| branch_nor_gl.jpg | 581,596 | 44 ms |
| branch_arm.jpg | 375,732 | 38 ms |
| leaves_diff.jpg | 340,003 | 39 ms |
| leaves_alpha.jpg | 245,083 | 55 ms |

Selected model, texture, HDR and map resources rose from 21 to 29 files, or 19.71 to 24.33 MB in decimal units. The increase is 4,628,003 bytes. Network timings overlap and exclude model parsing and GPU upload. Navigation to the first animation callback after scene initialization took 10.14 s before and 11.63 s after in these single startup samples. This includes JavaScript, shader work and Vite module initialization. It does not measure first visible pixels. The raw JSON files include individual resource timings.

## Provenance and maintenance

Blender 5.3.1 generated the three original GLBs from [build_hero.py](../../game/central/hero/build_hero.py). The browser assigns existing local PBR maps using exported UVs. New tree geometry and placement are original, using five CC0 scans from [Poly Haven Tree Small 02](https://polyhaven.com/a/tree_small_02) under the [Poly Haven licence](https://polyhaven.com/license). The original large tree mesh is not distributed. [Existing district asset credits](../../game/central/QUALITY.md) cover the other PBR scans, sky, street modules and OSM data.

The following photos were inspected for reference only. No photograph was incorporated in a texture or mesh.

- [Golghar front](https://commons.wikimedia.org/wiki/File:Gol_Ghar_at_Patna.jpg), [outer wall](https://commons.wikimedia.org/wiki/File:Gol_Ghar_Staircase.jpg), [top landing](https://commons.wikimedia.org/wiki/File:Patna_-_Golghar.jpg), [recent finish](https://commons.wikimedia.org/wiki/File:Golghar,_Patna_2026.jpg)
- [Maidan entrance](https://commons.wikimedia.org/wiki/File:Gandhi_Maidan_-_Patna.jpg), [field paths](https://commons.wikimedia.org/wiki/File:Gandhi_Maidan.jpg), [memorial group](https://commons.wikimedia.org/wiki/File:Mahatma_Gandhi_Statue,_Gandhi_Maidan,_Patna.jpg)

## Remaining work

Priorities for another pass are survey-verified gate and bank positions, improved bronze figure and relief sculpture, local species scans, less repetitive rear blocks, pedestrians and more detailed shop interiors. Profile longer drives and lower-end devices before any integration decision. The previous district source is preserved under .tools/hero-pre in this workspace.
