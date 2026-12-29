# Neural Nitro | Patna Open World audit and proposal

**Approval draft · 29 December 2026 · No implementation**  
Scope is a playable selection of Patna streets and river approaches. The first proposed release candidate covers a central district only. No claim of citywide coverage. No screenshot was attached to this turn. Findings below come from the source and an in-memory graph traversal, without measuring GPU performance or inspecting a live frame.

## 1. What loads today

Paths below are relative to game/src.

- roadSession.ts:53–60 constructs Network(false), City and Streets for free driving. Police uses the same classes with a different flag. patna.ts → patnaCity.ts builds the separate Patna GP circuit. Keep that circuit, Arcade, Championship and Police isolated. The similarly named world.ts is not the renderer for these streets.
- network.ts:20–86 defines a 22,000 × 12,000 unit rectangle, nominally 264 km² at one metre per unit. A traversal starting at (11300,4800) reached 510/510 nodes. Counting each unordered edge once gives 944 links and 664 km of straight centreline, including the river links. This measures graph connectivity only. No lane or collision pass was performed.
- 30 columns × 17 rows, 500–1,000 m east–west spacing and 240–2,500 m north–south. Street widths are 12, 18 or 26 m by index. Zero bend and base elevation. One 8 m flyover profile at x=8500 around z=6700 skips a junction in the routing graph. No normal neighbourhood-scale lanes. District names come from coordinate thresholds.
- city.ts:210–319 excludes the river row. Of 435 land cells, 393 are rural (8 × 29 + 7 × 23). Only 42 enter the urban generator and all 42 satisfy its industry condition. The housing branch is unreachable in free drive. At Golghar even the adjacent parcels qualify for crop strips, shed, silo and oversized eight-sided cones. More cones surround the perimeter. This explains the sparse skyline and pyramid silhouettes. Adding a monument alone leaves this logic intact.
- city.ts:203–209 places the 19 destination names on identical overhead gantries. The starting point is an intersection. No parcel, entrance or architectural mesh is required. patnaSites.ts contains separate procedural studies for five requested destinations plus the station and airport. No active Open World caller was found for these studies or patnaAir.ts. No standalone GLB, glTF or FBX landmark library was found in the project search.
- city.ts:58–69, 100–109, 132–157 uses a constant water-coloured box between straight banks at z=1700 and 4200, a water exclusion test and two similar road strips with rails, posts and red portals at x=4600 and 16800. Both spans measure 2.5 km. Neither distinguishes rail and road construction. The south bank road has two names in the destination list.
- city.ts:46–82, 324–333 builds the city eagerly, batches instances and hides 400 m tiles beyond a ±1180 m centre test. Fog density .00182 leaves about 4% scene contribution at 1 km. Camera far clip is 1550 m. Distant silhouettes disappear early. Visibility toggles retain allocations. Increasing the far clip alone cannot populate missing streets.

## 2. Spatial plan

