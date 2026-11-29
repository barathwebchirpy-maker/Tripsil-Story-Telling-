"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { Feature } from "@/journey/config";
import { journey } from "@/journey/controller";
import { CompactComposition, Composition, PREVIEW_SRC } from "./boardContent";
import { useViewportMode } from "@/journey/viewport";
import { drawPixels, pixelDuration } from "./pixels";
import { markJourney } from "@/journey/diagnostics";

/** Pixel size of the card; FeatureBoards converts this to world units. */
export const BOARD_PX = { width: 1000, height: 600 };

/**
 * Times (s) from the start of the presentation (one clock with the side typography in FeatureStop:
 * label 0.55 s, headline 0.6 s, supporting text 1.0 s).
 */
export const ACTIVATION = { blue: 1.2, pixels: 1.75, content: 2.2 } as const;

interface Props {
  feature: Feature;
  prepare?: boolean;
  /** Card is up on the roadside (fade-in over the pre-rendered face texture). */
  shown: boolean;
  /** The car is presenting this board. */
  presenting: boolean;
  reduced: boolean;
  onActivate: () => void;
}

/** Board 01 "Four become one": spread offsets (from the final layout) for the four capability crops. */
// Start as a tidy, non-overlapping 2 × 2 cluster in the centre (scale 0.85, 18 px gutter), then open
// out to the final layout as Home rises between them. Order: Trips, Photos, Expenses, Chat.
const MEET_SPREAD = [
  { x: 197, y: 32, rotation: -1.5, scale: 0.85 },
  { x: 197, y: -12, rotation: 1, scale: 0.85 },
  { x: -197, y: 42, rotation: 1.5, scale: 0.85 },
  { x: -197, y: -3, rotation: -1, scale: 0.85 },
];

/**
 * One reusable board presentation (TRIPSIL_CONTENT_MOTION_MASTER §7) with per-board compositions.
 *
 * Inactive: neutral white surface — feature label, headline and the board's preview tile, ready
 * before the board is on screen (the pre-rendered face texture shows the same layout underneath).
 * Active: neutral → Tripsil blue with one restrained light sweep, a ~0.5 s block activation that
 * resolves into sharp UI, then the board's composition. Board 01 plays its motion storyboard;
 * boards 02–07 show their static completed composition until their motion is approved (Stage 3).
 * Exit returns the surface to its inactive state.
 */
