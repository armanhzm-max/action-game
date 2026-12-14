# Phase 0 — Complete Project Audit (`Leaden Night / شبِ سربی`)

**Repository:** `/home/user/action-game`  
**Branch:** `arena/13b83af7-action-game` (branched from `b38f157f8e1e70a1e4a97f43bd61d2aa67d4035c`)  
**Audit Date:** 2026-12-14  
**Scope:** Strictly read-only technical and art-direction audit of the live codebase prior to any redesign phases.

---

## 1. Actual Project Architecture

### 1.1 Tech Stack & Runtime Framework
- **UI & Shell:** React `^19.3.1` + ReactDOM `^19.3.1` (`src/main.tsx`, `src/App.tsx`), TypeScript `^7.0.2` (strict mode, `noUnusedLocals`, `noUnusedParameters` in `tsconfig.json`), Vite `^6.0.1` (`vite.config.ts` with `base: './'`, dev server on `0.0.0.0:5173`, preview on `0.0.0.0:4173`).
- **Fonts & Styling:** Local `vazirmatn` (`^33.0.3`) font package + single global stylesheet `src/styles.css` (`3,583` lines). Root HTML (`index.html`) defaults to `lang="fa" dir="rtl"` and updates dynamically via `App.tsx`.
- **Game Engine & Simulation:** Custom deterministic-step 2D side-scrolling action simulation (`src/engine/GameSimulation.ts`, `2,249` lines) operating in virtual logical world coordinates (`VIEW_W = 480`, `VIEW_H = 270`, `groundY = 228`).
- **Rendering Pipeline:** Custom HTML5 2D Canvas renderer (`src/engine/ParallaxRenderer.ts`, `880` lines) with an internal `HD = 4` micro-pixel buffer (`1920×1080`) and a `LIGHT_SCALE = 2` dynamic lightmap canvas (`960×540`) composited via `multiply`, plus `lighter` muzzle/lighting glows.
- **Audio Pipeline:** Procedural WebAudio synthesizer (`src/engine/AudioEngine.ts`, `817` lines) generating 7 stage-reactive multi-voice synth tracks (`menu-noir`, `save-room`, `season1-alley`, `season2-metro`, `season3-docks`, `season4-cure`, `season5-crimson`) and layered procedural SFX (gunfire, ricochets, zombie throat-formant hits, explosions, doors, search rustling, typewriter bell). Zero external `.mp3`/`.wav`/`.ogg` audio files exist.
- **Platform Wrappers:**
  - **Web / PWA:** `public/manifest.webmanifest` (`display: "fullscreen"`, `orientation: "landscape"`), `public/icon.svg`, `public/icon-512.png`.
  - **Windows Desktop (Electron config):** `desktop/main.cjs`, `desktop/preload.cjs`, `electron-builder.json` (`nsis` + `portable` x64 targets). Note: `electron` and `electron-builder` are **not** installed in `package.json` `devDependencies` (documented as manual install steps in `BUILD_PLATFORMS.md`).
  - **Android Mobile (Capacitor config):** `capacitor.config.json` (`com.leadennight.ravenport`, `webDir: "dist"`). Note: `@capacitor/*` packages and native `android/` project directory are **not** present in the workspace; sandbox lacks Java/Gradle/Android SDK.

### 1.2 Source Tree & Line Counts
| Area | File | Lines | Responsibility |
| --- | --- | ---: | --- |
| Core Simulation | `src/engine/GameSimulation.ts` | 2,249 | Physics, combat, ballistics, doors, containers, shops, wave director, save snapshots, district transitions |
| HD Procedural Art | `src/engine/PixelSpritesHD.ts` | 2,818 | 4x characters, zombies, syndicate/bosses, 11 keepers, 6 storefronts, building shells, doors, containers, props, weapons |
| Level Definitions | `src/levels/seasons.ts` | 1,570 | 5 story districts (`season1`–`season5`) + `WAVE_ARENA_SEASON` |
| Renderer & Lightmap | `src/engine/ParallaxRenderer.ts` | 880 | 6-layer parallax, rain/splashes, building open/closed interior visibility, dynamic lightmap, crosshair, vignette |
| Biome Atlas Cache | `src/engine/PixelArtAtlas.ts` | 1,086 | Procedural cached ground tiles (4/biome), far silhouettes (6/biome), mid buildings (10/biome), foreground beams (3) |
| Cutscenes | `src/engine/PixelCutscenes.ts` | 908 | 8 multi-slide animated pixel cutscenes |
| Menu Backdrops | `src/engine/MainMenuScenes.ts` | 574 | 5 animated 480×270 noir street/lighthouse/tower backdrops |
| Portraits | `src/engine/PixelPortraits.ts` | 393 | 11 80×80 pixel portraits with dark outline pass |
| Audio | `src/engine/AudioEngine.ts` | 817 | Procedural WebAudio sequencer, equalizer bars, SFX |
| Puzzle Helpers | `src/engine/puzzleHelpers.ts` | 71 | Season 2 3×3 circuit rotation & BFS connectivity solver |
| Campaign Data | `src/story/campaignData.ts` | 408 | Detectives, weapons, upgrade curves, armor tiers, codex, season metadata |
| Achievements | `src/story/achievements.ts` | 128 | 10 computed milestones (`computeAchievements`) |
| Localization | `src/i18n/translations.ts` | 439 | `UI_STRINGS` (`fa`/`en`), `DETECTIVE_EN`, `WEAPON_EN`, `DISTRICT_EN`, `getDistrictMeta` |
| Types | `src/types/game.ts` | 724 | Core domain interfaces and unions |
| App State | `src/App.tsx` | 541 | Screen router, `localStorage` persistence, modal orchestration, district travel |
| Game Loop Host | `src/components/GameCanvas.tsx` | 791 | `requestAnimationFrame` loop, keyboard/mouse/touch input, cutscene queue, modal mounting |
| Styles | `src/styles.css` | 3,583 | Pixel-noir CSS across all menus, HUD, modals, RTL/LTR rules |
| Automated Tests | `src/engine/__tests__/GameSimulation.test.ts`, `src/components/__tests__/UiRender.test.tsx` | 899 + 191 | 28 engine simulation tests + 2 bilingual React SSR smoke tests |

