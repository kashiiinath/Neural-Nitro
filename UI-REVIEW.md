# Neural Nitro interface review

[Open the screenshot gallery](screenshots/paddock/index.html) · [Home](screenshots/paddock/1366/home.jpg) · [Arcade results](screenshots/paddock/marine-classified.jpg) · [Final standings](screenshots/paddock/marine-final.jpg)

The local web build is in the repository root. The editable game is in game/. From that directory, run `npm run dev` for development or `npm run pages` to rebuild the static files. No remote deployment was made.

## Screen-by-screen review

“Updated” indicates a layout, content or interaction change. “Retained” means the existing presentation or navigation remains substantially intact. “Partial” identifies work short of the full brief. The gallery includes deliberately triggered error and timeout states.

| Screen | Status | What players can use |
| --- | --- | --- |
| Startup | Updated | Marine Drive loading indicator, reduced motion and a reload action on startup failure. No invented progress percentage. |
| Home | Updated | Existing live night camera, bridge and KASHI #07. Play Now recalls the last mode. Game Modes opens the same chooser on Arcade. Garage and Settings remain direct links. |
| Mode selection | Partial | Twelve choices with descriptions and animated line diagrams. These are illustrative graphics, not recorded or live mode footage. LAN is marked as requiring a host. |
| Arcade circuits | Partial | Existing animated flyovers, course map, real facts and time selection. Updated selection and action emphasis. Patna GP and Marine Drive remain first. Marine Drive is night only. |
| Practice | Retained | Entry and exit map, timed section selection and personal bests. |
| Garage | Updated | All six vehicles, category filters, 3D preview, camera controls and comparisons relative to the fastest or highest-rated vehicle in each statistic. |
| Customization | Updated | Contextual guidance, paint, wheel, part, driver livery and lighting choices on supported vehicles. The stock car uses its separate team livery picker. Driver names and numbers are presets. |
| Race setup | Updated | Transmission choice plus a read-only brief for the actual vehicle, start, circuit difficulty, conditions and applicable race distance and grid. No adjustable weather, lap count or AI settings were added. |
| Arcade intro | Partial | Existing camera sequence, rolling formation, lights and skip control with circuit distance and starting position. Other events retain their own starts. |
| Arcade HUD | Updated | Checkpoint progress strip supplements existing position, lap, speed, gear, RPM, timer and minimap. |
| Open World and map | Updated | Vehicle, speed and gear hierarchy, district and route guidance, two-column destinations and expanded map. Driving continues with the map open. |
| Police Chase | Updated | Existing heat, distance and pursuit state plus capture and escape progress bars. |
| Drift Competition | Partial | The existing solo score, target, angle, combo and countdown remain. The unrelated lap board is hidden. There is no competitive field to rank. |
| Time Trial | Retained | Existing ghost, personal best, sector HUD and session report. |
| Pause | Updated | Session details, tighter action spacing and current selection. Resume and restart use existing handlers. Exit still follows each mode's original route. |
| Race results | Updated | Lap breakdown and personal statistics alongside a scrollable 40-entry race snapshot. Use up and down or the D-pad. The top three recorded finishers are highlighted. No separate new 3D podium. |
| Records | Partial | Existing local leaderboards and filtering with shared visual styles. |
| Championship | Updated | [Six-round championship gallery](screenshots/championship/index.html). The new calendar starts with the two Patna rounds and ends at Crescent Bay. Saved seasons, separate mirror records, standings, trophy and victory drive are supported. |
| Settings | Updated | Category descriptions, grouped audio mix and display controls. Existing scenery detail, HUD, fullscreen, units, camera shake, audio and input controls remain. No new resolution, reflections or shadow controls. |
| Controls | Partial | Existing keyboard, controller, touch and wheel bindings and calibration screens with shared focus styles. |
| Split screen and LAN | Partial | Existing setup and local host guide with updated styling. Network and split race interfaces remain substantially unchanged. |
| Credits, updates and ceremony | Retained | Original notices, release notes, championship trophy and victory sequence. |

## Reading race results

The classification follows the game's distance order at the finish or timeout. Times are recorded on the first simulation tick at or beyond the finish line. AI cars can change distance order after crossing. Gaps are displayed only when both timestamps exist and the difference is nonnegative. Cars still racing are labelled On track. Rival names come from the game's sponsor and livery data. A championship timeout retains the scoring system's DNF convention. An Arcade timeout shows on-road position.

## Verification and limits

- Chrome captures at 1920 × 1080, 1366 × 768 and 800 × 480 cover the main flows. The Marine Drive race and standings series uses 1000 × 600. Some tests invoke game methods directly to reach specific states and pause the animation loop for deterministic captures.
- `node tests/paddock.mjs 8` exercises navigation, circuit count, loading failure, pause/resume, results count and screenshots. It reports buttons outside viewport bounds, excluding known scroll containers. It does not establish that every element is overlap-free.
- `npm test`, `npm run test:split`, `npm run test:lan` and `node tests/showroom.mjs` exercised driving, input, network sessions and persistence. The championship menu test now expects the calendar instead of requiring course names to be absent.
- `node tests/marine.mjs` checked gates, actual race timing, the last round handoff and a final timeout. `node tests/season.mjs` traversed six rounds with a scripted driver, including timeouts. The hero camera no longer reselects Marine Drive when another track is being prepared.
- Production TypeScript and Vite build passed with a large-chunk warning. The renderer, vehicle assets, driving physics, AI and track geometry were retained. Removed an unused local variable in patnaCity.ts for the compiler.
- Physical controllers, touch hardware, portrait screens, multiple physical LAN devices, all nested options and every final ceremony frame were not manually verified. Automated input and LAN tests use simulated devices and clients. No online service or remote publish was performed.

