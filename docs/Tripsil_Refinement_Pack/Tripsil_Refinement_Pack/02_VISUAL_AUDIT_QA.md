# Visual audit & acceptance checklist
## Tripsil | R3

Evidence: references/current-hero.png and references/current-journey.png. Static screenshots establish appearance only; motion, source code, assets and runtime performance require local verification. P0 = blocking; P1 = high; P2 = polish.

| ID | Evidence / concern | Required correction | Acceptance test |
|---|---|---|---|
| H01 P0 | Hero title dark over trees, supporting line barely legible | Remove TRIPSIL 2.0; white bold title and readable one-line subtext, subtle top scrim | Title/subline readable at every rotation and viewport; normal text contrast >=4.5:1, large >=3:1 |
| H02 P0 | Chat bubbles on opposite sides in still; timing unknown | Preserve alternating left/right replies, independent overlay | Four replies alternate, 2–3 max, no overlap; CTA click works during animation |
| H03 P0 | Approved rotating hero and entry cannot be validated in still | Preserve existing layout, rotation and entry | Record before/after; compare animation and button behaviour |
| C01 P0 | Boxy car, simplistic body, toy-like finish | Use detailed properly licensed automotive model, not another primitive approximation | Front, side, rear and close-up show credible proportions, body seams and lights |
| C02 P0 | Wheel/rim detail weak; rear view tyres visually buried | Inspect wheel meshes, local pivots, axle placement, arch clearance, scale and occlusion | Four tyres present, correctly mounted; no clipping or floating; rear tyres visible where physically appropriate |
| C03 P1 | Glass looks flat; paint plastic | PBR paint, clearcoat, glass, rubber, alloy; environment reflections | Materials distinguishable under same lighting; no dead-black glass or mirror-like rubber |
| C04 P1 | Motion not verifiable | Wheel rotation = distance travelled / tyre radius, consistent units; wheel contact and subtle suspension | No sliding, reverse spin or axle drift; stable at cruise/boost/pause |
| R01 P0 | Long dark parallel stripes across road ahead of car in both views | Identify whether baked texture, overlay mesh, shadow or shader; remove offending stripes | Clean unused lanes; no repeated parallel tracks ahead or on both sides |
| R02 P1 | Repetitive cracks, flat road surface | Real asphalt albedo/normal/roughness, restrained variation, markings and shoulders | No obvious tiling at chase angle; believable lane widths and barriers |
| R03 P1 | User wants tracks only after passing | No marks in normal cruise; if later enabled, only actual contact-point trails behind car during justified slip | No permanent marks ahead, duplicate trails or unrelated lanes |
| E01 P0 | Trees look repetitive, foliage and grass stylized | Replace lowest-quality props with realistic licensed assets, varied species/scales | No cone/blob trees or obvious repetitions in key frames |
| E02 P1 | Terrain/sky flat, low depth | Layer terrain, distant haze, plausible sky and vegetation distribution | Coherent horizon, no visible terrain seams or floating plants |
| E03 P1 | Vegetation movement requested; still cannot verify | Root-anchored wind deformation, shared wind field with varying phase | Grass/tips sway subtly; trunks stable; no sliding, flicker or whole-tree rocking |
| L01 P0 | Flat lighting and inconsistent material feel | Consistent environment light, sun, contact shadows, exposure/tone mapping | Car and world share direction and shadows; no overexposure, excessive bloom or fog |
| B01 P1 | Board looks like a billboard prototype; text tiny | Keep interaction, upgrade realistic frame/mount; readable content layer | No clipped/warped copy, no z-fighting; click/keyboard opens correct feature |
| B02 P1 | Board spacing and pause/resume not visible in still | Preserve reduced spacing and existing controller | No long dead stretches; panel pauses and closes/resumes without jump |
| U01 P1 | Logo and instruction text low contrast in journey | Official logo and local scrim/contrast treatment; keep controls accessible | Legible on light/dark backgrounds, keyboard focus visible |
| U02 P1 | Two stacked bottom control bars compete for space | Refine contrast and spacing without deleting functionality | Car and boards remain visible, controls work at desktop/mobile |
| M01 P0 | Rear camera now centred in screenshot | Preserve centred rear camera, smooth tangent follow | No side orbit, jitter, sudden yaw or road clipping on curves |
| M02 P0 | Cruise and scroll speed cannot be checked in still | Single delta-time controller, bounded boost with decay | Idle moves slowly; forward scroll accelerates; pause/resume and jumps stable |
| P01 P0 | Realistic asset availability unknown | Audit assets and license; use approved local assets and report gaps | No unlicensed downloads or false claims of final quality |
| P02 P0 | Performance unknown | Profile real device, reduce resolution/LOD/shadows adaptively; lazy load future chunks | Record measured frame times, load sizes and device/browser; no claimed results without measurement |
| P03 P0 | Mobile and accessibility unknown | Reduced motion, static/HTML fallback, keyboard controls, feature links | All product info and download accessible without WebGL or animation |
| F01 P1 | App screen previews appear placeholder-like | Use approved Tripsil 2.0 UI; flag missing source | Product owner confirms screens and claims; no invented money transfer or exchange conversion |

## Review gates
Gate A: hero typography and preserved motion, screenshot at desktop and mobile; stop for approval.
Gate B: car/tyre close-ups (front three-quarter and straight rear) and clean road sample; stop for approval. If approved asset missing, report exact requirements and do not fake realism.
Gate C: environment, wind and lighting sample on one highway segment; compare with baseline before expanding.
Gate D: board interactions, continuity, daily-use messaging and performance. Run configured lint, TypeScript, production build and browser smoke tests; record failures honestly.

## Suggested measurement targets (not measured)
Normal text contrast 4.5:1; large 3:1. Aim for stable 60fps desktop where feasible and usable 30fps lower tier, measure frame times and dropped frames. Target LCP <=2.5s, INP <=200ms, CLS <=0.1 on representative devices; do not claim pass without measurement. Record device GPU, browser, resolution, throttling, initial download and model/texture budgets. Preserve static fallback if WebGL unavailable.
