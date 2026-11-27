import { MathUtils } from "three";
import { CAFE_LATERAL, CAFE_T } from "@/journey/config";
import { fbm2 } from "./noise";
import { journeyU, placeAt, roadNearest } from "./path";

const CAFE = placeAt(journeyU(CAFE_T), CAFE_LATERAL);
const ss = MathUtils.smoothstep;

/**
 * Terrain height field: flat road corridor, rolling meadows beside it,
 * and ridges in the distance for atmospheric depth.
 */
export function heightAt(x: number, z: number) {
  const { d, y: roadY } = roadNearest(x, z);
  const near = ss(d, 13, 50);
  const far = ss(d, 90, 340);

  // Ground follows the road's rises and dips, then blends into natural relief.
  let relief = near * (fbm2(x * 0.016 + 3.1, z * 0.016 - 7.4, 4) - 0.38) * 13;
  relief += far * (fbm2(x * 0.0055 - 1.7, z * 0.0055 + 4.2, 5) * 150 - 18);
  relief = Math.max(relief, -1.2);
  let h = roadY * (1 - far * 0.85) + relief;

  // Flatten the café plot to the road level beside it.
  const dc = Math.hypot(x - CAFE.x, z - CAFE.z);
  const plot = ss(dc, 26, 52);
  h = CAFE.y + (h - CAFE.y) * plot;

  // Sit just below the road surface along the corridor (soft verge).
  h -= (1 - ss(d, 6, 14)) * 0.28;
  return h;
}

/** Brightness variation for terrain vertex colours (meadow patches, drier verges). */
export function groundTone(x: number, z: number, height: number) {
  const n = fbm2(x * 0.03 + 11, z * 0.03 - 5, 3);
  const m = fbm2(x * 0.11, z * 0.11, 2);
  let t = 0.74 + n * 0.46 + (m - 0.5) * 0.14;
  t *= 1 - Math.min(Math.max(height, 0) / 160, 1) * 0.28; // forested ridges read darker
  return t;
}
