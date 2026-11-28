"use client";

import { FEATURES } from "@/journey/config";
import { Composition, FeatureVisual, PreviewTile } from "@/components/boards/boardContent";

export default function BoardsGallery() {
  return (
    <main className="min-h-screen bg-[#e9edf3] p-10 text-navy">
      <h1 className="text-[22px] font-bold">Feature boards — previews and completed compositions</h1>
      <section className="mt-6 flex flex-wrap gap-6">
        {FEATURES.map((f) => (
          <div key={f.id} id={`preview-${f.widget}`} className="w-[300px]">
            <PreviewTile widget={f.widget} />
          </div>
        ))}
      </section>
      <section className="mt-10 flex flex-wrap gap-6">
        {FEATURES.map((f) => (
          <div key={f.id} id={`board-compact-${f.widget}`} className="w-[740px] rounded-[18px] bg-blue p-5">
            <FeatureVisual widget={f.widget} />
          </div>
        ))}
      </section>
      <section className="mt-10 space-y-10">
        {FEATURES.map((f, i) => (
          <div key={f.id}>
            <p className="mb-2 text-[15px] font-bold">
              {String(i + 1).padStart(2, "0")} · {f.eyebrow} — {f.title}
            </p>
            <div id={`board-${f.widget}`} className="relative h-[600px] w-[1000px] overflow-hidden rounded-[18px] bg-blue">
              <Composition widget={f.widget} />
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
