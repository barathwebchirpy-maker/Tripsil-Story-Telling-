import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, MathUtils, Vector3 } from "three";
import { BENCHMARK_END, BOARD_OFFSET, ENV_BLEND, FEATURES } from "@/journey/config";

export const UP = new Vector3(0, 1, 0);

// Gentle, sweeping highway heading towards -Z, with natural rises and dips (≈ ±4 m).
const POINTS = Array.from({ length: 11 }, (_, i) => {
  const x = Math.sin(i * 0.8) * 20 + Math.sin(i * 0.33 + 1) * 9;
  const y = Math.sin(i * 0.62 + 0.4) * 3.2 + Math.sin(i * 1.37 + 2.1) * 1.1 - Math.sin(0.4) * 3.2 - Math.sin(2.1) * 1.1;
  return new Vector3(x, y, -i * 68);
});

export const roadCurve = new CatmullRomCurve3(POINTS, false, "centripetal");
export const ROAD_LENGTH = roadCurve.getLength();
export const ROAD_WIDTH = 8;

/** Portion of the curve the car travels (road continues before and after). */
export const U_START = 0.04;
export const U_END = 0.94;
export const TRAVEL_LENGTH = ROAD_LENGTH * (U_END - U_START);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Journey progress (0–1) → curve parameter u. */
export const journeyU = (p: number) => U_START + clamp01(p) * (U_END - U_START);

/** Forward direction including slope (for vehicle pitch). */
export function slopeTangent(u: number, out: Vector3) {
  return roadCurve.getTangentAt(clamp01(u), out).normalize();
}

/** Position (with road height), flat tangent and right-hand side vector at curve parameter u. No allocations. */
export function sampleFrame(u: number, pos: Vector3, tan: Vector3, side: Vector3) {
  const t = clamp01(u);
  roadCurve.getPointAt(t, pos);
  roadCurve.getTangentAt(t, tan);
  tan.y = 0;
  tan.normalize();
  side.crossVectors(tan, UP).normalize();
}

const _p = new Vector3();
const _t = new Vector3();
const _s = new Vector3();

/** World position at curve parameter u, offset sideways (positive = right). */
export function placeAt(u: number, lateral: number, out = new Vector3()) {
  sampleFrame(u, _p, _t, _s);
  return out.copy(_p).addScaledVector(_s, lateral);
}

/** Yaw that makes an object's local +Z face along `dir`. */
export const yawFacing = (dir: Vector3) => Math.atan2(dir.x, dir.z);

/** Yaw for an object at u whose front faces the road from the given side. */
export function facingRoad(u: number, sideSign: 1 | -1) {
  sampleFrame(u, _p, _t, _s);
  return yawFacing(_s.clone().multiplyScalar(-sideSign));
}

/* ---------- Distance to road (used by terrain + scattering) ---------- */

const LOOKUP_N = 2400;
const LX = new Float32Array(LOOKUP_N + 1);
const LY = new Float32Array(LOOKUP_N + 1);
const LZ = new Float32Array(LOOKUP_N + 1);
for (let i = 0; i <= LOOKUP_N; i++) {
  roadCurve.getPointAt(i / LOOKUP_N, _p);
  LX[i] = _p.x;
  LY[i] = _p.y;
  LZ[i] = _p.z;
}

/** Distance (horizontal) to the road centre line and the road height at the nearest point. */
export function roadNearest(x: number, z: number) {
  let lo = 0;
  let hi = LOOKUP_N;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (LZ[mid] > z) lo = mid;
    else hi = mid;
  }
  let best = Infinity;
  let bi = lo;
  const a = Math.max(0, lo - 60);
  const b = Math.min(LOOKUP_N, lo + 60);
  for (let i = a; i <= b; i += 2) {
    const dx = LX[i] - x;
    const dz = LZ[i] - z;
    const d = dx * dx + dz * dz;
    if (d < best) {
      best = d;
      bi = i;
    }
  }
  return { d: Math.sqrt(best), y: LY[bi] };
}

