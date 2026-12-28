# Three.js control scene

This browser scene is the comparison baseline for the Godot Slice 0 proof. A running Godot build establishes feasibility. The control makes it possible to compare the two implementations on the same part of central Manaus before deciding which stack better meets the slice criteria.

## Run, build and test

From the repository root, install dependencies with `npm install --no-package-lock` if needed. Then use the scripts in [package.json](../package.json).

```bash
npm run dev
npm run test:control
npm run build
npm run preview
```

- With `npm run dev`, open `http://localhost:3000/control/`.
- `npm run test:control` runs the control's TypeScript checks and tests for layout parity, chunk thresholds, collision, camera clearance and pedestrian routes.
- `npm run build` runs the existing root game build first. A second Vite build uses [control/vite.config.ts](vite.config.ts) to emit the separate `dist/control/index.html` entry and its assets. The control uses relative asset URLs. The root game keeps its own build and bundle.
- After building, `npm run preview` serves `dist`. Open `/control/` on the printed URL, normally `http://localhost:4173/control/`. A static host can serve the same `dist` directory with the control at `/control/` relative to the site base.

Use WASD, the arrow keys or the left touch joystick to walk. Drag the mouse or drag outside the joystick area on touch to turn the follow camera. At the pier, press E or tap the action button to board or disembark. Press F3 or use the diagnostics button to toggle the overlay.

Open `/control/?vista=mercado&diagnostico` for the market comparison view with diagnostics visible. `?vista=` sets the starting position and camera angle. Supported values are `mercado`, `feirante`, `feira`, `porto`, `barco`, `avenida`, `portal`, `teatro`, `largo` and `rua`. The presence of `diagnostico` enables the overlay on load. The camera presets correspond to the Godot capture script. [Control views](src/views.ts) · [Godot capture script](../godot/tests/capture_views.gd)

## Shared scene and scope

Both scenes cover the floating port and riverboat, market, street fair, historic streets and theatre. Layout values for landmarks, walkable areas, obstacles, pedestrian routes and chunk boundaries are copied from Godot into the control and checked by a parity test. The control rebuilds the geometry from primitives in Three.js. The two scenes do not share GLB models. [Godot layout](../godot/src/rules/world_layout.gd) · [Control layout](src/layout.ts) · [Parity test](tests/layout.test.ts)

Both have walking, touch controls, a follow camera, collision, boat boarding, two streamed chunks, ten walking people at the comparison setting and a diagnostics overlay. The control covers scene rendering and movement. It has no dialog, maths challenge or save. Godot includes dialog, the maths challenge for both grade bands, save and reload, and automatic quality adjustment.

## Comparison

**Measured** refers to local evidence from 2026-12-28. Tests ran headless and screenshots used software rendering without a GPU. Frame rates from that setup provide no target-device performance evidence. **Configured** describes repository code or presets. **Estimated** marks a plausible target that still needs validation. **Not yet proven** marks missing evidence.

| Item | Godot slice | Three.js control |
| --- | --- | --- |
| Web first access | **Measured size.** 9.70 MB gzipped for the WASM and PCK together. Raw sizes are 32.01 MB WASM and 0.18 MB PCK. Cold-load time on target devices is **not yet proven**. | **Measured size.** Chromium reported 150.4 kB transferred on first access. The entry's JS, CSS and HTML total about 151 kB gzip. Raw / gzip in kB are 581.19 / 149.69 for JS, 1.87 / 0.83 for CSS and 0.95 / 0.52 for HTML. Cold-load time on target devices is **not yet proven**. |
| Draw calls | **Measured.** About 42–58 across captured views. | **Measured.** 14–58 across views. The market view recorded 42 with ten walking people. |
| Triangles | **Measured.** About 15,000–25,000 across captured views. | **Measured.** 4,535–23,636 across views, with 14,627 in the market view. |
| Chunk behaviour | **Configured.** Waterfront and historic centre open 14 m before the boundary and unload 22 m past it. A simplified backdrop stands in while assembly progresses, with a target of about 4 ms of assembly work per frame. **Tested.** The smoke test exercises loading and unloading across the boundary. Crossing hitch on target hardware is **not yet proven**. | **Configured.** Same two chunks, thresholds, backdrop and assembly budget. The streamer disposes of chunk-owned geometry and sign resources on unload. **Tested.** The layout tests check the thresholds. Crossing hitch on target hardware is **not yet proven**. |
| Walking people | **Configured.** Ten at high quality, seven at medium and four at low. Automatic quality can change the count. Walkers use the street graph. | **Configured.** Ten walking people use the street graph. **Measured.** The market overlay reported ten. |
| Dialog, maths and save | **Implemented and smoke-tested.** Dialog, maths challenges in both grade bands, and save and reload. | **Outside scope.** No dialog, maths or save. |
| Web | **Measured export.** Godot 4.8 stable, Compatibility renderer, GDScript and a single-threaded Web export from the same project as Android. | **Measured build.** Static Vite entry and assets with a WebGL 2 scene. A local browser screenshot was captured. |
| Android | **Configured.** The project includes an Android export preset. A signed APK build and installation are **not yet proven**. | **Estimated.** Browser access on compatible devices. Real-phone testing is **not yet proven**. There is no APK target in the control. |
| iPhone | **Estimated.** Safari via the Web export. Real-device operation is **not yet proven**. There is no iOS preset in this slice. | **Estimated.** Safari via the web build. Real-device operation is **not yet proven**. There is no iOS target in the control. |
| School computer | **Estimated.** The Web export is the delivery route. Compatibility and performance on representative school computers are **not yet proven**. | **Estimated.** The web build is the delivery route with a WebGL 2-capable browser. Compatibility and performance on representative school computers are **not yet proven**. |
| Authoring, typing and iteration | **Configured.** The editor opens the main and player scenes. GDScript generates the landmarks. The project treats missing types and unsafe access as errors. Scene checks use the editor or headless scripts. Repair time is **not yet proven**. | **Configured.** TypeScript defines layout, geometry and movement. HTML and CSS define the overlay. Vite serves edits for browser iteration and named views make the starting camera repeatable. Repair time is **not yet proven**. |
| Automated checks | **Measured.** 3,563/3,563 maths golden vectors with zero differences, 259 rule checks, 79 smoke checks and 51/51 script checks. | **Measured.** All 17 control tests passed. |

