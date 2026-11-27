# Stage 6 — Ending, download CTA and cinematic replay

Date: 2026-11-27. Production build (`next build` + `next start`). Headless Chrome on this PC with a simulated GPU (emulation, not physical devices). Nothing committed, pushed or deployed.

## What was built
- **Closing sequence.** One gesture at Board 07 closes the board: copy and blur retract (existing exit). The car pulls away from a standing start and rolls 48 m to rest on the existing golden-hour stretch over 6.4 s. The motion is an eased curve peaking at about 11 m/s (40 km/h); the measured acceleration is about 6 m/s², within the car's own limits. Meanwhile the camera pulls back from the rear chase to a high, wide three-quarter shot with a very slow drift (`endingBlend`). About 2.6 s in, once Board 07 has left the frame, the closing message, Download Tripsil, Replay the Journey and the store buttons rise in. Copy is fully visible about 3.7 s after the gesture. There is no forced wait: the CTAs are usable as soon as they appear.
- **Final content (exact).**
  - Eyebrow: BEYOND THE TRIP.
  - Headline: "Better plans. Shared moments. Together."
  - Supporting: "Everything you need for your next trip and every day after."
  - Primary: Download Tripsil. Secondary: Replay the Journey.
  - Footer: standard homepage, Privacy, Terms, Asset credits (the CC-BY attribution page).
- **Download.**
  - On iOS and Android, Download Tripsil opens that platform's store listing. Elsewhere it moves focus to the two store buttons and gives them a short highlight.
  - Store URLs come from `home/content.ts` (verified in the H01 audit). Re-checked today: both return HTTP 200, to "Tripsil: Group Travel Planner" on the App Store and "Tripsil: Group Trip Planner" on Google Play. Both open in a new tab with `noopener`.