---

## 2. Existing Menus & UI Source Files

| Screen / Component | Source File | Role & Current State |
| --- | --- | --- |
| Main Menu | `src/components/MainMenu.tsx` | Fullscreen animated `480×270` scene (`MainMenuScenes`), top language (`FA`/`EN`) & audio mute bar, vertical menu rail (`mm-rail`) with `CharacterPreviewCanvas`, Load/Continue/New Story, Wave Survival, World Map, Case Board, Achievements, Settings, Music Player, Credits |
| Character Selection | `src/components/DetectiveSelectModal.tsx` | Fullscreen 3-column dossier modal with `CharacterPreviewCanvas`, `PixelPortrait`, `WeaponPreviewCanvas`, stat bars, bilingual `DETECTIVE_EN` / `DETECTIVES` bio/perks |
| In-Game HUD | `src/components/HUD.tsx` | Top-start portrait/HP/stamina/cash/armor/indoor-outdoor/medkit/mission strip, top-center wave/safe-room/boss bar, top-end clickable `MiniMapCanvas` + active rotating weapon card + ammo pips + 5-slot weapon tabs + music/pause buttons, bottom `[E]` prompt + controls bar + wave intermission bar |
| Mini-Map Radar | `src/components/MiniMapCanvas.tsx` | `176×44` live pixel radar showing camera frustum, buildings (gold open vs grey closed), save rooms, shops, clues, gates, enemies, portals, and player position; clickable to open `WorldMapModal` |
| Pause Menu | `src/components/PauseModal.tsx` | Centered modal triggered by `[Esc]` or HUD button with Resume, World Map (`[M]`), Inventory (`[Tab]`), Achievements, Settings, Music Jukebox, Return to Main Menu |
| District World Map | `src/components/WorldMapModal.tsx` | Horizontal transit diagram of all 5 connected districts (`season1`–`season5`), showing unlock/complete status, route names, clues found, world width, and Fast Travel button |
| Case Board & Codex | `src/components/CaseBoardModal.tsx` | 5-case corkboard + Story Codex (`8` entries) + Free Explore unlock toggle + Campaign Reset + cutscene replay buttons |
| Inventory | `src/components/InventoryModal.tsx` | Opened by `[Tab]`/`[I]` or HUD backpack button; rotating weapon turntable (`WeaponPreviewCanvas`), 5 separated caliber pouches (`AmmoPreviewCanvas`), armor tier card, `[H]` medkit button, collected clues |
| Black-Market Shop | `src/components/ShopModal.tsx` | Triggered at `[E]` shop kiosks (`ShopStationDef`); 3 tabs: Weapons & Ammo, Weapon Upgrades (`Lv.1–4`), Armor (`Tier 1–3`) & Stamina (`Lv.1–4`), plus instant heal/medkit purchase (`$35`) |
| Safe Room Modal | `src/components/SaveRoomModal.tsx` | Triggered at `[E]` typewriter inside Safe Rooms; displays keeper greeting, detective gear summary, `Save Game` (writes `SaveRoomSnapshot`), and once-per-visit `Rest & Supplies` (`+55 HP` + emergency ammo) |
| Puzzle Gate Modal | `src/components/PuzzleModal.tsx` | Interactive mini-games per season: `s1-cipher` (4-digit keypad `4729`), `s2-circuit` (3×3 pipe rotation + PIN `1048`), `s3-radio` (72 MHz / 35 kHz / Bay B oscilloscope), `s4-cure` (75% / 50% / 90% sliders), `s5-harbor` (3 pressure valves `[closed, open, closed]` + code `894`) |
| Settings Modal | `src/components/SettingsModal.tsx` | Bilingual `fa`/`en` switcher, Music & SFX volume sliders + Mute toggle, Rain quality (`high`/`medium`/`off`), Lighting quality (`high`/`low`), Screen Shake toggle, Mini-Map toggle, Controls keybinding reference |
| Music Jukebox | `src/components/MusicMenuModal.tsx` | Live 8-bar equalizer, Auto-by-Stage toggle, manual track selection across all 7 synth tracks, volume slider, mute toggle |
| Achievements Modal | `src/components/AchievementsModal.tsx` | Displays all 10 milestones from `src/story/achievements.ts` with progress bars and rarity borders (`common`, `rare`, `epic`, `legendary`) |
| Credits Modal | `src/components/CreditsModal.tsx` | Displays engine, world, combat, audio, and bilingual architecture summary |
| Cutscene Player | `src/components/CutscenePlayer.tsx` | `640×360` (`320×180` scaled 2×) animated multi-slide pixel theater with timeline scrubber, pause/skip, and keyboard navigation |
| Dialogue Overlay | `src/components/DialogueOverlay.tsx` | Bottom portrait + speaker/role/text dialog box advancing on click or `[E]`/`[Space]`/`[Enter]` |
| Supporting Previews | `CharacterPreviewCanvas.tsx`, `WeaponPreviewCanvas.tsx`, `PixelPortrait.tsx` | Canvas preview wrappers used across Main Menu, Detective Select, HUD, Inventory, Shop, Save Room, Case Board, and Dialogue |

