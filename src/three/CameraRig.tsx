"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { FEATURES, LANE_OFFSET, SHOWCASE_BOARDS } from "@/journey/config";
import { journey } from "@/journey/controller";
import { BOARD_PLACEMENTS, UP, journeyU, sampleFrame } from "./path";
import { CAPTURE_HERO, HERO_ORBIT_START } from "@/journey/capture";

const ease = (t: number) => t * t * (3 - 2 * t);

/** Diagnostics only (/?debug&cam=wheel|rearwheel|front34|rear|side|chase): fixed framings for vehicle/lighting QA captures. */
const PHOTO = (() => {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search);
  const cam = q.get("cam");
  return q.has("debug") && (cam === "wheel" || cam === "rearwheel" || cam === "front34" || cam === "rear" || cam === "side" || cam === "chase") ? cam : null;
})();

function dampVec(current: Vector3, target: Vector3, lambda: number, dt: number) {
  current.x = MathUtils.damp(current.x, target.x, lambda, dt);
  current.y = MathUtils.damp(current.y, target.y, lambda, dt);
  current.z = MathUtils.damp(current.z, target.z, lambda, dt);
}

/**
 * Cinematic camera, always expressed relative to the car:
 *   hero orbit (Phase 1, restored) → straight rear chase (journey) → board focus.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const portrait = size.width / size.height < 0.9;

  useEffect(() => {
    camera.fov = portrait ? 58 : 40;
    camera.updateProjectionMatrix();
  }, [camera, portrait]);

  /** Clock time at which the live hero became ready: the orbit starts there, so frame 1 matches the preview still. */
  const heroT0 = useRef<number | null>(null);
  const v = useMemo(
    () => ({
      pos: new Vector3(),
      tan: new Vector3(),
      side: new Vector3(),
      car: new Vector3(),
      intro: new Vector3(),
      introLook: new Vector3(),
      follow: new Vector3(),
      followLook: new Vector3(),
      focus: new Vector3(),
      focusLook: new Vector3(),
      right: new Vector3(),
      desired: new Vector3(),
      desiredLook: new Vector3(),
      offset: new Vector3(),
      lookOffset: new Vector3(),
      look: new Vector3(),
    }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = journey.getSnapshot();
    const reduced = s.reducedMotion;
    const p = journey.progress;
    const t = state.clock.elapsedTime;

    sampleFrame(journeyU(p), v.pos, v.tan, v.side);
    v.car.copy(v.pos).addScaledVector(v.side, LANE_OFFSET);

    // Hero: the original Phase 1 slow orbit around the car (same speed), starting when the live car is ready.
    if (heroT0.current === null && s.ready && !CAPTURE_HERO) heroT0.current = t;
    const orbitT = heroT0.current === null ? 0 : t - heroT0.current;
    const angle = reduced ? HERO_ORBIT_START : HERO_ORBIT_START + orbitT * 0.09;
    const radius = portrait ? 10.5 : 7.8;
    v.intro.set(Math.sin(angle) * radius, portrait ? 2.6 : 1.7, Math.cos(angle) * radius).add(v.car);
    v.introLook.copy(v.car).addScaledVector(UP, 0.75);

    // Journey: straight rear chase camera on the car's forward axis — no lateral offset,
    // no sway, no orbit. Slightly elevated; looks down the road so the car sits lower-centre.
    v.follow
      .copy(v.car)
      .addScaledVector(v.tan, portrait ? -14 : -11.5)
      .addScaledVector(UP, portrait ? 4.4 : 3.5);
    // Aim point chosen so the car sits just below centre, clear of the bottom controls.
    v.followLook.copy(v.car).addScaledVector(v.tan, portrait ? 6 : 5).addScaledVector(UP, portrait ? 0.3 : 0.6);

    const ib = ease(MathUtils.clamp(journey.introBlend, 0, 1));
    v.desired.lerpVectors(v.intro, v.follow, ib);
    v.desiredLook.lerpVectors(v.introLook, v.followLook, ib);

    // Board focus: swing round to face the selected board.
    const focused = s.focusedBoard ? BOARD_PLACEMENTS[s.focusedBoard] : null;
    const fb = ease(MathUtils.clamp(journey.focusBlend, 0, 1));
    if (focused && fb > 0.0001) {
      if (SHOWCASE_BOARDS.has(s.focusedBoard!)) {
        // M-C showcase framing: the board sits on its own side of the viewport (landscape) or in the upper
        // part (portrait), leaving the opposite side free for the feature copy. Distances are derived from
        // the visible frustum so the 8 m display covers ~45 % of the width (landscape) / fits (portrait).
        const fovT = Math.tan(MathUtils.degToRad(camera.fov / 2));
        const aspect = size.width / size.height;
        const dist = portrait ? 9.2 / (2 * fovT * aspect) : 8 / (0.45 * 2 * fovT * aspect);
        const visW = 2 * dist * fovT * aspect;
        const visH = 2 * dist * fovT;
        v.right.crossVectors(focused.normal, UP).negate().normalize(); // screen-right when facing the board
        const side = FEATURES.find((f) => f.id === s.focusedBoard)?.side === "left" ? -1 : 1;
        v.focus.copy(focused.position).addScaledVector(focused.normal, dist).addScaledVector(UP, 4.1);
        v.focusLook.copy(focused.position).addScaledVector(UP, 4.1);
        if (portrait) {
          v.focus.addScaledVector(UP, -visH * 0.2);
          v.focusLook.addScaledVector(UP, -visH * 0.2);
        } else {
          v.focus.addScaledVector(v.right, -side * visW * 0.22);
          v.focusLook.addScaledVector(v.right, -side * visW * 0.22);
        }
      } else {
        v.focus
          .copy(focused.position)
          .addScaledVector(focused.normal, portrait ? 15 : 9.6)
          .addScaledVector(UP, 4.1);
        v.focusLook.copy(focused.position).addScaledVector(UP, 4.1);
      }
      v.desired.lerp(v.focus, fb);
      v.desiredLook.lerp(v.focusLook, fb);
    }

    if (PHOTO) {
      // [forward, right, up] offsets in the car frame for camera and look-at point.
      const shots = {
        wheel: [[2.7, -3.1, 0.7], [1.4, -0.9, 0.38]],
        rearwheel: [[-0.1, -3.1, 0.7], [-1.45, -0.9, 0.38]],
        front34: [[5.8, -3.8, 1.45], [0, 0, 0.65]],
        rear: [[-6.8, -1.4, 1.55], [0, 0, 0.6]],
        side: [[0.3, 6.6, 1.05], [0.3, 0, 0.62]], // from the open road side (the guardrail is on the left)
        chase: [[-11.5, 0, 3.5], [5, 0, 0.6]], // same framing as the journey rear chase camera
      } as const;
      const [c, l] = shots[PHOTO];
      v.desired.copy(v.car).addScaledVector(v.tan, c[0]).addScaledVector(v.side, c[1]).addScaledVector(UP, c[2]);
      v.desiredLook.copy(v.car).addScaledVector(v.tan, l[0]).addScaledVector(v.side, l[1]).addScaledVector(UP, l[2]);
      journey.cut = true;
    }

    // Damp framing relative to the car: the car's own eased motion provides travel smoothness.
    v.desired.sub(v.car);
    v.desiredLook.sub(v.car);
    if (journey.cut) {
      v.offset.copy(v.desired);
      v.lookOffset.copy(v.desiredLook);
      journey.cut = false;
    } else {
      const lambda = reduced ? 10 : 2.6;
      dampVec(v.offset, v.desired, lambda, dt);
      dampVec(v.lookOffset, v.desiredLook, lambda * 1.3, dt);
    }
    camera.position.copy(v.car).add(v.offset);
    v.look.copy(v.car).add(v.lookOffset);
    camera.lookAt(v.look);
  });

  return null;
}
