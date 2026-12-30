# NEURAL NITRO · Patna Open World

This build expands the original central district into a playable network of selected Patna corridors. It uses simplified geography, modeled elevations and representative architecture. Coverage is uneven, particularly between major roads.

![JP Setu from the free camera](rail.jpg)

## Driving and boating

Choose **Play now → Open World**. Scroll through 20 starts. Press **N** or tap the map to choose a destination. **F6** toggles free camera. Use WASD, arrows, Q and E, with Shift for speed. **F7** shows a local overhead view.

* Start at **JP Setu** and drive toward Pahleja. Use free camera alongside the bridge to see the train below. It takes time for the next train to arrive.
* Start at **Ganga Sands** and drive straight ahead onto the beach. The car slows on the sand and leaves prints and dust. Digha has a second approach.
* Stop by the **Gandhi Ghat** plaza. Press **B** when prompted to board the wooden boat. Use the normal steering and throttle controls. Brake reverses the boat. Steer between the viaduct piers. Return within 16 m of the marked berth at under 2 m/s and press **B** to resume driving. This is the only interactive dock. The passenger launch follows a separate route.
* Choose **Upper flyover** heading east or **Lower flyover** heading west to see the stacked Ashok Rajpath roads. The waypoint selector distinguishes the decks.

[Top-down map](overview.png) · [Scalable map](overview.svg) · [In-game navigation](map.jpg)

![Patna roads and river](overview.png)

## Audit and design

The default free-roam entry in game/src/main.ts loads PatnaSession, StreetMap and the cached district in game/central/world.js. The old audit predates this entry. Police and Northbank still use RoadSession. Arcade Marine Drive uses a separate racing spline, scenery and reflector. Its race route and scripts remain separate.

The starting district used Three.js r170, Vite, GLTFLoader, HDR sky, ACES, shadow maps, AO, normal and roughness textures, instancing, central landmark GLBs and nearby props. Its terrain used a common six-metre approach, 2D collision bins and two turnaround pads. Water already combined Three Water with the Marine Drive grain and two moving samples. The old vessels stayed in place. A 120 Hz vehicle solver supplies steering and tyre motion.

The new roads share data across the renderer and navigator. Deck queries take previous height into account. The street solver probes the body, nose and tail. City footprints use inexpensive spatial bins. Beyond the original core, 240 m cells allocate and release instance buffers around the camera. Source descriptors, shared meshes, the original centre and some scenery remain resident. The game loads the three new libraries when opening the district. It does not stream remote models while driving.

## Connectivity and geography

OpenStreetMap data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [Core extract](../../game/central/map.json) and [adapted corridors](../../game/central/patna/routes.js) use local east and south metres, with longitude 85.135° and latitude 25.628° at the origin. The production scale is approximately 100,440 m per degree longitude and 110,790 m per degree latitude. Road coordinates were selected and simplified from the public Overpass extract dated 30 December 2026. The table gives representative way IDs for inspection.

