/**
 * Device profile for device-specific rendering settings (client-only).
 * Phones/tablets get lighter assets (car LOD, 1k road colour, more far-LOD trees, sparser grass)
 * instead of lowering desktop quality globally. Force with ?device=mobile|desktop for testing.
 */
export function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;
  const forced = new URLSearchParams(window.location.search).get("device");
  if (forced === "mobile") return true;
  if (forced === "desktop") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const small = Math.min(window.screen.width, window.screen.height) < 820;
  const ua = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return ua || (coarse && small);
}

export const MOBILE = isMobileDevice();
