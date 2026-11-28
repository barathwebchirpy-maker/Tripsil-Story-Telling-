import type { WidgetKind } from "@/journey/config";

/**
 * Production asset manifest.
 *
 * A slot is `null` until a licensed asset is added under /public/assets and its
 * path is filled in here. While a slot is null the experience uses its procedural
 * placeholder, so the site always works. Specs: public/assets/README.md.
 * Source + licence of every shipped file: public/assets/LICENSES.md.
 *
 * Nothing here is downloaded at runtime from third-party hosts (decoders are
 * self-hosted under /public/decoders).
 *
 * Loader status:
 *   wired       logo, car (GLB pipeline: axis/scale normalisation, hub pivots, paint/glass overrides),
 *               hdri, asphalt, shoulder, terrain, vegetation atlases (benchmark stretch), cafe, appScreens
 *   spec only   trees (GLB), displayBoard — slots defined; loaders to be added when assets exist
 */

export type Axis = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";

export interface CarAsset {
  /** GLB/glTF (Draco, Meshopt or KTX2 supported). */
  url: string;
  /** Optional phone LOD (same node names), used on mobile devices. */
  liteUrl?: string;
  /**
   * Up / forward axes of the LOADED glTF scene (after its own node transforms). Defaults +Y / +Z.
   * The pipeline rotates the model to three.js +Y up, +Z forward.
   */
  upAxis?: Axis;
  forwardAxis?: Axis;
  /** Target overall length in metres (model is uniformly scaled to it). Omit to keep the model's own units. */
  length?: number;
  /** Wheel group/node names. Front wheels also steer. Pivots are rebuilt at each hub centre automatically. */
  wheels: { frontLeft: string; frontRight: string; rearLeft: string; rearRight: string };
  /** Mesh-name pattern (case-insensitive) for wheel parts that steer but must not spin, e.g. calipers. */
  wheelStaticPattern?: string;
  /** Material names (or mesh names) whose material becomes the brand-blue clear-coat paint. */
  paintMaterials?: string[];
  paintMeshes?: string[];
  /** Material names replaced by the shared automotive glass (avoids costly transmission passes). */
  glassMaterials?: string[];
  /** Brake/tail-light material names (emissive). Brightened from the vehicle's measured deceleration. */
  brakeLightMaterials?: string[];
  /** Optional override; otherwise measured from the tyre bounds. */
  wheelRadius?: number;
}

export interface PbrSet {
  color: string;
  /** Optional lower-resolution colour map for phones. */
  colorLite?: string;
  normal: string;
  /** ARM (AO, roughness, metalness in R, G, B) or a plain roughness map (read from G). Optional. */
  roughness?: string;
  /** Size in metres one texture tile covers. */
  tileMeters: number;
}

export interface VegetationAtlases {
  /** Broadleaf branch spray card (RGBA, branch base at the bottom). */
  leafSpray: string;
  /** Rooted grass clump card (RGBA, roots at the bottom). */
  grassClump: string;
  /** Optional drier/denser second grass variant (breaks repetition). */
  grassClumpB?: string;
  shrubSpray: string;
  bark: { color: string; normal: string };
}

