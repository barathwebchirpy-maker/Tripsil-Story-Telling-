import { Box3, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Quaternion, Vector3, type Material, type Object3D } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Axis, CarAsset } from "@/assets";

/**
 * Production vehicle pipeline (client-only).
 *
 * Takes any licensed car GLB and makes it behave like the placeholder:
 *   1. Axis normalisation — model's own up/forward → three.js +Y up, +Z forward.
 *   2. Scale to a target length; centre between the axles; tyres resting on y = 0.
 *   3. Wheel rigs — for each wheel a STEER pivot (rotates about Y) and a SPIN pivot (rotates about X),
 *      both placed at the measured hub centre. Rim/tyre/disc meshes are re-parented to the spin pivot,
 *      calipers (wheelStaticPattern) to the steer pivot only. This fixes models whose wheel nodes sit at
 *      the model origin, and never overwrites a wheel's authored rest rotation.
 *   4. Material overrides — brand paint and shared glass by material or mesh name.
 */

export interface WheelRig {
  steer: Group;
  spin: Group;
  front: boolean;
}

export interface PreparedVehicle {
  root: Group;
  wheels: WheelRig[];
  /** Tyre radius in metres after scaling (measured unless overridden). */
  wheelRadius: number;
  /** Total triangles (for the performance report). */
  triangles: number;
  /** Diagnostics: oriented size before scaling, and the applied scale. */
  measured: { size: [number, number, number]; scale: number };
  /** Diagnostics: mesh (draw) count before / after static merging. */
  meshes?: { before: number; after: number };
}

const AXES: Record<Axis, Vector3> = {
  "+x": new Vector3(1, 0, 0),
  "-x": new Vector3(-1, 0, 0),
  "+y": new Vector3(0, 1, 0),
  "-y": new Vector3(0, -1, 0),
  "+z": new Vector3(0, 0, 1),
  "-z": new Vector3(0, 0, -1),
};

/** Rotation taking the model's (up, forward) basis onto three.js (+Y, +Z). */
function basisRotation(up: Axis, forward: Axis) {
  const u = AXES[up];
  const f = AXES[forward];
  const r = new Vector3().crossVectors(u, f); // model "left/right" axis
  // Rows map model axes to world: world = M * model, with M rows (r, u, f) → (X, Y, Z).
  const m = new Matrix4().set(r.x, r.y, r.z, 0, u.x, u.y, u.z, 0, f.x, f.y, f.z, 0, 0, 0, 0, 1);
  return new Quaternion().setFromRotationMatrix(m);
}

/** Vertex-exact bounds (no AABB inflation from rotated nodes), optionally filtered by mesh. */
function meshBounds(obj: Object3D, filter?: (m: Mesh) => boolean) {
  const box = new Box3();
  const v = new Vector3();
  obj.updateWorldMatrix(true, true);
  obj.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || (filter && !filter(m))) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  });
  return box;
}

/** Largest distance of any wheel vertex from the axle (X axis through the hub): the true tyre radius. */
function radialExtent(obj: Object3D, hub: Vector3, filter: (m: Mesh) => boolean) {
  let r = 0;
  const v = new Vector3();
  obj.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !filter(m)) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      r = Math.max(r, Math.hypot(v.y - hub.y, v.z - hub.z));
    }
  });
  return r;
}


