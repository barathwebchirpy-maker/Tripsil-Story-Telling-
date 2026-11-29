# Measured production results

## Final production Lighthouse check

Lighthouse 12.8.2 ran one fresh Chrome navigation per build and profile against the ordinary homepage on loopback, using the provided CPU/network speed. These single runs use Lighthouse's Total Blocking Time window. The three-pair experiment below separately reports blocking between first contentful paint and scene readiness.

| Profile | Metric | Baseline | Final | Change |
|---|---|---|---|---|
| desktop | FCP ms | 211 | 331 | 120 |
| desktop | LCP ms | 1308.4 | 511.5 | -796.9 |
| desktop | TBT ms | 2491 | 996 | -1495 |
| desktop | CLS | 0 | 0 | 0 |
| mobile | FCP ms | 161.5 | 187.1 | 25.6 |
| mobile | LCP ms | 3737.7 | 187.1 | -3550.6 |
| mobile | TBT ms | 1936 | 1342.7 | -593.3 |
| mobile | CLS | 0 | 0 | 0 |

Raw Lighthouse output for desktop [before](before/desktop/lighthouse.json) and [after](after/desktop/lighthouse.json), and mobile [before](before/mobile/lighthouse.json) and [after](after/mobile/lighthouse.json).

## Independent fresh-browser comparison

Every cold run below launches a new Chrome process and a clean browser context. A second navigation measures the warm HTTP cache in that same process. The original and refined production builds were served side by side from the same machine. Three pairs per build and device profile were run in alternating build order. The first table is the most representative of starting a new browser. The longer tables below also retain the original shared-process experiment.

| Profile / cache | Metric | Before median [min–max] | After median [min–max] | Δ median |
|---|---|---|---|---|
| desktop / cold | FCP ms | 268 [264–268] | 312 [276–324] | 44 |
| desktop / cold | LCP ms | 2268 [2260–2324] | 444 [440–464] | -1824 |
| desktop / cold | Scene-ready ms | 2625.6 [2574.8–2652.7] | 2890.6 [2871–2973.2] | 265 |
| desktop / cold | CTA enabled ms | 2190.4 [2162.3–2274.2] | 2988.9 [2980.3–3095.9] | 798.5 |
| desktop / cold | Blocking ms | 1866 [744–1909] | 1273 [1242–1293] | -593 |
| desktop / cold | RAF p95 ms | 55.8 [48.3–83.4] | 34.2 [28.4–34.7] | -21.6 |
| desktop / cold | Initial transfer KiB | 8670.6 [8670.6–8771.4] | 8595 [8595–8595] | -75.6 |
| desktop / warm | FCP ms | 1072 [844–1324] | 1112 [1096–1284] | 40 |
| desktop / warm | LCP ms | 3224 [2936–3440] | 1332 [1312–1508] | -1892 |
| desktop / warm | Scene-ready ms | 3070.6 [2797.9–3338.7] | 2936 [2873.7–3110.1] | -134.6 |
| desktop / warm | CTA enabled ms | 2444.7 [2196.9–2695.7] | 3053.1 [2879–3206.8] | 608.4 |
| desktop / warm | Blocking ms | 649 [614–651] | 507 [473–529] | -142 |
| desktop / warm | RAF p95 ms | 41.5 [41.4–48.2] | 34.7 [34.4–34.7] | -6.8 |
| desktop / warm | Initial transfer KiB | 9 [6.4–9] | 6.4 [6.4–6.4] | -2.6 |
| mobile / cold | FCP ms | 200 [192–204] | 204 [204–220] | 4 |
| mobile / cold | LCP ms | 1356 [1344–1360] | 204 [204–220] | -1152 |
| mobile / cold | Scene-ready ms | 2491.8 [2155.1–2502.5] | 2700.7 [2697.8–2773.3] | 208.9 |
| mobile / cold | CTA enabled ms | 2057.2 [2008.3–2072.1] | 2773.2 [2770.2–2856.1] | 716 |
| mobile / cold | Blocking ms | 689 [678–1731] | 1241 [1175–1344] | 552 |
| mobile / cold | RAF p95 ms | 14 [14–14] | 7.2 [7.2–7.2] | -6.8 |
| mobile / cold | Initial transfer KiB | 5402.3 [5331.8–5402.3] | 5331.8 [5331.8–5331.8] | -70.5 |
| mobile / warm | FCP ms | 892 [552–1120] | 716 [680–796] | -176 |
| mobile / warm | LCP ms | 2856 [2516–3100] | 716 [680–796] | -2140 |
| mobile / warm | Scene-ready ms | 2645.5 [2309.6–2829.7] | 2402.1 [2352.5–2422.8] | -243.4 |
| mobile / warm | CTA enabled ms | 2075.6 [1736.6–2277.7] | 2406.5 [2353.4–2500.9] | 330.9 |
| mobile / warm | Blocking ms | 493 [487–521] | 389 [388–462] | -104 |
| mobile / warm | RAF p95 ms | 14 [14–14] | 7.2 [7.2–7.3] | -6.8 |
| mobile / warm | Initial transfer KiB | 6.7 [6.4–6.7] | 6.4 [6.4–6.4] | -0.3 |

