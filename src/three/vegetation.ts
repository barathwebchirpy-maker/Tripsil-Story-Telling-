import { BufferGeometry, CylinderGeometry, Euler, Matrix4, PlaneGeometry, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mulberry32 } from "./path";

/**
 * Procedural trees built like real-time game foliage: tapered trunk + branches
 * (wood) and many alpha-cut leaf/needle cards (foliage) whose normals point
 * outward from the crown, giving soft volumetric lighting.
 * Placeholders for licensed vegetation GLBs (see src/assets.ts).
 */

export interface TreeGeometry {
  wood: BufferGeometry;
  foliage: BufferGeometry;
}
export type Detail = "near" | "far";

const UP = new Vector3(0, 1, 0);
const _m = new Matrix4();
const _q = new Quaternion();

/** Tapered open cylinder from a to b. */
function limb(a: Vector3, b: Vector3, r0: number, r1: number, sides = 6) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const g = new CylinderGeometry(r1, r0, len, sides, 1, true);
  _q.setFromUnitVectors(UP, dir.normalize());
  _m.compose(a.clone().lerp(b, 0.5), _q, new Vector3(1, 1, 1));
  g.applyMatrix4(_m);
  // UVs kept for photographic bark (u around the limb, v along it; ~1 m per repeat).
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len);
  return g;
}

/**
 * A foliage card at `p`, oriented by `rotation`, with shading normal `n`.
 * Card height axis is the texture's v axis.
 */
function card(p: Vector3, rotation: Euler, w: number, h: number, n: Vector3) {
  const g = new PlaneGeometry(w, h);
  _m.makeRotationFromEuler(rotation).setPosition(p);
  g.applyMatrix4(_m);
  const normals = g.attributes.normal;
  for (let i = 0; i < normals.count; i++) normals.setXYZ(i, n.x, n.y, n.z);
  return g;
}

/** Euler that turns a +Z-facing card to face `dir`, with a roll. */
function facing(dir: Vector3, roll: number) {
  const m = new Matrix4().lookAt(new Vector3(), dir.clone().negate(), UP);
  const e = new Euler().setFromRotationMatrix(m);
  return new Euler(e.x, e.y, e.z + roll, e.order);
}

function randomDir(rnd: () => number, upBias = 0.25) {
  const v = new Vector3(rnd() * 2 - 1, rnd() * 2 - 1 + upBias, rnd() * 2 - 1);
  return v.lengthSq() < 1e-4 ? UP.clone() : v.normalize();
}

function merge(list: BufferGeometry[]) {
  const g = mergeGeometries(list)!;
  g.computeBoundingSphere();
  return g;
}

/* ---------- Species ---------- */

export function broadleaf(seed: number, detail: Detail): TreeGeometry {
  const rnd = mulberry32(seed);
  const wood: BufferGeometry[] = [];
  const foliage: BufferGeometry[] = [];
  const lean = new Vector3((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5);
  const top = new Vector3(0, 3.4, 0).add(lean);
  wood.push(limb(new Vector3(0, -0.2, 0), top, 0.3, 0.19, detail === "near" ? 8 : 5));

  const center = new Vector3(lean.x, 5.3, lean.z);
  const R = new Vector3(2.9 + rnd() * 0.5, 2.3 + rnd() * 0.4, 2.9 + rnd() * 0.5);

  if (detail === "near") {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + rnd() * 0.6;
      const start = new Vector3(0, 2.3 + rnd() * 1.2, 0).add(lean.clone().multiplyScalar(0.7));
      const dir = new Vector3(Math.cos(a) * 0.8, 0.55 + rnd() * 0.45, Math.sin(a) * 0.8).normalize();
      const end = start.clone().addScaledVector(dir, 1.8 + rnd() * 1.1);
      wood.push(limb(start, end, 0.11, 0.04, 5));
    }
  }

  const count = detail === "near" ? 78 : 16;
  const size = detail === "near" ? 1.7 : 3.4;
  for (let i = 0; i < count; i++) {
    const d = randomDir(rnd, 0.3);
    const shell = 0.55 + 0.45 * Math.sqrt(rnd());
    const p = center.clone().add(new Vector3(d.x * R.x, d.y * R.y, d.z * R.z).multiplyScalar(shell));
    const n = d.clone().add(new Vector3(0, 0.35, 0)).normalize();
    const rot = rnd() < 0.6 ? facing(d, rnd() * Math.PI * 2) : new Euler(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI);
    const s = size * (0.75 + rnd() * 0.5);
    foliage.push(card(p, rot, s, s, n));
  }
  return { wood: merge(wood), foliage: merge(foliage) };
}

