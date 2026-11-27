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
 * costs nothing while closed and needs no shader. Phones: dimming only (no blur), per the brief.
 */
/** Diagnostics: /?debug&noblur disables the canvas filter (A/B performance checks). */
const NOBLUR = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("noblur");
const BLUR_PX = MOBILE || NOBLUR ? 0 : 3.2;
const DIM = NOBLUR ? 0 : MOBILE ? 0.16 : 0.1;

export default function FocusBlur() {
  const canvas = useThree((s) => s.gl.domElement);
  const st = useRef({ amount: 0, written: -1 }).current;
  useFrame((_, delta) => {
    const s = journey.getSnapshot();
    // H03: the road softens while a board expands into its chapter (and sharpens as it collapses).
    const target = s.portal && s.portalPhase !== "collapsing" ? 1 : 0;
    const dt = Math.min(delta, 0.05);
    // ~150–750 ms ramp on open; slightly quicker release on close.
    st.amount = s.reducedMotion ? target : MathUtils.damp(st.amount, target, target ? 3.2 : 4, dt);
    if (st.amount < 0.002) st.amount = target ? st.amount : 0;
    const q = Math.round(st.amount * 100) / 100;
    if (q === st.written) return;
    st.written = q;
    canvas.style.filter = q === 0 ? "" : `blur(${(BLUR_PX * q).toFixed(2)}px) brightness(${(1 - DIM * q).toFixed(3)})`;
  });
  return null;
}
