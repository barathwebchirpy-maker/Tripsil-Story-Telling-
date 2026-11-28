"use client";

import { useSyncExternalStore } from "react";
import { COMPACT_MODULE } from "@/components/boards/boardContent";

/**
 * Stage 8 — one source of truth for responsive journey layout, shared by the camera (CameraRig), the
 * board content (BoardCard) and the side typography (FeatureStop) so their decisions always agree.
 *
 * portrait  aspect < 0.9: board framed in the upper part of the screen, copy stacked below it.
 * compact   portrait, narrow (< 1100 px) or short (< 520 px) viewports: boards show complete product
 *           modules scaled to a readable size instead of the 1000 × 600 desktop composition.
 * short     landscape phones (height < 520 px): tighter typography.
 * coverage  share of the viewport width the presented board covers (camera framing).
 */
export interface ViewportMode {
  w: number;
  h: number;
  portrait: boolean;
  compact: boolean;
  short: boolean;
  coverage: number;
  /** Compact board content scale (board px → module px) and module count. */
  k: number;
  modules: number;
}

const BOARD = { w: 1000, h: 600 };

/**
 * Portrait feature-stop geometry shared by CameraRig (framing) and FeatureStop (copy placement).
 * Vertical spacing responds to viewport height so short phones keep a safe header gap without
 * pushing the copy away from the board on taller devices.
 */
export const PORTRAIT_BOARD = { coverage: 0.94 } as const;
const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));
export const portraitBoardTop = (h: number) => clamp(82, h * 0.105, 98);
export const portraitBoardGap = (h: number) => clamp(14, h * 0.02, 18);
export const portraitBoardHeight = (w: number) => PORTRAIT_BOARD.coverage * w * (BOARD.h / BOARD.w);
export const portraitBoardCenterY = (w: number, h: number) => portraitBoardTop(h) + portraitBoardHeight(w) / 2;
/** Where the stacked copy starts under the board (px from the top). */
export const portraitCopyTop = (w: number, h: number) => portraitBoardTop(h) + portraitBoardHeight(w) + portraitBoardGap(h);

export function viewportMode(w: number, h: number): ViewportMode {
  const portrait = w / h < 0.9;
  const short = !portrait && h < 520;
  const compact = portrait || w < 1100 || short;
  const coverage = portrait ? PORTRAIT_BOARD.coverage : 0.5;
  // Scale so module text renders at ≈ its true size on screen (board scale × k ≈ 1), capped so one
  // module (plus margin) always fits the board.
  const boardScale = (coverage * w) / BOARD.w;
  const fit = Math.min(BOARD.w / (COMPACT_MODULE.w + 40), BOARD.h / (COMPACT_MODULE.h + 30));
  const k = Math.max(1, Math.min(fit, 1 / boardScale));
  const modules = Math.max(1, Math.min(2, Math.floor((BOARD.w / k + COMPACT_MODULE.gap - 10) / (COMPACT_MODULE.w + COMPACT_MODULE.gap))));
  return { w, h, portrait, compact, short, coverage, k: +k.toFixed(3), modules };
}

let current: ViewportMode = viewportMode(1440, 900);
const listeners = new Set<() => void>();
let installed = false;

function update() {
  const next = viewportMode(window.innerWidth, window.innerHeight);
  if (next.w === current.w && next.h === current.h) return;
  current = next;
  listeners.forEach((l) => l());
}

function install() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  current = viewportMode(window.innerWidth, window.innerHeight);
  window.addEventListener("resize", update);
  window.addEventListener("orientationchange", update);
  window.visualViewport?.addEventListener("resize", update);
}

/** Current mode for non-React readers (useFrame). */
export function getViewportMode(): ViewportMode {
  install();
  return current;
}

export function useViewportMode(): ViewportMode {
  return useSyncExternalStore(
    (l) => {
      install();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => {
      install();
      return current;
    },
    () => current,
  );
}
