"use client";

import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/**
 * The only journey control left after the bottom HUD was removed (master brief §08): one small,
 * unobtrusive pause/resume button in the corner (Space toggles too). No chapter names, counters,
 * progress bar or hints — feature stops carry their own accessible "continue" control.
 */
export default function JourneyPause() {
  const started = useJourney((s) => s.started);
  const playing = useJourney((s) => s.playing);
  const finale = useJourney((s) => s.finale);
  const visible = started && !finale; // the closing sequence has its own actions
  return (
    <button
      type="button"
      data-ui
      aria-label={playing ? "Pause the journey" : "Resume the journey"}
      aria-pressed={!playing}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      onClick={() => journey.toggle()}
      className={`fixed bottom-5 right-5 z-40 grid h-11 w-11 place-items-center rounded-full bg-white/85 text-navy shadow-[0_8px_24px_-14px_rgba(27,51,94,0.6)] transition-[opacity,background-color] duration-500 hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30 sm:bottom-7 sm:right-7 ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="currentColor">
        {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l10.5-6.5z" />}
      </svg>
    </button>
  );
}
