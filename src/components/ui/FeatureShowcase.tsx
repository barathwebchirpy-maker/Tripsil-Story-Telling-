"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { FEATURES, SHOWCASE_BOARDS, type Feature } from "@/journey/config";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/**
 * M10/M13–M15 feature copy for showcase boards (benchmark: Expense Splitting).
 *
 * The board stays on its own side of the viewport (CameraRig framing); this overlay presents the
 * approved copy on the opposite side (below the board in portrait) with the hero's motion language:
 * masked line reveals, short vertical travel, power3 easing. One timeline per open/close.
 *
 * Opening (t = board activated; vehicle decelerating 0–0.8 s, camera framing 0.1–0.75 s,
 * background focus 0.15–0.75 s in FocusBlur):
 *   0.15–0.75  directional readability gradient
 *   0.35–0.85  label
 *   0.40–0.95  headline
 *   0.65–1.10  supporting text
 *   0.85–1.20  close control → stable composition
 * Closing (board click, close control, Esc, scroll): reverse in ~0.6 s while the car resumes.
 */
export default function FeatureShowcase() {
  const focusedId = useJourney((s) => s.focusedBoard);
  const reduced = useJourney((s) => s.reducedMotion);
  const target = focusedId && SHOWCASE_BOARDS.has(focusedId) ? FEATURES.find((f) => f.id === focusedId) ?? null : null;
  // The overlay outlives the focus while its close animation plays.
  const [feature, setFeature] = useState<Feature | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (target) {
      setFeature(target);
      setOpen(true);
    } else setOpen(false);
  }, [target]);

  const root = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLParagraphElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    if (!feature) return;
    const lines = [label.current, title.current, body.current];
    tl.current?.kill();
    if (open) {
      if (reduced) {
        gsap.set(lines, { yPercent: 0, opacity: 1 });
        gsap.set([shade.current, close.current], { opacity: 1, y: 0 });
        tl.current = null;
      } else {
        tl.current = gsap
          .timeline()
          .fromTo(shade.current, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.out" }, 0.15)
          .fromTo(label.current, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: "power3.out" }, 0.35)
          .fromTo(title.current, { yPercent: 105, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, 0.4)
          .fromTo(body.current, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0.65)
          .fromTo(close.current, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power2.out" }, 0.85);
      }
      // Keyboard users land on the close control once it is visible (no scroll jump).
      const t = setTimeout(() => {
        if (document.activeElement && document.activeElement !== document.body) close.current?.focus({ preventScroll: true });
      }, reduced ? 0 : 900);
      return () => clearTimeout(t);
    }
    const done = () => setFeature(null);
    if (reduced) {
      done();
      return;
    }
    tl.current = gsap
      .timeline({ onComplete: done })
      .to(close.current, { y: 8, opacity: 0, duration: 0.25, ease: "power2.in" }, 0)
      .to(body.current, { yPercent: -60, opacity: 0, duration: 0.3, ease: "power2.in" }, 0)
      .to(title.current, { yPercent: -45, opacity: 0, duration: 0.36, ease: "power2.in" }, 0.08)
      .to(label.current, { yPercent: -60, opacity: 0, duration: 0.3, ease: "power2.in" }, 0.12)
      .to(shade.current, { opacity: 0, duration: 0.55, ease: "power2.inOut" }, 0.1);
  }, [open, feature, reduced]);

  useEffect(() => () => void tl.current?.kill(), []);

  if (!feature) return null;
  const index = FEATURES.indexOf(feature);
  // Board on the right of the viewport → copy on the left, and vice versa. Portrait: copy below.
  const copyLeft = feature.side === "right";
  return (
    <div
      ref={root}
      data-ui
      className="pointer-events-none fixed inset-0 z-30"
      role="region"
      aria-label={`${feature.title} feature`}
      aria-live="polite"
    >
      <div
        ref={shade}
        aria-hidden
        className={`showcase-shade absolute inset-0 opacity-0 ${copyLeft ? "showcase-shade--left" : "showcase-shade--right"}`}
      />
      <div
        className={`absolute inset-x-0 bottom-[132px] flex px-6 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:px-[6vw] ${
          copyLeft ? "sm:justify-start" : "sm:justify-end"
        }`}
      >
        <div className="showcase-copy w-full max-w-[30rem] text-left sm:w-[38vw]">
          <div className="overflow-hidden pb-1">
            <p ref={label} className="text-[13px] font-semibold uppercase tracking-[0.22em] text-[#8CCBFF] opacity-0 sm:text-[14px]">
              <span className="tabular-nums text-white/55">
                {String(index + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}
              </span>
              <span className="mx-3 inline-block h-px w-6 translate-y-[-4px] bg-white/30" />
              {feature.eyebrow}
            </p>
          </div>
          <div className="-mb-2 overflow-hidden pb-2">
            <h2
              ref={title}
              className="mt-3 text-[clamp(34px,4.4vw,64px)] font-bold leading-[1.04] tracking-[-0.03em] text-white opacity-0 sm:mt-4"
            >
              {feature.title}
            </h2>
          </div>
          <div className="overflow-hidden pb-1">
            <p ref={body} className="mt-3 text-[16px] font-medium leading-relaxed text-[#E4EDF7] opacity-0 sm:mt-5 sm:text-[19px]">
              {feature.body}
            </p>
          </div>
          <button
            ref={close}
            type="button"
            onClick={() => journey.clearFocus()}
            className="pointer-events-auto mt-6 inline-flex items-center gap-2.5 rounded-full bg-white/90 px-6 py-3 text-[14px] font-semibold text-navy opacity-0 shadow-[0_10px_30px_-14px_rgba(0,0,0,0.5)] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40 sm:mt-8 sm:text-[15px]"
            aria-label={`Close ${feature.title} and continue the journey`}
          >
            <span aria-hidden className="text-[18px] leading-none">
              ×
            </span>
            Continue the journey
          </button>
        </div>
      </div>
    </div>
  );
}
