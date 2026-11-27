import { Box3, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Material, type Object3D } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Axis, CarAsset } from "@/assets";

/**
 * Production vehicle pipeline (client-only).
 *
 * Takes any licensed car GLB and makes it behave like the placeholder:
 *   1. Axis normalisation — model's own up/forward → three.js +Y up, +Z forward.
 *   2. Scale to a target length; centre between the axles; tyres resting on y = 0.
 *   3. Wheel rigs (M08) — the true axle of every wheel is MEASURED from its geometry (smallest-variance
 *      axis of the rotating parts), any baked steering/camber pose is straightened so that axle lies on
 *      the car's X axis, and a STEER pivot (about Y) and SPIN pivot (about X) are placed at the measured
 *      hub centre. Rim/tyre/disc spin; calipers (wheelStaticPattern) only steer. Spinning about the
 *      model's X axis while the tyre's real axle is turned (showcase cars often ship with the front
 *      wheels steered) is what makes a tyre wobble.
 *   4. Chassis separation — every non-wheel mesh lives in `body`, so body pitch/roll/bounce never moves
 *      the wheels (tyres stay on the road and on their hubs).
 *   5. Material overrides — brand paint, shared glass, and cloned brake-light materials.
 */

export interface WheelRig {
  steer: Group;
  spin: Group;
  front: boolean;
}

export interface PreparedVehicle {
  root: Group;
  /** Chassis (everything except the wheel rigs): body motion is applied here only. */
  body: Group;
  wheels: WheelRig[];
  /** Brake-light materials (cloned per vehicle) and their authored emissive intensity. */
  brakeLights: { material: MeshStandardMaterial; base: number }[];
  /** Diagnostics: measured axle misalignment per wheel (degrees) that was straightened. */
  axleCorrection?: number[];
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

/** Vertex-exact bounds of a list of meshes (world space; matrices must be up to date). */
function listBounds(meshes: Mesh[]) {
  const box = new Box3();
  const v = new Vector3();
  for (const m of meshes) {
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  }
  return box;
}

/** Largest distance of any wheel vertex from the axle (X axis through the hub): the true tyre radius. */
function radialExtent(meshes: Mesh[], hub: Vector3) {
  let r = 0;
  const v = new Vector3();
  for (const m of meshes) {
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      r = Math.max(r, Math.hypot(v.y - hub.y, v.z - hub.z));
    }
  }
  return r;
}

/**
 * The wheel's real axle (world space), chosen by ROTATIONAL SYMMETRY:
 *  - candidates: the local X/Y/Z axes of the wheel node and of each rotating mesh (authored wheels spin
 *    about one of them), plus the least-variance (PCA) axis of the tread band as a fallback;
 *  - each candidate is tested by rotating the tread-band vertices (beyond 90 % of the outer radius)
 *    by 90°/180°/270° about it and measuring how far they land from the original surface;
 *  - the true axle maps the tyre onto itself (≈ 0 mm). Measured on the benchmark car: 0.00 mm about the
 *    node's X axis vs ~32 mm about the others; plain PCA is ~1° off on a low-poly tyre (visible wobble).
 * `ratio` (smallest/middle variance of the coarse fit) and `error` (mm) are confidence checks.
 */
function measureAxle(meshes: Mesh[], node: Object3D) {
  let count = 0;
  for (const m of meshes) count += m.geometry.attributes.position.count;
  const pts = new Float32Array(count * 3);
  const v = new Vector3();
  let k = 0;
  for (const m of meshes) {
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++, k += 3) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      pts[k] = v.x;
      pts[k + 1] = v.y;
      pts[k + 2] = v.z;
    }
  }
  const coarse = principal(pts, () => true);

  // Tread band (outer ring) relative to the coarse axis — a ~1° error there does not change the band.
  const radial = new Float32Array(count);
  let rMax = 0;
  for (let i = 0; i < count; i++) {
    v.set(pts[i * 3] - coarse.mean.x, pts[i * 3 + 1] - coarse.mean.y, pts[i * 3 + 2] - coarse.mean.z);
    radial[i] = Math.sqrt(Math.max(0, v.lengthSq() - v.dot(coarse.axis) ** 2));
    rMax = Math.max(rMax, radial[i]);
  }
  const bandIdx: number[] = [];
  for (let i = 0; i < count; i++) if (radial[i] > rMax * 0.9) bandIdx.push(i);
  const band = new Float32Array(bandIdx.length * 3);
  bandIdx.forEach((i, j) => band.set(pts.subarray(i * 3, i * 3 + 3), j * 3));
  const ring = principal(band, () => true); // ring mean lies on the true axle

  // Authored axes first (usually exact → early exit), measured axes last.
  const candidates: Vector3[] = [];
  const basis = (o: Object3D) => {
    const e = o.matrixWorld.elements;
    for (let c = 0; c < 3; c++) candidates.push(new Vector3(e[c * 4], e[c * 4 + 1], e[c * 4 + 2]).normalize());
  };
  basis(node);
  for (const m of meshes) basis(m);
  candidates.push(ring.axis.clone(), coarse.axis.clone());

  // Only axes near the measured one are plausible (skips the authored up/forward axes cheaply).
  let best = { axis: coarse.axis, error: Infinity };
  const seen: Vector3[] = [];
  for (const c of candidates) {
    if (!Number.isFinite(c.x) || Math.abs(c.dot(ring.axis)) < 0.9 || seen.some((s) => Math.abs(s.dot(c)) > 0.99999)) continue;
    seen.push(c);
    const error = symmetryError(band, ring.mean, c, rMax);
    if (error < best.error) best = { axis: c, error };
    if (error < rMax * 0.001) break; // exact axis of symmetry found
  }
  const axis = best.axis.clone();
  if (axis.x < 0) axis.negate(); // consistent spin direction on both sides of the car
  return { axis, ratio: coarse.ratio, error: best.error };
}

