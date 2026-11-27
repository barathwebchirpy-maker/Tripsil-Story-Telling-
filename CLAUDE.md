# Tripsil 2.0 — "Beyond the Trip" immersive website

Project context for anyone (human or AI) working in this repo. Read this before changing code.

## 1. What we are building

A premium, real-time 3D storytelling website for **Tripsil** (existing site: https://tripsil.com/), a free group-trip app for iOS and Android. Positioning from the live site: *"Trips Simplified. One app for your itinerary, expenses, group chat and trip memories."* and *"Plan, Split and Travel Together."*

Storytelling / interaction reference: **Cartier "Into the Wild"** (https://www.cartier.com/en-fr/intothewild#/) — one continuous, cinematic journey, minimal UI chrome, chapter navigation.
Visual realism reference: **Need for Speed** — realistic automotive rendering, roads, lighting and a straight rear chase camera. Visual reference only: Tripsil is not a racing game, and no game assets may ever be used.
We borrow interaction model and quality bar, never anyone's assets, layout, copy or branding.

> **Redesign brief:** the "Tripsil 2.0 Website Redesign Brief" is expected in `docs/` but was **not present** when the prototype was built. Everything here comes from the kickoff messages and the live tripsil.com site. When the brief is added, reconcile this file with it — the brief wins on any conflict.

## 2. Storytelling concept: "Beyond the Trip"

One continuous journey, **not** a stack of landing-page sections. Refine the existing prototype; don't replace the concept.

1. **Hero — the approved Phase 1 car reveal (do not redesign).** Centred blue car with the camera slowly orbiting it; eyebrow "Tripsil 2.0", headline "Beyond the **Trip**" above the car, "Plan, split and travel together.", **Explore the Trip** button below. Source: `components/ui/IntroOverlay.tsx` + the hero orbit in `CameraRig.tsx` (restored verbatim from Phase 1).
   - **Supplementary chat notifications** (`components/ui/ChatNotifications.tsx`): small bubbles in the negative space beside the car, strictly LEFT → RIGHT → LEFT → RIGHT — Arun "Bro, can we plan a trip?", Priya "This weekend?", Kavin "I'm in!", Nila "Let's plan it on Tripsil!". ~0.8 s first delay, ~1.7 s apart, max 3 visible (2 on mobile), older ones fade, loops after a pause, fade out on Explore. Never over the headline, car or CTA. HTML/CSS only, independent of the 3D scene.
2. **Entry** — Phase 1 transition: camera blends from the orbit to the chase camera over 3.2 s (power2.inOut) while cruising eases in.
3. **The drive** — the car always cruises slowly; scrolling accelerates it, then it eases back to cruise. Chapter navigation and a progress bar allow jumps.
4. **Changing places** — environments blend as the car moves (Phase 1: open highway → golden-hour roadside café).
5. **Feature boards** — roadside boards (~45 m apart, alternating sides) rise as the car approaches; opening one brings the car to a soft stop and the camera swings to it; closing resumes the drive.
6. **Feature order:** trip planning → group chat → travel expenses → expense splitting → photo sharing → settlements → everyday expense splitting after the trip.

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
- **App UI:** never invent Tripsil app screens. Boards show real screenshots from `ASSETS.appScreens`; until supplied, a neutral skeleton placeholder.
- **Art direction — premium stylized realism:** cinematic, calm, natural. Muted desaturated greens and dry golds, ACES tone mapping, atmospheric haze (exp² fog matched to the sky horizon), soft shadows + ambient occlusion. No toy colours, no exaggerated game visuals, no excessive gradients, minimal on-screen text.
- **Real-world scale (metres):** car 4.6, two-lane road 8, trees 7–12, street lights 8, boards ≈ 8 wide.
- UI chrome is quiet: frosted white surfaces, navy type, blue only for the primary action and progress.
- The car is the only strongly saturated object (brand blue, clear-coat metallic paint).

## 4. Technical stack

Next.js 16 (App Router) · React 19 · TypeScript 5 · three.js · @react-three/fiber 9 · @react-three/drei 10 · @react-three/postprocessing 3 (N8AO, Bloom, ToneMapping, Vignette) · GSAP 3 (intro and chapter tweens) · Tailwind CSS 4.

```bash
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run build      # production build
npm start          # serve production build
```

URL flags: `?quality=low|medium|high` forces a render tier; `?debug` exposes the controller as `window.__journey`.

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
    materials.ts          shared materials + procedural asphalt texture (env-blended colours updated per frame)
    quality.ts            render quality tiers (PerformanceMonitor steps down automatically)
    Scene.tsx             <Canvas>, environment reflections, post-processing
    JourneyDriver.tsx     calls journey.tick(dt) first every frame
    Atmosphere.tsx        sky shader (haze, sun, clouds), fog, lights, highway -> café blend
    Landscape.tsx         terrain mesh, trees (near detail + far LOD), shrubs, rocks, street lights
    Road.tsx              asphalt, shoulders, markings, guardrail
    CafeScenery.tsx       café pavilion, terrace, car park
    Car.tsx               hero car (procedural, or GLB via ASSETS.car) + shared CarShell (parked cars)
    CameraRig.tsx         hero orbit (Phase 1) -> straight rear chase -> board focus
    vegetation.ts         card-based trees (trunk/branches + alpha leaf/needle cards), shrubs, grass
    textures.ts           procedural asphalt/ground PBR maps, foliage alpha textures, signage
    GltfModel.tsx         shared GLB loader used by asset slots
    FeatureBoards.tsx     3D board structures + DOM card presence (reveal/close)
  components/
    Experience.tsx        client root: wheel/touch/key input -> controller, overlays, a11y text
    Logo.tsx, people.tsx  temporary wordmark; the four friends
    ui/                   IntroOverlay (hero), ChatNotifications, Header, JourneyControls, EndCard
    boards/               BoardCard (layout), AppPreview (real screenshot slot / neutral placeholder)
  assets.ts               PRODUCTION ASSET MANIFEST (null = procedural placeholder); spec in public/assets/README.md
```

### Motion model (controller.ts)

The page never scrolls. Input becomes **speed**, not position:

```
cruise       0..1   eases to 1 while playing; to 0 when paused or a board is open
boost        progress/s added by scroll impulses (wheel/touch/arrows), clamped, decays exponentially
targetSpeed = CRUISE_SPEED * cruise + boost
speed        eases toward targetSpeed (ACCELERATION); progress += speed * dt
```

- Default: slow continuous cruise (`CRUISE_SPEED` ≈ 105 s for the whole route).
- Scroll adds boost (`SCROLL_GAIN` per px, clamped by `MAX_BOOST` / `MAX_REVERSE`); boost decays with `BOOST_DECAY`, so speed eases back to cruise when scrolling stops. Scrolling up briefly reverses.
- Opening a board → cruise eases to 0 (`CRUISE_EASE_OUT`) and boost is cut: soft stop. Closing (or scrolling) clears focus → cruise eases back in (`CRUISE_EASE_IN`).
- Chapter buttons / progress bar use `goTo()` (GSAP tween) or `seek()` (scrub); cruising continues afterwards.
- `velocity` and `acceleration` are *measured* from progress change and drive wheel spin, steering, body pitch/roll and camera.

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

- `prefers-reduced-motion`: chat notifications fade without movement, hero orbit is static, camera cuts instead of sweeping, cruise at 60% speed, no sway/body motion/board rise, instant chapter jumps; CSS animations disabled.
- Space toggles cruise; arrows/PageUp/PageDown accelerate/reverse; Esc closes a board; progress bar is a keyboard slider; chapter changes announced via aria-live; feature list available as screen-reader text.
- Portrait/mobile: wider FOV, higher/further camera, chat bubbles move to the bands above/below the car (max 2 visible), compact controls.
- Quality tiers: high (AO, bloom, MSAA, shadows, DPR ≤ 1.75) → medium (no AO, DPR ≤ 1.25; default under 768 px) → low (no shadows, DPR 1). drei `PerformanceMonitor` steps down on sustained low FPS. Distant trees use low-poly LODs and cast no shadows.

## 7. Phase plan

- **Phase 1 (done):** procedural 3D journey foundation.
- **Phase 1.5 (done — refined prototype):** group-chat hero (later reverted to the Phase 1 hero), cruise + scroll-boost motion, denser boards, stylized-realism art pass, refined car and boards, temporary wordmark, quality tiers.
- **Master refinement (done):** original hero restored + alternating chat notifications, straight rear chase camera, road elevation, procedural PBR road/ground maps, card-based vegetation + grass, display-style boards, café detail, production asset pipeline (`src/assets.ts`).
- **Next:** supply licensed production assets (car GLB, HDRIs, PBR sets, vegetation, café, official logo, real app screenshots) — see `public/assets/README.md`.
- **Phase 3:** real 3D assets (GLTF car, environments), more environments, audio.
- **Phase 4:** download CTA/end sequence, SEO/static fallback, device testing & performance budget, analytics.

## 8. Conventions

- Until assets are approved: procedural geometry and placeholders; no paid assets or unverified downloads, no external images/videos/HDRIs (reflections use drei `<Environment>` with local `<Lightformer>`s; textures are generated on canvas).
- Production realism depends on licensed assets in `src/assets.ts`; procedural placeholders keep the site working without them. Never claim production realism while slots are empty.
- All 3D code is client-only (`Scene` via `next/dynamic`, `ssr: false`).
- No per-frame allocations in `useFrame`.
- Driving lane: left lane (`LANE_OFFSET`), matching India where the team is based.
