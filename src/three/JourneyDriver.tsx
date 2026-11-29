"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { journey } from "@/journey/controller";
import { TRAVEL_LENGTH } from "./path";

journey.setRouteLength(TRAVEL_LENGTH); // physical acceleration limits are expressed in m/s²

/** Advances the journey controller. Mounted first so it runs before every other frame callback. */
export default function JourneyDriver() {
  const resumed = useRef(true);
  useEffect(() => {
    const reset = () => { resumed.current = true; };
    document.addEventListener("visibilitychange", reset);
    return () => document.removeEventListener("visibilitychange", reset);
  }, []);
  useFrame((_, delta) => {
    journey.frameDelta = resumed.current || document.hidden ? 0 : Math.min(delta, 0.05);
    resumed.current = false;
    journey.tick(journey.frameDelta);
  }, -3);
  return null;
}
