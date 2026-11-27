"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import Logo from "../Logo";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { LOGO_REVEAL_EVENT } from "./IntroOverlay";

/**
 * Header with the single official logo element (M03/M06).
 * Hero: the logo is transformed (FLIP) from its home top-left slot to the centred slot above the
 * headline and revealed on the timeline's logo beat. Explore the Trip: the same element travels back
 * to the top-left over ~0.95 s, in sync with the original camera entry — never two logos, no jump.
 */
export default function Header() {
  const started = useJourney((s) => s.started);
  const reduced = useJourney((s) => s.reducedMotion);
  const flip = useRef<HTMLSpanElement>(null);
  const reveal = useRef<HTMLSpanElement>(null);

  // Place the logo at the hero slot (and keep it there on resize while the hero is showing).
  useLayoutEffect(() => {
    const place = () => {
      const el = flip.current;
      const slot = document.getElementById("hero-logo-slot");
      if (!el || !slot || journey.getSnapshot().started) return;
      gsap.set(el, { x: 0, y: 0, scale: 1 });
      const a = el.getBoundingClientRect();
      const b = slot.getBoundingClientRect();
      gsap.set(el, {
        x: b.left + b.width / 2 - (a.left + a.width / 2),
        y: b.top + b.height / 2 - (a.top + a.height / 2),
        scale: b.height / a.height,
        transformOrigin: "50% 50%",
      });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, []);

  // Logo beat of the hero timeline.
  useEffect(() => {
    const show = () => {
      if (!reveal.current) return;
      if (journey.getSnapshot().reducedMotion) gsap.set(reveal.current, { opacity: 1, y: 0, clipPath: "none" });
      else
        gsap.fromTo(
          reveal.current,
          { opacity: 0, y: 12, clipPath: "inset(0% 0% 100% 0%)" },
          { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power3.out" },
        );
    };
    window.addEventListener(LOGO_REVEAL_EVENT, show);
    return () => window.removeEventListener(LOGO_REVEAL_EVENT, show);
  }, []);

  // Explore the Trip: centre → top-left as one continuous element.
  useEffect(() => {
    if (!started || !flip.current) return;
    gsap.to(reveal.current, { opacity: 1, y: 0, clipPath: "none", duration: 0.3 });
    const tw = gsap.to(flip.current, { x: 0, y: 0, scale: 1, duration: reduced ? 0 : 0.95, ease: "power3.inOut" });
    return () => {
      tw.kill();
    };
  }, [started, reduced]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-5 sm:px-10 sm:py-7">
      {/* Frosted backing keeps the official logo legible over bright sky and dark foliage. Artwork unchanged. */}
      <span ref={flip} className="inline-flex will-change-transform">
        <span
          ref={reveal}
          className="logo-pending flex items-center rounded-full border border-white/60 bg-white/75 px-4 py-2 shadow-[0_6px_24px_-12px_rgba(27,51,94,0.45)] backdrop-blur-md"
        >
          <Logo size={26} />
        </span>
      </span>
    </header>
  );
}