## Desktop

Chrome 158.0.8127.37, 1920 × 912 CSS px, device DPR 1. Three new browser contexts, each followed by a repeat navigation with the HTTP cache enabled. Production server on loopback, automatic quality, no artificial network or CPU throttling in these tables. Cold refers to the browser context HTTP cache. Driver, OS and browser-process caches were shared. A repeat navigation can include teardown of the previous GPU context.

### cold cache

| Metric | Before median [min–max] | After median [min–max] | Δ median |
|---|---|---|---|
| FCP (ms) | 368 [200–4972] | 160 [132–260] | -208 |
| Last observed lab LCP (ms) | 2764 [2464–7284] | 360 [348–380] | -2404 |
| Lab CLS | 0 [0–0] | 0 [0–0] | 0 |
| Scene and vehicle ready (ms) | 3577.2 [2299.8–7187.5] | 2011.8 [2008.2–2910.4] | -1565.4 |
| Enabled CTA observed (ms) | 2900.1 [2359.4–7255.8] | 2142.8 [2108.1–2994.3] | -757.3 |
| Intro complete (ms) | 2694.2 [2667.7–7382.1] | 2007 [1717.5–2010.8] | -687.2 |
| First three consecutive ≤34 ms frames after scene and CTA (ms) | 5679.2 [5177.8–10568.3] | 2628.9 [2184.5–3133.5] | -3050.3 |
| Long-task excess, FCP to scene (ms) | 700 [580–1389] | 611 [594–1273] | -89 |
| Main-thread tasks >50 ms, FCP to scene | 12 [9–12] | 9 [9–10] | -3 |
| Transferred resources completed by scene-ready (KiB) | 8773.8 [8773.8–8773.8] | 8595 [8595–8595] | -178.9 |
| Steady hero RAF p95 (ms) | 55.4 [48.5–76.3] | 28.4 [28.3–34.6] | -27 |
| Steady hero RAF p99 (ms) | 742.9 [729.3–1520.8] | 34.8 [34.7–34.9] | -708.1 |
| Steady hero intervals >50 ms | 7 [2–15] | 0 [0–0] | -7 |

### warm cache

