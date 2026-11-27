# TRIPSIL — CONTENT & MOTION GRAPHICS MASTER SPECIFICATION

**Scope:** Existing reverted Tripsil 2.0 cinematic homepage.  
**Status:** Consolidated implementation brief; first benchmark approval required before full animation rollout.

## 1. Objective and instruction priority

Refine the current landing page through attractive product content, authentic screenshot-based motion graphics and smooth board-to-board storytelling. The car connects the story; the content explains the product; the motion graphics make it memorable. This is a premium product landing page, not a driving game.

This document merges the approved Content & Motion Graphics Refinement and Screenshot-Based Board Content Refinement prompts. Use it as the latest implementation instruction. The client document `Tripsil_2.0_Website_Redesign_Brief.docx` is the source of truth for product features, claims, brand and marketing requirements. The supplied `Tripsil Screenshots.zip` is the primary visual source for actual app UI. Verify claims against the released app before publication.

Do not restore the reverted American landscape redesign or previous full-screen board expansion. Preserve unrelated approved functionality. Do not start a new project, deploy to production, push to a remote repository, buy assets or commission work without approval.

## 2. Preserve the current visual foundation

- Keep the currently reverted car model, road, route geometry, landscape, lighting, camera design and visual environment unchanged. Keep the existing places and driving path. Adjust stop targets, travel duration and presentation framing only as required for the new interaction; do not redesign scenery or vehicle.
- Preserve the rotating hero car, car-first loading, matching visual fallback (no white flash), cinematic heading emerging from behind the car, subsequent supporting-text reveal, centred logo, alternating left/right friends messages, Explore the Trip CTA and original entry transition.
- Preserve the centre-to-top-left logo movement and avoid duplicate logos. Maintain the standard website header and Home active state during all internal board stops.
- Preserve physically correct hub-centred tyre rotation synchronized with actual travelled distance. Wheels slow as the car decelerates, stop when stationary, and resume naturally. No wobble, sideways rotation or new artificial skid marks. Retain subtle brake-light response where implemented.
- Remove or keep removed all bottom game-style HUD, chapter tabs/counters, progress bars, dots, instruction pills and large play/pause panels. Do not remove the underlying controller or accessible pause/skip alternatives.
- No full-screen feature pages, portal expansion, new environments, replacement car, unnecessary camera orbit or game-style interface.
- Audit actual current implementation before modifying; do not claim preserved features are complete without checking. Keep a safe local checkpoint.

## 3. Product and brand requirements

Tripsil connects four core capabilities in one app: Trip Planner, Split Expenses, Photo Sharing and Chat. Each is independently useful. The client brief specifically emphasizes standalone everyday expense splitting, albums and conversations without creating a trip. Target solo travellers, couples, families, groups, friends, roommates and colleagues. Keep the connected trip narrative and everyday-life positioning equally clear.

Use Plus Jakarta Sans: 700 headings, 600 labels, 500 body. Brand blue #0273FC, deep navy #1B335E, white #FFFFFF, soft blush #FFF4F4. Hero accent #8CCBFF. Use coral only for authentic app add-action accents when shown in screenshots, not competing website CTAs. Aim for warm, clean, light, premium, subtly playful design; generous whitespace, restrained shadows and motion, readable contrast. No generic stock-heavy travel template or childish illustration.

Keep normal website navigation, Home active throughout the journey, and Download accessible. Preserve working existing routes (including Features/About/FAQ/Contact/Blog where present). The client also requires discoverable dedicated navigation for Trip Planner, Split Expenses, Photo Sharing and Chat; provide direct links through the existing feature navigation or a clear accessible menu, preserving a dedicated Split Expenses entry. Do not build unrelated pages now; record any missing routes and avoid broken links. Preserve SEO requirements for dedicated group travel planner, expense splitting and shared photo album pages, metadata and descriptive image alt text.

## 4. Hero — approved exact copy

**Headline:** Beyond the Trip

“Beyond the” white; “Trip” light blue #8CCBFF.

**Subheading:** Plan trips. Split everyday expenses. Share photos. Stay connected.