/** Mean distance (m) between a point ring rotated about (centre, axis) by 90/180/270° and the ring itself. */
function symmetryError(ring: Float32Array, centre: Vector3, axis: Vector3, radius: number) {
  const n = ring.length / 3;
  const cell = Math.max(0.002, radius / 40);
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < n; i++) {
    const kk = key(ring[i * 3], ring[i * 3 + 1], ring[i * 3 + 2]);
    const list = grid.get(kk);
    if (list) list.push(i);
    else grid.set(kk, [i]);
  }
  const q = new Quaternion();
  const p = new Vector3();
  const step = Math.max(1, Math.floor(n / 160)); // ≤ 160 probes per angle
  let total = 0;
  let probes = 0;
  for (const angle of [Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    q.setFromAxisAngle(axis, angle);
    for (let i = 0; i < n; i += step) {
      p.set(ring[i * 3], ring[i * 3 + 1], ring[i * 3 + 2]).sub(centre).applyQuaternion(q).add(centre);
      const bx = Math.floor(p.x / cell), by = Math.floor(p.y / cell), bz = Math.floor(p.z / cell);
      let d = cell * 2;
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++)
            for (const j of grid.get(`${bx + dx},${by + dy},${bz + dz}`) ?? [])
              d = Math.min(d, Math.hypot(ring[j * 3] - p.x, ring[j * 3 + 1] - p.y, ring[j * 3 + 2] - p.z));
      total += d;
      probes++;
    }
  }
  return total / Math.max(1, probes);
}

/** Mean + principal axes of the selected points; `axis` = direction of least variance. */
function principal(pts: Float32Array, keep: (i: number) => boolean) {
  const mean = new Vector3();
  let n = 0;
  for (let i = 0; i < pts.length / 3; i++) {
    if (!keep(i)) continue;
    mean.x += pts[i * 3];
    mean.y += pts[i * 3 + 1];
    mean.z += pts[i * 3 + 2];
    n++;
  }
  mean.multiplyScalar(1 / Math.max(1, n));
  const c = [0, 0, 0, 0, 0, 0]; // xx yy zz xy xz yz
  for (let i = 0; i < pts.length / 3; i++) {
    if (!keep(i)) continue;
    const x = pts[i * 3] - mean.x;
    const y = pts[i * 3 + 1] - mean.y;
    const z = pts[i * 3 + 2] - mean.z;
    c[0] += x * x;
    c[1] += y * y;
    c[2] += z * z;
    c[3] += x * y;
    c[4] += x * z;
    c[5] += y * z;
  }
  const { vectors, values } = symmetricEigen(c);
  return { axis: vectors[0], mean, n, ratio: values[0] / Math.max(1e-12, values[1]) };
}

/** Rough wheel radius (half the largest bounds extent), for tolerance checks. */
function rolledRadiusGuess(meshes: Mesh[]) {
  const size = listBounds(meshes).getSize(new Vector3());
  return Math.max(size.x, size.y, size.z) / 2;
}

