# Central Patna | Visual audit and browser verification

[Launch district](http://localhost:5173/central/) · [Open comparison](../../screenshots/quality/compare.html)

Scope is the independent development page only. This is a visual upgrade of the existing slice. It does not certify photorealism, entrance access or surveyed geography. The original Open World, Police Chase, Arcade, Championship, vehicle model and driving equations were retained. The Central Patna map matches its pre-change SHA-256 digest. A local copy of the original entry, drive script and map is in the workspace under .tools/patna-safe.

## Baseline diagnosis

These line numbers refer to the pre-upgrade game/central/drive.js. The original scene generated most objects in this file. There was no external building or vegetation library to swap out.

| Baseline source | Visible problem | Changes and limits |
|---|---|---|
| Lines 9–16, RoomEnvironment and sun | Indoor reflection source in an outdoor scene, flat blue background, no location-based sun direction, single shadow configuration | lighting.js loads a floating-point sky, aligns the brightest azimuth with a calculated afternoon sun, uses tiered local shadow maps and Ultra height-integrated atmospheric scattering. No weather or day cycle. |
| Lines 22, 34–35, shared mat and asphalt | One roughness value across unrelated objects. Stretched 256 px monochrome noise on asphalt, the ground and granary. Weak cues for physical scale. | Metric UV projection and six separate scanned material sets. Albedo in sRGB and linear normal and packed ambient-occlusion, roughness and metallic maps on Medium and above. Metal and glass use separate material constants. The occlusion maps describe small surface features, not a full baked building light solution. |
| Lines 36–46, leaves and tree | Six circular cards with painted dots and a branchless cylinder. Silhouettes repeated in a row. | grove.js generates three tree forms with branching trunks, layered forked twig clusters and alpha-tested leaf shadows. These are artistic broadleaf variants, not scanned local botanical species. Flat leaf cards remain visible at some angles. |
| Lines 62–81 and 206–212, signs, block and infill | Single stretched shop sign, black strips for windows, identical storeys, cube tank, empty sides, blank storefronts | Original fronts.glb plus drive.js. Four veranda layouts, framed panes, narrow windows, shutters, door hardware, mechanical units, downpipes, parapets, ribbed tanks, utility cabinets, fruit carts and occasional overhead cables. Sign textures now follow their wide physical proportions. The same modular pieces and simplified back lots still repeat. No storefront interiors. |
| Lines 82–101, road strips | Constant pale edges, little near-field detail, markings cut across some joins, no drain grates or repairs | New metre-scaled asphalt and paving, wear patches, segmented curbs, drain covers, edge markings and rails. The network retains its inherited width classes of 6, 7, 9 and 11 m. Junction geometry remains overlapping segments. No surveyed cross-sections or new routing rules. |
| Lines 102–160, landmark construction | Tiled noise granary, primitive figure and upper ornament, coarse entrances and flat masonry | drive.js and monuments.js add coping, door surrounds, terrace guardrails, gate masonry and ironwork, figure group study, frieze, panel courses and crown details. These need close-range reference and dimensional review. The lion capital, inscriptions and sculpture are provisional. |
| Lines 162–205, ripple, water and ribbon | Metallic water and a sliding grayscale image, two edge vertices per section, repeated ellipsoid boats | river.js subdivides the local channel, uses directional Gerstner-style displacement, normal variation, Fresnel response, sediment tint by bank distance and mirrored geometry. Boats have seats and optional covers. Depth is an estimate, not bathymetry. The distant main channel uses a cheaper material. No night lighting or major crossing lies in this slice, so night bridge reflections are unverified. |

## Sources and ownership

The following files are stored locally in surfaces/. The [Poly Haven asset licence](https://polyhaven.com/license) is CC0. No reference photograph was used as a game texture.

- [Asphalt 04](https://polyhaven.com/a/asphalt_04), [Concrete Pavement](https://polyhaven.com/a/concrete_pavement), [Dirty Concrete](https://polyhaven.com/a/dirty_concrete)
- [Plastered Wall 05](https://polyhaven.com/a/plastered_wall_05), [Brick Wall 02](https://polyhaven.com/a/brick_wall_02), [Sparse Grass](https://polyhaven.com/a/sparse_grass)
- [Kloppenheim 05 Pure Sky](https://polyhaven.com/a/kloppenheim_05_puresky), 2K RGBE. This is a lighting reference from outside Patna. The six material sets are 1K JPG diffuse, OpenGL normal and ARM. Combined files total 19,031,833 bytes before decoding.
- Original geometry in build-fronts.mjs. Rebuild with `node build-fronts.mjs` in this directory. Runtime asset fronts.glb contains instanced details, not complete surveyed buildings. Vegetation and small props are generated locally. Three.js loaders and the Water helper come from the project's installed MIT-licensed Three.js package.
- [Ashok Rajpath photograph](https://commons.wikimedia.org/wiki/File:Patna_medical_college_view_from_ashok_raj_path.jpg) informed brick, reveals, brise-soleil, wire and pipe treatments. [Bihar Tourism Golghar](https://tourism.bihar.gov.in/en/destinations/patna/gol-ghar), [Gandhi circuit photo](https://tourism.bihar.gov.in/content/dam/bihar-tourism/e_brochures/gandhi/gandhi-circuit-eng.pdf#page=11) and [Sabhyata Dwar plate](https://tourism.bihar.gov.in/content/dam/bihar-tourism/catalogue/Ready-Reckoner-Book.pdf#page=105) inform the landmark studies.
- Existing road data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

## Controls and graphics

WASD or arrows drive, Space brakes, R resets. Keys 1–6 select Golghar, Maidan, Dwar, riverfront, street and aerial. The quality menu reloads the district at spawn. The selection persists under central.quality. A quality query parameter overrides the stored choice. Texture limits and floating-point render capability cap the selectable tier.

| Tier | Pixel ratio ceiling | Material width | Shadow side | Local water reflection | Fitting radius |
|---|---:|---:|---:|---|---:|
| Low | 0.62 | 256 px albedo | Off | Environment | 40 m |
| Medium | 0.83 | 512 px | 1024 | 192 px | 65 m |
| High | 1 | 1024 px | 2048 | 448 px | 91 m |
| Ultra | 1.4 | 1024 px | 4096 | 1024 px and additional height fog on mapped surfaces | 124 m |

Resolution is capped by device pixel ratio and a 4.3 megapixel limit. Material downsizing currently happens after download. Ultra uses a single-scattering approximation, not ray-marched light shafts. Shadow updates are snapped to player travel. Mirrored views are reused for a stationary camera. Distant and aerial views use environment reflections.

## Measurements and scope

Chrome, 1200 × 700 viewport. The browser was launched headless with SwiftShader fallback allowed. The original code was replayed from backup under the same local entry point with its Vite import paths resolved. Each row samples 40 consecutive animation-frame intervals per stationary camera after initial load. Times are rounded to milliseconds. Draw calls are the renderer's main-view counter and can exclude secondary passes.

| Setting | Street median / p95 ms | River median / p95 ms | Street / river calls |
|---|---|---|---|
| Original | 7 / 14 | 14 / 21 | 137 / 557 |
| Low | 7 / 7 | 7 / 7 | 181 / 108 |
| Medium | 7 / 7 | 7 / 7 | 193 / 179 |
| High | 7 / 14 | 7 / 14 | 205 / 275 |
| Ultra | 7 / 21 | 14 / 14 | 209 / 407 |

The High street scene costs 68 more draw calls than the baseline. Ultra has a higher street p95. These small samples do not establish sustained FPS or hardware suitability. The tests also held W for two seconds from Golghar on each tier. On High the vehicle covered about 17 m and reached 15.85 m/s. No browser errors appeared in the final captures. All seven comparison pairs loaded at 1200 × 700. The Dwar camera points slightly higher and the river view is lower. The two driving shots have slightly different vehicle positions.

Still needed before production are longer moving benchmarks on real desktop and mobile devices, full route and collision testing, work on repetitive distant architecture, surveyed banks, reference-matched hero models, native tree varieties and detailed civic frontages. No production integration was performed.
