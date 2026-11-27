"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import gsap from "gsap";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { FEATURES } from "@/journey/config";
import TripPlanner from "./home/chapters/TripPlanner";
import { BeyondTheTrip, ChatChapter, MeetTripsil, PhotoSharing, SplitExpenses } from "./home/chapters/Pillars";
import Finale from "./home/Finale";
import { Icon } from "./home/ui";

/** Website chapter shown for each portal id. */
export const CHAPTER_VIEWS: Record<string, ComponentType> = {
  meet: MeetTripsil,
  planner: TripPlanner,
  split: SplitExpenses,
  photos: PhotoSharing,
  chat: ChatChapter,
  everyday: BeyondTheTrip,
  finale: Finale,
};

/** Optional in-chapter anchor to scroll to once a portal opens (e.g. the finale's #download). */
let pendingAnchor: string | null = null;
export function openPortalAt(id: string, anchor?: string) {
  pendingAnchor = anchor ?? null;
  journey.openPortal(id);
}

/** Edge gestures: scroll (px) needed beyond the end/start of a chapter to leave it, after the content settled. */
const EXIT_PX = 170;
/** A content scroll within this window means the gesture is still "reading", not "leaving" (trackpad inertia). */
const SETTLE_MS = 260;

type Rect = { top: number; right: number; bottom: number; left: number };

/**
 * H03 — board → full-screen website chapter.
 *
 * The chapter is real HTML (selectable, accessible, natively scrollable) in a layer below the header.
 * Expansion: its clip window starts at the board's LIVE projected screen rect (the drei <Html> card,
 * re-measured every frame while the camera swings to the board) and grows to the full content area;
 * a board-styled preview (feature title) scales with the window and hands over to the chapter.
 * Collapse is the exact reverse, back into the board, after which the car resumes.
 *
 * Scroll ownership: while a chapter is set, the journey ignores input (controller.impulse) and the
 * chapter's own scroller is the page scroller. Leaving needs a deliberate extra scroll at the end
 * (forward → next destination) or start (back → road), never the inertia of the reading gesture.
 */