export function prepareVehicle(
  source: Object3D,
  spec: CarAsset,
  materials: { paint: Material; glass: Material },
): PreparedVehicle {
  const model = source.clone(true);
  const root = new Group();
  root.name = "VehicleRoot";
  const oriented = new Group();
  oriented.quaternion.copy(basisRotation(spec.upAxis ?? "+y", spec.forwardAxis ?? "+z"));
  oriented.add(model);
  root.add(oriented);
  root.updateWorldMatrix(true, true);

  // Scale to target length (Z extent after orientation).
  const full = meshBounds(root);
  const size = full.getSize(new Vector3());
  const s = spec.length ? spec.length / size.z : 1;
  oriented.scale.setScalar(s);
  root.updateWorldMatrix(true, true);

  // Materials, shadows, triangle count.
  const paintMat = new Set(spec.paintMaterials ?? []);
  const paintMesh = new Set(spec.paintMeshes ?? []);
  const glassMat = new Set(spec.glassMaterials ?? []);
  let triangles = 0;
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    const idx = m.geometry.index;
    triangles += (idx ? idx.count : m.geometry.attributes.position.count) / 3;
    const swap = (mat: Material) =>
      paintMat.has(mat.name) || paintMesh.has(m.name) ? materials.paint : glassMat.has(mat.name) ? materials.glass : mat;
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });

  // Wheel rigs at the measured hub centres.
  const staticRe = spec.wheelStaticPattern ? new RegExp(spec.wheelStaticPattern, "i") : null;
  const order: [keyof CarAsset["wheels"], boolean][] = [
    ["frontLeft", true],
    ["frontRight", true],
    ["rearLeft", false],
    ["rearRight", false],
  ];
  const wheels: WheelRig[] = [];
  let radius = 0;
  let minTyreY = Infinity;
  const hubs: Vector3[] = [];
  for (const [key, front] of order) {
    const node = model.getObjectByName(spec.wheels[key]);
    if (!node) {
      console.warn(`[vehicle] wheel node "${spec.wheels[key]}" not found`);
      continue;
    }
    const rotating = (m: Mesh) => !(staticRe && staticRe.test(m.name));
    const spinning = meshBounds(node, rotating);
    const hub = spinning.getCenter(new Vector3());
    // Rolling radius = hub height above the tyre's contact point (tread blocks excluded);
    // the radial extent is kept as a sanity check for badly pivoted/oversized wheel parts.
    const rolling = hub.y - spinning.min.y;
    const outer = radialExtent(node, hub, rotating);
    if (outer > rolling * 1.15) console.warn(`[vehicle] ${spec.wheels[key]}: parts extend ${outer.toFixed(3)} m from the axle (rolling radius ${rolling.toFixed(3)} m)`);
    radius = Math.max(radius, rolling);
    minTyreY = Math.min(minTyreY, spinning.min.y);
    hubs.push(hub);

    const steer = new Group();
    steer.name = `${spec.wheels[key]}_steer`;
    steer.position.copy(hub);
    const spin = new Group();
    spin.name = `${spec.wheels[key]}_spin`;
    steer.add(spin);
    root.add(steer);
    root.updateWorldMatrix(true, true);

    const meshes: Mesh[] = [];
    node.traverse((o) => (o as Mesh).isMesh && meshes.push(o as Mesh));
    // attach() keeps each mesh's world transform, so authored rest rotations survive.
    for (const m of meshes) (staticRe && staticRe.test(m.name) ? steer : spin).attach(m);
    wheels.push({ steer, spin, front });
  }

  // Centre between the axles (x, z) and rest the tyres on the ground.
  const offset = new Vector3();
  if (hubs.length) {
    const c = hubs.reduce((a, h) => a.add(h), new Vector3()).multiplyScalar(1 / hubs.length);
    offset.set(-c.x, -minTyreY, -c.z);
  } else {
    const b = meshBounds(root);
    offset.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  }
  for (const child of root.children) child.position.add(offset);
  root.updateWorldMatrix(true, true);

  const drawCallsBefore = countMeshes(root);
  mergeStaticByMaterial(root, oriented, spec);

  return {
    root,
    wheels,
    wheelRadius: spec.wheelRadius ?? (radius || 0.36),
    triangles: Math.round(triangles),
    measured: { size: [size.x, size.y, size.z], scale: s },
    meshes: { before: drawCallsBefore, after: countMeshes(root) },
  };
}

function countMeshes(o: Object3D) {
  let n = 0;
  o.traverse((c) => (c as Mesh).isMesh && n++);
  return n;
}

/** Dequantised float copy of the attributes three needs (meshopt/quantized GLBs use normalised ints). */
const KEEP_ATTRS = ["position", "normal", "uv", "uv1", "tangent"] as const;
function toFloatGeometry(src: BufferGeometry) {
  const g = new BufferGeometry();
  for (const name of KEEP_ATTRS) {
    const a = src.getAttribute(name);
    if (!a) continue;
    const arr = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) {
      arr[i * a.itemSize] = a.getX(i);
      if (a.itemSize > 1) arr[i * a.itemSize + 1] = a.getY(i);
      if (a.itemSize > 2) arr[i * a.itemSize + 2] = a.getZ(i);
      if (a.itemSize > 3) arr[i * a.itemSize + 3] = a.getW(i);
    }
    g.setAttribute(name, new Float32BufferAttribute(arr, a.itemSize));
  }
  if (src.index) g.setIndex(Array.from(src.index.array as ArrayLike<number>));
  return g;
}

/**
 * Draw-call reduction: every non-wheel mesh (wheels already live in their rigs) is baked into
 * root space and merged with others sharing its material and attribute layout. A 109-mesh
 * concept car becomes ~25 draws per pass. Interior parts are excluded from shadow casting.
 */
function mergeStaticByMaterial(root: Group, staticRoot: Object3D, spec: CarAsset) {
  const interior = /interior|floor|dash|seat|pedal|steering|license|panel sides/i;
  const groups = new Map<string, { material: Material; geos: BufferGeometry[]; shadow: boolean }>();
  const remove: Mesh[] = [];
  const toRoot = new Matrix4();
  const invRoot = root.matrixWorld.clone().invert();
  staticRoot.updateWorldMatrix(true, true);
  staticRoot.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return; // multi-material meshes stay as they are
    const g = toFloatGeometry(m.geometry);
    toRoot.multiplyMatrices(invRoot, m.matrixWorld);
    g.applyMatrix4(toRoot);
    const key = `${m.material.uuid}|${KEEP_ATTRS.filter((a) => g.getAttribute(a)).join(",")}|${g.index ? 1 : 0}`;
    const entry = groups.get(key) ?? { material: m.material, geos: [], shadow: false };
    entry.geos.push(g);
    entry.shadow ||= !interior.test(m.name) && !interior.test(m.material.name);
    groups.set(key, entry);
    remove.push(m);
  });
  for (const m of remove) m.parent?.remove(m);
  for (const { material, geos, shadow } of groups.values()) {
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new Mesh(merged, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.name = `merged:${material.name || "material"}`;
    root.add(mesh);
  }
  void spec;
}
