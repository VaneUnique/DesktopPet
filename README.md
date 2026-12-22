# Grib — desktop pet

Grib is a small Windows desktop pet app. It ships with two pets:

- **Ravi** (chibi) — a chibi anime boy with big eyes, a black curly crop, a mint
  jacket over a black tee, and a lime star on his shirt.
- **Ravioli** — the photo-based version of the same friend: the mint open jacket
  and black tee, cut from the labeled sheets in `pets/ravioli/realistic/` and
  expanded into 8–16 frame loops (the three real poses plus blended in-betweens).
- **Grib** — a chaotic little gremlin with horns, a tail and chartreuse eyes.

Switch pets from the tray menu under **Pet**, or by typing `pet grib` /
`switch to ravi` / `pet ravioli` in the console. The chosen pet persists across
restarts.

Whichever pet is active, it pops in when the app starts, shadows your cursor from
monitor to monitor, dances on command, takes naps, hunts down snacks, and can be
petted, poked, carried around and flung across the screen.

The app is a standalone Electron + TypeScript project with a Canvas 2D sprite
renderer and no runtime dependencies beyond Electron. Everything lives in this
folder; the app makes no network requests and collects nothing.

## Run it

Requirements: Windows 10/11, Node.js 20 or newer (tested on Node 26), npm.

```powershell
npm install
npm run dev
```

To run the production build instead:

```powershell
npm run build
npm start
```

After the window opens, look for the Grib face in the notification area (it may be
in the hidden-icons overflow). If the pet wandered off, click the tray icon or press
`Ctrl+Alt+G` to open the console.

## Using Grib

- **Follow / stay**: by default Grib shadows the cursor, keeping a little offset so
  it never covers what you are pointing at. `stay` pins it in place; `follow me`
  starts the chase again. Explicit `go to …` commands also make it stay where it
  lands.
- **Console** (`Ctrl+Alt+G`, tray click, or right-click the pet): type commands or
  use the quick chips, see what Grib is up to, change the size and toggle floor
  mode.
  - **Size** slider from `0.50×` to `1.60×`, default `0.72×`, plus presets
    (Smol 0.55×, Default 0.72×, Big 1.00×, Menace 1.35×).
  - **Floor mode**: Grib stands on the floor of the monitor's work area (just above
    the taskbar) instead of floating at cursor height, and walks sideways along it.
  - **Pick a snack spot**: opens a click-through overlay on each monitor; click
    anywhere and Grib rushes there and eats a cookie.
- **Direct interaction**:
  - Click the pet's **head** for headpats; click its **body, arms or tail** for a
    surprised poke.
  - **Drag** the pet to carry it (it dangles and flails), then let go gently or
    **throw** it: it flies with momentum, falls, lands with a squash and bounces if
    floor mode is on.
  - Click a **sleeping** Grib to wake it with a poke.
  - The pet window is otherwise click-through, so it never blocks what is behind it.
- **Right-click** the pet to open the console.
- **Tray menu**: open console, follow cursor / stay put, dance, cheer, snack time,
  take a nap / wake up, pick a snack spot, floor mode, smaller / bigger, show / hide
  Grib, quit.
- **Reduced motion**: if Windows is set to reduce animations, Grib skips its random
  fidgets and particle bursts.

### Commands

Type these in the console (case, punctuation and small filler words are ignored):

| What | Examples |
| --- | --- |
| Follow the cursor | `follow me`, `follow`, `come along`, `stick with me` |
| Stop and stay | `stay`, `stay put`, `wait here`, `stop following`, `stop chasing me`, `stop dancing` |
| Go somewhere on the current monitor | `go to bottom right`, `top left corner`, `go to center`, `left side`, `top edge`, `meet me in the middle`, `bottom right` |
| Go to a specific monitor | `go to monitor 2 top left`, `go to the bottom right of monitor 2`, `go to second screen bottom right`, `go to the top of my 2nd display`, `go to the left of the primary monitor`, `go to monitor 3` (center) |
| Dance | `dance`, `boogie`, `show me some moves`; `dance 2`, `dance two`, `wild dance`, `chaos dance` |
| Cheer | `cheer`, `celebrate`, `yay`, `wooo` |
| Sleep / wake | `sleep`, `go to sleep`, `nap time`, `take a nap` / `wake up`, `get up`, `rise and shine` |
| Snack | `snack`, `cookie time`, `treat`, `nom nom` (eats at a random spot on its current monitor) |
| Come to the cursor | `come here`, `come to me`, `over here`, `this way` |
| Switch pet | `pet grib`, `pet ravi`, `pet ravioli`, `switch to grib`, `use pack ravi` |
| Floor mode | `floor mode on`, `gravity on`, `walk on the taskbar`, `taskbar mode`, `sit on the floor` / `floor mode off`, `gravity off`, `float`, `float mode` |