**CTA:** Explore the Trip

Remove any unnecessary TRIPSIL 2.0 eyebrow. Keep all four product benefits clear on the first screen. Integrate genuine app previews and both official store badges in a compact manner without disrupting the existing approved car, logo, headline and chat composition. If space conflicts with the locked hero, present a layout proposal for approval instead of silently redesigning it. Download remains a primary marketing action. Use official logo, app icon, badge artwork and verified store URLs supplied by the product owner.

## 5. Asset handoff and screenshot inventory

Read the client Word document completely. Locate and extract `Tripsil Screenshots.zip` (or use its already extracted `Tripsil Screenshots/` folder). Do not assume chat attachments automatically exist in the local project. If files are unavailable, report the exact missing paths. Suggested project locations, adaptable to the existing structure:

```text
project/
  docs/
    TRIPSIL_CONTENT_MOTION_MASTER.md
    Tripsil_2.0_Website_Redesign_Brief.docx
  assets-source/
    Tripsil Screenshots/    # original unmodified screenshots
  public/
    tripsil-ui/             # approved optimized crops and derivatives only
```

The supplied ZIP was inspected: 11 JPEG screenshots, each 738 × 1600 pixels. The following manifest uses actual filenames. Prefix for every filename is `WhatsApp Image 2026-11-27 at `; append the listed suffix exactly. Confirm each source visually before generating crops. The source is WhatsApp-compressed imagery, not original-resolution Figma exports.

| ID | Filename suffix | Actual visible content | Suggested boards |
|---|---|---|---|
| S01 | 6.14.25 PM (1).jpeg | Mine photo gallery grid | 01, 05; 07 only as generic photo reference |
| S02 | 6.14.25 PM (2).jpeg | Tokyo Trip expense totals, All Settled status and transaction entries | 04 |
| S03 | 6.14.25 PM.jpeg | Tokyo Trip expense cards, hotel stays, transportation, lunch and settlement entries | 04 |
| S04 | 6.14.26 PM (1).jpeg | Trip Planning conversation, one message visible | 06; not an itinerary |
| S05 | 6.14.26 PM (2).jpeg | Chat list, All/Trips/Groups tabs | 01, 06 |
| S06 | 6.14.26 PM.jpeg | Trip Planning conversation with two messages and keyboard open | 06; crop keyboard away |
| S07 | 6.14.27 PM (1).jpeg | Expenses Friends tab, overall balance and person balances | 01, 04, 07 |
| S08 | 6.14.27 PM.jpeg | Expenses Trips tab and trip balance list | 04 |
| S09 | 6.14.28 PM (1).jpeg | Trips Upcoming empty state, Plan your next trip/Create Trip; floating capture overlay | 02; exclude overlay |
| S10 | 6.14.28 PM (2).jpeg | App Home, Create Trip/Split Expenses/Add Photos shortcuts, trip creation card and balances | 01, 02, 07 |
| S11 | 6.14.28 PM.jpeg | Trips Upcoming empty state, Create Trip; screenshot editing toolbar and thumbnail visible | 02; prefer cleaner crops from S09/S10 |

### Asset usage rules

