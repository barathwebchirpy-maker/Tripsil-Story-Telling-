"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { FEATURES, type Feature } from "@/journey/config";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { portraitCopyTop, useViewportMode } from "@/journey/viewport";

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
 * Exit (scroll on / Esc): supporting text → headline → label retract, gradient clears
 * (~0.7 s), then the car resumes (journey.finishFeature()).
 */
export default function FeatureStop() {
  const featureId = useJourney((s) => s.feature);
  const phase = useJourney((s) => s.featurePhase);
  const reduced = useJourney((s) => s.reducedMotion);
  const [feature, setFeature] = useState<Feature | null>(null);
  useEffect(() => {
    if (featureId) setFeature(FEATURES.find((f) => f.id === featureId) ?? null);
    // Presentation cleared without an exit choreography (header Download jump, Replay): drop the copy.
    else if (phase === "idle") setFeature(null);
  }, [featureId, phase]);
  const vp = useViewportMode();

  const shade = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLParagraphElement>(null);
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
        gsap.set(shade.current, { opacity: 1 });
        return;
      }
      gsap.set(lines, { yPercent: 110, opacity: 0 });
      gsap.set(shade.current, { opacity: 0 });
      tl.current = gsap
        .timeline()
        .to(shade.current, { opacity: 1, duration: 0.75, ease: "power2.out" }, 0.25)
        .to(label.current, { yPercent: 0, opacity: 1, duration: 0.65, ease: "power3.out" }, 0.55)
        .to(title.current, { yPercent: 0, opacity: 1, duration: 0.7, ease: "power3.out" }, 0.6)
        .to(body.current, { yPercent: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, 1.0);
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
      .to(body.current, { yPercent: -60, opacity: 0, duration: 0.3, ease: "power2.in" }, 0)
      .to(title.current, { yPercent: -45, opacity: 0, duration: 0.36, ease: "power2.in" }, 0.08)
      .to(label.current, { yPercent: -60, opacity: 0, duration: 0.3, ease: "power2.in" }, 0.12)
      .to(shade.current, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, 0.15);
  }, [feature, active, exiting, reduced]);

  useEffect(() => () => void tl.current?.kill(), []);

  if (!feature) return null;
  // Display on the right of the road → it sits on the right of the viewport → copy on the left.
  const copyLeft = feature.side === "right";
  // Stage 8 layouts: portrait = copy stacked directly under the board (CameraRig pins the board below
  // the header); short landscape = side layout with compact type; otherwise the desktop side layout.
  const portrait = vp.portrait;
  const mobilePortrait = portrait && vp.w < 640;
  const short = vp.short;
  const shadeClass = portrait ? "feature-shade--bottom" : copyLeft ? "feature-shade--left" : "feature-shade--right";
  const shades: Record<string, [number, number]> = {
    meet: [0.6, 0.36],
    planner: [0.61, 0.37],
    organize: [0.6, 0.36],
    split: [0.62, 0.38],
    photos: [0.6, 0.36],
    chat: [0.63, 0.39],
    everyday: [0.64, 0.4],
  };
  const [strong, mid] = shades[feature.id] ?? [0.6, 0.36];
  const copyTop = portrait ? portraitCopyTop(vp.w, vp.h) : 0;
  const shadeStyle = {
    "--shade-strong": strong,
    "--shade-mid": mid,
    "--shade-bottom": mobilePortrait ? 0.56 : portrait ? 0.5 : Math.min(0.72, strong + 0.08),
    "--copy-top": `${copyTop}px`,
    "--shade-mid-stop": `${mobilePortrait ? 36 : 52}px`,
    "--shade-bottom-stop": `${mobilePortrait ? 174 : 210}px`,
  } as CSSProperties;
  return (
    <div data-ui className="pointer-events-none fixed inset-0 z-30" role="region" aria-label={`${feature.eyebrow} feature`}>
      <div ref={shade} aria-hidden className={`feature-shade absolute inset-0 opacity-0 ${shadeClass}`} style={shadeStyle} />
      <div
        className={
          portrait
            ? `absolute inset-x-0 bottom-0 flex flex-col items-center justify-start overflow-hidden px-5 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-[7vw] ${mobilePortrait ? "feature-copy-layout--balanced" : ""}`
            : `absolute inset-y-0 flex items-center ${short ? "px-[4vw] pt-14" : "px-[6vw] pt-10"} ${copyLeft ? "left-0 justify-start" : "right-0 justify-end"}`
        }
        // Landscape: the board spans 45–95 % of the width on its side, so the copy column ends at 43 %.
        style={portrait ? { top: copyTop } : { width: "43vw" }}
      >
        <div className={`feature-copy w-full text-left ${portrait ? "max-w-[40rem]" : "max-w-[34rem]"}`} aria-live="polite">
          <div className="overflow-hidden pb-1">
            <p ref={label} className={`font-bold uppercase tracking-[0.16em] text-[#A9D9FF] opacity-0 ${portrait || short ? "text-[12.5px] sm:text-[14px]" : "text-[15px] lg:text-[16px]"}`}>
              {feature.eyebrow}
            </p>
          </div>
          <div className="-mb-2 overflow-hidden pb-2">
            <h2
              ref={title}
              className={`text-balance font-bold leading-[1.04] tracking-[-0.03em] text-white opacity-0 ${
                portrait ? "mt-2 text-[clamp(26px,7.4vw,38px)]" : short ? "mt-2 text-[clamp(22px,6.4vh,34px)]" : "mt-4 text-[clamp(32px,4.6vw,72px)]"
              }`}
            >
              {feature.title}
            </h2>
          </div>
          <div className="overflow-hidden pb-1">
            <p
              ref={body}
              className={`max-w-[40ch] font-medium leading-relaxed text-[#E4EDF7] opacity-0 ${
                portrait ? "mt-2.5 text-[clamp(14.5px,3.9vw,17px)] leading-[1.58]" : short ? "mt-2 text-[13.5px] leading-snug" : "mt-5 text-[17px] lg:text-[20px]"
              }`}
            >
              {feature.body}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
