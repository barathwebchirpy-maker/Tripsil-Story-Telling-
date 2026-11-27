# Tripsil Version 2 homepage — H01 audit & content mapping

Status date: 27 Nov 2026 · Checkpoint before restructuring: git tag `checkpoint/pre-homepage-v2` (local only).

Sources
- **Client brief (source of truth):** `docs/Tripsil_Refinement_Pack/Tripsil_Refinement_Pack/references/Tripsil_2.0_Website_Redesign_Brief.docx` (Tripsil 2.0, launched 21 Nov 2026).
- **Live Version 1 site** (read-only audit, 27 Nov 2026): tripsil.com — Home, /features/, /about/, /faq/, /contact/, /blog/, /download/. Privacy (/privacy-policy/) and Terms (/terms-conditions/) were linked, not read.

---

## 1. Current-state audit (Version 2 before H02)

| Area | State before this stage | Verdict |
|---|---|---|
| Hero | Rotating car, masked "Beyond the **Trip**" reveal, centred logo, alternating chat, Explore → logo FLIP to corner | Keep (approved) |
| Header | Logo pill only, no navigation | Replace with full website header (H02) |
| Bottom HUD | Hint pill, 4 chapter buttons, chapter label, progress slider/dots, large play panel | Remove (H02) |
| Journey | Cruise + scroll boost, physical limits, wheel/brake fixes (M-B) | Keep |
| Boards | 7 roadside boards, click → camera focus; Expense Splitting showcase popup (M-C) | Superseded by board → full-screen portal (H03) |
| Ending | Floating "Your next group trip…" card, replay loop | Replace with real homepage ending (finale) |
| Content depth | One title + one line per feature, skeleton phone | Insufficient — needs full HTML chapters |
| Fallback | None (requires WebGL) | Add standard (non-3D) homepage view |
| Product visuals | Neutral skeleton placeholders | Real 2.0 screenshots required (pending) |

Reusable: journey controller, 3D scene, board structure + preloaded face textures, FocusBlur (canvas-only softening), hero overlay, logo FLIP, chat notifications.

---

## 2. Original website inventory (Version 1)

**Navigation:** Home · Features · About · FAQ · Contact · Blog · *Download Tripsil App* (→ /download/).
**Store links (official, from the live site):** App Store `https://apps.apple.com/us/app/tripsil/id6760128801` · Google Play `https://play.google.com/store/apps/details?id=com.ballphin.tripsil`. Official badge artwork: not found on the site (text buttons) — **pending from product owner**.
**Contact:** support@tripsil.com · Bangalore, India (no street address/phone) · social: facebook.com/tripsilapp, instagram.com/tripsilapp, x.com/tripsilapp, linkedin.com/company/tripsilapp.
**Footer:** Product (Features, About, FAQ, Contact, Download, Blog) · Use cases · Company · Legal (Privacy Policy, Terms of Service) · "© 2026 Tripsil — Trips Simplified."
**Homepage sections:** hero (free, iOS & Android, 3 phone screens) → stats counters → "The Problem" (4 pain points) → testimonials → 5 feature cards → memories marquee → How it works (Create · Invite · Plan & collaborate) → "Built for every kind of trip" → Who it's for (friends, family, bachelorette & events, road trips) → FAQ (4) → final CTA.
**Features page:** 8 features — Smart Trip Timeline, Maps & Explore, Expense Splitting, Group Chat, Tasks & Progress, Shared Memories, One-Link Collaboration, Offline Access.
**About:** small team, Goa 2025 origin story, founder named, milestones (Mar–Apr 2026).
**FAQ:** 12 Q&As in 4 categories. **Blog:** 19 posts (Group Trip 14, Expenses 5), "Tripsil Team".

---

## 3. Content mapping (original → Version 2 homepage)

Pillars (client brief): **Trip Planner · Split Expenses · Photo Sharing · Chat**.