---

## 3. Existing World & District Structure

All districts live in `src/levels/seasons.ts` on a horizontal side-scrolling street plane (`groundY = 228`, `VIEW_W = 480`, `VIEW_H = 270`):

| ID | Case Code | Biome | Width | Ambient Darkness | Rain | Checkpoints | Clues | Gates | Boss |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `season1` | `CASE-01` | `rainy-alley` | 4,400 | 0.56 | 1.00 | 1 (`x=2290`) | 3 | `gate-s1-hideout` (`x=2710`) | `boss-vern` (`x=3940`) |
| `season2` | `CASE-02` | `dark-metro` | 4,600 | 0.76 | 0.25 | 1 (`x=2365`) | 3 | `gate-s2-circuit` (`x=2740`) | `boss-crane` (`x=4090`) |
| `season3` | `CASE-03` | `iron-docks` | 4,900 | 0.58 | 0.85 | 1 (`x=2450`) | 2 | `gate-s3-radio` (`x=2940`) | `boss-rico` (`x=4320`) |
| `season4` | `CASE-04` | `elysee-tower` | 5,200 | 0.52 | 1.25 | 1 (`x=2480`) | 2 | `gate-s4-cure` (`x=4920`) | `boss-marcus` (`x=4440`) |
| `season5` | `CASE-05 [FINAL ARC]` | `toxic-harbor` | 5,400 | 0.62 | 1.15 | 1 (`x=2720`) | 2 | `gate-s5-harbor` (`x=2980`) | `boss-salazar` (`x=4580`) |
| `WAVE_ARENA_SEASON` (`id: 'season3'`) | `WAVE-SURVIVAL` | `rainy-alley` | 1,180 | 0.46 | 0.95 | 0 | 0 | 0 | Rotating wave bosses every 5 waves |

---

## 4. Connected and Disconnected Areas

### 4.1 Story District Connections (`src/levels/seasons.ts`, `src/engine/GameSimulation.ts`, `src/App.tsx`)
All 5 story districts form a bidirectional linear chain:
- `season1` (`exitX=4250`, `eastLink` -> `season2` `spawnX=88`)
- `season2` (`westExit=36`, `westLink` -> `season1` `spawnX=4160`; `exitX=4440`, `eastLink` -> `season3` `spawnX=88`)
- `season3` (`westExit=36`, `westLink` -> `season2` `spawnX=4340`; `exitX=4720`, `eastLink` -> `season4` `spawnX=88`)
- `season4` (`westExit=36`, `westLink` -> `season3` `spawnX=4620`; `exitX=5040`, `eastLink` -> `season5` `spawnX=88`)
- `season5` (`westExit=36`, `westLink` -> `season4` `spawnX=4940`; `exitX=5200`, no `eastLink`)

**How travel currently executes:**
- **West travel (in-world):** Walking to `westExit` (`x=36`) and pressing `[E]` sets `world.westTransitionRequested = true` -> `GameCanvas.tsx` calls `onDistrictTransition(world, westLink.targetSeasonId, westLink.spawnX)` -> `App.tsx` snapshots the departing district into `districtSnapshots` (React state only) and mounts the target district via `transitionWorldToDistrict`, preserving HP, cash, medkits, unlocked weapons, weapon levels, armor tier, stamina, and kills.
- **East travel (gate/modal):** Reaching `exitX` (`bossDefeated` + all gates unblocked) and pressing `[E]` triggers `world.levelCompleted = true` -> opens the victory modal -> clicking the next-chapter button calls `onNextSeason(world)`, which invokes `handleDistrictTransition` at `spawnX=88`. (Season 4 ends on puzzle solve `gate-s4-cure` via `solvePuzzleGate` rather than walking to `exitX`.)
- **Fast travel:** `WorldMapModal` calls `handleWorldMapFastTravel`, which uses `handleDistrictTransition` at `spawnX=88` when in story mode, or `handleSelectSeason` from the main menu.

