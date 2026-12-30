# NEURAL NITRO

Start the local Vite server from game with `npm run dev`. Choose Play Now and Open World to drive in Central Patna. The separate `/central/` page remains available for visual studies. Police Chase retains its vehicle and transmission screens. Both road modes start at rest and use the configured driving controls. Press N or tap the map to select a waypoint. Escape closes the map or pauses driving.

## Arcade Race

Choose Play Now, Arcade Race and a course number. Use the arrows, swipe, or select a number directly. Patna GP (Ganga Riverfront Circuit) is the default at 01, followed by Patna Marine Drive, Bluewater Park, Fort Cairn, Redrock Ridge, Crescent Bay and Harbour City. Click the time of day or press up or down to cycle Day, Sunset and Night. Select Track opens transmission selection. The three lighting presets share one layout and record table. World Championship runs six rounds in order — Patna GP, Patna Marine Drive, Bluewater Park, Fort Cairn, Redrock Ridge and Crescent Bay. Harbour City remains available in Arcade.

| Course | Lap length | Turns | Laps | Setting |
| --- | ---: | ---: | ---: | --- |
| Bluewater Park | 1.555 km | 2 | 8 | Lakeside |
| Fort Cairn | 2.490 km | 5 | 6 | Highlands |
| Redrock Ridge | 3.818 km | 10 | 4 | Canyon |
| Crescent Bay | 7.033 km | 21 | 2 | Coast |
| Harbour City | 12.729 km | 39 | 1 | Night streets |
| Patna Riverfront | 5.048 km | 9 | 3 | Ganga riverfront |
| Patna Marine Drive | 17.671 km | 17 | 1 | Night only |

### Patna Marine Drive / Ganga Night Run

Select 02 in Arcade or reach round two in the six-round World Championship after Patna GP. Both modes load the same route. Six timed gates precede the finish. The course has four hairpins, two river crossings and an east bank underpass. The standard finish order and points apply. A six-win season awards 300 points. The current season and six-round bests use nn.world.patna-six.v1. Progress resumes from the start of the next unfinished race. Retire clears the run after confirmation. Archived seven-round bests remain in rollingstart.world.v3. Earlier records remain in rollingstart.world.v1 and rollingstart.world.v2.

The night course uses original procedural geometry and generated canvas textures in marineScene.ts. The river shader approximates reflected moonlight and the illumination of the piers and shoreline. It does not render an additional scene camera. The existing game code and Three.js carry MIT notices in LICENSE and THREE-LICENSE.txt. No new external models, photographs, music or recordings are required.

Run node tests/marine.mjs with Chrome, Playwright Core and Vite on port 5173 for timed Arcade and Championship laps, a shared track instance check, the handoff to Bluewater Park and a simulated last-round timeout. Run node tests/season.mjs for six consecutive rounds with a scripted driver. The driver receives steering, throttle and brake inputs. The browser tests advance fixed simulation steps and render selected frames.

Lengths use the game spline measured after smoothing and elevation. Turn counts group continuous same-direction bends, separating them after a straight longer than 52 m or a direction change. The setting names for the original courses are fictional descriptions.

The Patna lap starts by the stands, passes the Maidan and Golghar, then climbs onto a steel bridge and loops over the river. The checkpoint is at 48.5 percent of the lap. Two successive hairpins lead to the narrower town straight and a flyover underpass. The surface width varies from 22.5 to 27 metres. Reflections use animated texture highlights and road shading. Scenery is built locally using procedural shapes, instanced buildings, spectators and lighting.

From game, run `node tests/circuits.cjs` for the six-course lap and AI tests. With Vite on port 5173, Chrome and Playwright Core available, run `node tests/atlas.mjs` for preview selection, lighting, grid, portrait layout and a full night race. The browser harness isolates the animation loop for repeatable simulation and tests camera samples separately from the continuous race.

## Central Patna / Open World

Select a starting location, Day or Night, Clear, Rain or Fog, and AT or MT. The large image and cards show captures from the district. The vehicle button opens Garage. Choose Select & Play to return, then Enter City. The five starts are on the roads beside Golghar, Gandhi Maidan, Sabhyata Dwar, Ganga Riverfront and Ashok Rajpath. The map covers a 2,008 by 1,994 metre slice. Streets end at its boundary. Road data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL.

The map and developer cameras suspend driving in Central Patna. F6 toggles free camera. Use WASD to move, arrows to look, Q and E to descend and ascend, and left Shift for high speed. F7 toggles the overhead view. Select a waypoint on the expanded map to plot a route. Traffic follows a two-way graph with simplified junction behaviour. Weather affects lighting and surfaces. Vehicle handling is unchanged.

## Northbank / Legacy Open World

Choose Legacy map · Northbank in the top right to launch the original map with the selected vehicle and transmission. This bypasses the Central Patna asset loader. The next Open World launch defaults to Central Patna. Northbank retains live simulation while the map is open.


