"use client";

import { useEffect, useRef, useState } from "react";
import { FEATURES } from "@/journey/config";
import { COMPACT_MODULE, FeatureVisual } from "@/components/boards/boardContent";

/**
 * Stage 8 — the seven feature boards as a normally scrolling document (standard view / no WebGL /
 * reading-first). Same approved copy (config.ts FEATURES) and the same recreated Tripsil product
 * modules as the cinematic boards, on the Tripsil-blue board surface. The product visual scales down
 * as a whole on very narrow screens (never cropped) and shows its two modules side by side when wide.
 */
function ScaledVisual({ widget }: { widget: (typeof FEATURES)[number]["widget"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      setZoom(Math.min(1.12, Math.max(0.6, w / (COMPACT_MODULE.w + 8))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full">
      <div style={{ zoom }}>
        <FeatureVisual widget={widget} />
      </div>
    </div>
  );
}

export default function FeatureSections() {
  return (
    <>
      {FEATURES.map((f, i) => (
        <section key={f.id} id={f.id} aria-labelledby={`feature-${f.id}`} className={i % 2 ? "bg-blush" : "bg-white"}>
          <div className="mx-auto grid w-full max-w-[1200px] items-center gap-10 px-5 py-16 sm:px-10 sm:py-24 lg:grid-cols-2 lg:gap-16">
            <div className={i % 2 ? "lg:order-2" : ""}>
              <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-blue">{f.eyebrow}</p>
              <h2 id={`feature-${f.id}`} className="mt-4 text-balance text-[clamp(30px,4.4vw,52px)] font-bold leading-[1.06] tracking-[-0.03em]">
                {f.title}
              </h2>
              <p className="mt-5 max-w-[46ch] text-[17px] font-medium leading-relaxed text-navy/70 sm:text-[19px]">{f.body}</p>
            </div>
            <div className="rounded-[28px] bg-blue p-4 sm:p-6">
              <ScaledVisual widget={f.widget} />
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
