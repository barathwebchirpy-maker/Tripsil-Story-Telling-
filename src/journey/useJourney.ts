"use client";

import { useEffect, useSyncExternalStore } from "react";
import { journey, type JourneySnapshot } from "./controller";

/** Subscribe to a slice of journey state. The selector must return a primitive or stable value. */
export function useJourney<T>(selector: (s: JourneySnapshot) => T): T {
  return useSyncExternalStore(
    journey.subscribe,
    () => selector(journey.getSnapshot()),
    () => selector(journey.getServerSnapshot()),
  );
}

/** Mirror prefers-reduced-motion into the controller. */
export function useReducedMotionSync() {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => journey.setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
}
