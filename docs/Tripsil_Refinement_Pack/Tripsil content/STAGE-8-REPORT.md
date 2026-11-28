# Stage 8 — Mobile responsiveness and performance

Date: 2026-11-28. Branch `stage-8-responsive`; local checkpoint commit `4969c80`, tag `checkpoint/pre-stage-8`. Nothing pushed or deployed. Stage 8 changes are uncommitted on that branch.

**Test environment (read this first):** all results below are **lab measurements in headless Chrome (and Microsoft Edge) on this Windows PC with a software / emulated GPU**, using device emulation. **No physical phones or tablets were tested. Safari/WebKit and Firefox are not installed here and were not tested.** INP was **not measured** (it needs real-user field data); TBT is reported separately and is not an INP figure.

## 1. Audit of earlier-stage dependencies (unchanged by Stage 8)
- Boards 02–07 still have no unique motion storyboards. Stage 8 adds a short module-rise animation on compact (mobile/tablet) boards only.
- Drives between boards still exceed the car's own limits on desktop (≈2g; about 240 km/h on the Board 04 → 05 stretch). The Stage 6 ending drive is gentle.
- After Explore the Trip, the car's slow cruise reaches Board 01 by itself within a few seconds. This is existing behaviour; under the strict reading of "one gesture = one board" it may need a decision.
- Official App Store / Google Play badge artwork is still missing (styled buttons are used). No analytics provider is configured.

## 2. What changed

**Responsive journey.** One shared viewport mode (`journey/viewport.ts`) drives the camera, board content and copy.
- **Portrait phones and tablets:** the board is pinned just below the header at 94% of the width. The copy (eyebrow, headline, body, Continue) is stacked and centred in the space beneath it; nothing overlaps.
- **Compact boards** (portrait, under 1100 px wide, or under 520 px tall):
  - Each board shows one or two complete product modules built from the same recreated Tripsil UI.
  - They are scaled so app text renders near its true size on screen. The desktop 1000×600 composition would put text at 4–7 px.
  - Phones show one module and tablets two. Modules are checked automatically for overflow, so nothing is cropped.
  - The pixel reveal and stop behaviour are unchanged; the modules rise in after the reveal.
- **Laptops (1024–1366 px):** the copy column now ends at 43% of the width, so it no longer runs into the board (it overlapped at 1024, 1280 and 1366 px before). Desktop compositions are unchanged.
- **Short landscape (phones turned sideways):** compact type, a slightly wider hero orbit with the car lower in frame, and the board centred below the header.
- **Hero chat messages:** on portrait and small screens they are placed only in measured free bands. The camera projects the car's on-screen box; the bands are between the subline and the car, and between the car and the CTA. They never overlap the logo, headline, car or CTA, and hide on screens with no free space (for example 320×568). The hero headline is sized for 320–430 px widths.
- **Ending:** short-height variants, so everything fits at 320×568 and 844×390.

**Input and navigation.**
- **Minimum gesture distance:** gestures between boards need 48 px of travel (`START_INTENT_PX`). Trackpad nudges, resting fingers and accidental small drags no longer start a drive; a wheel notch, arrow key or deliberate swipe still does. A backward gesture out of the ending needs a deliberate 110 px.
- **Mobile menu:**
  - It animates open and closed (instant with reduced motion).
  - Focus moves into the panel, and back to the toggle on close.
  - Escape and a tap outside both close it. Escape no longer also closes an open board.
  - While open it owns input: wheel, swipes and keys don't drive the journey. Page scroll is not locked.
  - Home stays active.
- **Leftover copy fix:** a board's text no longer lingers when the header Download or Replay jumps away from an open board.

**Loading.**
- **HDR environment:** the 2.0 MB file was stored uncompressed. A lossless run-length re-encode for desktop is 1.5 MB, with the decoded pixels verified identical. A half-resolution derivative for phones is 0.38 MB, with the same mean luminance (0.2355 vs 0.2353). The originals are kept. The preloads now pick the right file per device.
- **Font:** the italic file is dropped (only the never-rendered text-logo fallback used it), and so is weight 300 (unused). Font transfer fell from 56 KB to 27 KB.
- **Hero link:** the "view the standard homepage" link appears with the subline and no longer waits for the 3D car. It is useful sooner on slow devices, and the late paint behind the old mobile LCP is gone.

**Rendering robustness.** `three/RenderGuard.tsx`:
- WebGL context loss is handled so the browser can restore the context, and the visitor sees a notice with a link to the standard page.
- If the lowest quality tier still runs below about 17 fps for 8 s, the standard page is offered once; there is no automatic switch.
- Hidden tabs pause automatically (requestAnimationFrame stops).
- Existing behaviour kept: three quality tiers (high / medium / low, with adaptive resolution before a tier drop), progressive board mounting, and shader warm-up.

