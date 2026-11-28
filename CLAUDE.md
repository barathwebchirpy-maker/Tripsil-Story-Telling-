# Tripsil 2.0 — "Beyond the Trip" immersive website

Project context for anyone (human or AI) working in this repo. Read this before changing code.

## 1. What we are building

A premium, real-time 3D storytelling website for **Tripsil** (existing site: https://tripsil.com/), a free group-trip app for iOS and Android. Positioning from the live site: *"Trips Simplified. One app for your itinerary, expenses, group chat and trip memories."* and *"Plan, Split and Travel Together."*

Storytelling / interaction reference: **Cartier "Into the Wild"** (https://www.cartier.com/en-fr/intothewild#/) — one continuous, cinematic journey, minimal UI chrome, chapter navigation.
Visual realism reference: **Need for Speed** — realistic automotive rendering, roads, lighting and a straight rear chase camera. Visual reference only: Tripsil is not a racing game, and no game assets may ever be used.
We borrow interaction model and quality bar, never anyone's assets, layout, copy or branding.

> **Redesign brief:** the "Tripsil 2.0 Website Redesign Brief" is expected in `docs/` but was **not present** when the prototype was built. Everything here comes from the kickoff messages and the live tripsil.com site. When the brief is added, reconcile this file with it — the brief wins on any conflict.

## 2. Homepage concept (Version 2 — H-series brief, supersedes the earlier popup/HUD design)

A complete, scroll-driven **homepage** where the car is the storytelling and navigation medium, not the whole website. Source of truth for product positioning: the Tripsil 2.0 client brief (`docs/Tripsil_Refinement_Pack/Tripsil_Refinement_Pack/references/Tripsil_2.0_Website_Redesign_Brief.docx`). Content audit + original→V2 mapping + claims to verify: `docs/homepage/H01-audit-and-content-mapping.md`.

**DRIVING → APPROACHING → BOARD EXPANSION → FULL-SCREEN WEBSITE CHAPTER → READING → COLLAPSE → RESUME → NEXT DESTINATION**

1. **Header (all states, `ui/Header.tsx`):** logo left · Home, Features, About, FAQ, Contact, Blog centred · *Download Tripsil App* right (opens the homepage's own download section). Home stays active everywhere on the homepage (route-based, `aria-current`). Features/About/FAQ/Contact/Blog temporarily open the verified tripsil.com (V1) pages in a new tab; V2 routes reserved. Mobile: compact header + menu. No bottom HUD — only a small corner pause/resume (`ui/JourneyPause.tsx`) and a one-line cue when the car rests at a stop.
2. **Hero (approved, keep):** rotating car, masked "Beyond the **Trip**" reveal (#FFFFFF / "Trip" #8CCBFF), subline, centred logo (the single header logo FLIP-moved into the hero slot), alternating chat, Explore → logo travels to the header (0.95 s) during the original 3.2 s entry. Below the CTA: link to the standard homepage.
   - **Loading (M01):** matching preview still (`HeroPreview.tsx`, regenerate with `node tools/capture-hero-preview.mjs <baseUrl>` after car/lighting/hero-camera changes), shader warm-up in `Scene.tsx` + `three/warm.ts`, no white frame.
3. **Journey:** slow cruise + scroll acceleration, straight rear chase camera, physical accel/brake limits, correct wheel rotation and brake lights (see §5).
4. **Boards = chapter previews** (`FEATURES` in `config.ts`): Meet Tripsil, Trip Planner, Split Expenses, Photo Sharing, Chat, Beyond the Trip. A board with `portal: true` is a **gate**: the car brakes to rest `PORTAL_STOP_LEAD` before it; scrolling on (after a 0.6 s settle) or clicking the board expands it into its chapter. **H03 benchmark: only Trip Planner has `portal: true`** — roll out after approval (H04); other boards keep the classic focus.
5. **Portal (`components/Portal.tsx`):** real HTML chapter in a layer below the header; the clip window grows from the board's live projected rect (`[data-board-card]`), road softens (`three/FocusBlur.tsx`), 3D rendering stops while the chapter fully covers it. The chapter scroller owns scrolling; an extra deliberate scroll past the end (wheel/touch/PageDown/Space/End) collapses forward and the car resumes; past the top (or Esc / "Back to the road") returns to the road with the car still at the board.
6. **Ending (Stage 6, `ui/JourneyEnding.tsx`):** one gesture at Board 07 closes it; `journey.beginFinale()` drives the car gently (`FINALE_DISTANCE_M` 48 m over `FINALE_DRIVE_S` 6.4 s, ≈0.6 g peak) to rest on the golden-hour stretch while `endingBlend` pulls the camera back (`CameraRig`), then the closing message + Download Tripsil (platform store on iOS/Android, focuses the store buttons elsewhere) + Replay the Journey appear. Reverse gesture returns to Board 07. Header "Download Tripsil App" → `journey.jumpToFinale()` behind `ui/JourneyVeil.tsx`. **Replay** → veil → `journey.replay()` (full reset, `epoch`+1); overlay layers in `Experience.tsx` are keyed on `epoch` and remount to replay the original hero; the Canvas never remounts; `Car.tsx` resets wheel state per epoch. Store links: `home/content.ts` `STORE` (verified). Tracking: `lib/analytics.ts` (`data-track` → `window.dataLayer` + `tripsil:analytics` event; no provider configured). `home/Finale.tsx` remains the standard-view ending.
7. **Standard homepage (`StandardHome.tsx`, `/?view=standard`, automatic without WebGL):** hero → the seven approved feature boards (`home/FeatureSections.tsx`: same copy + the same product modules) → How it works / Who it's for / FAQ / Download. The lightweight, accessible, native-scrolling alternative.
8. **Responsive journey (Stage 8, `journey/viewport.ts`):** one shared mode for CameraRig, BoardCard and FeatureStop. `portrait` (aspect < 0.9): board pinned under the header (`PORTRAIT_BOARD`), copy stacked below. `compact` (portrait, < 1100 px wide, or < 520 px tall): boards show `CompactComposition` — 1–2 complete product modules (340×210) scaled by `k` so app text renders near true size — instead of the 1000×600 desktop composition. `short` landscape: compact type. Hero chat notes on portrait/small screens are placed only in measured free bands (CameraRig projects the car box → `journey/heroLayout.ts`). Gestures between boards need `START_INTENT_PX` (48 px) of travel; the open mobile menu (`html[data-menu=open]`) owns input. `three/RenderGuard.tsx`: WebGL context loss + sustained poor performance → `ui/RenderNotice.tsx` offers the standard page. HDRI: lossless RLE re-encode (desktop) + 512 px derivative (phones) via `tools/optimize-hdri.mjs`. Lab tooling: `tools/perf/measure.mjs`, `tools/perf/responsive-audit.mjs`.
8. **Chapter content (`components/home/`):** `content.ts` (verified store links, support email, V1 URLs, nav), `ui.tsx` (Section, Illustrative/Phone frames, StoreButtons, icon set), `chapters/TripPlanner.tsx` (full H03 chapter), `chapters/Pillars.tsx` (H02 skeletons), `Finale.tsx`. Illustrative mockups are always labelled; real 2.0 screenshots, official badges and verified reviews are pending.

### Journey state (controller.ts)
`journey.mode`: HERO · ENTERING · DRIVING · APPROACHING_BOARD · EXPANDING_BOARD · CONTENT_ACTIVE · COLLAPSING_BOARD · RESUMING · JOURNEY_COMPLETE (derived). Snapshot: `portal`, `portalPhase` (idle/expanding/open/collapsing), `arrived` (gate the car rests at). Methods: `openPortal`, `setPortalPhase`, `closePortal("forward"|"back")`, `finishPortal`. `GATES` = portal boards + finale.

### Feature source of truth (do not invent features)

Features stated on tripsil.com (`/features/` lists eight):

| # | Site name | What it does (paraphrased from site) |
|---|---|---|
| 01 | Smart Trip Timeline | Shared day-by-day schedule everyone can see and update in real time |
| 02 | Integrated Maps & Explore | Google Maps built in; discover nearby attractions, add them to the itinerary |
| 03 | Expense Splitting | Log expenses, see who owes whom, split equally or by custom share, multi-currency |
| 04 | Built-in Group Chat | A dedicated chat thread per trip, next to the itinerary |
| 05 | Tasks & Progress Tracking | Assign tasks, track progress, shared packing checklists |
| 06 | Shared Trip Memories | One collaborative album per trip, sorted by trip and day |
| 07 | One-Link Collaboration | Shareable invite link; everyone joins the plan |
| 08 | Offline Access | Itinerary, expenses, chat, photos offline (About page lists this as "in development" — confirm before featuring) |

**Needs confirmation from the client:** "everyday expense splitting after the trip" comes from the storytelling brief, not the live site. Confirm product behaviour and wording before final copy.

Copy rules: short, factual, no superlatives the site does not use, no invented stats.

## 3. Brand & design direction

- **Colors:** primary blue `#0273FC`, deep navy `#1B335E`, white `#FFFFFF`, soft blush `#FFF4F4`. Tailwind tokens in `src/app/globals.css` (`blue`, `navy`, `blush`); constants in `src/journey/config.ts` for 3D.
- **Type:** Plus Jakarta Sans (`next/font/google`, CSS var `--font-jakarta`, weights 300–800 incl. italic).
- **Logo:** official asset at `public/assets/logo/tripsil-logo.png` (cropped from the supplied `Tripsil Logo/Tripsil Logo.png`), wired via `ASSETS.logo`; `Logo.tsx` falls back to a text placeholder only if the slot is null. Do not draw or redesign the logo.
- **App UI (client direction, Nov 2026):** the supplied screenshots are *references*. Boards show complete screens recreated from them in `components/boards/appUI.tsx` + `boardContent.tsx` (same layout, components, colours; demo data: viewer "You" = Arun with Priya, Kavin, Nila; USD). Never invent unsupported features or generic phone UI. No visitor-facing "illustrative/demo/pending" labels anywhere (client direction); screens with no source screenshot are recorded internally (comments in `boardContent.tsx`, `docs/.../STAGE-1-2-REPORT.md`) and must be verified against the live app before launch. App artwork/photos are cut from the screenshots (`public/tripsil-ui/art`, `/photos`). Inactive tiles: `PreviewTile` → captured to `public/tripsil-ui/previews/*.webp` (`tools/ui-crops/capture-previews.mjs` + `previews_to_webp.py`; gallery at `/dev/boards`, dev only).
- **Art direction — premium realism (R3):** cinematic, calm, natural. late-afternoon "automotive photography" light: CC0 Spaichingen Hill HDRI with its sun disc removed provides sky fill + reflections; the shadow-casting directional sun is art-directed in `config.ts` (20° up, almost directly behind the direction of travel — long car shadows ahead, roadside tree shadows along the verges, road stays sunlit; café: same azimuth, 8°). Bloom only on true light sources (threshold 1.6). Natural blue sky, no orange grade, light haze. Adaptive resolution is applied inside the frame loop (no canvas-resize flash). ACES tone mapping, light exp² haze, soft shadows + AO. No toy colours, no baked tyre stripes / skid marks on the road (marks may only ever come from actual braking/slip, behind the tyres).
- **Real-world scale (metres):** car 4.6, two-lane road 8, trees 7–12, street lights 8, boards ≈ 8 wide.
- UI chrome is quiet: frosted white surfaces, navy type, blue only for the primary action and progress. The logo sits on a small frosted pill (Header) so it reads over sky and foliage — artwork unchanged.
- The car is the only strongly saturated object (brand blue, clear-coat metallic paint).

## 4. Technical stack

Next.js 16 (App Router) · React 19 · TypeScript 5 · three.js · @react-three/fiber 9 · @react-three/drei 10 · @react-three/postprocessing 3 (N8AO, Bloom, ToneMapping, Vignette) · GSAP 3 (intro and chapter tweens) · Tailwind CSS 4.

```bash
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run build      # production build
npm start          # serve production build
```

URL flags: `?quality=low|medium|high` sets the initial render tier (PerformanceMonitor may still step down); `?debug` exposes `window.__journey`, `window.__perf` (draw calls/triangles per frame), `window.__three`, `window.__vehicle`. Debug-only: `&cam=wheel|front34|rear` fixed QA framings; `&car=test` loads the dev-only pipeline test GLB (see `public/assets/README.md`).

## 5. Architecture

```
src/
  app/                    layout (font, metadata), page, globals.css (tokens + hero/board animations)
  journey/
    config.ts             story, boards, chapters, palettes, MOTION CONSTANTS  <- edit story/feel here
    controller.ts         JourneyController singleton (single source of truth)
    useJourney.ts         React hooks (useSyncExternalStore selectors, reduced motion)
  three/
    path.ts               road curve, journeyU(), sampleFrame(), roadDistance(), ribbons/walls, board placements
    terrain.ts, noise.ts  height field (flat road corridor -> meadows -> distant ridges), value noise
    materials.ts          shared materials; PBR road/shoulder/terrain from ASSETS with anti-tiling (macro variation per vertex, dual colour sample)
    quality.ts            render quality tiers (PerformanceMonitor steps down automatically)
    Scene.tsx             <Canvas>, environment reflections, post-processing
    JourneyDriver.tsx     calls journey.tick(dt) first every frame
    Atmosphere.tsx        sky shader (haze, sun, clouds), fog, lights, highway -> café blend
    Landscape.tsx         terrain mesh, trees (near detail + far LOD), shrubs, rocks, street lights
    Road.tsx              asphalt, shoulders, markings, guardrail
    CafeScenery.tsx       café pavilion, terrace, car park
    Car.tsx               hero car (procedural placeholder, or GLB via ASSETS.car through vehicle.ts) + shared CarShell (parked cars)
    vehicle.ts            GLB vehicle pipeline: axis/scale normalisation, grounding, wheel axle found by rotational symmetry (baked steer/camber straightened), hub-centred steer/spin pivots, chassis `body` separated from wheels, paint/glass/brake-light materials
    BenchmarkVegetation.tsx  Stage B benchmark stretch (progress 0–BENCHMARK_END): CC0 photo-atlas trees/grass/shrubs + wind
    wind.ts               shared world-space wind field injected into foliage/grass shaders (roots/trunks static)
    CameraRig.tsx         hero orbit (Phase 1) -> straight rear chase -> board focus
    vegetation.ts         card-based trees (trunk/branches + alpha leaf/needle cards), shrubs, grass
    textures.ts           procedural asphalt/ground PBR maps, foliage alpha textures, signage
    GltfModel.tsx         shared GLB loader (self-hosted Draco/Basis decoders under /public/decoders, Meshopt bundled)
    FeatureBoards.tsx     3D board structures + DOM card presence (reveal/close)
    boardFace.ts          board content drawn to a texture, prepared before the board rises (no empty screen); DOM card fades in on top
    device.ts             device profile (phones: car LOD, 1k road colour, more far-LOD trees, sparser grass); ?device=mobile|desktop
    Instanced.tsx         instanced meshes split into ~140 m spatial chunks so off-screen chunks are frustum-culled
  components/
    Experience.tsx        client root: wheel/touch/key input -> controller, overlays, a11y text
    Logo.tsx, people.tsx  temporary wordmark; the four friends
    ui/                   IntroOverlay (hero), ChatNotifications, Header (website nav), JourneyPause
    Portal.tsx            board → full-screen chapter transition + scroll ownership (H03)
    StandardHome.tsx      conventional homepage (?view=standard / no WebGL)
    home/                 homepage content: content.ts, ui.tsx, chapters/, Finale.tsx
    boards/               BoardCard (layout), AppPreview (real screenshot slot / neutral placeholder)
  assets.ts               PRODUCTION ASSET MANIFEST (null = procedural placeholder); spec in public/assets/README.md, licences in public/assets/LICENSES.md
tools/build_foliage_atlases.py  rebuilds the vegetation card atlases from CC0 Poly Haven scans
tools/optimize-vehicle.mjs      web-optimises a car GLB (logo-free textures, Meshopt, --lite phone LOD)
tools/inspect-vehicle.mjs       Blender-free inspection report for a candidate car (nodes, wheels, materials, budgets)
src/credits.ts + app/credits    public asset attribution page (/credits), linked from the closing card
```

### Motion model (controller.ts)

The page never scrolls. Input becomes **speed**, not position:

```
cruise       0..1   eases to 1 while playing; to 0 when paused or a board is open
boost        progress/s added by scroll impulses (wheel/touch/arrows), clamped, decays exponentially
targetSpeed = CRUISE_SPEED * cruise + boost
speed        eases toward targetSpeed (ACCELERATION), capped at MAX_ACCEL 8 / MAX_DECEL 5 m/s²,
             applied through a jerk filter (JERK); never overshoots/reverses; progress += speed * dt
```

- Default: slow continuous cruise (`CRUISE_SPEED` ≈ 105 s for the whole route).
- Scroll adds boost (`SCROLL_GAIN` per px, clamped by `MAX_BOOST` / `MAX_REVERSE`); boost decays with `BOOST_DECAY`, so speed eases back to cruise when scrolling stops. Scrolling up briefly reverses.
- Opening a board → cruise eases to 0 (`CRUISE_EASE_OUT`) and boost is cut: soft stop. Closing (or scrolling) clears focus → cruise eases back in (`CRUISE_EASE_IN`).
- Programmatic travel uses `goTo()` (cubic Hermite drive integrated in `tick()`: starts at the current speed, arrives at cruising speed — no stop at either end) or `seek()` (scrub = cut); cruising continues afterwards.
- `velocity` and `acceleration` are *measured* from progress change and drive steering, body pitch/roll, brake lights and camera.
- **Wheels (M08):** angle = distance the car actually moved / measured tyre radius (frame-rate independent, 0 % slip; a >3 m jump per frame is a cut, not a drive). Body pitch/roll/bounce move the chassis only — wheels stay on the road and on their hubs. Validate with `/?debug&cam=wheel|rearwheel`.
- **Brake lights:** the car's `brakeLightMaterials` brighten (up to ×2.2 emissive) with measured deceleration above 1.5 m/s², stay on while stopped at a board / paused, and return to tail-light level on pull-away. Never during steady cruising.

### Controller invariants

- `journey` owns all journey state. Nothing else stores journey progress.
- **Hot values** (`progress`, `velocity`, `acceleration`, `introBlend`, `focusBlend`) are plain fields read in `useFrame` — never React state.
- **Cold values** (started, playing, chapter, visible boards, focus, ended, hasScrolled) via `useJourney(selector)`; selectors return primitives.
- Everything placed along the road uses `journeyU(t)` + `sampleFrame()` / `placeAt()` so placement matches the car's timeline.
- The camera is expressed relative to the car; only the framing offset is damped, so it never lags on fast moves.
- **Journey camera = straight rear chase:** on the car's forward axis (no lateral offset, sway or orbit), slightly elevated, following the road tangent. The orbit belongs to the hero only.

### Adding a feature board / chapter / environment

- Board: add to `FEATURES` in `config.ts` (`t`, `side`, copy, `widget`); add a screen to `AppPreview.tsx` if new. Keep ~0.075 progress (~45 m) apart, alternating sides.
- Chapter: add to `CHAPTERS` (`start` progress).
- Environment: add a palette to `ENVIRONMENTS`, extend `environmentMix()` in `path.ts`, add species/props for its range.

## 6. Accessibility, responsiveness & performance

- `prefers-reduced-motion`: chat notifications show as a static conversation (final state, no looping), hero orbit is static, camera cuts instead of sweeping, cruise at 60% speed, no sway/body motion/board rise, instant chapter jumps; CSS animations disabled.
- Space toggles cruise (and the corner pause button); arrows/PageUp/PageDown accelerate/reverse; Esc closes a board or leaves a chapter; chapter changes announced via aria-live; the standard homepage (`/?view=standard`) is linked from the hero and the screen-reader text.
- Portrait/mobile: wider FOV, higher/further camera, chat bubbles move to the bands above/below the car (max 2 visible), compact controls.
- Quality tiers: high (AO, bloom, MSAA, 2k shadows) → medium (no AO, 1k shadows; default under 768 px and on integrated/mobile GPUs) → low (no shadows). Render resolution adapts first (per-tier DPR range in `Scene.tsx`); a whole tier is dropped only when resolution is at its floor. Distant trees use far LODs and cast no shadows; benchmark grass density scales by tier.

## 7. Phase plan

- **Phase 1 (done):** procedural 3D journey foundation.
- **Phase 1.5 (done — refined prototype):** group-chat hero (later reverted to the Phase 1 hero), cruise + scroll-boost motion, denser boards, stylized-realism art pass, refined car and boards, temporary wordmark, quality tiers.
- **Master refinement (done):** original hero restored + alternating chat notifications, straight rear chase camera, road elevation, procedural PBR road/ground maps, card-based vegetation + grass, display-style boards, café detail, production asset pipeline (`src/assets.ts`).
- **R3 Stage A (done):** hero typography/scrim, eyebrow removed, R01 road stripes removed, static reduced-motion chat.
- **R3 Stage B (done, awaiting visual approval):** CC0 HDRI/asphalt/shoulder/terrain, anti-tiling, vehicle GLB pipeline (tested on a dev-only CC-BY model), self-hosted decoders, benchmark stretch with photo-atlas vegetation + wind, logo backing. **Production car still missing** — the procedural placeholder is not production realism.
- **Final realism benchmark (in review):** interim CC-BY benchmark car through the GLB pipeline (static-mesh merging, hero waits for the car), adaptive resolution before tier drops, integrated GPUs start on "medium", tree far-LODs, second tree species + grass variant, branch wind, cross-faded boundary to the older vegetation, premium board structure (all boards). The benchmark car is a stand-in, not the final Tripsil vehicle.
- **Next (Stage C, after approval):** roll the benchmark vegetation/wind across the route, café environment, tree LODs/impostors, KTX2 texture compression; licensed car once chosen.
- **Phase 3:** real 3D assets (GLTF car, environments), more environments, audio.
- **Phase 4:** download CTA/end sequence, SEO/static fallback, device testing & performance budget, analytics.

## 8. Conventions

- Assets: only verified CC0 or approved commercial licences, self-hosted under `public/assets` and recorded in `public/assets/LICENSES.md`. No runtime requests to third-party hosts (decoders are self-hosted). Procedural fallbacks stay for every null slot.
- Production realism depends on licensed assets in `src/assets.ts`; procedural placeholders keep the site working without them. Never claim production realism while slots are empty.
- All 3D code is client-only (`Scene` via `next/dynamic`, `ssr: false`).
- No per-frame allocations in `useFrame`.
- Driving lane: left lane (`LANE_OFFSET`), matching India where the team is based.