- Preserve originals; create a manifest of derived crop paths, source IDs and crop coordinates. Inspect and sanitize all public derivatives before use. Never publish raw personal screenshots, names, handles, avatars, balances or other identifiable data without clearance; crop/redact or request demo-account equivalents. Do not copy raw screenshots into public assets indiscriminately.
- Use authentic UI cards, tabs, balances, photos, message bubbles and other relevant crops directly in the boards. No mobile phone shell, bezel, device mockup or unnecessary phone rotation. A full app screenshot may be used frameless if readable; on mobile, use responsive direct UI crops or stacked compositions. Keep authentic app visual style and proportions; do not stretch images or upscale to pretend they are high-resolution originals.
- Remove status bars, keyboard, capture/editing toolbar, floating overlays and irrelevant UI from derivatives where practical. Use actual original-quality assets if provided later; optimize delivery (WebP/AVIF or PNG where appropriate) without sacrificing text legibility.
- Use all useful supplied screenshots where relevant, not every image indiscriminately. Do not use an expense screen as evidence of trip itinerary, a chat named Trip Planning as evidence of itinerary features, or a personal gallery as proof of sharing permissions. Do not invent official UI.
- Use Arun, Priya, Kavin and Nila consistently in authored story graphics and hero conversation. Existing screenshot names/currencies do not match the fictional group. Keep actual screenshot values truthful or use approved demo-account replacements. Never silently change names, amounts or currency inside screenshots and present the result as genuine. Separate illustrative USD motion graphics from authentic INR screenshots with clear treatment.
- For missing features use brief-based semantic text and clearly labelled conceptual motion graphics during development, not fake official app screens. Record what remains unverified. Missing assets do not block static layout or interaction development, but affected final product demonstrations require appropriate evidence and approval.
- If helpful, create a local development-only asset preview/gallery to review source images, optimized crops and seven board assignments. This is optional QA tooling, not a public product page. Do not add unrelated navigation or expose private source assets. Keep desktop and mobile preview responsive.

## 6. Seven final feature boards — exact content and motion storyboard

All timings below are suggested starting points relative to board activation; tune against actual motion and readability. No forced waiting. Each board has a benefit-led headline, supporting copy and a unique visual demonstration. Keep the physical board in the scene; side text is HTML, not tiny text baked into a texture. Use the same four friends throughout authored story elements.

### Board 01 — MEET TRIPSIL

**Headline:** Everything you do together, in one app.

**Supporting copy:** Plan trips, split expenses, share memories and stay connected — on the road and in everyday life.

**Assets:** S10 Home, S07 balances, S05 chat list, S01 photo grid; S09/S11 trip creation preview if useful. The provided Home shows a creation prompt, not a populated upcoming itinerary. Request populated Home/upcoming and recent trip screens for final coverage if absent.

**Motion — Four become one:** 0–0.5s pixel activation; 0.5–1.5s four distinct authentic UI crops appear (Trips, Expenses, Photos, Chat); 1.5–2.8s converge into a coherent composition; 2.8–4s reveal frameless actual Home screen and relevant crops; hold sharp completed frame. Show upcoming/recent trips, balances, memories and conversations where evidenced. Do not insert a phone mockup. Purpose: make all four capabilities clear immediately.

### Board 02 — TRIP PLANNER

**Headline:** Every destination. One itinerary.

**Supporting copy:** From weekend getaways to multi-city adventures, plan every part of your journey — together or on your own.

**Assets:** S09/S11 Create Trip empty state and S10 Home shortcut. S04/S06 are trip conversations only, not itinerary screens; S02/S03 are expenses only. Request actual trip creation, destination selection/autocomplete, multi-destination timeline, invite companions, nearby places and itinerary item screens.

**Motion — Build the journey:** 0–0.5s pixel activation; 0.5–1.5s destination cards; 1.5–2.5s conceptual route and location pins; 2.5–4s flight/hotel/transport/activity cards assemble; 4–5s day-by-day timeline forms; 5–6s friends join; hold actual itinerary UI when available. Until then, use clearly labelled conceptual itinerary graphics alongside verified Create Trip crop. Do not imply direct travel booking or that route drawing is a verified app feature.

**Coverage:** Solo and collaborative trips, invitations, single/multiple destinations, day-by-day timeline, dates/times, reorder items, flights, hotels, transport, activities, meetings, custom itinerary items, location autocomplete, nearby places and destination management.

### Board 03 — TRIP ORGANIZATION

**Headline:** Less to remember. More to experience.

**Supporting copy:** Organize tasks, notes and travel details in one place, with access to your saved itinerary even when you're offline.

**Assets:** No actual tasks, notes, attachments or offline itinerary screens identified in the supplied ZIP. Use S10/S09 as generic trip context only if appropriate. Request task list, assignment, notes, useful links, file attachments, saved offline itinerary and populated trip detail screens. Do not substitute chat/expense screenshots as proof.

