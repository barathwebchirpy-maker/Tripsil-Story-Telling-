"use client";

import { useEffect, useRef, useState } from "react";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";

/**
 * Matching hero still (M01): a pre-rendered frame of the actual scene at the exact first live hero
 * camera (same car, lighting, composition — regenerate with tools/capture-hero-preview.mjs whenever
 * the car or lighting changes). It is in the server HTML, so it paints immediately; it sits above the
 * canvas while the live scene compiles, then cross-fades out once the live car is rendering.
 */
export const HERO_PREVIEW = {
  landscape: "/hero/preview-landscape.webp",
  portrait: "/hero/preview-portrait.webp",
};

export default function HeroPreview() {
  const img = useRef<HTMLImageElement>(null);
  const ready = useJourney((s) => s.ready);
  const live = useJourney((s) => s.live);
  const [fading, setFading] = useState(false);
  const [gone, setGone] = useState(false);

  // The still is the first meaningful hero visual: start the hero timeline as soon as it has painted.
  useEffect(() => {
    const el = img.current;
    if (!el) return;
    const done = () => journey.markHeroVisible();
    if (el.complete && el.naturalWidth > 0) done();
    else el.addEventListener("load", done, { once: true });
    return () => el.removeEventListener("load", done);
  }, []);

  // Hand over only when the live car is compiled AND frames are being presented (two frames later).
  useEffect(() => {
    if (!ready || !live || fading) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => setFading(true))));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [ready, live, fading]);
  useEffect(() => {
    if (!fading) return;
    const t = setTimeout(() => setGone(true), 400);
    return () => clearTimeout(t);
  }, [fading]);

  if (gone) return null;
  return (
    <picture
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-[5] transition-opacity duration-300 ease-out ${fading ? "opacity-0" : "opacity-100"}`}
    >
      <source media="(max-height: 519px) and (min-aspect-ratio: 9/10)" srcSet="/hero/preview-short.webp" />
      <source media="(min-aspect-ratio: 16/9)" srcSet="/hero/preview-wide.webp" />
      <source media="(min-aspect-ratio: 47/100) and (max-aspect-ratio: 899/1000)" srcSet="/hero/preview-tablet.webp" />
      <source media="(max-aspect-ratio: 47/100)" srcSet={HERO_PREVIEW.portrait} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} src={HERO_PREVIEW.landscape} alt="" fetchPriority="high" decoding="sync" className="h-full w-full object-cover" />
    </picture>
  );
}