### 4.2 Disconnected Areas & State Gaps
1. **Wave Survival Arena (`WAVE_ARENA_SEASON`):** Completely isolated from the story district chain (`exitX: 9999`, no `westLink`/`eastLink`). **However**, `HUD.tsx` keeps `MiniMapCanvas` clickable in `waves` mode (`onClick={onOpenWorldMap}`), allowing a player in Wave Survival to open `WorldMapModal` (which falsely shares `id: 'season3'` with `WAVE_ARENA_SEASON`!) and fast-travel out of Wave Survival directly into Story Campaign mid-run.
2. **Ephemeral District Memory:** `districtSnapshots` in `App.tsx` exists only in React component state (never persisted to `localStorage`). Refreshing the browser only retains the single `SAVEROOM_KEY` typewriter snapshot (`leaden_night_saveroom_v1`).
3. **Save Room Buildings Always Open:** In `ParallaxRenderer.ts` line 346, `interiorOpen` is unconditionally `true` whenever a building contains a Save Room (`Boolean(cornerSave)`). Because 11 of the 16 story buildings house Safe Rooms, only the 5 smaller side-buildings (`R.P.D. ANNEX`, `PHARMACY 04`, `PORT LOCKER`, `VIP VAULT`, `HARBOR ARMORY`) actually toggle between closed exterior facade and open cutaway interior when using their doors.

---

## 5. Existing Accessible Buildings (`src/levels/seasons.ts`, `src/engine/PixelSpritesHD.ts`)

Every building uses `BuildingShellDef` (`x`, `y=228`, `w`, `h`, `kind`, `signText`, `hasSecondFloor`, `furnishings`) paired with `DoorDef`, `SearchableContainer`, optional `Platform` (`interior-floor`), `StaircaseDef`, and nested `SaveRoomDef`:

| Map | Building ID & Sign | Pos (`x`, `w×h`) | 2F | Doors (Initial State) | Searchable Containers Inside | Hosted Save Room |
| --- | --- | --- | --- | --- | --- | --- |
| `season1` | `s1-bldg-hotel` (`HOTEL RAVEN`) | `1410`, `380×118` | Yes | `s1-d-hotel-r` (`open`) | `s1-cnt-4` (cash $45), `s1-cnt-5` (9mm ammo) | `s1-sr1` (`curtis`) |
| `season1` | `s1-bldg-pawn` (`R.P.D. ANNEX`) | `1810`, `190×84` | No | `s1-d-pawn-l` (`closed`), `s1-d-pawn-r` (`closed`) | `s1-cnt-1` ($70), `s1-cnt-2` (.38), `s1-cnt-3` (medkit) | — |
| `season1` | `s1-bldg-bunker` (`HYENA BUNKER`) | `3240`, `360×112` | Yes | `s1-d-bunk-r` (`open`) | `s1-cnt-6` (medkit) | `s1-sr2` (`omar`) |
| `season2` | `s2-bldg-metro` (`METRO CONTROL`) | `1550`, `350×114` | Yes | `s2-d-metro-r` (`open`) | `s2-cnt-4` (9mm ammo) | `s2-sr1` (`nadia`) |
| `season2` | `s2-bldg-pharm` (`PHARMACY 04`) | `2775`, `185×86` | No | `s2-d-pharm-l` (`closed`), `s2-d-pharm-r` (`closed`) | `s2-cnt-1` (medkit), `s2-cnt-2` ($75), `s2-cnt-3` (.45 SMG) | — |
| `season2` | `s2-bldg-clinic` (`VECTOR LABS`) | `3360`, `360×114` | Yes | `s2-d-clinic-r` (`open`) | `s2-cnt-5` (medkit) | `s2-sr2` (`helena`) |
| `season3` | `s3-bldg-shed` (`PORT LOCKER`) | `688`, `162×84` | No | `s3-d-shed-l` (`closed`), `s3-d-shed-r` (`closed`) | `s3-cnt-1` (12G), `s3-cnt-2` ($85), `s3-cnt-3` (medkit) | — |
| `season3` | `s3-bldg-customs` (`PORT CUSTOMS`) | `1390`, `340×114` | Yes | `s3-d-cust-r` (`open`) | `s3-cnt-4` ($55) | `s3-sr1` (`chen`) |
| `season3` | `s3-bldg-foundry` (`FOUNDRY OFFICE`) | `3480`, `350×114` | Yes | `s3-d-fnd-r` (`open`) | `s3-cnt-5` (.44 Magnum) | `s3-sr2` (`tomas`) |
| `season4` | `s4-bldg-lobby` (`ELYSEE LOBBY`) | `1700`, `360×118` | Yes | `s4-d-lobby-r` (`open`) | `s4-cnt-4` ($70) | `s4-sr1` (`martha`) |
| `season4` | `s4-bldg-vault` (`VIP VAULT`) | `2790`, `185×86` | No | `s4-d-vault-l` (`closed`), `s4-d-vault-r` (`closed`) | `s4-cnt-1` ($110), `s4-cnt-2` (.45 SMG), `s4-cnt-3` (medkit) | — |
| `season4` | `s4-bldg-penthouse` (`PENTHOUSE VIP`) | `3710`, `340×116` | Yes | `s4-d-pent-r` (`open`) | `s4-cnt-5` (12G shotgun) | `s4-sr2` (`doc-reza`) |
| `season5` | `s5-bldg-armory` (`HARBOR ARMORY`) | `540`, `170×86` | No | `s5-d-arm-l` (`closed`), `s5-d-arm-r` (`closed`) | `s5-cnt-1` (.44), `s5-cnt-2` ($120), `s5-cnt-3` (medkit) | — |
| `season5` | `s5-bldg-watch` (`HARBOR WATCH`) | `1700`, `350×114` | Yes | `s5-d-watch-r` (`open`) | `s5-cnt-4` ($75) | `s5-sr1` (`sarge`) |
| `season5` | `s5-bldg-captain` (`CAPTAIN CABIN`) | `3910`, `350×116` | Yes | `s5-d-cap-r` (`open`) | `s5-cnt-5` (12G shotgun) | `s5-sr2` (`skipper`) |
| `WAVE_ARENA` | `wa-bldg-depot` (`DOCK DEPOT`) | `560`, `300×116` | Yes | `wa-d-depot-r` (`open`) | `wa-cnt-1` (.38 ammo) | `wave-sr` (`armorer`) |