**Motion — Everything finds its place:** 0–0.5s pixel activation; 0.5–1.8s scattered notes, booking details, task/document cards; 1.8–3s assign tasks to friends; 3–4s organize notes and files; 4–5s show saved itinerary access as connection indicator changes; hold completed composition. Use conceptual cards clearly identified in development until authentic screens arrive. Do not imply all app features work offline.

**Coverage:** Personal and other participants' tasks, assignments, notes, useful links, supporting files on itinerary items/tasks/notes/expenses, saved itinerary offline access.

### Board 04 — SPLIT EXPENSES

**Headline:** Split bills, not friendships.

**Supporting copy:** Track shared expenses, see who owes what and keep balances clear — on trips or in everyday life.

**Assets:** S02 totals and All Settled status, S03 expense entries, S07 Friends balances, S08 Trips balances; S10 Home balances. These are INR screens. Request Add Expense, payer and participant selection, split methods, multiple payers, receipts, standalone groups, direct expense detail, currency-specific balances and settlement recording screens. Existing settled status is not a recording-action screenshot.

**Motion — One bill. Four shares:** 0–0.5s pixel activation; 0.5–1.5s illustrative $120 dinner receipt paid by Arun; 1.5–2.5s four avatars; 2.5–3.5s four $30 shares; 3.5–4.5s show three friends each owing Arun $30, $90 total receivable; 4.5–5.5s illustrate settlement recording after payment outside the app; 5.5–7s transition to everyday examples; hold a readable genuine expense/balance crop. Keep the fictional USD example visually distinct from the real INR screenshots, or use approved consistent demo-account USD screens when available.

**Coverage:** Trip, direct and standalone group expenses; meals, rent, outings and travel spending; multiple payers and participants; equal, percentage and individually allocated amounts where supported; multi-currency totals/balances, outstanding/settled status, debt simplification, receipts and supporting files. Give everyday expenses clear standalone prominence. Do not imply money transfer or automatic currency conversion. Do not animate fictitious currency conversion or a payment-success UI as though it were real.

### Board 05 — PHOTO SHARING

**Headline:** Your memories deserve more than a group chat.

**Supporting copy:** Bring everyone's photos into shared albums and choose exactly who gets to see them.

**Assets:** S01 Mine gallery grid. This is not proof of a collaborative album or selected participants. Request trip-linked and standalone shared album, create album, upload, selected participants and photo preview/zoom screens. Use authorized travel photos only.

**Motion — Memories come together:** 0–0.5s pixel activation; 0.5–2s photos appear from four fictional friends; 2–3.5s assemble into shared album composition; 3.5–4.5s selected participants reveal; 4.5–5.5s photo enlarges; 5.5–6.5s authentic album UI settles when available; hold. Use S01 for authentic gallery styling now; label unverified sharing graphics as conceptual. No phone frame.

**Coverage:** Trip-linked and standalone albums, selected participants, original-quality uploads and optimized browsing previews, album browsing, photo zoom and revisiting memories. Verify product claims before release.

### Board 06 — DIRECT & GROUP CHAT

**Headline:** Stay connected, wherever life takes you.

**Supporting copy:** Keep conversations close to the plans, expenses and memories they belong to.

**Assets:** S05 Chat list and S04/S06 Trip Planning conversation; crop keyboard from S06. Request clear direct chat, group chat, trip/expense/album-context conversations, unread state and permitted message actions where missing. Existing screenshots do not establish every context or message action.

**Motion — The conversation continues:** 0–0.5s pixel activation; 0.5–1.5s existing four-friend story conversation; 1.5–3s planning discussion; 3–4s expense discussion; 4–5s album discussion; 5–6s direct chat transition; hold verified messaging UI. Illustrative story messages: Arun “What's the plan for tomorrow?”; Priya “I've updated our itinerary.”; Kavin “I've added today's dinner expense.”; Nila “All the photos are in our album!” Keep illustrative messages separate from genuine screenshot content. Do not imply unsupported interactive rich attachments.

**Coverage:** Direct, group and trip conversations; relevant conversations accessible from trips, expenses and albums; send, edit, copy, delete where permitted; unread indicators.

