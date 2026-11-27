"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import { Group, MathUtils } from "three";
import { BOARD_LEAD, FEATURES, type Feature } from "@/journey/config";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import BoardCard, { BOARD_PX } from "@/components/boards/BoardCard";
import { BOARD_PLACEMENTS } from "./path";
import { concreteMaterial, graphiteMaterial, screenMaterial, steelMaterial } from "./materials";

/** drei <Html transform>: 1 CSS px = DISTANCE_FACTOR / 400 world units. */
const DISTANCE_FACTOR = 3.2;
const PX = DISTANCE_FACTOR / 400;
const CARD_W = BOARD_PX.width * PX;
const CARD_H = BOARD_PX.height * PX;
const FRAME = 0.12;
const PANEL_Y = 4.1;
const POST_H = PANEL_Y - CARD_H / 2;

/** Keeps the DOM card mounted long enough to play its close animation. */
function usePresence(visible: boolean, exitMs = 750) {
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => (raf2 = requestAnimationFrame(() => setShown(true))));
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(t);
  }, [visible, exitMs]);
  return { mounted, shown };
}

function FeatureBoard({ feature, index }: { feature: Feature; index: number }) {
  const placement = BOARD_PLACEMENTS[feature.id];
  const lift = useRef<Group>(null);
  const face = useRef<HTMLDivElement>(null);
  const visible = useJourney((s) => s.visibleBoards.split(",").includes(feature.id));
  const focused = useJourney((s) => s.focusedBoard === feature.id);
  const { mounted, shown } = usePresence(visible);

  // The structure rises out of the ground just before its card appears.
  useFrame(({ camera }) => {
    // Hide the DOM card when the camera is behind the board (CSS3D would show it mirrored).
    if (face.current) {
      const front =
        (camera.position.x - placement.position.x) * placement.normal.x + (camera.position.z - placement.position.z) * placement.normal.z > 0;
      face.current.style.visibility = front ? "visible" : "hidden";
    }
    if (!lift.current) return;
    const reduced = journey.getSnapshot().reducedMotion;
    const start = feature.t - BOARD_LEAD;
    const r = reduced ? 1 : MathUtils.smoothstep(journey.progress, start - 0.04, start - 0.004);
    lift.current.position.y = (1 - r) * -(PANEL_Y + CARD_H);
    lift.current.visible = r > 0.001;
  });

  return (
    <group position={placement.position} rotation-y={placement.rotationY}>
      <group ref={lift}>
        {/* Mounting: steel posts on base plates and concrete footings, with a cross-brace. */}
        {[-CARD_W * 0.3, CARD_W * 0.3].map((x) => (
          <group key={x} position={[x, 0, -0.3]}>
            <mesh position={[0, POST_H / 2, 0]} material={graphiteMaterial} castShadow>
              <boxGeometry args={[0.24, POST_H, 0.24]} />
            </mesh>
            <mesh position={[0, 0.27, 0]} material={steelMaterial} castShadow>
              <boxGeometry args={[0.52, 0.04, 0.52]} />
            </mesh>
            <mesh position={[0, 0.1, 0]} material={concreteMaterial} receiveShadow>
              <boxGeometry args={[0.8, 0.5, 0.8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, POST_H * 0.55, -0.3]} material={graphiteMaterial} castShadow>
          <boxGeometry args={[CARD_W * 0.6, 0.14, 0.12]} />
        </mesh>
        {/* Display cabinet + glossy screen behind the content layer */}
        <RoundedBox
          args={[CARD_W + FRAME * 2, CARD_H + FRAME * 2, 0.42]}
          radius={0.06}
          smoothness={3}
          position={[0, PANEL_Y, -0.23]}
          material={graphiteMaterial}
          castShadow
          receiveShadow
        />
        <mesh position={[0, PANEL_Y, -0.015]} material={screenMaterial}>
          <planeGeometry args={[CARD_W + 0.05, CARD_H + 0.05]} />
        </mesh>
        <mesh position={[0, PANEL_Y - CARD_H / 2 - FRAME * 0.55, 0]} material={steelMaterial}>
          <boxGeometry args={[0.5, 0.025, 0.02]} />
        </mesh>
        {mounted && (
          <Html transform distanceFactor={DISTANCE_FACTOR} position={[0, PANEL_Y, 0.002]} zIndexRange={[20, 0]}>
            <div ref={face}>
              <BoardCard
                feature={feature}
                index={index}
                total={FEATURES.length}
                shown={shown}
                focused={focused}
                onToggle={() => journey.focusBoard(feature.id)}
              />
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

export default function FeatureBoards() {
  return (
    <>
      {FEATURES.map((f, i) => (
        <FeatureBoard key={f.id} feature={f} index={i} />
      ))}
    </>
  );
}
