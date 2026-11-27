"use client";

import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/**
 * Car reveal screen: title + Explore the Trip.
 * Phase 1 layout and entry are preserved (centred car, title above, CTA below).
 * R3 Stage A: eyebrow removed; white Plus Jakarta Sans title + one subline over an
 * independent, subtle top scrim so the text stays readable at every orbit angle.
 */
export default function IntroOverlay() {
  const started = useJourney((s) => s.started);
  const ready = useJourney((s) => s.ready);

  return (
    <>
      {/* Contrast scrim: separate from the text, no card. Centred under the title, light at the corners (logo). */}
      <div aria-hidden className={`hero-scrim pointer-events-none fixed inset-0 z-[25] transition-opacity duration-1000 ${started ? "opacity-0" : "opacity-100"}`} />

      <div
        data-ui
        aria-hidden={started}
        className={`pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-6 pb-14 pt-24 text-center transition-opacity duration-1000 sm:pb-16 sm:pt-32 ${
          started ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="intro-rise hero-text">
          <h1 className="text-[clamp(40px,5vw,76px)] font-medium leading-[1.02] tracking-[-0.035em] text-white">
            Beyond the <span className="font-bold">Trip</span>
          </h1>
          <p className="mx-auto mt-4 max-w-[34ch] text-balance text-[15px] font-medium leading-relaxed text-white sm:mt-5 sm:max-w-[52ch] sm:text-[18px]">
            Plan trips. Split everyday expenses. Share photos. Stay connected.
          </p>
        </div>

        <button
          type="button"
          disabled={!ready || started}
          tabIndex={started ? -1 : 0}
          onClick={() => journey.start()}
          className="intro-rise pointer-events-auto rounded-full bg-blue px-9 py-4 text-[15px] font-semibold tracking-[0.01em] text-white shadow-[0_10px_30px_-10px_rgba(2,115,252,0.7)] transition-[transform,background-color,opacity] duration-300 hover:bg-[#0062dc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30 active:scale-[0.98] disabled:opacity-60"
          style={{ animationDelay: "0.25s" }}
        >
          {ready ? "Explore the Trip" : "Preparing the road…"}
        </button>
      </div>
    </>
  );
}
