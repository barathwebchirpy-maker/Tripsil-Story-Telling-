# Tripsil — Beyond the Trip
## Master visual storyboard | Refinement R3

**Goal:** a believable, cinematic automotive world with premium product storytelling, not a racing game. Cartier Into the Wild is the interaction reference; Need for Speed is a visual fidelity benchmark, not an asset source. Existing screenshots are baseline evidence, not final art. All timings and copy below are proposed unless explicitly marked preserved.

## Locked direction
- Preserve centred rotating blue car, existing Explore the Trip CTA and original cinematic entry; do not rebuild the hero around chat. Preserve the straight rear chase camera, automatic slow cruise, scroll acceleration, closer boards, panel pause/resume and chapter navigation.
- Remove the visible TRIPSIL 2.0 eyebrow. Keep “Beyond the Trip” as the only main title. Suggested single subline: “Plan trips. Split everyday expenses. Share photos. Stay connected.” Use Plus Jakarta Sans (700 heading, 500 body, 600 controls). Brand blue #0273FC, navy #1B335E, white #FFFFFF, blush #FFF4F4. Use only official logo.
- Actual app UI and both verified store badges must be available in the first screen; integrate compactly without replacing the approved hero, and flag missing assets. Provide standalone feature navigation and accessible content outside the 3D experience.

## Frame 01 — Opening title / desktop
Reference: references/current-hero.png

```text
 official logo      feature navigation / download

                  Beyond the Trip
       Plan trips. Split everyday expenses. Share photos.
                     Stay connected.

 [Arun: trip?]                            [Priya: weekend?]
                REAL BLUE CAR
              (existing rotation)
 [Kavin: I'm in!]                        [Nila: Let's plan!]

                 Explore the Trip
            App Store | Google Play
```

Composition: keep original camera framing and central car presentation. Use a clean sky/low-detail backdrop in title zone and an independent, subtle dark top gradient with white title and subline. Ensure sufficient contrast through the full rotation; no heavy text card. Target heading clamp(40px, 5vw, 76px), subject to original layout and viewport. Keep car and CTA unobscured. Preserve app UI preview in a compact accessible feature affordance; if the available space cannot support it, show a layout proposal before changing the hero.

## Frame 02 — Conversation overlay
Same hero, not a new screen. Start at hero ready + 0.8s; reveal every 1.5–2s, with 350–500ms ease-out. Left: Arun “Bro, can we plan a trip?” Right: Priya “This weekend?” Left: Kavin “I'm in!” Right: Nila “Let's plan it on Tripsil!” Maximum 2–3 visible; older bubbles fade. Use viewport-relative safe zones with generous edge margins; never cover car, heading, or CTA. On narrow screens show one or two at a time, alternating alignment. Stop notifications when leaving hero; reduced motion shows a static conversation. Existing car rotation continues independently.

## Frame 03 — Entry transition
Explore the Trip triggers existing cinematic transition. Chat fades out without delaying entry. Retain recoverable camera path, timing, rotation handoff and button behaviour. Preload road and vehicle before entry. No loading flash or model pop. If original transition cannot be recovered, present the limitation rather than pretending to restore it.

## Frame 04 — Highway / rear chase
Reference: references/current-journey.png. Retain centred rear view, but lower camera slightly if needed after visual comparison. Vehicle lower centre; clear forward vanishing point. Camera has no lateral orbit. Align to path tangent on bends; damp yaw and position, no jerks. Actual wheels rotate around axles and stay grounded. Natural asphalt, painted lanes, soft sunlight, reflective vehicle surfaces, realistic roadside vegetation. Keep route readable.

## Frame 05 — Roadside feature reveals
A board is first seen at distance, becomes legible as the car approaches, and opens on click/keyboard. Alternate left and right, preserve reduced spacing. Mount physically with proper scale and shadows. Keep screen text as accessible HTML where feasible, with actual app screens; avoid blurred stretched textures. Opening detail pauses progress, closing resumes smoothly; pause control remains available. Never force auto-open or require precise timing to access content.

## Frame 06 — Connected trip chapters
Keep existing chapter names/routes unless approval is granted for expansion. Map planned features to the existing route: trip timeline/tasks/notes and group coordination; food/fuel/hotel/shopping expenses; shared photo albums; overall balances and recorded settlements. Suggested examples only: dinner ₹2,400 / four = ₹600 each; no implication of actual money transfer. Use actual 2.0 screens, not invented UI. Upcoming chapter assets load before arrival.

## Frame 07 — Beyond the Trip
On returning to city/residential area, keep the same car and continuity. Show standalone expenses: coffee, birthday, groceries, rent and direct/group balances without creating a trip. Show standalone albums and conversations too. Proposed closing: “Your next trip. Your everyday life.” / “Together with Tripsil.” Both official store badges and direct links to features. Preserve user control and accessible non-3D route.

## Art direction / motion design
- Vehicle: licensed detailed blue crossover, realistic wheel assemblies, tread/sidewall, alloy spokes, brake hardware, wheel arch clearance, visible tyres from rear and front three-quarter angles; realistic glass, paint and body seams.
- World: believable daylight, one coherent sun direction, subtle depth haze, natural sky, layered foreground/midground/background, varied trees, grass and terrain. Avoid toy-like saturated plastic, repeated blob trees and primitive architecture.
- Wind: gentle coherent direction, different phase per instance, grass bends from roots, foliage/branch tips sway, trunks mostly stable. No entire tree wobble. Pause/reduce on low-power and reduced-motion paths.
- Road: clean asphalt with subtle real wear. No repetitive dark stripes or pre-painted vehicle trails. Normal cruising must not create skid marks; if a trail is explicitly needed for a later braking event, generate short subtle marks behind actual tyre contact points only, never ahead or in unused lanes.
- Motion: slow default cruise, smooth forward scroll boost that decays, no abrupt jumps, no camera shake, avoid exaggerated motion blur. Boards readable and content discoverable even if the visitor never scrolls.

## Reference hierarchy
1. Client brief in references/ (product and brand source of truth).
2. Current screenshots (layout and issues).
3. https://www.cartier.com/en-fr/intothewild#/ (interaction inspiration, not copied assets).
4. Need for Speed (visual aspiration only; no game assets).

The live local implementation and exact original animation timing are not available to the author; Claude must inspect the actual repository. NFS-level quality is an aspiration, not a guaranteed browser result.