| Metric | Before median [min–max] | After median [min–max] | Δ median |
|---|---|---|---|
| FCP (ms) | 2776 [2756–4252] | 1376 [1000–1428] | -1400 |
| Last observed lab LCP (ms) | 4956 [4844–6844] | 1588 [1164–1648] | -3368 |
| Lab CLS | 0 [0–0] | 0 [0–0] | 0 |
| Scene and vehicle ready (ms) | 4777 [4745.8–6682.2] | 3164.2 [2451.6–3219] | -1612.8 |
| Enabled CTA observed (ms) | 4862.2 [4738.2–6806.3] | 3223.7 [2455.5–3289] | -1638.5 |
| Intro complete (ms) | 5227.6 [5216.5–6811.6] | 3163.5 [2599.8–3218.3] | -2064.1 |
| First three consecutive ≤34 ms frames after scene and CTA (ms) | 8168.8 [5890–9945.3] | 3351.7 [3101.9–3647.7] | -4817.1 |
| Long-task excess, FCP to scene (ms) | 624 [500–931] | 504 [493–510] | -120 |
| Main-thread tasks >50 ms, FCP to scene | 9 [9–11] | 9 [8–9] | 0 |
| Transferred resources completed by scene-ready (KiB) | 9 [9–9] | 6.4 [6.4–6.4] | -2.6 |
| Steady hero RAF p95 (ms) | 76.4 [55.6–138.9] | 28.2 [28.1–29.5] | -48.2 |
| Steady hero RAF p99 (ms) | 701 [645.5–909.4] | 34.6 [34.5–34.7] | -666.4 |
| Steady hero intervals >50 ms | 5 [3–12] | 0 [0–0] | -5 |

### Seven first arrivals

Times are measured from the controller entering reveal. Pixel is the start of the blue pixel sequence, hold is its completed product composition. Drive includes exit from the previous stop. Values are milliseconds, with before → after.

| Board | Arrival → pixel | Arrival → hold | Drive p95 | Reveal p95 | Reveal p99 | Reveal frames >50 ms |
|---|---|---|---|---|---|---|
| meet | 1827.5 → 1792.1 | 5816.6 → 5744.7 | 166.5 → 55.1 | 104.2 → 62.3 | 173.1 → 104.2 | 19 → 11 |
| planner | 1795.8 → 1780.6 | 2244.7 → 2400.4 | 55.6 → 34.4 | 42.2 → 28.1 | 152.7 → 90.1 | 1 → 1 |
| organize | 1767.1 → 1775.2 | 2237.3 → 2406.1 | 41.5 → 28.2 | 34.8 → 28.1 | 41.9 → 48.4 | 0 → 0 |
| split | 1788.7 → 1779.8 | 2258.1 → 2390.6 | 34.8 → 34.7 | 34.8 → 28 | 173.5 → 97.2 | 1 → 1 |
| photos | 1779.9 → 1782.9 | 2230.3 → 2402.5 | 34.7 → 28.1 | 34.8 → 28.1 | 152.7 → 90.2 | 1 → 1 |
| chat | 1792 → 1771.8 | 2223.1 → 2384.6 | 34.9 → 28.3 | 28.2 → 28 | 41.9 → 41.7 | 0 → 0 |
| everyday | 1792.3 → 1769.3 | 2238.2 → 2388.7 | 34.6 → 28.1 | 34.8 → 28.1 | 76.5 → 103.8 | 1 → 1 |

All first, reverse and direct samples with event times, long tasks, frame intervals, geometry and computed gradients are in the [baseline](before/desktop/boards.json) and [final capture](after/desktop/boards.json).

### Hero clearance

Live orbit travel was 361.4°. The minimum observed gap over that orbit was 54.4 → 68.4 CSS px. Resize samples below include the measured live gap and a separate final projection through 360 directions using each mesh’s box.

| Size | Before live gap | After live gap | Final 360-direction minimum | Horizontal overflow |
|---|---|---|---|---|
| 1024 × 600 | -40.9 | 52.7 | 50.4 | no |
| 1280 × 720 | -6.2 | 40.2 | 37.5 | no |
| 1366 × 768 | 8.6 | 48.1 | 45.1 | no |
| 1440 × 900 | 57.8 | 69.6 | 65.9 | no |
| 1920 × 912 | 58.8 | 72.4 | 68.5 | no |

## Android Chrome emulation

