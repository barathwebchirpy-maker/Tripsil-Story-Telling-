"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { FEATURES, type Feature } from "@/journey/config";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/**
 * Feature-stop side typography (master brief §24–27).
 *
 * The display stays on its side of the viewport (CameraRig framing); this overlay sets the feature's
 * label, benefit headline and supporting copy on the OPPOSITE side (below the display in portrait),
 * in the hero's motion language: masked line reveals, short vertical travel, power3 easing.
 *
 * One clock with the display activation (BoardCard ACTIVATION), t = presentation start:
 *   0.25–1.00  directional readability gradient (with the background focus)
 *   0.55–1.20  label
 *   0.60–1.30  headline
 *   1.00–1.60  supporting text
 *   1.70–2.10  "Continue the journey" control
 * Exit (scroll on / control / Esc): supporting text → headline → label retract, gradient clears
 * (~0.7 s), then the car resumes (journey.finishFeature()).
 */
export default function FeatureStop() {
  const featureId = useJourney((s) => s.feature);
  const phase = useJourney((s) => s.featurePhase);
  const reduced = useJourney((s) => s.reducedMotion);
  const [feature, setFeature] = useState<Feature | null>(null);
  useEffect(() => {
    if (featureId) setFeature(FEATURES.find((f) => f.id === featureId) ?? null);
  }, [featureId]);

  const shade = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLParagraphElement>(null);
  const cont = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const exiting = phase === "exit";
  const active = !!featureId && !exiting;

  useLayoutEffect(() => {
    if (!feature) return;
    tl.current?.kill();
    const lines = [label.current, title.current, body.current];
    if (active) {
      if (reduced) {
        gsap.set(lines, { yPercent: 0, opacity: 1 });
        gsap.set([shade.current, cont.current], { opacity: 1, y: 0 });
        return;
      }
      gsap.set(lines, { yPercent: 110, opacity: 0 });
      gsap.set(shade.current, { opacity: 0 });
      gsap.set(cont.current, { opacity: 0, y: 10 });
      tl.current = gsap
        .timeline()
        .to(shade.current, { opacity: 1, duration: 0.75, ease: "power2.out" }, 0.25)
        .to(label.current, { yPercent: 0, opacity: 1, duration: 0.65, ease: "power3.out" }, 0.55)
        .to(title.current, { yPercent: 0, opacity: 1, duration: 0.7, ease: "power3.out" }, 0.6)
        .to(body.current, { yPercent: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, 1.0)
        .to(cont.current, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, 1.7);
      return;
    }
    if (!exiting) return;
    const done = () => {
      journey.finishFeature();
      setFeature(null);
    };
    if (reduced) {
      done();
      return;
    }
    tl.current = gsap
      .timeline({ onComplete: done })
      .to(cont.current, { opacity: 0, y: 8, duration: 0.2, ease: "power2.in" }, 0)
      .to(body.current, { yPercent: -60, opacity: 0, duration: 0.3, ease: "power2.in" }, 0)
      .to(title.current, { yPercent: -45, opacity: 0, duration: 0.36, ease: "power2.in" }, 0.08)
      .to(label.current, { yPercent: -60, opacity: 0, duration: 0.3, ease: "power2.in" }, 0.12)
      .to(shade.current, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, 0.15);
  }, [feature, active, exiting, reduced]);

  useEffect(() => () => void tl.current?.kill(), []);

  if (!feature) return null;
  // Display on the right of the road → it sits on the right of the viewport → copy on the left.
  const copyLeft = feature.side === "right";
  return (
    <div data-ui className="pointer-events-none fixed inset-0 z-30" role="region" aria-label={`${feature.eyebrow} feature`}>
      <div ref={shade} aria-hidden className={`feature-shade absolute inset-0 opacity-0 ${copyLeft ? "feature-shade--left" : "feature-shade--right"}`} />
      <div
        className={`absolute inset-x-0 bottom-24 flex px-6 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:px-[6vw] ${
          copyLeft ? "sm:justify-start" : "sm:justify-end"
        }`}
      >
        <div className="feature-copy w-full max-w-[34rem] text-left sm:w-[40vw]" aria-live="polite">
          <div className="overflow-hidden pb-1">
            <p ref={label} className="text-[13px] font-bold uppercase tracking-[0.24em] text-[#8CCBFF] opacity-0 sm:text-[14px]">
              {feature.eyebrow}
            </p>
          </div>
          <div className="-mb-2 overflow-hidden pb-2">
            <h2 ref={title} className="mt-3 text-balance text-[clamp(36px,4.8vw,72px)] font-bold leading-[1.02] tracking-[-0.035em] text-white opacity-0 sm:mt-4">
              {feature.title}
            </h2>
          </div>
          <div className="overflow-hidden pb-1">
            <p ref={body} className="mt-3 max-w-[36ch] text-[16px] font-medium leading-relaxed text-[#E4EDF7] opacity-0 sm:mt-5 sm:text-[20px]">
              {feature.body}
            </p>
          </div>
          <div ref={cont} className="mt-7 flex items-center gap-4 opacity-0 sm:mt-9">
            <button
              type="button"
              onClick={() => journey.exitFeature("forward")}
              className="pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full border border-white/35 px-5 text-[14px] font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              Continue the journey
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
                <path d="M12 5v14m-6-6 6 6 6-6" />
              </svg>
            </button>
            <span className="hidden text-[13px] font-medium text-white/60 sm:inline">or keep scrolling</span>
          </div>
        </div>
      </div>
    </div>
  );
}
