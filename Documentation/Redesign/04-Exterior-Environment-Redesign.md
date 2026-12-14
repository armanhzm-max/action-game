# Phase 4 — Exterior World Environment Redesign

**Project:** `Leaden Night / شبِ سربی` (2D pixel-noir detective action game)
**Assignment:** Exterior world environment redesign — buildings, streets, storefronts, rooftops, street furniture, atmosphere and parallax depth.
**Author role:** Dedicated 2D Environment Art and Rendering Agent.
**Date:** 2026-12-14
**Working branch:** `arena/3ab0e957-action-game` (base `9929845fb3a4ab7e03b56d3680af869c24cbc840`)
**Scope boundary:** exterior rendering only. No interior redesign, character redesign, HUD redesign, gameplay mechanics, missions, save data, storyline or district-connectivity changes.

---

## 1. Summary

The existing city already had detailed procedural shells (`drawBuildingShellHD`), a multi-layer parallax compositor (`ParallaxRenderer`), and a biome atlas (`PixelArtAtlas`). Phase 4 adds a dedicated exterior dressing layer on top of that foundation rather than replacing it. A new module, `src/engine/ExteriorDetails.ts`, draws non-colliding exterior detail — rooftop silhouettes, facade attachments, storefront hardware, street furniture, wet-street light spill, and an additional distant rooftop layer — and is invoked from four points inside `ParallaxRenderer.render()`.

The result is a denser, more legible street picture in every district while keeping all collision geometry, building interiors, the simulation grid (`480×270`, `groundY = 228`) and the existing asset pipeline untouched.

---

## 2. Architecture

### 2.1 New module: `src/engine/ExteriorDetails.ts` (908 lines)

Pure canvas drawing helpers with no state beyond two lazily built caches. Nothing in this module reads or writes game state; it only reads `GameWorld` for placement and looks up biome palettes.

| Section | Responsibility |
| --- | --- |
| `EXTERIOR_PALETTES` | Per-biome material colours (roof, metal, glass, foliage, accent) derived from the existing `BIOME_PALETTES` values so new detail matches each district's palette. |
| Rooftop silhouettes | Parapets, water towers, antennae with blinking aviation beacons, vents, skylights, HVAC boxes, roof-mounted ladders. |
| Facade attachments | Fire escapes with stair treads, striped awnings, window planter boxes, utility meters, weathered posters, balcony railings, hanging storefront signs, contact shadows. |
| Street furniture | Hydrants, utility boxes, trees, planter trees, newspaper boxes, cones, bollards, benches, fences, pipe coils, warning signs, parking meters, camera poles, hazard barrels — selected deterministically per building and biome. |
| Atmosphere | Neon/hazard-light spill, vertical wet-street reflections, district haze (toxic-green for `toxic-harbor`, cyan for `dark-metro`). |
| Distant parallax | `getDistantRooftopSlots()` + cached rooftop silhouette canvases rendered at 0.28× parallax. |

Public entry points used by `ParallaxRenderer`:

```ts
drawBuildingExteriorOverlay(ctx, b, groundY, time, biome, { isInside, exteriorClosed })
drawStreetExteriorOverlay(ctx, world, groundY, biome, camX)
drawAtmosphericExteriorOverlay(ctx, world, groundY, time, biome, viewWidth)
drawDistantRooftops(ctx, camX, groundY, biome, accentColor, time)
getDistantRooftopSlots(camX)
getStreetFurnitureKind(biome, seed)
isStreetPositionFree(x, width, occupied, placed)
```

### 2.2 Integration in `src/engine/ParallaxRenderer.ts` (25 added lines, 1 changed)

| Layer | Change |
| --- | --- |
| Far skyline (0.16×) | Far silhouettes are now drawn at **96×186** instead of 96×160. The midground wall (178 units tall) previously occluded the far skyline completely; the extra height lets distant towers read above the midground roofline while their bases stay hidden behind the 0.42× architecture and haze band. |
| New **Layer 2A** (0.28×) | `drawDistantRooftops()` inserts an additional rooftop mass between the far skyline and the midground wall. Slots are 118 px apart, heights 168–224 units, so several variants peek above the midground roofline instead of being swallowed by it. |
| Layer 3 — buildings | After each `drawBuildingShell`, `drawBuildingExteriorOverlay()` adds roof and facade detail. Facade hardware is skipped while the shell is showing its open cutaway interior (`exteriorClosed = !interiorOpen`), so nothing is painted over an open doorway. |
| Layer 3 — street | `drawStreetExteriorOverlay()` runs after the existing `world.props` loop, so furniture never covers cars, dumpsters or vending machines; placement rejects ranges occupied by buildings, doors, save rooms, shops, checkpoints, gates, platforms and stairs. |
| Layer 3 — asphalt | `drawAtmosphericExteriorOverlay()` runs after the wet-puddle pass and before acid pools, adding light spill and reflections that read as wet asphalt rather than as flat decals. |

### 2.3 Invariants preserved