| Area | Connections and source geometry |
| --- | --- |
| Riverfront | Both ends of the core JP Ganga Path now continue into new roads. The west runs toward Digha and the east toward the NIT waterfront. [West](https://www.openstreetmap.org/way/1206596795), [Bankipur](https://www.openstreetmap.org/way/1353366840), [east](https://www.openstreetmap.org/way/1353366842). |
| Digha | The interchange links Marine Drive, [Atal Path](https://www.openstreetmap.org/way/1075094575), the [AIIMS elevated road](https://www.openstreetmap.org/way/693345493) and [JP Setu](https://www.openstreetmap.org/way/693345491). The road bends away from the rail alignment beyond the trusses. |
| South | Fraser Road reaches the [Junction railway precinct](https://www.openstreetmap.org/way/146351052). Bailey Road connects to [the zoo](https://www.openstreetmap.org/way/623063411), Strand Road reaches [Eco Park](https://www.openstreetmap.org/way/546997083), and Kankarbagh leads toward the elevated metro. |
| East | The [Ashok Rajpath alignment](https://www.openstreetmap.org/way/28736903) links Kargil Chowk, [PMCH](https://www.openstreetmap.org/way/688919783) and Science College. The two-level layout follows the [Bihar opening notice](https://cm.bihar.gov.in/users/downloadrelease.aspx?id=10782) and [reported travel directions](https://timesofindia.indiatimes.com/city/patna/expedite-construction-of-double-decker-flyover/amp_articleshow/120702838.cms). |
| Metro | The moving train covers the [elevated stretch](https://www.openstreetmap.org/way/1442330712) through Bhootnath, Zero Mile and Patliputra Bus Terminal. This section is confirmed in the [Lok Sabha reply](https://sansad.in/getFile/lsapps/loksabhaquestions/annex/187/AU4561_qWOZeq.pdf?source=lsapps). The [official route plan](https://patnametro.bihar.gov.in/pages/route-map) informs the construction scenes around the zoo, PMCH and Junction. |

**JP Setu** uses 36 × 123 m steel truss modules following [CSIR-SERC](https://serc.res.in/evaluation-performance-j-p-setu-2nd-longest-rail-road-bridge-over-river-ganga-patna-and-formulation). The repeated section covers 4,428 m. The road, rails and bearings use a common longitudinal axis. The modeled running surface is at 20.08 m, rail head and carriage origin at 6.30 m and water at −2 m. These are internal heights. The [rail trace](https://www.openstreetmap.org/way/97952992) helps establish the direction. The train is a looping visual simulation, with horn and wheel sounds triggered by proximity.

**The Ganga** uses a continuous variable-width channel informed by [Digha](https://www.openstreetmap.org/way/44448637) and [eastern river geometry](https://www.openstreetmap.org/way/44448876). The shoreline, three bars and two sand terraces represent an illustrative low-water stage. The shader uses displaced waves, sediment tint, edge foam and a throttled planar reflection pass. Low quality and aerial views use a cheaper environment-lit fallback. The vessels include a dinghy, passenger launch, tourist boat, cargo barge and two-deck cruise boat. The [Bihar Tourism description](https://tourism.bihar.gov.in/en/destinations/patna/gandhi-ghat) informed the jetty, stalls, benches and cruise. The passenger boat dwells for 14 s on a 182 s cycle.

## Blender and web production

[Production script](../../game/production/patna/build.py) · [Mesh and proxy inventory](../../game/production/patna/inventory.json)

| Library | Editable source | Runtime export | Contents | Triangles across variants |
| --- | --- | --- | --- | ---: |
| Digha and rail | [setu.blend](../../game/production/patna/setu.blend) | [setu.glb](../../game/central/patna/setu.glb) | Truss, distant truss, caisson, coach, locomotive and metro | 15,196 |
| River | [river.blend](../../game/production/patna/river.blend) | [river.glb](../../game/central/patna/river.glb) | Five hulls and jetty | 5,236 |
| Districts | [districts.blend](../../game/production/patna/districts.blend) | [districts.glb](../../game/central/patna/districts.glb) | Junction, hospital ward, collegiate pavilion, metro station, park gate, market, bench, banyan and shophouse | 17,428 |

Blender 5.3.1 generated all three libraries. Each project was reopened in Blender and checked for named meshes and UV layers. Enable one collection at a time in the Outliner. Objects share the origin for reuse. Blender +Y maps to game −Z. A metre is one unit. Wire objects prefixed COL_ stay out of the GLB. The runtime uses separate mathematical proxies. Road slabs, approaches, ghats, signs, lighting, plants and building variations also use Three.js geometry. The most detailed trees use the existing grove system. The banyan is an available library variant.

From the game directory in PowerShell, run the following to regenerate. The builder replaces its three source projects and exports. Save hand edits separately first.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' -b -t 4 --python-exit-code 1 -P production/patna/build.py
node production/patna/map.mjs
npm.cmd run pages
```

Run **npm.cmd run dev** from game. The development URL is http://127.0.0.1:5173/. Select a preset with ?quality=low, ?quality=medium, ?quality=high or ?quality=ultra. Device limits may reduce the requested setting. Day and night are starting conditions for a 20-minute cycle.

The standalone file game/NeuralNitro.html and the game/NeuralNitro-LAN folder are generated local artifacts excluded from Git. The [standalone drive](offline.jpg) passed in Chrome with no server. The LAN build succeeded and contains all three GLBs. A live multiplayer session was not tested. To rebuild these formats, use `npm.cmd run offline` and `npm.cmd run build:lan`. Run `npm.cmd run build` last to restore the standard web preview in dist.

## Chrome verification

* The [central driving test](../../game/tests/patna-freeroam.mjs) visited all 1,676 graph nodes and checked 111,409 centreline positions without blocked samples. The residential return, side street, Maidan access, reverse and central approach to Marine Drive passed.
* [25 physics checks](drives.json) ran in Chrome using throttle, steering and braking at 120 Hz. The scripted driver starts separately at each corridor and clears AI traffic for repeatability. The checks include both JP Ganga Path extensions, a 4.42 km upper road crossing, Atal Path, both flyover levels, the sand and the deep-water stop. The driver resets between runs.
* [Motion and performance data](browser.json) record changes in train and ferry positions, departure and return, the player boat test, grade checks and 20 vehicle starts. Free-camera frames use the same runtime scene. The time-of-day check advances the simulation clock.
* [Arcade and Police Chase](modes.json) started all seven courses including three lighting variants of Patna GP. Each race covered about 110 m with 39 rivals. The chase ran 147 m in pursuit with six patrol cars. The separate Marine Drive report test also completed a race and saved a test record in an isolated profile. Course physics, street tests and the project test suite ran locally.

On the AMD Radeon 740M, High preset, Chrome reported 45.9 frames/s over a 2.8 s central drive with a 28 ms 95th-percentile frame interval. The viewport was 1,440 × 810 and the adaptive buffer was 921 × 518. A separate 1,280 × 720 viewport run sampled animation frame callbacks for about 2.45 s per stationary view. JP Setu measured 141.6, Marine Drive 123.6, Gandhi Ghat 125.9, Junction 137.7, Atal Path 144.3 and the lower flyover 100.0 frames/s. These are short local samples. Other processes, adaptive resolution, display refresh and camera position affect them. Mobile and sustained Ultra performance remain unmeasured.

With Vite on port 5173 and Chrome and playwright-core available, run from game.

```powershell
node tests/patna-freeroam.mjs
$env:SHOTS='1'
node tests/river.mjs
node tests/patna-regression.mjs
node tests/patna-package.mjs
node tests/patna-package.mjs --offline
```

Set PREVIEWS to 1 alongside SHOTS to refresh the 12 new start thumbnails. Rebuild Pages after replacing thumbnails. The package test reads the built files directly through Playwright.

## Captures

The local Pages build passed the [package check](../../game/tests/patna-package.mjs). Chrome opened the [20-start menu](menu.jpg), loaded all three environment libraries on the Medium preset and accelerated on [JP Setu in rain](package.jpg). The package test reported no browser errors. Vite flagged the 2.23 MB minified main JavaScript bundle for possible code splitting.

[Central district](central.jpg) · [Marine Drive](marine.jpg) · [JP Setu road](setu.jpg) · [Rail deck](rail.jpg) · [Pahleja](pahleja.jpg) · [Atal Path](atal.jpg) · [Upper deck](flyover.jpg) · [Lower deck](lower.jpg)

[Sand drive](beach.jpg) · [Digha bank](digha.jpg) · [Gandhi Ghat](ghat.jpg) · [Plaza](plaza.jpg) · [Dock](docking.jpg) · [Player boat](boat.jpg) · [Night water](night.jpg) · [Night driving](night-road.jpg)

[Junction](junction.jpg) · [Zoo entrance](zoo.jpg) · [Eco Park](park.jpg) · [Hospital](aiims.jpg) · [PMCH](pmch.jpg) · [Metro](metro.jpg) · [Arcade](arcade.jpg) · [Police Chase](police.jpg)

## Outstanding work

* This is a corridor build. It lacks continuous street coverage, surveyed elevations and exact interchange ramps. Some connections, shoulders and service roads are designed for play. The graph allows two-way routing even where real traffic is directional. The PMCH parking links, full Ashok Rajpath deck lengths and the precise Digha junction need another engineering pass.
* The station, hospitals, park gates, zoo, metro and NIT are exterior studies. Many buildings reuse modules. Full campus layouts, zoo habitats, complete station interiors and building-specific bakes remain open. PBR texture maps are shared with the existing game. The truss has two authored mesh levels. Other modules rely mostly on distance culling and instancing.
* The river has a fixed stage. No seasonal flood model, complete bathymetry, dedicated splash simulation, on-foot mode or staged Aarti is included. Boat handling is simplified. AI vessels can intersect other craft or piers. Pedestrians and traffic signals are limited to selected locations.
* Off-road land and bridge clearances outside the tests need further review. The obstacle system covers principal footprints, deck boundaries and banks, with incomplete fine-prop and underpass collision. There is no full physics simulation of trains or people. The moving metro uses an illustrative shuttle schedule. The game does not model every current or future line.
