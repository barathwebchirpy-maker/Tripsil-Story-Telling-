"use client";

import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  HalfFloatType,
  MathUtils,
  WebGLRenderTarget,
  Shape,
  TorusGeometry,
  Vector3,
  type Material,
} from "three";
import { ASSETS, DEV_TEST_CAR, type CarAsset } from "@/assets";
import { useAssetGLTF } from "./GltfModel";
import { prepareVehicle, type PreparedVehicle } from "./vehicle";
import { MOBILE } from "./device";
import { uploadTextures, warmPrograms } from "./warm";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LANE_OFFSET } from "@/journey/config";
import { journey } from "@/journey/controller";
import { TRAVEL_LENGTH, journeyU, sampleFrame, slopeTangent } from "./path";
import {
  carPaint,
  chromeMaterial,
  darkRimMaterial,
  glassMaterial,
  headlightMaterial,
  rimMaterial,
  rubberMaterial,
  taillightMaterial,
  trimMaterial,
} from "./materials";

export const WHEEL_RADIUS = 0.385;
/** Displacement per frame above which movement is a cut (seek/replay), not driving (≈ 600 km/h at 60 fps). */
const MAX_FRAME_TRAVEL = 3;
/** Brake lights: deceleration (m/s²) where they start, range to full, and peak brightness gain. */
const BRAKE_DECEL_ON = 1.5; // gentle coasting (< ~0.15 g) never lights them
const BRAKE_DECEL_RANGE = 2.5;
const BRAKE_GAIN = 1.2;
const WHEEL_Z = { front: 1.42, rear: -1.45 };
const TRACK = 0.86;

/* ---------- Geometry (built once, shared with parked cars) ---------- */

/** Lower body side profile (z forward, y up): long hood, fastback tail. */
function profileBody() {
  const s = new Shape();
  s.moveTo(-2.26, 0.36);
  s.lineTo(2.1, 0.36);
  s.quadraticCurveTo(2.3, 0.38, 2.32, 0.56);
  s.lineTo(2.28, 0.76);
  s.quadraticCurveTo(2.22, 0.87, 2.0, 0.9);
  s.lineTo(1.0, 1.0);
  s.lineTo(-1.9, 1.03);
  s.quadraticCurveTo(-2.22, 1.0, -2.26, 0.8);
  s.lineTo(-2.26, 0.36);
  return s;
}

/** Glasshouse: steep windscreen, long roof, fastback rear glass. */
function profileCabin() {
  const s = new Shape();
  s.moveTo(1.06, 0.98);
  s.lineTo(0.36, 1.4);
  s.quadraticCurveTo(0.18, 1.5, -0.1, 1.5);
  s.lineTo(-1.2, 1.47);
  s.quadraticCurveTo(-1.72, 1.43, -2.02, 1.06);
  s.lineTo(-1.96, 0.98);
  s.lineTo(1.06, 0.98);
  return s;
}

function extrudeAcross(shape: Shape, width: number, bevel: number, bevelSize: number) {
  const depth = width - bevel * 2;
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize, bevelSegments: 6, curveSegments: 28 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

/** Narrow the shape towards the top (tumblehome) so it doesn't read as a box. */
function taper(g: ExtrudeGeometry, fromY: number, amount: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > fromY) p.setX(i, p.getX(i) * (1 - (y - fromY) * amount));
  }
  g.computeVertexNormals();
  return g;
}

let cache: ReturnType<typeof build> | null = null;
function build() {
  const spokes = mergeGeometries(
    Array.from({ length: 5 }, (_, i) => new BoxGeometry(0.04, 0.23, 0.07).translate(0, 0.14, 0).rotateX((i / 5) * Math.PI * 2)),
  )!;
  return {
    body: taper(extrudeAcross(profileBody(), 1.94, 0.12, 0.1), 0.62, 0.12),
    cabin: taper(extrudeAcross(profileCabin(), 1.66, 0.14, 0.12), 0.98, 0.42),
    arch: new TorusGeometry(0.47, 0.05, 8, 28, Math.PI).rotateY(Math.PI / 2),
    tire: new TorusGeometry(0.29, 0.095, 16, 40).rotateY(Math.PI / 2).scale(1.35, 1, 1),
    rim: new CylinderGeometry(0.27, 0.27, 0.05, 36).rotateZ(Math.PI / 2),
    spokes,
    hub: new CylinderGeometry(0.06, 0.06, 0.07, 18).rotateZ(Math.PI / 2),
    brake: new CylinderGeometry(0.2, 0.2, 0.03, 28).rotateZ(Math.PI / 2),
  };
}
export const carGeometries = () => (cache ??= build());

