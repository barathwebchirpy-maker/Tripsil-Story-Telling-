import { createContext, useContext } from "react";

/**
 * Rendering quality tiers. Starts at "high" (or "medium" on small screens),
 * steps down automatically via drei's PerformanceMonitor. Force with ?quality=low|medium|high.
 *   high   — AO + bloom + MSAA, soft shadows, DPR up to 1.75
 *   medium — bloom, shadows, DPR up to 1.25
 *   low    — tone mapping only, no shadows, DPR 1
 */
export type Quality = "high" | "medium" | "low";

export const QualityContext = createContext<Quality>("high");
export const useQuality = () => useContext(QualityContext);

export function initialQuality(): Quality {
  const forced = new URLSearchParams(window.location.search).get("quality");
  if (forced === "low" || forced === "medium" || forced === "high") return forced;
  return window.innerWidth < 768 ? "medium" : "high";
}

export const lowerQuality = (q: Quality): Quality => (q === "high" ? "medium" : "low");