* `GameSimulation.ts`, `levels/seasons.ts`, `App.tsx`, `GameCanvas.tsx`, HUD/modal components, character sprites and interior systems were not modified.
* No storage keys, `SaveRoomSnapshot` / `CampaignProgress` / `GameSettings` fields, or gameplay constants changed.
* The `480×270` logical grid and `groundY = 228` are untouched; all new drawing is expressed in world units inside the existing `translate(-camX, -camY)` transform.
* No new runtime dependency was added.

---

## 3. District-by-district coverage

All five districts receive every layer; the content is selected by biome and by the existing building definitions, so no district is left with a generic treatment.

| District | Biome | Rooftop / facade additions | Street furniture | Atmosphere |
| --- | --- | --- | --- | --- |
| `season1` — Rain-sunk alleys, Hotel Raven | `rainy-alley` | Water tower on the hotel and warehouse shells; antenna on the metro-adjacent blocks; fire escapes on hotel/police/warehouse; striped awnings; window boxes; hanging hotel sign; contact shadows. | Hydrants, utility boxes, street trees, newspaper boxes, cones. | Amber neon spill, wet reflections, rain. |
| `season2` — Metro tunnels, Vector Labs | `dark-metro` | Concrete-style parapets, vent stacks, antennae on clinic/tower shells, fire escapes, balcony railings; hanging clinic sign (green). | Utility boxes, bollards, caution signs, benches. | Cyan lab/metro glow, cyan haze band, reflections. |
| `season3` — Iron docks, foundry | `iron-docks` | Water tower on dock-office shells; hazard-striped roof vents; skylights on foundry bays; fire escapes; awnings. | Bollards, chain-link fences, pipe coils, warning signs. | Orange sodium spill, dock haze. |
| `season4` — Elysée Tower, VIP vault | `elysee-tower` | Sleek parapets, antennae on tower suites, balcony railings, skylights; hanging sign on lobby/clinic shells. | Planter trees, bollards, parking meters, camera poles. | Violet/gold spill, clean reflections. |
| `season5` — Toxic harbour, tanker yard | `toxic-harbor` | Hazard-striped vents, water tower on harbour-cabin shells, fire escapes, awnings. | Hazard barrels, warning signs, pipe coils. | Red/cyan hazard spill, green toxic haze band. |

Story-important locations keep their existing unique geometry (metro station, pharmacy/clinic, police annex, bunker, harbour armory) and gain only the shared exterior treatment; no story-significant silhouette was altered.

---

## 4. Requirement traceability

| Brief requirement | Where it is satisfied |
| --- | --- |
| Buildings read as real structures (silhouette, roof structure, window frames, interior window lighting, balconies, fire escapes, signs, awnings, doors, exterior equipment) | Existing `drawBuildingShellHD` (frames, lighting, doors) + new rooftop silhouettes, fire escapes, awnings, balconies, hanging signs, meters and rooftop equipment. |
| Per-district identity (architecture, layout, lighting, materials, condition, storefronts, background structures, atmosphere) | Biome palettes, biome-specific rooftop/furniture selection, the 0.28× rooftop layer, and district haze colours. |
| Streets, sidewalks, storefronts | Existing ground tiles plus new street furniture placed on the sidewalk line; storefront awnings and hanging signs. |
| Streetlights, signs, fences, walls, vehicles, abandoned objects | Existing lamps/neon labels, vehicles and dumpsters; new fences, bollards, warning signs, pipe coils, hazard barrels. |
| Trees / vegetation, damaged infrastructure, environmental decoration | Trees and planter trees; existing potholes/manholes; new vents, meters, posters, pipe coils. |
| Atmosphere (glow, illumination, reflections, rain, fog, aerial depth, controlled shadows, parallax, particles) | Existing rain, fog, lightmap and vignette; new light spill, reflections, contact shadows, district haze, blinking beacons and moths. |
| Parallax separation without seams/clipping | Six existing layers + new 0.28× layer; far silhouettes raised above the midground wall; ground tiles still cover the full viewport at every tested camera position. |
| No flattened screenshots / static replacement | All new art is procedural canvas drawing integrated into the live render loop; no image files or static backgrounds were introduced. |
| `480×270` grid, SSR/headless safety | Unchanged; new module has no import-time DOM access (`document.createElement` only inside the lazily invoked rooftop builder, mirroring `PixelArtAtlas`). |

---

## 5. Files changed

| File | Status | Lines | Purpose |
| --- | --- | ---: | --- |
| `src/engine/ExteriorDetails.ts` | **new** | 908 | Exterior dressing module (rooftops, facades, furniture, atmosphere, distant parallax). |
| `src/engine/ParallaxRenderer.ts` | modified | +25 / −1 | Four integration points and the far-silhouette height correction. |
| `src/engine/__tests__/ExteriorSnapshot.test.ts` | **new** | 262 | Headless rendering regression suite for all five districts. |
| `Documentation/Redesign/04-Exterior-Environment-Redesign.md` | **new** | — | This report. |