export function conifer(seed: number, detail: Detail): TreeGeometry {
  const rnd = mulberry32(seed);
  const height = 9.5 + rnd() * 2;
  const wood = [limb(new Vector3(0, -0.2, 0), new Vector3(0, height, 0), 0.27, 0.04, detail === "near" ? 8 : 5)];
  const foliage: BufferGeometry[] = [];
  const levels = detail === "near" ? 11 : 5;
  for (let l = 0; l < levels; l++) {
    const k = l / (levels - 1);
    const y = 1.6 + k * (height - 2.2);
    const R = 2.5 * Math.pow(1 - k, 0.9) + 0.35;
    const branches = detail === "near" ? Math.max(4, Math.round(9 - k * 4)) : 4;
    for (let b = 0; b < branches; b++) {
      const a = (b / branches) * Math.PI * 2 + l * 0.7 + rnd() * 0.4;
      const radial = new Vector3(Math.cos(a), 0, Math.sin(a));
      const p = new Vector3(radial.x * R * 0.5, y, radial.z * R * 0.5);
      const n = radial.clone().add(new Vector3(0, 0.45, 0)).normalize();
      // Drooping horizontal spray: card length runs outward along the branch.
      const yaw = Math.atan2(radial.x, radial.z);
      const droop = -0.35 - rnd() * 0.2;
      foliage.push(card(p, new Euler(-Math.PI / 2 + droop, yaw, 0, "YXZ"), R * 0.75, R * 1.15, n));
      if (detail === "near" && rnd() < 0.6) foliage.push(card(p, new Euler(droop, yaw + Math.PI / 2, Math.PI / 2, "YXZ"), R * 0.5, R * 1.0, n));
    }
  }
  return { wood: merge(wood), foliage: merge(foliage) };
}

export function cypress(seed: number, detail: Detail): TreeGeometry {
  const rnd = mulberry32(seed);
  const height = 8 + rnd() * 2.5;
  const wood = [limb(new Vector3(0, -0.2, 0), new Vector3(0, 1.6, 0), 0.2, 0.14, 6)];
  const foliage: BufferGeometry[] = [];
  const count = detail === "near" ? 70 : 14;
  for (let i = 0; i < count; i++) {
    const k = rnd();
    const y = 0.9 + k * height;
    const r = (Math.sin(Math.PI * Math.pow(Math.min(k * 1.05, 1), 0.62)) * 0.95 + 0.1) * (0.6 + rnd() * 0.4);
    const a = rnd() * Math.PI * 2;
    const radial = new Vector3(Math.cos(a), 0, Math.sin(a));
    const p = new Vector3(radial.x * r, y, radial.z * r);
    const n = radial.clone().add(new Vector3(0, 0.25, 0)).normalize();
    const s = detail === "near" ? 1.5 + rnd() * 0.6 : 2.6;
    foliage.push(card(p, facing(radial, (rnd() - 0.5) * 0.6), s * 0.75, s * 1.4, n));
  }
  return { wood: merge(wood), foliage: merge(foliage) };
}

export function umbrellaPine(seed: number, detail: Detail): TreeGeometry {
  const rnd = mulberry32(seed);
  const lean = new Vector3((rnd() - 0.5) * 1.2, 0, (rnd() - 0.5) * 1.2);
  const top = new Vector3(0, 6.4, 0).add(lean);
  const wood = [limb(new Vector3(0, -0.2, 0), top, 0.32, 0.18, detail === "near" ? 8 : 5)];
  const center = top.clone().add(new Vector3(0, 1.1, 0));
  if (detail === "near") {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rnd();
      const end = center.clone().add(new Vector3(Math.cos(a) * 2.4, -0.2 + rnd() * 0.5, Math.sin(a) * 2.4));
      wood.push(limb(top.clone().add(new Vector3(0, -0.6, 0)), end, 0.12, 0.05, 5));
    }
  }
  const foliage: BufferGeometry[] = [];
  const count = detail === "near" ? 64 : 14;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 3.6;
    const p = center.clone().add(new Vector3(Math.cos(a) * r, (rnd() - 0.3) * 1.1 - (r / 3.6) * 0.5, Math.sin(a) * r));
    const n = new Vector3(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize();
    const s = detail === "near" ? 1.9 + rnd() * 0.6 : 3.8;
    foliage.push(card(p, new Euler(-Math.PI / 2 + (rnd() - 0.5) * 0.7, rnd() * Math.PI * 2, 0, "YXZ"), s, s, n));
  }
  return { wood: merge(wood), foliage: merge(foliage) };
}