### Board 07 — EVERYDAY LIFE / BEYOND THE TRIP

**Headline:** Not just for trips. For life together.

**Supporting copy:** Split everyday bills, create shared albums and stay connected with your people — no trip required.

**Assets:** S07 Friends balances, S10 Home shortcuts, S01 gallery and S05 chat list as generic supporting crops. Request actual standalone group, direct expense, coffee/household expense, standalone shared album and everyday conversation screens. Do not present Tokyo Trip expenses or a Trips tab as standalone evidence.

**Motion — From travel to everyday life:** 0–0.5s pixel activation; 0.5–1.5s return previously seen travel expense, album and chat cards; 1.5–3s transition into separate everyday coffee and household expense examples; 3–4s travel album transitions visually to birthday album; 4–5s trip conversation transitions visually to everyday conversation; 5–6s three standalone capabilities converge; hold final “No trip required” message. This is a marketing montage of separate use cases, not a claim that the app automatically converts trips into everyday groups.

**Coverage:** Standalone groups, direct expenses, everyday bills, friends/roommates/colleagues, shared albums and conversations without trip creation.

## 7. Shared board composition and motion system

- One reusable board presentation component and seven data configurations; feature-specific timelines rather than repeated generic phone animation.
- Text opposite physical board, alternating sides where existing board placement permits. Proposed: left text for boards 01/03/05/07, right text for 02/04/06. Adjust to actual existing route; do not rebuild environment to force alternation.
- Large benefit-led headline (2–3 lines), concise supporting text and optional small feature label. No checkmark-heavy lists, counters or progress panels. Keep product UI sharp and legible, with generous whitespace and premium editorial composition.
- At a stop, background/car become subtly softer while board, text, product UI and header remain sharp. Keep scenery recognizable. Use selective focus or lightweight dimming on constrained devices; avoid heavy full-screen blur.
- Inactive board: neutral preview, relevant feature, preloaded asset; active board: neutral-to-Tripsil-blue screen activation with a 350–600ms modern pixel reveal that resolves into clean high-resolution UI. No retro pixel art, flashing, excessive glitch or persistent pixelation. The physical board stays within the scene. Use framing/projection and readable content scaling, never expand to full viewport.
- Motion graphics follow problem → action → result. Use direct screenshot crops, SVG/HTML graphics, GSAP or existing compatible animation tools. Keep conceptual overlays distinguishable from actual app UI. No device shells. Preserve actual interface styling.
- Suggested common sequence: travel 0–1.4s, deceleration approximately 1–1.7s, subtle focus 1.5–2s, headline/supporting text 1.7–2.5s, pixel reveal 2.3–2.8s, feature motion thereafter. Tune to actual route distance; timing is not a fixed wait requirement. Feature demos approximately 4–7s, then stable completed frame until visitor continues. Preload assets; never show a black/empty display.

## 8. One intentional scroll = one board

After Explore the Trip and existing entry transition, one deliberate forward gesture moves the car smoothly to the first board. Each subsequent deliberate gesture moves to exactly one additional board. Keep existing road and route; tune pacing and stopping positions without teleporting or changing scenery. If there are fewer than seven usable stop locations, add/configure board presentation anchors along the existing route only, with approval if geometry must change.

At every stop: approach → decelerate → wheels slow → automatic stop → background soft focus → side headline then supporting text → blue/pixel activation → feature animation → sharp completed hold → next intentional gesture exits and resumes driving. No click required for default activation. Optional board click can navigate to its feature safely.

Use one authoritative controller. Suggested states:

```text
HERO_READY -> ENTER_JOURNEY -> READY_FOR_FIRST_SCROLL
-> DRIVE_TO_NEXT_BOARD -> DECELERATE_AND_STOP
-> REVEAL_SIDE_TEXT -> PIXEL_ACTIVATION -> PLAY_PRODUCT_ANIMATION
-> HOLD_COMPLETED_FRAME -> EXIT_AND_RESUME -> DRIVE_TO_NEXT_BOARD
-> ENDING -> REPLAYING -> HERO_READY
```

