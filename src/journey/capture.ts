/**
 * Hero preview capture mode (/?capture=hero): renders only the 3D scene at the exact first hero frame
 * (orbit pinned at its start angle, DOM overlays hidden). Used by tools/capture-hero-preview.mjs to
 * produce the matching still that is shown instantly while the live scene initialises.
 */
export const CAPTURE_HERO = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("capture") === "hero";

/** Hero orbit start angle (radians) — shared by the live camera and the preview capture. */
export const HERO_ORBIT_START = 2.1;
