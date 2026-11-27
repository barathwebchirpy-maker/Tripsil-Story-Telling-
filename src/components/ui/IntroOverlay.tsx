"use client";

import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/**
 * Car reveal screen: title + Explore the Trip.
 * Restored verbatim from the Phase 1 prototype (the approved hero).
 */
export default function IntroOverlay() {
  const started = useJourney((s) => s.started);
  const ready = useJourney((s) => s.ready);

  return (
    <div
      data-ui
      aria-hidden={started}
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-6 pb-14 pt-28 text-center transition-opacity duration-1000 sm:pb-16 sm:pt-32 ${
        started ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="intro-rise">
        <p className="text-[12px] font-semibold uppercase tracking-[0.32em] text-blue sm:text-[13px]">Tripsil 2.0</p>
        <h1 className="mt-4 text-[44px] font-light leading-[1] tracking-[-0.035em] text-navy sm:text-[76px]">
          Beyond the <span className="font-semibold">Trip</span>
        </h1>
        <p className="mx-auto mt-5 max-w-[30ch] text-[15px] leading-relaxed text-navy/70 sm:text-[17px]">
          Plan, split and travel together.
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
  );
}
