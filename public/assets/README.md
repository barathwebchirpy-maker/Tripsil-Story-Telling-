# Production 3D asset slots

Drop licensed files here, then fill in the matching slot in `src/assets.ts`.
Until a slot is set, the site uses its procedural placeholder.

Only use assets with a verified licence (e.g. CC0 from Poly Haven / ambientCG, or purchased/commissioned with approval).
Never use extracted game assets.

| Slot | Format | Budget | Notes |
|---|---|---|---|
| `logo` | SVG | — | Official Tripsil logo. |
| `appScreens.<feature>` | PNG/WebP portrait ~1170×2532 | ≤ 250 KB each | Real Tripsil app screens: timeline, chat, expenses, split, photos, settle, everyday. |
| `car` | GLB (Draco/Meshopt) | ≤ 4 MB, ≤ 150k tris | Metres, +Z forward, origin at ground centre. Name the body paint meshes (listed in `paintMeshes`) and the four wheel nodes (pivot at hub). |
| `hdri.day` / `hdri.goldenHour` | `.hdr` equirect, 2k | ≤ 3 MB each | Outdoor, clear sky / golden hour. |
| `asphalt` | KTX2 or JPG/PNG: color, normal (OpenGL), roughness | 2k | Set `tileMeters` (e.g. 4). |
| `terrain` | as above | 2k | Grass/soil blend, `tileMeters` ≈ 8. |
| `cafe` | GLB | ≤ 6 MB | Modelled with local +Z facing the road, origin at ground level, metres. |
| `trees.*` | GLB (single mesh each, alpha-cut foliage) | ≤ 20k tris | Loader not wired yet. |
| `displayBoard` | GLB, screen mesh named `Screen` | ≤ 1 MB | Loader not wired yet. |
