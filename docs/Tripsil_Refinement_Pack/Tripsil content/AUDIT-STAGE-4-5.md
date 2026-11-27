# Audit — Stage 4 (motion graphics) and Stage 5 (scroll transitions)

Date: 2026-11-27. Audit only; no design changes were made.

**Test setup:**
- Production build (`next start`, port 3100).
- Headless Chrome at 1600×900, medium quality tier. This is emulation, not a physical device.
- Script: `tools/ui-crops/audit-journey.mjs`. It logs every animation frame in the page: position, board, phase, wheel angle, canvas blur, headline opacity, and board content and blue-layer opacity.
- Evidence: `captures/audit-stage4-5/`, containing the held-frame stills, `events.json` and `frames.json.gz` (3,766 frames).

**Run sequence:**
1. Wheel → 01 → 02 → 03.
2. Reverse → 02.
3. A 2.2 s trackpad-style inertia burst → 03.
4. ArrowDown → 04.
5. Touch swipe → 05.
6. Wheel → 06, with a gesture 0.4 s after arrival and another mid-reveal → 07.
7. Reverse → 06.

Each board was then left untouched for 5 s (2.5 s for the final one).

## Stage 4 — Complete motion graphics

| Requirement | Status | Evidence |
|---|---|---|
| All seven boards have unique, feature-specific animations | **Partially completed (1 of 7)** | `BoardCard.tsx:65`: `animated = widget === "meet"`. Only Board 01 has a storyboard (demo phase 15.08 → hold 18.58 s). Boards 02–07 go reveal → pixel → hold in about 0.45 s with no demo phase in the log. |
| UI visuals complete, polished, aligned | **Completed, with one soft spot** | `captures/recreated/design-01…07`; in-scene holds in `audit-stage4-5/*.jpg`. Board 05's enlarged photo is soft because the sources are about 190×225 px. |
| No awkwardly cropped / half-cut screenshots | **Completed** | All boards use recreated full screens. The old crops are out of `public/`. The gallery recapture showed no clipped rows or bubbles. |
| No unnecessary illustrative / prototype labels | **Completed** | `src` grep for illustrative, pending, placeholder, recreated, demo and similar: only comments and internal names. Rendered `/` and `/?view=standard` HTML: 0 matches. Visual review of all seven boards and the standard page found none. |
| Pixelated board opening works | **Completed** | All 10 presentations reached the pixel phase about 1.8 s after arrival and showed content at 2.0–2.1 s. The block phase lasts 0.42–0.47 s (spec: 350–600 ms). Earlier recorded frames show the blue wipe at 1.55 s and blocks at 1.95 s. |
| Final frames remain until next scroll | **Completed** | Every held board: phase still `hold`, position change 0 and content opacity 1.0 after 5 s with no input. |

## Stage 5 — Cinematic scroll transitions

| Requirement | Status | Evidence |
|---|---|---|
| One intentional scroll → exactly one board | **Completed** | Every case reached the expected next board, for wheel, keyboard and touch. The 2.2 s inertia burst moved planner → organize only, and the remaining momentum after arrival was ignored. |
| Smooth movement, deceleration, automatic stop | **Partially completed** | Automatic stop works every time: no overshoot (0.000 m), no backward creep, and arrival speed of 1.3–4.2 m/s eases to 0. **However**, the drive ignores the car's own limits (8 m/s² acceleration, 5 m/s² braking). Neighbouring boards (46 m): peak about 23 m/s (83 km/h), acceleration about 20–27 m/s² (about 2g), braking about 20–26 m/s². Board 04 → 05 (151 m): peak about 67 m/s (240 km/h), with surges of 40–60 m/s². Frame pacing: median 21–28 ms, p95 35–48 ms, worse near boards 05–07 (p95 62–104 ms, 15–16 frames over 50 ms). |
| Natural wheel rotation synced to movement | **Completed** | Wheel turn × tyre radius ÷ distance travelled = 0.998–1.009 (2nd–98th percentile 0.996–1.011) on all ten drives, forward and reverse. |
| Smooth side-text reveal + subtle soft focus | **Completed** | The headline is fully visible at 1.01–1.06 s. Canvas blur rises from 0 to 2.4 px by 1.17–1.41 s and stays at 2.4 px while held. Blur is 0.00 while driving. Phone dimming without blur was not tested in this run. |
| Smooth board opening, closing, car resume | **Completed** | Exit choreography lasts 0.60–0.67 s, and the text is at opacity 0 by its end. The car pulls away 0.7 s after the gesture. During the drive the blue layer and content are 0. |
| No skipping, jerky transitions or forced waiting | **Partially completed** | No skipping: verified. No forced wait for the animation: a gesture 2.2 s after arrival, mid-pixel-reveal, exited immediately. **But:** (a) gestures in the first 1.1 s after arrival are ignored on purpose (verified at 0.4 s); (b) gestures during a drive are absorbed, so each move takes 3.0–4.1 s plus the 0.7 s exit, about 3.8 s from scroll to the next board; (c) on this emulated GPU the long stretch shows visible speed ripple from frame hitches. |
| Forward and reverse scrolling | **Completed (reverse partly tested)** | Reverse from 03 presented 02, and reverse from 07 presented 06; both reached hold. Not tested: reverse at Board 01, and going forward past Board 07 (that is the ending, which is a later stage). |

## Not tested in this audit
Phone and portrait layout, real touch devices, reduced motion, reverse at the first board, the ending after Board 07, and physical GPUs.

## Console
One warning (`THREE.Clock` deprecated, from a library). No errors or exceptions.
