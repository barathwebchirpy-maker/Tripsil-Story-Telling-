"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { preload } from "react-dom";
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
import type { StandardReason } from "./StandardHome";
import { DOWNLOAD_EVENT } from "./ui/Header";
import HeroPreview from "./HeroPreview";
import { CAPTURE_HERO } from "@/journey/capture";
import { MOBILE } from "@/three/device";
import { ASSETS } from "@/assets";
import { RENDER_EVENT } from "@/journey/renderEvents";

const Scene = dynamic(() => import("@/three/Scene"), { ssr: false });
const StandardHome = dynamic(() => import("./StandardHome"), { loading: () => <p className="p-6" role="status">Opening the Tripsil homepage…</p> });

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Normalise wheel deltas across mice (lines/pages) and trackpads (pixels). */
function wheelPixels(e: WheelEvent) {
  const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
  return Math.max(-240, Math.min(240, e.deltaY * scale));
}

// The board faces use nested CSS perspective. Some renderers parse the property but
// flatten the layers. In that case a full-width board can project to a few pixels.
function canProjectBoards() {
  if (matchMedia("(-webkit-transform-3d)").matches) return true;
  const frame = document.createElement("div");
  const face = document.createElement("div");
  frame.style.cssText = "position:fixed;left:0;top:0;width:100px;height:100px;perspective:200px;visibility:hidden;pointer-events:none";
  face.style.cssText = "width:40px;height:40px;transform:translateZ(100px)";
  frame.append(face);
  document.body.append(frame);
  const width = face.getBoundingClientRect().width;
  frame.remove();
  return width > 60;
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
  const [standard, setStandard] = useState<StandardReason | null>(null);
  const [canRender, setCanRender] = useState(false);
  const sceneReady = useJourney(s => s.ready && s.live);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") === "standard") return setStandard("chosen");
    // Canvas reports context-creation failures to SceneBoundary. Creating another GL context here
    // would serialize GPU initialization on the main thread before the poster can paint.
    if (!window.WebGL2RenderingContext) return setStandard("no-webgl");
    if (!canProjectBoards()) return setStandard("unavailable");
    const car = ASSETS.car, sky = ASSETS.hdri;
    if (car) preload((MOBILE && car.liteUrl) || car.url, { as: "fetch", crossOrigin: "anonymous" });
    if (sky) preload((MOBILE && sky.dayLite) || sky.day, { as: "fetch", crossOrigin: "anonymous" });
    setCanRender(true);
  }, []);
  useEffect(() => {
    if (!canRender || standard || sceneReady) return;
    // A stalled asset or a renderer which never presents gets a real, usable homepage.
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => { clearTimeout(timer); if (!document.hidden) timer = setTimeout(() => setStandard("unavailable"), 35000); };
    arm(); document.addEventListener("visibilitychange", arm);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", arm); };
  }, [canRender, standard, sceneReady]);
  useEffect(() => {
    if (standard) return;
    let losses = 0, timer: ReturnType<typeof setTimeout>;
    const health = (event: Event) => {
      const kind = (event as CustomEvent).detail;
      if (kind === "restored") clearTimeout(timer);
      if (kind !== "lost") return;
      clearTimeout(timer);
      if (++losses >= 2) setStandard("unavailable");
      else timer = setTimeout(() => setStandard("unavailable"), 8000);
    };
    window.addEventListener(RENDER_EVENT, health);
    return () => { clearTimeout(timer); window.removeEventListener(RENDER_EVENT, health); };
  }, [standard]);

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
    let freshTouch = false;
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
      freshTouch = true;
      touchY = isUi(e.target) || chapterOpen() || menuOpen() ? null : e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null) return;
      const y = e.touches[0].clientY;
      journey.impulse((touchY - y) * 2.4, freshTouch);
      freshTouch = false;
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
        journey.impulse(e.key === "PageDown" ? 420 : 200, !e.repeat);
      } else if (!interactive && (e.key === "ArrowUp" || e.key === "PageUp")) {
        e.preventDefault();
        journey.impulse(e.key === "PageUp" ? -420 : -200, !e.repeat);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [standard]);

  if (standard) return <StandardHome reason={standard} />;

  return (
    <>
      {/* Page/canvas backdrop matches the hero scene, so nothing light ever flashes before the first frame. */}
      <div className="hero-backdrop fixed inset-0">
        {canRender && <SceneBoundary onFailure={() => setStandard("unavailable")}><Scene /></SceneBoundary>}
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
