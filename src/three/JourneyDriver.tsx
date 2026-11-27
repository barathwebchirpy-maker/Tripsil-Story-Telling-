"use client";

import { useFrame } from "@react-three/fiber";
import { journey } from "@/journey/controller";
import { TRAVEL_LENGTH } from "./path";

journey.setRouteLength(TRAVEL_LENGTH); // physical acceleration limits are expressed in m/s²

/** Advances the journey controller. Mounted first so it runs before every other frame callback. */
export default function JourneyDriver() {
  useFrame((_, delta) => {
    journey.tick(Math.min(delta, 0.05));
  });
  return null;
}