export function shrub(seed: number) {
  const rnd = mulberry32(seed);
  const list: BufferGeometry[] = [];
  for (let i = 0; i < 14; i++) {
    const d = randomDir(rnd, 0.6);
    const p = new Vector3(d.x * 0.8, 0.55 + d.y * 0.45, d.z * 0.8);
    const n = d.clone().add(new Vector3(0, 0.5, 0)).normalize();
    list.push(card(p, facing(d, rnd() * 6.28), 1.1, 1.1, n));
  }
  return merge(list);
}

/** Three crossed blades quads; normals up so grass lights like the ground it grows from. */
export function grassClump() {
  const list: BufferGeometry[] = [];
  const n = new Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) {
    list.push(card(new Vector3(0, 0.34, 0), new Euler(0, (i / 3) * Math.PI, 0), 1.25, 0.72, n));
  }
  return merge(list);
}

/* ---------- Benchmark (photographic atlases) ---------- */

/**
 * Broadleaf for the CC0 leaf-spray atlas: more, smaller cards than the procedural version so
 * individual scanned leaves read at chase distance; crown shape varies per seed.
 */
export function photoBroadleaf(seed: number, detail: Detail = "near"): TreeGeometry {
  const far = detail === "far";
  const rnd = mulberry32(seed);
  const wood: BufferGeometry[] = [];
  const foliage: BufferGeometry[] = [];
  const lean = new Vector3((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6);
  const trunkH = 2.8 + rnd() * 1.2;
  const top = new Vector3(0, trunkH, 0).add(lean);
  wood.push(limb(new Vector3(0, -0.2, 0), top, 0.32, 0.2, far ? 5 : 9));
  const center = new Vector3(lean.x, trunkH + 2.1 + rnd() * 0.6, lean.z);
  const R = new Vector3(2.6 + rnd() * 0.9, 2.1 + rnd() * 0.6, 2.6 + rnd() * 0.9);
  for (let i = 0; i < (far ? 3 : 8); i++) {
    const a = (i / 8) * Math.PI * 2 + rnd() * 0.5;
    const start = new Vector3(0, trunkH * (0.65 + rnd() * 0.35), 0).add(lean.clone().multiplyScalar(0.8));
    const dir = new Vector3(Math.cos(a) * 0.8, 0.45 + rnd() * 0.5, Math.sin(a) * 0.8).normalize();
    const end = start.clone().addScaledVector(dir, 1.9 + rnd() * 1.3);
    wood.push(limb(start, end, 0.12, 0.035, far ? 4 : 6));
  }
  // Far LOD: ~1/3 of the cards at ~1.6x the size keeps the same crown silhouette and coverage.
  for (let i = 0; i < (far ? 40 : 118); i++) {
    const d = randomDir(rnd, 0.25);
    const shell = 0.5 + 0.5 * Math.sqrt(rnd());
    const p = center.clone().add(new Vector3(d.x * R.x, d.y * R.y, d.z * R.z).multiplyScalar(shell));
    const n = d.clone().add(new Vector3(0, 0.35, 0)).normalize();
    const rot = rnd() < 0.7 ? facing(d, rnd() * Math.PI * 2) : new Euler(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI);
    const s = (1.35 + rnd() * 0.75) * (far ? 1.6 : 1);
    foliage.push(card(p, rot, s, s, n));
  }
  return { wood: merge(wood), foliage: merge(foliage) };
}

/** Grass clump for the 2:1 CC0 grass atlas: three crossed cards, roots at y = 0. */
export function photoGrassClump() {
  const list: BufferGeometry[] = [];
  const n = new Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) list.push(card(new Vector3(0, 0.32, 0), new Euler(0, (i / 3) * Math.PI, 0), 1.3, 0.65, n));
  return merge(list);
}