- **Header "Download Tripsil App".** It previously sent visitors to the standard page; it now opens the journey's own download composition. From anywhere, hero included, it uses a 0.55 s dissolve to navy, a cut to the ending, and focus on Download Tripsil. If the ending is already showing, it just focuses the button.
- **Replay the Journey.**
  - A dissolve to navy covers the reset. `journey.replay()` cancels the controller's tweens and drives, clears gates, gestures and presentations, resets progress, speed, intro, focus and ending blends, and snaps the camera to the hero orbit. The car's wheel state resets for the new `epoch`.
  - The overlay layers are keyed on `epoch`: Header with its FLIP logo, IntroOverlay, ChatNotifications, FeatureStop and JourneyEnding. They remount and replay the original hero (centred logo, headline rise, subline, Explore the Trip, friends' messages).
  - The WebGL canvas and all cached 3D assets are never remounted or reloaded. There is no page reload.
- **Navigation.** The header stays live and hit-testable throughout, with Home active. Reverse scroll or a backward swipe from the ending returns to Board 07. Forward input is absorbed at the end of the page; there is no trap, because the header, CTAs and footer links all work. The corner pause button hides during the ending.
- **Tracking.** `lib/analytics.ts` records `store_badge_click` (store, placement, href), `download_cta_click` (platform) and `replay_click`. They are pushed to `window.dataLayer` and a `tripsil:analytics` DOM event. **No analytics provider is configured in the project**, so nothing is sent anywhere yet; GTM/GA4 will pick up `dataLayer` once added.
- **Reduced motion.** The ending is a cut, the copy appears without motion, and Replay is instant with a static hero.

## Validation (`captures/stage6/result-*.json`)

| Test | Desktop 1600×900 | Mobile 390×844 (touch) | Tablet 820×1180 (touch) | Reduced motion 1440×900 |
|---|---|---|---|---|
| Board 07 → ending after one gesture | Pass | Pass | Pass | Pass (cut) |
| All seven boards in order by one gesture each, then ending | Pass | (Boards 01 and 07 tested) | (Boards 01 and 07 tested) | (stepped) |
| Ending drive smooth; wheels synced | Pass: 6.0 / 6.1 m/s² peak, wheel ratio 1.007 | Pass: 6.2 / 6.3 | Pass | n/a (cut) |
| Exact final copy | Pass | Pass | Pass | Pass |
| Store links verified, new tab, targets ≥ 44 px (56 px) | Pass | Pass | Pass | Pass |
| Store-button clicks tracked | Pass | Pass | Pass | Pass |
| Download Tripsil (desktop) → store buttons focused | Pass | n/a (opens platform store) | n/a | Pass |
| Reverse from ending → Board 07; forward → ending again | Pass | Pass (swipe) | Pass (swipe) | Pass |
| Header usable during ending, Home active | Pass | Pass (menu) | Pass (menu) | Pass |
| Replay ×3 consecutive journeys, hero fully restored | Pass | Pass | Pass | Pass |
| Header Download from hero and from mid-journey | Pass | — | — | Pass |
| No horizontal overflow, nothing clipped | Pass | Pass | Pass | Pass |
| Listener counts across replays | Flat: window 19, document 145 | Flat | Flat | Flat |
| Memory after forced GC (mobile run) | — | Nodes 1,173 every cycle; heap 21.4 → 21.8 MB | — | — |
| Runtime errors | None | None | None | None |

The only console warning comes from the 3D library itself (`THREE.Clock` is deprecated).

Bugs found by these tests and fixed:
1. A backward swipe could not leave the ending on touch screens.
2. Focus failed after the header Download while the layer was still inert.
3. A first-paint stall when the ending copy appeared.
4. Board 01 settle code ran for every board with reduced motion, producing GSAP "target not found" warnings.
5. Mobile framing: the car sat behind the store badges, and the badges wrapped.

Earlier failures in the log were test-harness timing, not product faults:
- the reduced-motion 1.1 s arrival settle;
- software rendering at 2× density on tablet.

## Requirement status
- **Completed:**
  - ending sequence, final content, Download Tripsil behaviour and store links (verified);
  - click tracking hooks;
  - Replay (state, hero, logo, CTA and messages, three or more consecutive journeys, no reload, no listener growth);
  - header Download to the ending; navigation and Home state; no scroll trap;
  - mobile, tablet and desktop layout; reduced motion; production build.
- **Partially completed:**
  - **Official store badges:** the buttons use the existing styled App Store / Google Play buttons. The official Apple and Google badge artwork has not been supplied (SCREEN-REQUEST BR-03) and was not downloaded without approval.
  - **Analytics:** events are emitted, but there is no provider in the project to receive them.
- **Pending / not tested:** physical iOS and Android devices (only emulation was run); real-GPU performance; screen-reader walkthrough (only semantics were checked: section label, live-region text, focus moves).

## Unresolved Stage 4 / 5 dependencies (unchanged by Stage 6)
- Boards 02–07 still have no unique motion graphics (only Board 01 does).
- Drives between boards still exceed the car's limits (about 2g between neighbours, up to 240 km/h on the Board 04 → 05 stretch). The Stage 6 ending drive itself is gentle (≤ 0.6g).
- Gestures in the first 1.1 s after arriving at a board are ignored.

## Changed files
- `src/journey/config.ts`: `FINALE_DISTANCE_M`, `FINALE_DRIVE_S`.
- `src/journey/controller.ts`: `finale` / `epoch` snapshot fields, `endingBlend`, `beginFinale`, `leaveFinale`, `jumpToFinale`, `replay`, finale input handling, hold during the finale.
- `src/three/CameraRig.tsx`: closing pull-back framing.
- `src/three/Car.tsx`: wheel state reset per epoch.
- `src/components/Experience.tsx`: epoch-keyed overlays, ending and veil, header Download, analytics init, live-region text.
- `src/components/ui/JourneyEnding.tsx` (new), `src/components/ui/JourneyVeil.tsx` (new), `src/lib/analytics.ts` (new).
- `src/components/ui/JourneyPause.tsx`: hidden during the ending.
- `src/components/ui/IntroOverlay.tsx`: `data-hero-cta` hook.
- `src/components/home/ui.tsx`: StoreButtons tracking attributes, `compact` variant.
- `src/components/boards/BoardCard.tsx`: reduced-motion settle guard.
- `CLAUDE.md`.

## Captures (`captures/stage6/`)
- Endings: `ending-desktop-1600x900.jpg`, `ending-mobile-390x844.jpg`, `ending-tablet-820x1180.jpg`, `ending-reduced-motion-1440x900.jpg`.
- Transition stills: `transition-end-01600.jpg` (pull-back), `transition-end-03600.jpg` (reveal), `replay-transition-desktop.jpg` (veil).
- Restored hero: `hero-after-replay-desktop.jpg`, `hero-after-replay-mobile.jpg`.
- Recording: `ending-and-replay-desktop.webp`, an 18.5 s animated capture from Board 07 hold to the ending, then Replay to the restored hero. Captured by screenshot polling at about 2.6 fps, so it shows the sequence but not the real frame rate.