export default function BoardCard({ feature, shown, presenting, reduced, onActivate, prepare = true }: Props) {
  const blue = useRef<HTMLDivElement>(null);
  const sweep = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLCanvasElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const wasPresenting = useRef(false);
  // Stage 8: phones / tablets / short landscape show complete product modules at a readable scale.
  const vp = useViewportMode();
  const compact = vp.compact;
  const animated = feature.widget === "meet" && !compact;
  const [assetsSettled, setAssetsSettled] = useState(false);
  useEffect(() => {
    if (!prepare) return;
    let active = true;
    const images = Array.from(content.current?.querySelectorAll("img") ?? []);
    const finish = () => { if (active) setAssetsSettled(true); };
    // Keep the neutral face readable if optional images are late. A failed thumbnail cannot
    // hold the journey; the remaining product UI and semantic copy are independent DOM.
    const limit = setTimeout(finish, 1200);
    Promise.allSettled(images.map(img => { img.loading = "eager"; return img.decode(); })).then(results => {
      if (!active) return;
      clearTimeout(limit);
      markJourney("board-assets-" + (results.some(r => r.status === "rejected") ? "partial-" : "ready-") + feature.id);
      finish();
    });
    return () => { active = false; clearTimeout(limit); };
  }, [feature.id, compact, vp.modules, prepare]);

  useEffect(() => {
    const ctx = grid.current?.getContext("2d");
    const pixel = { time: 0 };
    const phase = (value: "pixel" | "demo" | "hold") => journey.setFeaturePhase(value, feature.id);
    const root = content.current;
    const q = (sel: string) => (root ? Array.from(root.querySelectorAll(sel)) : []);
    tl.current?.kill();
    ctx?.clearRect(0, 0, 500, 300);

    const settleComplete = () => {
      const cms = q(".cm-item");
      if (cms.length) gsap.set(cms, { opacity: 1, y: 0 });
      if (!animated) return; // only Board 01 has motion elements to settle
      gsap.set(q(".meet-card"), { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
      gsap.set(q(".meet-home"), { opacity: 1, y: 0, scale: 1 });
      gsap.set(q(".meet-caption"), { opacity: 1, y: 0 });
    };

    if (presenting) {
      if (!assetsSettled) return;
      wasPresenting.current = true;
      if (reduced || journey.getSnapshot().featurePhase === "hold") {
        // Simplified reveal: blue surface and the completed composition, no sweep / blocks / motion.
        gsap.set(blue.current, { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 });
        gsap.set(content.current, { opacity: 1 });
        settleComplete();
        phase("hold");
        return;
      }
      gsap.set(blue.current, { clipPath: "inset(0% 100% 0% 0%)", opacity: 1 });
      gsap.set(sweep.current, { xPercent: -120, opacity: 0 });
      gsap.set(content.current, { opacity: 0 });
      if (animated) {
        q(".meet-card").forEach((el, i) => gsap.set(el, { ...MEET_SPREAD[i], opacity: 0, transformOrigin: "50% 50%" }));
        gsap.set(q(".meet-home"), { opacity: 0, y: 24, scale: 0.94, transformOrigin: "50% 60%" });
        gsap.set(q(".meet-caption"), { opacity: 0, y: 10 });
      }
      const C = ACTIVATION.content;
      const t = gsap.timeline();
      // 1. Neutral → Tripsil blue, wiping across the surface, with one restrained light sweep.
      t.to(blue.current, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power2.inOut" }, ACTIVATION.blue)
        .to(sweep.current, { opacity: 0.55, duration: 0.15 }, ACTIVATION.blue + 0.15)
        .to(sweep.current, { xPercent: 260, duration: 0.75, ease: "power1.inOut" }, ACTIVATION.blue + 0.15)
        .to(sweep.current, { opacity: 0, duration: 0.2 }, ACTIVATION.blue + 0.7)
        // 2. Blocks activate from the centre and resolve away (~0.5 s); the UI is sharp beneath.
        .call(() => phase("pixel"), [], ACTIVATION.pixels)
        .to(pixel, { time: pixelDuration, duration: pixelDuration, ease: "none", onUpdate: () => { if (ctx) drawPixels(ctx, pixel.time); } }, ACTIVATION.pixels)
        .set(content.current, { opacity: 1 }, ACTIVATION.pixels + 0.2);

      if (animated) {
        // 3. Board 01 "Four become one" (§6): four capability crops appear (0–1 s), converge into the
        //    composition (1–2.3 s) as the genuine Home screen rises in the centre (2.3–3.5 s).
        t.call(() => phase("demo"), [], C)
          .to(q(".meet-card"), { opacity: 1, duration: 0.45, ease: "power2.out", stagger: 0.18 }, C)
          .to(q(".meet-card"), { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.2, ease: "power3.inOut", stagger: 0.06 }, C + 1.0)
          .to(q(".meet-home"), { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: "power3.out" }, C + 2.2)
          .to(q(".meet-caption"), { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, C + 2.9)
          .call(() => phase("hold"), [], C + 3.5);
      } else if (compact) {
        // Compact: the modules rise in one after another (same easing language), then hold.
        const mods = q(".cm-item");
        gsap.set(mods, { opacity: 0, y: 22 });
        t.call(() => phase("demo"), [], C - 0.25)
          .to(mods, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.16 }, C - 0.25)
          .call(() => phase("hold"), [], C + 0.7);
      } else {
        t.call(() => phase("hold"), [], Math.max(C, ACTIVATION.pixels + pixelDuration));
      }
      tl.current = t;
      return;
    }

    if (!wasPresenting.current) return;
    wasPresenting.current = false;
    // Exit: composition and blue surface retract back to the neutral board.
    const t = gsap.timeline();
    t.to(content.current, { opacity: 0, duration: reduced ? 0 : 0.3, ease: "power1.in" }, 0)
      .to(blue.current, { opacity: 0, duration: reduced ? 0 : 0.4, ease: "power1.inOut" }, reduced ? 0 : 0.15);
    tl.current = t;
  }, [presenting, reduced, animated, compact, feature.id, assetsSettled]);

  useEffect(() => () => void tl.current?.kill(), []);

  return (
    <article
      data-state={shown ? "open" : "closed"}
      onClick={onActivate}
      className="board-card relative cursor-pointer overflow-hidden rounded-[18px] bg-white text-navy"
      style={{ width: BOARD_PX.width, height: BOARD_PX.height }}
      aria-label={`${feature.eyebrow}: ${feature.title}`}
    >
      {/* Inactive surface. */}
      <div className="absolute inset-0 flex items-center gap-12 px-16">
        <div className="min-w-0 flex-1">
          <p className="text-[19px] font-bold uppercase tracking-[0.26em] text-blue">{feature.eyebrow}</p>
          <h3 className="mt-6 text-[52px] font-bold leading-[1.06] tracking-[-0.035em]">{feature.title}</h3>
        </div>
        {/* Same image as the in-world face texture (captured from PreviewTile). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PREVIEW_SRC(feature.widget)} alt="" decoding="async" className="h-[440px] w-[300px] shrink-0 rounded-[26px]" />
      </div>

      {/* Active surface: Tripsil blue. */}
      <div ref={blue} className="absolute inset-0 bg-blue opacity-0" style={{ clipPath: "inset(0% 100% 0% 0%)" }}>
        <div
          ref={sweep}
          className="absolute inset-y-0 left-0 w-[45%]"
          style={{ background: "linear-gradient(100deg, transparent 0%, rgba(255,255,255,0.35) 50%, transparent 100%)", opacity: 0 }}
        />
      </div>
      <div ref={content} className="absolute inset-0 opacity-0">
        {prepare && (compact ? <CompactComposition widget={feature.widget} k={vp.k} count={vp.modules} /> : <Composition widget={feature.widget} />)}
      </div>
      <canvas ref={grid} width={500} height={300} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </article>
  );
}