/**
 * Ambient contact shadow under the car (generated, no image files): a soft, car-shaped footprint —
 * darkest under the floor pan and between the wheels — complementing the directional sun shadow.
 */
function useBlobTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.filter = "blur(13px)";
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.roundRect(26, 30, 76, 196, 30);
    ctx.fill();
    ctx.filter = "blur(8px)";
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.roundRect(38, 52, 52, 152, 20);
    ctx.fill();
    return new CanvasTexture(c);
  }, []);
}

/* ---------- Pieces ---------- */

function Wheel({ side, spinRef }: { side: 1 | -1; spinRef?: (g: Group | null) => void }) {
  const geo = carGeometries();
  return (
    <>
      <mesh geometry={geo.brake} position-x={side * -0.02} material={darkRimMaterial} />
      <group ref={spinRef}>
        <mesh geometry={geo.tire} material={rubberMaterial} castShadow />
        <mesh geometry={geo.rim} position-x={side * 0.04} material={darkRimMaterial} />
        <mesh geometry={geo.spokes} position-x={side * 0.075} material={rimMaterial} />
        <mesh geometry={geo.hub} position-x={side * 0.09} material={chromeMaterial} />
      </group>
    </>
  );
}

/** Body shell shared by the hero car and parked cars. */
export function CarShell({ paint, details = true }: { paint: Material; details?: boolean }) {
  const geo = carGeometries();
  return (
    <>
      <mesh geometry={geo.body} material={paint} castShadow receiveShadow />
      <mesh geometry={geo.cabin} material={glassMaterial} castShadow />
      {[TRACK + 0.12, -(TRACK + 0.12)].flatMap((x) =>
        [WHEEL_Z.front, WHEEL_Z.rear].map((z) => <mesh key={`${x}${z}`} geometry={geo.arch} position={[x, WHEEL_RADIUS, z]} material={trimMaterial} />),
      )}
      {details && (
        <>
          {/* Satin belt line, door seams, flush handles */}
          {[0.825, -0.825].map((x) => (
            <mesh key={`belt${x}`} position={[x, 1.0, -0.47]} material={chromeMaterial}>
              <boxGeometry args={[0.02, 0.025, 2.9]} />
            </mesh>
          ))}
          {[0.976, -0.976].flatMap((x) =>
            [0.35, -0.95].map((z) => (
              <mesh key={`seam${x}${z}`} position={[x, 0.68, z]} material={trimMaterial}>
                <boxGeometry args={[0.01, 0.56, 0.012]} />
              </mesh>
            )),
          )}
          {[0.985, -0.985].flatMap((x) =>
            [0.1, -1.15].map((z) => (
              <mesh key={`handle${x}${z}`} position={[x, 0.88, z]} material={chromeMaterial}>
                <boxGeometry args={[0.015, 0.03, 0.18]} />
              </mesh>
            )),
          )}
          {/* Front: full-width light signature, lamp units, lower intake */}
          <mesh position={[0, 0.81, 2.36]} material={headlightMaterial}>
            <boxGeometry args={[1.55, 0.022, 0.05]} />
          </mesh>
          {[0.6, -0.6].map((x) => (
            <mesh key={`lamp${x}`} position={[x, 0.73, 2.36]} material={trimMaterial}>
              <boxGeometry args={[0.42, 0.09, 0.05]} />
            </mesh>
          ))}
          <mesh position={[0, 0.5, 2.38]} material={trimMaterial}>
            <boxGeometry args={[1.2, 0.17, 0.05]} />
          </mesh>
          {/* Rear: light bar + diffuser */}
          <mesh position={[0, 0.92, -2.35]} material={taillightMaterial}>
            <boxGeometry args={[1.7, 0.045, 0.05]} />
          </mesh>
          <mesh position={[0, 0.45, -2.35]} material={trimMaterial}>
            <boxGeometry args={[1.5, 0.14, 0.05]} />
          </mesh>
          {/* Mirrors */}
          {[0.99, -0.99].map((x) => (
            <mesh key={`mirror${x}`} position={[x, 1.08, 0.8]} material={paint} castShadow>
              <boxGeometry args={[0.17, 0.1, 0.24]} />
            </mesh>
          ))}
        </>
      )}
    </>
  );
}

/** Static wheels for parked cars. */
export function StaticWheels() {
  return (
    <>
      {[TRACK, -TRACK].flatMap((x) =>
        [WHEEL_Z.front, WHEEL_Z.rear].map((z) => (
          <group key={`${x}${z}`} position={[x, WHEEL_RADIUS, z]}>
            <Wheel side={x > 0 ? 1 : -1} />
          </group>
        )),
      )}
    </>
  );
}

