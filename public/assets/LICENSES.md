# Asset source & licence record

Every third-party file shipped under `public/` is listed here. Add a row **before** wiring a new asset in `src/assets.ts`.
Rule: CC0 or approved commercial licences only. No editorial-only, non-commercial or unverified assets; no extracted game assets.

## Shipped (R3 Stage B, downloaded 2026-11-27)

All from **Poly Haven** — licence **CC0 1.0 Universal** (public domain, commercial use allowed, no attribution required; see https://polyhaven.com/license and https://polyhaven.com/faq). Credits are recorded anyway.

| Shipped file(s) | Source asset | Authors | Source resolution → shipped | Size |
|---|---|---|---|---|
| `env/hdri/spaichingen_hill_1k_nosun.hdr` | [Spaichingen Hill](https://polyhaven.com/a/spaichingen_hill) (HDRI, late afternoon) | Andreas Mischok | 1k .hdr; sun disc clamped to 6× median sky luminance (the shadow-casting directional light provides the sun); stored uncompressed | 2.10 MB |
| `env/road/asphalt_04_{color,color_1k,normal,arm}.webp` | [Asphalt 04](https://polyhaven.com/a/asphalt_04) (4.04 m tile) | Jenelle van Heerden, Sergej Majboroda | 2k JPG → colour 2k WebP q82 (desktop) / 1k (phones), normal 1k q88, ARM 1k q85 | 1.37 / 0.28 + 0.32 + 0.02 MB |
| `env/road/tarred_gravel_{color,normal,arm}.webp` | [Tarred Gravel](https://polyhaven.com/a/tarred_gravel) (2.2 m tile) — road shoulders | Dimitrios Savva | 1k JPG → 1k / 1k / 512 WebP | 0.13 + 0.30 + 0.07 MB |
| `env/terrain/grass_ground_{color,normal}.webp` | [Grass Ground](https://polyhaven.com/a/grass_ground) (2.51 m tile) | Charlotte Baglioni | 2k JPG → 1k WebP | 0.19 + 0.51 MB |
| `env/vegetation/bark_brown_02_{color,normal}.webp` | [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | Rob Tuytel | 1k JPG → 512 WebP | 0.08 + 0.11 MB |
| `env/vegetation/leaf_spray.webp` | **Derived** from [Island Tree 02](https://polyhaven.com/a/island_tree_02) `leaves_diff` + `leaves_alpha` (1k) | Rob Tuytel, Rico Cilliers | individual scanned leaves stamped into a branch-spray card, 1024² RGBA WebP | 0.08 MB |
| `env/vegetation/grass_clump.webp` | **Derived** from [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) `Diffuse` + `Alpha` (1k) | Rico Cilliers | scanned blades stamped into a rooted clump card, 1024×512 RGBA WebP | 0.20 MB |
| `env/vegetation/grass_clump_b.webp` | **Derived** from [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) (drier, denser variant) | Rico Cilliers | stamped clump card, 1024×512 RGBA WebP | 0.21 MB |
| `env/vegetation/shrub_spray.webp` | **Derived** from [Shrub 03](https://polyhaven.com/a/shrub_03) `Diffuse` + `Alpha` (1k) | Rico Cilliers | scanned leaves stamped into a round spray card, 512² RGBA WebP | 0.05 MB |

Derived atlases are reproducible with `tools/build_foliage_atlases.py <download_dir> <out_dir>` (Pillow only; deterministic seeds).

**Total shipped environment assets: 5.9 MB** (incl. 1k phone road colour) (measured transfer on first load: 5.4 MB including JS/fonts).

## Interim benchmark vehicle (shipped while no production car is licensed)

| Shipped file | Source | Licence | Changes | Size |
|---|---|---|---|---|
| `car/benchmark-concept.glb` (desktop) and `car/benchmark-concept-lite.glb` (phones: ~100k tris, half-res textures, 2.1 MB) | [Khronos glTF Sample Assets — CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), itself based on [FREE Concept Car 004](https://sketchfab.com/3d-models/free-concept-car-004-public-domain-cc0-4cba124633eb494eadc3bb0c4660ad7e) by Unity Fan (CC0) | **CC-BY 4.0** — model and textures © 2024 Eric Chadwick / Darmstadt Graphics Group GmbH. **Attribution required** | Khronos and 3D Commerce logos (trademarks, not covered by CC-BY) removed from the licence plate and tyre sidewalls and stripped from emissive slots; material variants/iridescence removed; small interior parts simplified; WebP textures; Meshopt-compressed (`tools/optimize-vehicle.mjs`). 213k → 173k triangles, 11.8 → 3.3 MB | 3.29 MB |

**Public attribution:** done — the `/credits` page (`src/app/credits/page.tsx`, data in `src/credits.ts`) lists creator, source URL, licence + version and modifications for every asset; it is linked from the journey's closing card and from the screen-reader feature list. Keep `src/credits.ts` and this file in sync. Superseded and no longer shipped: Poly Haven "Rural Asphalt Road" HDRI (CC0, Alexander Scholten).

### Candidate production vehicle under evaluation (not shipped)

| Asset | Source | Licence | Status |
|---|---|---|---|
| "Car Generic Hatchback GameReady with interior" by zerohitbox7 (Kinetic Vehicles) | https://sketchfab.com/3d-models/car-generic-hatchback-gameready-with-interior-9d21deaa0174412283965baf323133a1 | Sketchfab **Free Standard** (= Sketchfab Standard licence terms, https://sketchfab.com/licenses): commercial use and modification allowed, no attribution required | **Open question before launch:** §2.2(b)/(h) and §12 prohibit making the model extractable as a stand-alone file — any GLB served to browsers can be saved. Obtain the author's written confirmation for real-time web use (or legal sign-off), and post site terms prohibiting stand-alone reuse (§2.7). Trade-dress/design clearance is the licensee's responsibility (§4). |

## Build tools (dev dependencies, not shipped)

| Package | Licence | Use |
|---|---|---|
| `@gltf-transform/core`, `/extensions`, `/functions` | MIT | `tools/optimize-vehicle.mjs` |
| `meshoptimizer` | MIT | geometry compression + simplification |

## Self-hosted libraries (not third-party art)

| Path | Source | Licence |
|---|---|---|
| `/decoders/draco/*` | three.js `examples/jsm/libs/draco/gltf` (Google Draco decoder) | Apache-2.0 |
| `/decoders/basis/*` | three.js `examples/jsm/libs/basis` (Basis Universal transcoder) | Apache-2.0 |

## Dev-only (git-ignored, never shipped)

| Path | Source | Licence | Notes |
|---|---|---|---|
| `dev/CarConcept.glb` (source for `car/benchmark-concept.glb`) | [Khronos glTF Sample Assets — CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) | CC-BY 4.0 (Eric Chadwick / Darmstadt Graphics Group), based on a CC0 model by Unity Fan; **contains Khronos logos (trademark)** | Used only with `/?debug&car=test` to validate the vehicle pipeline. Not a production candidate (sports-car body, logos). |

## Official brand assets

| Path | Source | Status |
|---|---|---|
| `logo/tripsil-logo.png` | Supplied by the client (`Tripsil Logo/Tripsil Logo.png`), cropped/resized only | Official — SVG version and final 2.0 confirmation pending |