**Native-scrolling fallback (standard page).** It now presents the **seven approved feature boards** with their exact copy and the same product modules. They scale down whole on narrow screens and never crop. They are followed by How it works, Who it's for, FAQ and Download. The older H-series chapter skeletons were removed (`Pillars.tsx`, `TripPlanner.tsx`; they are in the checkpoint commit).

## 3. Measurements

### Before/after
Both builds were served side by side and measured alternately. Each cell shows the two runs.

| Metric (lab) | Desktop baseline | Desktop Stage 8 | Mobile baseline | Mobile Stage 8 |
|---|---|---|---|---|
| FCP | 0.33–0.48 s | 0.36–0.37 s | 0.89–0.99 s | 0.96–1.04 s |
| LCP | 0.38–1.29 s | 1.29–2.35 s | **12.4–16.7 s** | **6.0–7.3 s** |
| CLS | 0 | 0 | 0 | 0 |
| TBT (FCP → hero ready) | 1.54–3.08 s | 1.11–1.39 s | 7.9–10.2 s | 7.6–8.7 s |
| Longest task | 0.41–1.81 s | 0.30–0.37 s | 2.07–2.22 s | 1.91–2.00 s |
| Hero interactive (3D ready) | 3.8–5.6 s | 3.3–3.7 s | 15.0–16.9 s | 14.0–15.3 s |
| Total transfer | 9.37 MB | 8.79 MB | 7.20 MB | **5.42 MB** |

- **Mobile profile:** 390×844 at 3× density, CPU slowed 4×, network 9 Mbit/s with 150 ms latency.
- **Machine load:** these runs were taken while the PC was more heavily loaded than the earlier single runs. For example, an earlier mobile Stage 8 run measured LCP 2.97 s, TBT 4.0 s and hero ready 9.3 s. Absolute times vary; the side-by-side comparison is the fair one.
- **Desktop LCP:** the LCP element changes between runs (hero subline or the standard-page link), so desktop LCP within 2.5 s is met by both builds. Mobile LCP (6–7 s on a CPU slowed 4×) is still **above the 2.5 s target**. See §6.

### Transfer by type, after (mobile)
- 3D model: 1.59 MB (lite car, unchanged)
- HDR: 0.38 MB (was 2.05 MB)
- Images and textures: 2.73 MB
- JavaScript: 0.67 MB
- Font: 27 KB
- CSS: 10 KB

On desktop, the largest remaining items are the car (2.59 MB), the asphalt colour texture (1.34 MB) and the HDR (1.50 MB).

### Edge (Chromium)
The complete page loads and drives in Edge, with no exceptions. Desktop TBT was 0.71 s and hero ready 2.6 s in that run.

### Frame rate (headless, simulated GPU — not representative of real hardware)
- Desktop: about 31–37 fps idle, drive p95 55–76 ms.
- Throttled mobile: about 25–54 fps idle depending on load, 20–41 fps while driving.
- Real-GPU frame rates were not measured.

### Memory and listeners (forced GC, mobile profile, three replays across rotations)
- Listeners: window 22, document 145, flat.
- DOM nodes: 991–992.
- Heap: 21.2 → 21.6 → 21.8 MB.
- No growth from replays.

## 4. Responsive and interaction validation

**Responsive audit:** 15 viewports — 320×568, 360×780, 375×667, 390×844, 414×896, 430×932, 768×1024, 820×1180, 1024×768, 1280×800, 1366×768, 1440×900, 1920×1080, plus landscape 844×390 and 932×430.

At each viewport the audit checks the hero, Board 01, Board 04 and the ending for horizontal overflow, clipped text or controls, chat notes overlapping the hero, copy overlapping the board, and product modules overflowing their cards.

- **Baseline:** 47 issues across 10 viewports.
- **After:** 0 issues on all 15 viewports. 844×390 was re-run after a final footer fix.

**All seven boards** were captured and checked at 390×844, 820×1180 and 1440×900. No overlap, clipping or module overflow after the final trims.

**Touch interaction suite** (390×844, touch emulation) — all passed:
- the menu: opens, focus moves in, Home is active, Escape closes it and refocuses the toggle, a tap outside closes it, and Escape with a board open closes only the menu;
- an 8 px drag and 3 px trackpad nudges don't start a drive, and wheel over the open menu doesn't drive;
- swipes forward and in reverse;
- rotation at a board and at the ending stays clean;
- Replay three times, in both orientations;
- no runtime errors.

**Bug found by the final run and fixed:** after the phone copy was centred, a tap outside the open menu (to close it) could also press "Continue the journey" underneath and advance a board. The closing tap is now consumed, and the suite checks this explicitly. The final suite passes 21 of 21.

