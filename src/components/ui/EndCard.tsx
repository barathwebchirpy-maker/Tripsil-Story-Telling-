"use client";

import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/** Placeholder closing beat (final end sequence is a later phase). */
export default function EndCard() {
  const ended = useJourney((s) => s.ended);
  return (
    <div
      data-ui
      aria-hidden={!ended}
      className={`pointer-events-none fixed inset-x-0 top-[18vh] z-30 flex justify-center px-6 text-center transition-opacity duration-1000 ${
        ended ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="rounded-[32px] border border-white/60 bg-white/55 px-8 py-8 shadow-[0_30px_80px_-40px_rgba(27,51,94,0.5)] backdrop-blur-xl sm:px-12 sm:py-10">
        <h2 className="text-[34px] font-light leading-[1.05] tracking-[-0.03em] text-navy sm:text-[54px]">
          Your next group trip <span className="font-semibold">starts right here.</span>
        </h2>
        <div className={`mt-7 flex justify-center gap-3 ${ended ? "pointer-events-auto" : ""}`}>
          <button
            type="button"
            tabIndex={ended ? 0 : -1}
            onClick={() => journey.play()}
            className="rounded-full border border-navy/15 bg-white/80 px-6 py-3 text-[14px] font-semibold text-navy backdrop-blur-md transition-colors hover:border-navy/40"
          >
            Replay the journey
          </button>
          <a
            href="https://tripsil.com/"
            tabIndex={ended ? 0 : -1}
            className="rounded-full bg-blue px-6 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#0062dc]"
          >
            Get Tripsil
          </a>
        </div>
        <a
          href="/credits"
          tabIndex={ended ? 0 : -1}
          className={`mt-5 inline-block text-[12px] font-medium text-navy/55 underline-offset-4 hover:text-navy hover:underline ${ended ? "pointer-events-auto" : ""}`}
        >
          Credits
        </a>
      </div>
    </div>
  );
}