The road grid spans 6,000 by 4,800 metres with 195 junctions. The summed planar edge lengths are 148.15 km before mountain bends and elevation. The nominal grid dimensions exclude distant scenery and the lateral mountain bends. The map includes Central Towers, the Arts Quarter, Hillcrest housing, West Docks, Farm Valley, Summit Pass and Pine Forest. Fuel canopies, a lookout, underpasses, bridges, and highway corridors are part of the continuous world.

There are 96 civilian agents with speed targets, lane following, intersection turns, signals and following gaps. A pool draws up to 18 nearby vehicles. No championship or race opponents are simulated in this session. No timer, lap gates, countdown, or finish objective is active.

## Port Meridian / Police Chase

The road grid spans 4,200 by 3,600 metres with 182 junctions and approximately 107.50 km of planar road links. Two diagonal corridors cross the city. The environment includes Civic Plaza, the Exchange parking structure, East Market, the Foundry, docklands, bridge crossings and an underpass.

One player faces six patrol interceptors. There are no civilian agents or racing opponents. Patrols detect nearby visible vehicles, pursue, predict intersections, try to block the predicted route and search near the last sighting. Heat increases every 18 seconds of visible pursuit up to level five. Break visual contact for 12 consecutive seconds to escape. Staying under 4 m/s within nine metres of police with visual contact for three seconds leads to capture. The HUD reports contact, heat, range, search and capture. Roof lights and a synthesized siren indicate pursuit.

## Garage

Five original road cars share detailed wheels and use separate body profiles, panel geometry and equipment. Both road modes spawn the selected design. The original stock car is also selectable with its four existing team liveries. It uses the stock transmission limits and baseline multipliers. All Cars saves one selection for Arcade, Police Chase and Open World. Customize saves appearance changes per vehicle in browser storage. Drag on the stage to turn or tilt the model. View provides camera presets, orbit and zoom. The following multipliers apply to the street modes. Speed caps can differ from the speed reached on a particular stretch of road.

| Car | Body | Limit in km/h | Drive | Steering | Braking |
| --- | --- | ---: | ---: | ---: | ---: |
| Vela S | Wedge | 310 | 109% | 106% | 108% |
| Ironclad 8 | Muscle | 288 | 116% | 85% | 92% |
| Kite RX | Rally hatch | 236 | 94% | 127% | 112% |
| Meridian GT | Fastback | 298 | 100% | 100% | 100% |
| Sentinel R | Sedan | 271 | 98% | 93% | 103% |

The police interceptor is a separate sedan variant with its own trim, police graphics, push bar and light bar. It is excluded from the player count. Arcade uses the saved garage body with circuit physics. Choose Stock Car in All Cars to restore the stock body. Other circuit modes retain the original stock car and liveries. Drift Competition is a solo timed score challenge. Arcade retains the 39-car opposing field and World Championship retains its existing progression and points.

## Implementation

- network.ts owns road graphs, route search, traffic and pursuit rules.
- city.ts builds tiled scenery with instanced geometry, textured buildings, terrain and directional shadows. Offscreen areas are culled. The map is generated in memory when entering the session.
- roadSession.ts handles player motion, world collision checks, navigation, HUD, cameras, sound and teardown. It uses the original powertrain, transmission, tyre slip and low-speed manoeuvring with a moving local road frame. World steering and grade corrections are additional arcade rules.
- motorpool.ts and garage.ts provide the road meshes, tuning data and preview. main.ts dispatches road sessions separately from the race loop. physics.ts skips lap gates for zero-lap sessions.

## Verification

- node tests/network.cjs checks connectivity to every node, traffic movement, role assignment, patrol, detection, search, escape and capture. The escape unit test controls visibility.
- node tests/streets.mjs uses Chrome with Playwright Core and the Vite server on port 5173. It checks all twelve combinations of six cars and two road modes, complete body dimensions, acceleration differences, zero-lap starts, police composition, multi-district movement and samples road centerlines every four metres against collision bounds.
- Chrome UI checks covered garage rotation and vehicle selection, launch from rest, steering, map and destination selection, pursuit and capture, return to modes, Arcade restoration, solo Drift and opening Championship.
- Separate tests exercised championship logic, starts, preferences, ghosts, practice, drift and driving. The earlier split-screen and LAN checks preceded this correction.

## Limits

The requested Lamborghini Aventador, Porsche 911 GT3 RS, Dodge Challenger, Nissan GT-R R35 and McLaren 720S assets remain unavailable. The five road vehicles are original designs. The new maps use modular procedural architecture and repeat some scenery. Buildings have no playable interiors. The parking structure allows ground-level passage only. Fuel stations and scenic points are landmarks. Traffic and police use simplified collision and visibility rules. Interception and roadblocks depend on route and timing. Upper parking decks, physical wheel feedback, full mobile performance, every possible route and long multiplayer sessions were not verified in this pass.

The original code licence excludes recordings, artwork and branding. Check the individual asset terms before distributing a fork. No external deployment was made.