Chrome 158.0.8127.37, 390 × 844 CSS px, device DPR 2. Three new browser contexts, each followed by a repeat navigation with the HTTP cache enabled. Production server on loopback, automatic quality, no artificial network or CPU throttling in these tables. Cold refers to the browser context HTTP cache. Driver, OS and browser-process caches were shared. A repeat navigation can include teardown of the previous GPU context.

### cold cache

| Metric | Before median [min–max] | After median [min–max] | Δ median |
|---|---|---|---|
| FCP (ms) | 280 [164–2780] | 204 [124–956] | -76 |
| Last observed lab LCP (ms) | 2852 [2304–4724] | 204 [124–956] | -2648 |
| Lab CLS | 0 [0–0] | 0 [0–0] | 0 |
| Scene and vehicle ready (ms) | 2952 [2716.8–4447.6] | 2350.1 [1809.1–2797.5] | -601.9 |
| Enabled CTA observed (ms) | 2460.6 [1806.3–4465.1] | 2427.2 [1887.6–2862] | -33.4 |
| Intro complete (ms) | 3339.7 [2646.3–5114] | 1830.4 [1808.2–2491.6] | -1509.3 |
| First three consecutive ≤34 ms frames after scene and CTA (ms) | 4631.9 [2861.9–4717.5] | 2455.1 [1922.1–2903.7] | -2176.8 |
| Long-task excess, FCP to scene (ms) | 1045 [405–2606] | 500 [462–1362] | -545 |
| Main-thread tasks >50 ms, FCP to scene | 8 [6–12] | 8 [8–10] | 0 |
| Transferred resources completed by scene-ready (KiB) | 5384.5 [5384.5–5404.8] | 5331.8 [5331.8–5331.8] | -52.7 |
| Steady hero RAF p95 (ms) | 20.8 [20.5–20.9] | 7.2 [7.2–7.2] | -13.6 |
| Steady hero RAF p99 (ms) | 55.4 [21–55.5] | 7.4 [7.3–7.4] | -48 |
| Steady hero intervals >50 ms | 2 [0–3] | 0 [0–0] | -2 |

### warm cache

| Metric | Before median [min–max] | After median [min–max] | Δ median |
|---|---|---|---|
| FCP (ms) | 3192 [1428–3524] | 1072 [552–1200] | -2120 |
| Last observed lab LCP (ms) | 5196 [4264–5496] | 1072 [552–1200] | -4124 |
| Lab CLS | 0 [0–0] | 0 [0–0] | 0 |
| Scene and vehicle ready (ms) | 4786.2 [4135.1–5157.1] | 2713.3 [2236.2–2802.5] | -2072.9 |
| Enabled CTA observed (ms) | 4841.1 [3122.4–5209.4] | 2718 [2237.2–2878.6] | -2123.1 |
| Intro complete (ms) | 5613.5 [4651.3–5942.5] | 2712.6 [2235.7–2801.9] | -2900.9 |
| First three consecutive ≤34 ms frames after scene and CTA (ms) | 4910.6 [4282.2–5264.7] | 2822.3 [2334.6–2899.4] | -2088.3 |
| Long-task excess, FCP to scene (ms) | 420 [360–1176] | 399 [369–403] | -21 |
| Main-thread tasks >50 ms, FCP to scene | 7 [7–10] | 7 [7–8] | 0 |
| Transferred resources completed by scene-ready (KiB) | 6.7 [6.7–6.7] | 6.4 [6.4–6.4] | -0.3 |
| Steady hero RAF p95 (ms) | 14.2 [14.2–14.3] | 7.2 [7.1–7.3] | -7 |
| Steady hero RAF p99 (ms) | 62.5 [20.9–90.3] | 7.3 [7.3–7.4] | -55.2 |
| Steady hero intervals >50 ms | 2 [1–3] | 0 [0–0] | -2 |

### Seven first arrivals

Times are measured from the controller entering reveal. Pixel is the start of the blue pixel sequence, hold is its completed product composition. Drive includes exit from the previous stop. Values are milliseconds, with before → after.

