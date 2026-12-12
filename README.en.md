# AEROFLOW · FPV Drone Game

[日本語](./README.md) | [中文](./README.zh.md) | **English**

A browser game for drone flying, bombing, and machine-gun target practice, with chase, top-down aiming, and first-person views. React, TypeScript, Vite, and Three.js provide the interface and 3D rendering. Rust compiles to WebAssembly and handles flight, wind, geography queries, bombs, and batched scene and animation calculations. No account, backend, or paid API is required.

Play online: [GitHub Pages](https://kai987.github.io/FPV-drone-game/) · [Sites](https://aeroflow-fpv-drone-game.huamengdiqidiguo.chatgpt.site/)

## Features

- Seven fictional FPV drones with distinct shapes, colors, and handling. Hangar thumbnails, the rotatable large preview, and the flying drone share the same 3D model. Browse hardware settings and game flight parameters.
- Six independent maps, each with eight checkpoint rings, five practice targets, and its own minimap. Choose a timed challenge or free flight, and Assisted or Sport handling.
- Calm, Breeze, Moderate, and Strong wind with eight base origin directions. Takeoff starts at the base direction, then the actual direction shifts smoothly over time. Wind speed also varies with time, position, and altitude. Headwind, tailwind, and crosswind affect actual ground speed and trajectory. Live instrument degrees show where wind comes from; the compass beside the minimap shows where it blows. Pause freezes the wind field.
- The original six aircraft carry six bombs with automatic reloading, smoke and debris on land, and splashes and ripples on water. GUARDIAN carries an underslung machine gun with muzzle flashes, tracers, impacts, and automatic reloading. The first hit on each target earns 100 base points.
- Day/night switching, a drone searchlight, lit windows, urban streetlights, and a harbor lighthouse. Optional motor, checkpoint, and bombing audio is muted by default.
- A draggable, zoomable minimap, live telemetry, pause/restart, fullscreen, and multitouch mobile controls.
- A settings dialog with Auto / Low / Medium / High graphics, touch sensitivity, acceleration time, and vertical inversion. The browser remembers map, drone, and other preferences.
- Instantly switch the header selector between **中文 / 日本語 / English**. Chinese is the default. The language is stored as `zh / ja / en` under `aeroflow-language` in localStorage. Switching preserves flight position and progress, the map, ammunition, wind, minimap view, and the existing 3D renderer. Flying and language switching still work when local storage is unavailable.

Both handling modes automatically hover in calm air. Wind causes drift that needs correction. Sport offers higher speed, more inertia, and stronger banking feedback. This is an accessible game model, not a professional Acro/Rate, gravity-based flight, or real aerodynamic simulator.

## Six maps

| Map | Flying envelope | Area | Scenery |
| --- | --- | --- | --- |
| Pine Valley · PINE VALLEY | 3.6 × 3.6 km | 12.96 km²; approximately 13 km² in the UI | Rolling terrain, pine woods, meadows, a river, Emerald Lake, and Pine Shadow Lake |
| Industrial Factory · IRON WORKS | 7.2 × 7.2 km | 51.84 km²; approximately 52 km² in the UI | Industrial avenues, outer production districts, tanks, chimneys, pipes, and logistics yards |
| Harbor · SEA PORT | 7.2 × 7.2 km | 51.84 km²; approximately 52 km² in the UI | Coastal warehouses, container piers, gantry cranes, cargo ships, and open sea |
| Red Dune Desert · DUNE FRONTIER | 4.8 × 4.8 km | 23.04 km²; approximately 23 km² in the UI | Rolling dunes, red mesas, rock pillars, cacti, and camps |
| City Centre · CITY CENTRE | 4.8 × 4.8 km | 23.04 km²; approximately 23 km² in the UI | High-rises, glass facades, grid avenues, crosswalks, and plazas |
| Alpine Ridges · ALPINE RIDGES | 4.8 × 4.8 km | 23.04 km²; approximately 23 km² in the UI | Alpine valleys, snowy peaks, ridges, pine forests, and rock faces |

Watch balloons and swifts over the valley, steam drifting above the factory, and gulls and moored sailboats at the harbor. Windsocks react to wind at both industrial maps. The desert has 18 layered sandstone outcrops and swirling dust. Downtown traffic follows the lights, and paragliders circle above the alpine valley in light snow. Moving scenery is decorative. The new outcrops, traffic signal posts and windsock masts have collision volumes.

The mountain map has an 800 m altitude ceiling; all other maps have a 450 m ceiling. The factory and harbor have about four times their original area, retaining their spawn points and training routes. New districts and facilities provide the expansion; buildings are not scaled up.

- **Valley:** Three country cabins, a wooden bridge, walking and grazing cattle and sheep, and river/lake fish schools. Water features multiscale waves, river-aligned texture flow, shallow-water transitions, and reflected sky and mountains. Rocks show mineral grains, cracks, and moss, with shrubs and gravel along the banks.
- **Factory:** 190 buildings, 41 tanks, 15 chimneys, 40 trucks, 30 pipe segments, and 1,023 containers, with 101 buildings in the central district. Fly below elevated structures or land on supported roofs.
- **Harbor:** 125 warehouses, nine piers, nine gantry cranes, 27 trucks, four cargo ships, two breakwaters, and 2,932 containers, with 54 warehouses in the central district. Each of the six new piers is 960 m long. The sea has waves, reflections, and shore foam; the lighthouse has a rotating beam at night.
- **Desert:** Follow an independent route over rolling dunes and wind-carved mesas. Red rock pillars, rock formations, cacti, and camps create a landscape distinct from the valley.
- **Downtown:** The 198 lots use seven architectural forms, including curtain-wall offices, podiums and setbacks, twin towers, courtyard housing, masonry blocks, hotels, and crowned towers. Facades have mullions, sunshades, balconies, shop entrances, and rooftop equipment. Night lighting varies by building, floor, and room. Structural pieces and stepped roof support share the Rust collision geometry.
- **Mountains:** Explore asymmetric multi-summit crowns, branching broken ridgelines, glacial cirques, and stepped cliffs. Unequal peak positions, elevations, and shoulder widths replace regular cone silhouettes. Dedicated alpine rock and wind-packed snow textures blend by slope, aspect, and elevation, exposing rock on cliffs and retaining snow on shelves. Rust and rendering use common terrain calculations, with finer ridgelines also shown on the minimap.
- **Roads:** Each industrial map retains 21 main-road crossroads with zebra crossings and stop bars on all four approaches. Shared service roads connect the loading entrances of all 190 factory buildings and 125 harbor warehouses, avoiding buildings, cargo, tanks and the shoreline. The factory adds 148 T-junctions and 11 crossroads; the harbor adds 88 T-junctions and 7 crossroads. Long service roads have center dashes and junctions have zebra crossings; only the terminating approach stops at a T-junction. The 3D pavement, ground cutouts and minimap share the complete metre-scaled road layout.
- **Switching:** On first entry, all six maps prepare their scenes, textures, Rust services, and day/night shaders, with per-map progress. Flying is enabled only after all are ready. Switching reuses cached scenes, returns to the selected map's spawn point, and resets the route, timer, ammunition, and score. Drone, game/handling mode, wind, day/night, sound, language, and camera view are retained.

## Seven drones

| Game drone | Frame and color | Assisted / Sport speed limit |
| --- | --- | --- |
| CINE | Compact duct guards, orange | 51.8 / 88.1 km/h |
| FLOW | Balanced standard X frame, green | 72.0 / 122.4 km/h |
| RACE | Narrow racing frame, red | 97.2 / 165.2 km/h |
| RANGE | Long arms, large battery, and tall antenna, blue | 64.8 / 110.2 km/h |
| VECTOR | Low fairing and symmetrical speed X frame, cyan | 152.9 / 260.0 km/h |
| FALCON | Long axial center pod and four parallel motor pods, gold | 211.8 / 360.0 km/h |
| GUARDIAN | Heavy octocopter, underslung gun gimbal and tall skids, olive/bronze | 54.7 / 93.0 km/h |

These are ordinary, calm-air game limits calculated from the shared flight configuration. Actual ground speed depends on wind, turns, acceleration, and braking. **All drones are fictional game configurations. Hardware and endurance are also fictional settings, battery drain is not simulated, and these values are not product measurements or world records.**

Drag the large hangar preview to rotate, use the wheel or pinch to zoom, and reset to restore the view. Opening the hangar during flight pauses the game. Changing drones requires returning to the spawn point through “Return to start and apply.” FALCON's main axis is upright while hovering and tilts toward the flight direction when moving forward.

VECTOR is inspired by the [2017 DRL RacerX record report](https://www.guinnessworldrecords.com/news/commercial/2017/7/the-drone-racing-league-builds-the-worlds-fastest-racing-drone-482701), and FALCON by [AirShaper's Peregreen V4 case study](https://airshaper.com/cases/peregreen-v4-fastest-drone). The hangar separates prototype references from game performance. Model shapes are game adaptations.

## Controls

| Action | Key or interface |
| --- | --- |
| Forward / backward | W / S |
| Strafe left / right | A / D |
| Turn left / right | Q / E, or left/right arrow keys |
| Ascend / descend | Space / Shift |
| Look up / down | Up/down arrow keys |
| Pause | Esc |
| Pause / resume | P |
| Restart from the spawn point | R |
| Drop a bomb | B, or the bombing button (original six aircraft) |
| Machine gun | GUARDIAN: hold F, the left mouse button in locked mouse look, or the fire button; release to stop |
| Mobile gun aiming | GUARDIAN: drag the right-side Drag to aim area; flight gestures remain on the left |
| Day / night | N, or the header day/night button |
| Chase → top-down aiming → first-person | V, or the camera button at the upper right of the scene |
| Minimap zoom | − / +: 1×, 2×, 4×, 8× |
| Browse the minimap | Mouse or single-finger drag; arrow keys when the minimap has focus |
| Restore minimap following | Follow button, or Home when the minimap has focus |
| Minimap overview | Click the magnification or Route/Overview preset to return to 1× |
| Interface language | Header 中文 / 日本語 / English selector |

Click the 3D scene during flight to enable mouse look. Esc releases the mouse and pauses. Switching browser tabs or losing window focus also pauses automatically. After takeoff on mobile, control flight with gestures on the flight view. Hold one finger to accelerate gradually from low speed; input reaches the selected aircraft and mode’s maximum after about two seconds by default. Drag up/down for forward/backward flight and left/right to strafe. Drag a second finger up/down to climb/descend and left/right to turn; both fingers can work together. Releasing a finger clears its axes and flight physics slows the aircraft. Assisted mode brakes faster, and wind can still cause drift. Bombing, wind direction, and the minimap sit in a panel below the flight view. Dragging or zooming the minimap does not steer the aircraft. Inputs, selectors, and modal dialogs isolate flight shortcuts to prevent accidental movement or bombing while using the interface.

On mobile, use “Flight menu” to collapse the map, game mode, and flight mode selectors. Start, pause, resume, and return-to-start controls remain available. Takeoff and resume automatically collapse the panel; reopening it during flight preserves position and elapsed time. Changing the panel or rotating the screen releases held gestures. At 360×640, collapsing increases the flight view height from 182px to 322px.

Touch gestures are enabled only when the primary pointer is coarse; narrowing a desktop window keeps mouse and keyboard controls. Gesture areas accept touch input only and clear active gestures when the input capability changes.

### Graphics and control preferences

Changing quality during a flight applies the new rendering resolution immediately. Resume at the same position and time. Shadows, panoramas and terrain detail change when you return to the start, press `R` to restart, or begin another flight from the results screen. Changing a preset before takeoff prepares all six maps again.

Auto on touch-first devices and Low on all devices use smaller tree, grass, rock and snow textures. Medium and High use the original textures. The panorama is selected separately as shown below.

| Quality | Panorama texture width | DPR cap | Shadow-map side |
| --- | --- | --- | --- |
| Auto | Touch-primary 3548; otherwise 3548 or 7096 | Touch-primary 1.25; otherwise 1.75 | Touch-primary 512; otherwise 1024 |
| Low | 3548 | 1.0 | Shadows off |
| Medium | 3548 | 1.5 | 1024 |
| High | 7096, or 3548 under GPU limits | 1.75 | 2048 |

The rendering pixel ratio also never exceeds the device’s own DPR. Auto detects the primary input capability; desktop panorama selection additionally uses viewport width and GPU limits. Only High uses 2048 shadows. Quality controls pixel ratio, shadows, and decorative visibility distance without changing flight physics or courses.

Touch sensitivity ranges from 0.5× to 2.0× (default 1), and acceleration to maximum input ranges from 500 to 4000 ms (default 2000 ms), with optional vertical-input inversion. `aeroflow:preferences` stores map, drone, game/handling mode, base wind, day/night, camera, sound, quality, and touch settings. Position, ammunition, and progress are not saved; reopening starts at spawn. A saved sound-on preference still requires a user gesture before audio plays. Flying remains available when storage is blocked.

### Flight, wind, and target practice tips

- **Timed challenge:** Fly through the illuminated rings in order, approaching their front side. Collisions slow the drone and add three seconds; persistent contact has a penalty cooldown. **Free flight** has no ring requirement or collision time penalty.
- Game and handling modes are locked while flying or paused. Return to the spawn point to change them. Wind can be adjusted at any time: opening settings pauses the game, and applying changes preserves position, time, and ammunition until you resume manually.
- The default breeze uses northwest as its base direction and causes slight drift. Select Calm, then hold W to practice the first two rings. Wind names and live degrees indicate its origin: a north wind blows north to south. The compass arrow indicates its destination. Actual direction changes smoothly on its own; watch the degrees and arrow, then steer against the drift. Direction and speed freeze while paused, and restarting begins at the base direction. Assisted reduces drift; Sport requires more active correction.
- A practice target is directly below the spawn point. Take off, press V for top-down aiming, then B to drop a bomb. Bombs inherit drone velocity; the reticle marks the point below the drone, not a predicted impact.
- On the original six aircraft, after all six bombs are used, reloading takes three seconds. Each of the five targets awards 100 base points on its first hit. Bombing scores are separate from ring timing, and bombing works in both game modes. Pause freezes bombs, explosions, and the reload timer; restarting restores ammunition, targets, and score.
- **GUARDIAN machine gun:** Fictional arcade settings are 40 rounds per magazine, 24 shots per second, and a 2.4-second automatic reload. Hold F or the fire button to shoot and release to stop; holding through reload resumes firing afterward. Bullets leave the underslung muzzle toward the point indicated by the center reticle. Use V for top-down or FPV view. Use mouse/arrow keys on desktop; on phones, drag the right aiming area, fly with gestures on the left, and hold the fire button below. Menus, pause, and lost focus stop firing; press again after resuming.
- Each new practice target cleared within 30 seconds of the previous one increases the multiplier by one, up to ×5. Clear all five with your starting supply for a 250-point bonus and a possible 1,750 points. Pausing freezes the combo clock. The pause and finish screens show your score and best combo. Practice points do not affect race times.
- Light-blue fish icons on the valley minimap mark schools. Near the river bend east of spawn, downstream of the wooden bridge, or at a lake, hover about 2–8 m above water and use top-down view. High or horizontal views can be obscured by reflections.
- Water contact stabilizes the drone. The camera, drone, and bombs share ground/water queries. Explore both lakes along the river in free flight, or cruise the full industrial-map envelope.

Personal bests are stored in the current browser's localStorage, separated by map, drone, handling mode, wind strength, and base origin direction. Calm records ignore direction. Records for dynamic wind and denser urban maps are stored separately from earlier windy flights and urban records. Calm Valley flights still read older records for the same drone and handling mode; original records are retained. Manually changing wind mid-run excludes that flight from personal bests; automatic direction shifts do not. Restarting restores eligibility. Flying remains available when storage is blocked. Revised city structures and alpine terrain use separate route-revision records; earlier records remain in storage.

## Run locally

Development requires **Node.js 22.18+ (24 recommended)**, npm, and Rust/Cargo managed by rustup. [rust-toolchain.toml](./rust-toolchain.toml) pins **Rust 1.93.0** and the **`wasm32-unknown-unknown`** target. On first use, rustup prepares the configured toolchain.

Players only need a browser with **WebGL 2, WebAssembly, and hardware acceleration**; Node.js and Rust are not required to play.

```sh
npm ci
npm run dev
```

Open the address printed in the terminal, normally [http://127.0.0.1:5173/](http://127.0.0.1:5173/).

```sh
npm run build:wasm # Build Rust and update WASM separately
npm test           # Build WASM, run native Cargo and Node tests
npm run check:generated # Read-only comparison of canonical and generated terrain
npm run check      # Generated-data check, npm test, then TypeScript checks
npm run build      # Build WASM, check TypeScript, generate dist/
npm run preview    # Preview existing dist/, normally http://127.0.0.1:4173/
npm run test:e2e:install # Install Chromium on first use
npm run test:e2e         # Playwright browser smoke tests
```

After `npm run build`, run `npm run bench:startup` to measure first and repeat visits until all six maps are ready for takeoff. [Benchmark conditions and results](./docs/loading-performance.md)

The canonical alpine layout is [`data/alpine-terrain.json`](./data/alpine-terrain.json). `node scripts/generate-alpine-data.mjs` emits tracked TS/Rust constants; ordinary WASM builds regenerate them as well. `npm run check:generated` and `npm run check` reject stale or hand-edited outputs without repairing and hiding the drift. Independent TS and Rust mathematics, 1481-point height comparisons, multi-summit shape tests, and continuity checks remain in place.

Development, tests, and production builds generate WASM. `check` first verifies generated-data consistency, then runs the same tests. The development server does not watch Rust source. After Rust changes, run `npm run build:wasm` or restart `npm run dev`. `src/game/generated/flight_core.wasm`, Cargo's `target/`, `node_modules/`, and `dist/` are ignored build/dependency outputs that the commands above recreate from a fresh checkout.

Game artwork ships with the repository; no generative AI is called at runtime. Fonts may load from Google Fonts and fall back to system fonts offline or when unavailable. There are no account, database, paid API, or server-secret dependencies.

## Build and deploy

**`dist/` from `npm run build` is the complete static website**, containing HTML, JavaScript, CSS, WASM, and artwork. Publish that directory to a static host. Publishing source alone or opening the source HTML directly does not run the production game. Vite's `base: './'` supports subdirectories, including GitHub Pages' `/FPV-drone-game/`. The WASM loader supports streaming compilation and falls back to ordinary compilation of the same bytes if the host's MIME type is unsuitable.

GitHub Pages setup:

1. In **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**.
2. Push changes to `main`. [pages.yml](./.github/workflows/pages.yml) installs Node.js 24 and Rust 1.93.0's WASM target, then runs `npm ci`, `npm run check`, `npm run build`, and `npm run test:e2e`.
3. The workflow uploads `dist/` as the Pages artifact and deploys to the `github-pages` environment. Failed checks or builds prevent publication.
4. Confirm both `build` and `deploy` succeed, then open the [Pages game](https://kai987.github.io/FPV-drone-game/) and verify loading and takeoff.

You can also select `main` in **Actions → Deploy game to GitHub Pages → Run workflow** to redeploy manually. Pull requests and pushes outside `main` run the [shared validation job](./.github/workflows/ci.yml). On `main`, Pages calls that job once and deploys the tested `dist/` artifact. `dist/` and generated WASM are not committed. Ordinary CI success does not establish deployment completion. Workflow reference: [GitHub custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

The build writes `version.json` into `dist/`, and settings shows the build ID from the same `BUILD_INFO`. `sourceRevision` is the build repository’s Git HEAD; `sourceDirty` records uncommitted changes; `sourceFingerprint` fingerprints source and the actual WASM. Dirty builds are labelled, and only clean builds link to a source commit. To compare GitHub Pages and Sites, check `buildId` and those three fields from the same production `dist/`. Sites’ storage commit belongs to a separate Git history and is not automatically the GitHub source SHA.

A GitHub commit link is shown only when origin is verified as this GitHub repository. Separate Site repository histories show a text revision instead of inventing a GitHub link.

## Rust and rendering architecture

- **Rust/WASM:** Flight position, velocity, attitude, and wind; terrain, rivers/lakes, bridges, roofs, decks, and obstacle spatial grids; bomb trajectories, first hits, scoring, and reloading; generation of woods, rocks, shrubs, terrain colors, and water textures; batched fish, livestock, and explosion animation calculations.
- **TypeScript/Three.js:** Input, shared map/drone configuration, rings and timing, audio, language and interface, plus geometry, materials, cameras, GPU water/fire/vegetation shaders, and 3D rendering.

One game shares one WASM instance and WebGL context. Each map owns independent world, flight, and weapon services. Services have their own buffers and lifecycles; adapters reacquire views after memory growth. Each fixed 1/60-second simulation step calls `simulate_world_tick` once for flight and wind; bombs, reloading, timing, and collision cooldowns use the same step. Slow render frames catch up through multiple steps, capped at 15 steps per frame. Time beyond 0.25 seconds is discarded consistently; pause/resume never catches up time spent in the background. Three.js interpolates position and attitude for rendering, and flight and bombs query the same Rust world directly.

Maps are scenes generated from shared configuration and procedural models, not complete 3D map files packed into Rust. Industrial buildings, rotated cargo, piers, breakwaters, and ship hulls use the same metre-based layout for rendering, the minimap, and Rust collisions. Nine piers and two breakwaters are uploaded once into Rust's land union, keeping terrain/water classification and support heights consistent.

Initial loading reuses decoded images, overlaps texture downloads with scene preparation, and serially compiles and warms all six maps’ day/night GPU resources. Trees use instanced billboards. Basic urban structures are instanced by material; urban and alpine decorations use spatial chunks with visibility distance selected by graphics quality. Night streetlights use a fixed pool of eight lights. All map and rendering resources are released when leaving the game.

The idle background updates at about 12 FPS. Paused and finished scenes render on demand; the main scene stops drawing behind the hangar, guide, or wind dialog and while the page is hidden. Day/night and camera changes still redraw a paused scene, and resuming never catches up paused time. A lost WebGL context clears movement and firing input and pauses flight. Restoring the view preserves position, ammunition, and score until manual resume. Startup interruptions and runtime errors display a reload action.

Original TypeScript mathematics and frozen older scene/explosion equations remain independent test references. Production uses Rust services and shows a load failure instead of silently switching to JS physics. WASM calculations still run synchronously on the main thread, without a Worker. No FPS improvement is claimed for the Rust migration or map optimization; performance changes require separate measurement.

During flight, the game measures FPS, frame intervals, CPU time for simulation, scene updates and render submission, plus draw and resource counts. Sustained slow pacing lowers rendering pixel ratio in stages; stable pacing allows cautious recovery. Coarse-pointer devices target 30 FPS and other devices target 60 FPS, with pixel ratio capped by device DPR and the selected quality preset. Reports update about once a second in the game canvas `data-performance-metrics`. These are CPU and frame-pacing measurements, not GPU execution time or a guarantee of reaching the target FPS.

### Main directories

```text
rust-toolchain.toml          Rust version and WASM target
rust/flight-core/            Rust core, batch ABI, and native tests
data/alpine-terrain.json     Canonical alpine layout
scripts/generate-alpine-data.mjs Generate/check TS and Rust terrain constants
scripts/build-wasm.mjs       Build and update WASM
scripts/optimize-textures.mjs Offline texture re-encoding
src/App.tsx                 Page, settings, and game state
src/i18n/                   Language context, storage, and translation catalogs
src/components/             Telemetry, minimap, guide, hangar, and touch controls
src/game/engine.ts          Frame loop, input, and challenge flow
src/game/rust-runtime.ts    Shared WASM instance and memory views
src/game/*-simulation.ts    Flight, weapon, scene, and animation adapters
src/game/world-kernel.ts    Shared geography and Rust world queries
src/game/map-*.ts           Map catalog, layouts, and preparation cache
src/game/urban-*.ts         Urban scenery, roads, sea, and sky
src/game/exploration-*.ts   Shared desert, downtown, and mountain layout, terrain, and rendering
src/game/drone*.ts          Drone configuration and shared 3D models
src/game/world.ts           Map entry point and valley scenery
src/game/landscape.ts       Valley bounds, rivers/lakes, and terrain reference
src/game/rural*.ts          Rural layout, models, and animals
src/game/water.ts           Multiscale water textures and reflections
src/game/records.ts         Personal bests by condition
src/game/generated/        Generated WASM; not committed
public/assets/              Bundled artwork
tests/                      Native WASM integration and independent references
docs/design.md              Design and validation notes
docs/asset-licenses.md      Asset sources and offline processing records
```

## Validation

`npm run check` checks generated-data freshness, runs native Cargo tests and Node tests using the real WASM file, and checks TypeScript. `npm run build` validates production output; `npm run test:e2e` runs Chromium browser smoke tests. Test counts grow with features; use command results as the current count.

Coverage includes numerical compatibility across seven drones, two handling modes, four wind strengths, eight directions, and 30/60/120 fps; complete Valley and urban eight-ring routes using ordinary controls; pause, invalid time steps, bounds, bridges, roofs/decks, elevated and rotated-object collisions, weapon lifecycles, layered impact surfaces, records and language storage, map caching, and resource cleanup. Seeded scenery, complete terrain heights/colors, water textures/flow, batched fish/livestock/explosion animation, expanded-map roads, berths, land/water boundaries, and minimap bounds are also checked.

CI runs Playwright’s Chromium smoke suite at desktop 1440×960 and mobile-equivalent 390×844. Browser checks cover six-map preparation, map/drone/day-night/settings interactions, rendered output, and console health. Mobile viewport and touch emulation are not physical-device GPU benchmarks; Safari on physical iPhone/iPad devices remains unverified. Real drone performance is outside the test scope.

Desktop and touch tests each run in three parallel shards against one production build. Each runner uses one Playwright worker to avoid CPU contention during software rendering. Each shard has a 30-minute test limit and a separate report retained for seven days. Pages publishes the tested build only after all six shards pass.

New commits cancel superseded checks on the same branch or PR. After a branch build, CI checks for a queued or running PR workflow for the same repository, branch and commit. If it finds one, only the PR runs the browser suite. If the lookup fails, the branch runs the full suite.

Linux CI uses software rendering, with a 60-second limit for actions and captures. Touch-flight evidence is captured after the gesture assertions and a pause. To exercise the same rendering path locally after a production build, run `CI=1 PLAYWRIGHT_SOFTWARE_WEBGL=1 npm run test:e2e`. To reproduce just the first desktop shard, append `-- --project=chromium-desktop --fully-parallel --shard=1/3`.

## Artwork and license

The snowy-mountain, pine-valley, and blue-sky panorama began as a 1774×887 image generated with built-in Image Gen, then received 4× Real-ESRGAN upscaling. A 7096×3548 HD WebP or 3548×1774 mobile version is selected according to graphics quality, primary input, viewport width, and GPU capability. This is enhanced artwork, not native 7K/8K photography. The sky follows the camera, forests below the horizon transition into fog, and rivers/lakes share the panorama for reflections.

Transparent pines, grass, and weathered-rock textures are also generated artwork converted offline to WebP. Pine RGBA values are preserved pixel for pixel; grass and rocks retain their original dimensions. Texture optimization did not replace the HD panorama. Encoding tools are offline utilities, not player or build dependencies. Sources, processing commands, license notes, and SHA256 values are documented in the [asset records](./docs/asset-licenses.md) and [design notes](./docs/design.md).

The HUD and controls use HTML/SVG, with Lucide icons. Fonts use Manrope/Noto Sans with system fallbacks. Source code is covered by the repository's [MIT License](./LICENSE). Asset provenance and third-party tool licenses are described separately in the asset records; software licenses are not presented as licenses for generated images or model weights.