/* ---------- Production vehicle (GLB pipeline) ---------- */

/** Falls back to the procedural shell if the GLB fails to load (never blank, never a crashed scene). */
class VehicleBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.warn("[vehicle] GLB failed, using placeholder", e);
    journey.markReady();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Which GLB to drive: the licensed production car, or the dev-only pipeline test car (/?debug&car=test). */
export function vehicleSpec(): CarAsset | null {
  if (ASSETS.car) return ASSETS.car;
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search);
  return q.has("debug") && q.get("car") === "test" ? DEV_TEST_CAR : null;
}

function VehicleModel({ spec, onReady }: { spec: CarAsset; onReady: (v: PreparedVehicle) => void }) {
  const { scene } = useAssetGLTF(MOBILE && spec.liteUrl ? spec.liteUrl : spec.url);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const world = useThree((s) => s.scene);
  const hold = useRef<Group>(null);
  const vehicle = useMemo(() => {
    performance.mark("vehicle-gltf-resolved");
    const t0 = performance.now();
    const v = prepareVehicle(scene, spec, { paint: carPaint, glass: glassMaterial });
    (window as unknown as { __vehiclePrepMs?: number }).__vehiclePrepMs = Math.round(performance.now() - t0);
    return v;
  }, [scene, spec]);
  // Compile the car's shaders off the main thread while it is held invisible, then reveal it in one frame.
  useLayoutEffect(() => {
    let alive = true;
    const t0 = performance.now();
    // Compile the variants actually used (scene renders into the post-processing buffer).
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(target);
    const compiling = gl.compileAsync(vehicle.root, camera, world);
    gl.setRenderTarget(previous);
    target.dispose();
    compiling
      .then(() => warmPrograms(gl, () => alive))
      .then(() => uploadTextures(gl, vehicle.root, () => alive))
      .catch(() => {})
      .finally(() => {
        if (!alive) return;
        performance.measure("vehicle-compile", { start: t0, end: performance.now() });
        if (hold.current) hold.current.visible = true;
        onReady(vehicle);
      });
    return () => {
      alive = false;
    };
  }, [vehicle, onReady, gl, camera, world]);
  return (
    <group ref={hold} visible={false}>
      <primitive object={vehicle.root} />
    </group>
  );
}

/* ---------- Hero car ---------- */