Normalize mouse wheel, trackpad momentum, touch swipe and keyboard inputs. A raw wheel event is not a gesture. Use gesture boundaries, thresholds/hysteresis and a short transition guard; suppress residual momentum from the same gesture rather than buffering it into multiple stops. Accept a new intentional gesture during product playback, settle/skip demo gracefully and resume without forced waiting. Do not permanently lock native scrolling or trap focus. Support reverse navigation with coherent previous-stop state, direct feature access, accessible pause/skip and mobile/reduced-motion fallback. Hold vehicle at stop while visitor reads; environmental secondary motion can continue. If slow auto-cruise conflicts with deliberate one-stop navigation, cap it at the next intended target and hold until new input. Do not let automatic movement skip stops.

## 9. Ending and replay

**Headline:** Better plans. Shared moments. Together.

**Supporting copy:** Everything you need for your next trip and every day after.

**Primary CTA:** Download Tripsil

**Secondary CTA:** Replay the Journey

After Board 07, use smooth final travel and a restrained cinematic closing composition. Retain normal header and show official store badges with verified links; avoid an endless road loop or game results UI. Replay restores original hero, centred logo, title, rotating car, chat, scroll position, vehicle/wheel state, board timelines and CTA without browser refresh. Cancel stale animations/listeners and reuse assets. Test repeated replay.

Include compact supporting sections or navigation for verified reviews, FAQ, current pricing/storage information, privacy controls, support/contact, legal links and footer. Track store badge clicks by page and campaign using existing approved analytics; avoid duplicate events and respect applicable consent. No invented testimonials, ratings, encryption claims, pricing, storage or unshipped features.

## 10. Technical implementation

Reuse existing Next.js, React, TypeScript, Three.js/React Three Fiber and animation architecture after audit. Extend the existing controller rather than introduce competing scroll/animation loops. Use real semantic HTML for headings, supporting copy, navigation and accessible product summaries. Keep physical 3D board and composited UI synchronized to its presentation position, with correct perspective and no jitter. Keep per-frame vehicle updates efficient and frame-rate independent. Wheel angle change = travelled distance / effective tyre radius; preserve correct axle hierarchy.

Preload current/next board assets; optimize derivatives, decode ahead of arrival, use GPU-friendly transforms and avoid unnecessary React re-renders. Pause offscreen product animations and expensive unnecessary rendering where possible; clean up textures/timelines/listeners. Keep initial loading fast and avoid white/black flashes. Do not introduce new heavy asset pipelines or dependencies without need.

Desktop: readable side-by-side composition. Mobile: responsive stacked or repositioned text and frameless UI crops, accessible menu, touch interaction and appropriate rendering quality. Do not squeeze desktop into mobile. Provide reduced-motion and conventional semantic content fallback if WebGL fails or visitor skips animation. Maintain keyboard focus, contrast, accessible image descriptions, and actual download links. Measure actual performance; distinguish physical-device tests from emulation.

## 11. Missing asset priorities

Start with supplied 11 screenshots. Request only what is missing or unsuitable, with original-resolution PNG/Figma exports or clean demo-account screenshots when possible:

1. Populated Home/upcoming/recent trips, actual Create Trip form, destinations, itinerary timeline and invitations.
2. Tasks/assignment, notes, links, attachment and saved offline itinerary screens (Board 03 has no direct evidence).
3. Add expense, payer/participant selection, supported split methods, multiple payers, receipts, settlement recording, multi-currency totals, direct expenses and standalone everyday group (high priority).
4. Actual shared album, standalone album, selected participants, upload and photo zoom.
5. Direct/group/context-linked chats, unread indicators and permitted message actions.
6. Official logo SVG, app icon, App Store/Google Play badges and verified URLs; approved demo avatars/photos, optional Figma or screen recordings where useful.

Do not fabricate missing assets. Use placeholders only for development with clear labels and track blockers. Use original-resolution replacements if the WhatsApp JPEGs are too small for board readability. Do not block all development waiting for them.

## 12. Execution order — consolidated approval gate

