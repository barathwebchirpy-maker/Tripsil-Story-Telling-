"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { journey } from "@/journey/controller";
import { useQuality } from "./quality";

import { RENDER_EVENT, type RenderNoticeKind } from "@/journey/renderEvents";
const emit = (kind: RenderNoticeKind) => window.dispatchEvent(new CustomEvent(RENDER_EVENT, { detail: kind }));

/**
 * Stage 8 render health:
 * - WebGL context loss: prevent the default (so the browser may restore the context), tell the UI;
 *   three's renderer re-initialises its state on `webglcontextrestored`.
 * - Sustained poor performance: if the lowest quality tier still runs below ~17 fps (median frame
 *   time > 60 ms over ~8 s of journey), offer the conventional page once — never switch automatically.
 * Hidden documents need no handling here: browsers stop requestAnimationFrame for hidden tabs, so
 * the render loop (and the journey clock, whose dt is clamped) pauses by itself.
 */
export default function RenderGuard() {
  const gl = useThree((s) => s.gl);
  const quality = useQuality();
  const perf = useRef({ frames: new Float32Array(240), i: 0, n: 0, since: 0, offered: false });

  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      emit("lost");
    };
    const restored = () => emit("restored");
    canvas.addEventListener("webglcontextlost", lost, false);
    canvas.addEventListener("webglcontextrestored", restored, false);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const p = perf.current;
    if (p.offered || quality !== "low" || !journey.getSnapshot().started) {
      p.n = 0;
      p.since = 0;
      return;
    }
    p.frames[p.i] = delta * 1000;
    p.i = (p.i + 1) % p.frames.length;
    p.n = Math.min(p.n + 1, p.frames.length);
    p.since += delta;
    if (p.n < 120 || p.since < 8) return;
    // Median without allocating: count frames slower than 60 ms.
    let slow = 0;
    for (let k = 0; k < p.n; k++) if (p.frames[k] > 60) slow++;
    if (slow > p.n / 2) {
      p.offered = true;
      emit("poor");
    }
  });

  return null;
}
