"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { FEATURES, LANE_OFFSET } from "@/journey/config";
import { CARD_W, PANEL_Y } from "./FeatureBoards";
import { journey } from "@/journey/controller";
import { PORTRAIT_BOARD, portraitBoardCenterY } from "@/journey/viewport";
import { heroCarRect } from "@/journey/heroLayout";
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
  const hb = useMemo(() => ({ p: new Vector3(), frame: 0 }), []);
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
      endCam: new Vector3(),
      endLook: new Vector3(),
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
    // Stage 8: short landscape screens (phones turned sideways) get a slightly wider hero orbit with the
    // car lower in frame, so the headline and subline sit above it instead of on it.
    const shortScreen = !portrait && size.height < 520;
    const radius = portrait ? 10.5 : shortScreen ? 11.5 : 7.8;
    v.intro.set(Math.sin(angle) * radius, portrait ? 2.6 : shortScreen ? 2.4 : 1.7, Math.cos(angle) * radius).add(v.car);
    v.introLook.copy(v.car).addScaledVector(UP, shortScreen ? 2.9 : 0.75);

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
    const stopFeature = s.focusedBoard ? FEATURES.find((f) => f.id === s.focusedBoard && f.stop) : undefined;
    if (focused && stopFeature && fb > 0.0001) {
      // Feature-stop composition: looking along the board's facing direction (it is angled towards the
      // approaching car), from where it covers ~50 % of the width (legible product UI), shifted so it
      // sits on its own side and the opposite side is free for the HTML typography. Portrait: board in
      // the upper part, copy below. Same board, same scene — only the framing changes.
      const fovT = Math.tan(MathUtils.degToRad(camera.fov / 2));
      const aspect = size.width / size.height;
      const coverage = portrait ? PORTRAIT_BOARD.coverage : 0.5;
      const dist = CARD_W / (coverage * 2 * fovT * aspect);
      const visW = 2 * dist * fovT * aspect;
      const visH = 2 * dist * fovT;
      v.right.crossVectors(focused.normal, UP).negate().normalize(); // screen-right when facing the board
      const sideSign = stopFeature.side === "left" ? -1 : 1;
      v.focus.copy(focused.position).addScaledVector(focused.normal, dist).addScaledVector(UP, PANEL_Y - 0.3);
      v.focusLook.copy(focused.position).addScaledVector(UP, portrait ? PANEL_Y : PANEL_Y - visH * 0.06);
      if (portrait) {
        // Pin the board just below the header with the shared height-aware geometry, so the
        // copy can flow directly underneath on every phone / tablet height (FeatureStop uses the same).
        const yc = portraitBoardCenterY(size.width, size.height);
        const lift = ((size.height / 2 - yc) / size.height) * visH;
        v.focus.addScaledVector(UP, -lift);
        v.focusLook.addScaledVector(UP, -lift);
      } else {
        v.focus.addScaledVector(v.right, -sideSign * visW * 0.2);
        v.focusLook.addScaledVector(v.right, -sideSign * visW * 0.2);
        if (shortScreen) {
          // Centre the board in the space below the header (64 px) rather than on the full height.
          const drop = (32 / size.height) * visH;
          v.focus.addScaledVector(UP, drop);
          v.focusLook.addScaledVector(UP, drop);
        }
      }
      v.desired.lerp(v.focus, fb);
      v.desiredLook.lerp(v.focusLook, fb);
    } else if (focused && fb > 0.0001) {
      v.focus
        .copy(focused.position)
        .addScaledVector(focused.normal, portrait ? 15 : 9.6)
        .addScaledVector(UP, 4.1);
      v.focusLook.copy(focused.position).addScaledVector(UP, 4.1);
      v.desired.lerp(v.focus, fb);
      v.desiredLook.lerp(v.focusLook, fb);
    }

    // Stage 6 closing pull-back: from the rear chase to a high, wide three-quarter shot of the car at rest
    // on the golden-hour road, looking down the road so the sky above carries the closing message.
    // A very slow lateral drift keeps the final frame alive. endingBlend eases in over the finale drive.
    const eb = ease(MathUtils.clamp(journey.endingBlend, 0, 1));
    if (eb > 0.0001) {
      const drift = reduced ? 0 : Math.sin(t * 0.06) * 1.2;
      v.endCam
        .copy(v.car)
        .addScaledVector(v.tan, portrait ? -30 : -26)
        .addScaledVector(UP, portrait ? 11.5 : 9.5)
        .addScaledVector(v.side, (portrait ? 0.8 : 2.6) + drift);
      v.endLook.copy(v.car).addScaledVector(v.tan, portrait ? 18 : 30).addScaledVector(UP, portrait ? 6.2 : 4.4);
      v.desired.lerp(v.endCam, eb);
      v.desiredLook.lerp(v.endLook, eb);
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

    // Hero (Stage 8): project the car's box to screen space ~6× a second for the chat-note layout.
    if (!s.started && (hb.frame++ % 10 === 0)) {
      camera.updateMatrixWorld();
      let l = Infinity, tp = Infinity, r = -Infinity, b = -Infinity;
      for (const f of [-2.4, 2.4]) for (const sd of [-1.05, 1.05]) for (const u of [0, 1.4]) {
        hb.p.copy(v.car).addScaledVector(v.tan, f).addScaledVector(v.side, sd).addScaledVector(UP, u).project(camera);
        const x = (hb.p.x * 0.5 + 0.5) * size.width;
        const y = (-hb.p.y * 0.5 + 0.5) * size.height;
        l = Math.min(l, x); r = Math.max(r, x); tp = Math.min(tp, y); b = Math.max(b, y);
      }
      heroCarRect.l = l; heroCarRect.r = r; heroCarRect.t = tp; heroCarRect.b = b;
      heroCarRect.valid = true;
      heroCarRect.version++;
    }
  });

  return null;
}