export default function Portal() {
  const portal = useJourney((s) => s.portal);
  const phase = useJourney((s) => s.portalPhase);
  const reduced = useJourney((s) => s.reducedMotion);
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    if (portal) setId(portal);
  }, [portal]);

  const frame = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const lastScroll = useRef(0);
  const intent = useRef(0);

  /** Board card rect relative to the portal frame (null → no physical board, e.g. the finale). */
  const boardRect = (forId: string): Rect | null => {
    const host = frame.current;
    const card = document.querySelector(`[data-board-card="${forId}"]`);
    if (!host || !card) return null;
    const c = host.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    return { top: r.top - c.top, right: c.right - r.right, bottom: c.bottom - r.bottom, left: r.left - c.left };
  };
  const centreRect = (): Rect => {
    const c = frame.current!.getBoundingClientRect();
    return { top: c.height * 0.3, right: c.width * 0.32, bottom: c.height * 0.3, left: c.width * 0.32 };
  };

  /** Apply the clip window for blend k (0 = board rect, 1 = full frame) and size the preview to it. */
  const apply = (from: Rect, k: number) => {
    const f = frame.current;
    const p = preview.current;
    if (!f || !p) return;
    const m = 1 - k;
    const t = Math.max(0, from.top * m);
    const r = Math.max(0, from.right * m);
    const b = Math.max(0, from.bottom * m);
    const l = Math.max(0, from.left * m);
    f.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round ${14 * m}px)`;
    const c = f.getBoundingClientRect();
    const w = Math.max(1, c.width - l - r);
    p.style.transform = `translate(${l}px, ${t}px)`;
    p.style.width = `${w}px`;
    p.style.height = `${Math.max(1, c.height - t - b)}px`;
    p.style.fontSize = `${Math.min(64, Math.max(14, w / 16))}px`;
  };

  // Expand / collapse choreography.
  useLayoutEffect(() => {
    if (!id || !frame.current) return;
    tl.current?.kill();
    const state = { k: phase === "collapsing" ? 1 : 0 };
    const track = () => apply(boardRect(id) ?? centreRect(), state.k);

    if (phase === "expanding") {
      if (reduced) {
        state.k = 1;
        track();
        gsap.set(preview.current, { opacity: 0 });
        gsap.set([content.current, controls.current], { opacity: 1, y: 0 });
        journey.setPortalPhase("open");
        return;
      }
      track();
      gsap.set(preview.current, { opacity: 1 });
      gsap.set(content.current, { opacity: 0, y: 28 });
      gsap.set(controls.current, { opacity: 0 });
      tl.current = gsap
        .timeline({ onComplete: () => journey.setPortalPhase("open") })
        // 0.15–1.15 s: the window grows from the (moving) board to the full content area.
        .to(state, { k: 1, duration: 1.0, ease: "power3.inOut", onUpdate: track }, 0.15)
        .to(preview.current, { opacity: 0, duration: 0.35, ease: "power1.out" }, 0.85)
        .to(content.current, { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" }, 0.9)
        .to(controls.current, { opacity: 1, duration: 0.4 }, 1.05);
      return;
    }

    if (phase === "collapsing") {
      const done = () => {
        setId(null);
        journey.finishPortal();
      };
      if (reduced) return done();
      tl.current = gsap
        .timeline({ onComplete: done })
        .to([content.current, controls.current], { opacity: 0, y: -16, duration: 0.3, ease: "power2.in" }, 0)
        .to(preview.current, { opacity: 1, duration: 0.25 }, 0.15)
        // The camera is returning to the chase framing meanwhile: follow the board's live rect.
        .to(state, { k: 0, duration: 0.85, ease: "power3.inOut", onUpdate: track }, 0.2)
        .to(frame.current, { opacity: 0, duration: 0.25, ease: "power1.in" }, 0.95);
    }
  }, [id, phase, reduced]);

  // Open: focus the chapter for keyboard scrolling and jump to a requested anchor.
  useEffect(() => {
    if (phase !== "open" || !scroller.current) return;
    scroller.current.focus({ preventScroll: true });
    if (pendingAnchor) {
      document.getElementById(pendingAnchor)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      pendingAnchor = null;
    }
  }, [phase, reduced]);

  // New chapter → fresh scroll position and frame opacity.
  useLayoutEffect(() => {
    if (!id) return;
    if (scroller.current) scroller.current.scrollTop = 0;
    if (frame.current) frame.current.style.opacity = "1";
    intent.current = 0;
  }, [id]);

  // Edge gestures (wheel, touch, keys) — only once the chapter is open.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !id) return;
    const atEnd = () => el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    const atStart = () => el.scrollTop <= 1;
    const leave = (dir: "forward" | "back") => {
      intent.current = 0;
      journey.closePortal(dir);
    };
    const push = (dy: number) => {
      if (journey.getSnapshot().portalPhase !== "open") return;
      const settled = performance.now() - lastScroll.current > SETTLE_MS;
      if (dy > 0 && atEnd() && settled) {
        intent.current = Math.max(0, intent.current) + dy;
        if (intent.current > EXIT_PX) leave("forward");
      } else if (dy < 0 && atStart() && settled) {
        intent.current = Math.min(0, intent.current) + dy;
        if (intent.current < -EXIT_PX) leave("back");
      } else intent.current = 0;
    };
    const onScroll = () => (lastScroll.current = performance.now());
    const onWheel = (e: WheelEvent) => {
      if (journey.getSnapshot().portalPhase !== "open") {
        e.preventDefault(); // no content scrolling while the window is still moving
        return;
      }
      push(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY);
    };
    let ty: number | null = null;
    const onTouchStart = (e: TouchEvent) => (ty = e.touches[0].clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (ty === null) return;
      const y = e.touches[0].clientY;
      push((ty - y) * 1.6);
      ty = y;
    };
    const onKey = (e: KeyboardEvent) => {
      const s = journey.getSnapshot();
      if (s.portalPhase !== "open") return;
      if (e.key === "Escape") return leave("back");
      if ((e.target as Element)?.closest?.("input, textarea, select")) return;
      const settled = performance.now() - lastScroll.current > SETTLE_MS;
      if (settled && atEnd() && (e.key === "PageDown" || e.key === "ArrowDown" || e.key === "End" || (e.key === " " && !e.shiftKey))) {
        e.preventDefault();
        leave("forward");
      } else if (settled && atStart() && (e.key === "PageUp" || e.key === "ArrowUp" || e.key === "Home")) {
        e.preventDefault();
        leave("back");
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [id]);

  useEffect(() => () => void tl.current?.kill(), []);

  if (!id) return null;
  const View = CHAPTER_VIEWS[id] ?? Finale;
  const feature = FEATURES.find((f) => f.id === id);
  const finale = id === "finale";
  const next = feature ? FEATURES[FEATURES.indexOf(feature) + 1] : undefined;

  return (
    <div data-ui className="portal fixed inset-x-0 bottom-0 top-16 z-[35] lg:top-[72px]">
      <div ref={frame} className="absolute inset-0 overflow-hidden bg-white" style={{ clipPath: "inset(50% 50% 50% 50%)" }}>
        <div
          ref={scroller}
          tabIndex={-1}
          role="region"
          aria-label={feature ? `${feature.title} — homepage chapter` : "Tripsil — how it works, FAQ and download"}
          className="portal-scroll absolute inset-0 overflow-y-auto overscroll-contain outline-none"
        >
          <div ref={content}>
            <View />
            {!finale && (
              <div className="bg-white">
                <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center px-6 pb-24 pt-8 text-center text-navy sm:px-10">
                  <span className="h-px w-24 bg-navy/15" />
                  <p className="mt-10 text-[13px] font-semibold uppercase tracking-[0.2em] text-navy/45">
                    {next ? `Next stop · ${next.title}` : "Next stop · the rest of Tripsil"}
                  </p>
                  <button
                    type="button"
                    onClick={() => journey.closePortal("forward")}
                    className="mt-5 inline-flex h-14 items-center gap-3 rounded-full bg-navy px-8 text-[16px] font-semibold text-white transition-colors hover:bg-[#13274a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30"
                  >
                    Continue the journey <Icon name="arrowDown" className="h-5 w-5" />
                  </button>
                  <p className="mt-4 text-[14px] font-medium text-navy/50">or keep scrolling</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Board-styled preview that grows with the window (the board's own title), then hands over. */}
        <div ref={preview} aria-hidden className="pointer-events-none absolute left-0 top-0 grid place-items-center overflow-hidden bg-white text-navy" style={{ opacity: 0 }}>
          <div className="px-[1em] text-center">
            <p className="text-[0.28em] font-semibold uppercase tracking-[0.22em] text-blue">{feature?.eyebrow ?? "Tripsil"}</p>
            <p className="mt-[0.15em] text-[1em] font-bold leading-[1.05] tracking-[-0.03em]">{feature?.title ?? "Your next trip starts here"}</p>
            {feature && <p className="mt-[0.3em] text-[0.38em] font-medium text-navy/60">{feature.body}</p>}
          </div>
        </div>

        {/* Section controls: return to the road (stay at the board) or skip ahead. */}
        <div ref={controls} className="pointer-events-none absolute right-4 top-4 z-10 flex gap-2 sm:right-8 sm:top-6" style={{ opacity: 0 }}>
          <button
            type="button"
            onClick={() => journey.closePortal("back")}
            className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full border border-navy/10 bg-white/95 px-4 text-[13px] font-semibold text-navy shadow-[0_8px_24px_-16px_rgba(27,51,94,0.6)] transition-colors hover:border-navy/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/25"
          >
            <span aria-hidden>←</span> Back to the road
          </button>
          {!finale && (
            <button
              type="button"
              onClick={() => journey.closePortal("forward")}
              className="pointer-events-auto hidden h-10 items-center gap-2 rounded-full bg-navy px-4 text-[13px] font-semibold text-white shadow-[0_8px_24px_-16px_rgba(27,51,94,0.6)] transition-colors hover:bg-[#13274a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/25 sm:inline-flex"
            >
              Continue the journey <span aria-hidden>→</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
