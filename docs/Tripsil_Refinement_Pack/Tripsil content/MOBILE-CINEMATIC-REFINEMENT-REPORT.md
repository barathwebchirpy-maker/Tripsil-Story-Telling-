# Tripsil Mobile Cinematic Refinement — Final Report

Date: 2026-11-28  
Branch: `stage-8-responsive`  
Rollback checkpoint: `stash@{0}: checkpoint/pre-mobile-cinematic-refinement`

## Outcome

The active mobile feature stop is now an intentionally composed portrait scene: the physical roadside
board clears the header, the copy follows directly beneath it, the WebGL environment softens and darkens
while the board/UI/header remain sharp, and the lower treatment is a continuous position-aware navy
falloff rather than a separate grey panel. Desktop camera framing, directional gradients, typography,
board scale, and content remain on their approved paths.

## Root causes confirmed

1. Portrait board geometry used a fixed 78px top offset, leaving only about 14px below the 64px header.
2. The copy container started below the board but used `safe_center`, vertically centring its content in
   the remaining viewport and creating a large false gap.
3. Mobile devices explicitly disabled compositor blur in `FocusBlur`; only dimming was applied.
4. The portrait shade was a lower-only viewport percentage gradient, unrelated to the actual board/copy
   position, which made the lower scene read as a separate surface.
5. The reduced mobile product composition was intentional: the compact renderer selects complete,
   readable primary modules rather than cropping the 1000×600 desktop board. All seven primary features
   were present; no unsupported UI needed to be invented.
6. The naturally low-detail region below the roadside sign is the physical ground plane, not a DOM panel.
   A no-shade diagnostic confirmed this. The final restrained falloff integrates it without replacing the
   environment or changing scene assets.

## Corrections completed

- Added shared height-aware portrait board top, gap, centre, and copy geometry.
- Preserved 94% mobile board-width coverage while increasing safe header clearance.
- Changed portrait copy alignment from centred-in-remaining-space to board-following `justify-start`.
- Tuned portrait type to 12.5–14px eyebrows, 26–38px headlines, and 14.5–17px supporting copy.
- Added a lightweight 1.6px background-only mobile blur, 22% dimming, and subtle desaturation.
- Kept the DOM product board, feature copy, header, and controls outside the filtered WebGL canvas.
- Replaced the viewport-percentage portrait shade with a gradient keyed to the computed copy position.
- Limited the final lower shade to 0.50 so real trees, posts, ground, and roadside context remain visible.
- Kept the desktop filter exactly `blur(2.4px) brightness(0.9)` and left desktop gradients unchanged.
- Expanded production QA to capture and inspect all seven mobile boards and validate selective focus,
  header clearance, board/copy spacing, overflow, approved copy, navigation, ending, and replay.
- Added a real CDP touch audit for forward/reverse one-board gestures and mobile-menu input ownership.

## Visual evidence

Baseline:

- [`before-mobile-390-board-02-planner.jpg`](captures/mobile-cinematic/baseline/before-mobile-390-board-02-planner.jpg)
- [`before-mobile-390-board-07-everyday.jpg`](captures/mobile-cinematic/baseline/before-mobile-390-board-07-everyday.jpg)
- [`before-mobile-390-hero.jpg`](captures/mobile-cinematic/baseline/before-mobile-390-hero.jpg)

Final 390×844:

- [`mobile-390-hero.jpg`](captures/mobile-cinematic/final-production/mobile-390-hero.jpg)
- [`mobile-390-board-01-meet.jpg`](captures/mobile-cinematic/final-production/mobile-390-board-01-meet.jpg)
- [`mobile-390-board-02-planner.jpg`](captures/mobile-cinematic/final-production/mobile-390-board-02-planner.jpg)
- [`mobile-390-board-03-organize.jpg`](captures/mobile-cinematic/final-production/mobile-390-board-03-organize.jpg)
- [`mobile-390-board-04-split.jpg`](captures/mobile-cinematic/final-production/mobile-390-board-04-split.jpg)
- [`mobile-390-board-05-photos.jpg`](captures/mobile-cinematic/final-production/mobile-390-board-05-photos.jpg)
- [`mobile-390-board-06-chat.jpg`](captures/mobile-cinematic/final-production/mobile-390-board-06-chat.jpg)
- [`mobile-390-board-07-everyday.jpg`](captures/mobile-cinematic/final-production/mobile-390-board-07-everyday.jpg)
- [`mobile-390-navigation-menu.jpg`](captures/mobile-cinematic/final-production/mobile-390-navigation-menu.jpg)
- [`390x844-4-ending.jpg`](captures/mobile-cinematic/responsive-final/390x844-4-ending.jpg)

