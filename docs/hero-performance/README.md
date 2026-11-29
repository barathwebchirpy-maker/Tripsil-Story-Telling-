# Tripsil hero and journey refinement

The comparison starts at clean revision `419ed0bff81b6b1cf3afea8f4abba5083eaaa2e4`. The timed cinematic build was `KKdW6nvFNoGih-BxcZSzM`. Visual review of Windows WebKit uncovered a further compatibility issue. The final production build, `A8lxhdHm0BB9qqOSzGFx7`, adds a capability check before opening the cinematic scene. The public Vercel page returned HTTP 200 and rendered its original scene in Chrome. [Live reference](live/hero.jpg)

## Visual review

The supplied 1920-wide screenshot includes browser and Windows chrome. Its page area is approximately 1920 × 912. The existing hero at that size already had the intended hierarchy. Shorter desktops and sideways phones needed a larger correction. The original 1024 × 600 and 568 × 320 samples both had about 41 px of overlap between the text group and the conservative vehicle bounds.

The comparison sheets show the baseline in the first two rows and the refined build in the last two. Each sheet links here to the full-resolution captures as well.

| Subject | Comparison | Original screenshots | Final screenshots |
|---|---|---|---|
| Desktop intro and full orbit | [Sheet](desktop-hero.jpg) | [Hero](before/desktop/hero.jpg) | [Hero](after/desktop/hero.jpg) |
| Mobile intro and full orbit | [Sheet](mobile-hero.jpg) | [Hero](before/mobile/hero.jpg) | [Hero](after/mobile/hero.jpg) |
| Seven desktop holds | [Sheet](desktop-boards.jpg) | [Directory](before/desktop/) | [Directory](after/desktop/) |
| Seven mobile holds | [Sheet](mobile-boards.jpg) | [Directory](before/mobile/) | [Directory](after/mobile/) |

The first visual pass exposed a two-line desktop subtitle and different projected car sizes during the poster fade. The final version gives the desktop subtitle its intrinsic width and selects stills captured from the existing stationary scene for wider, tablet and short-landscape lenses. Short landscape actions use the free space to either side. Each line of the reveal animates inside a fixed mask. The safe-zone measurements use the actual mesh boxes and the existing camera.

## Measured causes and changes

| Finding | Implementation and evidence |
|---|---|
| Explore could enable before the scene was presented. In the first baseline desktop cold run the enabled button was observed at 2.90 s and the scene at 3.58 s. The car also had a timer that could report success at 12 s. | Gate Explore on both vehicle preparation and actual renderer frames. Offer the reading link from the start. Failed or indefinitely stalled graphics open the conventional homepage. [Original run](before/desktop/load-cold-1.json) |
| The original camera derived the orbit angle from unbounded renderer elapsed time. Replay reset the journey position but retained the orbit start time. | Advance the existing orbit using the bounded journey delta, accelerate from rest when the reveal and scene are ready, reset the angle on replay, and discard the first delta after tab restoration. Entry blending uses the same clock as the route and camera. Wheel rotation now keeps signed displacement on fast direct drives, which previously dropped every step over three metres. |
| The renderer compiled individual meshes and then invoked a second full-scene compile. The café also introduced a new point light after shader preparation. The first desktop baseline recorded 900 ms for scene compilation and 745 ms for texture upload. Some loads prepared the same car twice before commit. | Compile representative mesh/material layouts in batches, restore the render target before yielding, avoid uniform reads on programs still linking, and upload textures in short batches. Mount the original café light at its final position during initial preparation. Cache the prepared car for the same source and renderer. [Network and user timing](before/desktop/load-cold-1.json) |
| The old hero allocated sacrificial WebGL contexts for capability checks before creating its real renderer. The conventional homepage also inherited car and HDR preloads. | Use the real renderer's capabilities to select quality, defer 3D preloads to cinematic entry, and split the conventional page and its product compositions out of critical hero code. |
| Every board instantiated 608 DOM cells and animated their individual opacity. Each in-world face could redraw on creation, on font resolution and again on image load. | Keep the same 32 × 19 pixel pattern, colour palette and reveal sequence on one briefly animated canvas. Prepare actual images for the selected composition ahead of arrival, retain visited cards, cache preview decode promises, and release out-of-range GPU faces. Unrelated late callbacks cannot advance the active board. [Baseline board data](before/desktop/boards.json) |
| Stationary hero and board frames continued rendering the directional shadow map while the vehicle and light position stayed fixed. Device tier selection used screen width and could switch during the product reveal. | Reuse stationary shadow maps between wind updates. Keep full shadow movement during travel. Select adaptive DPR and effects using GPU capacity and sustained frame intervals, with separate degradation/recovery thresholds and cooldowns. |
| Headless Windows WebKit accepted CSS perspective syntax and advanced through all seven states. In both the original revision and the timed build, its 1,000 px planner card projected to approximately 5 × 5 CSS px. A 40 px test surface at half the perspective distance stayed 40 px wide instead of projecting to 80 px. | Check actual CSS perspective support at entry. A renderer that flattens surfaces opens the existing standard homepage before requesting 3D assets. Its seven blue feature panels measured 350 CSS px wide on a 390 px viewport. The cinematic regression test now rejects collapsed boards even if their images have loaded. [Original planner](checks/webkit/baseline-planner.jpg) · [Final planner](checks/webkit-final/board-planner.jpg) · [Final WebKit checks](checks/webkit-final/checks.json) |