/** The brand-blue travel car. Local +Z is forward. */
export default function Car() {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const spinners = useRef<(Group | null)[]>([]);
  const steerers = useRef<(Group | null)[]>([]);
  const blob = useBlobTexture();
  /** Distance rolled (m), integrated from the car's actual displacement; brake-light level 0..1. */
  const motion = useMemo(() => ({ prev: new Vector3(), has: false, distance: 0, brake: 0, epoch: 0 }), []);
  /** Production GLB wheel rigs (steer + spin pivots at the hubs), set once the model is prepared. */
  const spec = useMemo(vehicleSpec, []);
  const vehicle = useRef<PreparedVehicle | null>(null);
  const onVehicleReady = useMemo(() => (v: PreparedVehicle) => {
    vehicle.current = v;
    (window as unknown as { __vehicle?: PreparedVehicle }).__vehicle = v; // diagnostics (perf report)
    performance.mark("vehicle-ready");
    journey.markReady(); // the hero CTA waits for the real car — no placeholder pop-in
  }, []);
  // Safety net: never hold the hero longer than 12 s on a slow connection.
  useEffect(() => {
    if (!spec) return;
    const t = setTimeout(() => journey.markReady(), 12000);
    return () => clearTimeout(t);
  }, [spec]);
  const tmp = useMemo(
    () => ({ pos: new Vector3(), tan: new Vector3(), side: new Vector3(), ahead: new Vector3(), aheadTan: new Vector3(), aheadSide: new Vector3(), look: new Vector3() }),
    [],
  );

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const reduced = journey.getSnapshot().reducedMotion;
    const u = journeyU(journey.progress);
    sampleFrame(u, tmp.pos, tmp.tan, tmp.side);
    g.position.copy(tmp.pos).addScaledVector(tmp.side, LANE_OFFSET);
    // Follow the road's slope so the car pitches naturally over rises and dips.
    slopeTangent(u, tmp.look);
    tmp.look.add(g.position);
    g.lookAt(tmp.look);

    // M08: wheel angle = distance actually travelled / tyre radius (no sliding, frame-rate independent).
    // Signed along the car's heading; a jump (progress-bar seek, replay) is a cut, not a drive.
    // Replay (Stage 6): a new journey epoch starts with fresh wheel state at the start position.
    const epoch = journey.getSnapshot().epoch;
    if (epoch !== motion.epoch) {
      motion.epoch = epoch;
      motion.has = false;
      motion.distance = 0;
      motion.brake = 0;
    }
    if (motion.has) {
      const step = tmp.ahead.subVectors(g.position, motion.prev);
      const d = step.length();
      if (d < MAX_FRAME_TRAVEL) motion.distance += step.dot(tmp.tan) >= 0 ? d : -d;
    }
    motion.prev.copy(g.position);
    motion.has = true;
    for (const s of spinners.current) if (s) s.rotation.x = motion.distance / WHEEL_RADIUS;
    const speed = journey.velocity * TRAVEL_LENGTH; // m/s (body motion, brake lights)

    // Steering: front wheels follow the curvature just ahead.
    sampleFrame(Math.min(1, u + 0.008), tmp.ahead, tmp.aheadTan, tmp.aheadSide);
    const turn = -tmp.side.dot(tmp.aheadTan); // >0 = turning left
    const steer = MathUtils.clamp(turn * 4, -0.32, 0.32);
    for (const s of steerers.current) if (s) s.rotation.y = MathUtils.damp(s.rotation.y, steer, 6, dt);

    // Production GLB wheels: same ground speed, the model's own measured tyre radius (no sliding).
    const v = vehicle.current;
    if (v) {
      const angle = motion.distance / v.wheelRadius;
      for (const w of v.wheels) {
        w.spin.rotation.x = angle;
        if (w.front) w.steer.rotation.y = MathUtils.damp(w.steer.rotation.y, steer, 6, dt);
      }

      // Brake lights (M11): brighten with the measured deceleration, held while stopped at a board or
      // paused; back to tail-light level as soon as the car pulls away. Never during steady cruising.
      const snap = journey.getSnapshot();
      const decel = speed > 0.3 ? -journey.acceleration * TRAVEL_LENGTH : 0; // m/s²
      const held = snap.started && Math.abs(speed) < 0.3 && (!!snap.focusedBoard || !snap.playing);
      const target = held ? 1 : MathUtils.clamp((decel - BRAKE_DECEL_ON) / BRAKE_DECEL_RANGE, 0, 1);
      motion.brake = MathUtils.damp(motion.brake, target, target > motion.brake ? 9 : 4, dt);
      for (const l of v.brakeLights) l.material.emissiveIntensity = l.base * (1 + BRAKE_GAIN * motion.brake);
    }

    // Body motion: roll into curves, pitch under acceleration, faint road texture. Applied to the
    // chassis only — the wheels stay on the road and on their hubs.
    const b = v ? v.body : body.current;
    if (b) {
      if (reduced) {
        b.rotation.set(0, 0, 0);
        b.position.y = 0;
      } else {
        const sf = MathUtils.clamp(Math.abs(speed) / 12, 0, 1);
        const accel = journey.acceleration * TRAVEL_LENGTH; // m/s²
        b.rotation.z = MathUtils.damp(b.rotation.z, turn * 0.9 * sf, 3, dt);
        b.rotation.x = MathUtils.damp(b.rotation.x, MathUtils.clamp(-accel * 0.006, -0.025, 0.025), 4, dt);
        const t = state.clock.elapsedTime;
        b.position.y = (Math.sin(t * 29) * 0.0025 + Math.sin(t * 13.7) * 0.003) * sf;
      }
    }
  });

  const wheels: [number, number, boolean][] = [
    [TRACK, WHEEL_Z.front, true],
    [-TRACK, WHEEL_Z.front, true],
    [TRACK, WHEEL_Z.rear, false],
    [-TRACK, WHEEL_Z.rear, false],
  ];

  return (
    <group ref={root}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05} renderOrder={1}>
        <planeGeometry args={[3.1, 5.9]} />
        <meshBasicMaterial map={blob} transparent depthWrite={false} />
      </mesh>

      {spec ? (
        // Production model: body motion on the whole model; wheels driven through the hub-pivot rigs.
        <group ref={body}>
          <VehicleBoundary fallback={<CarShell paint={carPaint} />}>
            <Suspense fallback={null}>
              <VehicleModel spec={spec} onReady={onVehicleReady} />
            </Suspense>
          </VehicleBoundary>
        </group>
      ) : (
        <>
          <group ref={body}>
            <CarShell paint={carPaint} />
          </group>
          {wheels.map(([x, z, front], i) => (
            <group key={i} position={[x, WHEEL_RADIUS, z]}>
              <group ref={(el) => void (steerers.current[i] = front ? el : null)}>
                <Wheel side={x > 0 ? 1 : -1} spinRef={(el) => void (spinners.current[i] = el)} />
              </group>
            </group>
          ))}
        </>
      )}
    </group>
  );
}