The complete production evidence, desktop comparisons, responsive captures, JSON results, and controlled
shade diagnostic are under [`captures/mobile-cinematic`](captures/mobile-cinematic/).

## Functional and visual validation

- Production interaction/visual audit: **118/118 checks passed**.
- Seven mobile boards captured and checked independently; seven desktop boards also captured.
- At 390×844 every mobile board had 27px header clearance and 16–17px board-to-copy spacing.
- Product board filter remained `none`; scene filter reached
  `blur(1.6px) brightness(0.78) saturate(0.92)`.
- Exact Board 07 eyebrow, headline, supporting copy, and compact expense UI passed.
- Direct Plan/Split/Connect navigation, rapid destination changes, logo reset, Download ending,
  natural seven-board progression, and replay passed.
- Reduced-motion direct navigation passed.
- Browser console errors/warnings in the production audit: **0**.
- Touch audit: **6/6 passed** (forward, exact-one-board continuation, reverse, menu-contained swipe,
  outside dismissal without journey movement).

Responsive matrix — **14 profiles, 0 issues**:

`320×568`, `360×780`, `375×667`, `390×844`, `393×852`, `414×896`, `430×932`,
`768×1024`, `820×1180`, `844×390`, `932×430`, `1024×768`, `1440×900`, `1920×1080`.

Checks covered hero, feature boards, ending, clipping, overlap, horizontal overflow, compact-module overflow,
and orientation-specific composition.

## Performance measurements

Chrome mobile emulation profile: 390×844, DPR 3, 4× CPU slowdown, 150ms network latency,
9Mbps down / 1.5Mbps up. These are single-run headless WebGL lab samples, not physical-device data.

| Metric | Recorded baseline | Final | Final, blur disabled |
|---|---:|---:|---:|
| FCP | 3,588ms | 692ms | 684ms |
| LCP | 11,840ms | 3,040ms | 3,016ms |
| Load TBT | 47,821ms | 4,090ms | 4,056ms |
| Idle hero FPS | 8.9 | 51.2 | 51.0 |
| Explore/drive FPS | 7.1 | 40.0 | 41.4 |
| Explore/drive p95 frame | 305.3ms | 34.8ms | 34.7ms |
| JS heap | 40.5MB | 36.6MB | 36.5MB |
| Transfer | 5,414KB | 5,414KB | 5,414KB |

The first baseline sample was visibly host-contended, so the large before/after timing delta must not be
attributed solely to these layout changes. The same-build A/B is the reliable blur-cost indicator: the
mobile blur reduced drive throughput by about 3.4%, while p95 frame time was effectively unchanged and
no exceptions occurred.

## Build and desktop regression

- `npm run typecheck`: passed.
- `npm run build`: passed (Next.js 16.4.6 production build).
- Desktop production checks and captures: passed at 1024, 1440, and 1920 widths.
- Desktop board positions, side typography, directional shades, navigation, journey input, ending, and
  replay passed. The desktop focus filter remains unchanged.
- No remote push or deployment was performed.

## Files changed for this refinement

- `src/journey/viewport.ts`
- `src/three/CameraRig.tsx`
- `src/three/FocusBlur.tsx`
- `src/components/ui/FeatureStop.tsx`
- `src/app/globals.css`
- `tools/audit-approved-refinement.mjs`
- `tools/audit-mobile-touch.mjs`
- `tools/capture-mobile-shade-variants.mjs`
- This report and the evidence under `captures/mobile-cinematic/`

The worktree already contained the earlier approved Tripsil refinement. Those pre-existing changes were
preserved and are recoverable from the checkpoint.

## Limitations

- Testing used Chrome/Chromium emulation on Windows. No physical Android/iPhone device or Safari/WebKit
  runtime was available, so no claim is made for real-device or Safari verification.
- Dynamic browser-toolbar collapse was approximated through multiple viewport heights, not a physical
  mobile browser chrome cycle.
- No screen recording was produced; deterministic screenshots and JSON audit reports are supplied.
- The lower breathing space retains the real scene's naturally low-detail ground plane. The final overlay
  removes the separate-panel boundary while deliberately avoiding scene-asset replacement or a second
  render pass.