---

## 6. Existing Character & Enemy Roster (`src/story/campaignData.ts`, `src/engine/GameSimulation.ts`, `src/engine/PixelSpritesHD.ts`)

### 6.1 Playable Detectives (3)
| ID | Name (FA / EN) | Starter Weapon | Base HP / Stamina | Speed / Headshot / Melee / Noise | Coat / Accent |
| --- | --- | --- | --- | --- | --- |
| `cole` | کُل ونس / Cole Vance | `revolver` (`.38 SPL`) | 100 / 100 | `1.00×` / `2.20×` / `24` / `1.00×` | `#263042` / `#f59e0b` |
| `dante` | دانته کرُز / Dante Cruz | `silenced` (`9mm SUB`) | 90 / 125 | `1.16×` / `1.95×` / `34` / `0.68×` | `#162436` / `#22d3ee` |
| `marlowe` | جکسون مارلو / Jackson Marlowe | `magnum` (`.44 MAG`) | 125 / 90 | `0.94×` / `1.90×` / `38` / `1.10×` | `#3b3324` / `#ef4444` |

### 6.2 Enemy Roster (16 Types: 7 Zombies, 4 Syndicate, 5 Bosses)
- **Zombies (`faction: 'zombie'`):**
  1. `zombie-shambler` (HP 52, `$12`): Standard melee walker.
  2. `zombie-stalker` (HP 42, `$14`): Fast sprinter (`88` px/s), leaps onto upper platforms (`vy=-255`).
  3. `zombie-spitter` (HP 60, `$16`): Yellow hazmat mutant; fires arcing acid projectiles spawning `AcidPool` hazards.
  4. `zombie-brute` (HP 145, `$26`): Spiked armor brute; front/body deflects light non-AP non-headshot rounds (`0.42×` dmg + ricochet), charges below `155` px.
  5. `zombie-riot` (HP 108, `$23`): SWAT zombie with ballistic riot shield; frontal non-AP body hits reduced to `0.42×`.
  6. `zombie-bloater` (HP 82, `$25`): Glowing vial mutant; detonates on death or `<26` px proximity, spawning an acid pool and damaging nearby units.
  7. `crimson-mutant` (HP 92, `$24`): Crystal-spined mutant; fast (`76` px/s) and passively regenerates `+2.5 HP/s`.
- **Syndicate (`faction: 'syndicate'`):** `gang-thug` (HP 58, `$16`), `mafia-guard` (HP 74, `$18`), `mafia-enforcer` (HP 115, `$24`, 2-round burst), `cartel-gunner` (HP 105, `$26`, 2-round burst). Rival AI targets zombies when closer than player (`rivalSense`).
- **Season Bosses (`faction: 'syndicate'`, `isBoss: true`):** `boss-vern` (HP 310), `boss-crane` (HP 360), `boss-rico` (HP 460), `boss-marcus` (HP 560), `boss-salazar` (HP 650). Scale `0.31` vs `0.25`, shoot 2–3 round bursts when `<50%` HP.

---

## 7. Existing NPC Roster

### 7.1 In-World Save Room Keepers (11 Unique NPCs, `drawSaveRoomKeeperHD`)
- **Season 1:** `curtis` (Sgt. Curtis — Hotel Raven), `omar` (Omar — Hyena Bunker)
- **Season 2:** `nadia` (Eng. Nadia — Metro Control), `helena` (Dr. Helena Weiss — Vector Labs)
- **Season 3:** `chen` (Inspector Chen — Port Customs), `tomas` (Master Tomas — Foundry Office)
- **Season 4:** `martha` (Martha — Elysee Lobby), `doc-reza` (Dr. Aria Parsa — Penthouse VIP)
- **Season 5:** `sarge` (Maj. Sarge — Harbor Watch), `skipper` (Capt. Ricardo — Captain Cabin)
- **Wave Arena:** `armorer` (Johnny Quartermaster — Dock Depot)

