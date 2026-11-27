# Content & Motion — Stage 1 + 2 review (first approval gate)

Checkpoint: git tag `checkpoint/pre-content-motion` (local). Nothing pushed or deployed. Work since the checkpoint is uncommitted, awaiting approval.
Spec: `TRIPSIL_CONTENT_MOTION_MASTER.md`. Client brief: `Tripsil_2.0_Website_Redesign_Brief.docx`.

**Client direction applied in this round:** the supplied screenshots are references, not raw visuals. Boards no longer paste cropped WhatsApp screenshots. Every board shows complete screens **recreated** from them: the same layout, components and colours, sampled from the screenshots. They use one consistent demo story: the viewer "You" is Arun, with Priya, Kavin and Nila, in USD. Features with no source screenshot are rebuilt in the same visual language from the brief's verified feature list.

**Client direction, second round:** no visitor-facing development labels anywhere on the site. Removed:
- the "Illustrative" tags and "Recreated app screens · demo data" lines on all seven boards;
- "Illustrative preview — real Tripsil 2.0 screens pending" on the standard homepage;
- the "Full chapter layout & app screens in progress" chips;
- the "2.0 onboarding screen pending" boxes;
- "Lifestyle photography pending" and "Official store badges pending";
- the "Verified reviews will appear here" box;
- "(interim benchmark vehicle)" on /credits. The CC-BY attribution itself stays, because the licence requires it.

The inventory below, the comments in `boardContent.tsx`, and `SCREEN-REQUEST.md` are the internal record of what is reconstructed. **"Reconstructed"** in the table means: no source screenshot, built from the brief. Verify each against the live app before launch.

## Status of the seven boards

| # | Board | Copy | Visual source | Static composition | Motion | Pixel reveal | Scroll stop |
|---|---|---|---|---|---|---|---|
| 01 | Meet Tripsil | Exact | Home, Trips, Expenses › Friends, Chat list and Photos, all recreated from screenshots | **Done** | **Done:** "Four become one" | Done | Done |
| 02 | Trip Planner | Exact | Trips / Create Trip recreated from screenshots; itinerary, item types and friends joined are reconstructed | **Done** | Pending (Stage 3) | Done | Done |
| 03 | Trip Organization | Exact | Tasks, notes, files and offline itinerary, all reconstructed (no screenshots exist) | **Done** | Pending (Stage 3) | Done | Done |
| 04 | Split Expenses | Exact | Trip expenses and Expenses › Friends recreated from screenshots; "one bill, four shares" and Settle up are reconstructed | **Done** | Pending (Stage 3) | Done | Done |
| 05 | Photo Sharing | Exact | Album grid recreated from the Photos screen; photo viewer, share picker and albums are reconstructed | **Done** | Pending (Stage 3) | Done | Done |
| 06 | Direct & Group Chat | Exact | Chat list, group chat and direct chat recreated from screenshots; story messages are written for the demo story | **Done** | Pending (Stage 3) | Done | Done |
| 07 | Beyond the Trip | Exact | Expenses › Groups and a standalone group recreated; birthday album and group chat are reconstructed | **Done** | Pending (Stage 3) | Done | Done |

**Completed:**
- one intentional gesture moves the car to exactly one board, with automatic stop, deceleration, wheel rotation and brake lights;
- side typography on the opposite side to each board;
- subtle background focus;
- neutral → Tripsil-blue wipe with a light sweep and a ~0.5 s block reveal;
- completed-frame hold;
- exit and resume on the next gesture;
- inactive preview tiles, identical in the 3D texture and the DOM card, so nothing flashes before activation;
- the full-screen board expansion has been removed.

**Partial:**
- Board 01 animates. Boards 02–07 show their completed frame after the reveal; their individual motion storyboards wait for approval.
- Reverse, keyboard and touch paths are implemented but not recorded in this round.

