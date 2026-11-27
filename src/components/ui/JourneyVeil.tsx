"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { journey } from "@/journey/controller";

type Runner = (action: () => void) => Promise<void>;
let runner: Runner | null = null;

/**
 * Cinematic cut used by Replay the Journey and the header's Download (Stage 6): the screen dissolves
 * to deep navy, the state change happens fully covered (camera cut, car reset, overlays remount), then
 * the new scene fades in. One shared instance; concurrent requests are ignored while one is running.
 * Reduced motion: the action runs instantly, no dissolve.
 */
export function runVeil(action: () => void): Promise<void> {
  if (runner) return runner(action);
  action();
  return Promise.resolve();
}

const frames = (n: number) =>
  new Promise<void>((resolve) => {
    const step = (k: number) => (k <= 0 ? resolve() : requestAnimationFrame(() => step(k - 1)));
    step(n);
  });

export default function JourneyVeil() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const veil = el.current;
    let busy = false;
    runner = async (action) => {
      const node = el.current;
      if (busy) return;
      if (!node || journey.getSnapshot().reducedMotion) {
        action();
        return;
      }
      busy = true;
      try {
        await gsap.to(node, { autoAlpha: 1, duration: 0.55, ease: "power2.in" });
        action();
        // Let React commit the remounted layers and the renderer draw the cut frame before revealing.
        await frames(3);
        await gsap.to(node, { autoAlpha: 0, duration: 0.85, ease: "power2.out", delay: 0.1 });
      } finally {
        busy = false;
      }
    };
    return () => {
      runner = null;
      if (veil) gsap.killTweensOf(veil);
    };
  }, []);
  return (
    <div
      ref={el}
      aria-hidden
      className="pointer-events-auto fixed inset-0 z-[60]"
      style={{
        visibility: "hidden",
        opacity: 0,
        background: "radial-gradient(120% 90% at 50% 45%, #16305c 0%, #0b1a33 55%, #060e1d 100%)",
      }}
    />
  );
}