### 7.2 In-World Black-Market Vendors (6 Unique Storefronts, `drawShopStationHD`)
- `alley-broker` (Sam, `s1-shop1`, `BLACK SHOP`), `metro-tech` (Mike, `s2-shop1`, `TUNNEL ARMS`), `dock-smuggler` (Russell, `s3-shop1`, `DOCK CACHE`), `tower-dealer` (Victor, `s4-shop1`, `VIP ARMORY`), `harbor-gunsmith` (Hector, `s5-shop1`, `PORT FORGE`), `arena-quartermaster` (`wave-shop`, `ARENA GEAR`).

### 7.3 Non-Physical Story / Portrait-Only NPCs (`PixelPortraits.ts`)
- `elena` (Elena Vance — dialogue portrait at end of Season 4), `courier` (Prologue portrait), `radio` (Tactical radio transceiver used across mission triggers).

---

## 8. Existing Animation & Visual Asset Systems

### 8.1 Animation System
- **No external sprite sheets or skeletal animation JSONs exist.** Every animation is computed procedurally per frame inside Canvas 2D draw functions:
  - **Character & Enemy Locomotion (`PixelSpritesHD.ts`):** Uses `Math.sin(p.animTime * 15)` / `Math.sin(time * 11)` to swing upper/lower leg segments, bob torsos, sway trench coat tails, tilt aiming arm via `p.aimAngle`, rotate entire body during dodge roll (`p.rollTimer > 0`), and interpolate enemy collapse (`deathTimer / 0.48`).
  - **Ambient Scene Motion (`ParallaxRenderer.ts`, `PixelSpritesHD.ts`):** Moths orbiting streetlamps, flickering neon/alarm lights, pulsing bloater cysts, swirling steam/acid bubbles, flame flicker, rain streaks/splashes, and bobbing pickups (`sin(time * 4 + bobOffset)`).
  - **UI Canvases:** `CharacterPreviewCanvas` animates idle breathing & slight weapon aim sweep at 60 fps; `WeaponPreviewCanvas` supports yaw rotation (`rotating` prop) in `InventoryModal`; `MainMenu` and `CutscenePlayer` run `requestAnimationFrame` loops rendering procedural scenes.

### 8.2 Visual Assets Inventory
- **Procedural Offscreen Buffers (`PixelSpritesHD.ts` & `PixelArtAtlas.ts`):** Cached 4x sprite canvases (crates, barrels, 4 street props, 10 pickups, 4 ground variants/biome, 6 far silhouettes/biome, 10 mid buildings/biome, 3 foreground beams) + dynamic offscreen outline scratch buffers (`_charSrcCanvas`, `_charOutCanvas` at `280×260`).
- **Portraits (`PixelPortraits.ts`):** Procedural `80×80` portraits with outline compositing.
- **Static Image Files in Repo:** `public/icon.svg`, `public/icon-512.png`, and 11 showcase PNGs in `screenshots/` (not imported by the app runtime).

---

## 9. Existing Gameplay Dependencies & Persistence

- **`localStorage` Keys (`src/App.tsx`):**
  1. `leaden_night_progress_v2` (`CampaignProgress`): selected detective (locked per storyline), unlocked/completed seasons, collected clues, lifetime kills/headshots, `freeExploreUnlocked`, `cureEndingAchieved`, `seenOutbreakPrologue`, carried-over story cash, armor tier, stamina level, unlocked weapons, weapon levels, `bestWaveReached`.
  2. `leaden_night_saveroom_v1` (`SaveRoomSnapshot`): exact save room position, HP, cash, medkits, armor, stamina, weapons/levels/mag+reserve ammo, clues, gates, pickups, `searchedContainerIds`, `openDoorIds`, `deadEnemyIndices`, `bossDefeated`.
  3. `leaden_night_settings_v1` (`GameSettings`): language, volumes, mute, rain/lighting quality, resolutionScale, screenShake, highContrastHud, touchControls, showMiniMap.
- **Strict Economy & Combat Coupling:**
  - Ammo calibers are strictly separated per weapon (`magAmmo` and `reserveAmmo` keyed by `WeaponId`).
  - Save Rooms enforce enemy exclusion inside `applyEnemyPhysics`, grant invulnerability (`world.inSaveRoom`), and switch `AudioEngine` to `'save-room'` track.
  - Puzzle gates depend on `requiredClueIds` summary hints and block both player and enemy passage via `blocksPassage`.

---

## 10. Current Technical Problems (Verified from Code Inspection)

