"use client";

import { useEffect, useState } from "react";
import { RENDER_EVENT, type RenderNoticeKind } from "@/journey/renderEvents";

/**
 * Small, dismissible notice for render-health events (Stage 8). Offers the conventional page — the same
 * seven features, download links and navigation without WebGL — instead of switching automatically.
 */
export default function RenderNotice() {
  const [kind, setKind] = useState<RenderNoticeKind | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const k = (e as CustomEvent<RenderNoticeKind>).detail;
      setKind((prev) => (k === "restored" ? (prev === "lost" ? null : prev) : k));
    };
    window.addEventListener(RENDER_EVENT, on);
    return () => window.removeEventListener(RENDER_EVENT, on);
  }, []);
  if (!kind) return null;
  const text = kind === "lost" ? "Graphics paused — restoring the 3D journey…" : "This device is finding the 3D journey heavy.";
  return (
    <div
      role="status"
      data-ui
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-[30rem] flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white/95 px-4 py-3 text-[14px] font-medium text-navy shadow-[0_14px_40px_-18px_rgba(27,51,94,0.6)]"
    >
      <span className="flex-1">{text}</span>
      <a href="/?view=standard" className="inline-flex min-h-11 items-center font-semibold text-blue underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30">
        Use the standard page
      </a>
      {kind === "poor" && (
        <button type="button" onClick={() => setKind(null)} className="inline-flex min-h-11 items-center font-semibold text-navy/60 hover:text-navy focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30">
          Keep the journey
        </button>
      )}
    </div>
  );
}
