# Atlas das Águas in Godot: slice 0

A small playable part of central Manaus: the floating port and a riverboat, the
Mercado Adolpho Lisboa, a street fair, the old streets and the Teatro Amazonas.
It proves the technical base of the installed Android game, with a web build from
the same project. The browser game in `../src` stays independent and unchanged.

**Pinned engine: Godot 4.8 stable, standard build (not .NET)**, Compatibility
renderer, GDScript only. `tools/install_godot.sh` downloads that version and checks
its SHA-512.

## Run

```bash
godot --path godot --import   # first time only
godot --path godot
```

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | WASD or arrows | joystick on the left |
| Look around | drag with the mouse | drag anywhere else |
| Talk, embark, disembark | E | yellow button |
| Pause, back | Esc | Pausa button, Android back |
| Diagnostics | F3 | title or pause screen |

The progress is one JSON file, `user://save.json`. The title and pause screens can
erase it.

## Test

Run the import once before the tests. Each script exits with 1 when something fails.

```bash
godot --headless --path godot --import
godot --headless --path godot --script res://tests/check_scripts.gd
godot --headless --path godot --script res://tests/golden_test.gd
godot --headless --path godot --script res://tests/rules_test.gd
godot --headless --fixed-fps 60 --path godot --script res://tests/smoke_test.gd
```

- `check_scripts.gd` loads every script, scene and shader. The project settings turn
  missing types, unsafe access and unused code into errors.
- `golden_test.gd` compares the maths with vectors written by the TypeScript engine.
- `rules_test.gd` covers the map, people, quality levels, dialog and damaged saves.
- `smoke_test.gd` plays the main scene: touch, walls, dialog, challenge in both grade
  bands, chunk boundary, boat, save, reload and reset.
- `capture_views.gd` saves pictures of the main views; it needs a display or `xvfb-run`.

### Golden vectors

`src/rules/math_engine.gd` is a port of `generateCobraGrandeQuestions` in
`../src/data/mathEngine.ts`. Both must make the same random draws in the same order.
After changing the TypeScript side, change the port and write the vectors again:

```bash
npx tsx scripts/generateGodotGolden.ts          # rewrites tests/golden/math_vectors.json
npx tsx scripts/generateGodotGolden.ts --check  # what CI runs
```

## Export

Install the 4.8 export templates first (editor menu, or `tools/install_godot.sh DIR`).

### Web

```bash
npm run build
mkdir -p dist/preview-godot
godot --headless --path godot --export-release Web ../dist/preview-godot/index.html
python3 -m http.server --directory dist 8000
```

Open `http://localhost:8000/preview-godot/`. Thread support is off, so the server
needs no cross-origin isolation headers and the build works on GitHub Pages and in
Safari.

The boat radio starts off. On the web, selecting a station downloads its track
from the same site's `radio/` directory and keeps the decoded loop for the
session. The Web pack excludes these tracks. The root Vite build copies the
station files into `dist/radio/`, alongside the `dist/preview-godot/` directory
added during publishing. Android embeds the same recordings for offline playback.

The station tracks are owner-supplied generated recordings stored as base64 Ogg
Vorbis in `assets/radio/`. The publishing path accepts UTF-8 text only. Switching
to binary storage requires a local push by a maintainer.

### Android

```bash
mkdir -p godot/build/android
godot --headless --path godot --export-debug Android build/android/atlas-das-aguas-debug.apk
```

The exporter of Godot 4.8 needs, besides the templates:

- JDK 17;
- Android SDK packages `cmdline-tools/latest`, `platform-tools`, `build-tools;36.1.0`
  and `platforms;android-36` (no NDK, CMake or Gradle);
- a debug keystore.

Set the paths in the editor settings, or run `tools/setup_android.sh` on a machine
without Godot settings. Every CI run creates a new debug keystore, so uninstall an
older APK before installing the next one. That also erases its save.

## Continuous integration and publishing

`.github/workflows/godot.yml` runs the tests and both exports on pull requests and
branches, and keeps the web build and the APK as artifacts.

GitHub Pages publishes one artifact per site, and each deploy replaces the whole site.
So `deploy-pages.yml` calls the Godot workflow and copies its web build into the same
artifact as the browser game:

- `/` is the browser game, tested and built as before;
- `/preview-godot/` is this project.

If the Godot workflow fails, the browser game is still published, without the preview.
A deploy now waits for the Godot workflow to finish.

Tailwind scans the whole repository for class names, so words in this folder can add
an unused utility class to the CSS of the browser game. It has no visible effect.

## Structure

```text
scenes/      main scene and player
shaders/     river and the wave paving of the square
src/rules/   plain logic, without scene nodes: maths, map, people, quality, save
src/world/   geometry built from primitives, chunks and their streaming
src/actors/  player, camera and people
src/ui/      touch controls, menus, dialog, challenge, diagnostics
src/main.gd  connects rules, world and interface
tests/       headless tests and golden vectors
tools/       installation scripts for CI
```

- **Map:** `src/rules/world_layout.gd` holds every wall, street and boundary as data.
  Meshes, collisions, people and tests all read it.
- **Chunks:** the waterfront and the inland streets meet at the arches of the "Centro
  Histórico". A chunk opens 14 m before the boundary and is freed 22 m after it. It is
  built in small steps, about 4 ms per frame, while a plain version stands in for it.
- **People:** they walk on a street graph instead of a navigation mesh. It needs no
  baking in the browser, and a test proves that no street crosses a wall.
- **Quality:** three levels change the 3D resolution, number and animation of people,
  and view distance. The automatic mode follows the measured frame time.
- **Static memory** in the diagnostics is only counted by debug builds. Release builds,
  such as the web preview, show "n/d".
