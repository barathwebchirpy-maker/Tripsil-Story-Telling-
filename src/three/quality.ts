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

export function preferredQuality(gl?: WebGLRenderingContext | WebGL2RenderingContext): Quality {
  const forced = new URLSearchParams(window.location.search).get("quality");
  if (forced === "low" || forced === "medium" || forced === "high") return forced;
  if (!gl) return "medium";
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)).toLowerCase() : "";
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (/swiftshader|llvmpipe|microsoft basic/.test(name) || (memory && memory <= 2) || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192) return "low";
  return name && !/intel|uhd|iris|mali|adreno|powervr/.test(name) && (navigator.hardwareConcurrency || 4) >= 6 ? "high" : "medium";
}

export const lowerQuality = (q: Quality): Quality => (q === "high" ? "medium" : "low");
