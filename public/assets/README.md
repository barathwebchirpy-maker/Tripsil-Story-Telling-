# Production 3D asset slots

Drop licensed files here, then fill in the matching slot in `src/assets.ts` and add a row to `LICENSES.md`.
Until a slot is set, the site uses its procedural placeholder.

Only use assets with a verified licence (e.g. CC0 from Poly Haven / ambientCG, or purchased/commissioned with approval).
Never use extracted game assets, editorial-only or non-commercial models.

| Slot | Format | Budget | Status / notes |
|---|---|---|---|
| `logo` | SVG preferred | — | PNG supplied (official, confirm 2.0 + SVG). |
| `appScreens.<feature>` | PNG/WebP portrait ~1170×2532 | ≤ 250 KB each | **Missing.** Real Tripsil 2.0 screens: timeline, chat, expenses, split, photos, settle, everyday. |
| `car` | GLB (Draco / Meshopt / KTX2 — decoders self-hosted) | ≤ 4 MB, ≤ 150–200k tris | **Interim benchmark car** (CC-BY concept car, logos removed). Production car still to be chosen — see spec below. |
| `hdri.day` | `.hdr` equirect 1k–2k | ≤ 3 MB | ✅ Rural Asphalt Road 1k (CC0). Record `sunDirection` (brightest texel). |
| `asphalt`, `shoulder`, `terrain` | WebP/KTX2: colour, normal (OpenGL), ARM | 1–2k | ✅ Asphalt 04, Tarred Gravel, Grass Ground (CC0). Set `tileMeters`. |
| `vegetation` | RGBA card atlases + bark | ≤ 1 MB total | ✅ Stamped from CC0 scans (`tools/build_foliage_atlases.py`). Used on the benchmark stretch. |
| `trees.*` | GLB (alpha-cut foliage, LODs) | ≤ 20k tris | Loader not wired; Poly Haven trees are 0.3–17 M tris (offline only). |
| `cafe` | GLB | ≤ 6 MB | Loader wired; no CC0 roadside café found — commission. |
| `displayBoard` | GLB, screen mesh named `Screen` | ≤ 1 MB | Loader not wired yet. |

## Vehicle specification (for purchase or commission)

The pipeline (`src/three/vehicle.ts`) normalises axes/scale, rebuilds hub pivots and swaps materials, so a model
does not need to be authored exactly to our conventions — but it must contain the parts:

- Realistic generic crossover/hatchback, **unbranded** (no badges, no recognisable trade dress), real-world proportions (~4.4–4.7 m).
- Four **separate wheel groups** (rim, tyre with tread + sidewall, brake disc) plus separate **calipers** (named, so they steer but do not spin).
- Modelled **wheel arches with clearance**, separate glass meshes, head/tail light geometry with emissive-ready materials.
- Paint on its own material(s) (replaced by the brand-blue clear-coat), PBR textures ≤ 2k (KTX2 preferred).
- 120–200k triangles in the delivered LOD; simple interior acceptable (glass is tinted).
- Licence: royalty-free commercial web use, redistribution as part of a website allowed; written confirmation kept with the file.

Config example (`src/assets.ts`):

```ts
car: {
  url: "/assets/car/crossover.glb",
  length: 4.6,                       // optional uniform scale target
  wheels: { frontLeft: "Wheel_FL", frontRight: "Wheel_FR", rearLeft: "Wheel_RL", rearRight: "Wheel_RR" },
  wheelStaticPattern: "caliper",     // steer, don't spin
  paintMaterials: ["Body_Paint"],
  glassMaterials: ["Glass"],
}
```

Optimise any candidate with `node tools/optimize-vehicle.mjs <in.glb> public/assets/car/<name>.glb [textureDir] [stripEmissiveIndex]`
(Meshopt + WebP; simplifies only hidden parts). The runtime pipeline then merges static meshes by material
(e.g. 109 → 40 meshes) and rebuilds the wheel pivots.

Test any candidate locally with `/?debug&cam=front34|wheel|rear` framings; `/?debug&car=test` loads the dev-only
Khronos CarConcept (download it to `public/assets/dev/CarConcept.glb` from the Khronos glTF-Sample-Assets repo).