## Measurements and test coverage

[Before/after medians, ranges, phase timings, full-orbit clearance and Chrome trace summaries](MEASUREMENTS.md). Individual JSON files contain all cold and warm runs, frame samples, long tasks and resource waterfalls. The desktop and Android-profile runs used Chrome 158.0.8127.37 on an Intel Core i7-12650H and Intel UHD Direct3D 11 on Windows. The phone profile used touch emulation at 390 × 844 and DPR 2. It shares the laptop's GPU.

Each first traversal used the visible Explore button and wheel events. Reverse traversal used arrow keys after the ending. Direct jumps exercised the same navigation controller for all seven IDs, including stops without a header shortcut. The separate compatibility tests exercise the visible Plan, Split, Connect and logo controls. Lab readings include browser caching, startup and hardware scheduling variance. Field percentiles, physical Android/iPhone thermals and per-pass hardware GPU times were unavailable.

## Changed application files

| Files | Change |
|---|---|
| `src/app/globals.css`, `src/components/ui/IntroOverlay.tsx` | Fluid individual logo, title and supporting-copy sizes, header clearance, bounded line reveal, accessible CTA and reading link. |
| `src/components/HeroPreview.tsx`, `public/hero/preview-wide.webp`, `public/hero/preview-tablet.webp`, `public/hero/preview-short.webp` | Camera-matched loading handoff for additional viewport shapes. |
| `src/app/layout.tsx`, `src/components/Experience.tsx`, `src/components/StandardHome.tsx` | Conditional loading, graphics failure/recovery routing, and input handling. |
| `src/components/ui/Header.tsx` | Place the open mobile menu above the transformed hero logo. A real hit-target test reproduced the logo intercepting Plan before the fix. |
| `src/journey/config.ts`, `src/journey/viewport.ts`, `src/components/boards/boardContent.tsx` | Share the existing compact module dimensions without loading the product artwork code to calculate viewport geometry. |
| `src/journey/controller.ts`, `src/journey/diagnostics.ts`, `src/three/JourneyDriver.tsx`, `src/three/CameraRig.tsx`, `src/three/Car.tsx` | Bounded motion clock, intro and replay ownership, fitted vehicle reuse, signed wheel travel and opt-in performance marks. |
| `src/components/boards/BoardCard.tsx`, `src/components/boards/pixels.ts`, `src/three/FeatureBoards.tsx`, `src/three/boardFace.ts` | Preparation, decoded asset and card reuse, pixel reveal and resource lifetime. |
| `src/three/Scene.tsx`, `src/three/warm.ts`, `src/three/quality.ts`, `src/three/Atmosphere.tsx`, `src/three/CafeScenery.tsx` | Shader preparation, frame-based readiness, adaptive resolution and stable lighting. |
| `tools/perf/refinement.mjs`, `tools/perf/sheets.mjs`, `tools/perf/compare.mjs`, `docs/hero-performance/` | Reproducible local QA, raw captures, paired measurements and this report. |

## Build and rollback

The production build compiled successfully, passed Next.js TypeScript validation, generated all five static pages and served the app locally. Next.js 16.4.6, React 19.3.1, Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9 and GSAP 3.15.1 came from the existing lockfile. The project provides `build` and `typecheck` scripts. Its Google font integration needs network access for a cache miss at build time.

To inspect the exact baseline safely, open a separate checkout with `git worktree add --detach ../tripsil-hero-baseline 419ed0b`. The changed-file table scopes a selective rollback. Keep subsequent edits and the QA evidence when restoring individual files.

## Loading outcome and release decision

Across three cold Chrome processes per build, median desktop LCP fell from **2.27 s to 0.44 s**, and emulated mobile LCP fell from **1.36 s to 0.20 s**. Median vehicle preparation completed at 1.55 s on desktop and 1.58 s on mobile, improvements of 0.64 s and 0.48 s. The median texture-upload window fell from 624 to 341 ms on desktop and from 530 to 231 ms on mobile.

The separate **cold full-scene readiness target remains open**. The measured medians rose from 2.63 to 2.89 s on desktop and 2.49 to 2.70 s on mobile. The prior CTA could enable while WebGL was still preparing. The final CTA waits for actual frames. Warm full-scene medians improved from 3.07 to 2.94 s and 2.65 to 2.40 s respectively. Cold emulated-mobile main-thread blocking also increased in this experiment. See all ranges, including the higher-variance shared-process runs, in [MEASUREMENTS.md](MEASUREMENTS.md).

