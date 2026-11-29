"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { markJourney } from "@/journey/diagnostics";

export const LOGO_REVEAL_EVENT = "tripsil:logo-reveal";

export default function IntroOverlay() {
  const started = useJourney((s) => s.started);
  const ready = useJourney((s) => s.ready && s.live);
  const visible = useJourney((s) => s.heroVisible);
  const reduced = useJourney((s) => s.reducedMotion);
  const title = useRef<HTMLHeadingElement>(null);
  const subtitle = useRef<HTMLParagraphElement>(null);
  const cta = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!visible || started) return;
    const lines = [title.current, subtitle.current];
    markJourney("intro-begin");
    const showLogo = () => window.dispatchEvent(new Event(LOGO_REVEAL_EVENT));
    const done = () => { journey.markHeroIntroDone(); markJourney("intro-end"); };
    if (reduced) {
      gsap.set(lines, { opacity: 1, yPercent: 0 });
      showLogo();
      done();
      return;
    }
    // Each line moves inside its own reserved mask. Even the first reveal frame clears the roof.
    const timeline = gsap.timeline({ onComplete: done })
      .call(showLogo, [], 0.06)
      .fromTo(title.current, { yPercent: 85, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.84, ease: "power3.out" }, 0.22)
      .fromTo(subtitle.current, { yPercent: 75, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.82, ease: "power3.out" }, 0.78);
    return () => { timeline.kill(); };
  }, [visible, started, reduced]);

  useEffect(() => {
    if (!started) return;
    const tween = gsap.to([title.current, subtitle.current, cta.current], { y: -12, opacity: 0, duration: reduced ? 0 : 0.4, ease: "power2.in" });
    return () => { tween.kill(); };
  }, [started, reduced]);

  return (
    <>
      <div aria-hidden className={`hero-scrim pointer-events-none fixed inset-0 z-[25] transition-opacity duration-1000 ${started ? "opacity-0" : "opacity-100"}`} />
      <div data-ui aria-hidden={started} inert={started} className={`hero-overlay pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-5 text-center transition-opacity delay-300 duration-700 ${started ? "opacity-0" : "opacity-100"}`}>
        <div className="hero-text flex flex-col items-center">
          <div id="hero-logo-slot" aria-hidden />
          <div className="hero-mask">
            <h1 ref={title} className="hero-reveal font-bold leading-[1.04] tracking-[-0.035em] text-white">
              Beyond the <span className="text-[#8CCBFF]">Trip</span>
            </h1>
          </div>
          <div className="hero-mask hero-subtitle">
            <p ref={subtitle} className="hero-reveal mx-auto text-balance font-medium text-[#E4EDF7]">
              Plan trips. Split everyday expenses. Share photos. Stay connected.
            </p>
          </div>
        </div>
        <div className="hero-actions flex flex-col items-center">
          <button ref={cta} type="button" data-hero-cta disabled={!ready || started} onClick={() => journey.start()}
            className="pointer-events-auto rounded-full bg-blue px-9 py-4 text-[15px] font-semibold text-white shadow-[0_10px_30px_-10px_rgba(2,115,252,0.7)] transition-colors hover:bg-[#0062dc] focus-visible:ring-4 focus-visible:ring-blue/30 disabled:invisible">
            {ready ? "Explore the Trip" : "Preparing the road…"}
          </button>
          <a href="/?view=standard" className="pointer-events-auto mt-4 text-[13px] font-semibold text-white/80 underline-offset-4 [text-shadow:0_1px_10px_rgba(4,10,22,0.5)] hover:underline">
            Prefer reading? View the standard homepage
          </a>
        </div>
      </div>
    </>
  );
}