The earlier prompts used conflicting stage numbers. The following sequence is authoritative; it preserves both requested tasks and the same first-board approval gate.

### Stage 1 — Audit, asset mapping and static compositions
- Inspect reverted codebase, client Word document, current hero/vehicle/controller/header/boards and supplied screenshot archive.
- Create safe local checkpoint; no remote push. Inventory existing files and source assets, produce sanitized crops and missing asset report.
- Map all seven boards to existing route stops; implement seven static content compositions with exact approved copy and relevant authentic assets or labelled placeholders.
- Preserve existing car, road, environment, lighting and hero. Remove any remaining game HUD/full-screen expansion only where necessary.

### Stage 2 — Scroll controller and first complete animated benchmark
- Implement one-intentional-scroll-per-board controller, automatic stop and natural deceleration/wheel response.
- Implement complete Board 01 Meet Tripsil: side text, subtle focus, blue/pixel activation, four-module authentic UI crop animation, frameless Home composition, completed hold and scroll exit/resume.
- Verify first-to-second stop transition, momentum handling, reverse/keyboard/touch basics, no forced waits, no missing texture flashes.
- Present screenshots of seven static compositions and first animated stop recording if available. **STOP for explicit visual approval. Do not animate remaining six boards yet.**

### Stage 3 — After approval: remaining six feature animations
- Apply approved reusable transition system to boards 02–07, with their unique motion storyboards and accurate product visuals.
- Verify complete client feature coverage and standalone everyday expense positioning. Resolve missing official assets before final production approval.

### Stage 4 — Ending, replay, mobile, optimization and final validation
- Complete cinematic ending, download, official badges, replay, compact supporting information/footer, analytics and accessibility.
- Optimize mobile/integrated graphics, validate reduced-motion/fallback, run configured lint, type checks and production build; test browser and real devices when available.

**Immediate execution: Stages 1 and 2 only.** Do not execute Stages 3 or 4 until benchmark approval. Do not redesign car, road or environment.

## 13. Client coverage and acceptance checklist

| Client requirement | Placement |
|---|---|
| Four core benefits, connected Home | Hero + Board 01 |
| Solo/group planning, invitations, destinations, dates, timeline, reorder, location discovery | Board 02 |
| Tasks, notes, links, attachments, offline itinerary | Board 03 |
| Trip/direct/standalone expenses, split methods, multiple payers, receipts, currency totals, debts and settlements | Board 04 + 07 |
| Trip-linked/standalone albums, selected participants, original-quality photos, previews and zoom | Board 05 + 07 |
| Direct/group/context-linked chat, permitted message actions, unread indicators | Board 06 + 07 |
| Everyday use cases | Board 04 + 07 |
| Genuine app UI, official logo and both store badges | Hero, boards, ending |
| Dedicated feature navigation/SEO, especially expenses | Existing header/menu and subsequent page scope |
| Verified reviews, FAQ, pricing/storage, privacy, legal/support | Closing content/navigation |
| Store badge click tracking, performance, responsive layout, keyboard and accessibility | Final validation |

Acceptance: current visual foundation unchanged; one intentional scroll reaches one board; automatic stop and natural wheel motion; seven approved headlines and supporting copy; subtle focus; sharp screenshot-based product graphics; no phone mockup, no full-screen expansion, no game HUD; Home remains active; completed frame holds; scroll resumes without forced waiting; accurate claims and explicit missing asset status; download and replay implemented in final stage.

## 14. Required reporting at first approval gate

Provide: current-state audit, local checkpoint reference, screenshot-to-board manifest with source filenames and crop details, seven static board screenshots, first complete animated board recording (15–20 seconds or sufficient to show arrival through resume) if available, changed files, actual build/lint/type-check results, measured performance if available, device/emulation distinction, asset/privacy/claim verification notes, missing screenshots and remaining limitations. Clearly mark completed vs prototype vs pending. Do not claim testing or visual quality not demonstrated. No remote push or live deployment.

Start now with Stage 1. Proceed through Stage 2 and stop at the approval gate. Prioritize product communication, attractive content and professional screenshot-based motion graphics, not another environmental redesign.