On one separate cold Lighthouse navigation per profile, Total Blocking Time fell from 2,491 to 996 ms on desktop and from 1,936 to 1,343 ms on emulated mobile. Lab CLS was zero in all four audits. These runs use the final build and the ordinary homepage entry. [Lighthouse measurements](MEASUREMENTS.md)

The build is ready for visual acceptance. Review the cold-start and frame-time misses on representative iPhone and Android hardware before approving a production rollout. Physical device, thermal and field Core Web Vitals results remain unverified. The final build also passed normal-entry checks on [desktop Chrome](checks/desktop-final/checks.json), [mobile Chrome emulation](checks/mobile-final/checks.json), [desktop Firefox](checks/firefox-final/checks.json) and [mobile WebKit fallback](checks/webkit-final/checks.json).

## Acceptance by correction

| Correction | Status | Final production evidence |
|---|---|---|
| Hero typography, position and vehicle clearance | Completed | Visually inspected the intro and one full orbit on each profile. Across 17 sizes, the minimum gap over 360 projected directions was 37.5 CSS px on desktop and 42.4 px on phone/tablet. All 17 had zero horizontal overflow. [Dimensions and orbit samples](MEASUREMENTS.md) |
| Stationary reveal, rotation, replay and resume | Completed | The masked reveal runs for 1.6 s. Both orbit captures covered more than 360°. Returning by logo, restarting the journey and freezing/resuming the tab passed. [Desktop frames](desktop-hero.jpg) · [Mobile frames](mobile-hero.jpg) · [Chrome checks](checks/chrome/checks.json) |
| First content, cold readiness and blocking | Partially completed | Fresh-process LCP, vehicle preparation and transfer improved. The cold full-scene and CTA medians increased. Cold mobile long-task excess increased from 689 to 1,241 ms. In a representative cold mobile run, an 830 ms main-thread task followed texture preparation and preceded the second scene frame. That interval includes first rendering and driver work. Its individual GPU passes were unavailable. [Original run](fresh/before/mobile/load-cold-2.json) · [Final run](fresh/after/mobile/load-cold-2.json) |
| Driving, camera timing and board transitions | Partially completed | Both profiles reached all seven stops forward, in reverse and by direct selection. Desktop first-stop drive p95 improved from 166.5 to 55.1 ms, and reveal p95 from 104.2 to 62.3 ms. That reveal still had 11 frames over 50 ms. Desktop Everyday reveal p99 rose from 76.5 to 103.8 ms. Mobile drive p95 was 13.9–14.2 ms at all seven first stops. [All activation timings](MEASUREMENTS.md) |
| Board graphics, text and mobile gradient | Completed | Every board displayed its decoded artwork. Across seven mobile holds, text-group Y matched the baseline, width of the projected board changed by at most 0.01 CSS px, and computed gradients and background filters matched. Desktop text positions and filters also matched, with at most 1.5 px difference in projected board width. [Desktop holds](desktop-boards.jpg) · [Mobile holds](mobile-boards.jpg) |
| Adaptive rendering and failure recovery | Completed in lab | Measured the integrated GPU with adaptive rendering. Verified conventional entry, missing WebGL, failed vehicle request, context restore and fallback after repeated loss. The throttled mobile run reached the scene at 6.97 s and enabled Explore at 7.00 s. Console errors from deliberately blocked graphics/resources appear in their respective failure tests. [Chrome results](checks/chrome/checks.json) |
| Navigation, ending and browser compatibility | Completed in lab | Desktop Chrome exercised wheel, keyboard, direct navigation and the ending. Chrome touch emulation exercised a swipe. Firefox 153.0 desktop rendered all seven cinematic holds. Windows WebKit 26.5 with an iPhone viewport showed all seven sections and both store links through the standard fallback. Physical Safari cinematic rendering is unverified. [Firefox results](checks/firefox/checks.json) · [WebKit results](checks/webkit-final/checks.json) |
| Repeated journeys and resource retention | Completed for three cycles | Three full seven-stop journeys and replays in one page retained one document, 1,444 listeners, 302 geometries, 55 textures and 58 programs at every checkpoint. JS heap grew from 23.85 to 25.23 MB while the QA recorder retained frame samples. Longer-session heap stability remains unverified. [Replay samples](checks/cycles/replays.json) |
| Production and source checks | Completed | The final `npm run build` exited 0. Next.js reported 719 ms compilation, 1,953 ms type checking and 754 ms static generation (5/5). A separate `npm run typecheck` and `git diff --check` also exited 0. The repository defines no standalone lint or test script. |
| Real Android/iOS, thermals and field Web Vitals | Not tested | Phone layout and interaction evidence comes from emulation on Windows. Physical phones and representative field LCP, INP and CLS samples were unavailable. |