1. **`AudioEngine.playZombieHit()` bypasses `sfxVolume` & `muted` (`src/engine/AudioEngine.ts` lines 700–736):** Its vocal formant oscillators connect to a standalone `GainNode` wired directly to `ctx.destination` without scaling by `this.sfxVolume` or zeroing on `this.muted`.
2. **Pause Menu "Inventory" Button Opens Case Board (`src/App.tsx` lines 473–476):** `PauseModal`'s `Inventory & Arsenal [Tab]` button calls `setBoardOpen(true)` (`CaseBoardModal`) instead of opening `InventoryModal`, which lives inside `GameCanvas` local state (`inventoryOpen`). Also note `GameCanvas` binds `[Tab]` to toggle `InventoryModal` (line 206), whereas `App.tsx` `PauseModal` passes `onOpenInventory={() => setBoardOpen(true)}`.
3. **Settings Fields Without UI or Runtime Wiring (`src/components/SettingsModal.tsx`, `src/components/GameCanvas.tsx`):** `GameSettings` defines `resolutionScale` (`'auto' | '720p' | '1080p'`), `highContrastHud`, and `touchControls` (`'auto' | 'on' | 'off'`), yet `SettingsModal.tsx` exposes **no controls** for any of those three settings, and `resolutionScale` is completely unused by `GameCanvas.tsx` / `ParallaxRenderer.ts`.
4. **Incomplete English (`en`) Localization Across Gameplay & Modals:**
   - `MainMenuScenes.ts` (`titleFa`/`subtitleFa`) and `AudioEngine.ts` (`MUSIC_TRACKS`) only store Persian strings, so `MainMenu.tsx` and `MusicMenuModal.tsx` display Persian scene titles and track names even in English mode.
   - `PuzzleModal.tsx`, `CutscenePlayer.tsx`, `CaseBoardModal.tsx` body/codex/metadata, `ShopModal.tsx` tabs/armor/descriptions, `SaveRoomModal.tsx` keeper dialogues/summary, `DialogueOverlay.tsx` speaker/text, and `GameSimulation.ts` `currentObjectiveFa` / `floatingTexts` / `promptHintFa` have no English translations.