Use [Patna map context](https://www.openstreetmap.org/#map=12/25.607/85.137) and the [BSRDCL corridor plan, sheet 6](https://bsrdcl.bihar.gov.in/Document/Drawing_Volume_III_Part1_Stretch_A_B_C.pdf#page=6). The drawing distinguishes planned works from existing terrain only when paired with dated field evidence. Do not open proposed ramps on this evidence alone.

North is up. This diagram shows relative bands and order. Lines show route families, not surveyed junctions.

    NORTH BANK     Pahleja / Sonpur                         Hajipur
                           |                                   |
    GANGA             JP Setu      channels and bars       Gandhi Setu
                           |                                   |
    SOUTH BANK          Digha === central ghats === NIT ====== | === Patna Ghat → east
    INNER NORTH  Danapur — Kurji — Golghar / Maidan — Ashok Rajpath — old Patna
    CENTRAL       Bailey Rd — Bihar Museum — Patna Museum — Dak Bungalow
    SOUTHWEST      Zoo / Eco Park        Junction — Kankarbagh — Kumhrar — Agam Kuan
    SOUTH                              bypass connections → Zero Mile

**Coordinates and coverage.** Anchor the project at a verified Gandhi Maidan survey point. Store source coordinates in WGS84 and project to UTM 45N (EPSG:32645). Use local east as +X, north as −Z, elevation as +Y and 1 unit per metre. Preserve bearings, setbacks and distances. Retire grid coordinates only in the proposed independent dataset. Size the envelope from road and bridge endpoints including north-bank landings. Do not squeeze the eastern bend into the old rectangle.

**First slice.** Survey roughly 2 × 2 km around Golghar, the Maidan perimeter, the northern civic precinct and the nearest accessible riverfront. Clip to complete blocks and real turnarounds. Spawn beside the Golghar public entrance with a clear view of its stairs. Confirm a drivable loop via the perimeter streets and return through the Bankipur side using legal turns. Include the riverfront ramp only if both ends fit. Exclude the cross-river drives from this slice.

### Road graph and neighbourhoods

| Corridor | Connections and character |
|---|---|
| West | Danapur and Saguna More toward Bailey Road, with separate Digha and Kurji frontage via the Danapur–Bankipur corridor. Link Boring Road to verified north and south junctions. Mix apartment setbacks, shops, walls and service lanes. |
| Civic centre | Bailey Road / Nehru Path past the museum area to Dak Bungalow. Fraser Road links the station precinct and Gandhi Maidan side. Use Exhibition Road as a second approach. Keep perimeter traffic outside lawns and plazas. |
| Historic east | Ashok Rajpath through PMCH, university and NIT approaches toward Patna City. Separate narrow alleys, market frontage, religious compounds and ghat stairs from through lanes. Verify one-way sections. |
| South | Station tracks form a barrier. Map Chiraiyatand crossing and Kankarbagh Main Road toward Kumhrar and Agam Kuan. Connect bypass and Zero Mile to the Gandhi Setu approach. No graph edges across tracks without physical crossings. |
| Elevated routes | Survey Chiraiyatand and the Exhibition Road / Chiraiyatand flyover system by deck. Record ramp endpoints, vertical clearance, pier footprints and movements under each deck. Preserve at-grade alternatives. |
| Riverfront | Treat Marine Drive as an alias of JP Ganga Path. Trace Digha toward LCT Ghat, the central access near AN Sinha, PMCH, Krishna Ghat and east toward Patna Ghat and Deedarganj. Check each access direction and construction status before inclusion. |

Use left-hand directed lanes, turn restrictions, median openings, stop lines and separate pedestrian edges. Model carriageways, footways, traffic, GPS and collision from one versioned centreline and cross-section dataset. Start with 3–3.5 m through lanes and measure exceptions against imagery. Do not widen historic lanes for convenience. Split parcels from actual block edges, then fill frontages with shop shutters, awnings, balconies, brick infill, plaster, rooftop tanks, poles, drains, autos and locally reviewed Hindi signage. Reserve fields for documented floodplain or agricultural parcels.

**Acceptance** — All advertised entrances must be reachable from spawn and have a legal return path. Check every directed edge for unintended dead ends, overlapping decks and broken tile seams. Drive a compact car and bus through turns, ramps and bridge joints. Explicitly mark restricted entrances, real cul-de-sacs and map limits. Use turnarounds before unfinished links.

## 3. Ganga and crossings

Trace the broad west–east Ganga north of central Patna, following the southeast turn downstream. Capture both banks, active channels, diara islands, sandbars, revetments and ghat toe lines separately from the road alignment. Use one dated water stage for the first build. A bank road can be inland, on fill or elevated over floodplain. Preserve those differences.

Build bathymetric edge strips with exposed silt, wet stone, vegetated shelves and stepped access. Use a channel-shaped mesh, current vectors, two scales of normal detail, shallow sediment gradients, muted sky reflection, pier wakes and boat wakes. Match collision to the bank profile and deck height. Test interrupted sightlines from street level, open views from the deck and the transition down to Gandhi Ghat.

- **West · Digha–Pahleja** — [JP Setu reference](https://en.wikipedia.org/wiki/JP_Setu). Approximately 4.56 km rail-cum-road structure. Model railway below, roadway above, repeated steel trusses, bearings, river piers, separated approach alignments and actual abutments. Continue to a surveyed Sonpur-side turnaround.
- **East · toward Hajipur** — [Gandhi Setu rehabilitation](https://www.pib.gov.in/newsite/PrintRelease.aspx?lang=2&reg=3&relid=146401) and [bridge views](https://en.wikipedia.org/wiki/Mahatma_Gandhi_Setu). Roughly 5.6 km road crossing. Use the rehabilitated parallel steel truss superstructures on concrete supports. Verify direction-specific approaches and exclude adjacent construction from routing.
- **Release gate** — Check span schedules, deck heights and lengths against engineering drawings. Distinguish total bridge lengths from wet channel widths. Require two connected landings, continuous collision, correct pier spacing and tested navigation in each permitted direction before enabling either crossing.

## 4. Landmark register and photo brief

Every row needs a finished original asset or verified reusable equivalent. **Study** means disconnected prototype, **proxy** means generic in-game infrastructure, **missing** means no dedicated Open World representation identified. These are placement zones, not measured pins. Use the [municipal guide](https://www.pmc.bihar.gov.in/tourist.aspx), [district attractions](https://patna.nic.in/places-of-interest/), [Bihar Tourism](https://tourism.bihar.gov.in/) and [Incredible India Patna](https://www.incredibleindia.gov.in/en/bihar/patna) alongside the linked photo plates.

| Site and status | Placement and identifying geometry |
|---|---|
| 1 · [Golghar](https://tourism.bihar.gov.in/en/destinations/patna/gol-ghar) · study | West of Maidan near the bank. Approximately 29 m high beehive granary, broad masonry foot, paired exterior spiral stairs, solid parapets and top platform. Match stair silhouette from the street. |
| 2 · [Gandhi Maidan](https://patna.nic.in/culture-heritage/) · study | Central civic ground east of Golghar. Trace the irregular rounded perimeter, actual gates, tree belt, paths and Gandhi statue on its plinth. Keep the large open interior intentional. |
| 3 · [JP Ganga Path](https://bsrdcl.bihar.gov.in/Document/Drawing_Volume_III_Part1_Stretch_A_B_C.pdf#page=6) · proxy | South-bank corridor. Separate embankment, divided surface road and viaduct modules, parapets, ramps, lighting and expansion joints. |
| 4 · JP Setu · proxy | Digha west crossing. Custom rail and road deck kit as above. |
| 5 · Mahatma Gandhi Setu · proxy | Eastern crossing west of the Takht precinct. Separate road truss kit as above. |
| 6 · [Sabhyata Dwar](https://consumeraffairs.gov.in/public/upload/admin/cmsfiles/menus/Tourist_Destinationmenu.pdf#page=6) · missing | North of Maidan in the convention precinct. Monumental central arch, smaller flanking openings, contrasting red and pale stone, sculpted crown and plaza. Preserve pedestrian setting. |
| 7 · [Gandhi Ghat](https://consumeraffairs.gov.in/public/upload/admin/cmsfiles/menus/Tourist_Destinationmenu.pdf#page=3) · missing | East by NIT. Broad receding stair flights, landings, sheltered platforms, railings and boat access. Route to the street head. |
| 8 · [Buddha Smriti Park](https://tourism.bihar.gov.in/en/destinations/patna/buddha-smriti-park) · missing | North of Junction on Fraser Road. Tall white Patliputra Karuna Stupa, glazed elements, circular terraces, axial paths and Bodhi planting. |
| 9 · [Takht Sri Patna Sahib](https://tourism.bihar.gov.in/content/dam/bihar-tourism/e_brochures/guru-circuit/guru-circuit-eng.pdf#page=2) · study | Eastern old city near Chowk. Ornate white multi-storey arcades, projecting balconies, clustered domes, gold finials and Nishan Sahib. Respect the enclosed courtyard. |
| 10 · [Bihar Museum](https://www.archdaily.com/889978/the-bihar-museum-maki-and-associates-plus-opolis) · study | Nehru Path west of the historic museum. Low interlocking pavilions, courtyards, weathering steel, pale stone, screens and recessed glazing. |
| 11 · [Patna Museum](https://tourism.bihar.gov.in/content/dam/bihar-tourism/catalogue/Ready-Reckoner-Book.pdf#page=104) · missing | Budh Marg precinct. Symmetrical red and cream historic frontage, central tower, verandas, domed rooftop pavilions and forecourt. |
| 12 · [Kumhrar](https://patna.nic.in/tourist-place/kumhrar-park/) · missing | East of Kankarbagh near the old bypass. Archaeological grounds, low remains, protected displays and paths. Depict surviving remains only. |
| 13 · [Eco Park](https://commons.wikimedia.org/wiki/File:Eco_Park_Patna.jpg) · study | Secretariat area east of zoo. Connected landscaped sections, pond edge, fountain, paths, hedges and railings. |
| 14 · [Patna Planetarium](https://consumeraffairs.gov.in/public/upload/admin/cmsfiles/menus/Tourist_Destinationmenu.pdf#page=14) · missing | Bailey Road near the historic museum. Broad circular auditorium dome on a lower public building, entrance canopy and forecourt. Check post-renovation cladding. |
| 15 · [Sanjay Gandhi Biological Park](https://tourism.bihar.gov.in/content/dam/bihar-tourism/catalogue/Ready-Reckoner-Book.pdf#page=94) · missing | Bailey Road near airport, west of Eco Park. Entrance frontage, ticket bays, compound wall, mature layered canopy and internal lake. |
| 16 · [Agam Kuan](https://www.incredibleindia.gov.in/en/bihar/patna/agam-kuan) · missing | East of Kumhrar near Gulzarbagh. Circular brick well with arched protective enclosure, grille and adjacent shrine setting. Keep cars outside. |
| 17 · [Padri Ki Haveli](https://www.incredibleindia.gov.in/en/bihar/patna/padri-ki-haveli) · missing | Old Patna near the Chowk approach. Historic church, pale rendered masonry, arched openings, cross and bell detail in a walled compound. Confirm façade from gate photography. |
| 18 · [Mahavir Mandir](https://patna.nic.in/tourist-place/mahavir-mandir/) · missing | Junction north forecourt beside the park precinct. Paired shikharas with metal finials, layered painted frontage and constrained pedestrian approach. |

**Evidence gate.** These links are design references. A complete multi-angle photographic survey remains outstanding. Before modelling each site, record a dated approach photo in each driving direction, frontal and oblique views, plan footprint, gate pin, roof profile and one scale measurement. Resolve changed façades and seasonal banks against the selected date. Compare renders at matching camera heights with all labels hidden. Reject a site if recognition depends on text. Place GPS pins on legal arrival edges only after approval.

## 5. Asset sourcing and rendering

- Commission or author the 18 site packages above in Blender from cleared references. Deliver editable sources, metre-scale GLB, three LODs, simplified collision, pivots, material atlas and provenance sheet. No verified ready-made Patna hero model is approved. Reuse study code only after comparison. Keep GP assets independent.
- Additional original kits needed include Junction frontage and rail infrastructure, street modules, shop-house and apartment façades, institutional walls, utilities, ghat furniture, river craft, traffic and regional trees. Use [Poly Haven models](https://polyhaven.com/models) and [ambientCG](https://ambientcg.com/) as CC0 candidates for minor props, plaster, paving, steel and soil. Check individual downloads, scale and mobile cost. Reference photos are not texture licences. Record author, URL, licence snapshot, attribution, edits and redistribution clearance per asset. Review [OSM attribution and data terms](https://www.openstreetmap.org/copyright) before shipping derived data.
- Future implementation would use an opt-in Open World provider with independent scene, routing, collision, saves and resource disposal. Keep the existing provider as default and fallback. Use versioned IDs for destinations. No changes to shared course builders, physics, lighting globals or championship data.
- Keep a coarse graph resident. Stream 256 m cells asynchronously, prioritising the driving direction and loading collision ahead of visuals. Keep at least braking distance plus two seconds of travel ready. Hold the previous tile until its replacement is usable. Batch by material per cell, instance repeated props, use compressed KTX2 atlases and mesh compression. Pool traffic and release GPU buffers on eviction.
- Start with detailed façades inside 100 m, simplified blocks to 400 m and skyline proxies beyond. Use screen size with hysteresis for towers and bridge spans. Bake ambient shading, use a local sun shadow region, cheaper water reflections on mobile and a persistent distant bank. Reduce shadows, reflections and resolution before removing buildings or collision.

### Proposed budgets, pending profiling

| Whole frame including car and UI | Mobile baseline | Desktop baseline |
|---|---:|---:|
| Internal resolution / target | 720p / 30 fps | 1080p / 60 fps |
| p95 frame time | ≤33.3 ms | ≤16.7 ms |
| Main thread / GPU targets, overlapping | 12 / 27 ms | 7 / 13 ms |
| Draw calls including shadows | ≤180 | ≤450 |
| Visible triangles | ≤350k | ≤1.2M |
| Estimated resident textures + geometry | ≤180 MiB | ≤512 MiB |
| Main-thread streaming work per frame | ≤2 ms | ≤1 ms |
| Initial compressed district payload, excluding base game | ≤8 MiB | ≤20 MiB |

Profile on named physical devices before locking targets. Capture three 90-second runs per tier with cold and warm caches at spawn, dense market, ramp and mid-bridge. Record p50/p95/p99, stalls over 100 ms, renderer counters, transfer and retained memory after three loops. Require zero missing collision tiles and no sustained memory growth. Test mode exit and re-entry, offline fallback and rapid U-turns.

## 6. Approval sequence

1. **Current stop** — Review this scope, central slice, reference gaps and budgets. No code or asset work authorised by this document.
2. **Survey and baseline** — After approval, archive current working files without disturbing local changes. Capture baseline Arcade, Championship, Police and Open World runs. Pin dated roads, banks, gates and legal data sources. Review a georeferenced overlay before art production.
3. **Independent central slice** — Validate graph, scale, curbs, collision and street enclosure. Build Golghar, Maidan, Dwar and their surroundings. Require label-free recognition, legal return routes and performance capture before expansion.
4. **River and west** — Build channel, ghats, JP Ganga Path and Digha connection. Add JP Setu only with both landings. Extend museum, zoo and park corridors.
5. **Station, east and south** — Complete station precinct, flyovers, historic east, archaeology sites, bypass and Gandhi Setu. Verify all 18 inventory entries individually.
6. **Release review** — Compare protected modes with baselines, check licences, profile devices and test switching back to the original provider. Publish an explicit coverage map and remaining gaps. Switch defaults only after separate acceptance.

