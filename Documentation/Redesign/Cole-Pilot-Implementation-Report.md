# Cole Vance — Pilot Sprite Implementation Report

**Status:** first playable-character sprite pilot implemented on `arena/4e41f1ad-action-game`.
**Active branch / HEAD:** `arena/4e41f1ad-action-game` / `bfd00980c3be2e3fbb021581f18bd094fab657ed`.
**Read-only visual source:** `main` tip `2e184f26d474cb8f885ddd8f82d823598d260434`; official identity board inherited from parent `6c0745443ba0071effeb3eb719ee967d4fe722ee`.
**Approved artwork source:** `tmp/cole-pilot-extraction/`.
**Architecture reference:** [`Character-Sprite-System-Architecture-Plan.md`](Character-Sprite-System-Architecture-Plan.md).

> This is a Cole-only presentation pilot. The main renderer remains procedural for every other character and for Cole states/variants that do not have a valid approved sprite. No game IDs, physics, movement, collision, timers, combat data, inventory, save data, or progression rules were changed.

## 1. Implementation summary

- Added a Cole-only typed runtime manifest loader/cache/selector/renderer in `src/engine/character-sprites/ColeSpriteSystem.ts`.
- Wired the Cole sprite attempt through `drawColeSprite()` in `PixelArtAtlas.ts`; non-Cole characters stay on the existing procedural path. Automatic sprite rendering is enabled only when the exact `cole` key, clip, facing, decoded asset and validated source rectangle are all available.
- The adapter returns an explicit `{ renderer: 'sprite' | 'procedural', ... }` result. Any pending/failed/invalid/unavailable asset/state routes through the existing full procedural renderer.
- Split the procedural detective draw into optional **body**, **shadow**, and **weapon/effects** portions while preserving its original default behavior for all existing callers. For Cole sprite frames, the approved full-body art replaces the body pixels; the established contact shadow, weapon/aim arm, hand/equipment detail and muzzle flash are still drawn by the existing procedural layer. The outer renderer continues to draw the muzzle-flash light and flashlight/environment effects.
- Copied only the approved runtime subset of the staging PNGs. The original 20 staging PNGs, staging manifest/report, `main` images and existing runtime reference assets were not edited.

## 2. Runtime asset inventory and frame mapping

Runtime files are under [`public/assets/characters/players/cole/`](../../public/assets/characters/players/cole/). The `manifest.json` contains the exact image dimensions, full-frame source rectangles, anchors, scale and clip mappings; no filename parsing is used.

| Animation | Facing | Active frame IDs in order | Runtime frame size | Playback |
|---|---|---|---:|---|
| Idle | Left | `cole_idle_front_3q_02` | 64×128 | Single static hold; no cycling. |
| Idle | Right | `cole_idle_back_3q_01` | 64×128 | Single static hold; no cycling. |
| Move | Right | `cole_move_right_01`, `_02`, `_03`, `_04`, `_05`, `_07`, `_08` | 64×128 each | Seven source-approved right-facing poses, 10 FPS loop while grounded and moving. |
| Move | Left | — | — | Procedural fallback; no approved left-facing movement sequence is available. |
| Crouch | Right | `cole_crouch_right_01` | 64×128 | Static hold. |
| Crouch | Left | — | — | Procedural fallback; no approved left-facing crouch frame is available. |
| Roll | Right | `cole_roll_pose_01`, `_02`, `_03`, `_04` | 128×128 each | Four-frame one-shot across the existing 0.28-second roll timer. |
| Roll | Left | — | — | Procedural fallback; no approved left-facing roll sequence is registered. |

**Runtime PNG inventory (14 files):**

- `frames/cole_idle_back_3q_01.png` — 64×128 RGBA.
- `frames/cole_idle_front_3q_02.png` — 64×128 RGBA.
- `frames/cole_move_right_01.png` through `_05.png` — 64×128 RGBA each.
- `frames/cole_move_right_07.png` and `_08.png` — 64×128 RGBA each.
- `frames/cole_crouch_right_01.png` — 64×128 RGBA.
- `frames/cole_roll_pose_01.png` through `_04.png` — 128×128 RGBA each.

**Not activated/copied to runtime:** ambiguous `cole_move_pose_06`; unused crouch alternate `cole_crouch_right_02`; alternate bottom-row roll poses `cole_roll_pose_05`–`08`. The full set remains in the staging directory. No left-facing move/crouch/roll image was invented or mirrored; this preserves asymmetric badge/satchel details and uses the procedural renderer where source art is unavailable.