**Pending:**
- Stage 3: the six board animations.
- Stage 4: ending and replay, official badges, analytics, mobile pass, reduced-motion check and device testing.

## Assets (all derived from the 11 supplied screenshots; originals stay outside `public/`)

| Asset | Source | Use |
|---|---|---|
| `public/tripsil-ui/art/suitcase.webp` | S10 Home hero illustration (background removed) | Board 01 Home, preview |
| `public/tripsil-ui/art/plan.webp` | S10 "Plan Your Next Trip" illustration | Board 01, Board 03 preview |
| `public/tripsil-ui/art/trip-map.webp` | S11 Trips empty-state illustration | Board 02, preview |
| `public/tripsil-ui/art/wallet.webp` | S07 Overall Balance illustration | Boards 01, 04, preview |
| `public/tripsil-ui/photos/p1–p8.webp` | S01 gallery (8 photos; the broken placeholder tile excluded) | Thumbnails and albums |
| `public/tripsil-ui/previews/*.webp` | Captured from `PreviewTile` (gallery `/dev/boards`) | Inactive board tile and 3D texture |

The previous 10 screenshot crops are no longer used and have been moved out of `public/` to `legacy-crops/`.

Tooling:
- `tools/ui-crops/capture-previews.mjs` and `previews_to_webp.py` regenerate the previews.
- `/dev/boards` is a dev-only QA gallery. It is unlinked, marked noindex and disabled in production unless `TRIPSIL_DEV_PAGES=1`.

## Accuracy and privacy notes
- No phone frames or device shells. No real names, handles, numbers or links. Avatars are coloured initials.
- Reconstructed screens carry no visible label, at the client's request, and are tracked here instead. No booking, money transfer, currency conversion or "everything works offline" claims; the offline card says "saved itinerary" only.
- The balances follow one story and add up. Dinner $120 paid by Arun is split four ways, so Priya, Kavin and Nila each owe $30 and Arun is owed $90. Arun's earlier $25 fuel share to Kavin is already settled.
- **Clearance still needed:** the 8 gallery photos come from a personal account. They appear in thumbnails and albums. They need approval, or replacement with demo-account or licensed photos.
- Photo resolution: the photos are about 190 × 225 px WhatsApp copies, so the enlarged photo on Board 05 is visibly soft. Original files are needed.

## Missing assets (see `SCREEN-REQUEST.md`, 47 numbered screens)
1. Board 03: tasks, assignment, notes, attachments and offline itinerary. No evidence exists for any of them.
2. Board 02: populated Home, create-trip form, destination search, itinerary timeline, item picker and invites.
3. Board 04: add expense, payer and participants, split methods, receipts, settlement recording, multi-currency and standalone groups.
4. Board 05: trip-linked and standalone albums, the share-with picker, upload and photo zoom.
5. Board 06: group, direct and context chats, unread state and message actions.
6. Brand files: logo SVG, app icon and the official store badges. Also needed: original-resolution, cleared photos.

When real screens arrive, the matching reconstructed screens are corrected to match them.

## Technical validation
- `tsc --noEmit`: pass. `next build`: pass. Lint: not configured in the repo (no `eslint.config.*`).
- In-scene captures used headless Chrome at 1600×900, medium tier, on the production build. This is emulation, not a physical device.
  - All seven boards reached their completed hold, one gesture each, with no console errors.
  - Frame time across the full seven-board run (2,312 frames): median 21 ms, p95 34.9 ms.
  - There was one 1.4 s long task, at about 44 s into the run, while the screenshot tooling was active. Its cause is not isolated yet.
- Not yet tested: phone layout of the boards, recorded reverse/keyboard/touch paths, reduced motion, and real devices.

Captures, in `captures/recreated/`:
- `design-01…07-*.webp`: the seven completed board designs at 2×;
- `inactive-previews.webp`;
- `scene-board-01…07-hold.jpg`;
- `board-01-meet-tripsil-arrival-to-resume.webp`: the Board 01 recording.
