"use client";

import type { Feature } from "@/journey/config";
import AppPreview from "./AppPreview";

/** Pixel size of the card; FeatureBoards converts this to world units. */
export const BOARD_PX = { width: 1000, height: 600 };

interface Props {
  feature: Feature;
  index: number;
  total: number;
  /** Drives the reveal / close animation. */
  shown: boolean;
  focused: boolean;
  /** M-C showcase board: when focused, the copy moves to the page overlay and the app screen takes the display. */
  showcase?: boolean;
  onToggle: () => void;
}

/** DOM content rendered onto a 3D roadside board (drei <Html transform>). */
export default function BoardCard({ feature, index, total, shown, focused, showcase = false, onToggle }: Props) {
  return (
    <article
      data-state={shown ? "open" : "closed"}
      data-focused={focused}
      data-showcase={showcase}
      onClick={onToggle}
      className="board-card relative flex cursor-pointer items-center gap-14 overflow-hidden rounded-[18px] bg-white py-10 pl-16 pr-10 text-navy"
      style={{ width: BOARD_PX.width, height: BOARD_PX.height }}
    >
      <div className="board-copy flex h-full min-w-0 flex-1 flex-col py-4" aria-hidden={showcase && focused}>
        <div className="flex items-center gap-4 text-[17px] font-semibold uppercase tracking-[0.24em]">
          <span className="tabular-nums text-navy/35">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <span className="h-px w-8 bg-navy/15" />
          <span className="text-blue">{feature.eyebrow}</span>
        </div>

        <h3 className="mt-auto text-[64px] font-semibold leading-[1.02] tracking-[-0.035em]">{feature.title}</h3>
        <p className="mt-6 max-w-[22ch] text-[27px] leading-[1.4] text-navy/60">{feature.body}</p>

        <button
          type="button"
          aria-pressed={focused}
          tabIndex={showcase && focused ? -1 : 0}
          aria-label={focused ? `Close ${feature.title} and continue the journey` : `Open ${feature.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className="board-action mt-auto inline-flex h-16 w-fit items-center gap-3 rounded-full px-8 text-[20px] font-semibold"
        >
          {focused ? (
            <>
              <span aria-hidden className="text-[24px] leading-none">×</span> Continue
            </>
          ) : (
            <>
              Take a look <span aria-hidden>→</span>
            </>
          )}
        </button>
      </div>

      <div className="board-preview">
        <AppPreview kind={feature.widget} />
      </div>
    </article>
  );
}
