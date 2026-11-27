"use client";

import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { FEATURES } from "@/journey/config";

/**
 * Replaces the removed bottom journey HUD (H02): one small, unobtrusive pause/resume control in the
 * corner (Space still toggles) and a transient one-line cue when the car rests at a chapter stop.
 * No chapter buttons, progress bar or labels — the bottom of the viewport stays clean.
 */
export default function JourneyPause() {
  const started = useJourney((s) => s.started);
  const playing = useJourney((s) => s.playing);
  const portal = useJourney((s) => s.portal);
  const arrived = useJourney((s) => s.arrived);
  const visible = started && !portal;
  const stop = arrived ? (FEATURES.find((f) => f.id === arrived)?.title ?? "the rest of Tripsil") : null;

  return (
    <>
      <button
        type="button"
        data-ui
        aria-label={playing ? "Pause the journey" : "Resume the journey"}
        aria-pressed={!playing}
        tabIndex={visible ? 0 : -1}
        onClick={() => journey.toggle()}
        className={`fixed bottom-5 right-5 z-40 grid h-11 w-11 place-items-center rounded-full bg-white/85 text-navy shadow-[0_8px_24px_-14px_rgba(27,51,94,0.6)] transition-[opacity,background-color] duration-500 hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30 sm:bottom-7 sm:right-7 ${
          visible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="currentColor">
          {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l10.5-6.5z" />}
        </svg>
      </button>
      <p
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-7 z-30 text-center text-[13px] font-semibold tracking-[0.02em] text-white transition-opacity duration-700 [text-shadow:0_1px_12px_rgba(4,10,22,0.6)] ${
          stop && visible ? "opacity-100" : "opacity-0"
        }`}
      >
        {stop && visible ? `Scroll to explore ${stop} ↓` : ""}
      </p>
    </>
  );
}
