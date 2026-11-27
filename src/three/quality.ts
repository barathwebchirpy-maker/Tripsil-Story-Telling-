import { createContext, useContext } from "react";

/**
 * Rendering quality tiers. Starts at "high" (or "medium" on small screens / integrated GPUs),
 * steps down automatically via drei's PerformanceMonitor. Force with ?quality=low|medium|high.
 *   high   — AO + bloom + MSAA, soft shadows, DPR up to 1.75
 *   medium — bloom, shadows, DPR up to 1.25
 *   low    — tone mapping only, no shadows, DPR 1
 */
export type Quality = "high" | "medium" | "low";

export const QualityContext = createContext<Quality>("high");
export const useQuality = () => useContext(QualityContext);

/** Integrated / mobile GPUs start one tier lower (high = AO + MSAA is sized for discrete GPUs). */
function isModestGpu() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = (ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "").toLowerCase();
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return /intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe|microsoft basic/.test(name);
  } catch {
    return false;
  }
}

export function initialQuality(): Quality {
  const forced = new URLSearchParams(window.location.search).get("quality");
  if (forced === "low" || forced === "medium" || forced === "high") return forced;
  return window.innerWidth < 768 || isModestGpu() ? "medium" : "high";
}

export const lowerQuality = (q: Quality): Quality => (q === "high" ? "medium" : "low");
