"use client";

import { useRef } from "react";
import { CHAPTERS } from "@/journey/config";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
    </svg>
  );
}

/** Cruise on/off, chapter navigation and a seekable progress track. */
export default function JourneyControls() {
  const started = useJourney((s) => s.started);
  const playing = useJourney((s) => s.playing);
  const progress = useJourney((s) => s.progress);
  const chapterIndex = useJourney((s) => s.chapterIndex);
  const hasScrolled = useJourney((s) => s.hasScrolled);
  const focused = useJourney((s) => s.focusedBoard !== null);
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const progressAt = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  const chapter = CHAPTERS[chapterIndex];
  const moving = playing && !focused;

  return (
    <div
      data-ui
      aria-hidden={!started}
      className={`fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-3 px-4 pb-4 transition-[opacity,transform] duration-700 sm:pb-7 ${
        started ? "translate-y-0 opacity-100 delay-1000" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <p
        className={`rounded-full border border-white/60 bg-white/70 px-3.5 py-1.5 text-[12px] font-medium tracking-[0.02em] text-navy/80 shadow-sm backdrop-blur-md transition-opacity duration-700 ${hasScrolled || !started ? "opacity-0" : "opacity-100"}`}
        aria-hidden
      >
        Scroll to speed up · Tap a board to open it
      </p>

      <nav aria-label="Chapters" className="hidden gap-1 rounded-full border border-white/60 bg-white/65 p-1 shadow-sm backdrop-blur-md md:flex">
        {CHAPTERS.map((c, i) => (
          <button
            key={c.id}
            type="button"
            tabIndex={started ? 0 : -1}
            onClick={() => journey.goToChapter(i)}
            aria-current={i === chapterIndex ? "step" : undefined}
            className={`rounded-full px-4 py-2 text-[12px] font-semibold tracking-[0.02em] transition-colors duration-300 ${
              i === chapterIndex ? "bg-navy text-white" : "text-navy/60 hover:text-navy"
            }`}
          >
            <span className="tabular-nums opacity-60">{c.index}</span> {c.label}
          </button>
        ))}
      </nav>

      <div className="flex w-full max-w-[640px] items-center gap-4 rounded-full border border-white/60 bg-white/75 py-2 pl-2 pr-6 shadow-[0_12px_40px_-18px_rgba(27,51,94,0.45)] backdrop-blur-md">
        <button
          type="button"
          tabIndex={started ? 0 : -1}
          onClick={() => journey.toggle()}
          aria-label={playing ? "Pause the drive" : "Resume the drive"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue text-white transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>

        <div className="min-w-0 shrink-0 text-navy">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-navy/50">
            <span className={`h-1.5 w-1.5 rounded-full ${moving ? "bg-blue" : "bg-navy/30"}`} />
            Chapter {chapter.index}
          </div>
          <div className="truncate text-[13px] font-semibold">{chapter.label}</div>
        </div>

        <div
          ref={track}
          role="slider"
          tabIndex={started ? 0 : -1}
          aria-label="Journey progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-valuetext={`${Math.round(progress * 100)}%, ${chapter.label}`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            journey.goTo(progressAt(e.clientX));
          }}
          onPointerMove={(e) => {
            if (dragging.current && e.buttons) journey.seek(progressAt(e.clientX));
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 0.1 : 0.02;
            if (e.key === "ArrowRight" || e.key === "ArrowUp") journey.goTo(progress + step);
            else if (e.key === "ArrowLeft" || e.key === "ArrowDown") journey.goTo(progress - step);
            else if (e.key === "Home") journey.goTo(0);
            else if (e.key === "End") journey.goTo(1);
            else return;
            e.preventDefault();
          }}
          className="group relative h-8 flex-1 cursor-pointer touch-none focus-visible:outline-none"
        >
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-navy/10 group-focus-visible:ring-2 group-focus-visible:ring-blue/40">
            <div className="h-full rounded-full bg-blue" style={{ width: `${progress * 100}%` }} />
          </div>
          {CHAPTERS.map((c, i) => (
            <button
              key={c.id}
              type="button"
              tabIndex={-1}
              aria-label={`Go to ${c.label}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                journey.goToChapter(i);
              }}
              className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors duration-300 ${
                progress + 0.001 >= c.start ? "border-blue bg-white" : "border-navy/20 bg-white"
              }`}
              style={{ left: `${c.start * 100}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