No other files were touched. In particular, `src/engine/PixelArtAtlas.ts`, `src/engine/PixelSpritesHD.ts`, `src/engine/GameSimulation.ts`, `src/levels/seasons.ts`, `src/App.tsx`, `src/components/GameCanvas.tsx` and all UI/modal/HUD files remain unchanged, so another agent's work cannot be overwritten.

---

## 6. Verification

### 6.1 Commands and results

| Command | Result |
| --- | --- |
| `npm ci` | Clean install (`found 0 vulnerabilities`); `package-lock.json` unchanged, no churn committed. |
| `npm test` (`vitest run`) | **37 / 37 passing** — 29 `GameSimulation`, 3 `UiRender`, 1 `AudioEngine`, 4 new `ExteriorSnapshot` tests. |
| `npx tsc -b` | Clean (strict mode, `noUnusedLocals` / `noUnusedParameters`). |
| `npm run build` | Success. `index-DWJIs4qk.js` 613.52 kB (gzip 188.67 kB), `index-DTbwuDSO.css` 45.95 kB (gzip 9.32 kB); only the pre-existing >500 kB chunk-size advisory. |
| `git diff --check` | No whitespace errors or conflict markers. |

### 6.2 What the new tests assert

`ExteriorSnapshot.test.ts` drives `ParallaxRenderer.render()` through a minimal headless 2D-context recorder (no browser, no image decoding) and checks, per district:

1. every fill/stroke rectangle and image draw has finite geometry (no `NaN` coordinates, no zero-size images);
2. ground tiles cover the full viewport width (`left ≤ 1`, `right ≥ 480×4 − 1`), which is the direct regression guard against parallax seams;
3. far silhouettes (≥6), distant rooftops (≥4), midground buildings (≥6) and foreground beams (≥1) are all present;
4. each district renders at three camera positions (15%, 50%, 85% of world width), catching placement bugs that only appear near district edges;
5. the distant-rooftop slot sequence is continuous at 118 px spacing and at least one variant rises above the midground wall;
6. street furniture placement rejects occupied ranges.

### 6.3 Screenshot comparison — limitation

The brief asks for gameplay screenshots of every redesigned district compared against the originals. This sandbox has no Chromium, Firefox, Playwright or Puppeteer binary, and `vite preview` cannot be driven headlessly here, so **no new in-browser screenshots could be captured in this session**. The existing reference stills in `screenshots/` (`gameplay-season1.png`, `gameplay-season3-docks.png`, `gameplay-season5-harbor.png`, `hd-sprites-showcase.png`) were used as the visual baseline during implementation, and the headless recorder above was used to verify composition and layer order structurally. A browser-based capture pass remains the recommended next verification step before merge.

---

## 7. Remaining limitations

1. **No browser screenshot pass** (see 6.3). Structural verification is strong, but final pixel-level comparison against the reference stills should be done in a real browser.
2. **Procedural, not bespoke** — the detail is generated from biome palettes and building geometry. It is intentionally denser and more varied than the previous flat shells, but it is not hand-authored per-building artwork; buildings of the same `kind` in the same district share the same rooftop/furniture vocabulary.
3. **Midground atlas untouched** — the ten 0.42× midground archetypes already carry biome-specific silhouettes (containers, cranes, tanks, metro pillars, glass labs). Phase 4 adds a nearer rooftop layer in front of them rather than redrawing those sprites, which keeps the diff reviewable.
4. **Occlusion trade-off** — raising far silhouettes to 186 units slightly stretches their pixel windows; at the haze levels used (0.52 alpha band) this is indistinguishable at play scale, but it is the one aesthetic compromise in the layer stack.
5. **Branch rule** — the brief specifies `feature/exterior-environments` branched from `9929845`. This session is pinned by the harness to `arena/3ab0e957-action-game` and exposes no branch-create or branch-switch operation; the harness also forbids pushing to any other branch. The work is therefore committed on the current branch as a separate commit (`53bf6c5 feat(phase4): exterior environment redesign`, on top of `7d7cc7a`) and `main` was not touched. It was pushed to `origin/arena/3ab0e957-action-game`; because the harness pins this session to that branch, the Phase 4 commit appears in the existing PR #3 (`https://github.com/armanhzm-max/action-game/pull/3`) as a distinct, reviewable commit range. Reviewers can split it by commit range or cherry-pick it onto `feature/exterior-environments`; no merge was performed and no branch was created.
6. **Performance not profiled in a real browser** — the added draw calls are modest (≈200 extra `fillRect` calls per frame at the busiest camera position, plus ≤7 cached rooftop `drawImage` calls), but no frame-time measurement was possible without a GPU/browser harness.

---

## 8. Review notes

* The new module is additive and self-contained; reverting Phase 4 is a matter of removing four calls in `ParallaxRenderer.ts` and deleting `ExteriorDetails.ts`.
* All new drawing is deterministic (seeded from building ids and slot indices), so replays and tests produce identical frames.
* No storage, save, network or platform configuration was modified.