export const ASSETS: {
  /** Official Tripsil logo (SVG preferred). */
  logo: { src: string; alt: string; aspect: number } | null;
  car: CarAsset | null;
  /** Equirectangular HDR environment for image-based lighting and reflections. */
  hdri: { day: string; /** Phones: half-resolution derivative (tools/optimize-hdri.mjs). */ dayLite?: string; /** Sun direction measured in the source HDRI (reference; the scene sun is art-directed in config.ts). */ sunDirection: [number, number, number] } | null;
  asphalt: PbrSet | null;
  shoulder: PbrSet | null;
  terrain: PbrSet | null;
  vegetation: VegetationAtlases | null;
  /** Vegetation GLBs (instanced). */
  trees: { broadleaf: string; conifer: string; cypress: string; umbrellaPine: string } | null;
  /** Café/pavilion GLB placed at the café plot (local +Z facing the road). */
  cafe: string | null;
  /** Roadside display GLB (screen mesh named "Screen"). */
  displayBoard: string | null;
  /** Real Tripsil app screenshots shown on each feature board (portrait PNG/WebP, ~1170×2532). */
  appScreens: Partial<Record<WidgetKind, string>>;
} = {
  logo: { src: "/assets/logo/tripsil-logo.png", alt: "Tripsil", aspect: 453 / 192 },
  // INTERIM BENCHMARK VEHICLE — not the final Tripsil car (2-seat concept body). Khronos "CarConcept",
  // CC-BY 4.0 (Eric Chadwick / Darmstadt Graphics Group; based on a CC0 model by Unity Fan). Khronos and
  // 3D Commerce logos removed, optimised with tools/optimize-vehicle.mjs. Attribution required — LICENSES.md.
  car: {
    url: "/assets/car/benchmark-concept.glb",
    liteUrl: "/assets/car/benchmark-concept-lite.glb",
    length: 4.6,
    wheels: { frontLeft: "WheelFrontL", frontRight: "WheelFrontR", rearLeft: "WheelRearL", rearRight: "WheelRearR" },
    wheelStaticPattern: "brakepad|caliper",
    paintMaterials: ["Paint 1 Carmine", "Paint 2 Carmine"],
    glassMaterials: ["Glass"],
    brakeLightMaterials: ["Brakelight"],
  },
  // CC0, Poly Haven "Spaichingen Hill" (1k, Andreas Mischok) — late-afternoon sun at 12.8° elevation, blue sky.
  // Sun direction = luminance-weighted centroid of the sun disc. (Previous midday HDRI: rural_asphalt_road_1k.hdr.)
  // The image-based fill uses a copy with the sun disc clamped to 6× median sky luminance: the shadow-casting
  // directional light supplies the sun, so shadows are not washed out by unshadowed sunlight from the IBL.
  // Stage 8: lossless run-length re-encode of the original (identical pixels, 2.0 → 1.5 MB); phones use
  // the half-resolution derivative (0.38 MB). Originals kept; see tools/optimize-hdri.mjs.
  hdri: { day: "/assets/env/hdri/spaichingen_hill_1k_nosun-rle.hdr", dayLite: "/assets/env/hdri/spaichingen_hill_1k_nosun-512-rle.hdr", sunDirection: [0.788, 0.222, 0.574] },
  // CC0, Poly Haven "Asphalt 04" (4.04 m tile).
  asphalt: {
    color: "/assets/env/road/asphalt_04_color.webp",
    colorLite: "/assets/env/road/asphalt_04_color_1k.webp",
    normal: "/assets/env/road/asphalt_04_normal.webp",
    roughness: "/assets/env/road/asphalt_04_arm.webp",
    tileMeters: 4.04,
  },
  // CC0, Poly Haven "Tarred Gravel" (2.2 m tile) — gravel shoulders.
  shoulder: {
    color: "/assets/env/road/tarred_gravel_color.webp",
    normal: "/assets/env/road/tarred_gravel_normal.webp",
    roughness: "/assets/env/road/tarred_gravel_arm.webp",
    tileMeters: 2.2,
  },
  // CC0, Poly Haven "Grass Ground" (2.51 m tile).
  terrain: {
    color: "/assets/env/terrain/grass_ground_color.webp",
    normal: "/assets/env/terrain/grass_ground_normal.webp",
    tileMeters: 2.51,
  },
  // Card atlases stamped from CC0 Poly Haven scans (island_tree_02, grass_medium_02, shrub_03) + bark_brown_02.
  vegetation: {
    leafSpray: "/assets/env/vegetation/leaf_spray.webp",
    grassClump: "/assets/env/vegetation/grass_clump.webp",
    grassClumpB: "/assets/env/vegetation/grass_clump_b.webp",
    shrubSpray: "/assets/env/vegetation/shrub_spray.webp",
    bark: { color: "/assets/env/vegetation/bark_brown_02_color.webp", normal: "/assets/env/vegetation/bark_brown_02_normal.webp" },
  },
  trees: null,
  cafe: null,
  displayBoard: null,
  appScreens: {},
};

/**
 * Pipeline test vehicle — DEV ONLY, never shipped (file is git-ignored).
 * Khronos glTF Sample Assets "CarConcept" (CC-BY 4.0, Eric Chadwick / DGG, based on a CC0 model by Unity Fan;
 * contains Khronos logos). Enabled with /?debug&car=test to validate loading, axis normalisation, hub pivots
 * and material overrides on a real GLB. Download: see public/assets/README.md.
 */
export const DEV_TEST_CAR: CarAsset = {
  url: "/assets/dev/CarConcept.glb",
  // Its root node already converts Z-up → Y-up, so the loaded scene is standard +Y up / +Z forward.
  length: 4.6,
  wheels: { frontLeft: "WheelFrontL", frontRight: "WheelFrontR", rearLeft: "WheelRearL", rearRight: "WheelRearR" },
  wheelStaticPattern: "brakepad|caliper",
  paintMaterials: ["Paint 1 Carmine", "Paint 2 Carmine"],
  glassMaterials: ["Glass"],
  brakeLightMaterials: ["Brakelight"],
};
