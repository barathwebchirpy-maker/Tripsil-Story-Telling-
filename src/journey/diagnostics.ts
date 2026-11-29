const enabled = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug");

/** Local profiling only. Nothing is collected or transmitted during a normal visit. */
export const journeyDebug = enabled;
export function markJourney(name: string) {
  if (enabled) performance.mark("tripsil:" + name);
}
