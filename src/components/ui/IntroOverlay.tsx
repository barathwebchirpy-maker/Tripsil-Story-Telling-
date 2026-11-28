"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/** Fired at the logo beat of the hero timeline; the Header owns the (single) logo element. */
export const LOGO_REVEAL_EVENT = "tripsil:logo-reveal";

/**
 * Hero (M-A): car first, then a cinematic title.
 * Layout/composition of the approved Phase 1 hero is preserved (title above the centred car, CTA
 * below); the logo slot sits above the title and is filled by the Header logo (one element, FLIP).
 *
 * Timeline (t = 0 when the first hero visual — matching still or live scene — is on screen):
 *   0.35–1.25  headline rises from behind the car (mask bottom = car roof line)
 *   0.90–1.65  subheading masked line reveal
 *   1.65–2.25  logo reveal (Header)
 *   1.90–2.50  Explore the Trip (or as soon as the live car is ready, if later — never shown disabled)
 *   2.40       conversation notifications start
 */
export default function IntroOverlay() {
  const started = useJourney((s) => s.started);
  const ready = useJourney((s) => s.ready);
  const heroVisible = useJourney((s) => s.heroVisible);
  const reduced = useJourney((s) => s.reducedMotion);
  const h1Mask = useRef<HTMLDivElement>(null);
  const h1 = useRef<HTMLHeadingElement>(null);
  const sub = useRef<HTMLParagraphElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const rise = useRef(0);
  const played = useRef(false);
  // The CTA appears at its beat (1.9 s) or when the live car is ready — whichever is later — so it is
  // usable the moment it is visible (never shown disabled).
  const [ctaBeat, setCtaBeat] = useState(false);
  // Stage 8: the reading-first link needs no car, so it appears with the subline (not after the CTA's
  // wait for the live car) — usable sooner on slow devices, and the hero's text paints early (LCP).
  const [linkBeat, setLinkBeat] = useState(false);

  /** Mask the headline down to the car's roof line so it emerges from behind the car, not out of thin air. */
  useLayoutEffect(() => {
    const fit = () => {
      const mask = h1Mask.current;
      const el = h1.current;
      if (!mask || !el || journey.getSnapshot().started) return;
      const portrait = window.innerWidth / window.innerHeight < 0.9;
      const roof = window.innerHeight * (portrait ? 0.44 : 0.43); // car roof line in the hero framing (measured on the hero still)
      const r = el.getBoundingClientRect();
      const y = Number(gsap.getProperty(el, "y")) || 0;
      const bottom = r.bottom - y; // untransformed position
      const gap = Math.max(12, roof - bottom);
      mask.style.paddingBottom = `${gap}px`;
      mask.style.marginBottom = `${-gap}px`;
      rise.current = gap + r.height;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!heroVisible || started || played.current) return;
    played.current = true;
    const els = [h1.current, sub.current, cta.current];
    if (els.some((e) => !e)) return;
    if (reduced) {
      gsap.set([h1.current, sub.current], { opacity: 1, y: 0, yPercent: 0 });
      setCtaBeat(true);
      setLinkBeat(true);
      window.dispatchEvent(new Event(LOGO_REVEAL_EVENT));
      journey.markHeroIntroDone();
      return;
    }
    const tl = gsap.timeline();
    tl.fromTo(h1.current, { y: rise.current, opacity: 1 }, { y: 0, duration: 0.9, ease: "power3.out" }, 0.35)
      .fromTo(sub.current, { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.75, ease: "power3.out" }, 0.9)
      .call(() => setLinkBeat(true), [], 1.2)
      .call(() => window.dispatchEvent(new Event(LOGO_REVEAL_EVENT)), [], 1.65)
      .call(() => setCtaBeat(true), [], 1.9)
      .call(() => journey.markHeroIntroDone(), [], 2.4);
    return () => {
      tl.progress(1).kill();
    };
  }, [heroVisible, started, reduced]);

  useEffect(() => {
    if (!ctaBeat || !ready || started || !cta.current) return;
    if (reduced) gsap.set(cta.current, { opacity: 1, y: 0 });
    else gsap.fromTo(cta.current, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power2.out" });
  }, [ctaBeat, ready, started, reduced]);

  // Explore the Trip: copy retracts upward while the original camera entry runs (logo travels in Header).
  useEffect(() => {
    if (!started) return;
    const els = [h1.current, sub.current].filter(Boolean);
    const tl = gsap.timeline();
    tl.to(sub.current, { yPercent: -60, opacity: 0, duration: 0.45, ease: "power2.in" }, 0)
      .to(h1.current, { y: -28, opacity: 0, duration: 0.55, ease: "power2.in" }, 0.05)
      .to(cta.current, { y: 10, opacity: 0, duration: 0.4, ease: "power2.in" }, 0);
    return () => {
      tl.kill();
      gsap.set(els, { clearProps: "transform" });
    };
  }, [started]);

  return (
    <>
      {/* Contrast scrim: separate from the text, no card. Centred under the title, light at the corners. */}
      <div aria-hidden className={`hero-scrim pointer-events-none fixed inset-0 z-[25] transition-opacity duration-1000 ${started ? "opacity-0" : "opacity-100"}`} />

      <div
        data-ui
        aria-hidden={started}
        className={`pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-6 pb-12 pt-[88px] text-center transition-opacity delay-300 duration-700 sm:pb-14 lg:pt-[104px] ${
          started ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="hero-text flex flex-col items-center">
          {/* Slot for the official logo (rendered once, by the Header, and moved here with a FLIP transform). */}
          <div id="hero-logo-slot" aria-hidden className="mb-4 h-[44px] w-[150px] sm:mb-5 sm:h-[54px] sm:w-[184px]" />
          <div ref={h1Mask} className="hero-mask">
            <h1
              ref={h1}
              className="hero-reveal text-[clamp(32px,10.2vw,44px)] font-bold sm:text-[clamp(40px,5vw,76px)] leading-[1.04] tracking-[-0.035em] text-white"
            >
              Beyond the <span className="text-[#8CCBFF]">Trip</span>
            </h1>
          </div>
          <div className="hero-mask">
            <p
              ref={sub}
              className="hero-reveal mx-auto mt-4 max-w-[34ch] text-balance text-[15px] font-medium leading-relaxed text-[#E4EDF7] sm:mt-5 sm:max-w-[52ch] sm:text-[18px]"
            >
              Plan trips. Split everyday expenses. Share photos. Stay connected.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center">
        <button
          ref={cta}
          type="button"
          data-hero-cta
          disabled={!ready || started}
          tabIndex={started ? -1 : 0}
          onClick={() => journey.start()}
          className="hero-reveal pointer-events-auto rounded-full bg-blue px-9 py-4 text-[15px] font-semibold tracking-[0.01em] text-white shadow-[0_10px_30px_-10px_rgba(2,115,252,0.7)] transition-[background-color,box-shadow] duration-300 hover:bg-[#0062dc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30 active:scale-[0.98] disabled:cursor-progress disabled:bg-[#3d8dfd]"
        >
          {ready ? "Explore the Trip" : "Preparing the road…"}
        </button>
        {/* Conventional alternative (H-brief §12): the same homepage as a normally scrolling page. */}
        <a
          href="/?view=standard"
          tabIndex={started ? -1 : 0}
          className={`pointer-events-auto mt-4 text-[13px] font-semibold text-white/75 underline-offset-4 transition-opacity duration-700 [text-shadow:0_1px_10px_rgba(4,10,22,0.5)] hover:text-white hover:underline ${
            linkBeat && !started ? "opacity-100" : "opacity-0"
          }`}
        >
          Prefer reading? View the standard homepage
        </a>
        </div>
      </div>
    </>
  );
}
