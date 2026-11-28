"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils } from "three";
import { journey } from "@/journey/controller";
import { MOBILE } from "./device";

/**
 * Selective background focus while a board expands into / collapses from its website chapter (H03).
 *
 * The 3D scene (road, landscape, trees, café, car) is softened with a CSS filter on the WebGL canvas
 * element ONLY. Everything that must stay sharp lives in independent DOM layers above it: the board's
 * product screen (drei <Html> card + its bezel), the feature copy, navigation and close control.
 * Why not a depth-of-field pass: mounting one at open time recompiles the composer shaders (a visible
 * stall), and keeping it always on costs a full-resolution multi-pass every frame. The compositor blur
 * costs nothing while closed and needs no shader. Mobile uses a lighter blur with stronger dimming,
 * keeping the location recognizable without competing with the sharp product board and copy.
 */
/** Diagnostics: /?debug&noblur disables the canvas filter (A/B performance checks). */
const NOBLUR = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("noblur");
export default function FocusBlur() {
  const canvas = useThree((s) => s.gl.domElement);
  const size = useThree((s) => s.size);
  const mobileFraming = MOBILE || size.width / size.height < 0.9;
  const blurPx = NOBLUR ? 0 : mobileFraming ? 1.6 : 2.4;
  const dim = NOBLUR ? 0 : mobileFraming ? 0.22 : 0.1;
  const st = useRef({ amount: 0, written: -1 }).current;
  useFrame((_, delta) => {
    const s = journey.getSnapshot();
    // AR-03: the road, landscape and car soften during a feature presentation; sharp again on exit.
    const target = s.feature && s.featurePhase !== "exit" ? 1 : 0;
    const dt = Math.min(delta, 0.05);
    // §26: background focus over ~250–1000 ms of the stop; sharpens with the exit.
    st.amount = s.reducedMotion ? target : MathUtils.damp(st.amount, target, target ? 2.6 : 4.5, dt);
    if (st.amount < 0.002) st.amount = target ? st.amount : 0;
    const q = Math.round(st.amount * 100) / 100;
    if (q === st.written) return;
    st.written = q;
    canvas.style.filter =
      q === 0
        ? ""
        : `blur(${(blurPx * q).toFixed(2)}px) brightness(${(1 - dim * q).toFixed(3)})${mobileFraming ? ` saturate(${(1 - 0.08 * q).toFixed(3)})` : ""}`;
  });
  return null;
}
