"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { CHAPTERS, FEATURES } from "@/journey/config";
import { journey } from "@/journey/controller";
import { useJourney, useReducedMotionSync } from "@/journey/useJourney";
import Header from "./ui/Header";
import IntroOverlay from "./ui/IntroOverlay";
import ChatNotifications from "./ui/ChatNotifications";
import FeatureStop from "./ui/FeatureStop";
import JourneyEnding, { FOCUS_DOWNLOAD_EVENT } from "./ui/JourneyEnding";
import JourneyVeil, { runVeil } from "./ui/JourneyVeil";
import RenderNotice from "./ui/RenderNotice";
import { initAnalytics } from "@/lib/analytics";
import StandardHome from "./StandardHome";
import { DOWNLOAD_EVENT } from "./ui/Header";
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
  const finale = useJourney((s) => s.finale);
  // Replay: overlay layers remount on each new journey epoch so they replay their original hero
  // animations from a clean state (the 3D scene and its cached assets are never remounted).
  const epoch = useJourney((s) => s.epoch);
  useEffect(() => initAnalytics(), []);
  useReducedMotionSync();
  // Preview-capture mode renders only the 3D scene (switched on after hydration to keep SSR markup identical).
  const [capture, setCapture] = useState(false);
  useEffect(() => setCapture(CAPTURE_HERO), []);
  // Standard (non-cinematic) homepage: chosen via ?view=standard, or automatic without WebGL.
  const [standard, setStandard] = useState<null | "chosen" | "no-webgl">(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") === "standard") return setStandard("chosen");
    try {
      const c = document.createElement("canvas");
      if (!(c.getContext("webgl2") || c.getContext("webgl"))) setStandard("no-webgl");
    } catch {
      setStandard("no-webgl");
    }
  }, []);

  // "Download Tripsil App" (header): the journey's own closing download composition (Stage 6) — a veiled
  // cut from anywhere in the journey (hero included), or focus on the options when already there.
  useEffect(() => {
    if (standard) return;
    const onDownload = () => {
      if (journey.getSnapshot().finale) {
        window.dispatchEvent(new Event(FOCUS_DOWNLOAD_EVENT));
        return;
      }
      void runVeil(() => journey.jumpToFinale()).then(() => window.dispatchEvent(new Event(FOCUS_DOWNLOAD_EVENT)));
    };
    window.addEventListener(DOWNLOAD_EVENT, onDownload);
    return () => window.removeEventListener(DOWNLOAD_EVENT, onDownload);
  }, [standard]);

  // Opt-in diagnostics: /?debug exposes the controller as window.__journey.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("debug")) {
      (window as unknown as { __journey: typeof journey }).__journey = journey;
    }
  }, []);

  useEffect(() => {
    if (standard) return; // the standard homepage scrolls natively
    let touchY: number | null = null;
    const isUi = (t: EventTarget | null) => t instanceof Element && !!t.closest("[data-ui]");
    // The open mobile menu owns input: scrolling / swiping / keys over it never drive the journey.
    const menuOpen = () => document.documentElement.dataset.menu === "open";

    const chapterOpen = () => false; // no full-screen content: the journey always owns scroll input
    const onWheel = (e: WheelEvent) => {
      if (chapterOpen() || menuOpen()) return;
      if (isUi(e.target) && !journey.getSnapshot().started) return;
      e.preventDefault();
      journey.impulse(wheelPixels(e));
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = isUi(e.target) || chapterOpen() || menuOpen() ? null : e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null) return;
      const y = e.touches[0].clientY;
      journey.impulse((touchY - y) * 2.4); // swipe up = forward
      touchY = y;
    };
    const onTouchEnd = () => (touchY = null);
    const onKey = (e: KeyboardEvent) => {
      if (!journey.getSnapshot().started || chapterOpen() || menuOpen()) return;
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
  }, [standard]);

  if (standard) return <StandardHome reason={standard} />;

  return (
    <>
      {/* Page/canvas backdrop matches the hero scene, so nothing light ever flashes before the first frame. */}
      <div className="hero-backdrop fixed inset-0">
        <Scene />
      </div>
      {!capture && (
        <>
          <HeroPreview />
          <Header key={`header-${epoch}`} />
          <ChatNotifications key={`chat-${epoch}`} />
          <IntroOverlay key={`intro-${epoch}`} />
          <FeatureStop key={`stop-${epoch}`} />
          <JourneyEnding key={`end-${epoch}`} />
          <JourneyVeil />
          <RenderNotice />
        </>
      )}

      <p className="sr-only" aria-live="polite">
        {finale ? "Better plans. Shared moments. Together. Download Tripsil." : started ? `Chapter ${CHAPTERS[chapterIndex].index}: ${CHAPTERS[chapterIndex].label}` : ""}
      </p>
      {/* Text alternative for the journey's feature boards. */}
      <section className="sr-only" aria-label="Tripsil features on this journey">
        <p>Scroll, swipe, or use the arrow keys to continue. Press Space to pause or resume motion.</p>
        <ul>
          {FEATURES.map((f) => (
            <li key={f.id}>
              {f.title}: {f.body}
            </li>
          ))}
        </ul>
        <a href="/?view=standard">Read the homepage as a standard page</a>
        <a href="/credits">Asset credits</a>
      </section>
    </>
  );
}