5. **Wave Mode / Mini-Map / World Map Collision (`src/components/HUD.tsx`, `src/levels/seasons.ts`, `src/App.tsx`):** `WAVE_ARENA_SEASON` reuses `id: 'season3'`. Because `HUD.tsx` keeps `MiniMapCanvas` clickable even when `world.mode === 'waves'`, clicking it opens `WorldMapModal` pointing to Chapter 3 (`season3`) and permits fast-traveling out of Wave Survival directly into the Story Campaign.
6. **Building Roof Collision Asymmetry (`src/engine/GameSimulation.ts`):** `stepWorld` lets the player walk and drop onto `world.buildings` roofs (lines 1338–1348), while `applyEnemyPhysics` (lines 1916–1926) only checks `world.platforms` and `groundY`. Enemies cannot walk on building roofs and fall straight through if knocked above them.
7. **Always-Open Cutaway on Save Room Buildings (`src/engine/ParallaxRenderer.ts` line 346):** Including `Boolean(cornerSave)` in `interiorOpen` forces all 11 primary Save Room buildings to render permanently open from spawn, leaving closed-to-open facade transitions only on the 5 small auxiliary buildings.
8. **Ephemeral Inter-District State (`src/App.tsx`):** `districtSnapshots` is stored only in React memory (`useState`), not `localStorage`; furthermore, `SaveRoomSnapshot` omits `levelCompleted` and barrel/crate states, so revisiting a cleared district after reload resets enemies/bosses unless saved at a typewriter, and `latestWorldRef.current` is not cleared when returning to Main Menu or resetting storyline.
9. **Monolithic Source Files & Bundle Size Warning:** `PixelSpritesHD.ts` (`2,818` lines), `GameSimulation.ts` (`2,249` lines), `seasons.ts` (`1,570` lines), and `styles.css` (`3,583` lines) mix data, rendering, and animation logic; production Vite build outputs a single `598.51 kB` JS bundle (above Vite's `500 kB` chunk threshold).
10. **Platform Packaging Dependencies Missing (`package.json`):** `desktop/` and `electron-builder.json` / `capacitor.config.json` configs exist, but `electron`, `electron-builder`, and `@capacitor/*` dependencies are absent from `package.json`.

---

## 11. Recommended Redesign Sequence (Future Phases)

### Phase 1 — Rendering Foundation, Clean Architecture Split & Bug Fixes
- **Refactor monolithic rendering/data modules cleanly** without changing gameplay logic: split `src/engine/PixelSpritesHD.ts` into domain art modules (`src/engine/art/CharactersHD.ts`, `EnemiesHD.ts`, `ArchitectureHD.ts`, `PropsWeaponsHD.ts`) keeping `PixelSpritesHD.ts` as a clean barrel re-export.
- **Fix verified technical bugs:**
  - Route `AudioEngine.playZombieHit()` vocal gain through `this.sfxVolume` & `this.muted`.
  - Wire `PauseModal` Inventory button directly to `GameCanvas` inventory modal (and provide a separate Case Board button), disable/hide `WorldMapModal` entry from Wave Survival mode, and clear `latestWorldRef` on menu reset.
  - Add `buildings` roof collision support inside `applyEnemyPhysics` so enemies and player share consistent 2.5D vertical geometry.

### Phase 2 — Visual Direction Overhaul (Lighting, Surfaces, Weather, Silhouettes & Building Cutaways)
- **Files:** `src/engine/ParallaxRenderer.ts`, `src/engine/PixelArtAtlas.ts`, `src/engine/art/*`, `src/engine/MainMenuScenes.ts`, `src/engine/PixelPortraits.ts`.
- **Upgrades:** Unify palette contrast/value hierarchy per biome (separating far skyline, mid architecture, playable street/interiors, and foreground); refine closed-vs-open building cutaway transitions (`interiorOpen` triggered by proximity/entry rather than `Boolean(cornerSave)` so Save Room exteriors can have dramatic lighted storefronts and awnings before opening!); upgrade puddle reflections, rain angle/depth culling, directional rim lighting on characters, and wire `resolutionScale` into the internal render scale.

### Phase 3 — Full Bilingual UI, HUD, Menu & Modal Polish + Complete Settings
- **Files:** `src/i18n/translations.ts`, `src/engine/MainMenuScenes.ts`, `src/engine/AudioEngine.ts`, `src/components/SettingsModal.tsx`, `src/components/MainMenu.tsx`, `src/components/HUD.tsx`, `src/components/WorldMapModal.tsx`, `src/components/PuzzleModal.tsx`, `src/components/CutscenePlayer.tsx`, `src/components/CaseBoardModal.tsx`, `src/components/ShopModal.tsx`, `src/components/SaveRoomModal.tsx`, `src/components/DialogueOverlay.tsx`, `src/styles.css`.
- **Upgrades:** Add `resolutionScale`, `highContrastHud`, and `touchControls` controls to `SettingsModal.tsx`; localize remaining Persian-only copy (`MainMenuScenes`, `MUSIC_TRACKS`, `PuzzleModal`, `CutscenePlayer`, `CaseBoardModal`, `ShopModal`, `SaveRoomModal`, `DialogueOverlay`, `GameSimulation` runtime hints); split `src/styles.css` into maintainable modular stylesheets or design tokens; lazy-load heavy modals (`WorldMapModal`, `CaseBoardModal`, `CutscenePlayer`, `AchievementsModal`) to drop main JS bundle well under `500 kB`.

### Phase 4 — Animation Richness & Interconnected World Polish
- **Files:** `src/engine/GameSimulation.ts`, `src/levels/seasons.ts`, `src/engine/art/*`, `src/App.tsx`.
- **Upgrades:** Add smoother multi-frame procedural idle/aim/reload/recoil/hit-stagger/death poses, dynamic cape/trench-coat physics, door swing transitions, and persist `districtSnapshots` safely in `localStorage` across connected districts.

---

## 12. Risks & Files That Must Not Be Modified Unnecessarily

### High Risks During Redesign
- **Save / Progress Schema Breakage:** Changing `STORAGE_KEY` (`leaden_night_progress_v2`), `SAVEROOM_KEY` (`leaden_night_saveroom_v1`), `SETTINGS_KEY` (`leaden_night_settings_v1`), or field names in `SaveRoomSnapshot` / `CampaignProgress` / `GameSettings` will break existing player saves unless migration defaults are preserved.
- **Coordinate System Coupling (`groundY = 228`):** `doors`, `containers`, `buildings`, `platforms`, `stairs`, `saveRooms`, `shops`, `pickups`, and `clues` all anchor to `groundY = 228` and `VIEW_W = 480 / VIEW_H = 270`. Rescaling logical coordinates without keeping the `480×270` simulation grid breaks physics and hitboxes.
- **Automated Test & Headless Compatibility:** `GameSimulation.test.ts` and `UiRender.test.tsx` run under Node without `AudioContext` or full browser DOM (`typeof document === 'undefined'` guards in `PixelSpritesHD.ts` and `AudioEngine.ts`). Any new canvas/audio code must retain SSR/headless safety guards.

### Files That Must Not Be Modified in Visual Redesign Phases
- `src/engine/__tests__/GameSimulation.test.ts` and `src/components/__tests__/UiRender.test.tsx` — preserve existing assertions (only extend with new coverage; never delete or weaken simulation invariants).
- `src/story/campaignData.ts` & `src/story/achievements.ts` — keep weapon balance stats, caliber separation (`WEAPONS`), armor/upgrade pricing, and achievement thresholds stable unless explicitly rebalanced.
- `src/engine/puzzleHelpers.ts` — keep puzzle solution logic intact.
- `desktop/main.cjs`, `desktop/preload.cjs`, `electron-builder.json`, `capacitor.config.json`, `public/manifest.webmanifest` — preserve packaging entry points and `vite.config.ts` `base: './'`.
- `package.json` — avoid adding heavy unrequested runtime libraries or breaking existing scripts (`dev`, `build`, `preview`, `test`).

---

## 13. Verified Test & Build Baseline (Unmodified)
- `npm test` (`vitest run`): `2` test files (`GameSimulation.test.ts`, `UiRender.test.tsx`), `30/30` tests passing.
- `npm run build` (`tsc -b && vite build`): Compiles cleanly (`dist/assets/index-Ci8I5K_G.css` `45.64 kB`, `dist/assets/index-CfV2gOjI.js` `598.51 kB`).
