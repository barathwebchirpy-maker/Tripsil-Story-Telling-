"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { CHAPTERS, FEATURES } from "@/journey/config";
import { journey } from "@/journey/controller";
import { useJourney, useReducedMotionSync } from "@/journey/useJourney";
import Header from "./ui/Header";
import IntroOverlay from "./ui/IntroOverlay";
import ChatNotifications from "./ui/ChatNotifications";
import FeatureShowcase from "./ui/FeatureShowcase";
import JourneyControls from "./ui/JourneyControls";
import EndCard from "./ui/EndCard";
import HeroPreview from "./HeroPreview";
import { CAPTURE_HERO } from "@/journey/capture";

const Scene = dynamic(() => import("@/three/Scene"), { ssr: false });

/** Normalise wheel deltas across mice (lines/pages) and trackpads (pixels). */
function wheelPixels(e: WheelEvent) {
  const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
  return Math.max(-240, Math.min(240, e.deltaY * scale));
}

/**
 * Client root. The page itself never scrolls: wheel / touch / arrow keys are
 * turned into speed impulses on the journey controller (see controller.ts).
 */
export default function Experience() {
  const started = useJourney((s) => s.started);
  const chapterIndex = useJourney((s) => s.chapterIndex);
  useReducedMotionSync();
  // Preview-capture mode renders only the 3D scene (switched on after hydration to keep SSR markup identical).
  const [capture, setCapture] = useState(false);
  useEffect(() => setCapture(CAPTURE_HERO), []);

  // Opt-in diagnostics: /?debug exposes the controller as window.__journey.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("debug")) {
      (window as unknown as { __journey: typeof journey }).__journey = journey;
    }
  }, []);

  useEffect(() => {
    let touchY: number | null = null;
    const isUi = (t: EventTarget | null) => t instanceof Element && !!t.closest("[data-ui]");

    const onWheel = (e: WheelEvent) => {
      if (isUi(e.target) && !journey.getSnapshot().started) return;
      e.preventDefault();
      journey.impulse(wheelPixels(e));
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = isUi(e.target) ? null : e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null) return;
      const y = e.touches[0].clientY;
      journey.impulse((touchY - y) * 2.4); // swipe up = forward
      touchY = y;
    };
    const onTouchEnd = () => (touchY = null);
    const onKey = (e: KeyboardEvent) => {
      if (!journey.getSnapshot().started) return;
      const interactive = (e.target as Element).closest?.("button, a, input, [role='slider']");
      if (e.code === "Space" && !interactive) {
        e.preventDefault();
        journey.toggle();
      } else if (e.key === "Escape") {
        journey.clearFocus();
      } else if (!interactive && (e.key === "ArrowDown" || e.key === "PageDown")) {
        e.preventDefault();
        journey.impulse(e.key === "PageDown" ? 420 : 200);
      } else if (!interactive && (e.key === "ArrowUp" || e.key === "PageUp")) {
        e.preventDefault();
        journey.impulse(e.key === "PageUp" ? -420 : -200);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      {/* Page/canvas backdrop matches the hero scene, so nothing light ever flashes before the first frame. */}
      <div className="hero-backdrop fixed inset-0">
        <Scene />
      </div>
      {!capture && (
        <>
          <HeroPreview />
          <Header />
          <ChatNotifications />
          <IntroOverlay />
          <FeatureShowcase />
          <JourneyControls />
          <EndCard />
        </>
      )}

      <p className="sr-only" aria-live="polite">
        {started ? `Chapter ${CHAPTERS[chapterIndex].index}: ${CHAPTERS[chapterIndex].label}` : ""}
      </p>
      {/* Text alternative for the journey's feature boards. */}
      <section className="sr-only" aria-label="Tripsil features on this journey">
        <ul>
          {FEATURES.map((f) => (
            <li key={f.id}>
              {f.title}: {f.body}
            </li>
          ))}
        </ul>
        <a href="/credits">Asset credits</a>
      </section>
    </>
  );
}