| Board | Arrival → pixel | Arrival → hold | Drive p95 | Reveal p95 | Reveal p99 | Reveal frames >50 ms |
|---|---|---|---|---|---|---|
| meet | 1810.2 → 1787.9 | 2961.3 → 2941.1 | 20.9 → 14.2 | 27.9 → 14.1 | 76.3 → 34.6 | 2 → 1 |
| planner | 1799.6 → 1786.3 | 2946 → 2931.8 | 21.1 → 14.1 | 14.6 → 13.8 | 27.6 → 14.1 | 0 → 0 |
| organize | 1801.1 → 1778.7 | 2953.7 → 2930.1 | 21.3 → 14 | 20.8 → 13.8 | 21 → 14 | 0 → 0 |
| split | 1794 → 1776.5 | 2945.6 → 2928.2 | 21.1 → 14 | 20.8 → 13.9 | 21.1 → 14 | 0 → 0 |
| photos | 1801.6 → 1774.6 | 2954.2 → 2925.8 | 27.7 → 13.9 | 20.8 → 7.3 | 21 → 14 | 1 → 0 |
| chat | 1789.5 → 1773.3 | 2938.3 → 2919 | 20.9 → 13.9 | 20.6 → 7.2 | 22.9 → 13.9 | 0 → 0 |
| everyday | 1797 → 1776 | 2943 → 2925.7 | 14.5 → 14 | 14.2 → 7.3 | 27.4 → 14 | 0 → 0 |

All first, reverse and direct samples with event times, long tasks, frame intervals, geometry and computed gradients are in the [baseline](before/mobile/boards.json) and [final capture](after/mobile/boards.json).

### Hero clearance

Live orbit travel was 361.5°. The minimum observed gap over that orbit was 113.9 → 126.8 CSS px. Resize samples below include the measured live gap and a separate final projection through 360 directions using each mesh’s box.

| Size | Before live gap | After live gap | Final 360-direction minimum | Horizontal overflow |
|---|---|---|---|---|
| 320 × 568 | 2.8 | 44.2 | 42.4 | no |
| 360 × 640 | 30.1 | 65.4 | 63.4 | no |
| 375 × 667 | 40.5 | 72.7 | 70.7 | no |
| 390 × 750 | 75.6 | 98.6 | 96.1 | no |
| 390 × 844 | 117.2 | 129.9 | 126.9 | no |
| 414 × 896 | 137.9 | 147.5 | 144 | no |
| 430 × 932 | 152.6 | 160.8 | 156.7 | no |
| 844 × 390 | 2.6 | 106.6 | 112.3 | no |
| 667 × 375 | 1.8 | 105.8 | 103.7 | no |
| 568 × 320 | -41.1 | 72.5 | 70.6 | no |
| 768 × 1024 | 214.5 | 217.4 | 196 | no |
| 820 × 1180 | 265.5 | 266.4 | 261.2 | no |

## Chrome trace

Separate traced desktop navigations through the first two stops. Sums are recorded CPU-event durations for these runs. Nested events can overlap. These values do not measure GPU execution time.

| Event | Before count / total ms | After count / total ms |
|---|---|---|
| EvaluateScript | 15 / 216.5 | 15 / 245.8 |
| v8.compile | 15 / 0.6 | 15 / 0.5 |
| Layout | 40 / 171.8 | 39 / 131.3 |
| UpdateLayoutTree | 581 / 297.7 | 678 / 239.4 |
| Paint | 2584 / 208.7 | 362 / 70.6 |
| PrePaint | 610 / 153.6 | 696 / 132.9 |

The raw per-load JSON includes the network waterfall, encoded and decoded response sizes, renderer program/texture/geometry counts, draw calls and triangles. The final captures also estimate CPU attribute-buffer bytes and uncompressed RGBA8 texture base levels. Actual per-pass GPU time, driver VRAM usage and field INP were unavailable. Long-task excess is a lab interval metric, not Lighthouse TBT or field INP.