| # | Original content | Original feature | 2.0 pillar | V2 homepage chapter | Required visual assets | Status |
|---|---|---|---|---|---|---|
| 1 | Hero "Plan, Split and Travel Together", 3 phone screens | — | All four | 00 Hero (Beyond the Trip) | Car (production, pending), logo SVG (pending) | Implemented (approved hero) |
| 2 | "The Problem" — scattered plans, confusing expenses, lost details | — | All four | 01 Meet Tripsil | Problem/solution visual, 2.0 Home screen | Skeleton (H02) |
| 3 | Smart Trip Timeline | 01 | Trip Planner | 02 Trip Planner | 2.0 itinerary/timeline screens | **Implemented — portal benchmark (H03)**, illustrative visuals |
| 4 | Maps & Explore | 02 | Trip Planner | 02 Trip Planner ("Discover places") | 2.0 place search/nearby screen | Implemented (H03); "Google Maps" wording not used (2.0 brief says search + nearby places) |
| 5 | Tasks & Progress | 05 | Trip Planner | 02 Trip Planner ("Tasks, notes & files") | 2.0 tasks screen | Implemented (H03) |
| 6 | One-Link Collaboration | 07 | Trip Planner | 02 Trip Planner ("Plan together") | 2.0 invite screen | Implemented (H03); "one link / no sign-up" wording **not reused** (unverified) |
| 7 | Offline Access | 08 | Trip Planner | 02 Trip Planner | — | Implemented as "Access itineraries offline" (2.0 brief lists it); V1 About said "in development" — **confirm** |
| 8 | Expense Splitting (+ multi-currency) | 03 | Split Expenses | 03 Split Expenses | 2.0 expense list, balances, settle screens | Skeleton (H02) |
| 9 | Shared Trip Memories | 06 | Photo Sharing | 04 Photo Sharing | Authentic travel photos, 2.0 album screens | Skeleton (H02) |
| 10 | Built-in Group Chat | 04 | Chat | 05 Chat | 2.0 chat screens | Skeleton (H02) |
| 11 | (storytelling brief) everyday use | — | Split Expenses / Photos / Chat | 06 Beyond the Trip | Everyday lifestyle photography | Skeleton (H02) |
| 12 | How it works (Create · Invite · Plan) | — | All | 07 How it works | 3 onboarding screens (2.0) | Skeleton (H02) |
| 13 | Who it's for (friends, family, events, road trips) | — | All | 08 Who it's for | Lifestyle photography | Skeleton (H02) |
| 14 | Testimonials (6 names, 5★) | — | — | 09 Trust & FAQ | Verified reviews | **Not reused** — unverified; pending approved reviews |
| 15 | FAQ (12 Q&As) | — | — | 09 Trust & FAQ | — | Skeleton with brief-backed answers only |
| 16 | About story / support email | — | — | 09 Trust & FAQ (brand + support) | — | Skeleton (H02) |
| 17 | Download CTA + store links | — | — | 10 Download & footer | Official App Store / Google Play badges | Skeleton with verified links; badges pending |
| 18 | Footer, legal, social | — | — | 10 Footer | — | Skeleton (H02) |
| 19 | Blog | — | — | Header → tripsil.com/blog/ (temporary) | — | Not on homepage (out of scope) |

### Header navigation destinations (temporary)
Version 2 has no Features/About/FAQ/Contact/Blog pages yet. Per the brief these link to the **verified Version 1 pages** on tripsil.com (opening in the same tab is avoided — they open in a new tab and say so). Intended V2 routes stay reserved: `/features`, `/about`, `/faq`, `/contact`, `/blog`. *Download Tripsil App* goes to the homepage's own download section.

---

## 4. Content coverage checklist (client brief inventory)

Trip Planner — ☑ solo/collaborative trips & invites · ☑ single/multi-destination day-by-day timeline · ☑ flights, hotels, transport, activities, meetings, custom items · ☑ dates/times, reorder, manage destinations · ☑ nearby places + autocomplete search · ☑ offline itineraries (confirm) · ☑ tasks (assign, own/others') · ☑ notes & links · ☑ file attachments · ☑ Home overview (upcoming/recent trips) — all in H03 chapter.
Split Expenses — ☐ trip / standalone group / person-to-person · ☐ multiple payers, equal/percentage/individual amounts · ☐ multi-currency balances (no auto-conversion claim) · ☐ who owes whom, simplify debts, record settlements (no money-transfer claim) · ☐ totals by currency · ☐ receipts — outlined in skeleton, full chapter H04.
Photo Sharing — ☐ trip-linked or standalone albums · ☐ selected participants · ☐ original quality + optimised previews · ☐ zoom, revisit — skeleton, H04.
Chat — ☐ direct & group · ☐ conversations from trips, expenses, albums · ☐ edit/copy/delete where permitted, unread indicators — skeleton, H04.

---

## 5. Claims requiring verification before publication

| Claim (V1 site) | Conflict / risk | Used in V2? |
|---|---|---|
| "Free to download. Free to use. No subscription." | 2.0 brief asks for "pricing/storage information" — pricing may have changed | No (pending) |
| "1000+ trips planned" / "200+ trips" / "thousands of travelers" | Inconsistent numbers | No |
| Testimonials (Elena R., Lukas B., Nina S., Priya M., James K., Sarah T.) | Not verified | No |
| Offline access | V1 About: "in development"; 2.0 brief: feature | Yes, as 2.0 brief wording — **confirm** |
| "Over 150 currencies, live exchange rates converting to the group currency" | 2.0 brief: do not imply automatic conversion | No |
| "Full-resolution" photos | 2.0 brief: "original-quality photos" | Pending (H04, brief wording) |
| "Under 60 seconds to create a trip", "under 30 seconds sign-up" | Unverified | No |
| Google Maps built in | 2.0 brief only says place search & nearby places | No |
| Security ("secure", "safe") | No details | No |

## 6. Missing assets (blocking final production approval, not development)

1. Tripsil 2.0 app screenshots: Home, trip timeline (day view, multi-destination), add item (flight/hotel/transport/activity), place search/nearby, tasks, notes & files, invite; expenses list, add expense (split modes), balances / who owes whom, settle up, multi-currency totals; albums, album view, participant selection, photo viewer; chat list, group chat, trip-linked chat.
2. Official logo (SVG) and app icon.
3. Official App Store and Google Play badge artwork.
4. Authentic travel & everyday lifestyle photography (memories, audiences).
5. Verified reviews/testimonials, current pricing/storage facts.
6. Licensed production car (zerohitbox7 or alternative).
