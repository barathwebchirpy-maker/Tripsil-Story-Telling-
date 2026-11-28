# Tripsil Mobile Vertical Balance — Final Report

Date: 2026-11-28  
Branch: `stage-8-responsive`  
Rollback checkpoint: `stash@{0}: checkpoint/pre-mobile-vertical-balance`

## Outcome

The phone-portrait feature text now sits noticeably lower inside the darker road/background band while
the active board remains at the exact approved size and camera position. The mobile lower gradient is
slightly stronger and reaches upward earlier. Tablet, landscape, and desktop presentation paths remain
unchanged.

## Confirmed cause and implementation

The previous phone composition placed the semantic `.feature-copy` wrapper directly at the shared
board/copy boundary. That correctly prevented overlap, but it did not use any of the available space
below the board, leaving the text high and 340–370px of space beneath it on a 390×844 viewport.

The final phone-only (`portrait && width < 640`) layout keeps the shared boundary but distributes genuine
remaining space around the existing wrapper:

- 30% of available free space is placed above the wrapper.
- 70% remains below it.
- The upper share is capped at 92px on tall phones.
- On short screens and for longer copy, the upper share automatically contracts before any text can clip.
- The eyebrow, headline, and paragraph remain one semantic/animated group.
- No fixed screenshot coordinate, child-specific transform, layout measurement loop, or new dependency
  was introduced.

The existing deep-navy gradient (`rgb(6 18 38)`) was refined only for phone portrait:

- Lower opacity: `0.50 → 0.56`.
- Mid-strength stop: `copyTop + 52px → copyTop + 36px`.
- Lower-strength stop: `copyTop + 210px → copyTop + 174px`.
- The transparent/upper stops remain unchanged, so the board stays bright and unobscured.
- Tablets retain `0.50`, `+52px`, and `+210px`; desktop directional gradients are untouched.

## Measured before and after — Board 07, 390×844

| Measurement | Before | Final | Change |
|---|---:|---:|---:|
| Board top | 91.35px | 91.35px | 0px |
| Board width | 365.52px | 365.51px | rounding only |
| Board height | 217.59px | 217.59px | 0px |
| Text-group top | 325.45px | 417.45px | **+92px** |
| Board-to-text gap | 16.51px | 108.51px | +92px |
| Space below text | 339.69px | 247.69px | **−92px** |
| Lower shade opacity | 0.50 | 0.56 | +0.06 |

All seven boards fit at the final position. On the 320×568 stress viewport, the layout automatically
reduced the added spacing: Photo Sharing used a 35.25px total board/text gap and retained 73.7px below
the copy; the other boards retained about 90px below. At 430×932, the upper share remained capped and
left 289–349px of lower breathing space depending on text length.

## Visual evidence

Matching 390×844 Board 07:

- [Before](captures/mobile-vertical-balance/baseline-measured-390x844/390x844-board-07-everyday.jpg)
- [Final](captures/mobile-vertical-balance/final-390x844/390x844-board-07-everyday.jpg)

All seven final 390×844 boards:

- [Board 01 — Meet Tripsil](captures/mobile-vertical-balance/final-390x844/390x844-board-01-meet.jpg)
- [Board 02 — Trip Planner](captures/mobile-vertical-balance/final-390x844/390x844-board-02-planner.jpg)
- [Board 03 — Trip Organization](captures/mobile-vertical-balance/final-390x844/390x844-board-03-organize.jpg)
- [Board 04 — Split Expenses](captures/mobile-vertical-balance/final-390x844/390x844-board-04-split.jpg)
- [Board 05 — Photo Sharing](captures/mobile-vertical-balance/final-390x844/390x844-board-05-photos.jpg)
- [Board 06 — Direct & Group Chat](captures/mobile-vertical-balance/final-390x844/390x844-board-06-chat.jpg)
- [Board 07 — Everyday Expenses](captures/mobile-vertical-balance/final-390x844/390x844-board-07-everyday.jpg)

Desktop comparison:

- [Approved desktop baseline](captures/mobile-cinematic/final-production/desktop-board-02-planner.jpg)
- [Final desktop regression capture](captures/mobile-vertical-balance/production-final-gradient/desktop-board-02-planner.jpg)

Complete screenshots and JSON measurements are under
[`captures/mobile-vertical-balance`](captures/mobile-vertical-balance/).

## Validation

- Production interaction/visual audit: **118/118 passed**.
- Real CDP touch audit: **6/6 passed**.
- Responsive matrix: **14 profiles, 0 layout issues**.
- All seven final phone boards were rendered, measured, and visually inspected.
- Board 07 approved copy remained exact.
- Board DOM filter remained `none`; environment filter remained
  `blur(1.6px) brightness(0.78) saturate(0.92)`.
- Direct Plan/Split/Connect navigation, rapid navigation, forward/reverse progression, logo return,
  Download ending, replay, hamburger-menu ownership, and reduced-motion navigation passed.
- `npm run typecheck`: passed.
- `npm run build`: passed (Next.js 16.4.6 production build).
- Runtime errors: 0. The audit recorded the existing Three.js `THREE.Clock` deprecation warning on page
  reloads; this dependency warning predates and is unrelated to the layout correction.

Responsive profiles:

`320×568`, `360×640`, `375×667`, `390×844`, `393×852`, `414×896`, `430×932`,
`768×1024`, `820×1180`, `844×390`, `932×430`, `1024×768`, `1440×900`, `1920×1080`.

Checks covered hero, feature boards, ending, clipping, overlap, horizontal overflow, compact-product
module containment, landscape, tablet breakpoints, and desktop composition.

## Files changed for this correction

- `src/components/ui/FeatureStop.tsx`
- `src/app/globals.css`
- `tools/audit-approved-refinement.mjs` (updated approved mobile gap assertion)
- `tools/audit-mobile-balance.mjs` (new focused screenshot/geometry audit)
- This report and the evidence under `captures/mobile-vertical-balance/`

No camera, board, product UI, car, environment, motion-graphics, hero, content, or desktop-layout source
was changed in this correction.

## Limitations

- The named `image(20261128-103829).png` was not present at the supplied Downloads path or attachment
  cache. The specification's documented proportions and the current application rendered at 390×844
  were used for the matching baseline and comparison.
- Testing used Chrome/Chromium emulation on Windows. No physical Android/iPhone device or Safari/WebKit
  runtime was available, so no real-device or Safari claim is made.
- Mobile browser-toolbar changes were approximated with multiple viewport heights rather than a physical
  address-bar expansion/collapse cycle.
- No remote push or deployment was performed.
