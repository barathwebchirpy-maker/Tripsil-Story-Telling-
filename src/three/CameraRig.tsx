"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { LANE_OFFSET } from "@/journey/config";
import { journey } from "@/journey/controller";
import { BOARD_PLACEMENTS, UP, journeyU, sampleFrame } from "./path";

const ease = (t: number) => t * t * (3 - 2 * t);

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

    // Hero: the original Phase 1 slow orbit around the car (restored values).
    const angle = reduced ? 2.35 : 2.1 + t * 0.09;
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
      v.focus
        .copy(focused.position)
        .addScaledVector(focused.normal, portrait ? 15 : 9.6)
        .addScaledVector(UP, 4.1);
      v.focusLook.copy(focused.position).addScaledVector(UP, 4.1);
      v.desired.lerp(v.focus, fb);
      v.desiredLook.lerp(v.focusLook, fb);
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
