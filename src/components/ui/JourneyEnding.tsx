"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { STORE, V1 } from "@/components/home/content";
import { StoreButtons } from "@/components/home/ui";
import { track } from "@/lib/analytics";
import { runVeil } from "./JourneyVeil";

/** Header "Download" while the ending is already showing: focus the download options. */
export const FOCUS_DOWNLOAD_EVENT = "tripsil:focus-download";

type Platform = "ios" | "android" | "other";
function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

/**
 * Stage 6 — closing sequence (TRIPSIL_CONTENT_MOTION_MASTER §9). After Board 07 the car rolls to rest on
 * the golden-hour road while the camera pulls back (controller.beginFinale + CameraRig); this layer then
 * reveals the closing brand message over the live scene, in the hero's typographic language, with the
 * download options as the primary action and Replay as the secondary one. No new environment, no card,
 * no device mockups. Reverse scroll returns to Board 07; the header stays fully usable (no scroll trap).
 *
 * Download Tripsil: on iOS / Android it opens that platform's verified store listing; elsewhere it
 * brings focus to the two store buttons (both verified links, always visible below).
 */
export default function JourneyEnding() {
  const finale = useJourney((s) => s.finale);
  const reduced = useJourney((s) => s.reducedMotion);
  const root = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLAnchorElement>(null);
  const stores = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [platform, setPlatform] = useState<Platform>("other");
  useEffect(() => setPlatform(detectPlatform()), []);

  // Reveal while the car is still rolling and the camera pulling back (no waiting for the stop);
  // immediately when the camera is already in the closing framing (header Download jump).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>(".end-item");
    if (!finale) {
      if (!shown) return;
      const t = gsap.to([scrim.current, ...items], { opacity: 0, duration: reduced ? 0 : 0.4, ease: "power1.in", onComplete: () => setShown(false) });
      return () => void t.kill();
    }
    setShown(true);
    if (reduced) {
      gsap.set(scrim.current, { opacity: 1 });
      gsap.set(items, { opacity: 1, y: 0 });
      return;
    }
    // Copy arrives once Board 07 has slid out of the frame (~2.6 s into the pull-back).
    const delay = journey.endingBlend > 0.9 ? 0.25 : 2.6;
    const tl = gsap.timeline({ delay });
    tl.fromTo(scrim.current, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power1.out" }, 0).fromTo(
      items,
      { opacity: 0, y: 26 },
      { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.1 },
      0.1,
    );
    return () => void tl.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finale, reduced]);

  // Header Download while the ending is up (or right after the jump): focus the primary action.
  useEffect(() => {
    // Focus once the layer is live (it is inert until revealed); retries for up to ~1.5 s.
    let raf = 0;
    const onFocus = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const attempt = () => {
        const target = primary.current;
        const live = root.current && !root.current.inert && root.current.getAttribute("aria-hidden") !== "true";
        if (target && live) {
          target.focus({ preventScroll: true });
          if (document.activeElement === target) return;
        }
        if (performance.now() - start < 1500) raf = requestAnimationFrame(attempt);
      };
      raf = requestAnimationFrame(attempt);
    };
    window.addEventListener(FOCUS_DOWNLOAD_EVENT, onFocus);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener(FOCUS_DOWNLOAD_EVENT, onFocus);
    };
  }, []);

  const storeHref = platform === "ios" ? STORE.appStore : platform === "android" ? STORE.googlePlay : undefined;

  const onDownload = (e: React.MouseEvent<HTMLAnchorElement>) => {
    track("download_cta_click", { platform, placement: "journey_ending" });
    if (storeHref) return; // native navigation to the platform's store listing
    e.preventDefault();
    const box = stores.current;
    const first = box?.querySelector<HTMLAnchorElement>("a");
    first?.focus({ preventScroll: true });
    if (box && !journey.getSnapshot().reducedMotion) {
      gsap.fromTo(box.querySelectorAll("a"), { scale: 1 }, { scale: 1.05, duration: 0.18, yoyo: true, repeat: 1, ease: "power1.inOut", stagger: 0.06 });
    }
  };

  const onReplay = (e: React.MouseEvent<HTMLButtonElement>) => {
    track("replay_click", { placement: "journey_ending" });
    const keyboard = e.detail === 0;
    (document.activeElement as HTMLElement | null)?.blur?.();
    void runVeil(() => journey.replay()).then(() => {
      // Keyboard users land on the hero's Explore the Trip button once it is shown again.
      if (keyboard) setTimeout(() => document.querySelector<HTMLButtonElement>("[data-hero-cta]")?.focus(), 2600);
    });
  };

  const live = finale && shown;
  return (
    // Not `data-ui`: the ending covers the whole screen, so swipes over it must still reach the journey
    // (a backward swipe returns to Board 07). Taps on its links/buttons are unaffected.
    <section
      id="download"
      ref={root}
      aria-label="Download Tripsil"
      aria-hidden={!live}
      inert={!live}
      className={`fixed inset-0 z-30 ${live ? "" : "pointer-events-none"} ${shown ? "visible" : "invisible"}`}
    >
      {/* Legibility over the live scene: soft vignette behind the copy, light at the edges (no card). */}
      <div
        ref={scrim}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{
          willChange: "opacity",
          background:
            "radial-gradient(70% 55% at 50% 36%, rgba(5,14,32,0.62) 0%, rgba(5,14,32,0.28) 55%, rgba(5,14,32,0) 100%), linear-gradient(180deg, rgba(5,14,32,0.35) 0%, rgba(5,14,32,0) 30%, rgba(5,14,32,0) 72%, rgba(5,14,32,0.45) 100%)",
        }}
      />
      <div className="relative flex h-full flex-col items-center justify-between overflow-y-auto px-5 pb-5 pt-[88px] text-center sm:px-8 sm:pt-[104px] lg:pt-[112px] [@media(max-height:700px)]:pt-[76px] [@media(max-height:520px)]:pt-[64px]">
        <div className="flex w-full max-w-[1200px] flex-col items-center">
          <p className="end-item text-[12px] font-bold uppercase tracking-[0.28em] text-[#8CCBFF] opacity-0 sm:text-[14px]">Beyond the Trip</p>
          <h2 className="end-item mt-4 [@media(max-height:700px)]:mt-2 text-balance text-[clamp(36px,5.2vw,78px)] [@media(max-height:700px)]:text-[clamp(28px,4.6vw,48px)] [@media(max-height:520px)]:text-[clamp(22px,5.5vh,32px)] font-bold leading-[1.03] tracking-[-0.035em] text-white opacity-0 [text-shadow:0_2px_16px_rgba(4,10,22,0.3)] sm:mt-5">
            Better plans. Shared moments.
            <br className="hidden sm:block" /> <span className="text-[#8CCBFF]">Together.</span>
          </h2>
          <p className="end-item mx-auto mt-4 max-w-[36ch] text-balance text-[16px] font-medium leading-relaxed text-[#E4EDF7] opacity-0 [text-shadow:0_1px_14px_rgba(4,10,22,0.5)] sm:mt-6 sm:text-[20px] [@media(max-height:700px)]:mt-2 [@media(max-height:700px)]:text-[15px] [@media(max-height:520px)]:text-[13.5px]">
            Everything you need for your next trip and every day after.
          </p>

          <div className="end-item mt-7 flex w-full flex-col items-center gap-3 opacity-0 sm:mt-9 sm:w-auto sm:flex-row sm:gap-4 [@media(max-height:700px)]:mt-4 [@media(max-height:700px)]:gap-2.5 [@media(max-height:520px)]:mt-3 [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:flex-row">
            <a
              ref={primary}
              href={storeHref ?? "#download-stores"}
              target={storeHref ? "_blank" : undefined}
              rel={storeHref ? "noopener noreferrer" : undefined}
              onClick={onDownload}
              className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-blue [@media(max-height:700px)]:h-12 [@media(max-height:520px)]:w-auto px-9 text-[16px] font-semibold text-white shadow-[0_14px_34px_-12px_rgba(2,115,252,0.85)] transition-[background-color,transform] duration-300 hover:bg-[#0062dc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/50 active:scale-[0.98] sm:w-auto"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
              </svg>
              Download Tripsil
            </a>
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full border [@media(max-height:700px)]:h-12 [@media(max-height:520px)]:w-auto border-white/45 bg-white/[0.08] px-8 text-[16px] font-semibold text-white transition-colors duration-300 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/50 sm:w-auto"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
              </svg>
              Replay the Journey
            </button>
          </div>

          <div id="download-stores" ref={stores} className="end-item mt-6 flex flex-col items-center opacity-0 sm:mt-7 [@media(max-height:700px)]:mt-3">
            <p className="text-[13px] font-medium text-white/75 [@media(max-height:600px)]:hidden">Free on iPhone and Android</p>
            <StoreButtons light compact placement="journey_ending" className="mt-3 justify-center [@media(max-height:600px)]:mt-0" />
          </div>
        </div>

        <nav aria-label="More from Tripsil" className="end-item mt-8 [@media(max-height:700px)]:mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-0 sm:gap-x-5 [@media(max-height:520px)]:absolute [@media(max-height:520px)]:bottom-4 [@media(max-height:520px)]:right-4 [@media(max-height:520px)]:mt-0 [@media(max-height:520px)]:flex-col [@media(max-height:520px)]:items-end text-[12.5px] font-medium text-white/75 opacity-0 [text-shadow:0_1px_10px_rgba(4,10,22,0.6)]">
          <a href="/?view=standard" className="py-1.5 hover:text-white hover:underline [@media(max-height:520px)]:py-0.5">
            Standard homepage
          </a>
          <a href={V1.privacy} target="_blank" rel="noopener noreferrer" className="py-1.5 hover:text-white hover:underline [@media(max-height:520px)]:py-0.5">
            Privacy
          </a>
          <a href={V1.terms} target="_blank" rel="noopener noreferrer" className="py-1.5 hover:text-white hover:underline [@media(max-height:520px)]:py-0.5">
            Terms
          </a>
          <a href="/credits" className="py-1.5 hover:text-white hover:underline [@media(max-height:520px)]:py-0.5">
            Asset credits
          </a>
        </nav>
      </div>
    </section>
  );
}