### Idle view mapping

The user approved one static view per facing. The pilot maps the front three-quarter view (`cole_idle_front_3q_02`) to left facing and the rear three-quarter view (`cole_idle_back_3q_01`) to right facing, following their visible face/gaze orientation. Both use their authored pixels without mirroring. They are never alternated as an idle animation cycle.

## 3. Architecture, loading, and fallback

- **Manifest:** `public/assets/characters/players/cole/manifest.json`, validated for schema version, existing `cole` ID, approved frame IDs, positive dimensions, explicit source rectangles, supported clips/directions, and frame bounds. Ambiguous/alternate staging IDs are rejected from this pilot manifest.
- **Loading:** manifest and PNG requests are asynchronous. Images are deduplicated and retained in a per-runtime cache; rendering never waits for network/decode. Normal gameplay starts a load on demand and uses procedural output while the asset is pending. `preloadColePilotSpriteAssets()` is an explicit warm-up helper used by the capture harness, not a blocking render operation.
- **URL resolution:** uses Vite `import.meta.env.BASE_URL` and `document.baseURI`; no hard-coded localhost or root-only path. Production build output contains the Cole manifest and all 14 images under `dist/assets/characters/players/cole/`.
- **Rendering:** full-frame `drawImage` source rectangles are explicit and validated against decoded dimensions. PNG alpha is preserved; smoothing is disabled. Upright frames use the staging feet-center anchor at `[32,128]` and a 4-pixel-per-world-unit transform. Roll uses a 128×128 centered cell and its declared pivot offset above the feet.
- **Supported presentation states:** static directional idle, right-facing move, right-facing static crouch, and right-facing top-row roll. Move uses `world.time` at 10 FPS; roll uses normalized progress from `rollTimer` and stops when the existing timer expires.
- **Fallback rules:** non-Cole IDs; left-facing move/crouch/roll; missing or invalid manifest; missing/failed/undecoded image; mismatched natural dimensions; invalid source rectangle; hit flash; unsupported armor tier; or non-horizontal aim use the complete procedural renderer. Thus sprite errors cannot make Cole disappear.
- **Effects/equipment:** sprite body art supplies the approved coat/scarf/badge/satchel/belt/boot appearance. Procedural armor/body cosmetics are not layered over the baked sprite and therefore cannot double-draw it. Existing weapon, aim, muzzle-flash, contact shadow, flashlight/lightmap and world effects remain active; hit-flash and unsupported equipment variants intentionally use the full procedural body fallback. During sprite Roll, the approved frame is already a rotated full-body pose, so the procedural weapon/arm overlay is not subjected to the legacy whole-body roll rotation a second time; review its hand alignment in the roll capture.

## 4. Animation behavior and gameplay preservation

| State | Sprite decision | Existing behavior preserved |
|---|---|---|
| Idle | Static source view by `facing`; no view-switch loop. | No player/physics state is changed by rendering. |
| Move | Seven right-facing frames at the manifest’s 10 FPS while `grounded && abs(vx)>8`. | Existing `vx`, movement speed, ground state and simulation `animTime` remain untouched. Left movement uses the procedural renderer. |
| Crouch | One right-facing static hold while `crouching`. | Existing crouch height, movement speed, input and collision stay unchanged. Left-facing crouch uses the procedural renderer. |
| Roll | Top-row frames 01–04, one-shot over `rollTimer` (0.28 seconds). | `rollTimer`, `rollCooldown` (0.52 seconds), invulnerability, velocity and collision are unchanged. Left-facing roll uses the procedural renderer. |
| Aim / fire | Current procedural arm/weapon and muzzle flash draw above an eligible sprite. Non-horizontal aim falls back to the complete procedural character. | Projectile origin, firing, aim angle, ammunition, flash timer, light and combat logic are unchanged. |
| Damage / armor variant | Full procedural character while hit flash is active or `armorTier` is nonzero. | Existing hit-flash and armor-tier appearance remain available; no stat or equipment definition changes. |

The renderer does not set or alter position/velocity, hitboxes, timers, health, inventory, saves or progression. No new Character ID or gameplay state was added.

## 5. Automated tests

`npm test` — **passed: 8 files, 57 tests** (including 11 Cole pilot tests). The new suite verifies:

- exact manifest key and approved frame set; exclusions for move pose 06, crouch alternate 02 and lower roll row;
- manifest/frame rectangle bounds;
- static left/right idle selection;
- right-only move sequence selection and pose 06 exclusion;
- right crouch selection and unused alternate exclusion;
- top-row roll order and completion within 0.28 seconds;
- non-Cole, armor, hit-flash, unsupported aim and unsupported-facing fallback reasons;
- asynchronous image success/failure, decode, cache reuse and path resolution injection;
- missing-file and malformed-manifest fallback;
- no player-state mutation during sprite selection/draw/fallback;
- effect/shadow callback contract when a sprite is drawn.

Renderer capture preloaded and decoded all **14/14** runtime PNGs through the actual application-base URL resolver. Forced missing-image and invalid-metadata cases are covered by the automated loader/fallback tests.

## 6. Build and validation

`npm run build` — **passed** (`tsc -b` and Vite production build). Vite emits a bundle-size advisory for a chunk over 500 kB; it does not fail the build. `git diff --check` — **passed**.

Additional integrity checks:

- 14 approved runtime PNGs are PNG/RGBA; their actual dimensions match the manifest; every declared source rectangle is in bounds; each runtime file is byte-identical to its approved staging frame.
- `ColeSpriteRuntime.preloadAll()` returned true in the renderer capture harness, validating actual manifest/image URL loads for this pilot.
- All five source image SHA-256 values still match their read-only `main` Git blobs.
- All 115 existing `public/assets/reference/` PNGs remain present with path/per-file SHA-256 manifest `6c85292e9017e4d7ec6337f1ffc051bbbb3148af7d615c6dd671dac3b1e6ac3d`.
- All 16 original root reference images remain byte-identical to the branch base commit `bfd00980c3be2e3fbb021581f18bd094fab657ed`.
- No new character IDs were created. `main` was only read as a source; no branch switch, cherry-pick, merge, commit or push occurred.
- Existing dirty tracked/untracked files were retained. New pilot files are additive; the working tree remains non-clean as it was before the task.

## 7. Renderer verification and actual captures

No Chromium/Playwright browser binary is available in this environment, so **interactive browser input/state-transition testing was not performed**. To provide actual visual evidence, `scripts/capture-cole-pilot.mjs` loads `createInitialWorld()` for Season 1 and calls the production `ParallaxRenderer.render()` on a 1920×1080 Canvas2D target backed by `@napi-rs/canvas`. This is a **renderer capture harness**, not a browser screenshot or mockup. The fixture retains the real Season 1 rainy-alley environment and Cole rendering path, removes enemies for legibility, and uses the existing logical 480×270 world. The harness also captured a forced-procedural render of the same scene for comparison.

The output screenshot directory is `screenshots/cole-pilot/`:

- [Idle — facing left and right](../../screenshots/cole-pilot/idle.png)
- [Move — right-facing sprite and left-facing procedural fallback](../../screenshots/cole-pilot/move.png)
- [Crouch — approved right-facing sprite and left-facing procedural fallback](../../screenshots/cole-pilot/crouch.png)
- [Roll — approved top-row four-frame sequence](../../screenshots/cole-pilot/roll.png)
- [Combined contact sheet](../../screenshots/cole-pilot/combined-contact-sheet.png)
- [Procedural vs. sprite comparison, same rendered scene](../../screenshots/cole-pilot/procedural-vs-sprite-comparison.png)
- [Animated preview GIF — 16 rendered frames](../../screenshots/cole-pilot/cole-pilot-animation-preview.gif)
- [Capture state/frame log](../../screenshots/cole-pilot/capture-details.json)

![Actual ParallaxRenderer Cole pilot captures](../../screenshots/cole-pilot/combined-contact-sheet.png)

The GIF contains two static idle directions, all seven approved right-facing move frames, the left-facing procedural move fallback, right crouch sprite and left crouch fallback, and the four top-row roll frames. No excluded or ambiguous frame appears as an active sprite.

## 8. Remaining limitations and next character

- Left-facing move/crouch/roll remain procedural because no approved native left-facing sequences exist; no asymmetric source artwork is mirrored.
- `cole_move_pose_06`, the crouch alternate and bottom roll row remain unregistered/unselected.
- The two idle images are three-quarter views mapped to left/right by apparent face/gaze direction; review the paired idle capture before broader adoption.
- The browser renderer was not interactively exercised; the documented production-renderer harness is the available visual verification. Device-specific frame-time/memory profiling remains outstanding.
- **Recommended next character:** Dante Cruz (`dante`), after user review accepts the Cole captures. Dante requires his own approved movement/direction set and a separate outfit/weapon-layer review; do not enable him as part of this Cole pilot.