/** Jacobi eigen-decomposition of a symmetric 3×3 (packed xx yy zz xy xz yz); ascending eigenvalues. */
function symmetricEigen(c: number[]) {
  const a = [
    [c[0], c[3], c[4]],
    [c[3], c[1], c[5]],
    [c[4], c[5], c[2]],
  ];
  const V = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const pairs: [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
  for (let sweep = 0; sweep < 32; sweep++) {
    if (Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]) < 1e-14) break;
    for (const [p, q] of pairs) {
      if (Math.abs(a[p][q]) < 1e-18) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const cs = 1 / Math.sqrt(t * t + 1);
      const sn = t * cs;
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = cs * akp - sn * akq;
        a[k][q] = sn * akp + cs * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k];
        const aqk = a[q][k];
        a[p][k] = cs * apk - sn * aqk;
        a[q][k] = sn * apk + cs * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = V[k][p];
        const vkq = V[k][q];
        V[k][p] = cs * vkp - sn * vkq;
        V[k][q] = sn * vkp + cs * vkq;
      }
    }
  }
  const order = [0, 1, 2].sort((i, j) => a[i][i] - a[j][j]);
  return {
    values: order.map((i) => a[i][i]),
    vectors: order.map((i) => new Vector3(V[0][i], V[1][i], V[2][i]).normalize()),
  };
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
  const brakeMat = new Set(spec.brakeLightMaterials ?? []);
  const brakeClones = new Map<Material, MeshStandardMaterial>();
  const brakeLights: PreparedVehicle["brakeLights"] = [];
  const brake = (mat: Material) => {
    let c = brakeClones.get(mat);
    if (!c) {
      c = (mat as MeshStandardMaterial).clone();
      brakeClones.set(mat, c);
      brakeLights.push({ material: c, base: c.emissiveIntensity });
    }
    return c;
  };
  let triangles = 0;
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    const idx = m.geometry.index;
    triangles += (idx ? idx.count : m.geometry.attributes.position.count) / 3;
    const swap = (mat: Material) =>
      paintMat.has(mat.name) || paintMesh.has(m.name)
        ? materials.paint
        : glassMat.has(mat.name)
          ? materials.glass
          : brakeMat.has(mat.name) && (mat as MeshStandardMaterial).isMeshStandardMaterial
            ? brake(mat)
            : mat;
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
  const corrections: number[] = [];
  const rigStart = performance.now();
  const X = new Vector3(1, 0, 0);
  for (const [key, front] of order) {
    const node = model.getObjectByName(spec.wheels[key]);
    if (!node) {
      console.warn(`[vehicle] wheel node "${spec.wheels[key]}" not found`);
      continue;
    }
    const isStatic = (m: Mesh) => !!staticRe && staticRe.test(m.name);
    const meshes: Mesh[] = [];
    node.traverse((o) => void ((o as Mesh).isMesh && meshes.push(o as Mesh)));
    const rotating = meshes.filter((m) => !isStatic(m));
    root.updateWorldMatrix(true, true);

    // 1. Straighten any baked steering / camber: rotate the whole wheel (incl. calipers) about its
    //    centre so the measured axle lies on X.
    const { axis, ratio, error } = measureAxle(rotating, node);
    if (error > rolledRadiusGuess(rotating) * 0.02) console.warn(`[vehicle] ${spec.wheels[key]}: no clean axle of symmetry (${(error * 1000).toFixed(1)} mm)`);
    const misalign = (axis.angleTo(X) * 180) / Math.PI;
    corrections.push(+misalign.toFixed(2));
    let fix: Group | null = null;
    if (misalign > 0.05 && misalign < 60 && ratio < 0.5) {
      fix = new Group();
      fix.position.copy(listBounds(rotating).getCenter(new Vector3()));
      root.add(fix);
      root.updateWorldMatrix(true, true);
      for (const m of meshes) fix.attach(m);
      fix.quaternion.setFromUnitVectors(axis, X);
      root.updateWorldMatrix(true, true);
    } else if (misalign >= 60 || ratio >= 0.5) {
      console.warn(`[vehicle] ${spec.wheels[key]}: axle not measurable (${misalign.toFixed(1)}°, ratio ${ratio.toFixed(2)}) — left as authored`);
    }

    // 2. Hub = centre of the (now axle-aligned) rotating parts; rolling radius = hub height above contact.
    const spinning = listBounds(rotating);
    const hub = spinning.getCenter(new Vector3());
    const rolling = hub.y - spinning.min.y;
    const outer = radialExtent(rotating, hub);
    if (outer > rolling * 1.15) console.warn(`[vehicle] ${spec.wheels[key]}: parts extend ${outer.toFixed(3)} m from the axle (rolling radius ${rolling.toFixed(3)} m)`);
    radius = Math.max(radius, rolling);
    minTyreY = Math.min(minTyreY, spinning.min.y);
    hubs.push(hub);

    // 3. Steer + spin pivots at the hub. attach() keeps each mesh's world transform.
    const steer = new Group();
    steer.name = `${spec.wheels[key]}_steer`;
    steer.position.copy(hub);
    const spin = new Group();
    spin.name = `${spec.wheels[key]}_spin`;
    steer.add(spin);
    root.add(steer);
    root.updateWorldMatrix(true, true);
    for (const m of meshes) (isStatic(m) ? steer : spin).attach(m);
    if (fix) root.remove(fix);
    wheels.push({ steer, spin, front });
  }

  performance.measure("vehicle-wheel-rigs", { start: rigStart, end: performance.now() });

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

  // Chassis separation: everything that is not a wheel rig moves into `body`.
  const body = new Group();
  body.name = "VehicleBody";
  const rigs = new Set<Object3D>(wheels.map((w) => w.steer));
  for (const child of [...root.children]) if (!rigs.has(child)) body.add(child);
  root.add(body);

  return {
    root,
    body,
    wheels,
    brakeLights,
    axleCorrection: corrections,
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