Positions are `top-left`, `top`, `top-right`, `left`, `center`, `right`,
`bottom-left`, `bottom`, `bottom-right` (north/south/east/west and upper/lower also
work). Grib replies in the console feedback line and the status pill; commands it
cannot parse get a short hint instead of failing silently. Monitoring commands such
as "go to monitor 9" on a two-monitor setup report which monitors exist.

Settings (size, floor mode, active pet) are saved to
`%APPDATA%\grib-desktop-pet\settings.json`.

## Sprite packs

Each pet lives in its own folder under `pets/`:

- `pets/ravi/` — chibi anime Ravi, generated by `npm run assets:ravi`
  (`scripts/generate-ravi.mjs` + `scripts/ravi/`). `pets/ravi/portrait.png` is a
  large transparent portrait of the character.
- `pets/ravioli/` — photo-based Ravioli, imported from
  `pets/ravioli/realistic/Frame1-3.png` by `npm run import:ravioli`
  (`scripts/import-ravioli-photo.mjs`). Each labeled pose is cut out, the white
  matte and captions are removed, and the three variants are sampled along a
  ping-pong path into 8–16 frame loops with blended in-betweens.
  `pets/ravioli/portrait.png` is the large portrait.
  The earlier drawn version can be regenerated with `npm run assets:ravioli`
  (`scripts/generate-ravioli.mjs` + `scripts/ravioli/`), which overwrites it.
- `pets/grib/` — the gremlin, generated by `npm run assets`
  (`scripts/generate-placeholder.mjs` + `scripts/placeholder/`).

A pack folder contains:

- `pet.json` — manifest: frame size, feet anchor, body bounds, click zones
  (`hitAreas`: `head`, `cheek_left`, `cheek_right`, `body`), and the animation table
  (file, frames, columns, fps, loop).
- `sprites/*.png` — one sheet per animation.

The app loads `DEFAULT_PACK_ID` (`ravi`) on first launch and remembers the pet you
switch to in `%APPDATA%\grib-desktop-pet\settings.json`. All packs are ordinary
data: drop another folder with a valid `pet.json` + sheets into `pets/`, and it
appears in the Pet menu automatically.

All current art is original SVG cel art generated deterministically from scripts;
nothing in the generators is needed at runtime. The PNGs in `pets/*/sprites/` are
the shipped art, and rerunning the generators simply rebuilds them.

### Sprite contract v1

- 256 × 256 cell per frame, RGBA PNG, 8-bit, sRGB, transparent background.
- Feet anchor at (128, 224); the character is centered on x = 128 with the outline
  of the feet at about y = 228.
- At least 24 px of transparent padding on every side of every cell (the character
  stays inside x 24..232, y 24..232).
- Resting (`idle`) height 180–200 px (validator accepts 160–208 and warns outside
  180–200); other animations stay within about 25% of that; `spawn` is exempt
  because it grows from small.
- One animation per sheet, at most 4 columns and 4 rows, frames ordered left to
  right, top to bottom. Sheet size = columns × 256 by rows × 256.
- Required animations (P0): `idle`, `move_side`, `move_front`, `move_back`,
  `dance_1`, `wave`, `drag`, `snack_eat`.
- Optional animations (P1, the app falls back gracefully if missing): `sleep`,
  `spawn`, `land`, `fall`, `pat`, `poke`, `dance_2`, `cheer`.
- No ground, shadow, text, UI or baked particle effects (the engine draws hearts,
  sparkles, notes, crumbs, Zzz and dust itself).
- `move_side` faces screen right; the engine mirrors it when walking left.

### Repainting the art later

Grib's pack has a full AI hand-off document; Ravi's is generated from code.

1. Give `docs/sprite-ai-prompt.md` to an image-capable AI. It contains a
   copy-ready prompt with the character description, exact palette, grids, sheet
   sizes, frame-by-frame animation direction and a self-check list.
2. Save the returned sheets over `pets/grib/sprites/<name>.png`.
3. Run the validator:

   ```powershell
   npm.cmd run validate:pet
   ```

   It inspects `pet.json` and every sheet (format, alpha, sRGB, grid dimensions,
   frame count, padding, per-frame and resting height, scale consistency between
   animations, missing animations, duplicate or unreferenced files) and exits
   non-zero on contract violations.