/** Approximate distance from (x, z) to the road centre line. Road z decreases monotonically. */
export function roadDistance(x: number, z: number) {
  let lo = 0;
  let hi = LOOKUP_N;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (LZ[mid] > z) lo = mid;
    else hi = mid;
  }
  let best = Infinity;
  const a = Math.max(0, lo - 60);
  const b = Math.min(LOOKUP_N, lo + 60);
  for (let i = a; i <= b; i += 2) {
    const dx = LX[i] - x;
    const dz = LZ[i] - z;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  // Beyond the ends of the road, measure to the end points.
  return Math.sqrt(best);
}

/* ---------- Geometry builders ---------- */

/** Flat strip following the road, `lateral` from centre, `width` wide, at height y. */
export function createRibbon(lateral: number, width: number, y: number, segments = 1400, u0 = 0, u1 = 1) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pos = new Vector3();
  const tan = new Vector3();
  const side = new Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = u0 + (u1 - u0) * (i / segments);
    sampleFrame(u, pos, tan, side);
    const l = pos.clone().addScaledVector(side, lateral - width / 2);
    const r = pos.clone().addScaledVector(side, lateral + width / 2);
    positions.push(l.x, pos.y + y, l.z, r.x, pos.y + y, r.z);
    normals.push(0, 1, 0, 0, 1, 0);
    const v = (u * ROAD_LENGTH) / width;
    uvs.push(0, v, 1, v);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

/** Vertical strip following the road (guardrails). Double-sided material recommended. */
export function createWall(lateral: number, y0: number, y1: number, u0: number, u1: number, segments = 400) {
  const positions: number[] = [];
  const indices: number[] = [];
  const pos = new Vector3();
  const tan = new Vector3();
  const side = new Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = u0 + (u1 - u0) * (i / segments);
    sampleFrame(u, pos, tan, side);
    pos.addScaledVector(side, lateral);
    positions.push(pos.x, pos.y + y0, pos.z, pos.x, pos.y + y1, pos.z);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** 0 = open highway, 1 = roadside café. */
export const environmentMix = (p: number) => MathUtils.smoothstep(p, ENV_BLEND[0], ENV_BLEND[1]);

export interface BoardPlacement {
  position: Vector3;
  /** Direction the board's face points. */
  normal: Vector3;
  rotationY: number;
}

/** Boards sit beside the road and angle towards the approaching car. */
export const BOARD_PLACEMENTS: Record<string, BoardPlacement> = Object.fromEntries(
  FEATURES.map((f) => {
    const u = journeyU(f.t);
    const pos = new Vector3();
    const tan = new Vector3();
    const side = new Vector3();
    sampleFrame(u, pos, tan, side);
    const sign = f.side === "right" ? 1 : -1;
    const position = pos.clone().addScaledVector(side, sign * BOARD_OFFSET);
    const normal = tan
      .clone()
      .multiplyScalar(-0.78)
      .addScaledVector(side, -sign * 0.62)
      .normalize();
    return [f.id, { position, normal, rotationY: yawFacing(normal) }];
  }),
);

/** Deterministic PRNG so scenery is identical on every load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** True when (x, z) is within r metres of a feature board (keeps boards clear of vegetation). */
export function nearBoard(x: number, z: number, r = 9) {
  for (const b of Object.values(BOARD_PLACEMENTS)) {
    if ((b.position.x - x) ** 2 + (b.position.z - z) ** 2 < r * r) return true;
  }
  return false;
}

/** Curve range of the Stage B visual benchmark stretch (includes the road before the start). */
export const BENCHMARK_U: [number, number] = [-0.05, journeyU(BENCHMARK_END)];
export const inBenchmark = (u: number) => u >= BENCHMARK_U[0] && u <= BENCHMARK_U[1];

/**
 * 1 inside the benchmark stretch, easing to 0 over ~28 m at its far end. The upgraded and
 * older vegetation are cross-faded with it (by a stable per-position hash) so there is no
 * visible boundary between them.
 */
const FADE_U = 28 / ROAD_LENGTH;
export function benchmarkWeight(u: number) {
  if (u < BENCHMARK_U[0]) return 0;
  return 1 - MathUtils.smoothstep(u, BENCHMARK_U[1] - FADE_U, BENCHMARK_U[1] + FADE_U * 0.25);
}
export const BENCHMARK_FADE_END = BENCHMARK_U[1] + FADE_U * 0.25;

/** Stable 0–1 hash of a ground position (independent of scatter order). */
export function posHash(x: number, z: number, salt = 0) {
  const h = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return h - Math.floor(h);
}
