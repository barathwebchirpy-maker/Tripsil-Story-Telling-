import type { WidgetKind } from "@/journey/config";

/**
 * Production asset manifest.
 *
 * Every slot is `null` until a licensed asset is added under /public/assets and
 * its path is filled in here. While a slot is null the experience uses its
 * procedural placeholder, so the site always works. See public/assets/README.md
 * for specifications (formats, budgets, naming).
 *
 * Nothing here is downloaded automatically.
 *
 * Loader status:
 *   wired       logo, car (GLB + paint + wheel nodes), hdri, asphalt, terrain, cafe, appScreens
 *   spec only   trees, displayBoard — slots defined; loaders to be added when assets exist
 */

export interface CarAsset {
  /** GLB/glTF (Draco or Meshopt compressed), real-world metres, +Z forward, wheels at y = radius. */
  url: string;
  /** Mesh names whose material should be replaced by the brand-blue paint. */
  paintMeshes: string[];
  /** Wheel node names (spun around local X by the journey). Front wheels also steer. */
  wheels: { frontLeft: string; frontRight: string; rearLeft: string; rearRight: string };
  wheelRadius: number;
  scale?: number;
}

export interface PbrSet {
  color: string;
  normal: string;
  roughness: string;
  /** Size in metres one texture tile covers. */
  tileMeters: number;
}

export const ASSETS: {
  /** Official Tripsil logo (SVG preferred). */
  logo: { src: string; alt: string; aspect: number } | null;
  car: CarAsset | null;
  /** Equirectangular HDR environments for reflections/IBL (one per lighting mood). */
  hdri: { day: string; goldenHour: string } | null;
  asphalt: PbrSet | null;
  terrain: PbrSet | null;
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
  car: null,
  hdri: null,
  asphalt: null,
  terrain: null,
  trees: null,
  cafe: null,
  displayBoard: null,
  appScreens: {},
};