4. If the artist used different frame counts, update `frames` / `columns` in
   `pets/grib/pet.json` (and `fps` / `loop` if desired) and validate again. If the
   new drawings put the face or body somewhere else, tweak `hitAreas` and
   `bodyBounds`.
5. Restart the app (`npm run dev`) to see the new sheets. A rebuild is only needed
   for a packaged copy of the app.

For Ravi, edit the SVG helpers in `scripts/ravi/` and rerun `npm run assets:ravi`,
then `npm run validate:ravi`. For Ravioli, do the same with `scripts/ravioli/`,
`npm run assets:ravioli` and `npm run validate:ravioli`.

## Project layout

```
src/
  shared/       types.ts, ipc.ts, commands.ts, geometry.ts — alias-free modules shared by all processes
  main/         Electron main process: windows, tray, settings, pet controller, placement overlays, pack loading
  preload/      contextBridge API exposed as window.grib
  renderer/
    index.html  single entry page; ?view=pet|bubble|placement|target picks the view
    src/pet/    sprite engine (state, movement, physics, interaction, particles, renderer)
    src/bubble/ console window UI
    src/placement/  full-monitor snack-spot picker overlay
    src/target/ snack target marker
pets/grib/      gremlin manifest + sprite sheets
pets/ravi/      chibi Ravi manifest + sprite sheets + portrait.png
pets/ravioli/   normal-proportion Ravioli manifest + sprite sheets + portrait.png
scripts/        sprite art generators (scripts/ravi/, scripts/ravioli/), icon generation, pack validator
tests/          node:test unit tests for the shared command parser and geometry
docs/           sprite-ai-prompt.md — copy-ready prompt for repainting Grib's sheets
build/, resources/  app icon and tray icons (per-pet tray badge)
```

How it fits together:

- The main process owns the pet's `BrowserWindow` (transparent, frameless,
  always-on-top, click-through except when the cursor is over an opaque sprite
  pixel), the console window, placement overlays and the snack target marker.
- The pet renderer runs the brain: a 60 Hz loop steering a world anchor (in desktop
  DIPs) and syncing window bounds from the anchor and current size, drawing the
  active animation's current cell plus engine particles. Click zones come from the
  manifest `hitAreas`; precise click-through uses per-pixel alpha hit-testing.
- A shared deterministic parser turns console text into commands; the main process
  maps commands to directives sent to the pet renderer and keeps the console
  snapshot (status, coordinates, mode) up to date.
- `src/shared/*` deliberately contains no path aliases so unit tests can import the
  files directly with `tsx`.

## Development

```powershell
npm.cmd run dev          # electron-vite dev server with hot reload
npm.cmd run build        # compile main, preload and renderer into out/
npm.cmd start            # electron-vite preview (runs the built app)
npm.cmd run typecheck    # tsc --noEmit for node and web tsconfigs
npm.cmd test             # unit tests (node --test + tsx)
npm.cmd run validate:pet # validate pets/grib against the sprite contract
npm.cmd run validate:ravi # validate pets/ravi
npm.cmd run validate:ravioli # validate pets/ravioli
npm.cmd run validate:pets # validate all packs
npm.cmd run assets       # regenerate Grib's sheets, app icon and tray icons
npm.cmd run assets:ravi  # regenerate Ravi's sheets, portrait and tray badge
npm.cmd run assets:ravioli # regenerate the drawn Ravioli sheets and tray badge
npm.cmd run import:ravioli # re-import the photo sheets from pets/ravioli/realistic
npm.cmd run dist         # build + electron-builder NSIS installer in release/
```

`npm run dist` downloads the electron-builder NSIS toolchain on first use, so it
needs network access the first time; normal development never requires it.

Troubleshooting aids (development only, inert in normal runs):

- `GRIB_DEBUG=1` appends command/directive traces to `%TEMP%\grib-debug.log`.
- `GRIB_TEST_MONITOR=2` restricts the snack placement overlay to monitor 2 so
  multi-monitor testing does not put overlays on other displays. It is ignored in
  packaged builds.
- `npm run assets`, `npm run assets:ravi` and `npm run assets:ravioli` are
  deterministic: rerunning them rebuilds the sprite packs and icons from the SVG
  helpers in `scripts/placeholder/`, `scripts/ravi/` and `scripts/ravioli/`.

Platform notes: the project is Windows-only in practice (global shortcut, tray,
taskbar-aware floor mode, NSIS packaging). `npm.ps1` is often blocked by the default
PowerShell execution policy, so use `npm.cmd` in PowerShell as shown above.