The Godot first-access size covers WASM and PCK for the playable slice. The control's gzip total covers the three entry files for the scene. The control ranges come from a 2026-12-28 headless Chromium run covering all ten named views plus boarding, using software rendering without a GPU. No console errors were reported. The control's `renderer.info` counters cover the 3D render, with diagnostics drawn in HTML. Both overlays show frame timing and chunk state. The control also reports elapsed time to the first frame with the initial chunk ready and bytes transferred according to browser timing entries. Target-device traces are still needed for frame p95 and crossing freezes. [Godot diagnostics](../godot/src/ui/diagnostics_overlay.gd) · [Control diagnostics](src/ui/diagnostics.ts)

## Implementation trade-offs

- **Godot.** The player scene uses `CharacterBody3D` for movement and `SpringArm3D` for camera collision. Node lifecycle supports chunk teardown through `queue_free()`, and one project holds both export presets. The landmark builders still need GDScript edits for geometry changes. Single-threaded web assembly required splitting the build and collider work into steps. Two maths implementations must stay in sync through golden vectors, and the Android export adds a JDK, SDK and signing setup. [Player scene](../godot/scenes/player.tscn) · [Chunk assembly](../godot/src/world/map_chunk.gd) · [Godot README](../godot/README.md)
- **Three.js.** Vite and a small HTML entry make it straightforward to open a named view and iterate directly in the browser. Plain TypeScript allows the layout and movement logic to be tested without starting a renderer. The control implements wall sliding, camera clearance and touch input in code, and the chunk streamer explicitly releases geometry and sign textures. Keeping the layout copies in sync depends on updating both files and running the parity test. [Walking and collision](src/actors/walking.ts) · [Touch controls](src/ui/controls.ts) · [Chunk streamer](src/world/chunks.ts)

## Open questions and stop criteria

- **Target hardware.** Neither build has been tested on a real phone. Cold first load, frame p95, the worst freeze during a chunk crossing and crash behaviour still need evidence on target devices, including representative school computers.
- **Pupil readability and art.** Readability with pupils and editor repair still need verification. Art recognisability approval is pending, including whether landmarks are recognisable with their signs hidden.
- **Android and publishing.** The signed Godot APK remains unproven. The local verification machine lacked the JDK and Android SDK. The workflow files describe an Android build and a Pages build that includes `dist/control/` and can add the Godot preview at `/preview-godot/`. The CI route is pending workflow permission, and successful preview publishing is unverified.

The slice is judged against the stop criteria written before implementation.

- Web first load over 12 MB transferred, or over 30 s to playable at 5 Mbps on the reference phone: stop or change course.
- Frame time p95 over 40 ms on a 4 GB phone after one focused optimisation pass: stop or change course.
- Any chunk-crossing freeze over 150 ms after the same pass: stop or change course.
- Any crash or tab reload in 20 minutes: stop or change course.
- Any unexplained golden-vector difference in the maths: stop or change course.
- A pupil cannot read and complete the challenge unaided on a small phone: stop or change course.
- Routine scene changes repeatedly need manual repair in the editor: stop or change course.
- Most local testers cannot name the place without its sign: the art approach is wrong.

The golden-vector result is recorded above. Criteria with missing evidence and the stack decision remain open.