**Earlier suites re-run:**
- Stage 6 desktop regression: 38 of 38 passed. It covers all seven boards, the ending, download links and tracking, reverse, and five replays. This ran on the build before the last two phone-only fixes (copy centring and the menu tap), which don't touch desktop code paths.
- Reduced-motion run (1440×900, reduced motion emulated, on the build just before the menu-tap fix): every check passed. It covers boards stepping instantly, the ending, store links and tracking, reverse, header Download, three replays, no listener growth and no runtime errors.

**Standard page** at 390, 820 and 1440 px: no overflow; all seven feature sections with exact headlines; store links verified; every image has an `alt` attribute.

## 5. Requirement status
- **Completed:**
  - responsive layouts at all requested widths, landscape and rotation;
  - mobile hero framing and chat placement;
  - compact, readable boards on phones and tablets;
  - laptop overlap fix;
  - touch, swipe and gesture-threshold handling;
  - menu accessibility and input ownership;
  - ending and download on small screens;
  - replay across rotations with no leaks;
  - HDR and font optimisation;
  - context-loss and poor-performance fallbacks;
  - a native-scrolling page with all seven features;
  - production build and typecheck.
- **Partially completed:**
  - **Mobile LCP:** much improved (12.4–16.7 s → 6.0–7.3 s under heavy throttling) but above the 2.5 s target.
  - **TBT / main-thread work:** reduced but still high on throttled mobile; scene build and shader compilation dominate.
  - **Browser coverage:** Chrome and Edge only.
  - **Reduced motion:** the journey uses cuts and static states, and the standard page is linked from the hero. Reduced-motion visitors are not routed to the native page automatically.
- **Pending / not done:**
  - physical device testing (iOS Safari viewport, memory limits, real touch);
  - Safari/WebKit and Firefox;
  - field Core Web Vitals (INP unverified);
  - KTX2/Basis texture compression and mesh simplification (both need the existing asset pipeline extended and visual approval);
  - the earlier-stage items listed in §1.

## 6. Remaining limitations and recommendations
1. **Mobile LCP:** the hero text is deliberately hidden until its scripted masked reveal, so on a slow CPU the first large paint waits for JavaScript. Options:
   - render the subline visible in the server HTML (it would no longer slide in);
   - or accept the delay as part of the approved hero.
2. **Main-thread work on phones:** the next gains are
   - compressing the road and terrain textures to KTX2/Basis (GPU-ready, smaller downloads);
   - deferring non-hero scenery until after the first frame;
   - spreading shader warm-up across idle frames.
3. **Test on real iPhone and Android devices:** watch for iOS Safari's dynamic toolbar (the layout uses `dvh` / visualViewport resize), the WebGL memory limit with the 2.6 MB desktop car, and real touch momentum.
4. **Laptop board readability:** at 1280–1366 px the desktop compositions render small app text (about 7 px). Consider using the compact modules up to 1440 px if the client prefers readability over the full composition.

## Changed files
- **Modified:**
  - `src/journey/controller.ts`
  - `src/three/CameraRig.tsx`
  - `src/three/Scene.tsx`
  - `src/components/Experience.tsx`
  - `src/components/StandardHome.tsx`
  - `src/components/boards/BoardCard.tsx`
  - `src/components/boards/boardContent.tsx`
  - `src/components/ui/ChatNotifications.tsx`
  - `src/components/ui/FeatureStop.tsx`
  - `src/components/ui/Header.tsx`
  - `src/components/ui/IntroOverlay.tsx`
  - `src/components/ui/JourneyEnding.tsx`
  - `src/app/layout.tsx`
  - `src/app/globals.css`
  - `src/assets.ts`
  - `src/app/dev/boards/BoardsGallery.tsx`
  - `CLAUDE.md`
- **New:**
  - `src/journey/viewport.ts`
  - `src/journey/heroLayout.ts`
  - `src/journey/renderEvents.ts`
  - `src/three/RenderGuard.tsx`
  - `src/components/ui/RenderNotice.tsx`
  - `src/components/home/FeatureSections.tsx`
  - `tools/optimize-hdri.mjs`
  - `tools/perf/measure.mjs`
  - `tools/perf/responsive-audit.mjs`
  - `public/assets/env/hdri/*-rle.hdr`, `*-512-rle.hdr`
- **Removed:** `src/components/home/chapters/Pillars.tsx`, `TripPlanner.tsx`.

**Build:** `tsc --noEmit` passes and `next build` passes. Lint is not configured in the repo.

## Evidence (`captures/stage8/`)
- `baseline/`: perf JSON and the 15-viewport responsive screenshots from before the changes.
- `ab/`: side-by-side perf runs.
- `after/`:
  - perf JSON, including the Edge run;
  - `responsive/` (screenshots and the 15-viewport audit log);
  - `boards/` (all seven boards at 390, 820 and 1440 px, plus the standard page);
  - interaction screenshots and `interact.json`.
